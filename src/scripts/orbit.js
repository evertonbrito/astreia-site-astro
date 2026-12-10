import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

/* smooth scroll */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ duration: 1.1, smoothWheel: true });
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
const setOn = h => links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === h));
['#premise', '#platform', '#applications', '#company', '#loop'].forEach(h => {
  const el = $(h); if (!el) return;
  ScrollTrigger.create({ trigger: el, start: 'top 45%', end: 'bottom 45%', onToggle: s => s.isActive && setOn(h) });
});
ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 45%', onToggle: s => s.isActive && setOn('#top') });
function closeMenu() { burger?.setAttribute('aria-expanded', 'false'); mnav?.classList.remove('on'); }
burger?.addEventListener('click', () => { const o = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', String(o)); mnav.classList.toggle('on', o); });

/* UTC clocks */
const clocks = [$('#utc'), $('#futc')].filter(Boolean);
const tick = () => { const s = new Date().toISOString().slice(11, 19); clocks.forEach(c => (c.textContent = s)); };
tick(); setInterval(tick, 1000);

/* hero intro + parallax */
if (!RM) {
  gsap.from('.htitle .ln>span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .15 });
  gsap.from('.hrow, .hfoot', { opacity: 0, y: 16, duration: 1.1, ease: 'expo.out', stagger: .1, delay: .6 });
  gsap.fromTo('.hbg img', { scale: 1.08 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
  gsap.to('.hbg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* reveals */
$$('[data-r]').forEach(el => {
  if (RM) return;
  gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
});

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

/* loop: earlier cards recede as the next one stacks over them */
if (!RM) {
  const steps = $$('.step');
  steps.forEach((s, i) => {
    if (i === steps.length - 1) return;
    gsap.to(s, { scale: .96, filter: 'brightness(.72)', ease: 'none', scrollTrigger: { trigger: steps[i + 1], start: 'top bottom', end: 'top 30%', scrub: true } });
  });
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

addEventListener('load', () => ScrollTrigger.refresh());
