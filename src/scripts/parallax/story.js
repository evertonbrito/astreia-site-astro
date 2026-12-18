import { ScrollTrigger, RM, $, $$ } from '../motion.js';
import { renderStory } from './drawing.js';
import { ramp } from './geometry.js';

// Layout in one logical frame. Render at the actual device resolution and
// preserve the same stroke weights on portrait and landscape screens.
function surface(canvas) {
  const ctx = canvas.getContext('2d');
  let scale, small;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(canvas.width / 960, canvas.height / 540);
    small = scale / dpr < 0.56;
  }
  function paint(step, t, view) {
    if (!scale) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate((canvas.width - 960 * scale) * 0.5, (canvas.height - 540 * scale) * 0.5);
    ctx.scale(scale, scale);
    ctx.lineWidth = small ? 2.15 : 1.35;
    ctx.lineJoin = ctx.lineCap = 'round';
    renderStory(ctx, step, t, small, { ...view, tall: canvas.height > 1.12 * canvas.width });
    ctx.restore();
  }
  return { resize, paint };
}

// A readable, unpinned version with the same figures and data.
function stills(card) {
  card.setAttribute('data-stills', '');
  $$('.story-still', card).forEach((canvas, i) => {
    const art = surface(canvas);
    const render = () => {
      art.resize();
      art.paint(i + 1, [0, 0.95, 1, 0.63, 1, 1, 1, 1][i]);
    };
    new ResizeObserver(render).observe(canvas);
    canvas.addEventListener('contextrestored', render);
  });
}

function rotateModel(card, canvas, view, update) {
  const tools = $('.story-tools', card);
  const [hydrogen, reset] = $$('button', tools);
  let drag;
  const rotate = (x, y) => {
    view.rx = x;
    view.ry = y;
    update();
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (tools.hidden || event.button !== 0 || !event.isPrimary) return;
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
    if (tools.hidden || !event.key.startsWith('Arrow')) return;
    event.preventDefault();
    const { rx, ry } = view;
    if (event.key === 'ArrowLeft') rotate(rx + 0.16, ry);
    if (event.key === 'ArrowRight') rotate(rx - 0.16, ry);
    if (event.key === 'ArrowUp') rotate(rx, ry + 0.16);
    if (event.key === 'ArrowDown') rotate(rx, ry - 0.16);
  });
  function showHydrogen(show) {
    view.h = show;
    hydrogen.setAttribute('aria-pressed', String(show));
    hydrogen.textContent = show ? 'Hide H' : 'Show H';
    update();
  }
  hydrogen.addEventListener('click', () => showHydrogen(!view.h));
  reset.addEventListener('click', () => {
    rotate(0, 0);
    showHydrogen(false);
  });
  return (opacity) => {
    tools.style.opacity = opacity;
    if (tools.hidden === (opacity === 0)) return;
    tools.hidden = opacity === 0;
    if (tools.hidden) drag = null;
    canvas.classList.toggle('rotatable', !tools.hidden);
    canvas.tabIndex = tools.hidden ? -1 : 0;
    canvas.setAttribute('aria-hidden', String(tools.hidden));
    canvas.setAttribute('aria-label', 'Sucrose molecule. Drag or use the arrow keys to rotate.');
  };
}

export function initParallaxStory(watchCard) {
  const card = $('.parallax-story');
  if (!card) return;
  const canvas = $('.story-stage', card);
  if (!canvas.getContext('2d')) return;
  if (RM) return stills(card);

  const section = card.parentElement;
  const chapters = $$('.story-chapter', card);
  const figures = $$('figure', card);
  const counter = $('.story-count b', card);
  const art = surface(canvas);
  const view = { rx: 0, ry: 0, h: false };
  const controls = rotateModel(card, canvas, view, request);
  let trigger,
    raf,
    visible,
    lastTime,
    current = -1,
    position = 0;
  let angle = 0;

  function request() {
    if (!raf && visible) raf = requestAnimationFrame(paint);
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
    controls(1 - ramp(0.9, 1.25, position));
    angle += dt * 0.32;
    const drift = 0.11 * Math.sin(angle) * (1 - ramp(0, 1, position));
    art.paint(index + 1, t, { ...view, rx: view.rx + drift });
    if (position !== target || position < 1) request();
  }
  function caption(index) {
    if (current === index) return;
    current = index;
    counter.textContent = String(index + 1).padStart(2, '0');
    figures.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== index)));
    chapters.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== Math.floor(index / 2))));
  }
  caption(0);
  card.setAttribute('data-animated', '');
  function resize() {
    art.resize();
    request();
  }
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('contextrestored', resize);
  new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      visible = entry.isIntersecting;
      section.toggleAttribute('data-in-view', entry.intersectionRatio > 0.94);
      lastTime = null;
      if (visible) request();
    },
    { threshold: [0, 0.95] },
  ).observe(card);

  watchCard(card, (pin) => {
    if (!pin) return;
    trigger = ScrollTrigger.create({
      ...pin,
      end: () => '+=' + Math.round(figures.length * card.clientHeight * (card.clientWidth < 760 ? 0.7 : 0.98)),
      onUpdate: request,
      onRefresh: (self) => {
        pin.onRefresh(self);
        request();
      },
    });
    request();
    return trigger;
  });
}
