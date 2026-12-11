import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger);
import { initLoopVideo } from './loopvideo.js';
initLoopVideo(); /* loop test: Line 3D vs rendered video */
Object.assign(window, { gsap, ScrollTrigger }); /* loop3d.js uses the global gsap ticker */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const whenReady = fn => window.__astreiaReady ? fn() : addEventListener('astreia:ready', fn, { once: true });

/* smooth scroll */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (!window.__astreiaReady) { lenis.stop(); whenReady(() => lenis.start()); }
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if ((id === '#tessera' || id === '#thor') && window.__vehY) { e.preventDefault(); closeMenu(); const y = window.__vehY(id); lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); return; }
  if (id === '#mission' && window.__scienceY) { e.preventDefault(); closeMenu(); const y = window.__scienceY(); lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); return; }
  const el = id === '#top' ? document.body : $(id);
  if (!el) return; e.preventDefault(); closeMenu();
  lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -72 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* nav: solid after hero, active link by section, mobile menu */
const nav = $('#nav'), burger = $('.burger'), mnav = $('#mnav');
ScrollTrigger.create({ start: 80, end: 'max', onToggle: s => nav.classList.toggle('solid', s.isActive) });
const navItems = $$('.pill [data-nav]');
const NAVKEY = { '#platform': 'products', '#tessera': 'products', '#thor': 'products', '#vision': 'company', '#team': 'company', '#updates': 'company' };
const setOn = h => { const k = h === '#top' ? 'top' : h === '#mission' ? 'company' : (NAVKEY[h] || ''); navItems.forEach(n => n.classList.toggle('on', n.dataset.nav === k)); };
/* dropdowns: open on hover (CSS) and on tap/click */
$$('.dd > button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const d = b.parentElement, o = !d.classList.contains('open'); $$('.dd').forEach(x => x.classList.remove('open')); d.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); }));
document.addEventListener('click', () => $$('.dd').forEach(x => x.classList.remove('open')));
$$('.ddm a').forEach(a => a.addEventListener('click', () => $$('.dd').forEach(x => x.classList.remove('open'))));
function closeMenu() { burger?.setAttribute('aria-expanded', 'false'); mnav?.classList.remove('on'); }
burger?.addEventListener('click', () => { const o = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', String(o)); mnav.classList.toggle('on', o); });

/* UTC clocks */
const clocks = [$('#utc'), $('#futc')].filter(Boolean);
const tick = () => { const s = new Date().toISOString().slice(11, 19); clocks.forEach(c => (c.textContent = s)); };
tick(); setInterval(tick, 1000);

/* hero intro + parallax */
whenReady(() => {
if (!RM) {
  gsap.from('.htitle .ln>span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .15 });
  gsap.from('.hrow, .hfoot', { opacity: 0, y: 16, duration: 1.1, ease: 'expo.out', stagger: .1, delay: .6 });
  gsap.from('#globe', { opacity: 0, duration: 2, ease: 'power2.out' });
}
});

/* premise: the globe from the original site. The Earth limb pulls back into a dot globe,
   Tessera (small) floats on its orbit with the deck callout, the two statements fill in word by word. */
{
  const cv = $('#globe'), g = cv?.getContext('2d');
  if (g) {
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (p, a, b) => clamp((p - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const LIMB = { w: 2386, h: 536, cx: 2420, cy: 5732, r: 5727 };
    const N = 9000, P = [], ga = Math.PI * (3 - Math.sqrt(5));
    const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, f = t => t * t * (3 - 2 * t); let v = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) v += hsh(xi + a, yi + b, zi + c) * (a ? f(xf) : 1 - f(xf)) * (b ? f(yf) : 1 - f(yf)) * (c ? f(zf) : 1 - f(zf)); return v; };
    const fbm = (x, y, z) => vn(x * 1.6, y * 1.6, z * 1.6) * .55 + vn(x * 3.4, y * 3.4, z * 3.4) * .28 + vn(x * 7, y * 7, z * 7) * .17;
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = ga * i; const x = Math.cos(t) * r, z = Math.sin(t) * r; P.push([x, y, z, fbm(x + 3, y + 3, z + 3) > .47]); }
    const stars = Array.from({ length: 220 }, () => [Math.random(), Math.random(), Math.random() * .8 + .2, Math.random() * 6.28]);
    let dpr = 1, w = 0, h = 0, on = false;
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; };
    const earthImg = new Image(); earthImg.src = '/assets/earth-limb.webp';
    const tesImg = new Image(); tesImg.src = '/assets/tessera.webp';
    const st = { pull: 0, rot: 0, ph: 0 }, ptr = { x: 0, y: 0 }, ptrT = { x: 0, y: 0 };
    if (matchMedia('(hover:hover)').matches && !RM) cv.closest('.hcard').addEventListener('pointermove', e => { const r = e.currentTarget.getBoundingClientRect(); ptrT.x = (e.clientX - r.left) / r.width - .5; ptrT.y = (e.clientY - r.top) / r.height - .5; });
    const tilt = .38, ct = Math.cos(tilt), stt = Math.sin(tilt);
    const proj = (x, y, z, a) => { const ca = Math.cos(a), sa = Math.sin(a); const X = x * ca + z * sa, Z = -x * sa + z * ca; return [X, y * ct - Z * stt, y * stt + Z * ct]; };
    const oc = document.createElement('canvas');
    const frame = () => {
      if (!on) return; if (cv.clientWidth !== w || cv.clientHeight !== h) size(); if (!w) return;
      const t = performance.now() / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      ptr.x += (ptrT.x * (1 - st.pull) - ptr.x) * .05; ptr.y += (ptrT.y * (1 - st.pull) - ptr.y) * .05;
      const mob = w < 820, k = st.pull, ek = sm(0, 1, k);
      /* stars */
      for (const s of stars) { g.globalAlpha = s[2] * (.6 + .4 * Math.sin(t * s[2] + s[3])) * .8; g.fillStyle = '#F1F1EC'; g.fillRect(s[0] * w, s[1] * h, 1.2, 1.2); }
      g.globalAlpha = 1;
      /* from a horizon across the frame to a globe on the right */
      const R0 = Math.min(w, h) * (mob ? .34 : .37), X1 = mob ? w * .5 : w * .72, Y1 = mob ? h * .32 : h * .5;
      const kk0 = (w * 1.24) / LIMB.w, Rs = LIMB.r * kk0, Xs = -w * .12 + LIMB.cx * kk0, Ys = (h * 1.06 - LIMB.h * kk0) + (LIMB.cy - LIMB.r) * kk0 + Rs; /* hero: the limb photo across the bottom of the card */
      const R = Math.exp(lerp(Math.log(Rs), Math.log(R0), ek)), cx = lerp(Xs, X1, ek), cy = lerp(Ys - Rs, Y1 - R0, ek) + R;
      const tex = 1 - sm(.15, .6, k), dots = sm(.25, .8, k), a = st.rot + (RM ? 0 : t * .05);
      const ag = Math.min(R * .18, 70), gr = g.createRadialGradient(cx, cy, R - ag * .2, cx, cy, R + ag); gr.addColorStop(0, 'rgba(124,196,255,.24)'); gr.addColorStop(1, 'rgba(124,196,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R + ag, 0, Math.PI * 2); g.fill();
      { const bg = g.createRadialGradient(cx - R * .35, cy - R * .35, R * .1, cx, cy, R); bg.addColorStop(0, 'rgba(22,30,38,.98)'); bg.addColorStop(1, 'rgba(6,8,8,.98)'); g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); }
      if (tex > 0 && earthImg.complete && earthImg.naturalWidth) {
        const kk = R / LIMB.r, ix = cx - LIMB.cx * kk, iy = cy - LIMB.cy * kk, iw = LIMB.w * kk, ih = LIMB.h * kk;
        if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height; }
        const o = oc.getContext('2d'); o.setTransform(dpr, 0, 0, dpr, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h);
        o.drawImage(earthImg, ix, iy, iw, ih);
        const depth = Math.min(R * .22, Math.max(260, h * .5)), mg = o.createRadialGradient(cx, cy, Math.max(0, R - depth), cx, cy, R); mg.addColorStop(0, `rgba(0,0,0,${(1 - ek).toFixed(3)})`); mg.addColorStop(.55, `rgba(0,0,0,${Math.max(.85, 1 - ek).toFixed(3)})`); mg.addColorStop(1, 'rgba(0,0,0,1)');
        o.globalCompositeOperation = 'destination-in'; o.fillStyle = mg; o.fillRect(0, 0, w, h);
        const vg = o.createLinearGradient(0, iy + ih * .62, 0, iy + ih); vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = vg; o.fillRect(0, 0, w, h);
        const hg = o.createLinearGradient(ix + iw * .72, 0, ix + iw, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(1, `rgba(0,0,0,${(1 - ek).toFixed(3)})`); o.fillStyle = hg; o.fillRect(0, 0, w, h); o.globalCompositeOperation = 'source-over'; /* no hard edge where the photo ends */
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip(); g.globalAlpha = tex; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(oc, 0, 0); g.restore(); g.globalAlpha = 1;
      }
      if (dots > .01) {
        g.globalAlpha = dots;
        for (const p of P) { const [X, Y, Z] = proj(p[0], p[1], p[2], a); if (Z < 0) continue; const light = Math.max(0, X * -.55 + Y * .35 + Z * .75), edge = Math.min(1, Z * 3);
          const al = (p[3] ? .3 + .7 * light : .08 + .2 * light) * edge; if (al < .03) continue; const s = (p[3] ? 1.7 : 1.1) * (.55 + Z * .55);
          g.fillStyle = p[3] ? `rgba(241,241,236,${al.toFixed(3)})` : `rgba(150,190,230,${al.toFixed(3)})`; g.beginPath(); g.arc(cx + X * R, cy - Y * R, s / 2, 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
      }
      const rg = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rg.addColorStop(0, 'rgba(140,200,255,.75)'); rg.addColorStop(.5, 'rgba(140,200,255,.12)'); rg.addColorStop(1, 'rgba(140,200,255,0)'); g.strokeStyle = rg; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.stroke();
      /* orbit ring */
      const oi = .5, ro = 1.32, segs = 160, pts = [];
      for (let i = 0; i <= segs; i++) { const u = i / segs * Math.PI * 2; pts.push(proj(Math.cos(u) * ro, Math.sin(u) * ro * Math.sin(oi), Math.sin(u) * ro * Math.cos(oi), .6)); }
      g.globalAlpha = sm(.6, 1, k); g.lineWidth = 1;
      for (let i = 0; i < segs; i++) { const q1 = pts[i], q2 = pts[i + 1]; const behind = q1[2] < 0 && Math.hypot(q1[0], q1[1]) < 1; if (behind) continue; g.strokeStyle = `rgba(241,241,236,${(q1[2] < 0 ? .07 : .12 + .3 * Math.min(1, q1[2] / 1.2)).toFixed(3)})`; g.beginPath(); g.moveTo(cx + q1[0] * R, cy - q1[1] * R); g.lineTo(cx + q2[0] * R, cy - q2[1] * R); g.stroke(); }
      g.globalAlpha = 1;
      /* Tessera: floats above the horizon at first, then settles small on its orbit */
      const u = (mob ? 2.45 : 2.95) + (RM ? 0 : Math.sin(t * .22) * .035) + st.ph * .06;
      const q = proj(Math.cos(u) * ro, Math.sin(u) * ro * Math.sin(oi), Math.sin(u) * ro * Math.cos(oi), .6);
      const bob = RM ? 0 : Math.sin(t * .75) * lerp(12, 6, ek);
      const ox = X1 + q[0] * R0, oy = Y1 - q[1] * R0, ow = Math.max(84, R0 * .4) * (.75 + .25 * q[2]);
      const fw = mob ? w * .96 : Math.min(w * .58, 960), fx = mob ? w * 1.14 - fw / 2 : w * .96 - fw / 2 + ptr.x * 28, fy = h * (mob ? .18 : .15) + fw * .17 + ptr.y * 18;
      const te = sm(0, .95, k), tx = lerp(fx, ox, te), ty = lerp(fy, oy, te) + bob, tw = lerp(fw, ow, te);
      const rot = lerp(0, -.12, te) + (RM ? 0 : Math.sin(t / 3.5) * .022);
            if (tesImg.complete && tesImg.naturalWidth) {
        const asp = tesImg.naturalHeight / tesImg.naturalWidth;
        if (k > .6) { const gl = g.createRadialGradient(tx, ty, 0, tx, ty, tw * .9); gl.addColorStop(0, `rgba(140,200,255,${(.16 * sm(.6, 1, k)).toFixed(3)})`); gl.addColorStop(1, 'rgba(140,200,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(tx, ty, tw * .9, 0, 6.283); g.fill(); }
        g.save(); g.translate(tx, ty); g.rotate(rot); g.drawImage(tesImg, -tw / 2, -tw * asp / 2, tw, tw * asp); g.restore();
      }
      /* deck callout */
      if (k > .72) { const al = sm(.72, 1, k); g.save(); g.globalAlpha = al; const nx = tx + tw * .13, ny = ty - tw * .09;
        g.font = '400 10px "Geist Mono", ui-monospace, monospace'; if ('letterSpacing' in g) g.letterSpacing = '3px'; const lw = g.measureText('TESSERA').width;
        const ax = nx + tw * .42, ay = ny - tw * .34, ex = ax + lw + 6;
        g.fillStyle = '#E5602A'; g.beginPath(); g.arc(nx, ny, 2.5, 0, 6.283); g.fill();
        g.strokeStyle = 'rgba(241,241,236,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(nx + 4, ny - 4); g.lineTo(ax, ay); g.lineTo(ex, ay); g.stroke();
        g.fillStyle = 'rgba(241,241,236,.95)'; g.fillText('TESSERA', ax + 3, ay - 7); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.restore(); }
    };
    size(); addEventListener('resize', size);
    new IntersectionObserver(es => { on = es[0].isIntersecting; }, { rootMargin: '100% 0px' }).observe(cv);
    gsap.ticker.add(frame);
    /* words fill in, statements swap, the camera pulls back */
    const fw = $$('#premise [data-fw]').map(p => { p.innerHTML = p.textContent.trim().split(/\s+/).map(x => `<span class="fw">${x}</span>`).join(' '); return $$('.fw', p); });
    const sts = [$('#gst0'), $('#gst1')], bars = $$('#gsteps b i'), steps = $$('#gsteps span'), hin = $('.hero .hin'), gui = $('#premise');
    const paint = p => {
      /* 0–.16 the hero copy leaves · .08–.5 the camera pulls back · .3 the premise arrives · .36–.95 the two statements */
      const hk = seg(p, 0, .16);
      gsap.set(hin, { opacity: 1 - hk, y: -50 * hk, filter: `blur(${(hk * 6).toFixed(2)}px)`, visibility: hk >= 1 ? 'hidden' : 'visible' });
      st.pull = seg(p, .08, .5); st.rot = p * 1.4; st.ph = p * 2;
      const gk = seg(p, .26, .36); gsap.set(gui, { opacity: gk, visibility: gk > 0 ? 'visible' : 'hidden' });
      const f0 = seg(p, .34, .56), f1 = seg(p, .74, .94);
      fw[0].forEach((x, i) => x.classList.toggle('on', i < f0 * fw[0].length)); fw[1].forEach((x, i) => x.classList.toggle('on', i < f1 * fw[1].length));
      const out = seg(p, .62, .68), inn = seg(p, .67, .74);
      gsap.set(sts[0], { opacity: 1 - out, y: -36 * out, filter: `blur(${(out * 6).toFixed(2)}px)` });
      gsap.set(sts[1], { opacity: inn, y: 36 * (1 - inn), filter: `blur(${((1 - inn) * 6).toFixed(2)}px)` });
      gsap.set(bars[0], { scaleX: seg(p, .3, .66) }); gsap.set(bars[1], { scaleX: seg(p, .66, 1) });
      steps.forEach((e, i) => e.classList.toggle('on', i === (p >= .66 ? 1 : 0)));
    };
    paint(0);
    const pinST = ScrollTrigger.create({
      trigger: '#hero', start: 'top top', end: () => '+=' + innerHeight * 2.8, pin: true, pinSpacing: true, scrub: RM ? true : .8, anticipatePin: 1,
      onUpdate: s => { paint(s.progress); if (s.isActive) setOn(s.progress > .3 ? '#mission' : '#top'); }
    });
    window.__scienceY = () => pinST.start + (pinST.end - pinST.start) * .5;
  }
}

/* applications tabs (hover on desktop, tap everywhere) */
{
  const btns = $$('.slist button'), items = $$('.sitem');
  const show = i => { btns.forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', String(i === j)); }); items.forEach((it, j) => it.classList.toggle('on', i === j)); };
  btns.forEach((b, i) => { b.addEventListener('click', () => show(i)); b.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && show(i)); });
}

/* the loop: pinned section drives the old real-time 3D (loop3d.js) through 7 steps */
{
  const loopEl = $('#loop'), steps = $$('.lstep'), bars = $$('.lbar i'), lis = $$('.lbar li'), num = $('#lnum');
  const PH = ['Ascent', 'Ascent', 'Ascent', 'Ascent', 'On station', 'Re-entry', 'Re-entry'];
  const VE = ['Thor', 'Thor', 'Thor', 'Thor', 'Tessera', 'Thor', 'Thor'];
  const PA = ['Loaded', 'Loaded', 'Ascending', 'Ascending', 'In experiment', 'Descending', 'Delivered'];
  const DA = ['Standby', 'Standby', 'Standby', 'Standby', 'Live', 'Blackout', 'Archived'];
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
  let cur = -1;
  const show = i => {
    if (i === cur) return; const prev = cur; cur = i;
    steps.forEach((st, j) => {
      const els = st.children;
      if (j === i) { st.classList.add('on'); gsap.fromTo(st, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: RM ? 0 : .7, ease: 'expo.out', overwrite: true }); }
      else if (j === prev) gsap.to(st, { autoAlpha: 0, y: -14, duration: RM ? 0 : .3, overwrite: true, onComplete: () => st.classList.remove('on') });
      else { gsap.set(st, { autoAlpha: 0 }); st.classList.remove('on'); }
    });
    lis.forEach((li, j) => { li.classList.toggle('cur', j === i); li.classList.toggle('done', j < i); });
    if (num) num.textContent = String(i + 1).padStart(2, '0');
    set('#tPh', PH[i]); set('#tVe', VE[i]); set('#tPa', PA[i]); set('#tDa', DA[i]); $('#tDa')?.classList.toggle('hot', i === 4 || i === 5);
  };
  show(0);
  if (loopEl) {
    ScrollTrigger.create({
      trigger: '#loop .lframe', start: 'top 64px', end: () => '+=' + innerHeight * 5, pin: loopEl, pinSpacing: true, scrub: .6, anticipatePin: 1,
      onUpdate: s => {
        const t = Math.min(6.999, s.progress * 7);
        window.__loopT = t; window.__loop3d && window.__loop3d.set(t);
        show(Math.floor(t));
        bars.forEach((b, j) => gsap.set(b, { scaleX: Math.max(0, Math.min(1, t - j)) }));
      }
    });
    /* load three.js + the model only when the section is near */
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); import('./loop3d.js'); } }, { rootMargin: '150% 0px' });
    io.observe(loopEl);
  }
}

/* products: one pinned 3D stage; Tessera turns, then hands over to Thor (both ways) */
{
  const sec = $('#platform'), vps = $$('#platform .vp'), rail = $('#platform .vrail b'), tabs = $$('#platform .vrail span');
  if (sec && vps.length === 2) {
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    /* the copy hands over line by line through a mask: Tessera's lines leave upward, Thor's rise into place */
    const rows = vps.map(v => [...v.querySelectorAll('.vtop,.vname,.vd,.vspecs,.tlink')]);
    const out = (el, o) => { el.style.transform = `translateY(${(-34 * o).toFixed(1)}px)`; el.style.opacity = (1 - o).toFixed(3); el.style.clipPath = `inset(${(-20).toFixed(0)}px 0 ${(o * 100).toFixed(1)}% 0)`; };
    const inn = (el, n) => { el.style.transform = `translateY(${(34 * (1 - n)).toFixed(1)}px)`; el.style.opacity = n.toFixed(3); el.style.clipPath = `inset(${((1 - n) * 100).toFixed(1)}% 0 -20px 0)`; };
    const setP = p => {
      window.__vehP = p;
      rows[0].forEach((el, i) => out(el, ss(0.32 + i * 0.03, 0.44 + i * 0.03, p)));
      rows[1].forEach((el, i) => inn(el, ss(0.52 + i * 0.03, 0.64 + i * 0.03, p)));
      const second = p > 0.5;
      vps.forEach((v, i) => { v.classList.toggle('on', i === (second ? 1 : 0)); v.style.pointerEvents = i === (second ? 1 : 0) ? 'auto' : 'none'; });
      tabs.forEach((t, i) => t.classList.toggle('on', i === (second ? 1 : 0)));
      if (rail) gsap.set(rail, { scaleX: p });
    };
    setP(0);
    const vehST = ScrollTrigger.create({ trigger: sec, start: 'top 64px', end: () => '+=' + innerHeight * 1.6, pin: true, scrub: true, refreshPriority: -1,
      onUpdate: s => setP(s.progress) });
    window.__vehY = id => vehST.start + (vehST.end - vehST.start) * (id === '#thor' ? 0.85 : 0.1);
    const io2 = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io2.disconnect(); import('./vehicles3d.js'); } }, { rootMargin: '150% 0px' });
    io2.observe(sec);
  }
}

