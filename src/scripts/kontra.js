import { gsap, ScrollTrigger, $, $$, RM, whenReady, lenis } from './motion.js';

/* UTC */
{ const c = $('#kutc'); const t = () => c && (c.textContent = 'UTC ' + new Date().toISOString().slice(11, 19)); t(); setInterval(t, 1000); }

/* platform tabs */
{
  const b = $$('.kplist button'), im = $$('.kpimg img'), tx = $$('.kpi');
  const show = i => { if (!st) $('.kplist')?.style.setProperty('--p', b.length > 1 ? i / (b.length - 1) : 0); b.forEach((x, j) => x.classList.toggle('on', i === j)); im.forEach((x, j) => x.classList.toggle('on', i === j)); tx.forEach((x, j) => x.classList.toggle('on', i === j)); };
  const byId = id => { const i = b.findIndex(x => x.parentElement.id === id); if (i > -1) show(i); };
  $$('a[href="#thor"], a[href="#tessera"]').forEach(a => a.addEventListener('click', () => byId(a.getAttribute('href').slice(1))));
  /* the card holds still while the page scrolls: Tessera first, then Thor, both ways */
  let st = null;
  const card = $('#platform .kpin');
  /* no hard stop: the card is caught D px early, glides to rest over 2D of scroll (its speed falls from the page's to zero),
     holds while Tessera hands over to Thor, then picks the page's speed back up over 2D before it lets go */
  const D = 120;
  let hold = [0, 1];
  const navTop = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
  const fits = () => card.offsetHeight <= innerHeight - navTop() + 2; /* the card may run to the screen's bottom margin */
  /* phones and tablets: when the card does not fit the screen it is not pinned, the tabs follow the scroll instead */
  /* measured once fonts and images are in, so the fit test sees the card's real height */
  const settled = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })).then(() => document.fonts && document.fonts.ready);
  if (card && !RM) settled.then(() => { gsap.matchMedia().add('(max-width:1100px), (max-height:699px)', () => {
    if (fits()) return pinPlatform();
    const tr = ScrollTrigger.create({ trigger: card, start: 'top 60%', end: 'bottom 60%', onUpdate: x => { show(Math.min(b.length - 1, Math.floor(x.progress * b.length))); $('.kplist')?.style.setProperty('--p', x.progress.toFixed(3)); } });
    return () => tr.kill();
  }); ScrollTrigger.sort(); ScrollTrigger.refresh(); });
  function pinPlatform() {
    const D = innerWidth < 701 ? 50 : 120; /* phones: a shorter glide, the card settles almost at once */
    const top = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
    const H = () => Math.round(innerHeight * .9 * (b.length - 1));
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
      .fromTo(card, { y: D }, { y: 0, ease: 'power1.out', duration: 2 * D })
      .to({}, { duration: H() })
      .to(card, { y: -D, ease: 'power1.in', duration: 2 * D });
    st = ScrollTrigger.create({
      trigger: '#platform', animation: tl, scrub: true, invalidateOnRefresh: true,
      start: () => 'top+=' + Math.round(parseFloat(getComputedStyle($('#platform')).paddingTop)) + ' ' + top() + 'px', /* section padding, not the card box: the card is still scaling in when this is measured */
      end: () => '+=' + (H() + 4 * D), pin: '#platform', pinSpacing: true, refreshPriority: 1,
      onRefresh: s => { const L = H() + 4 * D; hold = [2 * D / L, (2 * D + H()) / L]; },
      onUpdate: s => { const p = Math.max(0, Math.min(1, (s.progress - hold[0]) / (hold[1] - hold[0]))); show(Math.min(b.length - 1, Math.round(p * (b.length - 1)))); $('.kplist').style.setProperty('--p', p.toFixed(3)); }
    });
    return () => { st && st.kill(); st = null; gsap.set(card, { y: 0 }); };
  }
  if (card && !RM) gsap.matchMedia().add('(min-width:1101px) and (min-height:700px)', pinPlatform);
  const go = i => { if (st && st.end > st.start) { const f = hold[0] + (hold[1] - hold[0]) * (i / Math.max(1, b.length - 1)), y = st.start + (st.end - st.start) * f; lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); } show(i); };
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
/* pins first (priority 1, in page order), then everything below them, so reveals fire where they really are */
const resort = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
addEventListener('load', resort); document.fonts && document.fonts.ready.then(resort);

