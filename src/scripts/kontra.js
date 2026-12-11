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
if (!RM) { lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); if (!window.__astreiaReady) { lenis.stop(); whenReady(() => lenis.start()); } }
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
  gsap.to('.khbg', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.khero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.khmark', { rotate: 180, ease: 'none', scrollTrigger: { trigger: '.khero', start: 'top top', end: 'bottom top', scrub: true } });
}
});

/* platform tabs */
{
  const b = $$('.kplist button'), im = $$('.kpimg img'), tx = $$('.kpi');
  const big = $$('.kpbig span'), cnt = $('.kpcount b');
  const show = i => { if (!st) $('.kplist')?.style.setProperty('--p', b.length > 1 ? i / (b.length - 1) : 0); big.forEach((x, j) => x.classList.toggle('on', i === j)); if (cnt) cnt.textContent = String(i + 1).padStart(2, '0'); b.forEach((x, j) => x.classList.toggle('on', i === j)); im.forEach((x, j) => x.classList.toggle('on', i === j)); tx.forEach((x, j) => x.classList.toggle('on', i === j)); };
  const byId = id => { const i = b.findIndex(x => x.parentElement.id === id); if (i > -1) show(i); };
  $$('a[href="#thor"], a[href="#tessera"]').forEach(a => a.addEventListener('click', () => byId(a.getAttribute('href').slice(1))));
  /* the card holds still while the page scrolls: Tessera first, then Thor, both ways */
  let st = null;
  const card = $('#platform .kpin');
  /* the vehicles travel with the scroll: Tessera leaves up and left, Thor arrives from the right */
  const cl = v => Math.max(0, Math.min(1, v)), ease = t => t * t * (3 - 2 * t);
  const fly = p => {
    if (im.length < 2) return;
    const a = ease(cl(p * 1.8)), c = ease(cl((p - .35) * 1.6));
    gsap.set(im[0], { xPercent: -38 * a, yPercent: -14 * a, rotation: -9 * a, scale: 1 - .12 * a, opacity: 1 - a });
    gsap.set(im[1], { xPercent: 34 * (1 - c), yPercent: 16 * (1 - c), rotation: 11 * (1 - c), scale: .9 + .1 * c, opacity: c });
  };
  if (card && !RM) gsap.matchMedia().add('(min-width:901px) and (min-height:700px)', () => {
    const top = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
    st = ScrollTrigger.create({
      trigger: '#platform', start: () => 'top+=' + Math.round(parseFloat(getComputedStyle($('#platform')).paddingTop)) + ' ' + top() + 'px', /* section padding, not the card box: the card is still scaling in when this is measured */ end: () => '+=' + Math.round(innerHeight * .9 * (b.length - 1)), pin: '#platform', pinSpacing: true, anticipatePin: 1, refreshPriority: -1,
      onUpdate: s => { show(Math.min(b.length - 1, Math.round(s.progress * (b.length - 1)))); $('.kplist').style.setProperty('--p', s.progress.toFixed(3)); fly(s.progress); }
    });
    card.classList.add('scrub'); fly(st.progress);
    return () => { st && st.kill(); st = null; card.classList.remove('scrub'); gsap.set(im, { clearProps: 'all' }); };
  });
  const go = i => { if (st && st.end > st.start) { const y = st.start + (st.end - st.start) * (i / Math.max(1, b.length - 1)); lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); } show(i); };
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
if (!RM) $$('.kpin, .kdark, .kfoot').forEach(el => gsap.fromTo(el, { scale: .95 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 60%', scrub: true } }));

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
