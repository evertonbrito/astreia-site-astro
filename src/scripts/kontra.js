import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger);
Object.assign(window, { gsap, ScrollTrigger }); /* loop3d.js uses the global gsap ticker */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const whenReady = fn => window.__astreiaReady ? fn() : addEventListener('astreia:ready', fn, { once: true });

/* smooth scroll + anchors */
let lenis = null;
if (!RM) { lenis = new Lenis({ lerp: .075, smoothWheel: true, wheelMultiplier: .85, touchMultiplier: 1.1 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); if (!window.__astreiaReady) { lenis.stop(); whenReady(() => lenis.start()); } }
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'), el = id === '#top' ? document.body : $(id); if (!el) return;
  e.preventDefault(); lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -80 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* UTC */
{ const c = $('#kutc'); const t = () => c && (c.textContent = 'UTC ' + new Date().toISOString().slice(11, 19)); t(); setInterval(t, 1000); }

/* hero: title rises in, the image settles and drifts with the scroll (both ways) */
whenReady(() => {
if (!RM) {
  gsap.from('.khtitle .ln>span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .1 });
  gsap.from('.khin>.brk, .khside, .khbar, .khmark', { opacity: 0, y: 18, duration: 1.1, ease: 'expo.out', stagger: .08, delay: .5 });
  gsap.fromTo('.khbg', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
  gsap.to('.khbg', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.khero', start: 'top top', end: 'bottom top', scrub: .6 } });
  gsap.to('.khmark', { rotate: 180, ease: 'none', scrollTrigger: { trigger: '.khero', start: 'top top', end: 'bottom top', scrub: true } });
}
});

/* platform tabs */
{
  const b = $$('.kplist button'), im = $$('.kpimg img'), tx = $$('.kpi');
  const show = i => { if (!st) $('.kplist')?.style.setProperty('--p', b.length > 1 ? i / (b.length - 1) : 0); b.forEach((x, j) => x.classList.toggle('on', i === j)); im.forEach((x, j) => x.classList.toggle('on', i === j)); tx.forEach((x, j) => x.classList.toggle('on', i === j)); };
  const byId = id => { const i = b.findIndex(x => x.parentElement.id === id); if (i > -1) show(i); };
  $$('a[href="#thor"], a[href="#tessera"]').forEach(a => a.addEventListener('click', () => byId(a.getAttribute('href').slice(1))));
  /* the card holds still while the page scrolls: Tessera first, then Thor, both ways */
  let st = null;
  const card = $('#platform .kpin');
  /* no hard stop: the card is caught D px early, glides to rest over 2D of scroll (its speed falls from the page's to zero),
     holds while Tessera hands over to Thor, then picks the page's speed back up over 2D before it lets go */
  const D = 120;
  let hold = [0, 1];
  if (card && !RM) gsap.matchMedia().add('(min-width:1101px) and (min-height:700px)', () => {
    const top = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
    const H = () => Math.round(innerHeight * .9 * (b.length - 1));
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
      .fromTo(card, { y: D }, { y: 0, ease: 'power1.out', duration: 2 * D })
      .to({}, { duration: H() })
      .to(card, { y: -D, ease: 'power1.in', duration: 2 * D });
    st = ScrollTrigger.create({
      trigger: '#platform', animation: tl, scrub: true, invalidateOnRefresh: true,
      start: () => 'top+=' + Math.round(parseFloat(getComputedStyle($('#platform')).paddingTop)) + ' ' + top() + 'px', /* section padding, not the card box: the card is still scaling in when this is measured */
      end: () => '+=' + (H() + 4 * D), pin: '#platform', pinSpacing: true, refreshPriority: -1,
      onRefresh: s => { const L = H() + 4 * D; hold = [2 * D / L, (2 * D + H()) / L]; },
      onUpdate: s => { const p = Math.max(0, Math.min(1, (s.progress - hold[0]) / (hold[1] - hold[0]))); show(Math.min(b.length - 1, Math.round(p * (b.length - 1)))); $('.kplist').style.setProperty('--p', p.toFixed(3)); }
    });
    return () => { st && st.kill(); st = null; gsap.set(card, { y: 0 }); };
  });
  const go = i => { if (st && st.end > st.start) { const f = hold[0] + (hold[1] - hold[0]) * (i / Math.max(1, b.length - 1)), y = st.start + (st.end - st.start) * f; lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); } show(i); };
  b.forEach((x, i) => { x.addEventListener('click', () => go(i)); });
}

/* the loop: pinned frame drives our real-time 3D (loop3d.js) through 7 steps, both ways */
{
  const loopEl = $('#loop'), steps = $$('.klstep'), bars = $$('.klbar i'), lis = $$('.klbar li'), num = $('#lnum');
  const PH = ['Ascent', 'Ascent', 'Ascent', 'Ascent', 'On station', 'Re-entry', 'Re-entry'];
  const VE = ['Thor', 'Thor', 'Thor', 'Thor', 'Tessera', 'Thor', 'Thor'];
  const PA = ['Loaded', 'Loaded', 'Ascending', 'Ascending', 'In experiment', 'Descending', 'Delivered'];
  const DA = ['Standby', 'Standby', 'Standby', 'Standby', 'Live', 'Blackout', 'Archived'];
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
  let cur = -1;
  const show = i => {
    if (i === cur) return; const prev = cur; cur = i;
    steps.forEach((st, j) => {
      if (j === i) { st.classList.add('on'); gsap.fromTo(st, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: RM ? 0 : .7, ease: 'expo.out', overwrite: true }); }
      else if (j === prev) gsap.to(st, { autoAlpha: 0, y: -14, duration: RM ? 0 : .3, overwrite: true, onComplete: () => st.classList.remove('on') });
      else { gsap.set(st, { autoAlpha: 0 }); st.classList.remove('on'); }
    });
    lis.forEach((li, j) => { li.classList.toggle('cur', j === i); li.classList.toggle('done', j < i); });
    if (num) num.textContent = String(i + 1).padStart(2, '0');
    set('#tPh', PH[i]); set('#tVe', VE[i]); set('#tPa', PA[i]); set('#tDa', DA[i]); $('#tDa')?.classList.toggle('hot', i === 4 || i === 5);
  };
  show(0);
  if (loopEl && $('#l3d')) { /* the 7-step 3D loop, kept for restore; the home now shows three moments */
    ScrollTrigger.create({
      trigger: '#loop .klf', start: () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return 'top ' + Math.round(n.getBoundingClientRect().height + fr * 2) + 'px'; }, end: () => '+=' + innerHeight * 5, pin: loopEl, pinSpacing: true, scrub: .6, anticipatePin: 1,
      onUpdate: s => { const t = Math.min(6.999, s.progress * 7); window.__loopT = t; window.__loop3d && window.__loop3d.set(t); show(Math.floor(t)); bars.forEach((b, j) => gsap.set(b, { scaleX: Math.max(0, Math.min(1, t - j)) })); }
    });
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); import('./loop3d.js'); } }, { rootMargin: '150% 0px' });
    io.observe(loopEl);
  }
}

