/* Products · "the hangar" (axialdrone + endurosat + astrobase).
   One dark stage held by the scroll. Thor is drawn, explodes into its parts with callouts,
   closes and turns to metal, then flies to Tessera's port and docks; Tessera gets its own
   callouts and turns solid. A drawing-sheet title block carries the specs. */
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
  light: { ink: new THREE.Color(0x0b0d0c), paper: new THREE.Color(0xf6f5f1), metal: new THREE.Color(0xa9a7a0), glow: 0.92 },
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


const STAGE = document.getElementById('hstage');
const T = THEMES.dark;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
Promise.all([loader.loadAsync('/models/loop.glb'), fetch('/models/loop-seams.json').then((r) => r.json())]).then(([gl, seams]) => {
  const N = (n) => gl.scene.getObjectByName(n);
  const canvas = document.createElement('canvas'); canvas.className = 'hcv'; canvas.setAttribute('aria-hidden', 'true');
  STAGE.prepend(canvas);
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setClearColor(0x000000, 0); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 200);
  const key = new THREE.DirectionalLight(0xffffff, 0); key.position.set(-3, 5, 4); scene.add(key);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x50555a, 0); scene.add(hemi);

  /* --- Tessera at the origin --- */
  const tess = new THREE.Group(); scene.add(tess);
  const tParts = []; adopt(N('TESS'), tess, seams, tParts, T);
  const tBox = new THREE.Box3().setFromObject(tess), tC = tBox.getCenter(new THREE.Vector3()), tR = tBox.getSize(new THREE.Vector3()).length() / 2;
  const find = (list, re, far) => {
    const all = list.filter((q) => re.test(q.name)); if (!all.length) return null;
    const c = new THREE.Vector3(), ctr = (q) => new THREE.Box3().setFromObject(q.mesh).getCenter(c).clone();
    if (far) all.sort((a, b) => ctr(b).distanceTo(tC) - ctr(a).distanceTo(tC));
    return all[0];
  };
  const portPart = find(tParts, /^petal/);
  const port = portPart ? new THREE.Box3().setFromObject(portPart.mesh).getCenter(new THREE.Vector3()) : tC.clone().add(new THREE.Vector3(tR * 0.5, 0, 0));
  const pdir = port.clone().sub(tC); pdir.y = 0; pdir.normalize();

  /* --- Thor, built in its own frame (nose at x=0, body along +x) --- */
  const thor = new THREE.Group(); scene.add(thor);
  const groups = {};
  ['T_NOSE', 'T_FWD', 'T_MID', 'T_AFTU', 'T_AFTL', 'T_INNER'].forEach((n) => { const g = new THREE.Group(); thor.add(g); groups[n] = { g, parts: [] }; adopt(N(n), g, seams, groups[n].parts, T); });
  const hinge = new THREE.Group(); hinge.position.copy(HINGE); thor.add(hinge);
  groups.T_HATCH = { g: hinge, parts: [] }; adopt(N('T_HATCH'), hinge, seams, groups.T_HATCH.parts, T);
  const thParts = Object.values(groups).flatMap((x) => x.parts);
  const EXP = { T_NOSE: [-0.42, 0.0, 0], T_FWD: [-0.18, 0.0, 0], T_MID: [0.06, 0.0, 0], T_AFTU: [0.34, 0.16, 0], T_AFTL: [0.34, -0.16, 0], T_INNER: [0.0, -0.02, 0] };
  /* docked pose: nose in the port, body pointing away from the station */
  const yaw = Math.atan2(-pdir.z, pdir.x);
  const DOCK = { pos: port.clone(), rot: yaw };
  const SHOW = { pos: port.clone().add(pdir.clone().multiplyScalar(tR * 1.9)).add(new THREE.Vector3(0, tR * 0.35, 0)), rot: yaw };

  /* --- callouts --- */
  scene.updateMatrixWorld(true);
  const svg = document.getElementById('hcall'), labs = document.getElementById('hlabs');
  const CALL = [
    ['thor', thParts, /^t_nose$/, 'Nose'], ['thor', thParts, /^bay_floor/, 'Payload bay · 50 kg'], ['thor', thParts, /^t_hatch$/, 'Bay hatch'],
    ['thor', thParts, /^chute_can/, 'Parachute canister'], ['thor', thParts, /^rcs_tank/, 'RCS propellant'],
    ['tess', tParts, /^petal/, 'Universal docking port'], ['tess', tParts, /^panel/, 'Solar arrays', true], ['tess', tParts, /^bioreactor/, 'Bioreactor'], ['tess', tParts, /^robot_rail/, 'Robotic arm'],
  ].map(([who, list, re, label, far], i) => {
    const part = find(list, re, far); if (!part) return null;
    const local = new THREE.Box3().setFromObject(part.mesh).getCenter(new THREE.Vector3());
    const owner = part.mesh.parent; owner.updateMatrixWorld(true);
    const p = owner.worldToLocal(local.clone());
    const path = document.createElementNS(svg.namespaceURI, 'path'), dot = document.createElementNS(svg.namespaceURI, 'circle'); dot.setAttribute('r', '2.5');
    svg.append(path, dot);
    const lab = document.createElement('span'); lab.className = 'hl'; labs.appendChild(lab);
    return { who, owner, p, label, path, dot, lab, n: 0 };
  }).filter(Boolean);
  let k = 0; ['thor', 'tess'].forEach((w) => { let j = 0; CALL.filter((c) => c.who === w).forEach((c) => { c.n = ++j; c.up = (k++ % 2) === 0; c.lab.innerHTML = `<b>${String(c.n).padStart(2, '0')}</b>${c.label}`; }); });

  /* --- outline pass --- */
  let nRT = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const composer = new EffectComposer(R, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType })); composer.addPass(new RenderPass(scene, cam));
  const outline = new ShaderPass(OUTLINE); outline.uniforms.uCol.value = T.ink.clone(); composer.addPass(outline); composer.addPass(new OutputPass());
  const nMat = new THREE.ShaderMaterial({ vertexShader: NVS, fragmentShader: NFS });
  let W = 0, H = 0;
  const resize = () => {
    const w = STAGE.clientWidth, h = STAGE.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
    const dp = Math.min(2, devicePixelRatio); R.setPixelRatio(dp); R.setSize(w, h, false); composer.setPixelRatio(dp); composer.setSize(w, h);
    const W2 = Math.round(w * dp), H2 = Math.round(h * dp); nRT.depthTexture.dispose(); nRT.dispose();
    nRT = new THREE.WebGLRenderTarget(W2, H2, { depthTexture: new THREE.DepthTexture(W2, H2) });
    outline.uniforms.tN.value = nRT.texture; outline.uniforms.tD.value = nRT.depthTexture; outline.uniforms.res.value.set(W2, H2);
    FATS.forEach((m) => m.resolution.set(w, h)); cam.aspect = w / h; if (w > 900) cam.setViewOffset(w, h, -w * 0.16, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  };

  /* --- per-object drawing state --- */
  const style = (list, m, draw) => {
    const kk = 1 - m;
    for (const q of list) {
      const mat = q.mesh.material; mat.color.copy(T.paper).lerp(T.metal, m); mat.emissive.copy(T.paper).multiplyScalar(kk * T.glow);
      mat.metalness = 0.8 * m; mat.roughness = 0.9 - 0.58 * m; mat.envMapIntensity = m;
      q.edges.material.opacity = (0.82 * kk + 0.08) * draw;
      if (q.seam) q.seam.material.opacity = (0.3 * kk + 0.03) * draw;
      q.mesh.visible = draw > 0.002;
    }
  };

  const tgt = new THREE.Vector3(), camPos = new THREE.Vector3(), tmp = new THREE.Vector3();
  const thorC = new THREE.Vector3(LEN * 0.5, 0, 0);
  const st = { p: 0 };
  window.__hangar = st;
  const textFor = document.querySelectorAll('[data-hk]');
  let lastK = -1;

  function frame(t) {
    resize();
    const p = st.p;
    /* timeline */
    const drawThor = seg(p, 0.0, 0.08);
    const ex = ease(seg(p, 0.1, 0.26)) * (1 - ease(seg(p, 0.36, 0.46)));
    const open = ex;
    const mThor = ease(seg(p, 0.42, 0.52));
    const fly = ease(seg(p, 0.54, 0.72));
    const drawTess = seg(p, 0.5, 0.62), mTess = ease(seg(p, 0.8, 0.92));
    /* thor pose */
    Object.entries(EXP).forEach(([n, v]) => groups[n].g.position.set(v[0] * ex, v[1] * ex, v[2] * ex));
    hinge.rotation.z = -0.55 * open; hinge.position.set(HINGE.x, HINGE.y + 0.12 * open, HINGE.z);
    thor.position.lerpVectors(SHOW.pos, DOCK.pos, fly);
    thor.rotation.set(0, SHOW.rot, 0);
    /* camera: around Thor, then pulls back to frame the docked pair, then settles on Tessera */
    thor.updateMatrixWorld(true);
    const tw = thor.localToWorld(thorC.clone());
    const half = Math.min(THREE.MathUtils.degToRad(cam.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
    const thorFit = (LEN * 0.75) / Math.sin(half) * (cam.aspect < 1 ? 1.0 : 0.72);
    const pairFit = (tR * 1.25) / Math.sin(half) * (cam.aspect < 1 ? 0.95 : 0.8);
    const tessFit = (tR * 1.0) / Math.sin(half) * (cam.aspect < 1 ? 0.9 : 0.7);
    const a1 = ease(seg(p, 0.52, 0.74)), a2 = ease(seg(p, 0.78, 0.98));
    tgt.copy(tw).lerp(tC.clone().lerp(port, 0.35), a1).lerp(tC, a2);
    const dist = lerp(lerp(thorFit, pairFit, a1), tessFit, a2);
    const orbit = -0.95 + p * 0.9 + (RM ? 0 : Math.sin(t / 6000) * 0.04);
    const elev = 0.32 - 0.1 * a1;
    camPos.set(Math.sin(orbit) * Math.cos(elev), Math.sin(elev), Math.cos(orbit) * Math.cos(elev)).multiplyScalar(dist).add(tgt);
    cam.position.copy(camPos); cam.near = dist / 60; cam.far = dist * 6; cam.lookAt(tgt); cam.updateProjectionMatrix();
    outline.uniforms.near.value = cam.near; outline.uniforms.far.value = cam.far;
    /* looks */
    style(thParts, mThor, drawThor);
    style(tParts, mTess, drawTess * 0.999 + 0.001 * 0);
    const mAll = Math.max(mThor * (1 - drawTess * 0.0), mTess);
    key.intensity = 2.4 * Math.max(mThor, mTess); hemi.intensity = 0.7 * Math.max(mThor, mTess);
    outline.uniforms.uStr.value = 0.85 * (1 - 0.8 * Math.max(mThor * (1 - a1), mTess)) + 0.1;
    /* render */
    R.setRenderTarget(nRT); R.setClearColor(0, 0); R.clear();
    const lines = []; scene.traverse((o) => { if ((o.isLine || o.isLineSegments2) && o.visible) { o.visible = false; lines.push(o); } });
    scene.overrideMaterial = nMat; R.render(scene, cam); scene.overrideMaterial = null; lines.forEach((o) => (o.visible = true));
    R.setRenderTarget(null); R.setClearColor(0x000000, 0);
    composer.render();
    /* callouts: thor while exploded, tessera after docking */
    const vis = { thor: seg(p, 0.16, 0.24) * (1 - seg(p, 0.36, 0.42)), tess: seg(p, 0.76, 0.84) };
    const last = { up: -1e9, down: -1e9 };
    const live = CALL.map((c) => { c.owner.updateMatrixWorld(true); tmp.copy(c.p); c.owner.localToWorld(tmp); tmp.project(cam); c.sx = (tmp.x * 0.5 + 0.5) * W; c.sy = (-tmp.y * 0.5 + 0.5) * H; c.v = vis[c.who]; return c; });
    live.filter((c) => c.v > 0.01).sort((a, b) => a.sx - b.sx).forEach((c) => {
      const row = c.up ? 'up' : 'down', lw = c.lab.offsetWidth || 140;
      const tbw = (row === 'down' && W > 820) ? Math.min(340, W * 0.34) + 56 : 24;
      c.lx = Math.min(W - lw - tbw, Math.max(24, c.sx - 8, last[row] + 16)); c.lw = lw; c.lim = W - lw - tbw; last[row] = c.lx + lw;
    });
    /* second pass from the right: labels pushed against the limit slide left instead of piling up */
    ['up', 'down'].forEach((row) => {
      const r = live.filter((c) => c.v > 0.01 && (c.up ? 'up' : 'down') === row).sort((a, b) => b.lx - a.lx);
      let edge = 1e9; r.forEach((c) => { c.lx = Math.min(c.lx, edge - c.lw - 16); edge = c.lx; });
    });
    live.forEach((c) => {
      if (c.v <= 0.01) { c.path.style.opacity = c.dot.style.opacity = c.lab.style.opacity = 0; return; }
      const ly = c.up ? H * 0.2 : H * 0.8, ey = c.up ? ly + 20 : ly - 8;
      const d = `M${c.sx.toFixed(1)} ${c.sy.toFixed(1)} L${c.sx.toFixed(1)} ${ey.toFixed(1)} L${(c.lx + 4).toFixed(1)} ${ey.toFixed(1)}`;
      const L = Math.abs(ey - c.sy) + Math.abs(c.lx + 4 - c.sx) + 1;
      c.path.setAttribute('d', d); c.path.style.strokeDasharray = L; c.path.style.strokeDashoffset = (L * (1 - c.v)).toFixed(1); c.path.style.opacity = 1;
      c.dot.setAttribute('cx', c.sx.toFixed(1)); c.dot.setAttribute('cy', c.sy.toFixed(1)); c.dot.style.opacity = c.v;
      c.lab.style.transform = `translate(${c.lx.toFixed(1)}px, ${ly.toFixed(1)}px)`; c.lab.style.opacity = Math.max(0, c.v * 1.4 - 0.4).toFixed(2);
    });
    /* which sheet is on: thor until the docking, tessera after */
  }
  let vis = false; new IntersectionObserver((es) => (vis = es[0].isIntersecting)).observe(STAGE);
  const loop = (t) => { if (vis) frame(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  STAGE.classList.add('live');
}).catch((e) => console.error(e));
