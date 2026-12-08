/* Products on the home page: one studio stage for both vehicles. The section holds while you
   scroll; Thor stands on its plate, then turns away and comes apart into line work while
   Tessera-1 assembles out of lines in its place. Drag to turn, hover to open a little,
   "Open it up" for the full exploded view. Scroll progress comes from craft.js (window.__pduo). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOVER = matchMedia('(hover: hover)').matches;
const LEN = 1.67, HINGE = new THREE.Vector3(0.5 * LEN, 0.119, 0);
const PAPER = new THREE.Color(0xf1f1ec), CLAY = new THREE.Color(0x9fa3a8), DARK = new THREE.Color(0x2a2e33), INK = new THREE.Color(0x0b0d0c), GREY = new THREE.Color(0x8d939a);
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

const SPEC = {
  thor: {
    nodes: ['T_NOSE', 'T_FWD', 'T_MID', 'T_AFTU', 'T_AFTL', 'T_INNER', 'T_HATCH'],
    dir: { T_NOSE: [-0.3, 0, 0], T_FWD: [-0.11, 0, 0], T_MID: [0.04, 0, 0], T_AFTU: [0.18, 0.12, 0], T_AFTL: [0.18, -0.03, 0], T_INNER: [0, 0.02, 0], T_HATCH: [0, 0.22, 0] },
    yaw: -0.62, el: 0.3, fit: 0.8, dims: ['Length', 'Span'],
  },
  tessera: { nodes: ['TESS'], yaw: -0.72, el: 0.36, fit: 0.7, dims: ['Length', 'Array span'] },
};

/* fine silhouette, as in the Loop: a screen-space pass on normals and depth */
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

const FATS = [];
const fat = (pos, color, width) => {
  const m = new LineMaterial({ color, transparent: true, opacity: 0, linewidth: width, worldUnits: false, depthWrite: false });
  m.resolution.set(innerWidth, innerHeight); FATS.push(m);
  return new LineSegments2(new LineSegmentsGeometry().setPositions(pos), m);
};

function build(node, target, out, seams) {
  node.updateMatrixWorld(true);
  const inv = node.matrixWorld.clone().invert();
  node.traverse((m) => {
    if (!m.isMesh) return;
    const dark = /^panel/.test(m.name), thin = /hatch/.test(m.name);
    const mat = new THREE.MeshPhysicalMaterial({ color: dark ? DARK : CLAY, roughness: dark ? 0.38 : 0.62, metalness: dark ? 0.35 : 0, clearcoat: dark ? 0.6 : 0.12, clearcoatRoughness: 0.5,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 3, clipShadows: true });
    const mesh = new THREE.Mesh(m.geometry, mat); mesh.castShadow = !thin; mesh.receiveShadow = !thin;

    const g = new THREE.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); if (m.geometry.index) g.setIndex(m.geometry.index);
    const eg = new THREE.EdgesGeometry(mergeVertices(g, 1e-4), 32);
    const edges = fat(/^t_hatch$|bolt/.test(m.name) ? [] : eg.attributes.position.array, INK, 0.85); mesh.add(edges);
    new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld).decompose(mesh.position, mesh.quaternion, mesh.scale);
    edges.material.clipping = true;
    /* drawn panel seams, as in the Loop: the lines that make it read as a drawing */
    let seam = null;
    const sid = m.userData.sid;
    if (seams && sid !== undefined && seams[sid] && !thin) {
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(seams[sid], 3));
      seam = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0, depthWrite: false })); mesh.add(seam);
    }
    target.add(mesh); out.push({ mesh, edges, seam, dark, name: m.name, shadow: !thin });
  });
}

