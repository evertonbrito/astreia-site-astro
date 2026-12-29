/* Shared smooth scrolling and V3 entrances. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
export { gsap, ScrollTrigger };
import Lenis from 'lenis';
import './warm.js';
import { onPage, restoreY } from './page.js';
gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true }); /* phones: the address bar showing or hiding does not re-measure the page mid-scroll */
Object.assign(window, { gsap, ScrollTrigger }); /* loop3d.js uses the global gsap ticker */

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export let RM;
export let PHONE;
// Prévia do sistema mobile (?mobile=novo).
export let MPREV;
// Touch browsers resize the viewport while their address bar slides in and out. Layout
// decisions use the small viewport (100svh), which stays put, so nothing re-pins mid-scroll.
const TOUCH = matchMedia('(pointer: coarse)').matches;
let probe;
export const viewH = () => {
  if (!TOUCH) return innerHeight;
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.append(probe);
  }
  return probe.offsetHeight || innerHeight;
};
document.documentElement.classList.add('js');
/* pages with the preloader wait for it; pages without one start at once */
const hasLoader = () => !!document.getElementById('apre');
export const whenReady = fn => (window.__astreiaReady || !hasLoader()) ? fn() : addEventListener('astreia:ready', fn, { once: true });

/* smooth scroll + anchors */
let home, product, v3, pageEntry, panels;
export let homePanels = [];
export let lenis = null;

function initScroll(signal) {
  RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  PHONE = matchMedia('(max-width: 760px)').matches;
  MPREV = PHONE && document.documentElement.classList.contains('mprev');
  probe = null;
  home = $('main.khome');
  product = $('main.k3prod');
  v3 = !!(home || $('main.k3, [data-bk]'));
  pageEntry = document.documentElement.hasAttribute('data-page-entry');
  panels = (home || product) ? $$('[data-cover]', home || product).map(section => section.firstElementChild) : [];
  // A shared background scrolls straight through without expanding.
  const backgrounds = panels.map(panel => getComputedStyle(panel).backgroundColor);
  homePanels = panels.map((panel, i) => ({
    panel,
    expand: backgrounds[i] !== backgrounds[i - 1],
    hold: i + 1 < panels.length && backgrounds[i] !== backgrounds[i + 1],
  }));
  if (RM) return;
  lenis = new Lenis({ lerp: v3 ? .10 : .075, smoothWheel: true, wheelMultiplier: v3 ? 1 : .85, touchMultiplier: 1.1 });
  const tick = t => lenis.raf(t * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  window.lenis = lenis;
  if (v3) {
    // WebKit reports a scrollend on every programmatic step. Let Astro
    // save the final position once, within its history write limit.
    let pending = false;
    window.addEventListener('scrollend', event => {
      if (event.target !== document || !lenis.isSmooth) return;
      event.stopImmediatePropagation();
      pending = true;
    }, { capture: true, signal });
    lenis.on('scroll', () => {
      if (pending && !lenis.isScrolling) {
        pending = false;
        window.dispatchEvent(new Event('scrollend'));
      }
    });
  }
  if (!window.__astreiaReady && hasLoader()) { lenis.stop(); whenReady(() => lenis.start()); }
  signal.addEventListener('abort', () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    window.lenis = lenis = null;
  });
}
/* Full-screen sections include the nav clearance inside their content. */
export const homeNavTop = section => {
  if (section?.matches('[data-cover]') || (!RM && section?.matches('#loop'))) return 0;
  const nav = $('.knav');
  return Math.round(nav.offsetHeight + 2 * parseFloat(getComputedStyle(nav).top));
};
export const homeStart = el => {
  if (el.matches('.khero')) return 0;
  if (el.dataset.snap) return Number(el.dataset.snap.split(',')[0]);
  const padding = el.matches('footer') ? 0 : parseFloat(getComputedStyle(el).paddingTop);
  return Math.round(el.offsetTop + padding - homeNavTop(el));
};

