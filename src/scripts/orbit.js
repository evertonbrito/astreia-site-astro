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
  gsap.from('.hrow, .hfoot', { opacity: 0, y: 16, duration: 1.1, ease: 'expo.out', stagger: .1, delay: .6 });
  gsap.from('#hvis', { x: 80, opacity: 0, duration: 2.2, ease: 'expo.out', delay: .3 });
  gsap.from('.hbg .earth', { yPercent: 18, opacity: 0, duration: 2.4, ease: 'expo.out' });
  gsap.to('.hbg .earth', { yPercent: 14, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('#hvis', { yPercent: -22, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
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
  const pinEnd = h === '#loop' ? { end: () => '+=' + (innerHeight * 6 + el.offsetHeight * .55) } : { end: 'bottom 45%' };
  ScrollTrigger.create({ trigger: el, start: 'top 45%', ...pinEnd, onToggle: s => s.isActive && setOn(h) });
});
ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 45%', onToggle: s => s.isActive && setOn('#top') });
addEventListener('load', () => ScrollTrigger.refresh());
