import { gsap, ScrollTrigger, $, $$, RM, whenReady, lenis, homeNavTop, homeStart } from './motion.js';
import { initCountdown } from './countdown.js';

/* UTC */
{ const c = $('#kutc'); const t = () => c && (c.textContent = 'UTC ' + new Date().toISOString().slice(11, 19)); t(); setInterval(t, 1000); }

/* Pin only cards that fit below the fixed nav. The trigger measures the
   section's padding so the incoming card can stay in normal flow. */
const cards = [];
function watchCard(card, setup) {
  if (!card || RM) return;
  const section = card.parentElement;
  let pinned, trigger;
  cards.push({ card, update() {
    const fits = card.offsetHeight <= innerHeight - homeNavTop() + 2;
    if (fits === pinned) return false;
    pinned = fits;
    trigger?.kill();
    delete section.dataset.snap;
    trigger = setup(fits ? {
      trigger: section, pin: true, pinSpacing: true, refreshPriority: 1,
      start: () => 'top+=' + parseFloat(getComputedStyle(section).paddingTop) + ' ' + homeNavTop() + 'px',
      onRefresh: s => { section.dataset.snap = Math.round(s.start) + ',' + Math.round(s.end); }
    } : null);
    return true;
  } });
}

/* platform tabs */
{
  const b = $$('.kplist button'), im = $$('.kpimg img'), tx = $$('.kpi');
  const show = i => { if (!st) $('.kplist')?.style.setProperty('--p', b.length > 1 ? i / (b.length - 1) : 0); b.forEach((x, j) => x.classList.toggle('on', i === j)); im.forEach((x, j) => x.classList.toggle('on', i === j)); tx.forEach((x, j) => x.classList.toggle('on', i === j)); };
  const byId = id => { const i = b.findIndex(x => x.parentElement.id === id); if (i > -1) show(i); };
  $$('a[href="#thor"], a[href="#tessera"]').forEach(a => a.addEventListener('click', () => byId(a.getAttribute('href').slice(1))));
  /* the card holds still while the page scrolls: Tessera first, then Thor, both ways */
  let st = null;
  const card = $('#platform .kpin');
  watchCard(card, pin => {
    if (!pin) {
      st = null;
      return ScrollTrigger.create({ trigger: card, start: 'top 60%', end: 'bottom 60%', onUpdate: x => {
        show(Math.min(b.length - 1, Math.floor(x.progress * b.length)));
        $('.kplist').style.setProperty('--p', x.progress.toFixed(3));
      } });
    }
    st = ScrollTrigger.create({
      ...pin, end: () => '+=' + Math.round(innerHeight * .9 * (b.length - 1)),
      onUpdate: s => {
        show(Math.round(s.progress * (b.length - 1)));
        $('.kplist').style.setProperty('--p', s.progress.toFixed(3));
      }
    });
    return st;
  });
  const go = i => {
    if (st && st.end > st.start) lenis.scrollTo(st.start + (st.end - st.start) * i / Math.max(1, b.length - 1));
    show(i);
  };
  b.forEach((x, i) => { x.addEventListener('click', () => go(i)); });
}

/* the loop: pinned frame drives our real-time 3D (loop3d.js) through 7 steps, both ways */
{
  const loopEl = $('#loop'), steps = $$('.klstep'), bars = $$('.klbar i'), lis = $$('.klbar li'), num = $('#lnum');
  const PH = ['Ascent', 'Ascent', 'Ascent', 'Ascent', 'On station', 'Re-entry', 'Re-entry'];
  const VE = ['Thor', 'Thor', 'Thor', 'Thor', 'Tessera', 'Thor', 'Thor'];
  const PA = ['Loaded', 'Loaded', 'Ascending', 'Ascending', 'In experiment', 'Descending', 'Delivered'];
  const DA = ['Standby', 'Standby', 'Standby', 'Standby', 'Live', 'Blackout', 'Archived'];
  const set = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
  let cur = -1;
  const show = i => {
    if (i === cur) return; const prev = cur; cur = i;
    steps.forEach((st, j) => {
      if (j === i) { st.classList.add('on'); gsap.fromTo(st, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: RM ? 0 : .7, ease: 'expo.out', overwrite: true }); }
      else if (j === prev) gsap.to(st, { autoAlpha: 0, y: -14, duration: RM ? 0 : .3, overwrite: true, onComplete: () => st.classList.remove('on') });
      else { gsap.set(st, { autoAlpha: 0 }); st.classList.remove('on'); }
    });
    lis.forEach((li, j) => { li.classList.toggle('cur', j === i); li.classList.toggle('done', j < i); });
    if (num) num.textContent = String(i + 1).padStart(2, '0');
    set('#tPh', PH[i]); set('#tVe', VE[i]); set('#tPa', PA[i]); set('#tDa', DA[i]); $('#tDa')?.classList.toggle('hot', i === 4 || i === 5);
  };
  show(0);
  if (loopEl && $('#l3d')) { /* the 7-step 3D loop, kept for restore; the home now shows three moments */
    ScrollTrigger.create({
      trigger: '#loop .klf', start: () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return 'top ' + Math.round(n.getBoundingClientRect().height + fr * 2) + 'px'; }, end: () => '+=' + innerHeight * 5, pin: loopEl, pinSpacing: true, scrub: .6, anticipatePin: 1,
      onUpdate: s => { const t = Math.min(6.999, s.progress * 7); window.__loopT = t; window.__loop3d && window.__loop3d.set(t); show(Math.floor(t)); bars.forEach((b, j) => gsap.set(b, { scaleX: Math.max(0, Math.min(1, t - j)) })); }
    });
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); import('./loop3d.js'); } }, { rootMargin: '150% 0px' });
    io.observe(loopEl);
  }
}