// V3 scrolls continuously. Preserve the position inside a pinned sequence
// on rotation, unless a new gesture has already started.
function preserveHomeScroll(signal) {
  let y = scrollY, pins = [], position, resizing;
  lenis.on('scroll', () => { if (!resizing) y = scrollY; });
  lenis.on('virtual-scroll', () => { position = null; });
  const measurePins = () => {
    pins = $$('[data-snap]', home).map(el => {
      const [start, end] = el.dataset.snap.split(',').map(Number);
      return { el, start, end };
    });
  };
  ScrollTrigger.addEventListener('refresh', measurePins);
  // WebKit can refresh the pin bounds before dispatching the resize event.
  let width = innerWidth, height = innerHeight;
  function preservePin() {
    // On touch screens only a width change (rotation) moves the pins; the address bar does not.
    if (width === innerWidth && (height === innerHeight || TOUCH)) return;
    width = innerWidth;
    height = innerHeight;
    if (!resizing) {
      const pin = pins.find(p => y >= p.start && y <= p.end);
      if (pin) position = { el: pin.el, progress: (y - pin.start) / (pin.end - pin.start) };
    }
    // The browser may already have adjusted scrollY to keep its own anchor.
    if (position) dispatchEvent(new Event('astreia:pin-reflow'));
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      resizing = 0;
      if (position) {
        const { el, progress } = position;
        const [a, b = a] = el.dataset.snap?.split(',').map(Number) ?? [homeStart(el)];
        lenis.scrollTo(a + (b - a) * progress, { immediate: true });
        dispatchEvent(new Event('astreia:pin-reflow'));
      }
      position = null;
      y = scrollY;
    }, 300);
  }
  addEventListener('resize', preservePin, { signal });
  ScrollTrigger.addEventListener('refreshInit', preservePin);
  signal.addEventListener('abort', () => {
    clearTimeout(resizing);
    ScrollTrigger.removeEventListener('refreshInit', preservePin);
    ScrollTrigger.removeEventListener('refresh', measurePins);
  });
}

// Earlier versions have proximity snapping on their section boundaries.
function legacySnapping() {
  let pts = [], free = [], timer, gliding = false, down = false, focusAt = 0;
  const build = () => {
    const raw = [];
    free = [];
    for (const el of $$('section, footer')) {
      if (el.parentElement.closest('section, footer') || el.matches('.kback')) continue;
      if (el.dataset.snap) {
        const [a, b] = el.dataset.snap.split(',').map(Number);
        raw.push(a, b);
        if (b - a > 4) free.push([a, b]);
        continue;
      }
      const box = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
      const r = box.getBoundingClientRect(), top = Math.round(r.top + scrollY), ht = Math.round(r.height);
      if (ht < innerHeight * .45) continue;
      raw.push(top);
      if (ht > innerHeight * 1.4) { raw.push(top + ht - innerHeight); free.push([top, top + ht - innerHeight]); }
    }
    raw.sort((a, b) => a - b);
    pts = raw.filter((t, k) => k === 0 || t - raw[k - 1] > 40);
  };
  const decide = () => {
    if (gliding || down || performance.now() - focusAt < 700 || !pts.length) return;
    const y = scrollY, h = innerHeight, max = document.documentElement.scrollHeight - h;
    if (y <= 2 || y >= max - 2 || free.some(([a, b]) => y > a + 4 && y < b - 4)) return;
    const best = pts.reduce((m, t) => Math.abs(t - y) < Math.abs(m - y) ? t : m, pts[0]);
    if (Math.abs(best - y) > h * .18) return;
    const to = Math.max(0, Math.min(max, best)), d = Math.abs(to - y);
    if (d < 2) return;
    gliding = true;
    lenis.scrollTo(to, { duration: Math.min(.9, .35 + d / h * .7), easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { gliding = false; } });
    setTimeout(() => { gliding = false; }, 1200);
  };
  const input = () => {
    if (gliding) { lenis.scrollTo(scrollY, { immediate: true }); gliding = false; }
  };
  addEventListener('wheel', input, { passive: true });
  addEventListener('touchstart', () => { down = true; input(); }, { passive: true });
  addEventListener('touchend', () => { down = false; clearTimeout(timer); timer = setTimeout(decide, 260); }, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = true; input(); } }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { down = false; clearTimeout(timer); timer = setTimeout(decide, 200); } }, { passive: true });
  addEventListener('keydown', e => { if (['ArrowDown','PageDown','Space','ArrowUp','PageUp'].includes(e.code)) input(); else focusAt = performance.now(); });
  addEventListener('focusin', () => { focusAt = performance.now(); });
  lenis.on('scroll', e => { if (!gliding) { clearTimeout(timer); timer = setTimeout(decide, Math.abs(e.velocity || 0) < 1 ? 90 : 180); } });
  ScrollTrigger.addEventListener('refresh', build);
  addEventListener('load', () => setTimeout(build, 300));
  setTimeout(build, 1500);
}
// Astro restores history before ScrollTrigger has added space for pinned
// sections. Reapply the saved position once the full document height exists.
export function restorePinnedScroll() {
  if (restoreY == null) return;
  lenis?.resize();
  if (lenis) lenis.scrollTo(restoreY, { immediate: true, force: true });
  else scrollTo(0, restoreY);
}

