import { onPage } from './page.js';
import './motion.js';

// Preserve the mobile preview across client-side visits.
onPage(signal => {
  const mp = document.documentElement.dataset.mp;
  if (!mp) return;
  const b = document.querySelector('.mp-toggle');
  b.hidden = false;
  b.innerHTML = mp === 'novo' ? 'Versão <b>nova</b> · ver atual' : 'Versão atual · ver <b>nova</b>';
  b.addEventListener('click', () => {
    const u = new URL(location.href);
    u.searchParams.set('mobile', mp === 'novo' ? 'atual' : 'novo');
    sessionStorage.setItem('mprev', u.searchParams.get('mobile'));
    location.replace(u);
  });
  const near = () => b.classList.toggle('away', scrollY > 120);
  near(); addEventListener('scroll', near, { passive: true, signal });
  if (mp !== 'novo' || !matchMedia('(max-width: 760px)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('mp-off', !e.isIntersecting)), { rootMargin: '100px 0px' });
  document.querySelectorAll('main > section').forEach(s => io.observe(s));
  signal.addEventListener('abort', () => io.disconnect());
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const portrait = matchMedia('(max-aspect-ratio: 4/5)');

// Keep the old screen live while Astro prepares the document and its styles.
// Load the first image and the page module before taking the snapshot.
document.addEventListener('astro:before-preparation', event => {
  const load = event.loader;
  event.loader = async () => {
    await load();
    if (event.defaultPrevented || event.signal.aborted) return;
    const next = event.newDocument;
    const media = next.querySelector('main .khbg, .kpost img, .k3lead img');
    const src = media?.id === 'hero-film' && portrait.matches
      ? '/assets/o/every-world-portrait.webp'
      : media?.getAttribute('poster') || media?.getAttribute('src');
    const pending = [];
    if (src) {
      const image = new Image();
      image.src = src;
      pending.push(image.decode().catch(() => {}));
    }
    for (const script of next.querySelectorAll('script[type="module"][src]')) {
      if (document.querySelector('script[src="' + script.getAttribute('src') + '"]')) continue;
      const preload = document.createElement('link');
      preload.rel = 'modulepreload';
      if (!preload.relList.supports('modulepreload')) break;
      preload.href = script.src;
      pending.push(new Promise(resolve => { preload.onload = preload.onerror = resolve; }));
      document.head.append(preload);
    }
    // Slow or unavailable media must never block navigation indefinitely.
    if (pending.length) await Promise.race([Promise.all(pending), new Promise(done => setTimeout(done, 1200))]);
  };
});

document.addEventListener('astro:before-swap', event => {
  const next = event.newDocument;
  const root = next.documentElement;
  root.dataset.pageEntry = 'route';
  root.classList.add('js');
  const mp = document.documentElement.dataset.mp;
  if (mp) root.dataset.mp = mp;
  root.classList.toggle('mprev', mp === 'novo');
  next.getElementById('apre')?.remove();
});

// Animate whole blocks in reading order, not the letters or nested controls
// separately. The scroll animations handle the rest of the page.
const entrances = [
  '.khin > .brk', '.k3hin > .brk', 'h1', '.khside > *', '.k3bar',
  '.k3back', '.k3artt > .brk', '.k3story > .brk', '.k3storyin > *',
  '.k3top .khead .brk', '.k3top .khr', '.k3person', '.kpost > *',
  '.contact-intro > .contact-brand', '.contact-intro > p', '.contact-field', '.contact-submit'
].join(',');

document.addEventListener('astro:after-swap', () => {
  const main = document.querySelector('main');
  // Chromium can reject a video's src while it belongs to the detached
  // document. Retry only failed media once it has moved to the live page.
  for (const video of main.querySelectorAll('video[autoplay][src]')) {
    if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) video.load();
  }
  const title = main.querySelector('h1') || main;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  if (reduced.matches || location.hash || scrollY > 0) return;
  const visible = [...main.querySelectorAll(entrances)].filter(el => {
    const rect = el.getBoundingClientRect();
    return rect.height && rect.top < innerHeight && rect.bottom > 0;
  });
  visible.forEach((el, i) => {
    const paragraph = el.matches('p,blockquote');
    const animation = el.animate([
      { opacity: 0, filter: paragraph ? 'blur(6px)' : 'blur(8px)', translate: '0 8px' },
      { opacity: 1, filter: 'blur(0)', translate: '0 0' }
    ], {
      id: 'page-entry',
      delay: 400 + Math.min(i * 90, 450), duration: paragraph ? 700 : 500,
      easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'backwards'
    });
    el.addEventListener('focusin', () => animation.finish(), { once: true });
  });
});
