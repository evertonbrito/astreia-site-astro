import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger);
Object.assign(window, { gsap, ScrollTrigger }); /* loop3d.js uses the global gsap ticker */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

/* smooth scroll */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); const el = id === '#top' ? document.body : $(id);
  if (!el) return; e.preventDefault(); closeMenu();
  lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -72 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* nav: solid after hero, active link by section, mobile menu */
const nav = $('#nav'), burger = $('.burger'), mnav = $('#mnav');
ScrollTrigger.create({ start: 80, end: 'max', onToggle: s => nav.classList.toggle('solid', s.isActive) });
const links = $$('.pill a');
const NAVMAP = { '#proof': '#premise', '#access': '#applications', '.loophead': '#loop' };
const setOn = h => { h = NAVMAP[h] || h; links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === h)); };
function closeMenu() { burger?.setAttribute('aria-expanded', 'false'); mnav?.classList.remove('on'); }
burger?.addEventListener('click', () => { const o = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', String(o)); mnav.classList.toggle('on', o); });

/* UTC clocks */
const clocks = [$('#utc'), $('#futc')].filter(Boolean);
const tick = () => { const s = new Date().toISOString().slice(11, 19); clocks.forEach(c => (c.textContent = s)); };
tick(); setInterval(tick, 1000);

/* hero intro + parallax */
if (!RM) {
  gsap.from('.htitle .ln>span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .15 });
  gsap.from('.hrow, .hfoot, .hback', { opacity: 0, y: 16, duration: 1.1, ease: 'expo.out', stagger: .1, delay: .6 });
  gsap.from('#hvis', { x: 80, opacity: 0, duration: 2.2, ease: 'expo.out', delay: .3 });
  gsap.from('.hbg .earth', { yPercent: 18, opacity: 0, duration: 2.4, ease: 'expo.out' });
  gsap.to('.hbg .earth', { yPercent: 14, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* hero: Tessera floats (slow bob + drift), follows the pointer a little */
{
  const hv = $('#hvis img');
  if (hv && !RM) {
    gsap.to(hv, { y: -14, duration: 4.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.fromTo(hv, { rotation: -1.4 }, { rotation: 1.2, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    if (matchMedia('(hover:hover)').matches) {
      const h = $('#hvis'), qx = gsap.quickTo(h, 'x', { duration: 1.6, ease: 'power3' }), qy = gsap.quickTo(h, 'y', { duration: 1.6, ease: 'power3' });
      $('.hcard').addEventListener('pointermove', e => { const r = e.currentTarget.getBoundingClientRect(); qx(((e.clientX - r.left) / r.width - .5) * 28); qy(((e.clientY - r.top) / r.height - .5) * 18); });
    }
  }
}

/* hero: starfield (drawn only while the hero is on screen) */
{
  const cv = $('#stars'), ctx = cv?.getContext('2d');
  if (ctx) {
    let W = 0, H = 0, DPR = Math.min(2, devicePixelRatio || 1), stars = [], on = true;
    const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      stars = Array.from({ length: Math.round(W * H / 2600) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() < .08 ? 1.2 : Math.random() * .7 + .25, a: Math.random() * .6 + .2, p: Math.random() * 6.28, s: Math.random() * .8 + .2 })); };
    const draw = t => { if (!on) return; ctx.clearRect(0, 0, W, H);
      for (const s of stars) { const tw = RM ? 1 : .65 + .35 * Math.sin(t / 1000 * s.s + s.p); ctx.globalAlpha = s.a * tw; ctx.fillStyle = '#F1F1EC'; ctx.beginPath(); ctx.arc((s.x - (RM ? 0 : t * .004 * s.s)) % W + (s.x - t * .004 * s.s < 0 ? W : 0), s.y, s.r, 0, 6.283); ctx.fill(); } };
    size(); addEventListener('resize', size);
    new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(cv);
    gsap.ticker.add(() => draw(performance.now()));
  }
}

/* reveals */
$$('[data-r]').forEach(el => {
  if (RM) return;
  gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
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
    const st = { pull: 0, rot: 0, ph: 0 };
    const tilt = .38, ct = Math.cos(tilt), stt = Math.sin(tilt);
    const proj = (x, y, z, a) => { const ca = Math.cos(a), sa = Math.sin(a); const X = x * ca + z * sa, Z = -x * sa + z * ca; return [X, y * ct - Z * stt, y * stt + Z * ct]; };
    const oc = document.createElement('canvas');
    const frame = () => {
      if (!on) return; if (cv.clientWidth !== w || cv.clientHeight !== h) size(); if (!w) return;
      const t = performance.now() / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const mob = w < 820, k = st.pull, ek = sm(0, 1, k);
      /* stars */
      for (const s of stars) { g.globalAlpha = s[2] * (.6 + .4 * Math.sin(t * s[2] + s[3])) * .8; g.fillStyle = '#F1F1EC'; g.fillRect(s[0] * w, s[1] * h, 1.2, 1.2); }
      g.globalAlpha = 1;
      /* from a horizon across the frame to a globe on the right */
      const R0 = Math.min(w, h) * (mob ? .34 : .37), X1 = mob ? w * .5 : w * .72, Y1 = mob ? h * .32 : h * .5;
      const Rs = w * 2.5, Xs = w * 1.02, Ys = h * .56 + Rs; /* like the hero: a horizon rising to the right, the limb photo spanning the frame */
      const R = Math.exp(lerp(Math.log(Rs), Math.log(R0), ek)), cx = lerp(Xs, X1, ek), cy = lerp(Ys - Rs, Y1 - R0, ek) + R;
      const tex = 1 - sm(.15, .6, k), dots = sm(.25, .8, k), a = st.rot + (RM ? 0 : t * .05);
      const ag = Math.min(R * .18, 70), gr = g.createRadialGradient(cx, cy, R - ag * .2, cx, cy, R + ag); gr.addColorStop(0, 'rgba(124,196,255,.24)'); gr.addColorStop(1, 'rgba(124,196,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R + ag, 0, Math.PI * 2); g.fill();
      { const bg = g.createRadialGradient(cx - R * .35, cy - R * .35, R * .1, cx, cy, R); bg.addColorStop(0, 'rgba(22,30,38,.98)'); bg.addColorStop(1, 'rgba(6,8,8,.98)'); g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); }
      if (tex > 0 && earthImg.complete && earthImg.naturalWidth) {
        const kk = R / LIMB.r, ix = cx - LIMB.cx * kk, iy = cy - LIMB.cy * kk, iw = LIMB.w * kk, ih = LIMB.h * kk;
        if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height; }
        const o = oc.getContext('2d'); o.setTransform(dpr, 0, 0, dpr, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h);
        o.drawImage(earthImg, ix, iy, iw, ih);
        const depth = Math.min(R * .22, Math.max(260, h * .5)), mg = o.createRadialGradient(cx, cy, Math.max(0, R - depth), cx, cy, R); mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(.55, 'rgba(0,0,0,.85)'); mg.addColorStop(1, 'rgba(0,0,0,1)');
        o.globalCompositeOperation = 'destination-in'; o.fillStyle = mg; o.fillRect(0, 0, w, h);
        const vg = o.createLinearGradient(0, iy + ih * .55, 0, iy + ih); vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = vg; o.fillRect(0, 0, w, h);
        const hg = o.createLinearGradient(ix + iw * .72, 0, ix + iw, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = hg; o.fillRect(0, 0, w, h); o.globalCompositeOperation = 'source-over'; /* no hard edge where the photo ends */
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
      const bob = RM ? 0 : Math.sin(t * .9) * 6;
      const ox = X1 + q[0] * R0, oy = Y1 - q[1] * R0, ow = Math.max(84, R0 * .4) * (.75 + .25 * q[2]);
      const fx = mob ? w * .62 : w * .7, fy = h * .32, fw = Math.min(w * (mob ? .7 : .4), 640);
      const te = sm(0, .95, k), tx = lerp(fx, ox, te), ty = lerp(fy, oy, te) + bob, tw = lerp(fw, ow, te);
      const rot = lerp(0, -.12, te) + (RM ? 0 : Math.sin(t / 2.6) * .025);
      { const r = cv.getBoundingClientRect(), sc = r.width / w; window.__gT = { x: r.left + tx * sc, y: r.top + ty * sc, w: tw * sc, rot }; }
      if (window.__flyDone !== false && tesImg.complete && tesImg.naturalWidth) {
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
    const sts = [$('#gst0'), $('#gst1')], bars = $$('#gsteps b i'), steps = $$('#gsteps span');
    const paint = p => {
      st.pull = RM ? 1 : seg(p, 0, .42); st.rot = p * 1.4; st.ph = p * 2;
      const f0 = seg(p, .02, .38), f1 = seg(p, .6, .9);
      fw[0].forEach((x, i) => x.classList.toggle('on', i < f0 * fw[0].length)); fw[1].forEach((x, i) => x.classList.toggle('on', i < f1 * fw[1].length));
      const out = seg(p, .44, .52), inn = seg(p, .5, .6);
      gsap.set(sts[0], { opacity: 1 - out, y: -36 * out, filter: `blur(${(out * 6).toFixed(2)}px)` });
      gsap.set(sts[1], { opacity: inn, y: 36 * (1 - inn), filter: `blur(${((1 - inn) * 6).toFixed(2)}px)` });
      gsap.set(bars[0], { scaleX: seg(p, 0, .5) }); gsap.set(bars[1], { scaleX: seg(p, .5, 1) });
      steps.forEach((e, i) => e.classList.toggle('on', i === (p >= .5 ? 1 : 0)));
    };
    paint(0);
    ScrollTrigger.create({
      trigger: '#premise .gframe', start: 'top 64px', end: () => '+=' + innerHeight * 2.2, pin: '#premise', pinSpacing: true, scrub: .8, anticipatePin: 1,
      onUpdate: s => paint(s.progress)
    });

    /* one Tessera: the hero station flies down into the globe chapter, then the canvas takes over */
    {
      const hv = $('#hvis img'), fly = $('#tFly');
      let f = 0; window.__flyDone = false;
      if (hv && fly && !RM) {
        ScrollTrigger.create({ trigger: '#premise .gframe', start: 'top bottom', end: 'top 64px', scrub: true, onUpdate: s => { f = s.progress; } });
        const E = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        gsap.ticker.add(() => {
          const T = window.__gT;
          if (f <= .001 || !T) { hv.style.opacity = 1; fly.style.opacity = 0; window.__flyDone = false; return; }
          if (f >= .999) { hv.style.opacity = 0; fly.style.opacity = 0; window.__flyDone = true; return; }
          window.__flyDone = false; hv.style.opacity = 0; fly.style.opacity = 1;
          const r = hv.getBoundingClientRect(), e = E(f), asp = (hv.naturalHeight / hv.naturalWidth) || .34;
          const x = r.left + r.width / 2 + (T.x - (r.left + r.width / 2)) * e, y = r.top + r.height / 2 + (T.y - (r.top + r.height / 2)) * e, w = r.width + (T.w - r.width) * e;
          fly.style.width = w + 'px';
          fly.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - w * asp / 2).toFixed(1)}px,0) rotate(${(T.rot * e).toFixed(4)}rad)`;
        });
      } else window.__flyDone = true;
    }
  }
}

/* cards arrive: each framed chapter grows into place as it enters (the hero recedes as you leave it) */
if (!RM) {
  gsap.fromTo('.hcard', { scale: 1, '--dim': 0 }, { scale: .95, '--dim': .55, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  $$('.gframe, .lframe, .lcard, .slider').forEach(el => {
    gsap.fromTo(el, { scale: .93, opacity: .5 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 55%', scrub: true } });
  });
}

/* applications tabs (hover on desktop, tap everywhere) */
{
  const btns = $$('.slist button'), items = $$('.sitem');
  const show = i => { btns.forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', String(i === j)); }); items.forEach((it, j) => it.classList.toggle('on', i === j)); };
  btns.forEach((b, i) => { b.addEventListener('click', () => show(i)); b.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && show(i)); });
}

/* stats count-up */
$$('[data-count]').forEach(el => {
  const n = +el.dataset.count; if (RM || !n) return;
  const o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.to(o, { v: n, duration: 1.8, ease: 'expo.out', onUpdate: () => (el.textContent = Math.round(o.v)) }) });
  el.textContent = '0';
});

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
      trigger: loopEl, start: 'top 64px', end: () => '+=' + innerHeight * 6, pin: true, scrub: .6,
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

/* proof slider */
{
  const slides = $$('.slide'), dots = $$('.dots button'), cur = $('#pcur');
  let k = 0, timer;
  const go = i => {
    k = (i + slides.length) % slides.length;
    slides.forEach((s, j) => s.classList.toggle('on', j === k));
    dots.forEach((d, j) => { d.classList.remove('on', 'done'); if (j < k) d.classList.add('done'); });
    void dots[k]?.offsetWidth; dots[k]?.classList.add('on');
    if (cur) cur.textContent = String(k + 1).padStart(2, '0');
    clearTimeout(timer); if (!RM) timer = setTimeout(() => go(k + 1), 7000);
  };
  $('.nx')?.addEventListener('click', () => go(k + 1));
  $('.pv')?.addEventListener('click', () => go(k - 1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  ScrollTrigger.create({ trigger: '.slider', start: 'top 80%', once: true, onEnter: () => go(0) });
}

/* cta star turns with scroll */
if (!RM) gsap.to('.cstar', { rotate: 180, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });

/* footer wordmark rises */
if (!RM) gsap.from('.fword', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

/* active nav link: created last so it measures after the Loop pin adds its scroll length */
['#premise', '#proof', '#applications', '#access', '.loophead', '#loop', '#platform', '#company'].forEach(h => {
  const el = $(h); if (!el) return;
  const pinEnd = h === '#loop' ? { end: () => '+=' + (innerHeight * 6 + el.offsetHeight * .55) } : h === '#premise' ? { end: () => '+=' + (innerHeight * 2.4 + el.offsetHeight * .55) } : { end: 'bottom 45%' };
  ScrollTrigger.create({ trigger: el, start: 'top 45%', ...pinEnd, onToggle: s => s.isActive && setOn(h) });
});
ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 45%', onToggle: s => s.isActive && setOn('#top') });
addEventListener('load', () => ScrollTrigger.refresh());
