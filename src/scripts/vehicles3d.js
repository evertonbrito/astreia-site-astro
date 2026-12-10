/* Products · Tessera and Thor as real 3D on the light sheet.
   One stage; scroll (window.__vehP, 0..1, set by orbit.js) turns Tessera, then hands over to Thor.
   Loaded only when the section is near. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const cv = document.getElementById('v3d');
if (cv) {
  const stage = cv.parentElement.querySelector('.vstage') || cv.parentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.AgXToneMapping;
  R.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight(0xfff4e6, 2.8); key.position.set(-4, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdbe9ff, 1.4); rim.position.set(5, 2, -4); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d6cc, 0.5));

  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  cam.position.set(0, 0.35, 9.5); cam.lookAt(0, 0, 0);

  /* normalise a model: centre it, scale its longest side to `size` */
  const fit = (obj, size) => {
    const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), d = box.getSize(new THREE.Vector3());
    obj.position.sub(c); const g = new THREE.Group(); g.add(obj); g.scale.setScalar(size / Math.max(d.x, d.y, d.z)); return g;
  };
  const TESS = { Ceramic: [0xf1f0ec, 0, 0.42], Copper: [0xd6a14c, 1, 0.24], Silver: [0xdde1e6, 1, 0.18], Steel: [0x7d858d, 0.9, 0.3], Cell: [0x0f2340, 0.5, 0.22] };

  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
  let tess = null, thor = null, shT = null, shH = null;
  let GAP = 5, AWAY = 5.5;
  Promise.all([loader.loadAsync('/models/tessera.glb'), loader.loadAsync('/models/thor.glb')]).then(([a, b]) => {
    a.scene.traverse(o => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      const t = TESS[o.material.name];
      if (t) { o.material.color.setHex(t[0]); o.material.metalness = t[1]; o.material.roughness = t[2]; }
      const nm = o.material.name || '';
      if (nm.includes('ivory')) { o.material.map = null; o.material.color.setHex(0xeeeeea); o.material.metalness = 0.15; o.material.roughness = 0.38; }
      if (nm.includes('gold')) { o.material.color.setHex(0xd8a64e); o.material.metalness = 1; o.material.roughness = 0.22; }
      if (nm.includes('silicon')) { o.material.metalness = 0.6; o.material.roughness = 0.2; }
      o.material.envMapIntensity = 1;
    });
    b.scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness = 0.35; o.material.roughness = 0.38; } });
    tess = fit(a.scene, 5.2); thor = fit(b.scene, 4.6);
    /* lay each model with its long side across the stage */
    const lay = (g) => { const d = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); if (d.z > d.x) g.children[0].rotation.y = Math.PI / 2; };
    lay(tess); lay(thor);
    const tw = new THREE.Group(); tw.add(tess); const hw = new THREE.Group(); hw.add(thor);
    tess = tw; thor = hw; scene.add(tess, thor);
    /* soft contact shadows, one under each vehicle, living in the same space */
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(11,13,12,.55)'); gr.addColorStop(.55, 'rgba(11,13,12,.18)'); gr.addColorStop(1, 'rgba(11,13,12,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace;
    const mkShadow = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, opacity: .8 })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };
    shT = mkShadow(4.4, 1.5); shH = mkShadow(4.8, 1.1);
    tess.position.set(0, 0, 0); thor.position.set(GAP, 0, 0);
    stage.classList.add('ready');
    draw();
  }).catch(() => stage.classList.add('nogl'));

  let W = 0, H = 0, narrow = false, shift = 0;
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false);
    cam.aspect = w / h; narrow = w / h < 1; GAP = narrow ? 3.2 : 5; AWAY = narrow ? 2.6 : 5.5;
    const cr = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    shift = (cr.left + cr.width / 2) - (sr.left + sr.width / 2);
    cam.updateProjectionMatrix();
  };

  /* one continuous camera move: hold on Tessera, ease back, glide across, settle on Thor */
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const span = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  let p = 0, sp = 0, t0 = performance.now();
  const target = new THREE.Vector3();
  const draw = () => {
    if (!tess) return;
    resize();
    sp += (p - sp) * (RM ? 1 : 0.12);          /* smooth the scroll value, so wheel steps don't jolt the camera */
    const time = RM ? 0 : (performance.now() - t0) / 1000;
    const k = ease(span(0.3, 0.7, sp));           /* the hand-over */
    const arc = Math.sin(Math.PI * k);            /* 0 → 1 → 0 across the move */
    const baseZ = narrow ? 13.5 : 9.5;
    const camX = GAP * k;
    cam.position.set(camX - 0.6 * arc, 0.45 + 0.35 * arc, baseZ + 5 * arc);
    target.set(camX, 0.05 - 0.1 * arc, 0); cam.lookAt(target);
    const off = shift * (1 - arc); if (Math.abs(off) > 0.5) cam.setViewOffset(W, H, off, 0, W, H); else cam.clearViewOffset();
    /* each vehicle keeps its own slow life; neither fades */
    const bobT = Math.sin(time * 0.8) * 0.06, bobH = Math.sin(time * 0.8 + 1.7) * 0.05;
    tess.position.set(-AWAY * k, 0.1 + bobT, -0.8 * k);
    tess.rotation.set(0.3 + Math.sin(time * 0.5) * 0.02, 1.0 - sp * 1.4 + Math.sin(time * 0.3) * 0.04, 0.08);
    thor.position.set(GAP + AWAY * (1 - k), bobH, -0.8 * (1 - k));
    thor.rotation.set(0.26 + 0.12 * (1 - k), -0.15 - 0.9 * (1 - k) + (sp - 0.7) * 0.6 + Math.sin(time * 0.4) * 0.03, -0.1 + 0.18 * (1 - k));
    shT.position.set(tess.position.x, -1.55, tess.position.z + 0.2); shT.material.opacity = 0.75 - bobT * 1.5;
    shH.position.set(thor.position.x, -1.45, thor.position.z + 0.1); shH.material.opacity = 0.75 - bobH * 1.5;
    R.render(scene, cam);
  };
  let vis = false, raf = 0;
  const loop = () => { raf = 0; if (!vis) return; p = window.__vehP || 0; draw(); raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => { vis = es.some(e => e.isIntersecting); if (vis && !raf) raf = requestAnimationFrame(loop); }).observe(cv);
  addEventListener('resize', () => { W = 0; });
}