/* one vehicle on its plate */
function model(kind, gl, scene, fig, seams) {
  const S = SPEC[kind];
  const spin = new THREE.Group(); scene.add(spin);
  const root = new THREE.Group(); spin.add(root);
  const pieces = [], all = [];
  S.nodes.forEach((n) => {
    const node = gl.scene.getObjectByName(n); if (!node) return;
    if (kind === 'thor') {
      const g = new THREE.Group(); root.add(g); if (n === 'T_HATCH') g.position.copy(HINGE);
      const list = []; build(node, g, list, seams); all.push(...list);
      pieces.push({ g, base: g.position.clone(), dir: new THREE.Vector3(...S.dir[n]) });
    } else {
      const holder = new THREE.Group(); root.add(holder);
      const list = []; build(node, holder, list, seams); all.push(...list);
      list.forEach((q) => { const g = new THREE.Group(); holder.add(g); g.add(q.mesh); pieces.push({ g, base: new THREE.Vector3(), dir: null, q }); });
    }
  });
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), C = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const radius = size.length() / 2;
  if (kind === 'tessera') {
    const axis = new THREE.Vector3(size.x >= size.z ? 1 : 0, 0, size.x >= size.z ? 0 : 1);
    pieces.forEach((p) => {
      const n = p.q.name, c = new THREE.Box3().setFromObject(p.g).getCenter(new THREE.Vector3()).sub(C);
      const along = c.dot(axis), radial = c.clone().sub(axis.clone().multiplyScalar(along)), r = radial.lengthSq() > 1e-6 ? radial.normalize() : new THREE.Vector3();
      /* as in the deck's drawing: the upper hull lifts off like a lid, the end rings slide out along the axis, the rest stays */
      if (/^tess_plate/.test(n)) p.dir = r.y > 0.35 ? new THREE.Vector3(0, radius * 0.34, 0).addScaledVector(r, radius * 0.04) : new THREE.Vector3();
      else if (/^petal/.test(n)) p.dir = axis.clone().multiplyScalar(Math.sign(along || 1) * radius * 0.5);
      else if (/^aft_port|^aft_cap/.test(n)) p.dir = axis.clone().multiplyScalar(Math.sign(along || 1) * radius * 0.5);
      else if (/^tunnel/.test(n)) p.dir = axis.clone().multiplyScalar(Math.sign(along || 1) * radius * 0.3);
      else p.dir = new THREE.Vector3();
    });
  }
  root.position.set(-C.x, -box.min.y + radius * 0.06, -C.z);

  const pw = size.x * 1.06 + radius * 0.06, pd = Math.max(size.z * 1.06, size.x * 0.3) + radius * 0.06, th = radius * 0.012;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(pw, th, pd), new THREE.MeshPhysicalMaterial({ color: 0xf7f7f4, roughness: 0.7, transparent: true, opacity: 0 }));
  plate.position.y = -th / 2; plate.receiveShadow = true; spin.add(plate);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(pw * 4, pd * 4), new THREE.ShadowMaterial({ opacity: 0, transparent: true }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = -th - 0.0005; catcher.receiveShadow = true; spin.add(catcher);
  const x0 = -pw / 2, x1 = pw / 2, z0 = -pd / 2, z1 = pd / 2, y = 0.0006, o = radius * 0.07, t = radius * 0.02, fy = -th;
  const inset = radius * 0.03, ix0 = x0 + inset, ix1 = x1 - inset, iz0 = z0 + inset, iz1 = z1 - inset;
  const rect = (a, b, c, d) => [a, y, c, b, y, c, b, y, c, b, y, d, b, y, d, a, y, d, a, y, d, a, y, c];
  const dimL = [x0, fy, z1 + o, x1, fy, z1 + o, x0, fy, z1 + o - t, x0, fy, z1 + o + t, x1, fy, z1 + o - t, x1, fy, z1 + o + t, x0, fy, z1, x0, fy, z1 + o + t, x1, fy, z1, x1, fy, z1 + o + t];
  const dimD = [x1 + o, fy, z0, x1 + o, fy, z1, x1 + o - t, fy, z0, x1 + o + t, fy, z0, x1 + o - t, fy, z1, x1 + o + t, fy, z1, x1, fy, z0, x1 + o + t, fy, z0, x1, fy, z1, x1 + o + t, fy, z1];
  const outline = fat(rect(x0, x1, z0, z1), GREY, 1), inner = fat(rect(ix0, ix1, iz0, iz1), GREY, 0.8), dims = fat([...dimL, ...dimD], GREY, 0.9);
  outline.visible = inner.visible = dims.visible = false; spin.add(outline, inner, dims);   /* no base: the vehicle stands on its own */
  const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([ix0 + inset, y, iz0 + inset, ix1 - inset, y, iz0 + inset, ix1 - inset, y, iz1 - inset, ix0 + inset, y, iz1 - inset], 3)),
    new THREE.PointsMaterial({ color: 0x0b0d0c, size: 4, sizeAttenuation: false, transparent: true, opacity: 0 }));
  dots.visible = false; spin.add(dots);
  const tags = [].map((txt, i) => { const el = document.createElement('span'); el.className = 'psdim'; el.textContent = txt; fig.appendChild(el); return { el, p: i ? new THREE.Vector3(x1 + o + t * 2.5, fy, 0) : new THREE.Vector3(0, fy, z1 + o + t * 2.5) }; });

  /* v: how present the vehicle is, 0 → 1 (lines first, then the solid); ex: how far it is opened */
  /* the wipe: a plane sweeps along the vehicle; behind it the solid, ahead of it the line work */
  const y0 = -radius * 0.02, y1 = radius * 0.06 + size.y + radius * 0.04, band = size.y * 0.06;
  const cutS = new THREE.Plane(), cutL = new THREE.Plane();
  all.forEach((q) => { q.mesh.material.clippingPlanes = [cutS]; q.edges.material.clippingPlanes = [cutL]; if (q.seam) q.seam.material.clippingPlanes = [cutS]; });
  const scan = fat(rect(x0 - o * 0.5, x1 + o * 0.5, z0 - o * 0.5, z1 + o * 0.5).map((v, i) => (i % 3 === 1 ? 0 : v)), new THREE.Color(0xe5602a), 1.1); spin.add(scan);   /* a scan plane that rises through the vehicle */
  const set = (v, ex, yaw, m = 0) => {
    spin.visible = v > 0.002;
    if (!spin.visible) return;
    spin.rotation.y = yaw; spin.updateMatrixWorld(true);
    const w = ease(clamp01(v)), c = y0 + (y1 - y0) * w, done = v >= 0.999;
    cutS.set(new THREE.Vector3(0, -1, 0), c);                       /* solid below the scan */
    cutL.set(new THREE.Vector3(0, 1, 0), -(done ? -1e3 : c - band)); /* line work above it */
    const e = ease(clamp01(ex));
    pieces.forEach((p) => p.g.position.copy(p.base).addScaledVector(p.dir, e));
    const lineA = clamp01(v / 0.08);
    const k = 1 - m;
    all.forEach((q) => {
      const mat = q.mesh.material;
      mat.color.copy(PAPER).lerp(q.dark ? DARK : CLAY, m); mat.emissive.copy(PAPER).multiplyScalar(0.92 * k);
      mat.roughness = q.dark ? 0.38 : lerp(0.62, 0.34, m); mat.envMapIntensity = 0.9 * m; mat.metalness = q.dark ? 0.35 * m : 0.25 * m; mat.clearcoat = 0.3 * m;
      q.mesh.castShadow = q.shadow && m > 0.3;
      q.edges.material.color.copy(INK).lerp(GREY, done ? m : 0);
      q.edges.material.opacity = done ? (0.62 * k + 0.1 * m) * (q.dark ? 0.55 : 1) : 0.62 * lineA;
      if (q.seam) { q.seam.material.color.copy(INK).lerp(GREY, m); q.seam.material.opacity = (0.32 * k + 0.08 * m) * clamp01(w * 1.2); }
    });
    scan.position.y = c; scan.material.opacity = done || v < 0.01 ? 0 : 0.85 * Math.min(1, (1 - w) * 6, w * 12);
    const base = ease(clamp01(v / 0.5));
    plate.visible = false; catcher.material.opacity = 0.2 * w * m;
    outline.material.opacity = 0.55 * base; inner.material.opacity = 0.3 * base; dims.material.opacity = 0.5 * base; dots.material.opacity = 0.7 * base;
  };
  const tmp = new THREE.Vector3();
  const place = (cam, W, H, v) => {
    const b = spin.visible ? ease(clamp01(v / 0.5)) : 0;
    tags.forEach((tg) => { tmp.copy(tg.p); spin.localToWorld(tmp); tmp.project(cam); tg.el.style.transform = `translate(${((tmp.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-tmp.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%,-50%)`; tg.el.style.opacity = b; });
  };
  return { S, set, place, radius, size, pw, pd, cut: cutS, spin, hide: [catcher, outline, inner, dims, dots, scan] };
}

