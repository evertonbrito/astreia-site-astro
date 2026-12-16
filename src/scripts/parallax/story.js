import { ScrollTrigger, gsap, RM, $, $$ } from '../motion.js';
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
  const last = captions.length - 1;
  const playhead = { time: 0 };
  let current = 0,
    render;
  function update() {
    const { time } = playhead;
    render?.(time);
    const next = Math.round(time);
    if (current === next) return;
    current = next;
    captions.forEach((el, i) => {
      el.toggleAttribute('data-past', i < current);
      el.toggleAttribute('data-current', i === current);
    });
  }

  // No work for the initial hero. Build the SVG as the reader approaches.
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (!target.clientHeight || !target.clientWidth) continue;
      if (target === stage) {
        render = draw(stage);
        render(playhead.time);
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
  new IntersectionObserver(([entry]) => {
    stage.style.setProperty('--play', entry.isIntersecting ? 'running' : 'paused');
  }).observe(stage);
  // One playhead keeps the drawings and captions aligned as ScrollTrigger
  // smooths wheel and touch input in either direction.
  watchCard(card, (pin) => {
    if (!pin) return;
    return ScrollTrigger.create({
      ...pin,
      end: () => '+=' + Math.round(innerHeight * last * 0.88),
      scrub: 0.36,
      animation: gsap.fromTo(
        playhead,
        { time: 0 },
        {
          time: last,
          ease: 'none',
          paused: true,
          onUpdate: update,
        }
      ),
    });
  });
}
