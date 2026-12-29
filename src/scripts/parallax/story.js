import { ScrollTrigger, RM, MPREV, $, $$ } from '../motion.js';
import { renderStory } from './drawing.js';
import { ramp } from './geometry.js';

// Layout in one logical frame. Render at the actual device resolution and
// preserve the same stroke weights on portrait and landscape screens.
function surface(canvas) {
  const ctx = canvas.getContext('2d');
  let scale, unit, tall;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    tall = h >= w;
    scale = Math.min(canvas.width / 960, canvas.height / (tall ? 1080 : 540));
    unit = scale / dpr;
  }
  function paint(step, t, view) {
    if (!scale) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate((canvas.width - 960 * scale) * 0.5, (canvas.height - 540 * scale) * 0.5);
    ctx.scale(scale, scale);
    // Bound hairlines in CSS pixels, independently of canvas orientation and density.
    ctx.lineWidth = Math.min(1.35, 0.78 + 0.4 * unit) / unit;
    ctx.lineJoin = ctx.lineCap = 'round';
    renderStory(ctx, step, t, unit < 0.56, { ...view, unit, tall });
    ctx.restore();
  }
  return { resize, paint };
}

// A readable, unpinned version with the same figures and data.
function stills(card, signal) {
  card.setAttribute('data-stills', '');
  $$('.story-still', card).forEach((canvas, i) => {
    const art = surface(canvas);
    const render = () => {
      if (signal.aborted) return;
      art.resize();
      art.paint(i + 1, [0, 0.95, 1, 0.63, 1, 1, 1, 1][i]);
    };
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    signal.addEventListener('abort', () => observer.disconnect());
    canvas.addEventListener('contextrestored', render);
    document.fonts.ready.then(render);
  });
}

function rotateModel(canvas, view, update) {
  let drag, active = false;
  const rotate = (x, y) => {
    view.rx = x;
    view.ry = y;
    update();
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (!active || event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ...view };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const rate = 5 / Math.min(canvas.clientWidth, (canvas.clientHeight * 16) / 9);
    rotate(drag.rx + (drag.x - event.clientX) * rate, drag.ry + (drag.y - event.clientY) * rate);
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  canvas.addEventListener('keydown', (event) => {
    if (!active || !event.key.startsWith('Arrow')) return;
    event.preventDefault();
    const { rx, ry } = view;
    if (event.key === 'ArrowLeft') rotate(rx + 0.16, ry);
    if (event.key === 'ArrowRight') rotate(rx - 0.16, ry);
    if (event.key === 'ArrowUp') rotate(rx, ry + 0.16);
    if (event.key === 'ArrowDown') rotate(rx, ry - 0.16);
  });
  return (enabled) => {
    if (active === enabled) return;
    active = enabled;
    if (!active) {
      drag = null;
      if (document.activeElement === canvas) canvas.blur();
    }
    canvas.classList.toggle('rotatable', active);
    canvas.tabIndex = active ? 0 : -1;
    canvas.setAttribute('aria-hidden', String(!active));
  };
}

export function initParallaxStory(watchCard, signal) {
  const card = $('.parallax-story');
  if (!card) return;
  const canvas = $('.story-stage', card);
  if (!canvas.getContext('2d')) return;
  if (RM) return stills(card, signal);

  const section = card.parentElement;
  const chapters = $$('.story-chapter', card);
  const figures = $$('figure', card);
  const art = surface(canvas);
  const view = { rx: 0, ry: 0 };
  const enableRotation = rotateModel(canvas, view, request);
  let trigger,
    raf,
    visible,
    lastTime,
    current = -1,
    position = 0;
  let angle = 0;

  function request() {
    if (!signal.aborted && !raf && visible) raf = requestAnimationFrame(paint);
  }
  function paint(now) {
    raf = null;
    if (!visible) return;
    const dt = lastTime == null ? 0 : Math.min(0.06, (now - lastTime) / 1000);
    lastTime = now;
    // Smooth a fast swipe across a boundary as a single camera move. Lenis
    // handles wheel smoothing, so short deltas track the wheel directly.
    const target = (trigger?.progress || 0) * figures.length;
    const distance = target - position;
    if (Math.abs(distance) < 0.015 || !trigger?.isActive) position = target;
    else position += distance * (1 - Math.exp(-dt * 12));
    const index = Math.min(figures.length - 1, Math.floor(position));
    const t = position - index;
    caption(index);
    enableRotation(position < 1.25);
    angle += dt * 0.32;
    const drift = 0.11 * Math.sin(angle) * (1 - ramp(0, 1, position));
    art.paint(index + 1, t, { ...view, rx: view.rx + drift });
    if (position !== target || position < 1) request();
  }
  function caption(index) {
    if (current === index) return;
    current = index;
    figures.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== index)));
    chapters.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== Math.floor(index / 2))));
  }
  caption(0);
  card.setAttribute('data-animated', '');
  function resize() {
    art.resize();
    request();
  }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  canvas.addEventListener('contextrestored', resize);
  // Canvas text needs a fresh paint if the first frame used a fallback font.
  document.fonts.ready.then(request);
  const visibility = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      visible = entry.isIntersecting;
      section.toggleAttribute('data-in-view', entry.intersectionRatio > 0.94);
      lastTime = null;
      if (visible) request();
    },
    { threshold: [0, 0.95] },
  );
  visibility.observe(card);
  signal.addEventListener('abort', () => {
    size.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(raf);
  });

  watchCard(card, (pin) => {
    if (!pin) return;
    trigger = ScrollTrigger.create({
      ...pin,
      end: () => '+=' + Math.round(figures.length * card.clientHeight * (card.clientWidth < 760 ? 0.7 : 0.98)),
      onUpdate: request,
      // Prévia mobile: marca a seção enquanto está travada (faixa preta sob a barra do navegador).
      ...(MPREV && { toggleClass: { targets: section, className: 'mp-pinned' } }),
      onRefresh: (self) => {
        pin.onRefresh(self);
        request();
      },
    });
    request();
    return trigger;
  });
}