function bindAnchors() {
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'), el = id === '#top' ? document.body : (id.length > 1 ? $(id) : null); if (!el) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    if (v3 && location.hash !== id) history.replaceState(history.state, '', id);
    if ((home && el.matches('main.khome section, main.khome + footer')) || (product && el.matches('main.k3prod section[data-cover]'))) {
      e.preventDefault();
      const target = homeStart(el);
      lenis ? lenis.scrollTo(target) : scrollTo(0, target);
      return;
    }
    e.preventDefault(); lenis ? lenis.scrollTo(el, { offset: id === '#top' ? 0 : -80 }) : el.scrollIntoView({ behavior: RM ? 'instant' : 'smooth' });
  }));
}

function words(el) {
  const lines = $$(':scope > .ln', el);
  const label = el.getAttribute('aria-label') || lines.map(line => line.textContent).join(' ');
  const split = SplitText.create(el, { type: 'words', tag: 'span', smartWrap: true });
  if (label) el.setAttribute('aria-label', label);
  return split.words;
}

function splitLetters(target) {
  const split = SplitText.create(target, { type: 'chars', tag: 'span', aria: 'none' });
  // Reserve the final line breaks while the text is being revealed.
  gsap.set(split.chars, { opacity: 0, display: 'inline' });
  return split;
}

function blink(timeline, chars, start = 0, stagger = .056) {
  timeline.to(chars, {
    keyframes: [
      { opacity: .9, duration: .035 },
      { opacity: .16, duration: .075, ease: 'steps(1)' },
      { opacity: 1, duration: .085, ease: 'steps(1)' },
    ],
    stagger, ease: 'none',
  }, start);
}

function enterHomeHero(hero) {
  const tag = $('.khin > .brk', hero);
  const badge = $('.ktag', tag);
  const splits = [];
  const intro = gsap.timeline({
    // Let the outgoing loader clear the top edge before drawing the corners.
    delay: hasLoader() ? .85 : 0, defaults: { ease: 'none' },
    onComplete: () => splits.forEach(split => split.revert()),
  });

  function letters(target) {
    const split = splitLetters(target);
    splits.push(split);
    return split.chars;
  }

  intro.fromTo(badge, { '--frame-progress': 0 }, { '--frame-progress': 1, duration: .44 }, 0);
  blink(intro, letters($('span', badge)), .14, { amount: .28 });
  intro.fromTo(tag, { '--stripe-inset': '100%' }, { '--stripe-inset': '0%', duration: .42 }, .29);
  blink(intro, letters($$('.khtitle .ln', hero)), .76);
  // Overlap the fades so adjacent letters appear in one continuous pass.
  intro.to(letters($('.khside p', hero)), {
    opacity: 1, duration: .18, ease: 'sine.inOut', stagger: { amount: 1.65 },
  });
}

function enterHero(hero) {
  const bg = $('.khbg', hero);
  if (bg && !home) gsap.to(bg, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .3 } });
  if (pageEntry) return;
  const title = $('h1', hero);
  const delay = hasLoader() ? .48 : 0;
  const labels = $$('.k3hin>.brk, .k3hero .khside>*, .k3bar, .k3hrow>p, .k3hrow>div, .k3artt>.brk, .k3ctx>.brk', hero);
  if (home) enterHomeHero(hero);
  else if (title) {
    const pieces = words(title);
    gsap.from(title, { opacity: 0, filter: 'blur(12px)', duration: .85, delay: delay + .08, ease: 'power2.out' });
    gsap.from(pieces, { opacity: 0, xPercent: 22, yPercent: 52, duration: 1.1, stagger: { amount: .21 }, delay: delay + .08, ease: 'power3.out' });
  }
  if (labels.length) gsap.from(labels, { opacity: 0, y: 18, filter: 'blur(8px)', duration: .8, stagger: .07, delay: delay + .24, ease: 'power3.out' });
  if (bg) gsap.from(bg, { scale: 1.12, duration: 1.65, ease: 'power3.out' });
}

