/* Shared motion for every V3 page: smooth scroll, menu glass, hero entrance and drift,
   section reveals and card growth tied to the scroll (both ways), headline word rise.
   kontra.js (home) and inner.js (inner pages, checkout) both import this, so every page moves the same way. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
export { gsap, ScrollTrigger };
import Lenis from 'lenis';
import './warm.js';
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); /* phones: the address bar showing or hiding does not re-measure the page mid-scroll */
Object.assign(window, { gsap, ScrollTrigger }); /* loop3d.js uses the global gsap ticker */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
/* pages with the preloader wait for it; pages without one start at once */
const hasLoader = () => !!document.getElementById('apre');
export const whenReady = fn => (window.__astreiaReady || !hasLoader()) ? fn() : addEventListener('astreia:ready', fn, { once: true });

/* smooth scroll + anchors */
export let lenis = null;
if (!RM) {
  lenis = new Lenis({ lerp: .075, smoothWheel: true, wheelMultiplier: .85, touchMultiplier: 1.1 });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  window.lenis = lenis;
  if (!window.__astreiaReady && hasLoader()) { lenis.stop(); whenReady(() => lenis.start()); }
}
/* section snap, v2. When the scroll settles, glide to the nearest section start in the direction the person was going.
   - stops: the top of every section (tall ones also their end); short bands (< 45% of the screen) are not stops
   - inside a tall or pinned section the scroll is free
   - a gesture that went less than 24px settles back; one that passed a stop settles on the stop closest to where it ended
   - any wheel, touch or key input during a glide hands control back at once; no snap after keyboard focus moves or with reduced motion */
if (lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let pts = [], free = [], timer = 0, gliding = false, from = null, dir = 1, down = false, focusAt = 0;
  const H = () => innerHeight;
  const build = () => {
    const h = H(), secs = [...document.querySelectorAll('section, footer')].filter(el => !el.parentElement.closest('section, footer'));
    const raw = []; free = [];
    for (const el of secs) {
      if (el.dataset.snap) { const [a, b] = el.dataset.snap.split(',').map(Number); raw.push(a, b); if (b - a > 4) free.push([a, b]); continue; } // pinned: rest only where the card is settled (never mid glide)
      const box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el, r = box.getBoundingClientRect(), top = Math.round(r.top + scrollY), ht = Math.round(r.height);
      if (ht < h * .45) continue;
      raw.push(top);
      if (ht > h * 1.4) { raw.push(top + ht - h); free.push([top, top + ht - h]); }
    }
    raw.sort((a, b) => a - b); pts = raw.filter((t, k) => k === 0 || t - raw[k - 1] > 40);
  };
  const glide = to => {
    const y = scrollY, d = Math.abs(to - y); if (d < 2) return;
    gliding = true;
    lenis.scrollTo(to, { duration: Math.min(.9, .35 + d / H() * .7), easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { gliding = false; from = null; } });
    setTimeout(() => { gliding = false; }, 1200);
  };
  const decide = () => {
    if (gliding || down || performance.now() - focusAt < 700 || !pts.length) return;
    const y = scrollY, h = H(), max = document.documentElement.scrollHeight - h;
    const f = from === null ? y : from; from = null;
    if (y <= 2 || y >= max - 2) return;
    if (free.some(([a, b]) => y > a + 4 && y < b - 4)) return;
    const moved = (y - f) * dir;
    let best = null;
    if (moved < 24) {
      best = pts.reduce((m, t) => Math.abs(t - y) < Math.abs(m - y) ? t : m, pts[0]);
    } else {
      const ahead = pts.filter(t => (t - f) * dir > 24);
      if (ahead.length) best = ahead.reduce((m, t) => Math.abs(t - y) < Math.abs(m - y) ? t : m, ahead[0]);
    }
    if (best === null || Math.abs(best - y) > h * 1.1) return;
    glide(Math.max(0, Math.min(max, best)));
  };
  const input = dy => {
    if (gliding) { lenis.scrollTo(scrollY, { immediate: true }); gliding = false; }
    if (from === null) from = scrollY;
    if (dy) dir = dy > 0 ? 1 : -1;
  };
  addEventListener('wheel', e => input(e.deltaY), { passive: true });
  let ty = 0;
  addEventListener('touchstart', e => { down = true; ty = e.touches[0].clientY; input(0); }, { passive: true });
  addEventListener('touchmove', e => { const y2 = e.touches[0].clientY; if (Math.abs(y2 - ty) > 2) { dir = y2 < ty ? 1 : -1; ty = y2; } }, { passive: true });
  addEventListener('touchend', () => { down = false; clearTimeout(timer); timer = setTimeout(decide, 260); }, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = true; input(0); } }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { down = false; clearTimeout(timer); timer = setTimeout(decide, 200); } }, { passive: true });
  addEventListener('keydown', e => { const k = { ArrowDown: 1, PageDown: 1, Space: 1, ArrowUp: -1, PageUp: -1 }[e.code]; if (k) input(k); else focusAt = performance.now(); });
  addEventListener('focusin', () => { focusAt = performance.now(); });
  lenis.on('scroll', e => { if (gliding) return; clearTimeout(timer); timer = setTimeout(decide, Math.abs(e.velocity || 0) < 1 ? 90 : 180); });
  ScrollTrigger.addEventListener('refresh', build); addEventListener('load', () => setTimeout(build, 300)); setTimeout(build, 1500);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'), el = id === '#top' ? document.body : (id.length > 1 ? $(id) : null); if (!el) return;
  e.preventDefault(); lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -80 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* menu: solid black at the top, glass once the page scrolls under it */
{ const nav = $('.knav'); if (nav) { let on = null; const f = () => { const v = scrollY > 24; if (v !== on) { on = v; nav.classList.toggle('scr', v); } }; addEventListener('scroll', f, { passive: true }); f(); } }

