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
/* section snap: when the scroll comes to rest near the start (or the end) of a section, glide onto it.
   Never inside a long or pinned section (those scroll freely), never while a pointer drags the scrollbar,
   not after keyboard focus moves, and not with reduced motion. */
if (lenis) {
  let zones = [], timer = 0, gliding = false, down = false, keyAt = 0, lastV = 0, dir = 1, start = 0, rest = true;
  const vh = () => innerHeight;
  const build = () => {
    const secs = [...document.querySelectorAll('section, footer')].filter(el => !el.parentElement.closest('section, footer'));
    zones = secs.map(el => { const box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el, r = box.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), h: Math.round(r.height) }; })
      .filter(z => z.h > 40).sort((a, b) => a.top - b.top);
  };
  const decide = () => {
    if (gliding || down || performance.now() - keyAt < 600 || !zones.length) return;
    const y = scrollY, H = vh(), max = document.documentElement.scrollHeight - H;
    if (y < 4 || y > max - 4) return;
    const pts = [];
    for (const z of zones) {
      if (z.h > H + 8 && y > z.top + 8 && y < z.top + z.h - H - 8) return; // reading inside a long or pinned section
      pts.push(z.top); if (z.h > H * 1.15) pts.push(z.top + z.h - H); // a section barely taller than the screen keeps one stop
    }
    // follow the direction of travel: a small move settles back, a real move carries on to the next section
    let ahead = null, back = null;
    for (const t of pts) { const k = (t - y) * dir; if (k > 2 && (ahead === null || k < (ahead - y) * dir)) ahead = t; if (k < -2 && (back === null || -k < (y - back) * dir)) back = t; }
    let best = null;
    // never skip a section: if this gesture crossed a stop, settle on the last one crossed
    for (const t of pts) if ((t - start) * dir > H * .1 && (y - t) * dir > 2 && (best === null || (t - best) * dir > 0)) best = t;
    if (best !== null) { /* crossed */ }
    else if (back !== null && Math.abs(y - back) < H * .1) best = back;
    else if (ahead !== null && Math.abs(ahead - y) < H * 1.05) best = ahead;
    if (best === null) return;
    const d = Math.abs(best - y); if (d < 3) { rest = true; start = y; return; }
    gliding = true;
    lenis.scrollTo(Math.min(max, Math.max(0, best)), { duration: Math.min(1, .45 + d / H), easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { gliding = false; rest = true; start = scrollY; } });
    setTimeout(() => { gliding = false; }, 1400);
  };
  lenis.on('scroll', e => { lastV = Math.abs(e.velocity || 0); if (!gliding && e.direction) dir = e.direction > 0 ? 1 : -1; if (!gliding && rest) { rest = false; start = scrollY - (e.velocity || 0); } clearTimeout(timer); if (!gliding) timer = setTimeout(decide, lastV < 1.6 ? 50 : 200); }); // hand over as the wheel's glide fades, not after it has died
  addEventListener('pointerdown', () => { down = true; if (gliding) { lenis.scrollTo(scrollY, { immediate: true }); gliding = false; } }, { passive: true });
  addEventListener('pointerup', () => { down = false; clearTimeout(timer); timer = setTimeout(decide, 160); }, { passive: true });
  addEventListener('keydown', e => { if (!/^(Space|ArrowDown|ArrowUp|PageDown|PageUp| )$/.test(e.code || e.key)) keyAt = performance.now(); });
  addEventListener('focusin', () => { keyAt = performance.now(); });
  ScrollTrigger.addEventListener('refresh', build); addEventListener('load', () => setTimeout(build, 300)); setTimeout(build, 1500);
  addEventListener('wheel', () => { if (gliding) { lenis.scrollTo(scrollY, { immediate: true }); gliding = false; } }, { passive: true }); // the user always wins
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
  const sel = '[data-k], .kmq, .kmkt, .k3top > .khead, .bk-head, .bk-step, .kxp-desc, section.ksec > .brk, .khead .brk, .kback > .brk, section.ksec .khr1, #vision p, #next .knx-top, #next .knx-name, #next .kcdu, #next .knx-line, .k3sec > .brk';
  const raw = [...$$(sel), ...blocks].filter(el => !el.closest('.kpin.has3d, .khero, .k3hero, #join, .kcta'));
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

  /* closing call: the headline rises word by word (both ways) */
  $$('#join, .kcta').forEach(sec => {
    const h = $('.kcxl', sec); if (!h) return;
    sec.removeAttribute('data-ip'); gsap.set(sec, { clearProps: 'opacity,transform' });
    const words = splitWords(h), dot = $('.kdot', h), rest = [$('.kctap', sec), $('.kbtns', sec), $(':scope > .brk', sec)].filter(Boolean);
    /* plays whole once triggered (reverses when scrolling back up), so the words never rest half-hidden in their mask */
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: h, start: 'top 85%', toggleActions: 'play none none reverse' } });
    tl.timeScale(.55);
    rest[2] && tl.fromTo(rest[2], { opacity: 0, y: 14, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .3 }, 0);
    tl.fromTo(words, { yPercent: 108, filter: 'blur(8px)' }, { yPercent: 0, filter: 'blur(0px)', ease: 'power3.out', duration: .5, stagger: .045 }, .05);
    dot && tl.fromTo(dot, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, ease: 'back.out(3)', duration: .2 }, '>-0.1');
    tl.fromTo(rest.slice(0, 2), { opacity: 0, y: 22, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', ease: 'power2.out', duration: .35, stagger: .08 }, '<');
  });
  ScrollTrigger.sort(); ScrollTrigger.refresh();
});
