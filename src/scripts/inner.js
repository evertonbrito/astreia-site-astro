import { $, $$ } from './motion.js';
import { onPage } from './page.js';

onPage(signal => {
  if ($('main.ip')) return initLegacy(signal);
  if (!$('main.k3')) return;

  const viewer = $('[data-kx3]');
  if (viewer) {
    // Fetch the tour in parallel, but keep WebGL setup out of the hero reveal.
    const reveal = $('main h1')?.getAnimations().find(a => a.id === 'page-entry');
    import('./xp3d.js').then(async ({ initProductTour }) => {
      if (reveal) await reveal.finished.catch(() => {});
      if (!signal.aborted) initProductTour(viewer, signal);
    }).catch(error => {
      if (signal.aborted) return;
      viewer.remove();
      console.warn('Using static product tour', error);
    });
  }
  initTours(signal);
  initDropdowns(signal);
});

// A new choice or navigation supersedes the pending image/description change.
function delayedSwap(signal) {
  let timer;
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  return (update, delay) => {
    clearTimeout(timer);
    timer = setTimeout(update, delay);
  };
}

function imageSwap(view, signal, delay) {
  const swap = delayedSwap(signal);
  return (src, alt) => {
    if (!view || (view.getAttribute('src') === src && !view.classList.contains('swap'))) return;
    view.classList.add('swap');
    swap(() => {
      if (alt) view.alt = alt;
      view.src = src;
      const done = () => view.classList.remove('swap');
      if (view.complete) done();
      else view.addEventListener('load', done, { once: true, signal });
    }, delay);
  };
}

function initLegacy(signal) {
  /* V2 menus. The V3 header handles its own disclosures. */
  $$('.dd > button').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    const d = b.parentElement, open = !d.classList.contains('open');
    $$('.dd.open').forEach(x => x.classList.remove('open'));
    d.classList.toggle('open', open);
  }));
  document.addEventListener('click', () => $$('.dd.open').forEach(x => x.classList.remove('open')), { signal });
  const burger = $('.burger'), mnav = $('#mnav');
  burger?.addEventListener('click', () => { const o = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', String(o)); mnav?.classList.toggle('on', o); });
  const nav = $('#nav.nav');
  if (nav && !nav.classList.contains('dark')) { const solid = () => nav.classList.toggle('solid', scrollY > 20 || true); solid(); }

  /* product tour: each part swaps the view */
  $$('[data-tour]').forEach(t => {
    const view = $('[data-view]', t), first = view?.getAttribute('src');
    const swap = imageSwap(view, signal, 180);
    $$('[data-part]', t).forEach(b => b.addEventListener('click', () => {
      const li = b.parentElement, on = !li.classList.contains('on');
      $$('.ip-parts li', t).forEach(x => { x.classList.remove('on'); $('button', x).setAttribute('aria-expanded', 'false'); });
      li.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on));
      swap(on ? b.dataset.src : first);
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

  /* Earlier site versions still show the footer clock. */
  const clock = $('#futc');
  if (clock) {
    const tick = () => { clock.textContent = new Date().toISOString().slice(11, 19); };
    tick();
    const timer = setInterval(tick, 1000);
    signal.addEventListener('abort', () => clearInterval(timer), { once: true });
  }
}

function initTours(signal) {
  /* V3 product tour: one part is always shown; the view, name and description follow it */
  $$('[data-k3tour]').forEach(t => {
    const swap = imageSwap($('[data-view]', t), signal, 200);
    const pt = $('[data-pt]', t), pd = $('[data-pdesc]', t), pn = $('[data-pn]', t), bs = $$('[data-part]', t);
    const total = String(bs.length).padStart(2, '0');
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (b.classList.contains('on')) return;
      bs.forEach(x => x.classList.toggle('on', x === b));
      const name = b.lastChild.textContent.trim();
      if (pt) pt.textContent = name; if (pd) pd.textContent = b.dataset.desc; if (pn) pn.textContent = `${String(i + 1).padStart(2, '0')} / ${total}`;
      swap(b.dataset.src, name);
    }));
  });

  /* V3 exploded view: shows assembled, opens once when it comes into view; a part (list or tag) isolates it, a second click returns to all */
  $$('[data-kxp]').forEach(x => {
    const swap = delayedSwap(signal);
    const imgs = $$('[data-xk]', x), list = $$('.kxp-list [data-xpk]', x), desc = $('[data-xdesc]', x);
    const marks = $$('[data-xl],[data-xd],[data-xt]', x);
    let cur = '';
    const show = k => imgs.forEach(im => im.classList.toggle('on', im.dataset.xk === k));
    const pick = k => {
      cur = cur === k ? '' : k;
      show(cur || 'all'); x.classList.add('open'); x.classList.toggle('sel', !!cur);
      list.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.xpk === cur)));
      marks.forEach(m => m.classList.toggle('on', (m.dataset.xl || m.dataset.xd || m.dataset.xt) === cur));
      if (!desc) return;
      desc.classList.add('swap');
      swap(() => {
        const b = list.find(b => b.dataset.xpk === cur);
        desc.textContent = b ? b.dataset.desc : desc.dataset.intro;
        desc.classList.remove('swap');
      }, 200);
    };
    list.forEach(b => b.addEventListener('click', () => pick(b.dataset.xpk)));
    $$('[data-xt]', x).forEach(b => b.addEventListener('click', () => pick(b.dataset.xt)));
    const open = () => { if (x.classList.contains('open')) return; imgs.forEach(im => { im.loading = 'eager'; }); show('all'); x.classList.add('open'); };
    if ('IntersectionObserver' in window) {
      let timer;
      const io = new IntersectionObserver(entries => {
        if (signal.aborted || !entries.some(e => e.isIntersecting)) return;
        timer = setTimeout(open, 600);
        io.disconnect();
      }, { threshold: .45 });
      io.observe(x);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        io.disconnect();
      }, { once: true });
    } else open();
  });
}