/* split a heading into masked words (keeps the orange dot as its own piece) */
export const splitWords = h => {
  const lines = $$(':scope > span', h).length ? $$(':scope > span', h) : [h];
  lines.forEach(line => {
    const nodes = [...line.childNodes]; line.textContent = '';
    nodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) { line.append(' '); return; } const w = document.createElement('span'); w.className = 'w'; const i = document.createElement('span'); i.textContent = t; w.append(i); line.append(w); });
      else if (n.nodeType === 1) { if (n.tagName === 'I') n.classList.add('kdot'); else if (n.classList.contains('ln')) { splitWords(n); } line.append(n); }
    });
  });
  return $$('.w > span', h);
};

whenReady(() => {
  if (RM) return;
  /* hero: title rises in, the rest follows, the image settles and drifts with the scroll */
  const hero = $('.khero, .k3hero');
  if (hero) {
    const title = $('.khtitle, .k3title', hero);
    if (title && title.classList.contains('khtitle')) gsap.from($$('.ln>span', title), { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .1, delay: .1 });
    else if (title) { const w = splitWords(title); gsap.from(w, { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: .05, delay: .1 }); const d = $('.kdot', title); d && gsap.from(d, { scale: 0, opacity: 0, duration: .6, ease: 'back.out(3)', delay: .6 }); }
    gsap.from($$('.khin>.brk, .khside, .khbar, .khmark, .k3hin>.brk, .k3bar, .k3hrow>p, .k3hrow>div', hero).filter(e => !e.contains(title)), { opacity: 0, y: 18, duration: 1.1, ease: 'expo.out', stagger: .08, delay: .5 });
    const hin = $('.khin, .k3hin', hero);
    hin && gsap.fromTo(hin, { filter: 'blur(14px)' }, { filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', delay: .05 });
    const bg = $('.khbg', hero);
    if (bg) {
      gsap.fromTo(bg, { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
      gsap.to(bg, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 } });
    }
    $('.khmark', hero) && gsap.to($('.khmark', hero), { rotate: 180, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* reveals and cards growing in, tied to the scroll (both ways) */
  const blocks = $$('[data-ip]').flatMap(sec => sec.children.length > 1 ? [...sec.children] : [sec]);
  /* text and blocks come in from a blur: timed (0.5 s, paragraphs 0.7 s), staggered within each batch, and back out when scrolling up past them */
  const sel = '[data-k], .kmq, .kmkt, .k3top > .khead, .bk-head, .bk-step, .kxp-desc, section.ksec > .brk, .khead .brk, #join > .brk, .kcta > .brk, .kcxl, .kctap, .kcta .kbtns, #join .kbtns, .kback > .brk, section.ksec .khr1, #vision p, #next .knx-top, #next .knx-name, #next .kcdu, #next .knx-line, .k3sec > .brk';
  const raw = [...$$(sel), ...blocks].filter(el => !el.closest('.kpin.has3d, .khero, .k3hero'));
  const set = new Set(raw), bl = raw.filter(el => { for (let a = el.parentElement; a; a = a.parentElement) if (set.has(a)) return false; return true; });
  const OUT = { opacity: 0, y: 16, filter: 'blur(6px)' };
  const dur = (i, el) => (el.matches('p, .khr1, .kxp-desc') ? .45 : .35);
  gsap.set(bl, OUT);
  ScrollTrigger.batch(bl, {
    start: 'top bottom-=12',
    onEnter: b => gsap.to(b, { opacity: 1, y: 0, filter: 'blur(0px)', duration: dur, ease: 'power2.out', stagger: .05, overwrite: true }),
    onLeaveBack: b => gsap.to(b, { ...OUT, duration: .35, ease: 'power1.in', stagger: .04, overwrite: true })
  });
  $$('.kpin, .kdark, .kfoot, .klf, .kasf').filter(el => !el.parentElement.closest('.kpin, .kdark, .klf, .kasf')).forEach(el => gsap.fromTo(el, { scale: .97 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 75%', scrub: .4 } }));

  /* closing call: no special timeline any more; it enters like every other heading (see the shared entrance above) */

  ScrollTrigger.sort(); ScrollTrigger.refresh();
});
