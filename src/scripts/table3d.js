/* Products · drawing tables (Thor, Tessera): turn, explode, switch to 3D. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const THEMES = {
  light: { ink: new THREE.Color(0x0b0d0c), paper: new THREE.Color(0xf1f1ec), metal: new THREE.Color(0xa9a7a0), glow: 0.96 },
  dark:  { ink: new THREE.Color(0x9db0c3), paper: new THREE.Color(0x0d1013), metal: new THREE.Color(0x9c9a94), glow: 0.0 },
};
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOVER = matchMedia('(hover: hover)').matches;
const LEN = 1.67;                              // Thor length in model units (see loop3d.js)
const HINGE = new THREE.Vector3(0.5 * LEN, 0.119, 0);

/* silhouette pass: depth + normal edges, so curved hulls get an outline */
const NVS = 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const NFS = 'varying vec3 vN;void main(){gl_FragColor=vec4(normalize(vN)*.5+.5,1.);}';
const OUTLINE = {
  uniforms: { tDiffuse: { value: null }, tN: { value: null }, tD: { value: null }, res: { value: new THREE.Vector2(1, 1) },
    near: { value: 0.05 }, far: { value: 200 }, uCol: { value: new THREE.Color() }, uStr: { value: 0.85 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse,tN,tD;uniform vec2 res;uniform float near,far,uStr;uniform vec3 uCol;varying vec2 vUv;
  float lin(float d){float z=d*2.-1.;return (2.*near*far)/(far+near-z*(far-near));}
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 px=1.25/res;float d0r=texture2D(tD,vUv).x,d0=lin(d0r),b0=step(.99999,d0r);vec3 n0=texture2D(tN,vUv).xyz*2.-1.;float e=0.;
   for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);float dr=texture2D(tD,vUv+o).x,d=lin(dr),b=step(.99999,dr);vec3 n=texture2D(tN,vUv+o).xyz*2.-1.;
    e=max(e,abs(b-b0));if(b<.5&&b0<.5){e=max(e,smoothstep(.02,.05,abs(d-d0)/min(d,d0))*.7);e=max(e,smoothstep(.25,.45,1.-dot(n,n0))*.35);}}
   float a=max(c.a,clamp(e,0.,1.)*uStr);gl_FragColor=vec4(mix(c.rgb,uCol,clamp(e,0.,1.)*uStr),a);}`,
};

/* build helpers */
const FATS = [];
function drawPart(geo, seam, T) {
  const mat = new THREE.MeshStandardMaterial({ color: T.paper, emissive: T.paper, roughness: 0.9, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 3, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position); if (geo.index) g.setIndex(geo.index);
  const eg = new THREE.EdgesGeometry(mergeVertices(g, 1e-4), 32);
  const lm = new LineMaterial({ color: T.ink, transparent: true, opacity: 0.82, linewidth: 1.15, worldUnits: false, depthWrite: false });
  lm.resolution.set(innerWidth, innerHeight); FATS.push(lm);
  const edges = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(eg), lm);
  const hidden = { material: { opacity: 0 } };
  mesh.add(edges);
  let s = null;
  if (seam) {
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(seam, 3));
    s = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: T.ink, transparent: true, opacity: 0.3, depthWrite: false }));
    mesh.add(s);
  }
  return { mesh, edges, hidden, seam: s };
}
function adopt(node, target, seams, out, T) {
  node.updateMatrixWorld(true);
  const inv = node.matrixWorld.clone().invert();
  node.traverse((m) => {
    if (!m.isMesh) return;
    const curved = /^(t_hatch)/.test(m.name);
    const p = drawPart(m.geometry, m.userData.sid !== undefined ? seams[m.userData.sid] : null, T);
    if (curved) p.edges.geometry = new THREE.BufferGeometry();
    new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld).decompose(p.mesh.position, p.mesh.quaternion, p.mesh.scale);
    p.name = m.name; target.add(p.mesh); out.push(p);
  });
}



/* ===== drawing table: one view per [data-table] figure ===== */
const ACC = new THREE.Color(0xe5602a);
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/* part groups: what each list row points at, and how each piece moves in the exploded view */
const SPEC = {
  thor: {
    nodes: ['T_NOSE', 'T_FWD', 'T_MID', 'T_AFTU', 'T_AFTL', 'T_INNER', 'T_HATCH'],
    parts: [/^t_nose$|^band_tip|^probe_collar/, /^bay_/, /^t_hatch$|^hatch_latch/, /^chute_can/, /^rcs_tank/],
    explode: (name, node) => ({ T_NOSE: [-0.34, 0, 0], T_FWD: [-0.14, 0, 0], T_MID: [0.05, 0, 0], T_AFTU: [0.2, 0.15, 0], T_AFTL: [0.2, -0.15, 0], T_INNER: [0, -0.04, 0], T_HATCH: [0, 0.24, 0] })[node],
    fit: 0.74, yaw: -0.55,
  },
  tessera: {
    nodes: ['TESS'],
    parts: [/^petal|^aft_port|^tunnel/, /^panel|^spar|^yoke/, /^bio/, /^robot/, /^tess_plate/],
    explode: null,   /* computed per piece, see below */
    fit: 0.7, yaw: -0.5,
  },
};

function viewer(fig, gl, seams) {
  const kind = fig.dataset.table, S = SPEC[kind], T = THEMES[fig.closest('.dark') ? 'dark' : 'light'];
  const N = (n) => gl.scene.getObjectByName(n);
  const canvas = document.createElement('canvas'); canvas.className = 'dcv'; canvas.setAttribute('aria-hidden', 'true'); fig.prepend(canvas);
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setClearColor(0x000000, 0); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(22, 1, 0.05, 200);
  const key = new THREE.DirectionalLight(0xffffff, 0); key.position.set(-3, 5, 4); scene.add(key);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8478, 0); scene.add(hemi);

  const spin = new THREE.Group(); scene.add(spin);
  const root = new THREE.Group(); spin.add(root);
  const pieces = [];           /* { group, parts[], dir } : what moves together */
  S.nodes.forEach((n) => {
    const node = N(n); if (!node) return;
    if (kind === 'thor') {
      const g = new THREE.Group(); root.add(g);
      if (n === 'T_HATCH') g.position.copy(HINGE);
      const list = []; adopt(node, g, seams, list, T);
      pieces.push({ g, base: g.position.clone(), parts: list, dir: new THREE.Vector3(...S.explode(null, n)) });
    } else {
      /* Tessera: every source mesh is its own piece so the hull can open plate by plate */
      const holder = new THREE.Group(); root.add(holder);
      const list = []; adopt(node, holder, seams, list, T);
      list.forEach((q) => { const g = new THREE.Group(); holder.add(g); g.add(q.mesh); pieces.push({ g, base: new THREE.Vector3(), parts: [q], dir: null }); });
    }
  });
  const all = pieces.flatMap((p) => p.parts);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), C = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const radius = size.length() / 2;
  if (kind === 'tessera') {
    /* exploded Tessera: hull plates lift off radially, arrays slide out, port and caps move along the axis, interior stays */
    const axis = size.x >= size.z ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    pieces.forEach((p) => {
      const n = p.parts[0].name, c = new THREE.Box3().setFromObject(p.g).getCenter(new THREE.Vector3()).sub(C);
      const along = c.dot(axis), radial = c.clone().sub(axis.clone().multiplyScalar(along));
      if (/^tess_plate/.test(n)) p.dir = radial.lengthSq() > 1e-6 ? radial.normalize().multiplyScalar(radius * 0.3) : new THREE.Vector3();
      else if (/^panel|^spar|^yoke/.test(n)) p.dir = radial.lengthSq() > 1e-6 ? radial.normalize().multiplyScalar(radius * 0.18) : new THREE.Vector3();
      else if (/^petal|^aft_port|^tunnel|^aft_cap/.test(n)) p.dir = axis.clone().multiplyScalar(Math.sign(along || 1) * radius * 0.32);
      else if (!p.dir) p.dir = new THREE.Vector3();
    });
  }

  root.position.sub(C);                                   /* centre the model on the turntable */
  scene.updateMatrixWorld(true);

  /* markers: one per list row, at the centre of the first matching part */
  const svg = fig.querySelector('.dmk'), rows = [...fig.closest('.dtab').querySelectorAll('.dparts li')];
  const marks = S.parts.map((re, i) => {
    const hit = all.filter((q) => re.test(q.name)); if (!hit.length) return null;
    const pick = kind === 'tessera' && i === 1 ? hit.sort((a, b) => new THREE.Box3().setFromObject(b.mesh).getCenter(new THREE.Vector3()).distanceTo(C) - new THREE.Box3().setFromObject(a.mesh).getCenter(new THREE.Vector3()).distanceTo(C))[0] : hit[0];
    const owner = pick.mesh; const local = owner.worldToLocal(new THREE.Box3().setFromObject(owner).getCenter(new THREE.Vector3()));
    const g = document.createElementNS(svg.namespaceURI, 'g'); g.setAttribute('class', 'mk');
    g.innerHTML = `<circle r="11"></circle><text dy="3.5" text-anchor="middle">${String(i + 1).padStart(2, '0')}</text>`;
    svg.appendChild(g);
    return { i, owner, local, g, hits: hit };
  }).filter(Boolean);
  let hot = -1;
  const setHot = (i) => {
    hot = i;
    rows.forEach((r) => r.classList.toggle('on', +r.dataset.part === i));
    marks.forEach((m) => m.g.classList.toggle('on', m.i === i));
  };
  rows.forEach((r) => { r.addEventListener('pointerenter', () => setHot(+r.dataset.part)); r.addEventListener('pointerleave', () => setHot(-1)); });
  marks.forEach((m) => { m.g.addEventListener('pointerenter', () => setHot(m.i)); m.g.addEventListener('pointerleave', () => setHot(-1)); });

  /* view state */
  const st = { sy: 0, sex: 0, ex: 0, exT: 0, m: 0, mT: 0, yaw: S.yaw, vy: 0, pitch: kind === 'tessera' ? 0.42 : 0.18, draw: 0, t0: 0, vis: false, drag: false };
  fig.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    st.exT = b.dataset.view === 'exploded' ? 1 : 0;
    fig.querySelectorAll('[data-view]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  }));
  fig.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => {
    st.mT = b.dataset.skin === 'solid' ? 1 : 0;
    fig.querySelectorAll('[data-skin]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  }));
  /* hover opens the exploded view; leaving closes it */
  fig.addEventListener('pointerenter', () => { st.sex = 1; });
  fig.addEventListener('pointerleave', () => { st.sex = 0; });
  /* a drag turns it; a click without a drag follows the link to the product page */
  let dragged = 0;
  fig.addEventListener('click', (e) => { if (dragged > 6) e.preventDefault(); });
  /* drag to turn, with a little inertia */
  let lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', (e) => { dragged = 0; st.drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); fig.classList.add('grab'); });
  canvas.addEventListener('pointermove', (e) => { if (!st.drag) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; dragged += Math.abs(dx) + Math.abs(dy); st.vy = dx * 0.006; st.yaw += st.vy; st.pitch = Math.max(-0.35, Math.min(0.6, st.pitch + dy * 0.004)); });
  const up = () => { st.drag = false; fig.classList.remove('grab'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  /* render pipeline (same as the Loop: fat lines, multisampling, silhouette pass) */
  let nRT = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const composer = new EffectComposer(R, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, cam));
  const outline = new ShaderPass(OUTLINE); outline.uniforms.uCol.value = T.ink.clone(); composer.addPass(outline); composer.addPass(new OutputPass());
  const nMat = new THREE.ShaderMaterial({ vertexShader: NVS, fragmentShader: NFS });
  let W = 0, H = 0;
  const resize = () => {
    const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
    const dp = Math.min(1.5, devicePixelRatio); R.setPixelRatio(dp); R.setSize(w, h, false); composer.setPixelRatio(dp); composer.setSize(w, h);
    const W2 = Math.round(w * dp), H2 = Math.round(h * dp); nRT.depthTexture.dispose(); nRT.dispose();
    nRT = new THREE.WebGLRenderTarget(W2, H2, { depthTexture: new THREE.DepthTexture(W2, H2) });
    outline.uniforms.tN.value = nRT.texture; outline.uniforms.tD.value = nRT.depthTexture; outline.uniforms.res.value.set(W2, H2);
    FATS.forEach((m) => m.resolution.set(w, h));
    cam.aspect = w / h; svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const half = Math.min(THREE.MathUtils.degToRad(cam.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
    const dist = radius / Math.sin(half) * (cam.aspect < 1.2 ? S.fit * (S === SPEC.thor ? 1.6 : 1.38) : S.fit);
    cam.position.set(0, 0, dist); cam.near = dist / 60; cam.far = dist * 6; cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    outline.uniforms.near.value = cam.near; outline.uniforms.far.value = cam.far;
  };
  const tmp = new THREE.Vector3();
  function frame(t) {
    resize();
    if (!st.t0) st.t0 = t;
    st.draw = Math.min(1, (t - st.t0) / 1200);
    st.ex += (Math.max(st.exT, st.sex) - st.ex) * 0.08; st.m += (st.mT - st.m) * 0.08;
    if (!st.drag) { st.vy *= 0.94; st.yaw += st.vy; if (Math.abs(st.vy) < 0.0004 && !RM) st.yaw += 0.0012; }
    spin.rotation.set(st.pitch, st.yaw + st.sy, 0);
    const e = ease(st.ex);
    pieces.forEach((p) => { p.g.position.copy(p.base).addScaledVector(p.dir, e); });
    /* skin */
    const m = ease(st.m), k = 1 - m;
    all.forEach((q) => {
      const hl = hot >= 0 && marks.some((mk) => mk.i === hot && mk.hits.includes(q));
      const mat = q.mesh.material; mat.color.copy(T.paper).lerp(T.metal, m); mat.emissive.copy(T.paper).multiplyScalar(k * T.glow);
      mat.metalness = 0.8 * m; mat.roughness = 0.9 - 0.58 * m; mat.envMapIntensity = m;
      q.edges.material.color.copy(hl ? ACC : T.ink); q.edges.material.linewidth = hl ? 1.8 : 1.15;
      q.edges.material.opacity = ((0.82 * k + 0.1) + (hl ? 0.3 : 0)) * st.draw;
      if (q.seam) q.seam.material.opacity = (0.3 * k + 0.03) * st.draw;
    });
    key.intensity = 2.3 * m; hemi.intensity = 0.7 * m;
    outline.uniforms.uStr.value = (0.85 * k + 0.12) * st.draw;
    R.setRenderTarget(nRT); R.setClearColor(0, 0); R.clear();
    const lines = []; scene.traverse((o) => { if ((o.isLine || o.isLineSegments2) && o.visible) { o.visible = false; lines.push(o); } });
    scene.overrideMaterial = nMat; R.render(scene, cam); scene.overrideMaterial = null; lines.forEach((o) => (o.visible = true));
    R.setRenderTarget(null); R.setClearColor(0x000000, 0);
    composer.render();
    marks.forEach((mk) => {
      mk.owner.updateMatrixWorld(true); tmp.copy(mk.local); mk.owner.localToWorld(tmp); tmp.project(cam);
      mk.g.setAttribute('transform', `translate(${((tmp.x * 0.5 + 0.5) * W).toFixed(1)} ${((-tmp.y * 0.5 + 0.5) * H).toFixed(1)})`);
      mk.g.style.opacity = st.draw;
    });
  }
  new IntersectionObserver((es) => (st.vis = es[0].isIntersecting)).observe(fig);
  fig.classList.add('live');
  return { fig, frame, st, setHot };
}

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
Promise.all([loader.loadAsync('/models/loop.glb'), fetch('/models/loop-seams.json').then((r) => r.json())]).then(([gl, seams]) => {
  const views = [...document.querySelectorAll('[data-table]')].map((f) => viewer(f, gl, seams));
  window.__tables = views; window.dispatchEvent(new Event('tables:ready'));
  const loop = (t) => { views.forEach((v) => v.st.vis && v.frame(t)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}).catch((e) => console.error(e));
