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
/* menu: solid black at the top, glass once the page scrolls under it */
{
  const nav = $('.knav');
  if (nav) { let on = null; const f = () => { const v = scrollY > 24; if (v !== on) { on = v; nav.classList.toggle('scr', v); } }; addEventListener('scroll', f, { passive: true }); f(); }
}

if (/[?&]slots\b/.test(location.search)) document.documentElement.classList.add('slots');

/* the loop in line: the section holds while the whole mission plays on the scroll (glides in and out, no hard stop) */
{
  const svg = $('.kls.kfg'), card = $('#loop .kline');
  if (svg && card) {
    const route = $('#kRoute'), prog = $('#kProg'), thor = $('#kThor'), link = $('#kLink');
    const pulses = $$('.pulse', svg), rips = ['#kR1', '#kR2', '#kR3'].map(x => $(x)), steps = $$('.kl4 li');
    const H = { ph: $('#hPh'), t: $('#hT'), a: $('#hA'), v: $('#hV'), d: $('#hD') };
    const wrap = $('.klsw'), VB = wrap.dataset.vb.split(' ').map(Number), GS = wrap.dataset.gs.split(' ').map(Number);
    const LT = route.getTotalLength(), LA = (() => { let lo = 0, hi = LT; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; route.getPointAtLength(m).x < 570 ? lo = m : hi = m; } return lo; })(), LB = LA + 60;
    const cl = v => Math.max(0, Math.min(1, v)), sm = t => t * t * (3 - 2 * t);
    const pad = n => String(Math.floor(n)).padStart(2, '0');
    const met = h => h < 24 ? `T+ ${pad(h)}:${pad(h * 60 % 60)}:${pad(h * 3600 % 60)}` : `T+ ${pad(h / 24)}d ${pad(h % 24)}h`;
    /* route sampled once: no SVG geometry queries while scrolling */
    const N = 900, P = Array.from({ length: N + 1 }, (_, i) => { const q = route.getPointAtLength(LT * i / N); return [q.x, q.y]; });
    const pt = s => { const f = cl(s / LT) * N, i = Math.min(N - 1, Math.floor(f)), r = f - i, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    /* joints along the tube (same rule as the drawing): light up as light passes */
    const J = []; for (let d = 40; d < LA - 40; d += 96) J.push(d); { const L2 = LT - LB; for (let d = 40; d < L2 - 40; d += 96) J.push(LB + d); }
    const lkEl = $('#kLink'), LKL = lkEl.getTotalLength(), LK = Array.from({ length: 201 }, (_, i) => { const q = lkEl.getPointAtLength(LKL * i / 200); return [q.x, q.y]; }), lkpt = u => { const f = cl(u) * 200, i = Math.min(199, Math.floor(f)), r = f - i; return [LK[i][0] + (LK[i + 1][0] - LK[i][0]) * r, LK[i][1] + (LK[i + 1][1] - LK[i][1]) * r]; };
    const attr = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; el.setAttribute(k, v); } };
    const css = (el, k, v) => { if (el['_s' + k] !== v) { el['_s' + k] = v; el.style[k] = v; } };
    const txt = (el, v) => { if (el._t !== v) { el._t = v; el.textContent = v; } };
    const tog = (el, c, on) => { if (el['_c' + c] !== on) { el['_c' + c] = on; el.classList.toggle(c, on); } };
    prog.style.strokeDasharray = `0 ${LT + 400}`;
    /* viewBox → pixels in the wrapper */
    const T = { k: 1, ox: 0, oy: 0 };
    const mks = $$('.kmk', wrap), tip = $('.ktip', wrap);
    const fx = $('.kfx', wrap), g = fx.getContext('2d'); let dpr = 1;
    const layout = () => { const w = svg.clientWidth, h = svg.clientHeight; T.k = Math.min(w / VB[2], h / VB[3]); T.ox = (wrap.clientWidth - w) / 2 + (w - VB[2] * T.k) / 2 - VB[0] * T.k; T.oy = (h - VB[3] * T.k) / 2 - VB[1] * T.k;
      mks.forEach(m => { m._x = T.ox + m.dataset.x * T.k; m._y = T.oy + m.dataset.y * T.k; m.style.transform = `translate(${m._x.toFixed(1)}px,${m._y.toFixed(1)}px)`; m.hidden = m._x < 12 || m._x > wrap.clientWidth - 12; });
      dpr = Math.min(devicePixelRatio || 1, 1.75); fx.width = Math.round(wrap.clientWidth * dpr); fx.height = Math.round(wrap.clientHeight * dpr); draw(); };
    let open = null;
    const show = m => { open = m; $('b', tip).textContent = m.dataset.t; $('span', tip).textContent = m.dataset.d; tip.classList.add('on'); const tw = tip.offsetWidth, th = tip.offsetHeight, W = wrap.clientWidth; let x = m._x + 18, y = m._y - th / 2; if (x + tw > W - 8) x = m._x - 18 - tw; x = Math.max(4, Math.min(W - tw - 4, x)); if (x < m._x + 12 && x + tw > m._x - 12) y = m._y + 18; else y = Math.max(4, Math.min(wrap.clientHeight - th - 4, y)); tip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; };
    const hide = () => { open = null; tip.classList.remove('on'); };
    mks.forEach(m => { m.addEventListener('mouseenter', () => show(m)); m.addEventListener('mouseleave', hide); m.addEventListener('focus', () => { m._f = performance.now(); show(m); }); m.addEventListener('blur', hide); m.addEventListener('click', e => { e.stopPropagation(); if (open === m && performance.now() - (m._f || 0) > 350) hide(); else show(m); }); });
    document.addEventListener('click', e => { if (open && !wrap.contains(e.target)) hide(); });
    /* light: drawn on a canvas with additive blending (bloom on the dark plate) */
    const sprite = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, c0); gr.addColorStop(.25, c1); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c; };
    const SO = sprite('rgba(255,190,140,1)', 'rgba(229,96,42,.45)'), SW = sprite('rgba(255,255,255,1)', 'rgba(255,220,190,.35)'), SM = sprite('rgba(229,96,42,.9)', 'rgba(185,68,110,.25)');
    const X = x => (T.ox + x * T.k) * dpr, Y = y => (T.oy + y * T.k) * dpr;
    const blob = (img, x, y, r, a) => { if (a <= .005) return; g.globalAlpha = Math.min(1, a); const R = r * T.k * dpr; g.drawImage(img, X(x) - R, Y(y) - R, R * 2, R * 2); };
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const HEAD = [255, 244, 230], MID = [255, 138, 61], TAIL = [185, 68, 110];
    const trail = (s, len, w, a, hot = 0) => { const M = 28; g.lineCap = 'round'; let prev = pt(s);
      for (let k = 1; k <= M; k++) { const ss = s - len * k / M; if (ss < 0) break; const q = pt(ss), t = k / M, c = t < .35 ? mix(HEAD, MID, t / .35) : mix(MID, TAIL, (t - .35) / .65);
        const al = a * Math.pow(1 - t, 1.4); g.globalAlpha = al; g.strokeStyle = `rgb(${hot ? mix(c, HEAD, hot * .5) : c})`; g.lineWidth = Math.max(.6, w * (1 - t * .6)) * T.k * dpr;
        g.beginPath(); g.moveTo(X(prev[0]), Y(prev[1])); g.lineTo(X(q[0]), Y(q[1])); g.stroke(); prev = q; } };
    const S = { head: 0, comet: 0, heat: 0, live: 0, run: 0, sp: 0 };
    let now = 0;
    const draw = () => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fx.width, fx.height); g.globalCompositeOperation = 'lighter';
      const t = now / 1000;
      /* Tessera core */
      blob(SM, 600, 56, 120, .16 + .34 * S.live * (.8 + .2 * Math.sin(t * 3)));
      blob(SO, 600, 56, 22, .25 + .55 * S.live);
      /* ambient packets round the loop */
      const pk = [];
      if (!RM) for (let i = 0; i < 3; i++) { const s = (t * 85 + i * LT / 3) % LT, fade = Math.min(1, s / 60, (LT - s) / 60); pk.push(s); trail(s, 70, 1.7, .75 * fade); blob(SW, ...pt(s).slice(0, 2), 7, .7 * fade); }
      /* joints flash when light passes */
      J.forEach(d => { let a = 0; pk.forEach(s => { const dd = s - d; if (dd > -4 && dd < 40) a = Math.max(a, 1 - Math.max(0, dd) / 40); }); if (S.comet) { const dd = S.head - d; if (dd > -4 && dd < 90) a = Math.max(a, 1.3 * (1 - Math.max(0, dd) / 90)); } if (a > 0) { const q = pt(d); blob(SO, q[0], q[1], 9, a * .9); } });
      /* the mission comet (scroll) */
      if (S.comet) { trail(S.head, 230, 2.6, S.comet, S.heat); const q = pt(S.head); blob(SO, q[0], q[1], 22 + 30 * S.heat, (.4 + .5 * S.heat) * S.comet); blob(SW, q[0], q[1], 4.5, .55 * S.comet); }
      /* data link: packets falling to the ground station */
      if (S.live) for (let i = 0; i < 4; i++) { const u = (t * .45 + i / 4) % 1, [x, y] = lkpt(u); blob(SO, x, y, 6, S.live * Math.sin(u * Math.PI)); blob(SW, x, y, 2.6, S.live * Math.sin(u * Math.PI)); }
      if (S.live) blob(SO, GS[0], GS[1], 16, .5 * S.live * (.7 + .3 * Math.sin(t * 6)));
      /* splashdown */
      if (S.sp) blob(SO, 970, 418, 40, .5 * Math.sin(S.sp * Math.PI) + .15);
      g.globalAlpha = 1;
    };
    layout(); new ResizeObserver(layout).observe(wrap);
    let lastP = -1;
    const M = id => $('#' + id);
    const set = p => {
      p = Math.round(p * 2000) / 2000; if (p === lastP) return; lastP = p;
      /* phases: 0–.06 pad · .06–.40 ascent · .40–.48 dock · .48–.66 run · .66–.94 return · .94–1 splashdown */
      const up = sm(cl((p - .06) / .34)), dk = cl((p - .40) / .08), run = cl((p - .48) / .18), back = cl((p - .66) / .28), sp = cl((p - .94) / .06);
      let head, alt, vel, h, ph;
      if (p < .40) { head = LA * up; alt = 400 * Math.pow(up, .85); vel = 7.66 * up; h = .15 * up; ph = up > 0 ? 'Ascent' : 'Standby'; }
      else if (p < .66) { head = LA + 60 * dk; alt = 400; vel = 7.66; h = .15 + 6 * dk + 24 * 21 * run; ph = run > 0 ? 'On station' : 'Docking'; }
      else { head = LB + (LT - LB) * sm(back); alt = 400 * Math.pow(1 - sm(back), 1.25); vel = Math.max(.01, 7.66 * (1 - Math.pow(sm(back), 3))); h = 6.15 + 24 * 21 + 1.5 * back; ph = sp > 0 ? 'Recovered' : back > .55 ? 'Re-entry' : 'Return'; }
      if (sp > 0) vel = 0;
      const heat = back > .45 && back < .97 ? Math.sin(cl((back - .45) / .52) * Math.PI) : 0;
      const moving = (p > .06 && p < .40) || (p >= .40 && dk < 1) || (p >= .66 && back < 1);
      const q = pt(Math.max(16, Math.min(head, LT - 30))); attr(thor, 'transform', `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) rotate(${(q[2] * 180 / Math.PI).toFixed(1)})`);
      css(thor, 'opacity', (p >= .40 && p < .66 && dk >= 1) || p < .06 ? '0' : '1');
      css(prog, 'strokeDasharray', `${head.toFixed(1)} ${LT + 400}`);
      Object.assign(S, { head, comet: moving ? 1 : sp > 0 ? 1 - sp : 0, heat, live: run > 0 && run < 1 ? Math.min(1, Math.sin(run * Math.PI) * 3) : 0, sp });
      pulses.forEach((c, i) => { const k = run > 0 && run < 1 ? ((run * 5 + i * .5) % 1) : 0; attr(c, 'r', (26 + 50 * k).toFixed(1)); css(c, 'opacity', run > 0 && run < 1 ? ((1 - k) * .7).toFixed(2) : '0'); });
      css(link, 'opacity', run > 0 && run < 1 ? '1' : '0');
      rips.forEach((c, i) => { const k = cl(sp * 1.4 - i * .2); attr(c, 'r', (6 + 56 * k).toFixed(1)); css(c, 'opacity', sp > 0 ? ((1 - k) * .9).toFixed(2) : '0'); });
      txt(H.ph, ph); txt(H.t, met(h)); txt(H.a, `${Math.round(alt)} km`); txt(H.v, `${vel.toFixed(2)} km/s`);
      txt(H.d, run > 0 && run < 1 ? 'Live' : sp > 0 ? 'Results home' : 'Standby');
      tog(H.d, 'hot', run > 0 && run < 1); tog(H.ph, 'hot', heat > .2);
      const k = p < .06 ? -1 : p < .40 ? 0 : p < .48 ? 1 : p < .66 ? 2 : 3;
      steps.forEach((li, i) => tog(li, 'on', i <= k));
      tog(M('kM1'), 'on', k === 0); tog(M('kM2'), 'on', k === 1 || k === 2); tog(M('kM3'), 'on', run > 0 && run < 1); tog(M('kM4'), 'on', k === 3 && back > .9);
      if (RM || !raf) draw();
    };
    /* the light keeps moving while the section is on screen */
    let raf = 0;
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
