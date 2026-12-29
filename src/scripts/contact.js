// Use the shared V3 listboxes and their keyboard controls.
import './inner.js';
import clickUrl from '../assets/click.mp3?url';
import { onPage } from './page.js';

onPage(signal => {
  const form = document.querySelector('.contact-page #contactForm');
  if (!form) return;
  const intent = form.querySelector('#contact-intent');
  const message = form.querySelector('#contact-message');
  const draft = form.querySelector('.contact-draft');
  const compose = draft.querySelector('[data-compose]');
  const copy = draft.querySelector('[data-copy]');
  const copyLabel = copy.querySelector('[data-copy-label]');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let audioContext;
  const clicks = new Set();
  signal.addEventListener('abort', () => {
    clicks.forEach(sound => sound.pause());
    audioContext?.close().catch(() => {});
  }, { once: true });

  async function playClick() {
    if (reducedMotion.matches) return;
    const sound = new Audio(clickUrl);
    clicks.add(sound);
    sound.addEventListener('ended', () => clicks.delete(sound), { once: true });
    try {
      await sound.play();
    } catch {
      clicks.delete(sound);
    }
  }

  // The same two-note cue as the official form, just after the submit click.
  function playDraftReady() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (reducedMotion.matches || !Context) return;
    try {
      audioContext ??= new Context();
      const ctx = audioContext;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const start = ctx.currentTime + 0.1;
      for (const [hz, offset, duration, level] of [[880, 0, 0.12, 0.15], [1320, 0.1, 0.18, 0.12]]) {
        const tone = ctx.createOscillator();
        const volume = ctx.createGain();
        const at = start + offset;
        tone.frequency.setValueAtTime(hz, at);
        volume.gain.setValueAtTime(level, at);
        volume.gain.exponentialRampToValueAtTime(0.001, at + duration);
        tone.connect(volume).connect(ctx.destination);
        tone.start(at);
        tone.stop(at + duration);
      }
    } catch {
      // The draft still works when the browser blocks audio.
    }
  }

  // Let long option lists scroll independently of the page.
  for (const list of form.querySelectorAll('.dd-list')) {
    list.setAttribute('data-lenis-prevent', '');
    list.addEventListener('focus', () => list.scrollIntoView({ block: 'nearest' }));
  }

  function updateFields() {
    for (const group of form.querySelectorAll('[data-intent]')) {
      const selected = !group.dataset.intent || group.dataset.intent === intent.value;
      group.hidden = !selected;
      for (const field of group.querySelectorAll('input, select, button')) field.disabled = !selected;
    }
    message.disabled = message.parentElement.hidden = !intent.value;
    message.placeholder = intent.selectedOptions[0]?.dataset.prompt ?? '';
  }

  const booking = new URLSearchParams(location.search).get('booking');
  if (['tessera', 'thor', 'astreia'].includes(booking)) {
    intent.value = 'Fly a payload';
    intent.dispatchEvent(new Event('change', { bubbles: true }));
  }
  updateFields();
  intent.addEventListener('change', updateFields);
  window.addEventListener('pageshow', updateFields, { signal });
  // Listen after the booking preset so a deep link opens silently.
  form.addEventListener('change', event => {
    if (event.target instanceof HTMLSelectElement) playClick();
  });

  form.addEventListener('invalid', event => {
    const field = event.target;
    const button = field.closest('.k3sel')?.querySelector('button');
    // The select provides validation, but only its visible trigger should receive focus.
    if (button) event.preventDefault();
    const target = button || field;
    target.setAttribute('aria-invalid', 'true');
    if (field !== form.querySelector(':invalid')) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
  }, true);

  function resetDraft(event) {
    const target = event.target.closest('.k3sel')?.querySelector('button') || event.target;
    target.removeAttribute('aria-invalid');
    target.classList.remove('err');
    draft.hidden = true;
    compose.removeAttribute('href');
    copyLabel.textContent = 'Copy message';
  }
  form.addEventListener('input', resetDraft);
  form.addEventListener('change', resetDraft);

  // GitHub Pages has no form backend. Keep the draft local until the visitor
  // explicitly opens their mail client. Do not claim delivery on this page.
  function body() {
    return Array.from(new FormData(form), ([label, value]) => label + ': ' + value).join('\r\n\r\n');
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    playClick();
    const subject = encodeURIComponent('Astreia — ' + intent.value);
    compose.href = 'mailto:contact@astreia.space?subject=' + subject + '&body=' + encodeURIComponent(body());
    draft.hidden = false;
    draft.focus();
    playDraftReady();
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(body());
      if (!signal.aborted) copyLabel.textContent = 'Message copied';
    } catch {
      if (!signal.aborted) copyLabel.textContent = 'Copy unavailable';
    }
  });
});