/* evidence: drag to compare, two specimens */
{
  const cmp = $('#cmp'), data = JSON.parse($('#proofData')?.textContent || '[]');
  if (cmp && data.length) {
    const ca = $('.ca', cmp), cb = $('.cb', cmp), h = $('.ch', cmp), tabs = $$('.ptabs button');
    const setX = v => { v = Math.max(0, Math.min(100, v)); cmp.style.setProperty('--x', v + '%'); h.setAttribute('aria-valuenow', Math.round(v)); };
    let drag = false;
    const at = e => { const r = cmp.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); };
    cmp.addEventListener('pointerdown', e => { drag = true; cmp.setPointerCapture(e.pointerId); at(e); });
    cmp.addEventListener('pointermove', e => drag && at(e));
    cmp.addEventListener('pointerup', () => (drag = false));
    h.addEventListener('keydown', e => { const v = parseFloat(cmp.style.getPropertyValue('--x')); if (e.key === 'ArrowLeft') setX(v - 5); if (e.key === 'ArrowRight') setX(v + 5); });
    const show = i => {
      tabs.forEach((t, j) => { t.classList.toggle('on', i === j); t.setAttribute('aria-selected', String(i === j)); });
      const d = data[i];
      gsap.to([ca, cb, '#ecap'], { opacity: 0, duration: .25, onComplete: () => {
        ca.src = d.a; ca.alt = d.aa; cb.src = d.b; cb.alt = d.ba; $('#ecap').textContent = d.cap; $('#esrc').textContent = d.src; $('#ecur').textContent = String(i + 1).padStart(2, '0');
        gsap.to([ca, cb, '#ecap'], { opacity: 1, duration: .5 });
        if (!RM) { const o = { v: 82 }; gsap.to(o, { v: 50, duration: 1.2, ease: 'expo.out', onUpdate: () => setX(o.v) }); }
      } });
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    /* first time in view, the divider sweeps across to show both sides */
    /* the divider follows the scroll, both ways, until someone drags it */
    let touched = false; cmp.addEventListener('pointerdown', () => (touched = true));
    if (!RM) { setX(92); ScrollTrigger.create({ trigger: cmp, start: 'top 85%', end: 'top 35%', scrub: .6, onUpdate: s => { if (!touched) setX(92 - 42 * s.progress); } }); }
  }
}

