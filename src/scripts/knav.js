import { onPage } from './page.js';

onPage(signal => {
  const nav = document.querySelector('#knav');
  if (!nav) return;
  const mobile = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const burger = nav.querySelector('.kburg');
  const choices = nav.querySelector('.kchoices');
  const triggers = [...choices.querySelectorAll('button')];
  const sheet = nav.querySelector('.ksheet');
  const panels = triggers.map(button => document.getElementById(button.getAttribute('aria-controls')));
  let active = -1;
  let phoneOpen = false;
  let hoverOnly = false;
  let closeTimer;
  let switchTimer;

  // The browser toolbar can remain visible when the site header slides away.
  const theme = document.querySelector('meta[name="theme-color"]');
  const defaultTheme = theme?.content;
  const page = document.querySelector('main.khome') ?? document.body;
  let missionColor = '';
  function syncBrowserTheme() {
    if (!theme) return;
    const color = phoneOpen ? '' : missionColor;
    theme.content = color || defaultTheme;
    document.documentElement.style.backgroundColor = color;
  }

  // The cover and link previews are mounted on the first desktop open. Only
  // the requested video gets a source, and the previous one plays until it is ready.
  function preparePreviews(panel) {
    const template = panel.querySelector('.kpreview template');
    const [cover, ...clips] = template.content.querySelectorAll('video');
    template.replaceWith(template.content);
    let selected = cover;
    let visible;

    const isOpen = () => !signal.aborted && !panel.inert && !mobile.matches && !document.hidden;
    function cancelPending() {
      if (selected === visible || !selected.src) return;
      selected.removeAttribute('src');
      selected.load();
    }

    function reveal(video) {
      if (!isOpen() || selected !== video || visible === video) return;
      visible?.pause();
      visible?.parentElement.classList.remove('shown');
      visible = video;
      video.parentElement.classList.add('shown');
    }

    function showFrame(video) {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) reveal(video);
      else video.addEventListener('loadeddata', () => reveal(video), { once: true, signal });
    }

    function sync() {
      if (!isOpen()) {
        cancelPending();
        visible?.pause();
        return;
      }
      const video = selected;
      if (!video.src) {
        video.muted = true;
        video.preload = 'auto';
        video.src = video.dataset.src;
      }
      if (reduced.matches) {
        visible?.pause();
        video.pause();
        showFrame(video);
      } else {
        video.classList.remove('blocked');
        video.play().then(() => reveal(video)).catch(error => {
          // Animate the first frame if the browser blocks even muted playback.
          if (error.name !== 'NotAllowedError' || selected !== video || !isOpen()) return;
          video.classList.add('blocked');
          showFrame(video);
        });
      }
    }

    function choose(video) {
      if (!isOpen() || selected === video) return;
      cancelPending();
      selected = video;
      sync();
    }

    // Leaving a link (including crossing a gap) keeps the last selection playing.
    panel.querySelectorAll('.kcolumn a').forEach((link, i) => {
      link.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'touch') choose(clips[i]);
      }, { signal });
      link.addEventListener('focus', () => choose(clips[i]), { signal });
    });
    document.addEventListener('visibilitychange', sync, { signal });
    reduced.addEventListener('change', sync, { signal });
    return sync;
  }

  const syncPreviews = [];
  function select(index, hover = false) {
    clearTimeout(closeTimer);
    clearTimeout(switchTimer);
    hoverOnly = hover;
    if (index === active) return;
    const previous = hover && !reduced.matches ? active : -1;
    const closing = previous !== -1 && index === -1;
    // When the pointer doubles back before the first link appears, don't
    // make it wait for a second exit from an empty panel.
    const switching = previous !== -1 && index !== -1 &&
      getComputedStyle(panels[previous].querySelector('.kcolumn a')).opacity !== '0';
    active = index;
    nav.classList.toggle('expanded', index !== -1);
    choices.inert = mobile.matches && index !== -1;
    triggers.forEach((button, i) => {
      button.setAttribute('aria-expanded', String(i === index));
      panels[i].inert = i !== index;
      panels[i].classList.toggle('active', i === index);
      panels[i].classList.toggle('closing', closing && i === previous);
      panels[i].classList.toggle('switch-out', switching && i === previous);
      if (i === index && !mobile.matches) syncPreviews[i] ??= preparePreviews(panels[i]);
      syncPreviews[i]?.();
    });
    if (!closing) sheet.scrollTop = 0;
    sheet.toggleAttribute('data-lenis-prevent', mobile.matches || sheet.scrollHeight > sheet.clientHeight);
  }

  function phone(open) {
    select(-1);
    if (open === phoneOpen) return;
    phoneOpen = open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('mopen', open);
    document.documentElement.classList.toggle('nav-locked', open);
    syncBrowserTheme();
    for (const item of document.querySelectorAll('body > main, body > footer')) item.inert = open;
    if (open) {
      window.lenis?.stop();
      triggers[0].focus({ preventScroll: true });
    } else {
      window.lenis?.start();
    }
  }

  function back() {
    const button = triggers[active];
    select(-1);
    button?.focus({ preventScroll: true });
  }

  triggers.forEach((button, i) => {
    button.addEventListener('pointerenter', e => {
      if (mobile.matches || e.pointerType !== 'mouse' || active === i) return;
      // A diagonal path from Company to its links passes over Products.
      // Only switch an open panel if the pointer settles on the other button.
      if (active === -1) select(i, true);
      else switchTimer = setTimeout(() => select(i, true), 120);
    }, { signal });
    button.addEventListener('pointerleave', () => clearTimeout(switchTimer), { signal });
    button.addEventListener('click', e => {
      const open = active !== i || hoverOnly;
      select(open ? i : -1);
      if (open && (mobile.matches || !e.detail)) {
        panels[i].querySelector(mobile.matches ? '.kreturn' : 'a').focus({ preventScroll: true });
      }
    }, { signal });
    button.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' || mobile.matches) return;
      e.preventDefault();
      select(i);
      panels[i].querySelector('a').focus({ preventScroll: true });
    }, { signal });
    panels[i].querySelector('.kreturn').addEventListener('click', back, { signal });
  });
  burger.addEventListener('click', () => phone(!phoneOpen), { signal });
  nav.addEventListener('pointerenter', () => clearTimeout(closeTimer), { signal });
  nav.addEventListener('pointerleave', e => {
    if (mobile.matches || e.pointerType !== 'mouse' || nav.contains(e.relatedTarget) || nav.querySelector(':focus-visible')) return;
    closeTimer = setTimeout(() => select(-1, true), 75);
  }, { signal });
  function finishExit(e) {
    if (e.propertyName !== 'visibility') return;
    if (e.target === sheet) sheet.querySelector('.closing')?.classList.remove('closing');
    else if (e.target.matches('.kpanel')) e.target.classList.remove('switch-out');
  }
  sheet.addEventListener('transitionend', finishExit, { signal });
  sheet.addEventListener('transitioncancel', finishExit, { signal });
  const closeMenu = () => phone(false);
  // Release the scroll lock before Lenis handles a local anchor. For page
  // changes close the sheet as soon as Astro starts preparing the new route.
  nav.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link && (link.origin !== location.origin || link.pathname === location.pathname)) closeMenu();
  }, { capture: true, signal });
  document.addEventListener('astro:before-preparation', closeMenu, { signal });
  window.addEventListener('pagehide', closeMenu, { signal });
  document.addEventListener('pointerdown', e => {
    if (!nav.contains(e.target)) phone(false);
  }, { signal });
  document.addEventListener('focusin', e => {
    if (nav.contains(e.target)) {
      if (e.target.matches(':focus-visible')) showBar();
      if (!mobile.matches && e.target.closest('.kbrand,.kright')) select(-1);
    } else if (active !== -1 || phoneOpen) phone(false);
  }, { signal });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (active !== -1) back();
    else if (phoneOpen) { phone(false); burger.focus({ preventScroll: true }); }
  }, { signal });
  mobile.addEventListener('change', closeMenu, { signal });

  // Sample just inside the content, past the inset of pinned sections.
  // Keep the palette up to date while the bar is offscreen too.
  const surfaces = document.querySelectorAll(
    '.khcard, .k3hero:not(.plain) .k3hcard, .klf, .kpin:not(.k3tour), .kdark:not(.k3person, .k3advc), .kfoot, .k3pstatus'
  );
  let contrastObserver;
  function watchContrast() {
    if (signal.aborted) return;
    contrastObserver?.disconnect();
    const edge = Math.max(0, Math.round(2 * nav.offsetTop + 1.5 * nav.offsetHeight));
    const below = Math.max(0, document.documentElement.clientHeight - edge - 1);
    const behind = new Set();
    contrastObserver = new IntersectionObserver((entries, observer) => {
      if (signal.aborted || observer !== contrastObserver) return;
      for (const entry of entries) {
        if (entry.isIntersecting) behind.add(entry.target);
        else behind.delete(entry.target);
      }
      const [section] = behind;
      const surface = section?.matches('.kloop, [data-cover]') ? section.firstElementChild : section;
      const color = getComputedStyle(surface ?? page).backgroundColor;
      nav.style.setProperty('--section-bg', color);
      nav.classList.toggle('over-dark', !!surface && !surface.matches('.k3tour'));
      missionColor = surface?.matches('#loop .kline') ? color : '';
      syncBrowserTheme();
    }, { rootMargin: `-${edge}px 0px -${below}px` });
    // A covered panel still intersects the viewport. Its section tracks the visible edge.
    surfaces.forEach(card => contrastObserver.observe(
      !reduced.matches && card.parentElement.matches('.kloop, [data-cover]') ? card.parentElement : card
    ));
  }
  const sizeObserver = new ResizeObserver(watchContrast);
  sizeObserver.observe(nav);
  window.addEventListener('resize', watchContrast, { signal });
  reduced.addEventListener('change', watchContrast, { signal });

  // Ignore small reversals from trackpad inertia. CSS completes the slide
  // even when the gesture ends before the full height of the bar.
  let lastY = Math.max(0, scrollY);
  let pivot = lastY;
  nav.classList.toggle('scrolled', lastY > 24);
  // A direct jump into the full-screen flight sequence skips the initial scroll event.
  if (!reduced.matches && location.hash === '#loop' && lastY > 24) nav.classList.add('offscreen');
  function showBar() {
    pivot = Math.max(0, scrollY);
    nav.classList.remove('offscreen');
  }
  reduced.addEventListener('change', showBar, { signal });
  // Restoring a pinned section after rotation is not an upward gesture.
  window.addEventListener('astreia:pin-reflow', () => {
    pivot = lastY = Math.max(0, scrollY);
  }, { signal });
  window.addEventListener('scroll', () => {
    const y = Math.max(0, scrollY);
    if (lastY === y) return;
    if ((lastY > 24) !== (y > 24)) nav.classList.toggle('scrolled', y > 24);
    lastY = y;
    if (phoneOpen || reduced.matches || nav.querySelector(':focus-visible')) {
      pivot = y;
      return;
    }
    if (active !== -1) select(-1);
    if (nav.classList.contains('offscreen')) {
      pivot = Math.max(pivot, y);
      if (y <= 8 || pivot - y >= 8) showBar();
    } else {
      pivot = Math.min(pivot, y);
      if (y - pivot >= 12) {
        pivot = y;
        nav.classList.add('offscreen');
      }
    }
  }, { passive: true, signal });

  signal.addEventListener('abort', () => {
    // select(-1) also cancels both hover timers and pauses any active preview.
    closeMenu();
    sizeObserver.disconnect();
    contrastObserver?.disconnect();
    missionColor = '';
    syncBrowserTheme();
  }, { once: true });
});
