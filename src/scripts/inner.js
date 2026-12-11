/* Inner pages · menus, reveals, product tour, contact form structure, UTC clock. No sending: the form is a preview. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* menus (V2 .dd, V3 .kdd), V2 burger, V2 nav solid */
['.dd', '.kdd'].forEach(sel => {
  $$(`${sel} > button`).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const d = b.parentElement, o = !d.classList.contains('open'); $$(sel).forEach(x => x.classList.remove('open')); d.classList.toggle('open', o); }));
  document.addEventListener('click', () => $$(sel).forEach(x => x.classList.remove('open')));
});
const burger = $('.burger'), mnav = $('#mnav');
burger?.addEventListener('click', () => { const o = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', String(o)); mnav?.classList.toggle('on', o); });
const nav = $('#nav.nav');
if (nav && !nav.classList.contains('dark')) { const solid = () => nav.classList.toggle('solid', scrollY > 20 || true); solid(); }

/* reveals, both directions */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) e.target.classList.add('in');
  else if (e.boundingClientRect.top > 0) e.target.classList.remove('in');
}), { rootMargin: '0px 0px -8% 0px' });
$$('[data-ip]').forEach(el => io.observe(el));

/* product tour: each part swaps the view */
$$('[data-tour]').forEach(t => {
  const view = $('[data-view]', t), first = view?.getAttribute('src');
  $$('[data-part]', t).forEach(b => b.addEventListener('click', () => {
    const li = b.parentElement, on = !li.classList.contains('on');
    $$('.ip-parts li', t).forEach(x => { x.classList.remove('on'); $('button', x).setAttribute('aria-expanded', 'false'); });
    li.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on));
    const src = on ? b.dataset.src : first;
    if (view && view.getAttribute('src') !== src) { view.classList.add('swap'); setTimeout(() => { view.src = src; view.onload = () => view.classList.remove('swap'); }, 180); }
  }));
});

/* contact: the intent picks its fields; the message appears once an intent is chosen */
const form = $('[data-ipform]');
if (form) {
  const intent = $('#cf-intent', form), msg = $('[data-msg]', form);
  const show = () => {
    const v = intent.value;
    $$('.ip-branch', form).forEach(b => { const on = b.dataset.intent === v; b.hidden = !on; $$('input,select', b).forEach(i => { i.disabled = !on; }); });
    msg.hidden = !v;
  };
  intent.addEventListener('change', show);
  const q = new URLSearchParams(location.search).get('booking');
  if (q === 'tessera' || q === 'thor' || q === 'astreia') { intent.value = 'Fly a payload'; }
  show();
  form.addEventListener('submit', e => e.preventDefault());
}

/* footer UTC clock */
const clocks = [$('#futc'), $('#kutc')].filter(Boolean);
if (clocks.length) { const tick = () => { const t = new Date().toISOString().slice(11, 19); clocks.forEach(c => { c.textContent = c.id === 'kutc' ? `UTC ${t}` : t; }); }; tick(); setInterval(tick, 1000); }

/* V3 product tour: one part is always shown; the view, name and description follow it */
$$('[data-k3tour]').forEach(t => {
  const view = $('[data-view]', t), pt = $('[data-pt]', t), pd = $('[data-pdesc]', t), pn = $('[data-pn]', t), bs = $$('[data-part]', t);
  const total = String(bs.length).padStart(2, '0');
  bs.forEach((b, i) => b.addEventListener('click', () => {
    if (b.classList.contains('on')) return;
    bs.forEach(x => x.classList.toggle('on', x === b));
    const name = b.lastChild.textContent.trim();
    if (pt) pt.textContent = name; if (pd) pd.textContent = b.dataset.desc; if (pn) pn.textContent = `${String(i + 1).padStart(2, '0')} / ${total}`;
    if (view) { view.classList.add('swap'); setTimeout(() => { view.src = b.dataset.src; view.alt = name; const done = () => view.classList.remove('swap'); view.complete ? done() : (view.onload = done); }, 200); }
  }));
});