/* moment: Thor crosses its frame with the scroll */
if (!RM) gsap.fromTo('.kmimg .thr', { xPercent: 30, yPercent: -50, rotation: -5 }, { xPercent: -25, yPercent: 60, rotation: 4, ease: 'none', scrollTrigger: { trigger: '.kmimg', start: 'top bottom', end: 'bottom top', scrub: .6 } });

/* faq: one open at a time */
$$('.kqi').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.kqi').forEach(o => o !== d && (o.open = false)); }));

/* menu: dropdowns (hover, focus, tap) and the active group */
{
  $$('.kdd > button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const d = b.parentElement, o = !d.classList.contains('open'); $$('.kdd').forEach(x => x.classList.remove('open')); d.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); }));
  document.addEventListener('click', () => $$('.kdd').forEach(x => x.classList.remove('open')));
  const groups = $$('.kdd'), KEY = { '#platform': 'products', '#mission': 'company', '#vision': 'company', '#team': 'company', '#updates': 'company' };
  ['#mission', '#loop', '#platform', '#evidence', '#work', '#vision', '#team', '#updates', '#join'].forEach(h => { const el = $(h); if (!el) return;
    ScrollTrigger.create({ trigger: el, start: 'top 45%', end: 'bottom 45%',
      onToggle: s => { if (!s.isActive) return; const k = KEY[h] || ''; groups.forEach(g => g.classList.toggle('on', g.dataset.nav === k)); } }); });
}
/* Recheck fit after layout changes. ResizeObserver watches the cards, not
   GSAP's spacers. Only a changed pin mode needs another trigger refresh. */
const settled = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })).then(() => document.fonts.ready);
settled.then(() => {
  let width = document.documentElement.clientWidth, timer;
  const measure = () => {
    let changed = width !== document.documentElement.clientWidth;
    width = document.documentElement.clientWidth;
    for (const item of cards) if (item.update()) changed = true;
    if (changed) {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      // Update the scroll limit before following links near the end of the page.
      lenis?.resize();
    }
  };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(measure, 120); };
  const observer = new ResizeObserver(schedule);
  observer.observe(document.documentElement);
  for (const { card } of cards) observer.observe(card);
  addEventListener('resize', schedule);
  measure();

  // Pin spacers change the positions of subsequent sections after the browser
  // has already followed the original fragment link.
  const alignSection = () => {
    const section = document.getElementById(location.hash.slice(1));
    if (!section?.matches('.khome section')) return;
    const target = homeStart(section);
    if (lenis) lenis.scrollTo(target, { immediate: true });
    else scrollTo(0, target);
  };
  whenReady(alignSection);
  addEventListener('hashchange', alignSection);
});

