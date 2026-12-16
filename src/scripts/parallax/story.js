import { ScrollTrigger, RM, $, $$ } from '../motion.js';
import artUrl from '../../assets/parallax/illustrations.json?url';
import { createDrawing } from './drawing.js';
import { clamp, phase, sequence, filmLayout } from './timeline.js';
import { followPatientProgress } from './sample.js';

// Phones get the story as still drawings with their captions, read at the reader's own pace (no long pinned film).
const STILL = RM || matchMedia('(max-width: 760px)').matches;

// The same heading stays on screen as the narration advances underneath it.
function prepareCaption(figure) {
  const heading = $('h2', figure);
  const body = $('.story-lines', figure);
  const lines = $$('p', body);
  const title = heading.textContent;
  const letters = [];
  heading.setAttribute('aria-label', title);
  heading.replaceChildren();
  for (const token of title.split(/(\s+)/)) {
    const word = document.createElement('span');
    word.setAttribute('aria-hidden', 'true');
    for (const char of token) {
      const letter = document.createElement('span');
      letter.textContent = char;
      letters.push(letter);
      word.append(letter);
    }
    heading.append(word);
  }

  let last = -1,
    active = -1;
  return (p) => {
    const index = p < 0.5 ? 0 : p < 0.8 ? 1 : 2;
    if (index !== active) {
      active = index;
      lines.forEach((line, i) => {
        line.toggleAttribute('data-current', i === active);
        line.setAttribute('aria-hidden', String(i !== active));
      });
    }
    // Only rewrite the letter styles during the entrance and exit.
    const t = p >= 0.25 && p <= 0.985 ? 0.25 : p;
    if (last === t) return;
    last = t;
    const exit = 1 - phase(t, 0.985, 1);
    const blur = (q) => (q >= 1 ? 'none' : 'blur(' + (1 - q) * 6 + 'px)');
    heading.style.filter = blur(clamp((t - 0.02) / 0.2));
    for (const [i, letter] of letters.entries()) {
      const q = clamp((t - 0.02 - (i / (letters.length - 1)) * 0.06) / 0.14);
      letter.style.opacity = q * exit;
      letter.style.transform = q === 1 ? 'none' : 'translateY(' + (1 - q) * 9 + 'px)';
    }
    const q = clamp((t - 0.1) / 0.15);
    body.style.filter = blur(q);
    body.style.opacity = q * exit;
  };
}

function stills(card, art) {
  const poses = [0.71, 0.72, 0.76, 0.74];
  card.setAttribute('data-stills', '');
  $$('.story-still', card).forEach((canvas, i) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const draw = createDrawing(ctx, art, true);
    const paint = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      draw(i, poses[i], filmLayout(w, h, 0, h, true));
    };
    new ResizeObserver(paint).observe(canvas);
    canvas.addEventListener('contextrestored', paint);
  });
}

export function initParallaxStory(watchCard) {
  const card = $('.parallax-story');
  if (!card) return;
  const section = card.parentElement;
  const canvas = $('.story-stage', card);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let draw,
    trigger,
    failed = false;
  const near = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      try {
        const response = await fetch(artUrl);
        if (!response.ok) throw Error('Illustrations unavailable');
        const art = await response.json();
        if (STILL) stills(card, art);
        else draw = createDrawing(ctx, art);
      } catch {
        // Leave the server-rendered explanation readable without a long empty pin.
        failed = true;
        trigger?.kill();
        delete section.dataset.snap;
        card.removeAttribute('data-animated');
        section.removeAttribute('data-in-view');
        $$('h2, .story-lines', card).forEach((el) => {
          if (el.matches('h2')) el.textContent = el.getAttribute('aria-label') || el.textContent;
          el.removeAttribute('style');
        });
        $$('.story-lines p', card).forEach((el) => el.removeAttribute('aria-hidden'));
        ScrollTrigger.refresh();
      }
    },
    { rootMargin: '180% 0px' },
  );
  near.observe(section);
  // Reserve the stills' height now, so everything below is measured at its final place.
  if (STILL) { card.setAttribute('data-stills', ''); ScrollTrigger.refresh(); return; }

  const copy = $('.story-copy', card);
  const figures = $$('.story-caption', card);
  const captions = figures.map(prepareCaption);
  card.setAttribute('data-animated', '');
  let track,
    layout,
    raf,
    prevTime,
    previousScene = -1,
    pose = 0,
    clock = 0;
  function measure() {
    const w = card.clientWidth,
      h = card.clientHeight;
    track = sequence(w <= h);
    layout = filmLayout(w, h, parseFloat(getComputedStyle(card).scrollPaddingTop), copy.offsetTop);
  }
  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(card);
  resize.observe(copy);

  function tick(now) {
    if (failed) return;
    raf = requestAnimationFrame(tick);
    const { scene, p } = track.at(trigger?.progress || 0);
    const dt = prevTime == null ? 0 : Math.min((now - prevTime) / 1000, 0.1);
    // When the scroll stops, retain the slow rotation and moving data markers.
    if (prevTime != null && dt < 1 / 30 && scene === previousScene && pose === p) return;
    prevTime = now;
    clock += dt;
    if (scene !== previousScene) {
      figures.forEach((figure, i) => figure.toggleAttribute('data-current', i === scene));
      previousScene = scene;
      pose = p;
    } else if (scene === 0 && Math.abs(p - pose) > 0.0001) {
      pose = followPatientProgress(pose, p, dt);
    } else pose = p;

    // The opening caption is already readable when arriving via #parallax.
    captions[scene](scene === 0 ? Math.max(0.25, pose) : pose);
    if (draw) draw(scene, pose, layout, clock);
  }
  new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      cancelAnimationFrame(raf);
      prevTime = null;
      section.toggleAttribute('data-in-view', entry.intersectionRatio > 0.94 && !failed);
      if (entry.isIntersecting && !failed) raf = requestAnimationFrame(tick);
    },
    { threshold: [0, 0.95] },
  ).observe(card);

  // Lenis already smooths wheel input. Read the pin directly so there is no
  // second scrub delay and each stroke follows the same reversible timeline.
  watchCard(card, (pin) => {
    if (!pin || failed) return;
    trigger = ScrollTrigger.create({
      ...pin,
      end: () => {
        measure();
        return '+=' + Math.round((track.span * parseFloat(getComputedStyle(card).minHeight)) / 100);
      },
    });
    return trigger;
  });
}
