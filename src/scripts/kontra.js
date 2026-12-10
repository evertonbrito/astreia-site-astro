import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

/* smooth scroll + anchors */
let lenis = null;
if (!RM) { lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'), el = id === '#top' ? document.body : $(id); if (!el) return;
  e.preventDefault(); lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -80 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* UTC */
{ const c = $('#kutc'); const t = () => c && (c.textContent = 'UTC ' + new Date().toISOString().slice(11, 19)); t(); setInterval(t, 1000); }

/* hero: title rises in, the image settles and drifts with the scroll (both ways) */
if (!RM) {
  gsap.from('.khtitle .ln>span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .1 });
  gsap.from('.khin>.brk, .khside, .khbar, .khmark', { opacity: 0, y: 18, duration: 1.1, ease: 'expo.out', stagger: .08, delay: .5 });
  gsap.fromTo('.khbg', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
  gsap.to('.khbg', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.khero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.khmark', { rotate: 180, ease: 'none', scrollTrigger: { trigger: '.khero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* platform tabs */
{
  const b = $$('.kplist button'), im = $$('.kpimg img'), tx = $$('.kpi');
  const show = i => { b.forEach((x, j) => x.classList.toggle('on', i === j)); im.forEach((x, j) => x.classList.toggle('on', i === j)); tx.forEach((x, j) => x.classList.toggle('on', i === j)); };
  b.forEach((x, i) => { x.addEventListener('click', () => show(i)); x.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && show(i)); });
}

/* method rail: moves with the scroll, and can be dragged */
{
  const track = $('#ktrack'), rail = $('.krail');
  if (track && rail) {
    let x = 0, base = 0, drag = false, sx = 0, dx = 0;
    const max = () => Math.max(0, rail.scrollWidth - track.clientWidth);
    const apply = () => { const v = Math.max(-max(), Math.min(0, base + dx)); rail.style.transform = `translate3d(${v}px,0,0)`; x = v; };
    if (!RM) ScrollTrigger.create({ trigger: track, start: 'top 85%', end: 'bottom 15%', scrub: .6, onUpdate: s => { if (!drag) { base = -max() * s.progress; dx = 0; apply(); } } });
    track.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; base = x; dx = 0; track.classList.add('drag'); track.setPointerCapture(e.pointerId); });
    track.addEventListener('pointermove', e => { if (drag) { dx = e.clientX - sx; apply(); } });
    const up = () => { drag = false; track.classList.remove('drag'); base = x; dx = 0; };
    track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up);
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

/* active link */
{
  const links = $$('.klinks a');
  ['#premise', '#evidence', '#work', '#access', '#method', '#platform', '#team'].forEach(h => { const el = $(h); if (!el) return;
    ScrollTrigger.create({ trigger: el, start: 'top 45%', end: 'bottom 45%', onToggle: s => { if (!s.isActive) return; const m = { '#evidence': '#premise', '#access': '#work' }[h] || h; links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === m)); } }); });
}
addEventListener('load', () => ScrollTrigger.refresh());
