/* Products on the home page: each vehicle as a clean studio render on a thin plate, with
   light dimension lines. It draws itself in as line work, then fills into a matte solid;
   it turns slowly, follows the pointer, can be dragged, and opens a little on hover. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOVER = matchMedia('(hover: hover)').matches;
const LEN = 1.67, HINGE = new THREE.Vector3(0.5 * LEN, 0.119, 0);
const CLAY = new THREE.Color(0xe2e1dc), DARK = new THREE.Color(0x2a2e33), INK = new THREE.Color(0x0b0d0c), GREY = new THREE.Color(0x8d939a), ORANGE = new THREE.Color(0xe5602a);
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

const SPEC = {
  thor: {
    nodes: ['T_NOSE', 'T_FWD', 'T_MID', 'T_AFTU', 'T_AFTL', 'T_INNER', 'T_HATCH'],
    dir: { T_NOSE: [-0.42, 0, 0], T_FWD: [-0.16, 0, 0], T_MID: [0.06, 0, 0], T_AFTU: [0.26, 0.16, 0], T_AFTL: [0.26, -0.04, 0], T_INNER: [0, 0.02, 0], T_HATCH: [0, 0.3, 0] },
    yaw: -0.62, el: 0.3, fit: 0.8, dims: ['Length', 'Span'],
  },
  tessera: { nodes: ['TESS'], yaw: -0.72, el: 0.36, fit: 0.7, dims: ['Length', 'Array span'] },
};

const FATS = [];
const fat = (geo, color, opacity, width) => {
  const m = new LineMaterial({ color, transparent: true, opacity, linewidth: width, worldUnits: false, depthWrite: false });
  m.resolution.set(innerWidth, innerHeight); FATS.push(m);
  return new LineSegments2(new LineSegmentsGeometry().setPositions(geo), m);
};

function build(node, target, out) {
  node.updateMatrixWorld(true);
  const inv = node.matrixWorld.clone().invert();
  node.traverse((m) => {
    if (!m.isMesh) return;
    const dark = /^panel/.test(m.name);
    const mat = new THREE.MeshPhysicalMaterial({ color: dark ? DARK : CLAY, roughness: dark ? 0.38 : 0.62, metalness: dark ? 0.35 : 0, clearcoat: dark ? 0.6 : 0.12, clearcoatRoughness: 0.5,
      transparent: true, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    let geo = m.geometry;
    if (/^t_hatch$/.test(m.name) && geo.attributes.normal) {
      /* the hatch skin comes in with its normals facing in; flip them so it lights like the hull */
      const n = geo.attributes.normal.array; let sy = 0; for (let i = 1; i < n.length; i += 3) sy += n[i];
      if (sy < 0) { geo = geo.clone(); const a = geo.attributes.normal.array; for (let i = 0; i < a.length; i++) a[i] = -a[i]; }
    }
    const mesh = new THREE.Mesh(geo, mat); const thin = /hatch/.test(m.name); mesh.castShadow = !thin; mesh.receiveShadow = !thin;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); if (m.geometry.index) g.setIndex(m.geometry.index);
    const eg = new THREE.EdgesGeometry(mergeVertices(g, 1e-4), 30);
    const edges = fat(/^t_hatch$/.test(m.name) ? [] : eg.attributes.position.array, INK, 0, 1); mesh.add(edges);   /* curved hatch skin: no facet lines */
    new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld).decompose(mesh.position, mesh.quaternion, mesh.scale);
    target.add(mesh); out.push({ mesh, edges, name: m.name, dark });
  });
}