/* the preloader hides the scrollbar; when it comes back the page gets narrower, so pinned frames measure again */
{ let cw = document.documentElement.clientWidth, tid;
  new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w === cw) return; cw = w; clearTimeout(tid); tid = setTimeout(() => ScrollTrigger.refresh(), 120); }).observe(document.documentElement); }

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
    const route = $('#kRoute'), loopP = $('#kLoop'), prog = $('#kProg'), thor = $('#kThor'), link = $('#kLink');
    const pulses = $$('.pulse', svg), rips = ['#kR1', '#kR2', '#kR3'].map(x => $(x)), steps = $$('.kl4 li');
    const H = { ph: $('#hPh'), t: $('#hT'), a: $('#hA'), v: $('#hV'), d: $('#hD') };
    const wrap = $('.klsw'), dv = k => wrap.dataset[k].split(' ').map(Number);
    const lerpN = (a, b, t) => a + (b - a) * t, heli = $('#kHeli'), cabEl = $('#kCab'), rotEl = $('#kRot');
    const CR = dv('cradle'), VB = dv('vb'), TP = dv('t'), DOCKX = +wrap.dataset.dock, LAB = dv('lab'), SPL = dv('splash'), IGN = dv('ign'), DISH = dv('dish');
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
    /* phones: the schematic is drawn taller than the frame is wide, and the view pans to keep Thor in the middle */
    let PAN = 0, PANM = false; const klss = $$('.kls', wrap);
    const layout = () => { const w = svg.clientWidth, h = svg.clientHeight; PANM = w > wrap.clientWidth + 2; if (!PANM) { PAN = 0; klss.forEach(x => { x.style.transform = ''; }); }
      T.k = Math.min(w / VB[2], h / VB[3]); T.ox = (PANM ? PAN : (wrap.clientWidth - w) / 2) + (w - VB[2] * T.k) / 2 - VB[0] * T.k; T.oy = (svg.getBoundingClientRect().top - wrap.getBoundingClientRect().top) + (h - VB[3] * T.k) / 2 - VB[1] * T.k; /* the schematic can sit centred in a taller frame (phones) */
      mks.forEach(m => { m._x = T.ox + m.dataset.x * T.k; m._y = T.oy + m.dataset.y * T.k; m.style.transform = `translate(${m._x.toFixed(1)}px,${m._y.toFixed(1)}px)`; m.hidden = m._x < 12 || m._x > wrap.clientWidth - 12; });
      dpr = Math.min(devicePixelRatio || 1, 1.25); fx.width = Math.round(wrap.clientWidth * dpr); fx.height = Math.round(wrap.clientHeight * dpr); draw(); };
    let open = null;
    const NUM = { kM1: '01', kM2: '02', kM3: '03', kM4: '04' };
    const show = m => { open = m; $('b', tip).textContent = (NUM[m.id] ? NUM[m.id] + ' · ' : '') + m.dataset.t; $('span', tip).textContent = m.dataset.d; tip.classList.add('on');
      const tw = tip.offsetWidth, th = tip.offsetHeight, W = wrap.clientWidth, Hh = wrap.clientHeight, pl = m.dataset.pl || 'r';
      let x, y, side;
      if (pl === 'up') { side = 'up'; const gap = +(m.dataset.gap || 24); x = m._x - tw + 18; y = m._y - th - gap; tip.style.setProperty('--lh', (gap - 4) + 'px'); }      /* above, ending over the point */
      else { side = 'r'; x = m._x + 26; if (x + tw > W - 8) { x = m._x - 26 - tw; side = 'l'; } y = pl === 'rb' ? m._y + 18 - th : m._y - 18; }
      x = Math.max(4, Math.min(W - tw - 4, x)); y = Math.max(4, Math.min(Hh - th - 4, y));
      tip.dataset.side = side; tip.style.setProperty('--lx', (m._x - x).toFixed(0) + 'px'); tip.style.setProperty('--ly', (m._y - y).toFixed(0) + 'px');
      tip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; };
    const hide = () => { open = null; tip.classList.remove('on'); };
    let userTip = false, autoK = -2;
    mks.forEach(m => { m.addEventListener('mouseenter', () => { userTip = true; show(m); }); m.addEventListener('mouseleave', () => { userTip = false; hide(); autoK = -2; }); m.addEventListener('focus', () => { m._f = performance.now(); show(m); }); m.addEventListener('blur', hide); m.addEventListener('click', e => { e.stopPropagation(); if (open === m && performance.now() - (m._f || 0) > 350) hide(); else show(m); }); });
    document.addEventListener('click', e => { if (open && !wrap.contains(e.target) && !e.target.closest('.kl4')) hide(); });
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
    const S = { head: 0, comet: 0, heat: 0, live: 0, sp: 0, dock: 0, ign: 0 };
    let now = 0;
    const panTo = () => {
      const r = thor.getBoundingClientRect(), wr = wrap.getBoundingClientRect(); if (!r.width && !r.height) return;
      const W = wrap.clientWidth, w = svg.clientWidth, cx = r.left + r.width / 2 - wr.left;
      const goal = Math.max(W - w, Math.min(0, PAN + W / 2 - cx)), d = (goal - PAN) * .07; if (Math.abs(d) < .05) return;
      PAN += d; T.ox += d; klss.forEach(x => { x.style.transform = `translate3d(${PAN.toFixed(1)}px,0,0)`; });
      mks.forEach(m => { m._x += d; m.style.transform = `translate(${m._x.toFixed(1)}px,${m._y.toFixed(1)}px)`; m.hidden = m._x < 12 || m._x > W - 12; });
      if (open) { if (open.hidden) hide(); else show(open); }
    };
    const draw = () => {
      if (PANM) panTo();
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fx.width, fx.height); g.globalCompositeOperation = 'lighter';
      const t = now / 1000;
      blob(SM, TP[0], TP[1], 60, .22 * S.live * (.8 + .2 * Math.sin(t * 3)) + .15 * S.dock);
      blob(SO, TP[0], TP[1], 22, .35 * S.live + .25 * S.dock);
      const pk = [];
      if (!RM) for (let i = 0; i < 3; i++) { const s = (t * 80 + i * LP.L / 3) % LP.L; pk.push(s); trail(LP, s, 70, 1.6, .7, 0, true); const q = at(LP, s); blob(SW, q[0], q[1], 5, .6); }
      const cs = S.comet ? Math.min(S.head, LT) : -1;
      J.forEach(d => { let a = 0; pk.forEach(s => { let dd = s - d; if (dd < -LP.L / 2) dd += LP.L; if (dd > -4 && dd < 40) a = Math.max(a, 1 - Math.max(0, dd) / 40); }); if (cs >= 0) { const dd = cs - d; if (dd > -4 && dd < 90) a = Math.max(a, 1.3 * (1 - Math.max(0, dd) / 90)); } if (a > 0) { const q = at(LP, d); blob(SO, q[0], q[1], 9, a * .9); } });
      if (S.comet) { trail(RT, S.head, 220, 2.6, S.comet, S.heat); const q = at(RT, S.head); blob(SO, q[0], q[1], 20 + 30 * S.heat, (.38 + .5 * S.heat) * S.comet); blob(SW, q[0], q[1], 4.5, .55 * S.comet); }
      if (S.ign) { blob(SO, IGN[0], IGN[1] - 4, 46, S.ign); blob(SW, IGN[0], IGN[1] - 4, 12, S.ign * .8); }
      if (S.live) for (let i = 0; i < 4; i++) { const u = (t * .5 + i / 4) % 1, q = at(LK, u * LK.L); blob(SO, q[0], q[1], 6, S.live * Math.sin(u * Math.PI)); blob(SW, q[0], q[1], 2.6, S.live * Math.sin(u * Math.PI)); }
      if (S.live) blob(SO, DISH[0], DISH[1], 18, .5 * S.live * (.7 + .3 * Math.sin(t * 6)));
      if (S.splash > 0 && S.splash < 1) blob(SO, SPL[0], SPL[1], 34, .5 * Math.sin(S.splash * Math.PI));
      if (rotEl && heli.style.opacity === '1') rotEl.setAttribute('transform', `translate(2 0) scale(${Math.cos(now / 38).toFixed(2)} 1) translate(-2 0)`);
      if (S.sp) { const s = LT + (SLAB - LT) * sm(S.sp); trail(LP, s, 120, 2.4, 1); const q = at(LP, s); blob(SO, q[0], q[1], 16, .7); blob(SW, q[0], q[1], 4, .8); if (S.sp > .9) blob(SO, LAB[0], LAB[1], 26, (S.sp - .9) * 8); }
      g.globalAlpha = 1;
    };
    layout(); new ResizeObserver(layout).observe(wrap);
    let lastP = -1;
    const M = id => $('#' + id);
    const set = p => {
      p = Math.round(p * 4000) / 4000; if (p === lastP) return; lastP = p;
      /* phases: pad · ascent · dock · run · return · splash · helicopter lift to the ship · results to the lab */
      const A0 = .04, A1 = .30, D1 = .37, R1 = .53, B1 = .72, S1 = .75, H1 = .92;
      const up = sm(cl((p - A0) / (A1 - A0))), dk = cl((p - A1) / (D1 - A1)), run = cl((p - D1) / (R1 - D1)), back = cl((p - R1) / (B1 - R1)), spl = cl((p - B1) / (S1 - B1)), he = cl((p - S1) / (H1 - S1)), lab = cl((p - H1) / (1 - H1));
      let head, alt, vel, h, ph, tx, ty, ta = null;
      /* one continuous move from the pad to the dock: no stop before the final approach */
      const go = sm(cl((p - A0) / (D1 - A0)));
      if (p < A1) { head = SD * go; alt = 400 * Math.pow(up, .85); vel = 7.66 * up; h = .15 * up; ph = up > 0 ? 'Ascent' : 'Standby'; }
      else if (p < R1) { head = SD * go; alt = 400; vel = 7.66; h = .15 + 6 * dk + 24 * 21 * run; ph = run > 0 ? 'On station' : dk < 1 ? 'Docking' : 'Docked'; }
      else { const bb = sm(back); head = SD + (LT - SD) * bb; alt = 400 * Math.pow(1 - bb, 1.25); vel = Math.max(0, 7.66 * (1 - Math.pow(bb, 3))); h = 6.15 + 24 * 21 + 1.5 * back; ph = p > S1 ? 'Recovery' : back > .55 ? 'Re-entry' : 'Return'; }
      const heat = back > .5 && back < .98 ? Math.sin(cl((back - .5) / .48) * Math.PI) : 0;
      const moving = (p > A0 && p < A1) || (p >= A1 && dk < 1) || (p >= R1 && back < 1);
      /* Thor: along the route, then floating, then on the hook, then in the cradle */
      const q = at(RT, Math.max(10, Math.min(head, LT - 6)));
      tx = q[0]; ty = q[1]; let rot = q[2] * 180 / Math.PI;
      const HV = SPL[1] - 92, fl = SPL[1] - 5;
      let hx = 1290, hy = 150, cab = 0, hOn = 0;
      if (p >= B1) { const t = sm(cl(spl * 1.6)); rot = rot + (0 - rot) * t; ty = lerpN(ty, fl, t); tx = SPL[0]; }
      if (p >= S1) {
        const a = cl(he / .24), b2 = cl((he - .24) / .16), c = cl((he - .40) / .18), d = cl((he - .58) / .26), e = cl((he - .84) / .16);
        hOn = 1; hx = lerpN(1290, SPL[0], sm(a)); hy = lerpN(150, HV, sm(a)) + Math.sin(now / 420) * 1.2;
        rot = 0; tx = SPL[0]; ty = fl;
        if (b2 > 0) cab = (fl - 8 - hy) * sm(b2);
        if (c > 0) { ty = lerpN(fl, hy + 34, sm(c)); cab = ty - 8 - hy; }
        if (d > 0) { hx = lerpN(SPL[0], CR[0], sm(d)); tx = hx; ty = hy + 34; cab = 26; }
        if (e > 0) { hx = CR[0]; tx = CR[0]; ty = lerpN(hy + 34, CR[1], sm(e)); cab = ty - 8 - hy; }
        if (p >= H1) { const x = sm(lab); hx = lerpN(CR[0], 1300, x); hy = lerpN(HV, 120, x); tx = CR[0]; ty = CR[1]; cab = Math.max(0, (CR[1] - 8 - HV) * (1 - x * 3)); }
      }
      attr(thor, 'transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(.9)`);
      css(thor, 'opacity', p < A0 ? '0' : '1');
      attr(heli, 'transform', `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`); css(heli, 'opacity', hOn ? '1' : '0');
      attr(cabEl, 'd', `M2 4 V${(4 + Math.max(0, cab)).toFixed(1)}`);
      css(prog, 'strokeDasharray', `${head.toFixed(1)} ${LT + 400}`);
      Object.assign(S, { head, comet: moving ? 1 : 0, heat, live: run > 0 && run < 1 ? Math.min(1, Math.sin(run * Math.PI) * 3) : 0, sp: lab, splash: spl, dock: Math.sin(dk * Math.PI) * (p < D1 + .02 ? 1 : 0), ign: p > .02 && p < .1 ? Math.sin(cl((p - .02) / .08) * Math.PI) : 0 });
      pulses.forEach((c, i) => { const k = run > 0 && run < 1 ? ((run * 5 + i * .5) % 1) : 0; attr(c, 'r', (28 + 42 * k).toFixed(1)); css(c, 'opacity', run > 0 && run < 1 ? ((1 - k) * .6).toFixed(2) : '0'); });
      css(link, 'opacity', run > 0 && run < 1 ? '1' : '0');
      rips.forEach((c, i) => { const k = cl(spl * 1.2 - i * .2 + (p > S1 ? he * 2 : 0)); attr(c, 'r', (6 + 50 * Math.min(1, k)).toFixed(1)); css(c, 'opacity', p >= B1 && he < .5 ? ((1 - Math.min(1, k)) * .9).toFixed(2) : '0'); });
      txt(H.ph, ph); txt(H.t, met(h)); txt(H.a, `${Math.round(alt)} km`); txt(H.v, `${vel.toFixed(2)} km/s`);
      const k = p < A0 ? -1 : p < A1 ? 0 : p < D1 ? 1 : p < R1 ? 2 : 3;
      steps.forEach((li, i) => { tog(li, 'on', i <= k); tog(li, 'cur', i === Math.max(0, k)); });
      /* the description of each stage opens by itself when the mission reaches it */
      if (innerWidth > 760) { const kk = Math.max(0, k); if (kk !== autoK && !userTip) { const m = M(['kM1', 'kM2', 'kM3', 'kM4'][kk]); if (m && !m.hidden) { autoK = kk; show(m); } else if (open && !userTip) hide(); } } else if (autoK !== -2 && open && !userTip) { hide(); autoK = -2; }
      if (steps[0]) { const f = steps[0].closest('.klf'); if (f && f.dataset.st !== String(Math.max(0, k))) f.dataset.st = Math.max(0, k); }
      tog(M('kM1'), 'on', k <= 0); tog(M('kM2'), 'on', k === 1 || k === 2); tog(M('kM3'), 'on', (run > 0 && run < 1) || p > H1); tog(M('kM4'), 'on', p > B1 && p <= H1);
      if (RM || !raf) draw();
    };
    /* automatic: the mission plays on a loop while the section is on screen; the steps jump to a phase */
    const DUR = 18000, STARTS = [.04, .30, .37, .53, 1], play = $('.kplay', card);
    let raf = 0, el = 0, last = 0, paused = false, P = 0;
    const phaseOf = p => p < .30 ? 0 : p < .37 ? 1 : p < .53 ? 2 : 3;
    const bars = () => { const i = phaseOf(P), a = i ? STARTS[i] : 0, b = STARTS[i + 1]; steps.forEach((li, j) => li.style.setProperty('--sp', j < i ? 1 : j > i ? 0 : cl((P - a) / (b - a)).toFixed(3))); };
    const tick = ts => { now = ts; if (!paused) { el += Math.min(64, ts - (last || ts)); P = (el % DUR) / DUR; set(P); bars(); } last = ts; draw(); raf = requestAnimationFrame(tick); };
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
    steps.forEach((li, i) => { li.tabIndex = 0; li.setAttribute('role', 'button'); const go = () => { el = (i ? STARTS[i] : 0) * DUR + 1; P = el / DUR; set(P); bars(); if (paused || !raf) draw(); }; li.addEventListener('click', go); li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    if (play) play.addEventListener('click', () => { paused = !paused; play.classList.toggle('off', paused); play.setAttribute('aria-label', paused ? 'Play mission' : 'Pause mission'); });
    set(0);
    if (RM) { set(.45); P = .45; bars(); draw(); }
    else new IntersectionObserver(([e]) => { e.isIntersecting ? start() : stop(); }, { threshold: .15 }).observe(card);
    /* big screens: the section settles in the centre for a moment (soft glide in and out), the mission restarts from launch */
    if (!RM) gsap.matchMedia().add('(min-width:0px)', () => {
      const small = innerWidth < 1101 || innerHeight < 700;
      const nt = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
      if (small && $('#loop .klf').offsetHeight > innerHeight - nt() + 2) return;
      const D = small ? 70 : 120, HOLD = () => Math.round(innerHeight * (small ? .9 : 1.1));
      const top = () => { const n = $('.knav'), fr = parseFloat(getComputedStyle(n).top) || 14; return Math.round(n.getBoundingClientRect().height + fr * 2); };
      const tl = gsap.timeline({ defaults: { ease: 'none' } }).fromTo(card, { y: D }, { y: 0, ease: 'power1.out', duration: 2 * D }).to({}, { duration: HOLD() }).to(card, { y: -D, ease: 'power1.in', duration: 2 * D });
      const restart = () => { el = 0; };
      const st = ScrollTrigger.create({ trigger: '#loop', animation: tl, scrub: true, pin: '#loop', pinSpacing: true, refreshPriority: 1, invalidateOnRefresh: true,
        start: () => 'top+=' + Math.round(parseFloat(getComputedStyle($('#loop')).paddingTop)) + ' ' + top() + 'px', end: () => '+=' + (HOLD() + 4 * D), onEnter: restart, onEnterBack: restart });
      return () => { st.kill(); tl.kill(); gsap.set(card, { y: 0 }); };
    });
  }
}

/* Next: countdown to the first mission. Digits are drawn on canvas: when one changes it dissolves into grains
   that drift up, while the new one condenses from grains into place. Then the line shows where today sits. */
{
  const cd = document.querySelector('.kcd');
  if (cd) {
    const T = Date.parse(cd.dataset.target), RMo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const live = document.createElement('span'); live.className = 'kvh'; cd.appendChild(live);
    const units = [...cd.querySelectorAll('b[data-u]')].map(b => {
      const c = document.createElement('canvas'); c.className = 'kvc'; c.setAttribute('aria-hidden', 'true');
      b.setAttribute('aria-hidden', 'true'); b.appendChild(c);
      return { b, c, x: c.getContext('2d'), n: +b.dataset.n, k: b.dataset.u, hot: b.dataset.u === 's', str: '', slots: [] };
    });
    let font = '', fs = 0, sw = 0, H = 0, dpr = 1, ready = false, running = false, vis = true;
    const sample = (ch) => {            // points that make up one glyph, in slot coordinates
      const o = document.createElement('canvas'); o.width = Math.ceil(sw * dpr); o.height = Math.ceil(H * dpr);
      const g = o.getContext('2d'); g.scale(dpr, dpr); g.font = font; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
      g.fillStyle = '#fff'; g.fillText(ch, sw / 2, H * .8);
      const d = g.getImageData(0, 0, o.width, o.height).data, pts = [], st = Math.max(2, Math.round(fs / 26)) * dpr;
      for (let y = 0; y < o.height; y += st) for (let x = 0; x < o.width; x += st) if (d[(y * o.width + x) * 4 + 3] > 120) pts.push([x / dpr, y / dpr]);
      return pts;
    };
    const cache = {};
    const pts = ch => cache[ch] || (cache[ch] = sample(ch));
    function layout() {
      const b0 = units[0].b, cs = getComputedStyle(b0);
      fs = parseFloat(cs.fontSize); dpr = Math.min(devicePixelRatio || 1, 2);
      font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      const m = units[0].x; m.font = font;
      sw = Math.ceil(Math.max(...'0123456789'.split('').map(d => m.measureText(d).width)) + fs * .04); H = Math.ceil(fs * 1.12);
      for (const k in cache) delete cache[k];
      units.forEach(u => {
        u.c.style.width = sw * u.n + 'px'; u.c.style.height = H + 'px'; u.c.width = Math.ceil(sw * u.n * dpr); u.c.height = Math.ceil(H * dpr);
        u.x.setTransform(dpr, 0, 0, dpr, 0, 0); u.slots = Array.from({ length: u.n }, () => ({ ch: '', parts: [], t: 1 }));
        u.str = '';
      });
      ready = true;
    }
    const ink = getComputedStyle(cd).getPropertyValue('--vap').trim() || '#0B0D0C';
    function setDigit(u, i, ch, animate) {
      const sl = u.slots[i]; const old = sl.ch; sl.ch = ch;
      if (!animate || !old || RMo) { sl.parts = []; sl.t = 1; return; }
      const out = pts(old), inn = pts(ch), parts = [];
      for (const [x, y] of out) parts.push({ x, y, vx: (Math.random() - .5) * .6, vy: -(.4 + Math.random() * 1.2), a: 1, o: 1 });
      for (const [x, y] of inn) { const r = fs * (.25 + Math.random() * .55), an = Math.random() * Math.PI * 2;
        parts.push({ x: x + Math.cos(an) * r, y: y + Math.sin(an) * r + fs * .25, tx: x, ty: y, a: 0, o: 0 }); }
      sl.parts = parts; sl.t = 0;
    }
    function frame(dt) {
      let busy = false;
      for (const u of units) {
        const g = u.x; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, sw * u.n, H); g.restore();
      }
      for (const u of units) {
        const g = u.x; g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        u.slots.forEach((sl, i) => {
          g.save(); g.translate(i * sw, 0);
          if (sl.t < 1) {
            busy = true; sl.t = Math.min(1, sl.t + dt / 900);
            const e = 1 - Math.pow(1 - sl.t, 3), s = Math.max(1, fs / 34);
            g.fillStyle = u.hot ? '#FF8A3D' : ink;
            for (const p of sl.parts) {
              let px, py;
              if (p.o) { p.x += p.vx * dt * .06; p.y += p.vy * dt * .06; p.a = Math.max(0, 1 - sl.t * 1.7); px = p.x; py = p.y; }
              else { const k = Math.min(1, e * 1.12); px = p.x + (p.tx - p.x) * k; py = p.y + (p.ty - p.y) * k; p.a = Math.min(1, sl.t * 2); }
              if (p.a <= 0) continue;
              g.globalAlpha = p.a * .9; g.fillRect(px, py, s, s);
            }
            const solid = Math.max(0, (sl.t - .6) / .4);
            if (solid > 0) { g.globalAlpha = solid; g.fillStyle = ink; g.fillText(sl.ch, sw / 2, H * .8); }
          } else if (sl.ch) { g.globalAlpha = 1; g.fillStyle = ink; g.fillText(sl.ch, sw / 2, H * .8); }
          g.restore();
        });
      }
      return busy;
    }
    let last = 0;
    function loop(t) { const dt = last ? Math.min(64, t - last) : 16; last = t; const busy = frame(dt); if (busy && vis) requestAnimationFrame(loop); else { running = false; last = 0; } }
    const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
    const tick = (animate = true) => {
      let t = Math.max(0, Math.floor((T - Date.now()) / 1000));
      const d = Math.floor(t / 86400); t -= d * 86400; const h = Math.floor(t / 3600); t -= h * 3600; const m = Math.floor(t / 60), s = t - m * 60;
      const v = { d, h, m, s };
      live.textContent = `${d} days, ${h} hours, ${m} minutes to Mission 1`;
      if (!ready) return;
      let changed = false;
      for (const u of units) {
        const str = String(v[u.k]).padStart(u.n, '0').slice(-u.n);
        if (str === u.str) continue;
        for (let i = 0; i < u.n; i++) if (str[i] !== u.str[i]) setDigit(u, i, str[i], animate && vis && u.str !== '');
        u.str = str; changed = true;
      }
      if (changed) { kick(); frame(0); }
    };
    const start = () => { units.forEach(u => [...u.b.childNodes].forEach(n => { if (n !== u.c) n.remove(); })); layout(); cd.classList.add('kvon'); tick(false); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
    setInterval(() => tick(true), 1000);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); tick(false); }, 150); });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(cd);
    const line = document.querySelector('.knx-line');
    if (line) {
      const A = Date.parse(line.dataset.from), B = Date.parse(line.dataset.to);
      line.style.setProperty('--f', Math.max(0, Math.min(1, (Date.now() - A) / (B - A))).toFixed(4));
      line.querySelectorAll('.knx-yrs span:not(.knx-m1)').forEach(s => { const y = Date.parse(s.textContent + '-01-01T00:00:00Z'); s.style.left = (((y - A) / (B - A)) * 100).toFixed(2) + '%'; });
    }
  }
}
