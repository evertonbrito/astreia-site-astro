/* Drawn 3D · Tessera and Thor as engineering drawings that turn into solid 3D.
   Any element with data-model="tessera|thor" becomes a view.
   data-theme="light|dark"  ink on paper, or light lines on black
   data-mode="hover|scroll"  materialise on hover (products) or as the page scrolls (hero)
   data-fit                  framing (smaller = closer)
   Same models as the Loop (public/models/loop.glb). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const THEMES = {
  light: { ink: new THREE.Color(0x0b0d0c), paper: new THREE.Color(0xf6f5f1), metal: new THREE.Color(0xa9a7a0), glow: 0.92 },
  dark:  { ink: new THREE.Color(0xe9e8e2), paper: new THREE.Color(0x07090a), metal: new THREE.Color(0x9c9a94), glow: 0.0 },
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
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 px=1./res;float d0r=texture2D(tD,vUv).x,d0=lin(d0r),b0=step(.99999,d0r);vec3 n0=texture2D(tN,vUv).xyz*2.-1.;float e=0.;
   for(int i=0;i<4;i++){vec2 o=i==0?vec2(px.x,0.):i==1?vec2(-px.x,0.):i==2?vec2(0.,px.y):vec2(0.,-px.y);float dr=texture2D(tD,vUv+o).x,d=lin(dr),b=step(.99999,dr);vec3 n=texture2D(tN,vUv+o).xyz*2.-1.;
    e=max(e,abs(b-b0));if(b<.5&&b0<.5){e=max(e,smoothstep(.02,.05,abs(d-d0)/min(d,d0))*.7);e=max(e,smoothstep(.25,.45,1.-dot(n,n0))*.35);}}
   float a=max(c.a,clamp(e,0.,1.)*uStr);gl_FragColor=vec4(mix(c.rgb,uCol,clamp(e,0.,1.)*uStr),a);}`,
};

function viewer(host, build, fit = 0.6) {
  const T = THEMES[host.dataset.theme || 'light'], MODE = host.dataset.mode || 'hover';
  if (host.dataset.fit) fit = +host.dataset.fit;
  const canvas = document.createElement('canvas');
  canvas.className = 'p3d';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(20, 1, 0.05, 200);
  const key = new THREE.DirectionalLight(0xffffff, 0); key.position.set(-3, 5, 4); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 0));

  const pivot = new THREE.Group(); scene.add(pivot);
  const parts = build(pivot, T);   // [{mesh, edges, hidden}]
  // centre and frame the object
  const box = new THREE.Box3().setFromObject(pivot), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  pivot.children.forEach((c) => c.position.sub(ctr));
  const radius = size.length() / 2;
  /* callouts (astrobase / axialdrone): leader lines from named parts to small labels */
  const CALL = { tessera: [[/^petal/, 'Universal docking port'], [/^panel/, 'Solar arrays', 'far'], [/^bioreactor/, 'Bioreactor'], [/^robot_rail/, 'Robotic arm']],
                 thor: [[/^t_nose$/, 'Nose'], [/^bay_floor/, 'Payload bay · 50 kg'], [/^chute_can/, 'Parachute canister'], [/^rcs$|^rcs\.00[0-5]/, 'RCS thrusters']] }[host.dataset.model] || [];
  pivot.updateMatrixWorld(true);
  const anchors = CALL.map(([re, label, far]) => {
    const all = parts.filter((q) => re.test(q.name)), c = new THREE.Vector3();
    const hit = far ? all.sort((a, b) => new THREE.Box3().setFromObject(b.mesh).getCenter(c).length() - new THREE.Box3().setFromObject(a.mesh).getCenter(c).length())[0] : all[0];
    const b = new THREE.Box3(); if (hit) b.expandByObject(hit.mesh);
    if (b.isEmpty()) return null;
    return { p: pivot.worldToLocal(b.getCenter(new THREE.Vector3())), label };
  }).filter(Boolean);
  let svg = null, calls = [];
  if (anchors.length && host.closest('.hpvc')) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'p3c'); svg.setAttribute('aria-hidden', 'true');
    host.appendChild(svg);
    calls = anchors.map((a, i) => {
      const path = document.createElementNS(svg.namespaceURI, 'path'), dot = document.createElementNS(svg.namespaceURI, 'circle');
      dot.setAttribute('r', '2.5');
      const lab = document.createElement('span'); lab.className = 'p3l'; lab.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b>${a.label}`;
      svg.append(path, dot); host.appendChild(lab);
      return { ...a, path, dot, lab, up: i % 2 === 0, len: 0 };
    });
  }
  const tmp = new THREE.Vector3();
  function callouts() {
    if (!calls.length) return;
    const w = host.clientWidth, h = host.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const draw = Math.max(0, Math.min(1, (st.draw - 0.35) / 0.65));
    const lastRight = { up: -1e9, down: -1e9 };
    calls.map((c) => { tmp.copy(c.p).applyMatrix4(pivot.matrixWorld).project(cam); c.sx = tmp.x; c.sy = tmp.y; return c; })
      .sort((a, b) => a.sx - b.sx)
      .forEach((c) => {
        const ox = canvas.offsetLeft || 0, x = ox + (c.sx * 0.5 + 0.5) * canvas.clientWidth;
        const row = c.up ? 'up' : 'down', lw = c.lab.offsetWidth || 120;
        c.lx = Math.min(w - lw - 16, Math.max(16, x - 8, lastRight[row] + 14));
        lastRight[row] = c.lx + lw;
      });
    calls.forEach((c, i) => {
      tmp.set(c.sx, c.sy, 0);
      const ox = (canvas.offsetLeft || 0), oy = (canvas.offsetTop || 0);
      const x = ox + (tmp.x * 0.5 + 0.5) * canvas.clientWidth, y = oy + (-tmp.y * 0.5 + 0.5) * canvas.clientHeight;
      const ly = c.up ? h * 0.1 : h * 0.86, lx = c.lx;
      const ey = c.up ? ly + 22 : ly - 8, d = `M${x.toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${ey.toFixed(1)} L${(lx + 4).toFixed(1)} ${ey.toFixed(1)}`;
      c.path.setAttribute('d', d);
      const L = Math.abs(ey - y) + Math.abs(lx + 4 - x) + 1;
      c.path.style.strokeDasharray = L; c.path.style.strokeDashoffset = (L * (1 - Math.min(1, draw * 1.6 - i * 0.15))).toFixed(1);
      c.dot.setAttribute('cx', x.toFixed(1)); c.dot.setAttribute('cy', y.toFixed(1));
      c.lab.style.transform = `translate(${lx.toFixed(1)}px, ${(c.up ? ly : ly).toFixed(1)}px)`;
      c.lab.style.opacity = Math.max(0, Math.min(1, draw * 1.6 - i * 0.15 - 0.2)).toFixed(2);
    });
  }

  let nRT = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const composer = new EffectComposer(R);
  composer.addPass(new RenderPass(scene, cam));
  const outline = new ShaderPass(OUTLINE); outline.uniforms.uCol.value = T.ink.clone(); composer.addPass(outline);
  composer.addPass(new OutputPass());
  const nMat = new THREE.ShaderMaterial({ vertexShader: NVS, fragmentShader: NFS });

  let W = 0, H = 0;
  function resize() {
    const w = canvas.clientWidth || host.clientWidth, h = canvas.clientHeight || host.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    const dp = Math.min(2, devicePixelRatio);
    R.setPixelRatio(dp); R.setSize(w, h, false); composer.setPixelRatio(dp); composer.setSize(w, h);
    const W2 = Math.round(w * dp), H2 = Math.round(h * dp);
    nRT.depthTexture.dispose(); nRT.dispose();
    nRT = new THREE.WebGLRenderTarget(W2, H2, { depthTexture: new THREE.DepthTexture(W2, H2) });
    outline.uniforms.tN.value = nRT.texture; outline.uniforms.tD.value = nRT.depthTexture; outline.uniforms.res.value.set(W2, H2);
    cam.aspect = w / h;
    const dist = (radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2))) * (cam.aspect < 1.4 ? fit * 1.35 : fit);
    cam.position.set(0, radius * 0.55, dist); cam.lookAt(0, 0, 0);
    cam.near = dist / 50; cam.far = dist * 4; outline.uniforms.near.value = cam.near; outline.uniforms.far.value = cam.far;
    cam.updateProjectionMatrix();
  }

  /* m: 0 = drawing, 1 = solid */
  const st = { m: 0, want: 0, yaw: 0, px: 0, py: 0, tx: 0, ty: 0, vis: false, draw: 0, t0: 0 };
  function apply() {
    const m = st.m, k = 1 - m;
    for (const p of parts) {
      const mat = p.mesh.material;
      mat.color.copy(T.paper).lerp(T.metal, m);
      mat.emissive.copy(T.paper).multiplyScalar(k * T.glow);
      mat.metalness = 0.75 * m; mat.roughness = 0.9 - 0.55 * m; mat.envMapIntensity = m;
      p.edges.material.opacity = (0.72 * k + 0.06) * st.draw;
      p.hidden.material.opacity = 0.16 * k * st.draw;
      if (p.seam) p.seam.material.opacity = 0.3 * k + 0.03;
    }
    key.intensity = 2.4 * m; scene.children[1].intensity = 0.6 * m;
    outline.uniforms.uStr.value = (0.85 * k + 0.12) * st.draw;
  }
  function renderNormals() {
    R.setRenderTarget(nRT); R.setClearColor(0, 0); R.clear();
    const lines = []; scene.traverse((o) => { if (o.isLine && o.visible) { o.visible = false; lines.push(o); } });
    scene.overrideMaterial = nMat; R.render(scene, cam); scene.overrideMaterial = null;
    lines.forEach((o) => (o.visible = true));
    R.setRenderTarget(null); R.setClearColor(0x000000, 0);
  }
  function frame(t) {
    resize();
    if (!st.t0) st.t0 = t;
    st.draw = RM ? 1 : Math.min(1, (t - st.t0) / 1400);            // lines draw in on first view
    if (MODE === 'scroll') st.want = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.55)));
    st.m += (st.want - st.m) * (MODE === 'scroll' ? 0.18 : 0.08);
    st.px += (st.tx - st.px) * 0.06; st.py += (st.ty - st.py) * 0.06;
    if (!RM) st.yaw = Math.sin(t / 5200) * 0.22;
    pivot.rotation.set(0.08 + st.py * 0.12, -0.55 + st.yaw + st.px * 0.35, 0);
    apply(); renderNormals(); composer.render(); callouts();
  }
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    st.tx = (e.clientX - r.left) / r.width - 0.5; st.ty = (e.clientY - r.top) / r.height - 0.5;
  });
  const card = host.closest('.hpvc') || host;
  if (MODE === 'scroll') {
    /* nothing to bind: scroll drives it */
  } else if (HOVER) {
    card.addEventListener('pointerenter', () => (st.want = 1));
    card.addEventListener('pointerleave', () => { st.want = 0; st.tx = st.ty = 0; });
  } else {
    card.addEventListener('click', () => (st.want = st.want ? 0 : 1));
  }
  new IntersectionObserver((es) => (st.vis = es[0].isIntersecting)).observe(host);
  return { frame, st, canvas, host, R, composer };
}

/* build helpers */
function drawPart(geo, seam, T) {
  const mat = new THREE.MeshStandardMaterial({ color: T.paper, emissive: T.paper, roughness: 0.9, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const eg = new THREE.EdgesGeometry(geo, 32);
  const edges = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: T.ink, transparent: true, opacity: 0.78 }));
  const hidden = new THREE.LineSegments(eg, new THREE.LineDashedMaterial({ color: T.ink, transparent: true, opacity: 0.16, dashSize: 0.016, gapSize: 0.012, depthWrite: false, depthFunc: THREE.GreaterDepth }));
  hidden.computeLineDistances();
  mesh.add(edges, hidden);
  let s = null;
  if (seam) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(seam, 3));
    s = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: T.ink, transparent: true, opacity: 0.3, depthWrite: false }));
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

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
Promise.all([loader.loadAsync('/models/loop.glb'), fetch('/models/loop-seams.json').then((r) => r.json())]).then(([gl, seams]) => {
  const N = (n) => gl.scene.getObjectByName(n);
  const BUILD = {
    tessera: (pivot, T) => { const out = [], g = new THREE.Group(); pivot.add(g); adopt(N('TESS'), g, seams, out, T); return out; },
    thor: (pivot, T) => {
      const out = [], g = new THREE.Group(); pivot.add(g);
      ['T_NOSE', 'T_FWD', 'T_MID', 'T_AFTU', 'T_AFTL', 'T_INNER'].forEach((n) => adopt(N(n), g, seams, out, T));
      const hatch = new THREE.Group(); hatch.position.copy(HINGE); g.add(hatch); adopt(N('T_HATCH'), hatch, seams, out, T);
      return out;
    },
  };
  const views = [...document.querySelectorAll('[data-model]')].map((host) => {
    const v = viewer(host, BUILD[host.dataset.model], host.dataset.model === 'thor' ? 0.8 : 0.6);
    host.classList.add('has3d'); (host.closest('.hpvc') || host).classList.add('has3d');
    return v;
  });
  window.dispatchEvent(new CustomEvent('drawn3d:ready', { detail: views }));
  /* hero hand-off: when the page pulls back into the globe, the flying Tessera
     becomes a snapshot of this same drawing, so the object never changes look. */
  const hero = views.find((v) => v.host.id === 'hvis');
  if (hero) {
    const img = hero.host.querySelector('img'), fly = document.getElementById('tFly');
    let snapped = false;
    const orig = hero.frame;
    hero.frame = (t) => {
      orig(t);
      const pulling = (window.__gPull || 0) > 0.002;
      if (pulling && !snapped) {
        const url = hero.canvas.toDataURL('image/png');
        if (fly) fly.src = url; snapped = true;
      }
      if (!pulling) snapped = false;
      hero.canvas.style.opacity = pulling ? 0 : 1;
    };
  }
  const loop = (t) => { views.forEach((v) => (v.st.vis || v.host.id === 'hvis') && v.frame(t)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}).catch((e) => console.error(e));