// Each group has its own playhead. A long jump can land directly on a
// section without waiting for a page's worth of staggered entrances.
function reveal(el) {
  if (el.matches('.khome #join .kcxl')) {
    // Trigger on the first line, below the heading's responsive top padding.
    const lines = $$(':scope > span', el);
    el.setAttribute('aria-label', el.textContent.trim());
    const split = splitLetters(lines);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: lines[0], start: 'top 92%', toggleActions: 'play none none reverse' },
    });
    blink(tl, split.chars);
    return;
  }
  // Let the reader control the pace of the mission statement in either direction.
  if (el.matches('#mission .kbig')) {
    gsap.fromTo(words(el), { opacity: .15, y: 8 }, {
      opacity: 1, y: 0, stagger: .055, duration: .45, ease: 'power1.out',
      scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 58%', scrub: .25 },
    });
    return;
  }
  const heading = el.matches('h1,h2,.kbig,.knx-name .kl2');
  const sequence = el.matches('.kproof, .product-cards, .kt2b, .kfg2');
  const items = sequence ? [...el.children] : [el];
  const picture = el.matches('.kpimg,.kvst,.kt2f,.k3person,.k3advc,.kpimg2,.klsw');
  const frame = el.closest('#loop, [data-cover]');
  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    scrollTrigger: {
      // Measure from the stationary section even when its content is translated.
      trigger: frame || el,
      start: frame ? () => {
        let offset = 0;
        for (let node = el; node && node !== frame.firstElementChild; node = node.offsetParent) offset += node.offsetTop;
        return 'top+=' + offset + ' bottom-=10';
      } : 'top bottom-=10',
      end: 'bottom top+=12',
      // Pinned sections and sticky chapter titles stay visible past the elements' original bounds.
      toggleActions: frame || el.closest('[data-k3tour], .k3rh') ? 'play none none reverse' : 'play reverse play reverse',
    },
  });
  tl.fromTo(items, { opacity: 0, y: MPREV ? (heading ? 16 : 10) : heading ? 36 : 18, filter: MPREV ? 'blur(4px)' : picture ? 'blur(5px)' : 'blur(8px)' },
    { opacity: 1, y: 0, filter: 'blur(0px)', duration: MPREV ? (heading || picture ? .45 : .35) : heading || picture ? .84 : .65,
      stagger: MPREV ? .04 : .06, clearProps: 'transform,filter,opacity' });
  if (el.matches('.data-sheet')) {
    tl.from($$('.data-stack .tessera', el),
      { y: -18, opacity: 0, duration: .72, clearProps: 'opacity,transform' }, .25);
    tl.from($$('.rulers', el), { opacity: 0, duration: .36, clearProps: 'opacity' }, .92);
  }
  if (heading) {
    const pieces = words(el);
    tl.fromTo(pieces, { opacity: 0, xPercent: 26 }, {
      opacity: 1, xPercent: 0, duration: .66, stagger: { amount: Math.min(.36, .055 * pieces.length) }, clearProps: 'transform,opacity',
    }, 0);
  }
}

// One unit of timeline progress is a full viewport of overlap.
function coverSection(outgoing, incoming) {
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: incoming.parentElement, start: 'top bottom', end: 'top top',
      scrub: true, invalidateOnRefresh: true,
      toggleClass: { targets: outgoing.parentElement, className: 'being-covered' },
    },
  });
  tl.to(outgoing, { y: () => innerHeight, duration: 1, ease: 'none' }, 0);

  // Ease into the fade over the full overlap, keeping the scene visible until it's covered.
  const exit = outgoing.matches('.ksec')
    ? { opacity: .74 }
    : { opacity: 0, scale: .9, yPercent: -15 };
  tl.to(outgoing, { ...exit, duration: 1, ease: 'sine.in' }, 0);

  // Expand the sides without replacing the panel's diagonal corners.
  tl.fromTo(incoming, {
    '--cut-inset': () => innerWidth < 761 ? '12px' : '24px',
  }, {
    '--cut-inset': '0px', duration: .4, ease: 'none',
  }, .5);
}