/* moment: Thor crosses its frame with the scroll */
if (!RM) gsap.fromTo('.kmimg .thr', { xPercent: 30, yPercent: -50, rotation: -5 }, { xPercent: -25, yPercent: 60, rotation: 4, ease: 'none', scrollTrigger: { trigger: '.kmimg', start: 'top bottom', end: 'bottom top', scrub: .6 } });

/* faq: one open at a time */
$$('.kqi').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.kqi').forEach(o => o !== d && (o.open = false)); }));

/* reveals, cards growing in, both ways */
$$('[data-k]').forEach(el => {
  if (RM) return;
  gsap.fromTo(el, { opacity: 0, y: 26 }, { opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 72%', scrub: .6 } });
});
if (!RM) $$('.kpin, .kdark, .kfoot').forEach(el => gsap.fromTo(el, { scale: .95 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 55%', scrub: .8 } }));

/* menu: dropdowns (hover, focus, tap) and the active group */
{
  $$('.kdd > button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const d = b.parentElement, o = !d.classList.contains('open'); $$('.kdd').forEach(x => x.classList.remove('open')); d.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); }));
  document.addEventListener('click', () => $$('.kdd').forEach(x => x.classList.remove('open')));
  const groups = $$('.kdd'), KEY = { '#platform': 'products', '#mission': 'company', '#vision': 'company', '#team': 'company', '#updates': 'company' };
  ['#mission', '#loop', '#platform', '#evidence', '#work', '#vision', '#team', '#updates', '#join'].forEach(h => { const el = $(h); if (!el) return;
    ScrollTrigger.create({ trigger: el, start: 'top 45%', end: 'bottom 45%',
      onToggle: s => { if (!s.isActive) return; const k = KEY[h] || ''; groups.forEach(g => g.classList.toggle('on', g.dataset.nav === k)); } }); });
}
addEventListener('load', () => ScrollTrigger.refresh());

/* the preloader hides the scrollbar; when it comes back the page gets narrower, so pinned frames measure again */
{ let cw = document.documentElement.clientWidth, tid;
  new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w === cw) return; cw = w; clearTimeout(tid); tid = setTimeout(() => ScrollTrigger.refresh(), 120); }).observe(document.documentElement); }

/* ?slots shows what each provisional image or figure is waiting for */
if (/[?&]slots\b/.test(location.search)) document.documentElement.classList.add('slots');

/* the loop in line: the section holds while the whole mission plays on the scroll (glides in and out, no hard stop) */
{
  const svg = $('.kls.kfg'), card = $('#loop .kline');
  if (svg && card) {
    const route = $('#kRoute'), steps = $$('.kl4 li');
    const H = { ph: $('#hPh'), t: $('#hT'), a: $('#hA'), v: $('#hV'), d: $('#hD') };
    const wrap = $('.klsw'), bgSvg = $('.kls.kbg', wrap), VB = wrap.dataset.vb.split(' ').map(Number), GS = wrap.dataset.gs.split(' ').map(Number);
    const LT = route.getTotalLength(), LA = (() => { let lo = 0, hi = LT; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; route.getPointAtLength(m).x < 570 ? lo = m : hi = m; } return lo; })(), LB = LA + 60;
    const cl = v => Math.max(0, Math.min(1, v)), sm = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
    const pad = n => String(Math.floor(n)).padStart(2, '0');
    const met = h => h < 24 ? `T+ ${pad(h)}:${pad(h * 60 % 60)}:${pad(h * 3600 % 60)}` : `T+ ${pad(h / 24)}d ${pad(h % 24)}h`;
    /* route sampled once: no SVG geometry queries while scrolling */
    const N = 900, P = Array.from({ length: N + 1 }, (_, i) => { const q = route.getPointAtLength(LT * i / N); return [q.x, q.y]; });
    const pt = s => { const f = cl(s / LT) * N, i = Math.min(N - 1, Math.floor(f)), r = f - i, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const J = []; for (let d = 30; d < LA - 30; d += 58) J.push(d); { const L2 = LT - LB; for (let d = 30; d < L2 - 30; d += 58) J.push(LB + d); }
    const txt = (el, v) => { if (el._t !== v) { el._t = v; el.textContent = v; } };
    const tog = (el, c, on) => { if (el['_c' + c] !== on) { el['_c' + c] = on; el.classList.toggle(c, on); } };
    /* vector parts drawn live */
    const P2 = d => new Path2D(d);
    const thorP = $$('#kThor path').map(e => ({ p: P2(e.getAttribute('d')), c: e.getAttribute('class') }));
    const routeP = P2(route.getAttribute('d')), linkP = P2($('#kLink').getAttribute('d'));
    /* camera: centre (x, y) in drawing units and zoom; the plate is painted once and the camera crops it */
    const scene = $('.kscene', wrap), sg = scene.getContext('2d'), fx = $('.kfx', wrap), g = fx.getContext('2d');
    const V = { W: 1, H: 1, k: 1, dpr: 1 }, CAM = { x: VB[0] + VB[2] / 2, y: VB[1] + VB[3] / 2, z: 1 };
    let plate = null, PR = null;
    const mks = $$('.kmk', wrap), tip = $('.ktip', wrap);
    const sx = x => (x - CAM.x) * V.k * CAM.z + V.W / 2, sy = y => (y - CAM.y) * V.k * CAM.z + V.H / 2;
    const paint = () => {
      const R = PR; if (!R) return;
      const u = 1 / (V.k * 1.55);
      const st = `*{vector-effect:none!important}.t :is(path,rect,polygon,circle,ellipse){stroke-width:${u}px;stroke-linejoin:round;stroke-linecap:round}.t :is(path,rect,polygon,circle,ellipse):not([fill]){fill:none}.t.outline *{stroke:rgba(241,241,236,.6)}.t.structure *{stroke:rgba(241,241,236,.4)}.t.detail *{stroke:rgba(241,241,236,.22)}.t.axes *{stroke:rgba(241,241,236,.24)}.t [fill^="url"]{stroke:none!important}.t.structure .tube{stroke-width:12px;stroke:rgba(241,241,236,.32)}.t.structure .tin{stroke-width:10px;stroke:#000}.hid{stroke-dasharray:6 5}.ctr{stroke-dasharray:26 6 3 6}pattern path{stroke:rgba(241,241,236,.15);stroke-width:${u * .8}px}.stars circle{fill:#F1F1EC}.earth :is(ellipse,circle){stroke:url(#kEarthS)!important;opacity:.18}.t.nodes circle{stroke:rgba(241,241,236,.5)}`;
      const c = bgSvg.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('viewBox', `${R.x} ${R.y} ${R.w} ${R.h}`); c.setAttribute('width', R.pw); c.setAttribute('height', R.ph); c.removeAttribute('class'); c.setAttribute('preserveAspectRatio', 'none');
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'style'); s.textContent = st; c.insertBefore(s, c.firstChild);
      const img = new Image(), id = (paint.n = (paint.n || 0) + 1);
      img.onload = () => { if (id !== paint.n) return; const off = document.createElement('canvas'); off.width = R.pw; off.height = R.ph; off.getContext('2d').drawImage(img, 0, 0, R.pw, R.ph); off.className = 'kplate'; off.style.width = R.pw / V.pd + 'px'; off.style.height = R.ph / V.pd + 'px'; if (plate) plate.c.remove(); wrap.insertBefore(off, scene); plate = { c: off, R }; wrap.classList.add('cam'); dirty = true; draw(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
    };
    const layout = () => {
      V.W = wrap.clientWidth; V.H = wrap.clientHeight; V.k = Math.min(V.W / VB[2], V.H / VB[3]); V.dpr = Math.min(devicePixelRatio || 1, 1.5); V.pd = Math.min(devicePixelRatio || 1, 2);
      for (const cv of [scene, fx]) { cv.width = Math.round(V.W * V.dpr); cv.height = Math.round(V.H * V.dpr); }
      /* plate region = what the wide shot shows; resolution enough for the closest shot */
      const w = V.W / V.k, h = V.H / V.k, x = VB[0] + VB[2] / 2 - w / 2, y = VB[1] + VB[3] / 2 - h / 2;
      let Z = 2.6; const px = (z) => w * V.k * z * V.pd * h * V.k * z * V.pd; while (Z > 1.2 && px(Z) > 14e6) Z -= .1;
      PR = { x, y, w, h, pw: Math.round(w * V.k * Z * V.pd), ph: Math.round(h * V.k * Z * V.pd) };
      dirty = true; paint(); draw();
    };
    let open = null;
    const place = () => { mks.forEach(m => { m._x = sx(+m.dataset.x); m._y = sy(+m.dataset.y); const off = m._x < 12 || m._x > V.W - 12 || m._y < 12 || m._y > V.H - 12; if (m._off !== off) { m._off = off; m.hidden = off; if (off && open === m) hide(); } m.style.transform = `translate(${m._x.toFixed(1)}px,${m._y.toFixed(1)}px)`; }); if (open) posTip(open); };
    const posTip = m => { const tw = tip.offsetWidth, th = tip.offsetHeight, W = V.W; let x = m._x + 18, y; if (x + tw > W - 8) x = m._x - 18 - tw; x = Math.max(4, Math.min(W - tw - 4, x)); if (x < m._x + 12 && x + tw > m._x - 12) y = m._y + 18; else y = m._y - th / 2; y = Math.max(4, Math.min(V.H - th - 4, y)); tip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; };
    const show = m => { open = m; $('b', tip).textContent = m.dataset.t; $('span', tip).textContent = m.dataset.d; tip.classList.add('on'); posTip(m); };
    const hide = () => { open = null; tip.classList.remove('on'); };
    mks.forEach(m => { m.addEventListener('mouseenter', () => show(m)); m.addEventListener('mouseleave', hide); m.addEventListener('focus', () => { m._f = performance.now(); show(m); }); m.addEventListener('blur', hide); m.addEventListener('click', e => { e.stopPropagation(); if (open === m && performance.now() - (m._f || 0) > 350) hide(); else show(m); }); });
    document.addEventListener('click', e => { if (open && !wrap.contains(e.target)) hide(); });
    /* light sprites (additive) */
    const sprite = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, c0); gr.addColorStop(.25, c1); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c; };
    const SO = sprite('rgba(255,190,140,1)', 'rgba(229,96,42,.45)'), SW = sprite('rgba(255,255,255,1)', 'rgba(255,220,190,.35)'), SM = sprite('rgba(229,96,42,.9)', 'rgba(185,68,110,.25)');
    const blob = (img, x, y, r, a) => { if (a <= .005) return; g.globalAlpha = Math.min(1, a); const R = r * V.k * CAM.z * V.dpr; g.drawImage(img, sx(x) * V.dpr - R, sy(y) * V.dpr - R, R * 2, R * 2); };
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const HEAD = [255, 244, 230], MID = [255, 138, 61], TAIL = [185, 68, 110];
    const trail = (s, len, w, a, hot = 0) => { const M = 30; g.lineCap = 'round'; let prev = pt(s); const zz = V.k * CAM.z * V.dpr;
      for (let k = 1; k <= M; k++) { const ss = s - len * k / M; if (ss < 0) break; const q = pt(ss), t = k / M, c = t < .35 ? mix(HEAD, MID, t / .35) : mix(MID, TAIL, (t - .35) / .65);
        g.globalAlpha = a * Math.pow(1 - t, 1.4); g.strokeStyle = `rgb(${hot ? mix(c, HEAD, hot * .5) : c})`; g.lineWidth = Math.max(.7, w * (1 - t * .6) * Math.sqrt(CAM.z)) * V.dpr;
        g.beginPath(); g.moveTo(sx(prev[0]) * V.dpr, sy(prev[1]) * V.dpr); g.lineTo(sx(q[0]) * V.dpr, sy(q[1]) * V.dpr); g.stroke(); prev = q; } };
    const S = { p: 0, head: 0, thor: null, thorA: 0, comet: 0, heat: 0, live: 0, run: 0, sp: 0 };
    let now = 0;
    let dirty = true;
    const draw = () => {
      const D = V.dpr, zk = V.k * CAM.z;
      if (dirty || S.live) { dirty = false; drawScene(D, zk); } drawLight();
      place();
    };
    const drawScene = (D, zk) => {
      /* plate */
      sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scene.width, scene.height);
      if (plate) { const R = plate.R, Z = R.pw / (R.w * V.k * V.pd); plate.c.style.transform = `translate(${sx(R.x).toFixed(2)}px,${sy(R.y).toFixed(2)}px) scale(${(CAM.z / Z).toFixed(5)})`; }
      /* live vectors, in drawing units */
      sg.setTransform(zk * D, 0, 0, zk * D, (V.W / 2 - CAM.x * zk) * D, (V.H / 2 - CAM.y * zk) * D);
      const hair = 1 / zk;
      sg.lineCap = 'round'; sg.lineJoin = 'round';
      if (S.head > 0) { sg.setLineDash([S.head, LT + 400]); sg.strokeStyle = 'rgba(229,96,42,.5)'; sg.lineWidth = 1.3 * hair; sg.stroke(routeP); sg.setLineDash([]); }
      if (S.live) { sg.setLineDash([3, 7]); sg.lineDashOffset = -now / 40; sg.strokeStyle = `rgba(229,96,42,${.6 * S.live})`; sg.lineWidth = hair; sg.stroke(linkP); sg.setLineDash([]); sg.lineDashOffset = 0;
        for (let i = 0; i < 2; i++) { const k = (S.run * 5 + i * .5) % 1; sg.globalAlpha = (1 - k) * .7 * S.live; sg.strokeStyle = '#E5602A'; sg.beginPath(); sg.arc(600, 86, 26 + 50 * k, 0, 7); sg.stroke(); } sg.globalAlpha = 1; }
      if (S.sp) for (let i = 0; i < 3; i++) { const k = cl(S.sp * 1.4 - i * .2); sg.globalAlpha = (1 - k) * .9; sg.strokeStyle = 'rgba(241,241,236,.55)'; sg.lineWidth = hair; sg.beginPath(); sg.ellipse(970, 418.5, 6 + 56 * k, (6 + 56 * k) * .32, .31, 0, 7); sg.stroke(); }
      sg.globalAlpha = 1;
      if (S.thor && S.thorA > .01) { const [x, y, a] = S.thor; sg.save(); sg.globalAlpha = S.thorA; sg.translate(x, y); sg.rotate(a); sg.scale(.8, .8); const hw = hair / .8;
        thorP.forEach(o => { if (o.c === 'hull') { sg.fillStyle = '#0B0B0B'; sg.fill(o.p); sg.strokeStyle = 'rgba(241,241,236,.92)'; sg.lineWidth = hw * 1.1; sg.stroke(o.p); } else if (o.c === 'sh') { sg.fillStyle = 'rgba(201,162,126,.32)'; sg.fill(o.p); sg.strokeStyle = 'rgba(241,241,236,.6)'; sg.lineWidth = hw; sg.stroke(o.p); } else { sg.strokeStyle = o.c === 'hot' ? '#E5602A' : 'rgba(241,241,236,.38)'; sg.lineWidth = hw; sg.stroke(o.p); } }); sg.restore(); }
    };
    const drawLight = () => {
      /* light */
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fx.width, fx.height); g.globalCompositeOperation = 'lighter';
      const t = now / 1000;
      blob(SM, 600, 86, 120, .14 + .36 * S.live * (.8 + .2 * Math.sin(t * 3)) + .3 * S.dock);
      blob(SO, 600, 86, 22, .22 + .58 * S.live + .4 * S.dock);
      const pk = [];
      if (!RM) for (let i = 0; i < 3; i++) { const s = (t * 85 + i * LT / 3) % LT, fade = Math.min(1, s / 60, (LT - s) / 60); pk.push(s); trail(s, 70, 1.6, .7 * fade); const q = pt(s); blob(SW, q[0], q[1], 6, .65 * fade); }
      J.forEach(d => { let a = 0; pk.forEach(s => { const dd = s - d; if (dd > -4 && dd < 40) a = Math.max(a, 1 - Math.max(0, dd) / 40); }); if (S.comet) { const dd = S.head - d; if (dd > -4 && dd < 90) a = Math.max(a, 1.3 * (1 - Math.max(0, dd) / 90)); } if (a > 0) { const q = pt(d); blob(SO, q[0], q[1], 9, a * .9); } });
      if (S.comet) { trail(S.head, 230, 2.6, S.comet, S.heat); const q = pt(S.head); blob(SO, q[0], q[1], 20 + 30 * S.heat, (.38 + .5 * S.heat) * S.comet); blob(SW, q[0], q[1], 4, .5 * S.comet); }
      if (S.ign) { blob(SO, 212, 360, 40, S.ign); blob(SW, 212, 360, 10, S.ign * .8); }
      if (S.live) for (let i = 0; i < 4; i++) { const u = (t * .55 + i / 4) % 1, x = 600 + (GS[0] - 600) * u, y = 112 + (GS[1] - 112) * u; blob(SO, x, y, 6, S.live * Math.sin(u * Math.PI)); blob(SW, x, y, 2.6, S.live * Math.sin(u * Math.PI)); }
      if (S.live) blob(SO, GS[0], GS[1], 16, .5 * S.live * (.7 + .3 * Math.sin(t * 6)));
      if (S.sp) blob(SO, 970, 418, 40, .5 * Math.sin(S.sp * Math.PI) + .12);
      g.globalAlpha = 1;
    };
    /* camera script along the mission: [p, x, y, zoom] */
    const KEYS = [[0, 214, 352, 2.5], [.06, 222, 340, 2.25], [.4, 548, 104, 2.2], [.47, 598, 104, 2.75], [.52, 600, 112, 2.6], [.62, 668, 210, 1.3], [.66, 640, 200, 1.2], [.94, 960, 395, 2.2], [.975, 972, 398, 2.35], [1, 600, 229, 1]];
    const keyCam = p => { let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], t = sm(cl((p - a[0]) / (b[0] - a[0]))); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), t))]; };
    const camFor = (p, th) => {
      let [x, y, z] = keyCam(p);
      /* ride along with Thor on the way up and on the way down */
      const fu = Math.sin(cl((p - .06) / .34) * Math.PI), fd = Math.sin(cl((p - .66) / .28) * Math.PI);
      const f = Math.max(fu, fd) * .85; if (th && f > 0) { x = lerp(x, th[0], f); y = lerp(y, th[1], f); z = lerp(z, 1.55, f); }
      if (RM) return [VB[0] + VB[2] / 2, VB[1] + VB[3] / 2, 1];
      return [x, y, z];
    };
    const clampCam = () => { const vw = V.W / (V.k * CAM.z), vh = V.H / (V.k * CAM.z), R = PR || { x: VB[0], y: VB[1], w: VB[2], h: VB[3] }; CAM.x = Math.max(R.x + vw / 2, Math.min(R.x + R.w - vw / 2, CAM.x)); CAM.y = Math.max(R.y + vh / 2, Math.min(R.y + R.h - vh / 2, CAM.y)); };
    let lastP = -1;
    const M = id => $('#' + id);
    const set = p => {
      p = Math.round(p * 4000) / 4000; if (p === lastP) return; lastP = p;
      /* phases: 0–.06 pad · .06–.40 ascent · .40–.48 dock · .48–.66 run · .66–.94 return · .94–1 splashdown */
      const up = sm(cl((p - .06) / .34)), dk = cl((p - .40) / .08), run = cl((p - .48) / .18), back = cl((p - .66) / .28), sp = cl((p - .94) / .06);
      let head, alt, vel, h, ph, thorS, thorA = 1;
      if (p < .40) { head = (LA - 46) * up; thorS = Math.max(18, head); thorA = p < .06 ? 0 : cl((p - .06) / .02); alt = 400 * Math.pow(up, .85); vel = 7.66 * up; h = .15 * up; ph = up > 0 ? 'Ascent' : 'Standby'; }
      else if (p < .66) { head = LA - 46 + 24 * sm(dk); thorS = head; alt = 400; vel = 7.66; h = .15 + 6 * dk + 24 * 21 * run; ph = run > 0 ? 'On station' : dk < 1 ? 'Docking' : 'Docked'; thorA = 1 - cl((p - .64) / .02); }
      else { const bb = sm(back); head = LB + 18 + (LT - LB - 18) * bb; thorS = Math.min(head, LT - 30); thorA = cl((p - .66) / .02); alt = 400 * Math.pow(1 - bb, 1.25); vel = Math.max(.01, 7.66 * (1 - Math.pow(bb, 3))); h = 6.15 + 24 * 21 + 1.5 * back; ph = sp > 0 ? 'Recovered' : back > .55 ? 'Re-entry' : 'Return'; }
      if (sp > 0) vel = 0;
      const heat = back > .45 && back < .97 ? Math.sin(cl((back - .45) / .52) * Math.PI) : 0;
      const moving = (p > .06 && p < .40) || (p >= .40 && dk < 1) || (p >= .66 && back < 1);
      const th = pt(thorS);
      Object.assign(S, { p, head: p < .06 ? 0 : head, thor: th, thorA, comet: moving ? 1 : sp > 0 ? 1 - sp : 0, heat, run, live: run > 0 && run < 1 ? Math.min(1, Math.sin(run * Math.PI) * 3) : 0, sp, dock: Math.sin(dk * Math.PI) * (p < .5 ? 1 : 0), ign: p > .04 && p < .12 ? Math.sin(cl((p - .04) / .08) * Math.PI) : 0 });
      const [cx, cy, cz] = camFor(p, th); CAM.x = cx; CAM.y = cy; CAM.z = cz; clampCam(); dirty = true;
      txt(H.ph, ph); txt(H.t, met(h)); txt(H.a, `${Math.round(alt)} km`); txt(H.v, `${vel.toFixed(2)} km/s`);
      txt(H.d, run > 0 && run < 1 ? 'Live' : sp > 0 ? 'Results home' : 'Standby');
      tog(H.d, 'hot', run > 0 && run < 1); tog(H.ph, 'hot', heat > .2);
      const k = p < .06 ? -1 : p < .40 ? 0 : p < .48 ? 1 : p < .66 ? 2 : 3;
      steps.forEach((li, i) => tog(li, 'on', i <= k));
      tog(M('kM1'), 'on', k <= 0); tog(M('kM2'), 'on', k === 1 || k === 2); tog(M('kM3'), 'on', run > 0 && run < 1); tog(M('kM4'), 'on', k === 3 && back > .9);
      if (RM || !raf) draw();
    };
    let raf = 0;
    layout(); new ResizeObserver(() => { layout(); lastP = -1; set(S.p); }).observe(wrap);
    const tick = ts => { now = ts; draw(); raf = requestAnimationFrame(tick); };
    if (!RM) new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(tick); } else { cancelAnimationFrame(raf); raf = 0; } }).observe(card);
    set(0);
    if (RM) set(1);
    else {
      const D = 120;
      gsap.matchMedia().add({ big: '(min-width:1101px) and (min-height:700px)', small: '(max-width:1100px), (max-height:699px)' }, ctx => {
        if (ctx.conditions.small) { const st = ScrollTrigger.create({ trigger: card, start: 'top 75%', end: 'bottom 45%', scrub: .8, onUpdate: s => set(s.progress) }); return () => st.kill(); }
        const top = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
        const HOLD = () => Math.round(innerHeight * 2.4);
        const tl = gsap.timeline({ defaults: { ease: 'none' } }).fromTo(card, { y: D }, { y: 0, ease: 'power1.out', duration: 2 * D }).to({}, { duration: HOLD() }).to(card, { y: -D, ease: 'power1.in', duration: 2 * D });
        let hold = [0, 1];
        const st = ScrollTrigger.create({
          trigger: '#loop', animation: tl, scrub: true, pin: '#loop', pinSpacing: true, refreshPriority: -2, invalidateOnRefresh: true,
          start: () => 'top+=' + Math.round(parseFloat(getComputedStyle($('#loop')).paddingTop)) + ' ' + top() + 'px',
          end: () => '+=' + (HOLD() + 4 * D),
          onRefresh: () => { const L = HOLD() + 4 * D; hold = [2 * D / L, (2 * D + HOLD()) / L]; },
          onUpdate: s => set(cl((s.progress - hold[0]) / (hold[1] - hold[0])))
        });
        return () => { st.kill(); tl.kill(); gsap.set(card, { y: 0 }); };
      });
    }
  }
}