/* ?slots shows what each provisional image or figure is waiting for */
/* vision (renders): one module, two, a station. Advances every 6 s while visible; a tab click jumps there */
{
  const st = $('[data-kvis]');
  if (st) {
    const imgs = $$('.kvimg', st), lis = $$('.kasr li', st), cnt = $('[data-count]', st), DUR = 6000;
    let cur = 0, tid = 0, on = false;
    const go = i => {
      cur = (i + lis.length) % lis.length;
      imgs.forEach((im, k) => im.classList.toggle('on', k === cur));
      lis.forEach((li, k) => { li.classList.toggle('on', k === cur); li.style.setProperty('--sp', '0'); });
      if (cnt) cnt.textContent = imgs[cur].dataset.n;
      clearTimeout(tid);
      if (on) { const li = lis[cur]; li.style.setProperty('--dur', DUR + 'ms'); requestAnimationFrame(() => requestAnimationFrame(() => li.style.setProperty('--sp', '1'))); tid = setTimeout(() => go(cur + 1), DUR); }
    };
    lis.forEach((li, k) => $('button', li).addEventListener('click', () => go(k)));
    new IntersectionObserver(es => es.forEach(e => { on = e.isIntersecting; if (on) { imgs.forEach(im => { im.loading = 'eager'; }); go(cur); } else clearTimeout(tid); }), { threshold: .35 }).observe(st);
  }
}
/* vision: the station assembles on the plate, module by module, as you scroll (desktop pins it in the centre) */
{
  const st = $('[data-kasm]');
  if (st) {
    const inner = $('.kstin', st), mods = $$('.mw', st), hubs = $$('.hw', st), lis = $$('.kasr li', st), cnt = $('[data-count]', st);
    const cl = v => Math.max(0, Math.min(1, v)), sm = t => t * t * (3 - 2 * t), eo = t => 1 - Math.pow(1 - t, 3);
    /* when each module arrives: [start, end] in progress; hubs flash as their module docks */
    const W = [[0, .12], [.24, .40], [.50, .58], [.60, .68], [.70, .78], [.80, .88], [.89, .97]];
    const HUB = { kh1: 1, kh2: 2, kh3: 5 };
    const STG = [0, .24, .50, 1];
    let last = -1;
    const render = p => {
      p = Math.round(p * 1000) / 1000; if (p === last) return; last = p;
      let docked = 0;
      mods.forEach((m, i) => {
        const [a, b] = W[i], t = cl((p - a) / (b - a)), e = eo(t), dx = +m.dataset.dx, dy = +m.dataset.dy, x = +m.dataset.x, y = +m.dataset.y, r = +m.dataset.a, D = 520;
        m.setAttribute('transform', `translate(${(x + dx * D * (1 - e)).toFixed(1)} ${(y + dy * D * (1 - e)).toFixed(1)}) rotate(${r})`);
        m.style.opacity = i === 0 ? (.2 + .8 * e).toFixed(3) : Math.min(1, t * 3).toFixed(3);
        if (t >= 1) docked++;
      });
      hubs.forEach(h => {
        const i = HUB[h.dataset.h], [a, b] = W[i], t = cl((p - b + .02) / .06);
        h.style.opacity = t.toFixed(3);
        const f = $('.fl', h), k = cl((p - b + .01) / .08);
        f.setAttribute('r', (16 + 40 * k).toFixed(1)); f.style.opacity = (k > 0 && k < 1 ? (1 - k) * .9 : 0).toFixed(3);
      });
      cnt.textContent = String(Math.max(1, docked)).padStart(2, '0');
      const k = p < STG[1] ? 0 : p < STG[2] ? 1 : 2;
      lis.forEach((li, i) => { li.classList.toggle('on', i <= k); li.style.setProperty('--sp', i < k ? 1 : i > k ? 0 : cl((p - STG[i]) / (STG[i + 1] - STG[i])).toFixed(3)); });
    };
    render(RM ? 1 : 0);
    if (!RM) {
      gsap.matchMedia().add('(min-width:1101px) and (min-height:700px)', () => {
        const D = 100, HOLD = () => Math.round(innerHeight * 2);
        const top = () => { const nv = $('.knav'), fr = parseFloat(getComputedStyle(nv).top) || 14; return Math.round(nv.getBoundingClientRect().height + fr * 2); };
        const tl = gsap.timeline({ defaults: { ease: 'none' } }).fromTo(inner, { y: D }, { y: 0, ease: 'power1.out', duration: 2 * D }).to({}, { duration: HOLD() }).to(inner, { y: -D, ease: 'power1.in', duration: 2 * D });
        let hold = [0, 1];
        const tr = ScrollTrigger.create({ trigger: st, animation: tl, scrub: true, pin: st, pinSpacing: true, refreshPriority: 1, invalidateOnRefresh: true,
          start: () => `center ${Math.round((innerHeight + top()) / 2)}px`, end: () => '+=' + (HOLD() + 4 * D),
          onRefresh: () => { const L = HOLD() + 4 * D; hold = [2 * D / L, (2 * D + HOLD()) / L]; },
          onUpdate: x => render(cl((x.progress - hold[0]) / (hold[1] - hold[0]))) });
        return () => { tr.kill(); tl.kill(); gsap.set(inner, { y: 0 }); };
      });
      gsap.matchMedia().add('(max-width:1100px), (max-height:699px)', () => {
        const tr = ScrollTrigger.create({ trigger: st, start: 'top 75%', end: 'bottom 35%', scrub: .6, onUpdate: x => render(x.progress) });
        return () => tr.kill();
      });
    }
  }
}

if (/[?&]slots\b/.test(location.search)) document.documentElement.classList.add('slots');

