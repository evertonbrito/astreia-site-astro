/* Products · Tessera and Thor as real 3D on the light sheet.
   One stage; scroll (window.__vehP, 0..1, set by orbit.js) turns Tessera, then hands over to Thor.
   Loaded only when the section is near. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const cv = document.getElementById('v3d');
if (cv) {
  const stage = cv.parentElement, floor = stage.querySelector('.vfloor');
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
  const fade = (g, a) => g.traverse(o => { if (o.isMesh) { o.material.transparent = a < 0.999; o.material.opacity = a; o.material.depthWrite = a > 0.5; } });

  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
  let tess = null, thor = null;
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
    stage.classList.add('ready');
    draw();
  }).catch(() => stage.classList.add('nogl'));

  let W = 0, H = 0;
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false);
    cam.aspect = w / h; cam.position.z = w / h < 1 ? 13.5 : 9.5; cam.updateProjectionMatrix();
  };

  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let p = 0, t0 = performance.now();
  const draw = () => {
    if (!tess) return;
    resize();
    const time = RM ? 0 : (performance.now() - t0) / 1000;
    const k = ss(0.38, 0.62, p);                 /* the hand-over */
    const bob = Math.sin(time * 0.8) * 0.05;
    /* Tessera: turns slowly, then drifts up and away */
    tess.position.set(-3.4 * k, 0.12 + bob + 1.1 * k, -1.6 * k);
    tess.rotation.set(0.3 + Math.sin(time * 0.5) * 0.02, 1.0 - p * 1.1 + Math.sin(time * 0.3) * 0.05, 0.08);
    tess.scale.setScalar(1 - 0.35 * k);
    fade(tess, 1 - k); tess.visible = k < 0.999;
    /* Thor: arrives from below right, banking, and settles */
    const e = 1 - k;
    thor.position.set(3.8 * e, -0.05 + bob * 0.6 - 1.3 * e, -1.2 * e);
    thor.rotation.set(0.28 + 0.2 * e, -0.55 + 0.9 * e + (p - 0.62) * 0.7 + Math.sin(time * 0.4) * 0.03, -0.12 + 0.45 * e);
    thor.scale.setScalar(0.7 + 0.3 * k);
    fade(thor, k); thor.visible = k > 0.001;
    if (floor) { const v = Math.abs(k - 0.5) * 2; floor.style.opacity = (0.35 + 0.65 * v).toFixed(3); floor.style.transform = `scaleX(${(0.7 + 0.3 * v).toFixed(3)})`; }
    R.render(scene, cam);
  };

  let vis = false, raf = 0;
  const loop = () => { raf = 0; if (!vis) return; p = window.__vehP || 0; draw(); raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => { vis = es.some(e => e.isIntersecting); if (vis && !raf) raf = requestAnimationFrame(loop); }).observe(stage);
  addEventListener('resize', () => { W = 0; });
}