function show(fig, gl) {
  const kind = fig.dataset.show, S = SPEC[kind];
  const canvas = document.createElement('canvas'); canvas.className = 'pscv'; canvas.setAttribute('aria-hidden', 'true'); fig.prepend(canvas);
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setClearColor(0, 0); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.96;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 200);
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.castShadow = true; scene.add(key, key.target);
  const fill = new THREE.HemisphereLight(0xffffff, 0xc9c5bc, 0.35); scene.add(fill);

  const spin = new THREE.Group(); scene.add(spin);
  const root = new THREE.Group(); spin.add(root);
  const pieces = [], all = [];
  S.nodes.forEach((n) => {
    const node = gl.scene.getObjectByName(n); if (!node) return;
    if (kind === 'thor') {
      const g = new THREE.Group(); root.add(g); if (n === 'T_HATCH') g.position.copy(HINGE);
      const list = []; build(node, g, list); all.push(...list);
      pieces.push({ g, base: g.position.clone(), dir: new THREE.Vector3(...S.dir[n]) });
    } else {
      const holder = new THREE.Group(); root.add(holder);
      const list = []; build(node, holder, list); all.push(...list);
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
      p.dir = /^tess_plate/.test(n) ? r.multiplyScalar(radius * 0.26) : /^panel|^spar|^yoke/.test(n) ? r.multiplyScalar(radius * 0.12) : /^petal|^aft_port|^tunnel|^aft_cap/.test(n) ? axis.clone().multiplyScalar(Math.sign(along || 1) * radius * 0.28) : new THREE.Vector3();
    });
  }
  root.position.set(-C.x, -box.min.y + radius * 0.06, -C.z);       /* sit just above the plate */

  /* the plate: a thin slab, its outline, corner points and two dimension lines */
  const pw = size.x * 1.06 + radius * 0.06, pd = Math.max(size.z * 1.06, size.x * 0.3) + radius * 0.06, th = radius * 0.012;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(pw, th, pd), new THREE.MeshPhysicalMaterial({ color: 0xf7f7f4, roughness: 0.7, transparent: true, opacity: 0 }));
  plate.position.y = -th / 2; plate.receiveShadow = true; spin.add(plate);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(pw * 4, pd * 4), new THREE.ShadowMaterial({ opacity: 0.1, transparent: true }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = -th - 0.0005; catcher.receiveShadow = true; spin.add(catcher);
  const x0 = -pw / 2, x1 = pw / 2, z0 = -pd / 2, z1 = pd / 2, y = 0.0006, o = radius * 0.07, t = radius * 0.02;
  const outline = [x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0];
  const inset = radius * 0.03, iz0 = z0 + inset, iz1 = z1 - inset, ix0 = x0 + inset, ix1 = x1 - inset;
  const inner = [ix0, y, iz0, ix1, y, iz0, ix1, y, iz0, ix1, y, iz1, ix1, y, iz1, ix0, y, iz1, ix0, y, iz1, ix0, y, iz0];
  const fy = -th;
  const dimL = [x0, fy, z1 + o, x1, fy, z1 + o, x0, fy, z1 + o - t, x0, fy, z1 + o + t, x1, fy, z1 + o - t, x1, fy, z1 + o + t, x0, fy, z1, x0, fy, z1 + o + t, x1, fy, z1, x1, fy, z1 + o + t];
  const dimD = [x1 + o, fy, z0, x1 + o, fy, z1, x1 + o - t, fy, z0, x1 + o + t, fy, z0, x1 + o - t, fy, z1, x1 + o + t, fy, z1, x1, fy, z0, x1 + o + t, fy, z0, x1, fy, z1, x1 + o + t, fy, z1];
  const plateLines = fat(outline, GREY, 0, 1), innerLines = fat(inner, GREY, 0, 0.8), dims = fat([...dimL, ...dimD], GREY, 0, 0.9);
  spin.add(plateLines, innerLines, dims);
  const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([ix0 + inset, y, iz0 + inset, ix1 - inset, y, iz0 + inset, ix1 - inset, y, iz1 - inset, ix0 + inset, y, iz1 - inset], 3)),
    new THREE.PointsMaterial({ color: 0x0b0d0c, size: 4, sizeAttenuation: false, transparent: true, opacity: 0 }));
  spin.add(dots);
  /* dimension labels sit in HTML, pinned to the midpoints of the two lines */
  const tags = S.dims.map((txt, i) => { const el = document.createElement('span'); el.className = 'psdim'; el.textContent = txt; fig.appendChild(el); return { el, p: i ? new THREE.Vector3(x1 + o + t * 2.5, fy, 0) : new THREE.Vector3(0, fy, z1 + o + t * 2.5) }; });

  /* key light and its soft shadow, sized to the model */
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
  const sc = key.shadow.camera; sc.left = sc.bottom = -radius * 1.3; sc.right = sc.top = radius * 1.3; sc.near = 0.01; sc.far = radius * 8; sc.updateProjectionMatrix();

  /* state */
  const st = { t0: 0, d: 0, yaw: S.yaw, vy: 0, ex: 0, exT: 0, px: 0, py: 0, tx: 0, ty: 0, drag: false, vis: false, hov: false, open: false };
  const btn = fig.parentElement.querySelector('[data-open]');
  const setOpen = (v) => { st.open = v; if (btn) { btn.setAttribute('aria-pressed', v); btn.querySelector('span').textContent = v ? 'Close' : 'Open it up'; } };
  btn && btn.addEventListener('click', () => setOpen(!st.open));
  let lx = 0;
  fig.addEventListener('pointerenter', () => { st.hov = true; });
  fig.addEventListener('pointerleave', () => { st.hov = false; st.tx = st.ty = 0; });
  fig.addEventListener('pointermove', (e) => {
    const r = fig.getBoundingClientRect(); st.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; st.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (st.drag) { const dx = e.clientX - lx; lx = e.clientX; st.vy = dx * 0.006; st.yaw += st.vy; }
  });
  canvas.addEventListener('pointerdown', (e) => { st.drag = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); fig.classList.add('grab'); });
  const up = () => { st.drag = false; fig.classList.remove('grab'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  let W = 0, H = 0, dist = 1;
  const resize = () => {
    const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
    R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); FATS.forEach((m) => m.resolution.set(w, h));
    cam.aspect = w / h;
    const half = Math.min(THREE.MathUtils.degToRad(cam.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
    dist = (Math.hypot(pw, pd) * 0.5 / Math.sin(half)) * S.fit * (w < 700 ? 1.08 : 1);
    cam.near = dist / 40; cam.far = dist * 6; cam.updateProjectionMatrix();
  };
  const tmp = new THREE.Vector3();
  function frame(t) {
    resize();
    if (!st.t0) st.t0 = t;
    const k = RM ? 1 : (t - st.t0) / 1000;
    st.d = clamp01(k / 2.2);
    const line = ease(clamp01(k / 0.9)), solid = ease(clamp01((k - 0.5) / 1.3)), base = ease(clamp01((k - 0.2) / 1.2));
    /* pointer: a gentle tilt and a light that follows */
    st.px += (st.tx - st.px) * 0.05; st.py += (st.ty - st.py) * 0.05;
    if (!st.drag) { st.vy *= 0.94; st.yaw += st.vy; if (!RM && Math.abs(st.vy) < 0.0005) st.yaw += 0.0016; }
    spin.rotation.y = st.yaw + st.px * 0.18;
    const el = S.el - st.py * 0.06;
    cam.position.set(0, Math.sin(el) * dist + radius * 0.05, Math.cos(el) * dist); cam.lookAt(0, size.y * 0.45, 0);
    key.position.set(-radius * 2.2 + st.px * radius, radius * 4, radius * 1.8); key.target.position.set(0, 0, 0);
    /* open it up: on hover (a little) or by the button (fully) */
    st.exT = st.open ? 1 : st.hov && HOVER ? 0.38 : 0; st.ex += (st.exT - st.ex) * 0.06;
    const e = ease(st.ex);
    pieces.forEach((p) => p.g.position.copy(p.base).addScaledVector(p.dir, e));
    all.forEach((q) => {
      q.mesh.material.opacity = solid; q.mesh.material.depthWrite = solid > 0.98; q.mesh.material.transparent = solid < 0.999;
      q.edges.material.color.copy(INK).lerp(GREY, solid); q.edges.material.opacity = line * (0.9 - 0.62 * solid) * (q.dark ? 0.5 : 1);
    });
    plate.material.opacity = base; catcher.material.opacity = 0.2 * solid;
    plateLines.material.opacity = 0.55 * base; innerLines.material.opacity = 0.3 * base; dims.material.opacity = 0.5 * base; dots.material.opacity = 0.7 * base;
    R.render(scene, cam);
    tags.forEach((tg) => { tmp.copy(tg.p); spin.localToWorld(tmp); tmp.project(cam); tg.el.style.transform = `translate(${((tmp.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-tmp.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%,-50%)`; tg.el.style.opacity = base * (tmp.z < 1 ? 1 : 0); });
  }
  new IntersectionObserver((es) => { st.vis = es[0].isIntersecting; if (st.vis && !st.t0) st.t0 = 0; }, { threshold: 0.2 }).observe(fig);
  return { frame, st };
}

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
loader.loadAsync('/models/loop.glb').then((gl) => {
  const views = [...document.querySelectorAll('[data-show]')].map((f) => show(f, gl));
  const loop = (t) => { views.forEach((v) => v.st.vis && v.frame(t)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}).catch((e) => console.error(e));
