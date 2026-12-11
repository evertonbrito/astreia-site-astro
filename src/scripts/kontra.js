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
    const t1 = $('#kT1'), t2 = $('#kT2'), thor = $('#kThor'), halo = $('.halo', thor), link = $('#kLink'), mk = $('#kMk');
    const pulses = $$('.pulse', svg), rips = ['#kR1', '#kR2', '#kR3'].map(x => $(x)), steps = $$('.kl4 li');
    const H = { ph: $('#hPh'), t: $('#hT'), a: $('#hA'), v: $('#hV'), d: $('#hD') };
    const L1 = t1.getTotalLength(), L2 = t2.getTotalLength();
    [t1, t2].forEach((t, i) => { const L = i ? L2 : L1; t.style.strokeDasharray = L; t.style.strokeDashoffset = L; });
    const cl = v => Math.max(0, Math.min(1, v)), sm = t => t * t * (3 - 2 * t);
    const yAlt = km => 1560 - (1200 + 274 * km / 400);
    const pad = n => String(Math.floor(n)).padStart(2, '0');
    const met = h => h < 24 ? `T+ ${pad(h)}:${pad(h * 60 % 60)}:${pad(h * 3600 % 60)}` : `T+ ${pad(h / 24)}d ${pad(h % 24)}h`;
    /* path sampled once: no SVG geometry queries while scrolling */
    const lut = (path, len, n = 240) => Array.from({ length: n + 1 }, (_, i) => { const q = path.getPointAtLength(len * i / n); return [q.x, q.y]; });
    const P1 = lut(t1, L1), P2 = lut(t2, L2);
    const attr = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; el.setAttribute(k, v); } };
    const css = (el, k, v) => { if (el['_s' + k] !== v) { el['_s' + k] = v; el.style[k] = v; } };
    const txt = (el, v) => { if (el._t !== v) { el._t = v; el.textContent = v; } };
    const tog = (el, c, on) => { if (el['_c' + c] !== on) { el['_c' + c] = on; el.classList.toggle(c, on); } };
    const place = (P, len, at) => { const n = P.length - 1, f = Math.max(0, Math.min(1, at / len)) * n, i = Math.min(n - 1, Math.floor(f)), r = f - i, a = P[i], b = P[i + 1]; const x = a[0] + (b[0] - a[0]) * r, y = a[1] + (b[1] - a[1]) * r, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; attr(thor, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(1.5)`); };
    let lastP = -1;
    const set = p => {
      p = Math.round(p * 2000) / 2000; if (p === lastP) return; lastP = p;
      /* phases: 0–.06 pad · .06–.40 ascent · .40–.48 dock · .48–.66 run · .66–.94 return · .94–1 splashdown */
      const up = sm(cl((p - .06) / .34)), dk = cl((p - .40) / .08), run = cl((p - .48) / .18), back = cl((p - .66) / .28), sp = cl((p - .94) / .06);
      css(t1, 'strokeDashoffset', (L1 * (1 - up)).toFixed(1)); css(t2, 'strokeDashoffset', (L2 * (1 - sm(back))).toFixed(1));
      let alt, vel, h, ph;
      if (p < .40) { place(P1, L1, L1 * up); alt = 400 * Math.pow(up, .85); vel = 7.66 * up; h = .15 * up; ph = up > 0 ? 'Ascent' : 'Standby'; }
      else if (p < .66) { const x = 570 + 60 * dk; attr(thor, 'transform', `translate(${x.toFixed(1)} 88) scale(1.5)`); alt = 400; vel = 7.66; h = .15 + 6 * dk + 24 * 21 * run; ph = run > 0 ? 'On station' : 'Docking'; }
      else { place(P2, L2, L2 * sm(back)); alt = 400 * Math.pow(1 - sm(back), 1.25); vel = Math.max(.01, 7.66 * (1 - Math.pow(sm(back), 3))); h = 6.15 + 24 * 21 + 1.5 * back; ph = sp > 0 ? 'Recovered' : back > .55 ? 'Re-entry' : 'Return'; }
      if (sp > 0) vel = 0;
      const heat = back > .45 && back < .97 ? Math.sin(cl((back - .45) / .52) * Math.PI) : 0;
      css(halo, 'opacity', (heat * .55).toFixed(2));
      css(thor, 'opacity', p >= .40 && p < .66 && dk >= 1 ? '0' : '1');
      pulses.forEach((c, i) => { const k = run > 0 && run < 1 ? ((run * 5 + i * .5) % 1) : 0; attr(c, 'r', (22 + 38 * k).toFixed(1)); css(c, 'opacity', run > 0 && run < 1 ? ((1 - k) * .8).toFixed(2) : '0'); });
      css(link, 'opacity', run > 0 && run < 1 ? '1' : '0'); css(link, 'strokeDashoffset', (-run * 400).toFixed(0));
      rips.forEach((c, i) => { const k = cl(sp * 1.4 - i * .2); attr(c, 'r', (6 + 46 * k).toFixed(1)); css(c, 'opacity', sp > 0 ? ((1 - k) * .9).toFixed(2) : '0'); });
      attr(mk, 'transform', `translate(0 ${yAlt(alt).toFixed(1)})`);
      txt(H.ph, ph); txt(H.t, met(h)); txt(H.a, `${Math.round(alt)} km`); txt(H.v, `${vel.toFixed(2)} km/s`);
      txt(H.d, run > 0 && run < 1 ? 'Live' : sp > 0 ? 'Results home' : 'Standby');
      tog(H.d, 'hot', run > 0 && run < 1); tog(H.ph, 'hot', heat > .2);
      const k = p < .06 ? -1 : p < .40 ? 0 : p < .48 ? 1 : p < .66 ? 2 : 3;
      steps.forEach((li, i) => tog(li, 'on', i <= k));
    };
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
