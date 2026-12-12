import './motion.js';
/* product pages: the 3D viewer loads on its own, only where it is used */
if (document.querySelector('[data-kx3]')) import('./xp3d.js');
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

/* reveals: handled by motion.js, the same scroll-tied reveal as the home */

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
  if ((q === 'tessera' || q === 'thor' || q === 'astreia') && [...intent.options].some(o => o.value === 'Fly a payload')) { intent.value = 'Fly a payload'; }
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

/* V3 exploded view: shows assembled, opens once when it comes into view; a part (list or tag) isolates it, a second click returns to all */
$$('[data-kxp]').forEach(x => {
  const imgs = $$('[data-xk]', x), list = $$('.kxp-list [data-xpk]', x), desc = $('[data-xdesc]', x);
  const marks = $$('[data-xl],[data-xd],[data-xt]', x);
  let cur = '';
  const show = k => imgs.forEach(im => im.classList.toggle('on', im.dataset.xk === k));
  const pick = k => {
    cur = cur === k ? '' : k;
    show(cur || 'all'); x.classList.add('open'); x.classList.toggle('sel', !!cur);
    list.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.xpk === cur)));
    marks.forEach(m => m.classList.toggle('on', (m.dataset.xl || m.dataset.xd || m.dataset.xt) === cur));
    if (desc) { desc.classList.add('swap'); setTimeout(() => { const b = list.find(b => b.dataset.xpk === cur); desc.textContent = b ? b.dataset.desc : desc.dataset.intro; desc.classList.remove('swap'); }, 200); }
  };
  list.forEach(b => b.addEventListener('click', () => pick(b.dataset.xpk)));
  $$('[data-xt]', x).forEach(b => b.addEventListener('click', () => pick(b.dataset.xt)));
  const open = () => { if (x.classList.contains('open')) return; imgs.forEach(im => { im.loading = 'eager'; }); show('all'); x.classList.add('open'); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setTimeout(open, 600); io.disconnect(); } }), { threshold: .45 }); io.observe(x); } else open();
});

/* custom dropdown (V3 inner pages): replaces the native list, keeps the select for the form and validation */
document.querySelectorAll('.k3sel').forEach((w) => {
  const s = w.querySelector('select'); if (!s || w.dataset.dd) return; w.dataset.dd = '1';
  w.classList.add('dd');
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn'; btn.id = s.id + '-btn';
  btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
  const val = document.createElement('span'); val.className = 'dd-val'; btn.append(val);
  const list = document.createElement('ul'); list.className = 'dd-list'; list.setAttribute('role', 'listbox'); list.tabIndex = -1; list.hidden = true;
  const opts = [...s.options].filter((o) => o.value !== '');
  opts.forEach((o, i) => { const li = document.createElement('li'); li.setAttribute('role', 'option'); li.dataset.v = o.value; li.id = s.id + '-o' + i;
    li.innerHTML = '<i>' + String(i + 1).padStart(2, '0') + '</i><span></span><b></b>'; li.querySelector('span').textContent = o.textContent; list.append(li); });
  s.classList.add('dd-native'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
  w.prepend(btn); w.append(list);
  const lab = w.closest('label'); if (lab) lab.setAttribute('for', btn.id);
  const items = [...list.children]; let act = -1;
  const paint = () => { const o = s.selectedOptions[0]; const has = o && o.value !== ''; val.textContent = has ? o.textContent : (s.options[0] ? s.options[0].textContent : ''); btn.classList.toggle('ph', !has);
    items.forEach((li) => li.setAttribute('aria-selected', li.dataset.v === s.value ? 'true' : 'false')); };
  const hi = (i) => { act = Math.max(0, Math.min(items.length - 1, i)); items.forEach((li, j) => li.classList.toggle('on', j === act)); list.setAttribute('aria-activedescendant', items[act].id); items[act].scrollIntoView({ block: 'nearest' }); };
  const open = () => { if (!list.hidden) return; list.hidden = false; w.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); hi(Math.max(0, items.findIndex((li) => li.dataset.v === s.value))); requestAnimationFrame(() => list.classList.add('in')); list.focus({ preventScroll: true }); };
  const close = (focus = true) => { if (list.hidden) return; list.classList.remove('in'); w.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); list.hidden = true; if (focus) btn.focus({ preventScroll: true }); };
  const pick = (i) => { s.value = items[i].dataset.v; s.dispatchEvent(new Event('change', { bubbles: true })); btn.classList.remove('err'); paint(); close(); };
  btn.addEventListener('click', (e) => { e.preventDefault(); list.hidden ? open() : close(); });
  btn.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); } });
  list.addEventListener('click', (e) => { e.preventDefault(); const li = e.target.closest('li'); if (li) pick(items.indexOf(li)); });
  list.addEventListener('mousemove', (e) => { const li = e.target.closest('li'); if (li && items.indexOf(li) !== act) hi(items.indexOf(li)); });
  let typed = '', tt = 0;
  list.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); hi(act + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); hi(act - 1); }
    else if (e.key === 'Home') { e.preventDefault(); hi(0); } else if (e.key === 'End') { e.preventDefault(); hi(items.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(act); } else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') close(false);
    else if (e.key.length === 1) { clearTimeout(tt); typed += e.key.toLowerCase(); tt = setTimeout(() => { typed = ''; }, 600); const i = items.findIndex((li) => li.textContent.slice(2).trim().toLowerCase().startsWith(typed)); if (i >= 0) hi(i); }
  });
  list.addEventListener('focusout', (e) => { if (!w.contains(e.relatedTarget)) close(false); });
  document.addEventListener('pointerdown', (e) => { if (!w.contains(e.target)) close(false); });
  s.addEventListener('invalid', () => { btn.classList.add('err'); });
  s.addEventListener('change', paint);
  paint();
});