function revealSections() {
  const targets = $$([
    '[data-k]', '.kback>*', '.ksec>.brk', '.kintro>.kmsub', '.kintro>.kbtn', '.khead .brk',
    '.khead .khr1', '.khead .khr', '.khead h2', '.khead h1', '.klsw', '.mission-footer',
    '.kpimg', '.kvst', '.kasr', '.kt2h>.brk', '.kt2h>.kbtn', '.kt2b',
    '.knx-top', '.knx-name>*', '.kcd', '.knx-line', '.kcxl', '.kcta .kbtns', '.kctap', '.kfg2',
    '.k3sec>.brk', '.k3storyin>*', '.k3read>*', '.k3prose>*', '.k3rh>*', '.k3sign', '.k3person',
    '.k3alumni>li', '.k3advc', '.kpost>*', '.k3band', '.bk-head', '.bk-step-s:not([hidden])>h2',
  ].join(','));
  // Measure before GSAP transforms any of the targets. Keep scroll reveals
  // outside the initial viewport and the scroll-scrubbed Mission text.
  const entrances = pageEntry ? targets.filter(el => {
    const { top, bottom } = el.getBoundingClientRect();
    return top >= innerHeight || bottom <= 0 || el.matches('#mission .kbig');
  }) : targets;
  for (const el of entrances) reveal(el);

  // Measure the stationary section, not the scaling diagram inside it.
  const diagram = $('#loop .kline');
  if (diagram) {
    gsap.fromTo(diagram, { scale: .9 }, {
      scale: 1, ease: 'sine.inOut',
      scrollTrigger: { trigger: diagram.parentElement, start: 'top bottom', end: 'top top', scrub: true },
    });
    let previous = diagram;
    for (const { panel, expand } of homePanels) {
      if (expand && !PHONE) coverSection(previous, panel); // phones scroll the page straight through
      previous = panel;
    }
  }
  // Product pages: the light tour follows the black hero, then each sheet covers the one
  // before it, exactly like the home's panels.
  if (product && panels.length) {
    // Each sheet rests a moment at full size before a different-coloured one covers it.
    // The tour holds on its own while the scroll walks through the parts.
    homePanels.forEach(({ panel, hold }) => {
      if (!hold || PHONE || panel.matches('[data-k3tour]')) return;
      ScrollTrigger.create({
        trigger: panel.parentElement, start: 'top top', pin: true, pinSpacing: true, refreshPriority: 2,
        end: () => '+=' + Math.round(innerHeight * (innerWidth < 1101 || innerHeight < 700 ? .3 : .35)),
      });
    });
    let previous = null;
    for (const { panel, expand } of homePanels) {
      if (previous && expand && !PHONE) coverSection(previous, panel);
      previous = panel;
    }
  }
  for (const card of $$('.kfoot')) {
    gsap.fromTo(card, { scale: .94 }, {
      scale: 1, ease: 'power1.out',
      scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 46%', scrub: .28 },
    });
  }
}

function initEntrances() {
  if (RM) {
    if (v3) for (const video of $$('video[autoplay]')) {
      video.autoplay = false;
      video.pause();
    }
    return;
  }
  if (v3) {
    const hero = $('.khero, .k3hero');
    if (hero) enterHero(hero);
    revealSections();
  } else {
    const blocks = $$('[data-ip]').flatMap(sec => sec.children.length > 1 ? [...sec.children] : [sec]);
    const out = { opacity: 0, y: 16, filter: 'blur(6px)' };
    if (!blocks.length) return;
    gsap.set(blocks, out);
    ScrollTrigger.batch(blocks, {
      start: 'top bottom-=12',
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, filter: 'blur(0px)', duration: (i, el) => el.matches('p') ? .45 : .35, ease: 'power2.out', stagger: .05, overwrite: true }),
      onLeaveBack: b => gsap.to(b, { ...out, duration: .35, ease: 'power1.in', stagger: .04, overwrite: true }),
    });
  }
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

onPage(signal => {
  initScroll(signal);
  if (home && lenis) preserveHomeScroll(signal);
  if (lenis && !v3) legacySnapping();
  bindAnchors();
  whenReady(() => {
    if (signal.aborted) return;
    const animations = gsap.context(initEntrances);
    signal.addEventListener('abort', () => {
      animations.revert();
      // Also release pins created asynchronously by the page and its 3D viewer.
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    });
  });
});