/* the loop in line: the section holds while the whole mission plays on the scroll (glides in and out, no hard stop) */
{
  const svg = $('.kls.kfg'), card = $('#loop .kline');
  if (svg && card) {
    const route = $('#kRoute'), loopP = $('#kLoop'), prog = $('#kProg'), thor = $('#kThor'), link = $('#kLink'), latch = $('#kLatch');
    const chute = $('#kChute', svg), canopy = $('#kCanopy', svg), folds = $('#kFolds', svg);
    const bridle = $('#kBridle', svg), lines = $('#kLines', svg);
    const splashMarker = $('.nd [data-stage="3"]', card);
    const pulses = $$('.pulse', svg), rips = ['#kR1', '#kR2', '#kR3'].map(x => $(x)), steps = $$('.kl4 li');
    const H = { ph: $('#hPh'), t: $('#hT'), a: $('#hA'), v: $('#hV'), d: $('#hD') };
    const wrap = $('.klsw'), dv = k => wrap.dataset[k].split(' ').map(Number);
    const lerpN = (a, b, t) => a + (b - a) * t, heli = $('#kHeli'), cabEl = $('#kCab'), rotEl = $('#kRot');
    const CR = dv('cradle'), VB = svg.viewBox.baseVal, TP = dv('t'), DOCKX = +wrap.dataset.dock, LAB = dv('lab'), SPL = dv('splash'), IGN = dv('ign'), DISH = dv('dish');
    const cl = v => Math.max(0, Math.min(1, v)), sm = t => t * t * (3 - 2 * t);
    const pad = n => String(Math.floor(n)).padStart(2, '0');
    const met = h => h < 24 ? `T+ ${pad(h)}:${pad(h * 60 % 60)}:${pad(h * 3600 % 60)}` : `T+ ${pad(h / 24)}d ${pad(h % 24)}h`;
    /* paths sampled once: no SVG geometry queries while scrolling */
    const lut = (el, n) => { const L = el.getTotalLength(); return { L, n, P: Array.from({ length: n + 1 }, (_, i) => { const q = el.getPointAtLength(L * i / n); return [q.x, q.y]; }) }; };
    const at = (T, s) => { const f = cl(s / T.L) * T.n, i = Math.min(T.n - 1, Math.floor(f)), r = f - i, a = T.P[i], b = T.P[i + 1]; return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const RT = lut(route, 900), LP = lut(loopP, 1400), LK = lut(link, 120);
    const LT = RT.L, near = (T, x, y, from = 0) => { let best = 0, bd = 1e9; T.P.forEach((p, i) => { const s = T.L * i / T.n; if (s < from) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = s; } }); return best; };
    const SD = near(RT, DOCKX, RT.P[Math.floor(RT.n / 2)][1]), SLAB = near(LP, LAB[0], LAB[1], LT);
    /* nodes on the tubes light up as light passes */
    const J = $$('.nd .no', wrap.querySelector('.kbg')).map(c => near(LP, +c.getAttribute('cx'), +c.getAttribute('cy')));
    const attr = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; el.setAttribute(k, v); } };
    const css = (el, k, v) => { if (el['_s' + k] !== v) { el['_s' + k] = v; el.style[k] = v; } };
    const txt = (el, v) => { if (el && el._t !== v) { el._t = v; el.textContent = v; } };
    const tog = (el, c, on) => { if (el && el['_c' + c] !== on) { el['_c' + c] = on; el.classList.toggle(c, on); } };
    prog.style.strokeDasharray = `0 ${LT + 400}`;
    const T = { k: 1, ox: 0, oy: 0 };
    const mks = $$('.kmk', wrap), tip = $('.ktip', wrap);
    const fx = $('.kfx', wrap), g = fx.getContext('2d'); let dpr = 1;
    /* Marker coordinates are in the drawing, the card is in screen pixels. Keep a
       fixed band for it above the drawing when there isn't room beside a pin. */
    let compactPort = false;
    const klss = $$('.kls', wrap);
    const labels = $$('.cap text:not(.karman)', wrap);
    // Hide captions as a whole when the mobile camera pans past them.
    const measureLabels = () => {
      wrap.style.setProperty('--caption-size', Math.min(18, Math.max(10, 10 / T.k)) + 'px');
      labels.forEach(label => {
        label._half = label.getComputedTextLength() / 2;
        label._center = +label.getAttribute('x');
      });
    };
    let PAN = 0, PANM = false, band = 0, open = null, source = '', leaveTimer, phasePin = null;
    const placeTip = () => {
      if (!open) return;
      const limits = { kM3: 245 * T.k - 24, kM4: 206 * T.k };
      tip.style.maxWidth = !band && limits[open.id] ? limits[open.id] + 'px' : '';
      const w = tip.offsetWidth, h = tip.offsetHeight, gap = 24;
      let x, y;
      if (band) {
        x = (wrap.clientWidth - w) / 2;
        y = Math.max(0, (Math.min(band, 88) - h) / 2);
      } else {
        const above = open.id === 'kM4';
        x = above ? open._x - w + 55 * T.k : open._x + gap;
        y = above ? open._y - h - gap : open._y - h / 2;
        x = Math.max(0, Math.min(wrap.clientWidth - w, x));
        y = Math.max(0, Math.min(wrap.clientHeight - h, y));
      }
      tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    };
    const hide = () => {
      clearTimeout(leaveTimer);
      open?.setAttribute('aria-expanded', 'false');
      open = null; source = '';
      delete wrap.dataset.inspect;
      tip.setAttribute('aria-hidden', 'true');
      tip.classList.remove('on');
    };
    const show = (m, reason) => {
      clearTimeout(leaveTimer);
      const changed = open !== m;
      if (changed) open?.setAttribute('aria-expanded', 'false');
      open = m; source = reason;
      wrap.dataset.inspect = m.id;
      m.setAttribute('aria-expanded', 'true');
      $('small', tip).textContent = m.dataset.n || '';
      $('b', tip).textContent = m.dataset.t;
      $('span', tip).textContent = m.dataset.d;
      tip.setAttribute('aria-hidden', 'false');
      tip.classList.add('on');
      placeTip();
      if (changed && !RM) tip.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    };
    const placePins = () => {
      const W = wrap.clientWidth;
      mks.forEach(m => {
        const underPanel = compactPort && m.id === 'kM2';
        m._x = T.ox + (underPanel ? 694 : m.dataset.x) * T.k;
        m._y = T.oy + (underPanel ? 146 : m.dataset.y) * T.k;
        m.style.transform = `translate(${m._x.toFixed(1)}px,${m._y.toFixed(1)}px)`;
        m.hidden = m._x < 21 || m._x > W - 21;
      });
      labels.forEach(label => {
        const x = T.ox + label._center * T.k, half = label._half * T.k + 5;
        const visible = x >= half && x <= W - half;
        css(label, 'visibility', visible ? 'visible' : 'hidden');
      });
    };
    const layout = () => {
      const w = svg.clientWidth, h = svg.clientHeight;
      PANM = w > wrap.clientWidth + 2;
      if (!PANM) { PAN = 0; klss.forEach(x => { x.style.transform = ''; }); }
      band = parseFloat(getComputedStyle(wrap).paddingTop);
      T.k = Math.min(w / VB.width, h / VB.height);
      // Move the docking pin below the panel only if it cannot fit alongside.
      compactPort = wrap.clientWidth / 2 < (mks[1].dataset.x - DOCKX) * T.k + 22;
      wrap.toggleAttribute('data-compact-port', compactPort);
      T.ox = (PANM ? PAN : (wrap.clientWidth - w) / 2) + (w - VB.width * T.k) / 2 - VB.x * T.k;
      T.oy = (wrap.clientHeight + band - VB.height * T.k) / 2 - VB.y * T.k;
      measureLabels();
      placePins();
      placeTip();
      dpr = Math.min(devicePixelRatio || 1, 1.25);
      fx.width = Math.round(wrap.clientWidth * dpr); fx.height = Math.round(wrap.clientHeight * dpr);
      draw();
    };
    const leave = () => {
      if (source === 'hover') leaveTimer = setTimeout(() => phasePin ? show(phasePin, 'auto') : hide(), 160);
    };
    const dismiss = () => {
      phasePin = null;
      hide();
    };
    mks.forEach(m => {
      m.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse' && source !== 'click' && open !== m) show(m, 'hover');
        else clearTimeout(leaveTimer);
      });
      m.addEventListener('pointerleave', leave);
      m.addEventListener('click', () => {
        if (open === m && source !== 'hover') dismiss();
        else show(m, 'click');
      });
    });
    tip.addEventListener('pointerenter', () => clearTimeout(leaveTimer));
    tip.addEventListener('pointerleave', leave);
    document.addEventListener('keydown', e => {
      if (open && e.key === 'Escape') dismiss();
    });
    document.addEventListener('click', e => {
      if (open && !e.target.closest('.kmk, .ktip, .kl4')) dismiss();
    });
    /* light: canvas with additive blending */
    const sprite = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, c0); gr.addColorStop(.25, c1); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c; };
    const SO = sprite('rgba(255,190,140,1)', 'rgba(229,96,42,.45)'), SW = sprite('rgba(255,255,255,1)', 'rgba(255,220,190,.35)'), SM = sprite('rgba(229,96,42,.9)', 'rgba(185,68,110,.25)');
    const X = x => (T.ox + x * T.k) * dpr, Y = y => (T.oy + y * T.k) * dpr;
    const blob = (img, x, y, r, a) => { if (a <= .005) return; g.globalAlpha = Math.min(1, a); const R = r * T.k * dpr; g.drawImage(img, X(x) - R, Y(y) - R, R * 2, R * 2); };
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const HEAD = [255, 244, 230], MID = [255, 138, 61], TAIL = [185, 68, 110];
    const trail = (TT, s, len, w, a, hot = 0, wrapA = false) => { const M = 28; g.lineCap = 'round'; const S0 = s; let prev = at(TT, S0);
      for (let k = 1; k <= M; k++) { let ss = S0 - len * k / M; if (ss < 0) { if (!wrapA) break; ss += TT.L; } const q = at(TT, ss), t = k / M, c = t < .35 ? mix(HEAD, MID, t / .35) : mix(MID, TAIL, (t - .35) / .65);
        if (Math.hypot(q[0] - prev[0], q[1] - prev[1]) < 60) { g.globalAlpha = a * Math.pow(1 - t, 1.4); g.strokeStyle = `rgb(${hot ? mix(c, HEAD, hot * .5) : c})`; g.lineWidth = Math.max(.6, w * (1 - t * .6)) * T.k * dpr; g.beginPath(); g.moveTo(X(prev[0]), Y(prev[1])); g.lineTo(X(q[0]), Y(q[1])); g.stroke(); }
        prev = q; } };
    const S = { x: IGN[0], head: 0, comet: 0, heat: 0, live: 0, sp: 0, dock: 0, ign: 0 };
    const hullScale = .9, halfHull = 36 * hullScale;
    let now = 0;
    const panTo = () => {
      const W = wrap.clientWidth, w = svg.clientWidth, cx = T.ox + S.x * T.k;
      const goal = Math.max(W - w, Math.min(0, PAN + W / 2 - cx));
      // Reframe on a loop restart or step jump that would put Thor out of view.
      const offscreen = cx < halfHull * T.k || cx > W - halfHull * T.k;
      const d = (goal - PAN) * (RM || offscreen ? 1 : .07);
      if (Math.abs(d) < .05) return;
      PAN += d; T.ox += d; klss.forEach(x => { x.style.transform = `translate3d(${PAN.toFixed(1)}px,0,0)`; });
      placePins();
      if (open && open.hidden && source !== 'auto') hide();
    };
    const draw = () => {
      if (PANM) panTo();
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fx.width, fx.height); g.globalCompositeOperation = 'lighter';
      const t = now / 1000;
      blob(SM, TP[0], TP[1], 60, .22 * S.live * (.8 + .2 * Math.sin(t * 3)) + .15 * S.dock);
      blob(SO, TP[0], TP[1], 22, .35 * S.live + .25 * S.dock);
      blob(SO, DOCKX, 138, 19, .65 * S.dock);
      const pk = [];
      if (!RM) for (let i = 0; i < 3; i++) { const s = (t * 80 + i * LP.L / 3) % LP.L; pk.push(s); trail(LP, s, 70, 1.6, .7, 0, true); const q = at(LP, s); blob(SW, q[0], q[1], 5, .6); }
      const cs = S.comet ? Math.min(S.head, LT) : -1;
      J.forEach(d => { let a = 0; pk.forEach(s => { let dd = s - d; if (dd < -LP.L / 2) dd += LP.L; if (dd > -4 && dd < 40) a = Math.max(a, 1 - Math.max(0, dd) / 40); }); if (cs >= 0) { const dd = cs - d; if (dd > -4 && dd < 90) a = Math.max(a, 1.3 * (1 - Math.max(0, dd) / 90)); } if (a > 0) { const q = at(LP, d); blob(SO, q[0], q[1], 9, a * .9); } });
      if (S.comet) { trail(RT, S.head, 220, 2.6, S.comet, S.heat); const q = at(RT, S.head); blob(SO, q[0], q[1], 20 + 30 * S.heat, (.38 + .5 * S.heat) * S.comet); blob(SW, q[0], q[1], 4.5, .55 * S.comet); }
      if (S.ign) { blob(SO, IGN[0], IGN[1] - 4, 46, S.ign); blob(SW, IGN[0], IGN[1] - 4, 12, S.ign * .8); }
      if (S.live) for (let i = 0; i < 4; i++) { const u = (t * .5 + i / 4) % 1; if (u > (S.grow ?? 1)) continue; const q = at(LK, u * LK.L); blob(SO, q[0], q[1], 6, S.live * Math.sin(u * Math.PI)); blob(SW, q[0], q[1], 2.6, S.live * Math.sin(u * Math.PI)); }
      if (S.live) blob(SO, DISH[0], DISH[1], 18, .5 * S.live * (.7 + .3 * Math.sin(t * 6)));
      if (S.splash > 0 && S.splash < 1) blob(SO, SPL[0], SPL[1], 18, .22 * Math.sin(S.splash * Math.PI));
      if (rotEl && heli.style.opacity === '1') rotEl.setAttribute('transform', `translate(2 0) scale(${Math.cos(now / 38).toFixed(2)} 1) translate(-2 0)`);
      if (S.sp) { const s = LT + (SLAB - LT) * sm(S.sp); trail(LP, s, 120, 2.4, 1); const q = at(LP, s); blob(SO, q[0], q[1], 16, .7); blob(SW, q[0], q[1], 4, .8); if (S.sp > .9) blob(SO, LAB[0], LAB[1], 26, (S.sp - .9) * 8); }
      g.globalAlpha = 1;
    };
    layout(); new ResizeObserver(layout).observe(wrap);
    document.fonts.ready.then(() => { measureLabels(); placePins(); });
    // One clock in milliseconds drives the vehicle, cards and step connectors.
    const LIFT = 700, DOCK = 5400, RUN = 10200, HOME = 16000, END = 28500;
    const ALIGN = 6800, CONTACT = 8300, RELEASE = 17400;
    const DEPLOY = 19950, SPLASH = 22950, RECOVER = 23900, LAND = 27000;
    const dropDistance = 181;
    // Leave the tail clear of the launch marker while Thor waits for lift-off.
    const standby = halfHull + 15;
    // Thor's nose is at local x=36. Both risers leave the pack just ahead of
    // the payload bay, on the same side as the hatch in the recovery footage.
    const hullPoint = (x, y, degrees) => {
      const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return [hullScale * (x * c - y * s), hullScale * (x * s + y * c)];
    };
    const drawChute = (x, y, angle, age, inflate, collapse) => {
      const ease = (a, b) => sm(cl((age - a) / (b - a)));
      const extend = ease(0, 620);
      const swell = ease(570, 860) - ease(860, 1300);
      const [px, py] = hullPoint(10, 5.8, angle);
      const tilt = -38 * (1 - ease(0, 390)) + Math.sin(age / 340) * 4 * (1 - collapse);
      attr(chute, 'transform', `translate(${x + px} ${y + py}) rotate(${tilt})`);

      // The folded fabric streams out lengthwise before the skirt spreads.
      const span = (.04 + .06 * extend + .9 * inflate + .055 * swell) * (1 - .7 * collapse);
      const depth = (.02 + .98 * extend - .08 * swell) * (1 - .88 * collapse);
      const height = (102 * extend - 12 * inflate) * (1 - collapse) - 9 * collapse;
      const offset = collapse * 50;
      const folded = sm(cl((collapse - .58) / .4));
      attr(canopy, 'transform', `translate(${offset} ${-height}) scale(${span} ${depth})`);
      css(canopy, 'opacity', (1 - folded).toFixed(2));
      css(folds, 'opacity', folded.toFixed(2));
      if (folded) attr(folds, 'transform', `translate(${offset} ${-height}) scale(${span * 3.25} ${depth * 7})`);

      // Rotate the hatch endpoints back into the swinging canopy's frame.
      const [dx, dy] = hullPoint(4.2, -1.25, angle - tilt);
      const cord = rim => {
        const side = rim < 0 ? 1 : -1;
        const end = offset + rim * span;
        const slack = collapse * (1 - collapse) * 38;
        return `M${side * dx} ${side * dy}Q${(side * dx + end) / 2} ${(side * dy - height) / 2 + slack} ${end} ${-height}`;
      };
      attr(bridle, 'd', [-52, -15, 15, 52].map(cord).join(''));
      attr(lines, 'd', [-43, -30, 30, 43].map(cord).join(''));
      css(bridle, 'opacity', (1 - collapse).toFixed(2));
      css(lines, 'opacity', (inflate * (1 - collapse)).toFixed(2));
    };
    const starts = [0, DOCK, RUN, HOME, END];
    let raf = 0, elapsed = 0, last = 0, lastPhase = -1;
    let progress = 0, seekFrom = 0, seekStart = -Infinity;
    const set = time => {
      const fraction = (a, b) => cl((time - a) / (b - a));
      const phase = time < DOCK ? 0 : time < RUN ? 1 : time < HOME ? 2 : 3;
      const up = sm(fraction(LIFT, DOCK)), dk = fraction(DOCK, RUN), run = fraction(RUN, HOME);
      const back = fraction(RELEASE, DEPLOY), drop = fraction(DEPLOY, SPLASH);
      const spl = fraction(SPLASH, RECOVER), he = fraction(RECOVER, LAND), lab = fraction(LAND, END);
      const inflate = sm(fraction(DEPLOY + 340, DEPLOY + 1040)), collapse = sm(fraction(SPLASH + 40, RECOVER - 250));
      // Point the nose up at Tessera's lower port before closing the gap.
      const turn = sm(fraction(DOCK, ALIGN + 250)) - sm(fraction(HOME + 500, RELEASE));
      const coupled = sm(fraction(ALIGN + 250, CONTACT)) - sm(fraction(HOME, HOME + 550));
      const locked = sm(fraction(CONTACT - 80, CONTACT + 180)) - sm(fraction(HOME, HOME + 180));
      let head, alt, vel, h, ph, tx, ty;
      head = lerpN(standby, SD, sm(fraction(LIFT, ALIGN)));
      if (time < DOCK) { alt = 400 * Math.pow(up, .85); vel = 7.66 * up; h = .15 * up; ph = up > 0 ? 'Ascent' : 'Standby'; }
      else if (time < HOME) { alt = 400; vel = 7.66; h = .15 + 6 * dk + 24 * 21 * run; ph = run > 0 ? 'On station' : time < CONTACT ? 'Docking' : 'Docked'; }
      else {
        // Meet the opening canopy at flight speed, then ease into a slow final descent.
        const approach = back * back * (2 - back);
        const descent = .51 * (1 - (1 - drop) ** 7) + .49 * drop * (1.45 - .45 * drop);
        head = lerpN(SD, LT - dropDistance, approach) + dropDistance * descent;
        const bb = (head - SD) / (LT - SD);
        alt = 400 * Math.pow(1 - bb, 1.25); vel = Math.max(0, 7.66 * (1 - Math.pow(bb, 3)));
        h = 6.15 + 24 * 21 + 1.5 * bb;
        ph = time >= SPLASH ? 'Recovery' : time >= DEPLOY ? 'Descent' : back > .55 ? 'Re-entry' : 'Return';
      }
      const heat = back > .5 && back < .98 ? Math.sin(cl((back - .5) / .48) * Math.PI) : 0;
      const moving = (time > LIFT && time < ALIGN) || (time >= RELEASE && back < 1);
      const q = at(RT, head);
      tx = lerpN(q[0], DOCKX, turn);
      ty = q[1] + 16 * (turn - coupled);
      let rot = q[2] * 180 / Math.PI - 90 * turn;
      css(latch, 'opacity', locked.toFixed(2));
      const HV = SPL[1] - 133, fl = SPL[1] - 5;
      let hx = 1290, hy = 150, cab = 0, hOn = 0;
      const chuteVisible = time >= DEPLOY && time < RECOVER;
      css(splashMarker, 'opacity', (1 - sm(fraction(SPLASH - 950, SPLASH - 550)) + sm(fraction(RECOVER + 1400, RECOVER + 1650))).toFixed(2));
      css(chute, 'opacity', chuteVisible ? (sm(fraction(DEPLOY, DEPLOY + 100)) * (1 - sm(fraction(RECOVER - 240, RECOVER)))).toFixed(3) : '0');
      // Level out before extraction. Tension raises the nose, then the swing damps out.
      rot += 76 * sm(fraction(DEPLOY - 305, DEPLOY + 290));
      if (chuteVisible) {
        const age = time - DEPLOY;
        const swing = Math.sin((age - 520) / 225) * Math.exp(-Math.max(0, age - 900) / 1060);
        tx = SPL[0] + 4 * swing * inflate * (1 - collapse);
        rot += (21 + 8 * swing) * inflate - (7 + 8 * swing) * sm(fraction(SPLASH - 470, SPLASH + 320));
        if (time >= SPLASH) {
          const settle = cl(spl * 2.5);
          ty = fl - 4 * (1 - settle) ** 2 + 1.4 * Math.sin(spl * Math.PI * 3) * (1 - spl);
        }
        drawChute(tx, ty, rot, age, inflate, collapse);
      }
      if (time >= RECOVER) {
        const a = cl(he / .24), b2 = cl((he - .24) / .16), c = cl((he - .40) / .18), d = cl((he - .58) / .26), e = cl((he - .84) / .16);
        hOn = 1; hx = lerpN(1290, SPL[0], sm(a)); hy = lerpN(150, HV, sm(a)) + Math.sin(now / 420) * 1.2;
        rot = 180; tx = SPL[0]; ty = fl;
        if (b2 > 0) cab = (fl - 8 - hy) * sm(b2);
        if (c > 0) { ty = lerpN(fl, hy + 34, sm(c)); cab = ty - 8 - hy; }
        if (d > 0) { hx = lerpN(SPL[0], CR[0], sm(d)); tx = hx; ty = hy + 34; cab = 26; }
        if (e > 0) { hx = CR[0]; tx = CR[0]; ty = lerpN(hy + 34, CR[1], sm(e)); cab = ty - 8 - hy; }
        if (time >= LAND) { const x = sm(lab); hx = lerpN(CR[0], 1300, x); hy = lerpN(HV, 120, x); tx = CR[0]; ty = CR[1]; cab = Math.max(0, (CR[1] - 8 - HV) * (1 - x * 3)); }
      }
      S.x = tx;
      attr(thor, 'transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${hullScale})`);
      attr(heli, 'transform', `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`); css(heli, 'opacity', hOn ? '1' : '0');
      attr(cabEl, 'd', `M2 4 V${(4 + Math.max(0, cab)).toFixed(1)}`);
      css(prog, 'strokeDasharray', `${head.toFixed(1)} ${LT + 400}`);
      const suspended = sm(fraction(DEPLOY - 90, DEPLOY + 260)) - sm(fraction(RECOVER - 120, RECOVER + 320));
      css(prog, 'opacity', '1'); // the travelled path keeps its orange through the parachute descent
      Object.assign(S, { head, comet: moving ? 1 : 0, heat, live: run > 0 && run < 1 ? Math.min(1, Math.sin(run * Math.PI) * 3) : 0, sp: lab, splash: spl, dock: locked, ign: Math.sin(fraction(350, 1800) * Math.PI) });
      pulses.forEach((c, i) => { const k = run > 0 && run < 1 ? ((run * 5 + i * .5) % 1) : 0; attr(c, 'r', (28 + 42 * k).toFixed(1)); css(c, 'opacity', run > 0 && run < 1 ? ((1 - k) * .6).toFixed(2) : '0'); });
      // downlink: the line travels from Thor down to the ground station, then fades when the run ends
      { const on = run > 0 && run < 1, grow = sm(cl(run / .22)), out = 1 - sm(cl((run - .9) / .1));
        css(link, 'opacity', on ? out.toFixed(3) : '0'); S.grow = grow;
        // draw the line itself shorter (dash lengths are screen pixels with non-scaling strokes, so they fell short)
        if (!link.__seg) { const m = link.getAttribute('d').match(/M\s*([\d.]+)[ ,]([\d.]+)\s*V\s*([\d.]+)/); link.__seg = m ? m.slice(1).map(Number) : null; }
        if (link.__seg) { const [x0, y0, y1] = link.__seg; attr(link, 'd', `M${x0} ${y0}V${(y0 + (y1 - y0) * grow).toFixed(1)}`); } }
      rips.forEach((c, i) => { const k = cl(spl * 1.2 - i * .2 + he * 2); attr(c, 'r', (6 + 50 * Math.min(1, k)).toFixed(1)); css(c, 'opacity', time >= SPLASH && he < .5 ? ((1 - Math.min(1, k)) * .9).toFixed(2) : '0'); });
      txt(H.ph, ph); txt(H.t, met(h)); txt(H.a, `${Math.round(alt)} km`); txt(H.v, `${vel.toFixed(2)} km/s`);
      if (phase !== lastPhase) {
        lastPhase = phase;
        card.dataset.st = phase;
        steps.forEach((li, i) => {
          tog(li, 'cur', i === phase);
          tog(li, 'done', i < phase);
          tog(mks[i], 'on', i === phase);
          $('button', li).setAttribute('aria-current', i === phase ? 'step' : 'false');
        });
        phasePin = mks[phase];
        show(phasePin, 'auto');
      }
      // Ease each line into the next circle. Interpolate a manual jump as well.
      const target = Math.min(steps.length - 1, phase + sm(fraction(starts[phase], starts[phase + 1])));
      progress = lerpN(seekFrom, target, sm(cl((now - seekStart) / 480)));
      steps.forEach((li, i) => {
        const fill = cl(progress - i).toFixed(4);
        if (li._fill !== fill) { li._fill = fill; li.style.setProperty('--sp', fill); }
      });
      if (RM || !raf) draw();
    };
    const tick = ts => {
      const delta = Math.min(64, ts - (last || ts));
      now += delta;
      if (!open || source === 'auto') {
        elapsed = (elapsed + delta) % END;
        set(elapsed);
      }
      last = ts; draw(); raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
    // With reduced motion, each button selects a representative still.
    const stills = [2350, CONTACT + 750, RUN + 2900, SPLASH - 1300];
    steps.forEach((li, i) => {
      $('button', li).addEventListener('click', () => {
        lastPhase = -1;
        // A replay starts at its own node. Only fill intervening lines when advancing.
        seekFrom = Math.min(progress, i);
        seekStart = RM ? -Infinity : now;
        elapsed = RM ? stills[i] : starts[i];
        set(elapsed);
      });
    });
    set(RM ? stills[2] : 0);
    if (!RM) new IntersectionObserver(([e]) => { e.isIntersecting ? start() : stop(); }, { threshold: .15 }).observe(card);
    const restart = () => {
      if (!open || source === 'auto') { elapsed = 0; lastPhase = -1; seekStart = -Infinity; }
    };
    watchCard(card, pin => pin && ScrollTrigger.create({
      ...pin, onEnter: restart, onEnterBack: restart,
      end: () => '+=' + Math.round(innerHeight * (innerWidth < 1101 || innerHeight < 700 ? .3 : .35))
    }));
  }
}

