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
    near: { value: 0.05 }, far: { value: 200 }, uCol: { value: new THREE.Color() }, uStr: { value: 0.85 }, uPx: { value: 2.0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse,tN,tD;uniform vec2 res;uniform float near,far,uStr,uPx;uniform vec3 uCol;varying vec2 vUv;
  float lin(float d){float z=d*2.-1.;return (2.*near*far)/(far+near-z*(far-near));}
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 px=uPx/res;float d0r=texture2D(tD,vUv).x,d0=lin(d0r),b0=step(.99999,d0r);vec3 n0=texture2D(tN,vUv).xyz*2.-1.;float e=0.;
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
    fit: 1.12, yaw: -0.55,
  },
  tessera: {
    nodes: ['TESS'],
    parts: [/^petal|^aft_port|^tunnel/, /^panel|^spar|^yoke/, /^bio/, /^robot/, /^tess_plate/],
    explode: null,   /* computed per piece, see below */
    fit: 0.74, yaw: -0.5,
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
      pieces.push({ g, base: g.position.clone(), parts: list, dir: new THREE.Vector3(...S.explode(null, n)), order: { T_HATCH: 0, T_NOSE: 1, T_AFTU: 2, T_AFTL: 2, T_FWD: 3, T_MID: 3, T_INNER: 4 }[n] });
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
      p.order = /^petal|^aft_port|^tunnel|^aft_cap/.test(n) ? 0 : /^panel|^spar|^yoke/.test(n) ? 1 : 2;
      if (/^tess_plate/.test(n)) p.dir = radial.lengthSq() > 1e-6 ? radial.normalize().multiplyScalar(radius * 0.3) : new THREE.Vector3();
      else if (/^panel|^spar|^yoke/.test(n)) p.dir = radial.lengthSq() > 1e-6 ? radial.normalize().multiplyScalar(radius * 0.18) : new THREE.Vector3();
      else if (/^petal|^aft_port|^tunnel|^aft_cap/.test(n)) p.dir = axis.clone().multiplyScalar(Math.sign(along || 1) * radius * 0.32);
      else if (!p.dir) p.dir = new THREE.Vector3();
    });
  }

  root.position.sub(C);                                   /* centre the model on the turntable */
  scene.updateMatrixWorld(true);

  /* ---- the sheet: frame with zone marks, drawn to the figure's size ---- */
  const frameSvg = fig.querySelector('.dframe'), svg = fig.querySelector('.dmk'), labHost = fig.querySelector('.dlab');
  const drawFrame = (w, h) => {
    const o = 0.5, b = 16, cols = Math.max(4, Math.round(w / 140)), rowsN = Math.max(3, Math.round(h / 140));
    let d = `<rect x="${o}" y="${o}" width="${w - 1}" height="${h - 1}" class="fo"/><rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" class="fi"/>`;
    for (let i = 1; i < cols; i++) { const x = b + ((w - 2 * b) * i) / cols; d += `<path d="M${x} ${o}V${b}M${x} ${h - b}V${h - o}" class="tk"/>`; }
    for (let i = 1; i < rowsN; i++) { const y = b + ((h - 2 * b) * i) / rowsN; d += `<path d="M${o} ${y}H${b}M${w - b} ${y}H${w - o}" class="tk"/>`; }
    for (let i = 0; i < cols; i++) { const x = b + ((w - 2 * b) * (i + 0.5)) / cols; d += `<text x="${x}" y="11" text-anchor="middle">${i + 1}</text><text x="${x}" y="${h - 4.5}" text-anchor="middle">${i + 1}</text>`; }
    for (let i = 0; i < rowsN; i++) { const y = b + ((h - 2 * b) * (i + 0.5)) / rowsN + 3; const L = String.fromCharCode(65 + i); d += `<text x="8" y="${y}" text-anchor="middle">${L}</text><text x="${w - 8}" y="${y}" text-anchor="middle">${L}</text>`; }
    /* centre marks, as on a real sheet */
    d += `<path d="M${w / 2} ${o}V${b + 8}M${w / 2} ${h - b - 8}V${h - o}M${o} ${h / 2}H${b + 8}M${w - b - 8} ${h / 2}H${w - o}" class="cm"/>`;
    frameSvg.setAttribute('viewBox', `0 0 ${w} ${h}`); frameSvg.innerHTML = d;
  };

  /* ---- parts: callout per list row, anchored at the centre of the first matching part ---- */
  const host = fig.closest('.dtab');
  const rows = [...host.querySelectorAll('.dparts li')];
  const card = host.querySelector('.dcard');
  const NSV = svg.namespaceURI;
  const ctr = (o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
  const marks = S.parts.map((re, i) => {
    const hit = all.filter((q) => re.test(q.name)); if (!hit.length) return null;
    const pick = kind === 'tessera' && i === 1 ? hit.slice().sort((a, b) => ctr(b.mesh).length() - ctr(a.mesh).length())[0] : hit[0];
    const owner = pick.mesh; const local = owner.worldToLocal(ctr(owner));
    const line = document.createElementNS(NSV, 'path'); line.setAttribute('class', 'ld'); svg.appendChild(line);
    const dot = document.createElementNS(NSV, 'rect'); dot.setAttribute('class', 'an'); dot.setAttribute('width', 5); dot.setAttribute('height', 5); svg.appendChild(dot);
    const lab = document.createElement('button'); lab.type = 'button'; lab.className = 'dl';
    lab.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span>${rows[i] ? rows[i].dataset.name : ''}</span>`;
    labHost.appendChild(lab);
    return { i, owner, local, line, dot, lab, hits: hit, x: 0, y: 0, ly: null, side: 0, w: 0 };
  }).filter(Boolean);

  /* dashed assembly axes: where each piece came from in the exploded view */
  const axes = new THREE.Group(); root.add(axes);
  pieces.forEach((p) => {
    if (!p.dir || p.dir.lengthSq() < 1e-6) return;
    const a = ctr(p.g).sub(root.position), g = new THREE.BufferGeometry().setFromPoints([a, a.clone().add(p.dir)]);
    const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: T.ink, dashSize: radius * 0.012, gapSize: radius * 0.012, transparent: true, opacity: 0, depthWrite: false }));
    l.computeLineDistances(); axes.add(l); p.axis = l;
  });

  /* soft contact shadow under the model */
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  { const x = sc.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: 0.16 }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(size.x * 1.15, Math.max(size.z, size.x * 0.35) * 1.15, 1); shadow.position.y = -Math.max(size.y, size.z) * 0.62; scene.add(shadow);

  /* ---- state ---- */
  const st = { ex: 0, exT: 0, m: 0, mT: 0, yaw: S.yaw, vy: 0, pitch: kind === 'tessera' ? 0.42 : 0.2, draw: 0, t0: 0, vis: false, drag: false, f: 0 };
  let hot = -1, focus = -1;
  const look = new THREE.Vector3(), lookT = new THREE.Vector3();

  const fill = (i) => {
    if (!card) return;
    const r = i >= 0 ? rows[i] : null, d = r ? r.dataset : card.dataset;
    const body = card.querySelector('.dcb');
    const put = () => {
      card.querySelector('.dci').textContent = r ? String(i + 1).padStart(2, '0') : '—';
      card.querySelector('.dcn').textContent = r ? d.name : card.dataset.title;
      card.querySelector('.dcd').textContent = d.desc;
      card.querySelector('.dcf b').textContent = d.fig;
      card.querySelector('.dcf span').textContent = d.cap;
      card.classList.toggle('sel', !!r);
    };
    if (RM || !window.gsap) return put();
    window.gsap.to(body, { opacity: 0, filter: 'blur(6px)', duration: 0.18, onComplete: () => { put(); window.gsap.to(body, { opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }); } });
  };
  const paint = () => {
    const sel = hot >= 0 ? hot : focus;
    rows.forEach((r, k) => r.classList.toggle('on', k === sel));
    marks.forEach((m) => { m.lab.classList.toggle('on', m.i === sel); m.lab.classList.toggle('dim', sel >= 0 && m.i !== sel); m.line.classList.toggle('on', m.i === sel); m.dot.classList.toggle('on', m.i === sel); });
  };
  const setFocus = (i) => {
    focus = focus === i ? -1 : i;
    fig.classList.toggle('focus', focus >= 0);
    fill(focus); paint();
  };
  const setHot = (i) => { hot = i; paint(); };
  marks.forEach((m) => {
    m.lab.addEventListener('pointerenter', () => setHot(m.i)); m.lab.addEventListener('pointerleave', () => setHot(-1));
    m.lab.addEventListener('click', () => setFocus(m.i));
  });
  rows.forEach((r, k) => { r.addEventListener('click', () => setFocus(k)); r.addEventListener('pointerenter', () => setHot(k)); r.addEventListener('pointerleave', () => setHot(-1)); });
  host.querySelector('.dcx')?.addEventListener('click', () => focus >= 0 && setFocus(focus));

  const seg = (attr, on) => fig.querySelectorAll(`[${attr}]`).forEach((x) => { x.classList.toggle('on', x === on); x.setAttribute('aria-pressed', x === on); });
  fig.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { st.exT = b.dataset.view === 'exploded' ? 1 : 0; seg('data-view', b); }));
  fig.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => { st.mT = b.dataset.skin === 'solid' ? 1 : 0; seg('data-skin', b); }));

  /* drag to turn; a click without a drag picks the part under the pointer */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let lx = 0, ly = 0, moved = 0;
  canvas.addEventListener('pointerdown', (e) => { st.drag = true; moved = 0; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); fig.classList.add('grab'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!st.drag) {
      if (!HOVER) return;
      const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(all.map((q) => q.mesh), false)[0];
      const m = h && marks.find((mk) => mk.hits.some((q) => q.mesh === h.object));
      fig.classList.toggle('pt', !!m); if ((m ? m.i : -1) !== hot) setHot(m ? m.i : -1);
      return;
    }
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    st.vy = dx * 0.006; st.yaw += st.vy; st.pitch = Math.max(-0.35, Math.min(0.7, st.pitch + dy * 0.004));
  });
  const up = (e) => {
    if (st.drag && moved < 5 && e.type === 'pointerup') {
      const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(all.map((q) => q.mesh), false)[0];
      const m = h && marks.find((mk) => mk.hits.some((q) => q.mesh === h.object));
      if (m) setFocus(m.i); else if (focus >= 0) setFocus(focus);
    }
    st.drag = false; fig.classList.remove('grab');
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (hot >= 0 && !st.drag) setHot(-1); fig.classList.remove('pt'); });

  /* ---- render pipeline (as in the Loop: fat lines, multisampling, silhouette pass) ---- */
  let nRT = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const composer = new EffectComposer(R, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, cam));
  const outline = new ShaderPass(OUTLINE); outline.uniforms.uCol.value = T.ink.clone(); composer.addPass(outline); composer.addPass(new OutputPass());
  const nMat = new THREE.ShaderMaterial({ vertexShader: NVS, fragmentShader: NFS });
  let W = 0, H = 0, dist0 = 1, narrow = false;
  const resize = () => {
    const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; narrow = w < 700;
    const dp = Math.min(2, devicePixelRatio); R.setPixelRatio(dp); R.setSize(w, h, false); composer.setPixelRatio(dp); composer.setSize(w, h);
    const W2 = Math.round(w * dp), H2 = Math.round(h * dp); nRT.depthTexture.dispose(); nRT.dispose();
    nRT = new THREE.WebGLRenderTarget(W2, H2, { depthTexture: new THREE.DepthTexture(W2, H2) });
    outline.uniforms.tN.value = nRT.texture; outline.uniforms.tD.value = nRT.depthTexture; outline.uniforms.res.value.set(W2, H2); outline.uniforms.uPx.value = 1.6 * dp;
    FATS.forEach((m) => m.resolution.set(w, h));
    cam.aspect = w / h; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); drawFrame(w, h);
    /* leave room for the callout columns either side */
    const half = Math.min(THREE.MathUtils.degToRad(cam.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect * (narrow ? 1 : 0.66)));
    dist0 = (radius / Math.sin(half)) * (narrow ? 1.02 : S.fit);
    cam.near = dist0 / 60; cam.far = dist0 * 6; cam.updateProjectionMatrix();
    outline.uniforms.near.value = cam.near; outline.uniforms.far.value = cam.far;
  };

  const tmp = new THREE.Vector3(), clamp01 = (x) => Math.max(0, Math.min(1, x));
  const maxO = Math.max(...pieces.map((p) => p.order || 0)), LAG = 0.32;
  function frame(t) {
    resize();
    if (!st.t0) st.t0 = t;
    st.draw = Math.min(1, (t - st.t0) / 1200);
    st.ex += (st.exT - st.ex) * 0.045; st.m += (st.mT - st.m) * 0.08; st.f += ((focus >= 0 ? 1 : 0) - st.f) * 0.07;
    if (!st.drag) { st.vy *= 0.94; st.yaw += st.vy; if (Math.abs(st.vy) < 0.0004 && !RM && focus < 0) st.yaw += 0.0011; }
    spin.rotation.set(st.pitch, st.yaw, 0);
    /* sequential explode: one group after another */
    pieces.forEach((p) => {
      const o = p.order || 0, e = ease(clamp01((st.ex * (1 + maxO * LAG) - o * LAG)));
      p.g.position.copy(p.base).addScaledVector(p.dir, e);
      if (p.axis) p.axis.material.opacity = 0.45 * e * (1 - st.m * 0.6);
    });
    /* camera: pull in towards the picked part */
    lookT.set(0, 0, 0);
    if (focus >= 0) { const mk = marks.find((x) => x.i === focus); mk.owner.updateMatrixWorld(true); lookT.copy(mk.local); mk.owner.localToWorld(lookT); lookT.multiplyScalar(0.55); }
    look.lerp(lookT, 0.08);
    const dd = dist0 * (1 - 0.18 * ease(st.f));
    cam.position.set(look.x, look.y, look.z + dd); cam.lookAt(look);
    /* skin */
    const m = ease(st.m), k = 1 - m, sel = hot >= 0 ? hot : focus;
    all.forEach((q) => {
      const hl = sel >= 0 && marks.some((mk) => mk.i === sel && mk.hits.includes(q));
      const ghost = focus >= 0 && !hl ? 1 - 0.78 * st.f : 1;
      const mat = q.mesh.material; mat.color.copy(T.paper).lerp(T.metal, m); mat.emissive.copy(T.paper).multiplyScalar(k * T.glow);
      mat.metalness = 0.8 * m; mat.roughness = 0.9 - 0.58 * m; mat.envMapIntensity = m;
      mat.transparent = ghost < 1; mat.opacity = ghost < 1 ? 0.25 + 0.75 * ghost : 1; mat.depthWrite = ghost >= 1;
      q.edges.material.color.copy(hl ? ACC : T.ink); q.edges.material.linewidth = hl ? 1.6 : 0.85;
      q.edges.material.opacity = ((hl ? 0.95 : 0.55 * k + 0.08) * ghost) * st.draw;
      if (q.seam) q.seam.material.opacity = (0.22 * k + 0.03) * ghost * st.draw;
    });
    shadow.material.opacity = (0.14 + 0.1 * m) * st.draw;
    key.intensity = 2.3 * m; hemi.intensity = 0.7 * m;
    outline.uniforms.uStr.value = (0.95 * k + 0.15) * st.draw * (1 - 0.6 * st.f);
    R.setRenderTarget(nRT); R.setClearColor(0, 0); R.clear();
    const hide = []; scene.traverse((o) => { if ((o.isLine || o.isLineSegments2 || o === shadow) && o.visible) { o.visible = false; hide.push(o); } });
    scene.overrideMaterial = nMat; R.render(scene, cam); scene.overrideMaterial = null; hide.forEach((o) => (o.visible = true));
    R.setRenderTarget(null); R.setClearColor(0x000000, 0);
    composer.render();
    layout();
  }

  /* callouts: labels sit in two columns beside the model, elbow leaders run to the parts */
  const PAD = 34, GAP = 34;
  function layout() {
    marks.forEach((mk) => {
      mk.owner.updateMatrixWorld(true); tmp.copy(mk.local); mk.owner.localToWorld(tmp); tmp.project(cam);
      mk.x = (tmp.x * 0.5 + 0.5) * W; mk.y = (-tmp.y * 0.5 + 0.5) * H;
      if (!mk.w) mk.w = mk.lab.offsetWidth || 120;
    });
    const top = PAD + 44, bot = H - PAD - (narrow ? 20 : 92);
    [-1, 1].forEach((side) => {
      const list = marks.filter((mk) => (mk.side = narrow ? 0 : mk.x < W / 2 ? -1 : 1) === side).sort((a, b) => a.y - b.y);
      let y = top - GAP;
      list.forEach((mk) => { mk.ty = Math.max(mk.y, y + GAP); y = mk.ty; });
      for (let i = list.length - 1, lim = bot + GAP; i >= 0; i--) { list[i].ty = Math.min(list[i].ty, lim - GAP); lim = list[i].ty; }
    });
    marks.forEach((mk) => {
      mk.ly = mk.ly == null ? mk.ty : mk.ly + (mk.ty - mk.ly) * 0.18;
      const o = st.draw;
      mk.dot.setAttribute('x', (mk.x - 2.5).toFixed(1)); mk.dot.setAttribute('y', (mk.y - 2.5).toFixed(1)); mk.dot.style.opacity = o;
      if (narrow) {
        mk.lab.style.transform = `translate(${(mk.x + 8).toFixed(1)}px,${(mk.y - 9).toFixed(1)}px)`; mk.line.setAttribute('d', ''); mk.lab.style.opacity = o; return;
      }
      const lx = mk.side < 0 ? PAD + 4 : W - PAD - 4 - mk.w, ex = mk.side < 0 ? lx + mk.w + 10 : lx - 10, kx = mk.side < 0 ? ex + 26 : ex - 26;
      mk.lab.style.transform = `translate(${lx.toFixed(1)}px,${(mk.ly - 9).toFixed(1)}px)`; mk.lab.style.opacity = o;
      mk.line.setAttribute('d', `M${ex.toFixed(1)} ${mk.ly.toFixed(1)}H${kx.toFixed(1)}L${mk.x.toFixed(1)} ${mk.y.toFixed(1)}`);
      mk.line.style.opacity = o;
    });
  }

  new IntersectionObserver((es) => (st.vis = es[0].isIntersecting)).observe(fig);
  fig.classList.add('live');
  fill(-1);
  return { frame, st };
}

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
Promise.all([loader.loadAsync('/models/loop.glb'), fetch('/models/loop-seams.json').then((r) => r.json())]).then(([gl, seams]) => {
  const views = [...document.querySelectorAll('[data-table]')].map((f) => viewer(f, gl, seams));
  const loop = (t) => { views.forEach((v) => v.st.vis && v.frame(t)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}).catch((e) => console.error(e));
