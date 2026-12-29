/* Product 3D viewer (V3 product pages): drag to rotate 360°, 3D / Line view, and the scroll walks through the parts.
   Each part steps out of the assembly, the camera turns to it, the rest turns to a ghost. Click a part to jump to it.
   Falls back to the static exploded images when WebGL is not available. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ScrollTrigger, $, $$, RM, lenis, restorePinnedScroll } from './motion.js';

// Mesh materials can be shared, cloned for highlighting, or replaced in line mode.
function disposeModel(root) {
  const resources = new Set();
  root.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    for (const material of [node.material, node.userData.mat, node.userData.own].flat()) {
      if (!material || resources.has(material)) continue;
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const resource of resources) resource.dispose();
}

export function initProductTour(root, pageSignal) {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const cfg = JSON.parse(root.dataset.kx3), N = cfg.parts.length;
  const panel = root.closest('.kpin'), fallback = $('[data-kxp]', panel);

  let on = false, raf = 0, last = performance.now();
  function kick() { if (!signal.aborted && on && !raf) raf = requestAnimationFrame(frame); }
  const canvas = $('.kx3-c', root), stage = $('.kx3-stage', root), load = $('.kx3-load', root);
  const ui = { list: $$('[data-x3]', root), n: $('[data-x3n]', root), t: $('[data-x3t]', root), d: $('[data-x3d]', root), p: $('[data-x3p]', root), modes: $$('[data-x3m]', root) };
  const intro = { t: ui.t.textContent, d: ui.d.textContent };

  // Let Three create the context on the real canvas, without holding a spare test context.
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    root.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment(), pm = new THREE.PMREMGenerator(renderer);
  const environment = pm.fromScene(room, .04);
  room.dispose();
  pm.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .75;
  panel.classList.add('has3d');
  if (fallback) fallback.hidden = true;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 5); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcdcd6, .6));
  const cam = new THREE.PerspectiveCamera(28, 1, .05, 200);

  const spin = new THREE.Group(), model = new THREE.Group(); spin.add(model); scene.add(spin);
  const parts = cfg.parts.map(p => ({ ...p, objs: [], base: new Map(), center: new THREE.Vector3(), size: 1 }));
  const meshes = [];
  let ready = false, R = 1;

  /* the CAD's textured materials (solar cells, gold blanket, brushed metal) come through as plain white: give them their colours back */
  const SPEC = { '0.26 0.10 0.01': [0x0e1d4a, .35, .32], '0.69 0.48 0.10': [0xc98a3c, .9, .3], '0.85 0.85 0.81': [0xcfd1cf, .85, .35], '0.52 0.64 0.78': [0x8fa3b8, .7, .3] };
  const fix = mm => (Array.isArray(mm) ? mm : [mm]).forEach(x => {
    const k = Object.keys(SPEC).find(n => (x.name || '').includes(n));
    if (k) { const [c, me, ro] = SPEC[k]; x.color.set(c); x.metalness = me; x.roughness = ro; }
    else { x.metalness = Math.min(x.metalness, .45); x.roughness = Math.max(x.roughness, .38); }
  });
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  async function loadModel() {
    // GLTFLoader.load does not expose the request for cancellation.
    const response = await fetch(cfg.model, { signal });
    if (!response.ok) throw new Error('Product model HTTP ' + response.status);
    const data = await response.arrayBuffer();
    if (signal.aborted) return;
    const { scene: sc } = await loader.parseAsync(data, new URL('.', response.url).href);
    if (signal.aborted) {
      disposeModel(sc);
      return;
    }
    model.add(sc); sc.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sc), c = box.getCenter(new THREE.Vector3()); sc.position.sub(c);
    R = box.getBoundingSphere(new THREE.Sphere()).radius;
    sc.updateMatrixWorld(true);
    parts.forEach(p => Object.keys(p.nodes).forEach(name => {
      const o = sc.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name)) || sc.getObjectByName(name); if (!o) return;
      o.userData.off = new THREE.Vector3(...p.nodes[name]);
      p.objs.push(o); p.base.set(o, o.position.clone());
      o.traverse(m => { if (m.isMesh) { fix(m.material); m.userData.part = p; m.userData.mat = m.material; meshes.push(m); } });
    }));
    ready = true; load.hidden = true; root.classList.add('ready'); window.__kx3 = { parts: parts.map(p => p.objs.length), meshes: meshes.length }; resize(); measure(); kick();
  }

  /* exploded centres and sizes, for the camera */
  const measure = () => parts.forEach((p, i) => {
    const b = new THREE.Box3(); p.objs.forEach(o => { const s = o.position.clone(); o.position.copy(p.base.get(o)).add(o.userData.off); o.updateMatrixWorld(true); b.expandByObject(o); o.position.copy(s); });
    model.updateMatrixWorld(true); p.center = b.getCenter(new THREE.Vector3()); p.size = b.getBoundingSphere(new THREE.Sphere()).radius;
  });

  /* state: e = explode (0..1), f = focused part (-1 = none); both ease toward their targets */
  const S = { e: 0, eT: 0, f: -1, w: new Array(N).fill(0), yaw: cfg.view.yaw, pitch: cfg.view.pitch, vy: 0, vp: 0, look: new THREE.Vector3(), dist: 3.2, distT: 3.2, mode: '3d' };
  const setStep = k => {
    S.eT = k < 0 ? Math.min(1, Math.max(0, (k + 1))) : 1; S.f = k >= 0 ? k : -1;
    ui.list.forEach(b => b.setAttribute('aria-current', String(+b.dataset.x3 === k)));
    const p = parts[k];
    ui.n.textContent = String(Math.max(0, k + 1)).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    ui.t.textContent = p ? p.t : intro.t; ui.d.textContent = p ? p.d : intro.d;
    /* phones: the list is a row; keep the current part in view */
    const on = ui.list.find(b => +b.dataset.x3 === k), row = on?.closest('.kx3-list');
    if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: on.parentElement.offsetLeft - row.offsetLeft - 16, behavior: RM ? 'auto' : 'smooth' });
    kick();
  };

  /* 3D / Line */
  let lines = null; const white = new THREE.MeshBasicMaterial({ color: 0xf4f4f2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const buildLines = () => { lines = []; meshes.forEach(m => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), new THREE.LineBasicMaterial({ color: 0x0b0d0c, transparent: true })); e.userData.part = m.userData.part; m.add(e); lines.push(e); }); };
  const setMode = md => {
    S.mode = md; ui.modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.x3m === md)));
    if (md === 'line' && !lines) buildLines();
    meshes.forEach(m => { m.material = md === 'line' ? white : m.userData.mat; });
    lines && lines.forEach(l => { l.visible = md === 'line'; });
    root.classList.toggle('line', md === 'line'); kick();
  };
  ui.modes.forEach(b => b.addEventListener('click', () => setMode(b.dataset.x3m), { signal }));

  /* ghosting: per-material opacity, set from each part's focus weight */
  const ghost = () => {
    const any = S.f >= 0;
    meshes.forEach(m => {
      const p = m.userData.part, i = parts.indexOf(p), a = any ? .36 + .64 * S.w[i] : 1;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      if (S.mode === '3d') { if (!m.userData.own && a < .999) { m.material = (Array.isArray(m.userData.mat) ? m.userData.mat : [m.userData.mat]).map(x => { const c = x.clone(); c.transparent = true; return c; }); if (!Array.isArray(m.userData.mat)) m.material = m.material[0]; m.userData.own = m.material; }
        if (m.userData.own) { m.material = m.userData.own; (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { x.opacity = a; x.depthWrite = a > .5; }); } }
    });
    lines && lines.forEach(l => { const i = parts.indexOf(l.userData.part); l.material.opacity = any ? .12 + .88 * S.w[i] : 1; l.material.color.set(any && S.w[i] > .5 ? 0xe2602a : 0x0b0d0c); });
  };

  /* drag to rotate (mouse: both axes; touch: sideways only, so the page still scrolls) */
  let drag = null, idle = 0, moved = 0;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: e.pointerType }; moved = 0; idle = performance.now(); if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); }, { signal });
  addEventListener('pointermove', e => {
    if (!drag) { hover(e); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    S.vy = dx * .006; S.yaw += S.vy;
    if (drag.t === 'mouse') { S.vp = dy * .004; S.pitch = Math.max(-1.1, Math.min(1.25, S.pitch + S.vp)); }
    idle = performance.now(); kick();
  }, { signal });
  addEventListener('pointerup', e => { if (drag && moved < 6) pick(e); drag = null; }, { signal });
  addEventListener('pointercancel', () => { drag = null; }, { signal });

  /* click a part: scroll to its step */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const hit = e => { const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(meshes, false)[0]; return h ? parts.indexOf(h.object.userData.part) : -2; };
  const hover = e => { if (!ready || e.target !== canvas) return; canvas.style.cursor = hit(e) >= 0 ? 'pointer' : 'grab'; };
  const pick = e => { if (!ready || e.target !== canvas) return; const i = hit(e); if (i >= 0) goTo(i); };

  /* the scroll: the panel holds while the steps play (overview, then each part) */
  let st = null;
  const steps = N + 1, stepAt = pr => Math.min(steps - 1, Math.floor(pr * steps)) - 1;
  const goTo = k => { if (!st) { setStep(k); return; } const y = st.start + (st.end - st.start) * ((k + 1 + .5) / steps); lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  ui.list.forEach(b => b.addEventListener('click', () => goTo(+b.dataset.x3), { signal }));
  const top = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
  let cur = -2;
  const onProg = pr => {
    ui.p.style.transform = 'scaleX(' + pr.toFixed(3) + ')';
    const k = stepAt(pr); S.eT = k >= 0 ? 1 : Math.min(1, pr * steps * 1.6);
    if (k !== cur) { cur = k; setStep(k); }
    kick();
  };
  if (!RM) {
    /* a full-screen sheet pins its section, as the home does, so the next sheet's cover can move the panel itself */
    const sheet = panel.parentElement.matches('[data-cover]') ? panel.parentElement : null;
    st = ScrollTrigger.create({ trigger: sheet || panel, pin: sheet || true, pinSpacing: true, anticipatePin: 1, refreshPriority: 3,
      start: () => sheet && innerWidth > 760 ? 'top top' : 'top ' + top() + 'px', end: () => '+=' + Math.round(innerHeight * .75 * steps),
      onUpdate: x => onProg(x.progress) });
    ScrollTrigger.sort(); ScrollTrigger.refresh();
    setStep(-1);
    restorePinnedScroll();
  } else { S.eT = 1; setStep(-1); }

  /* render loop, only while the panel is on screen */
  const resize = () => { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); kick(); };
  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      on = entry.isIntersecting;
      if (on) kick();
      else { cancelAnimationFrame(raf); raf = 0; }
    }
  }, { rootMargin: '100px' });
  size.observe(stage);
  visibility.observe(stage);
  pageSignal.addEventListener('abort', () => lifecycle.abort(), { once: true });
  signal.addEventListener('abort', () => {
    visibility.disconnect();
    size.disconnect();
    cancelAnimationFrame(raf);
    st?.kill();
    meshes.forEach(mesh => { mesh.material = mesh.userData.mat; });
    disposeModel(model);
    white.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    delete window.__kx3;
  }, { once: true });

  loadModel().catch(error => {
    if (signal.aborted) return;
    lifecycle.abort();
    root.remove();
    panel.classList.remove('has3d');
    if (fallback) fallback.hidden = false;
    ScrollTrigger.refresh();
    console.warn('Using static product tour', error);
  });
  const tmp = new THREE.Vector3();
  function frame(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (!ready) { kick(); return; }
    let busy = false;
    const k = (a, b, s) => { const v = a + (b - a) * Math.min(1, dt * s); if (Math.abs(v - b) > 1e-4) busy = true; return v; };
    S.e = k(S.e, S.eT, 5);
    parts.forEach((p, i) => { S.w[i] = k(S.w[i], S.f === i ? 1 : 0, 6); const lift = S.e * (1 + .35 * S.w[i]); p.objs.forEach(o => o.position.copy(p.base.get(o)).addScaledVector(o.userData.off, lift)); });
    /* inertia, then a slow drift when left alone */
    if (!drag) { S.yaw += S.vy; S.vy *= .92; S.pitch = Math.max(-1.1, Math.min(1.25, S.pitch + S.vp)); S.vp *= .9; if (Math.abs(S.vy) > 1e-4 || Math.abs(S.vp) > 1e-4) busy = true; if (!RM && t - idle > 2500) { if (cfg.view.sway) { S.yaw += (cfg.view.yaw + Math.sin(t / 2600) * cfg.view.sway - S.yaw) * Math.min(1, dt * .8); } else S.yaw += dt * .12; busy = true; } }
    spin.rotation.set(S.pitch, S.yaw, 0, 'YXZ');
    /* camera: frames the whole product, or the focused part */
    const p = parts[S.f], fit = R * (.8 + .4 * S.e);
    const tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), wide = Math.max(1, Math.min(cam.aspect, 1.7)), narrow = cam.aspect < 1 ? 1 / cam.aspect : 1;
    /* never wider than the stage: long models (Thor) on narrow stages back the camera off */
    const zf = cfg.view.zoom ?? 1, whole = Math.max(fit / tf * 1.05 * narrow / Math.sqrt(wide) * (cfg.view.fit ?? 1), fit * 1.12 / (tf * cam.aspect));
    S.distT = p ? whole + (Math.max(p.size * 2.4, R * .75) / tf * .62 * narrow / Math.sqrt(wide) - whole) * zf : whole;
    S.dist = k(S.dist, S.distT, 3.2);
    /* the focused part comes to the centre of the stage, never half outside it */
    const goal = p ? tmp.copy(p.center).applyEuler(spin.rotation) : tmp.set(0, 0, 0);
    S.look.x = k(S.look.x, goal.x, 3.2); S.look.y = k(S.look.y, goal.y, 3.2); S.look.z = k(S.look.z, goal.z, 3.2);
    cam.position.set(S.look.x, S.look.y, S.look.z + S.dist); cam.lookAt(S.look);
    ghost(); renderer.render(scene, cam);
    if (busy || drag) kick();
  }
}
