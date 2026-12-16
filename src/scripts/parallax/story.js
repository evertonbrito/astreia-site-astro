import { ScrollTrigger, lenis, RM, $, $$ } from '../motion.js';
import { sheet } from './drawing.js';
import { sample, cells } from './sample.js';
import { cassettes } from './cassette.js';
import { model } from './model.js';

function draw(el, still) {
  const w = el.clientWidth,
    h = el.clientHeight;
  const frame = sheet(w, h);
  const plates = cassettes(w, h);
  const parts = [];
  if (still === undefined || still === 1 || still === 2) parts.push(plates);
  if (still === undefined || still === 0) parts.push(sample(w, h, plates.landing));
  if (still === undefined || still >= 3) parts.push(model(w, h, plates));
  const svg = `<svg viewBox="0 0 ${frame.width} ${frame.height}" aria-hidden="true">
    <defs>${still >= 3 ? '' : cells()}</defs>${parts.map((p) => p.markup).join('')}
  </svg>`;
  // Still frames share a document, so each needs its own local SVG references.
  el.innerHTML = still === undefined ? svg : svg.replace(/(id="|href="#)px-/g, `$1px-${still}-`);
  const renderers = parts.map((p) => p.bind(el));
  return (t) => renderers.forEach((render) => render(t));
}

export function initParallaxStory(watchCard) {
  const card = $('.parallax-story');
  if (!card) return;
  const stage = $('.story-stage', card);
  const captions = $$('.story-caption', card);
  const buttons = $$('.story-nav button', card);
  const counter = $('.story-nav span', card);
  const last = captions.length - 1;
  // Each integer is a resting view. Leave a little space at either end
  // before the adjacent panel begins to cover the illustration.
  const pad = 0.2;
  let step = 0,
    time = 0,
    render;
  function update({ progress }) {
    time = Math.max(0, Math.min(last, progress * (last + 2 * pad) - pad));
    render?.(time);
    const current = Math.round(time);
    if (current === step) return;
    step = current;
    captions.forEach((el, i) => el.toggleAttribute('data-current', i === step));
    buttons.forEach((el, i) => el.setAttribute('aria-current', i === step ? 'step' : 'false'));
    counter.textContent = `0${step + 1} / 0${captions.length}`;
  }

  // No work for the initial hero. Build the SVG as the reader approaches.
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (!target.clientHeight || !target.clientWidth) continue;
      if (target === stage) {
        render = draw(stage);
        render(time);
      } else {
        const i = captions.indexOf(target.closest('figure'));
        draw(target, i)(i);
      }
    }
  });
  const nearby = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      nearby.disconnect();
      if (RM) $$('.story-still', card).forEach((el) => sizes.observe(el));
      else sizes.observe(stage);
    },
    { rootMargin: '150% 0px' }
  );
  nearby.observe(card.parentElement);
  if (RM) return;
  card.setAttribute('data-animated', '');
  let trigger;
  watchCard(card, (pin) => {
    if (!pin) return;
    trigger = ScrollTrigger.create({
      ...pin,
      end: () => '+=' + Math.round(innerHeight * (last + 2 * pad) * 0.88),
      onUpdate: update,
      onRefresh(s) {
        pin.onRefresh(s);
        update(s);
      },
    });
    return trigger;
  });
  buttons.forEach((button, i) =>
    button.addEventListener('click', () => {
      if (!trigger) return;
      const target = (i + pad) / (last + 2 * pad);
      lenis.scrollTo(trigger.start + (trigger.end - trigger.start) * target);
    })
  );
}