function stage(fig, gl, seams) {
  const canvas = document.createElement('canvas'); canvas.className = 'pscv'; canvas.setAttribute('aria-hidden', 'true'); fig.prepend(canvas);
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setClearColor(0, 0); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.96;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.VSMShadowMap; R.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 200);
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.castShadow = true; scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8a80, 0.45));
  const M = [model('thor', gl, scene, fig, seams), model('tessera', gl, scene, fig, seams)];
  const big = Math.max(...M.map((m) => m.radius));
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
  const sc = key.shadow.camera; sc.left = sc.bottom = -big * 1.4; sc.right = sc.top = big * 1.4; sc.near = 0.01; sc.far = big * 8; sc.updateProjectionMatrix();

  const host = fig.closest('.pduo');
  const st = { m: 0, mT: 0, t0: 0, yaw: 0, vy: 0, px: 0, py: 0, tx: 0, ty: 0, drag: false, hov: false, open: [false, false], ex: [0, 0], vis: false };
  const seg = (sel, on) => host.querySelectorAll(sel).forEach((x) => { x.classList.toggle('on', x === on); x.setAttribute('aria-pressed', x === on); });
  host.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => { st.mT = +b.dataset.skin; seg('[data-skin]', b); }));
  host.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { st.open[0] = st.open[1] = !!+b.dataset.view; seg('[data-view]', b); }));
  let lx = 0;
  fig.addEventListener('pointerenter', () => (st.hov = true));
  fig.addEventListener('pointerleave', () => { st.hov = false; st.tx = st.ty = 0; });
  fig.addEventListener('pointermove', (e) => {
    const r = fig.getBoundingClientRect(); st.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; st.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (st.drag) { const dx = e.clientX - lx; lx = e.clientX; st.vy = dx * 0.006; st.yaw += st.vy; }
  });
  canvas.addEventListener('pointerdown', (e) => { st.drag = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); fig.classList.add('grab'); });
  const up = () => { st.drag = false; fig.classList.remove('grab'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  let nRT = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const composer = new EffectComposer(R, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, cam));
  const sil = new ShaderPass(OUTLINE); sil.uniforms.uCol.value = INK.clone(); composer.addPass(sil); composer.addPass(new OutputPass());
  const nMat = new THREE.ShaderMaterial({ vertexShader: NVS, fragmentShader: NFS, side: THREE.DoubleSide });
  let W = 0, H = 0, half = 0.2;
  const resize = () => {
    const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
    const dp = Math.min(2, devicePixelRatio);
    R.setPixelRatio(dp); R.setSize(w, h, false); composer.setPixelRatio(dp); composer.setSize(w, h); FATS.forEach((m) => m.resolution.set(w, h));
    const W2 = Math.round(w * dp), H2 = Math.round(h * dp); nRT.depthTexture.dispose(); nRT.dispose();
    nRT = new THREE.WebGLRenderTarget(W2, H2, { depthTexture: new THREE.DepthTexture(W2, H2) });
    sil.uniforms.tN.value = nRT.texture; sil.uniforms.tD.value = nRT.depthTexture; sil.uniforms.res.value.set(W2, H2); sil.uniforms.uPx.value = 1.1 * dp;
    cam.aspect = w / h; cam.updateProjectionMatrix();
    half = Math.min(THREE.MathUtils.degToRad(cam.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
  };
  const distOf = (m) => (Math.hypot(m.pw, m.pd) * 0.5 / Math.sin(half)) * m.S.fit * (W < 700 ? 1.08 : 1);

  function frame(t) {
    resize();
    if (!st.t0) st.t0 = t;
    const intro = RM ? 1 : clamp01((t - st.t0) / 2200);
    const p = clamp01(window.__pduo ?? 0);                     /* 0 = Thor, 1 = Tessera */
    const vOut = 1 - clamp01((p - 0.22) / 0.26), vIn = clamp01((p - 0.52) / 0.26);   /* Thor leaves, then Tessera arrives */
    const tr = ease(clamp01((p - 0.22) / 0.56));
    st.px += (st.tx - st.px) * 0.05; st.py += (st.ty - st.py) * 0.05;
    if (!st.drag) { st.vy *= 0.94; st.yaw += st.vy; if (!RM && Math.abs(st.vy) < 0.0005) st.yaw += 0.0014; }
    const cur = p < 0.5 ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const target = st.open[i] ? 1 : st.hov && HOVER && cur === i ? 0.38 : 0;
      st.ex[i] += (target - st.ex[i]) * 0.06;
    }
    /* Thor turns away as it dissolves; Tessera arrives turning in from the other side */
    st.m += (st.mT - st.m) * 0.07; const sm = ease(st.m);
    M[0].set(vOut * intro, st.ex[0], M[0].S.yaw + st.yaw + st.px * 0.18, sm);
    M[1].set(vIn, st.ex[1], M[1].S.yaw + st.yaw + st.px * 0.18, sm);
    const dist = lerp(distOf(M[0]), distOf(M[1]), tr), el = lerp(M[0].S.el, M[1].S.el, tr) - st.py * 0.06;
    const ly = lerp(M[0].size.y, M[1].size.y, tr) * 0.45;
    cam.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist); cam.lookAt(0, ly, 0);
    cam.near = dist / 40; cam.far = dist * 6; cam.updateProjectionMatrix();
    const r = lerp(M[0].radius, M[1].radius, tr);
    key.position.set(-r * 2.2 + st.px * r, r * 4, r * 1.8);
    /* normals and depth for the silhouette, without the plate, lines and shadow */
    sil.uniforms.near.value = cam.near; sil.uniforms.far.value = cam.far; sil.uniforms.uStr.value = 0.9 - 0.7 * sm;
    const vis = M[0].spin.visible ? M[0] : M[1];
    nMat.clippingPlanes = [vis.cut];
    const hidden = [];
    scene.traverse((o) => { if ((o.isLineSegments2 || o.isPoints || o.isLine) && o.visible) { o.visible = false; hidden.push(o); } });
    M.forEach((mm) => mm.hide.forEach((o) => { if (o.visible) { o.visible = false; hidden.push(o); } }));
    R.setRenderTarget(nRT); R.setClearColor(0, 0); R.clear(); scene.overrideMaterial = nMat; R.render(scene, cam); scene.overrideMaterial = null;
    hidden.forEach((o) => (o.visible = true)); R.setRenderTarget(null); R.setClearColor(0, 0);
    composer.render();
    M[0].place(cam, W, H, vOut * intro); M[1].place(cam, W, H, vIn);
  }
  new IntersectionObserver((es) => (st.vis = es[0].isIntersecting), { threshold: 0.05 }).observe(fig);
  return { frame, st };
}

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
Promise.all([loader.loadAsync('/models/loop.glb'), fetch('/models/loop-seams.json').then((r) => r.json())]).then(([gl, seams]) => {
  const views = [...document.querySelectorAll('[data-duo]')].map((f) => stage(f, gl, seams));
  const loop = (t) => { views.forEach((v) => v.st.vis && v.frame(t)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}).catch((e) => console.error(e));