/* cta star turns with scroll */
if (!RM) gsap.to('.cstar', { rotate: 180, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });

/* footer wordmark rises */
if (!RM) gsap.from('.fword', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

/* reveals, card entrances and the access flip: created after every pin so their positions include the pinned scroll lengths */
$$('[data-r]').forEach(el => {
  if (RM) return;
  gsap.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 72%', scrub: .6 } });
});
/* cards arrive: each framed chapter grows into place as it enters */
if (!RM) {
  $$('.lcard, .ev, .mframe').forEach(el => {
    gsap.fromTo(el, { scale: .93, opacity: .5 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 55%', scrub: true } });
  });
}

/* access: today turns over into "with the loop", one column at a time */
{
  const box = $('.stats.acc');
  if (box) ScrollTrigger.create({ trigger: box, start: 'top 78%', onEnter: () => box.classList.add('go'), onLeaveBack: () => box.classList.remove('go') });
  if (box && RM) box.classList.add('go');
}

/* moments: line drawings in the loop's language; the line fills word by word (both ways) */
{
  $$('[data-fw2]').forEach(p => { p.innerHTML = p.textContent.trim().split(/\s+/).map(x => `<span class="fw2">${x}</span>`).join(' '); });
  /* on narrow screens the drawings crop closer, so the lines stay readable */
  { const vb = { m2: ['0 170 1600 640', '400 160 1200 650'], m1: ['0 430 1600 380', '160 470 1280 330'] };
    const fit = () => Object.entries(vb).forEach(([id, [w, n]]) => { const sv = document.querySelector(`#${id} .mart`); if (sv) sv.setAttribute('viewBox', innerWidth < 760 ? n : w); });
    fit(); addEventListener('resize', fit); }
  $$('.moment').forEach(m => {
    const words = $$('.fw2', m), fr = $('.mframe', m);
    ScrollTrigger.create({ trigger: fr, start: 'top 75%', end: 'bottom 70%', scrub: true,
      onUpdate: s => { const k = Math.min(1, s.progress / .55); words.forEach((w, i) => w.classList.toggle('on', i < k * words.length)); } });
    if (RM) { words.forEach(w => w.classList.add('on')); }
    /* the paths draw with scroll, both ways */
    const draw = $$('.mup,.mdn,.mdnglow', m).map(el => { const L = el.getTotalLength(); el.style.strokeDasharray = L; el.style.strokeDashoffset = RM ? 0 : L; return [el, L]; });
    if (m.id === 'm2') {
      /* Thor rides the trajectory with a short glowing tail: white on the way up, plasma on the way home */
      const up = $('.mup', m), dn = $('.mdn', m), dot = $('.mthor', m), t1 = $('#m2tail'), t2 = $('#m2tail2'), Lu = up.getTotalLength(), Ld = dn.getTotalLength(), TL = 110;
      const tail = (el, L, pos) => { if (pos <= 0) { el.style.strokeDasharray = `0 ${L * 2}`; return; } const len = Math.min(TL, pos); el.style.strokeDasharray = `0 ${(pos - len).toFixed(1)} ${len.toFixed(1)} ${L * 2}`; };
      const place = k => { const onUp = k < .5, el = onUp ? up : dn, L = onUp ? Lu : Ld, q = onUp ? k * 2 : (k - .5) * 2, pt = el.getPointAtLength(q * L);
        dot.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`); dot.classList.toggle('hot', !onUp); dot.style.opacity = k <= 0.002 || k >= .998 ? 0 : 1;
        tail(t1, Lu, onUp ? q * Lu : (k > .5 ? Math.max(0, Lu - (k - .5) * 2 * Lu * 4) && 0 : 0)); tail(t2, Ld, onUp ? 0 : q * Ld); };
      place(RM ? .5 : 0);
      if (!RM) ScrollTrigger.create({ trigger: fr, start: 'top 70%', end: 'bottom 75%', scrub: .6, onUpdate: s => {
        const k = s.progress; draw.forEach(([el, L]) => { const up1 = el.classList.contains('mup'); const q = up1 ? Math.min(1, k * 2) : Math.max(0, k * 2 - 1); el.style.strokeDashoffset = L * (1 - q); }); place(k); } });
    } else {
      /* Tessera keeps orbiting the full ellipse; on the far side it slips behind the planet */
      const orb = $('#m1full'), node = $('.m1t', m), L = orb.getTotalLength(); let ph = .25, vis = false;
      new IntersectionObserver(es => { vis = es.some(e => e.isIntersecting); }).observe(fr);
      const set = () => { const q = ((ph % 1) + 1) % 1, pt = orb.getPointAtLength(q * L), back = pt.y > 700, k = back ? Math.min(1, (pt.y - 700) / 40) : 0;
        node.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(${(1 - .25 * k).toFixed(3)})`); node.style.opacity = (1 - .9 * k).toFixed(3); };
      set();
      if (!RM) {
        gsap.ticker.add((t, dt) => { if (!vis) return; ph += dt * .000016; set(); });
        ScrollTrigger.create({ trigger: fr, start: 'top 80%', end: 'top 20%', scrub: .6, onUpdate: s => { draw.forEach(([el, Lx]) => { el.style.strokeDashoffset = Lx * (1 - s.progress); }); } });
      }
    }
  });
}

/* active nav link: created last so it measures after the Loop pin adds its scroll length */
['#loop', '#m2', '#platform', '#m1', '#proof', '#applications', '#vision', '#team', '#updates', '#join'].forEach(h => {
  const el = $(h); if (!el) return;
  const pinEnd = h === '#loop' ? { end: () => '+=' + (innerHeight * 5 + el.offsetHeight * .55) } : { end: 'bottom 45%' };
  ScrollTrigger.create({ trigger: el, start: 'top 45%', ...pinEnd, onToggle: s => s.isActive && setOn(h) });
});
addEventListener('load', () => ScrollTrigger.refresh());

/* the preloader hides the scrollbar; when it comes back the page gets narrower, so pinned frames measure again */
{ let cw = document.documentElement.clientWidth, tid;
  new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w === cw) return; cw = w; clearTimeout(tid); tid = setTimeout(() => ScrollTrigger.refresh(), 120); }).observe(document.documentElement); }