function initDropdowns(signal) {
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
    let frame;
    const open = () => {
      if (!list.hidden) return;
      list.hidden = false;
      w.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      hi(Math.max(0, items.findIndex(li => li.dataset.v === s.value)));
      frame = requestAnimationFrame(() => list.classList.add('in'));
      list.focus({ preventScroll: true });
    };
    const close = (focus = true) => {
      if (list.hidden) return;
      cancelAnimationFrame(frame);
      list.classList.remove('in');
      w.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      list.hidden = true;
      if (focus) btn.focus({ preventScroll: true });
    };
    const pick = (i) => { s.value = items[i].dataset.v; s.dispatchEvent(new Event('change', { bubbles: true })); btn.classList.remove('err'); paint(); close(); };
    btn.addEventListener('click', (e) => { e.preventDefault(); list.hidden ? open() : close(); });
    btn.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); } });
    list.addEventListener('click', (e) => { e.preventDefault(); const li = e.target.closest('li'); if (li) pick(items.indexOf(li)); });
    list.addEventListener('mousemove', (e) => { const li = e.target.closest('li'); if (li && items.indexOf(li) !== act) hi(items.indexOf(li)); });
    let typed = '', tt = 0;
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      clearTimeout(tt);
    }, { once: true });
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); hi(act + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); hi(act - 1); }
      else if (e.key === 'Home') { e.preventDefault(); hi(0); } else if (e.key === 'End') { e.preventDefault(); hi(items.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(act); } else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') close(false);
      else if (e.key.length === 1) { clearTimeout(tt); typed += e.key.toLowerCase(); tt = setTimeout(() => { typed = ''; }, 600); const i = items.findIndex((li) => li.textContent.slice(2).trim().toLowerCase().startsWith(typed)); if (i >= 0) hi(i); }
    });
    list.addEventListener('focusout', (e) => { if (!w.contains(e.relatedTarget)) close(false); });
    document.addEventListener('pointerdown', (e) => { if (!w.contains(e.target)) close(false); }, { signal });
    s.addEventListener('invalid', () => { btn.classList.add('err'); });
    s.addEventListener('change', paint);
    paint();
  });
}