/* Mission 1 */
{
  const root = document.querySelector('.kcd');
  if (root) {
    initCountdown(root);
    const line = document.querySelector('.knx-line');
    if (line) {
      const A = Date.parse(line.dataset.from), B = Date.parse(line.dataset.to);
      line.style.setProperty('--f', Math.max(0, Math.min(1, (Date.now() - A) / (B - A))).toFixed(4));
      line.querySelectorAll('.knx-yrs span:not(.knx-m1)').forEach(s => { const y = Date.parse(s.textContent + '-01-01T00:00:00Z'); s.style.left = (((y - A) / (B - A)) * 100).toFixed(2) + '%'; });
    }
  }
}


/* Why orbit: three advantages as tabs; hover (fine pointers), click or arrow keys switch the picture and the text */
{
  const box = document.querySelector('#evidence .kwb');
  if (box) {
    const tabs = [...box.querySelectorAll('[role=tab]')];
    const set = (i, focus) => {
      box.querySelectorAll('[data-wi]').forEach(el => { const on = +el.dataset.wi === i; if (el.getAttribute('role') === 'tab') { el.setAttribute('aria-selected', on); el.tabIndex = on ? 0 : -1; } else if (el.getAttribute('role') === 'tabpanel') { el.hidden = !on; el.classList.toggle('on', on); } else el.classList.toggle('on', on); });
      if (focus) tabs[i].focus();
    };
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => set(i));
      if (fine) t.addEventListener('mouseenter', () => set(i));
      t.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); set((i + k + tabs.length) % tabs.length, true); } else if (e.key === 'Home') { e.preventDefault(); set(0, true); } else if (e.key === 'End') { e.preventDefault(); set(tabs.length - 1, true); } });
    });
  }
}
