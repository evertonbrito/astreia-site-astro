// Use the shared V3 listboxes and their keyboard controls.
import './inner.js';

const form = document.getElementById('contactForm');
const intent = form.querySelector('#contact-intent');
const message = form.querySelector('#contact-message');
const draft = form.querySelector('.contact-draft');
const compose = draft.querySelector('[data-compose]');
const copy = draft.querySelector('[data-copy]');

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
}

const booking = new URLSearchParams(location.search).get('booking');
if (['tessera', 'thor', 'astreia'].includes(booking)) {
  intent.value = 'Fly a payload';
  intent.dispatchEvent(new Event('change', { bubbles: true }));
}
updateFields();
intent.addEventListener('change', updateFields);
window.addEventListener('pageshow', updateFields);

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
  copy.textContent = 'Copy message';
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
  const subject = encodeURIComponent('Astreia — ' + intent.value);
  compose.href = 'mailto:contact@astreia.space?subject=' + subject + '&body=' + encodeURIComponent(body());
  draft.hidden = false;
  draft.focus();
});
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(body());
    copy.textContent = 'Message copied';
  } catch {
    copy.textContent = 'Copy unavailable';
  }
});
