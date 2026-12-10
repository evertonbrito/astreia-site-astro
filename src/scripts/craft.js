/* Craft layer · ideas from the reference sites (endurosat, zrk, venturi, vensaone, axialdrone, colare).
   Runs after main.js and motion.js; uses the same globals (gsap, ScrollTrigger, plugins). */
const { gsap, ScrollTrigger } = window;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BONE = '#F1F1EC', BLACK = '#000000';

/* ---------- 1 · mission phase bar (endurosat) + UTC clock (zrk) ---------- */
{
  const PH = [['why', 'Mission'], ['loop', 'The system'], ['products', 'Tessera'], ['thor', 'Thor'], ['science', 'Why orbit'], ['applications', 'Applications'], ['access', 'Vision'], ['company', 'Team'], ['updates', 'Updates']]
    .filter(([id]) => document.getElementById(id));
  const bar = document.createElement('nav');
  bar.className = 'phbar'; bar.setAttribute('aria-label', 'Sections');
  bar.innerHTML = PH.map(([id, l]) => `<a href="#${id}"><span>${l}</span><i><b></b></i></a>`).join('');
  document.body.appendChild(bar);
  const segs = $$('a', bar);
  PH.forEach(([id], i) => {
    ScrollTrigger.create({
      trigger: '#' + id, start: 'top 55%', end: 'bottom 55%',
      onUpdate: (s) => gsap.set($('b', segs[i]), { scaleX: s.progress }),
      onToggle: (s) => segs[i].classList.toggle('on', s.isActive),
      onLeave: () => gsap.set($('b', segs[i]), { scaleX: 1 }), onLeaveBack: () => gsap.set($('b', segs[i]), { scaleX: 0 }),
    });
  });
  ScrollTrigger.create({ trigger: '#why', start: 'top 70%', endTrigger: '#contact', end: 'top 60%',
    onToggle: (s) => bar.classList.toggle('show', s.isActive) });
  /* the instrument sections carry their own rulers: step aside while they run */
  const busy = new Set();
  ['#access', '#loop'].forEach((sel) => $(sel) && ScrollTrigger.create({ trigger: sel, start: 'top 40%', end: 'bottom 60%',
    onToggle: (s) => { s.isActive ? busy.add(sel) : busy.delete(sel); bar.classList.toggle('inloop', busy.size > 0); } }));
  bar.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const t = $(a.getAttribute('href')); window.__lenis ? window.__lenis.scrollTo(t) : t.scrollIntoView({ behavior: 'smooth' }); });

  const utc = $('#utc');
  const futc = $('#futc');
  if (utc || futc) { const tick = () => { const t = new Date().toISOString().slice(11, 19); if (utc) utc.textContent = 'UTC ' + t; if (futc) futc.textContent = t; }; tick(); setInterval(tick, 1000); }
}

/* ---------- 2 · (hero title decode removed at the client's request) ---------- */

/* ---------- 3 · science: one comparison, two specimens; switching blurs across ---------- */
{
  const fig = $('#science .scfig'), cmp = fig && $('.cmp', fig);
  if (cmp) {
    const sets = JSON.parse(cmp.dataset.sets), imgs = $$('img', cmp), tabs = $$('#science .sct');
    const cap = $('.scc', fig), src = $('.scs', fig);
    tabs.forEach((t) => t.addEventListener('click', () => {
      const s = sets[+t.dataset.i];
      tabs.forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
      gsap.to([imgs, cap, src], { opacity: 0, filter: 'blur(14px)', duration: 0.3, ease: 'power2.in', overwrite: true, onComplete: () => {
        imgs[0].src = s.a; imgs[0].alt = s.aa; imgs[1].src = s.b; imgs[1].alt = s.ba; cap.textContent = s.cap; src.textContent = s.src + ' · Flight studies, not Astreia hardware';
        gsap.to([imgs, cap, src], { opacity: 1, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out' });
        const o = { v: 85 }; gsap.to(o, { v: 50, duration: 1.4, ease: 'expo.out', onUpdate: () => cmp._set && cmp._set(o.v.toFixed(1)) });
      } });
    }));
    gsap.fromTo(cmp, { clipPath: 'inset(12% 18% 12% 18% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', ease: 'none', scrollTrigger: { trigger: fig, start: 'top 90%', end: 'top 30%', scrub: true } });
  }
}

/* ---------- 4 · application lists draw their rules one by one (astrobase) ---------- */
$$('.acard.v2').forEach((card) => {
  const rows = $$('.arow', card);
  if (!rows.length) return;
  gsap.fromTo(rows, { '--ln': 0 }, { '--ln': 1, duration: 1.1, stagger: 0.12, ease: 'expo.out',
    scrollTrigger: { trigger: card, start: 'top 70%', toggleActions: 'play none none reverse' } });
});

/* ---------- 5 · access: four numbers turn over while the section holds ---------- */
{
  const sec = $('#access.acn');
  if (sec) {
    const rows = $$('.anr', sec), btns = $$('.anb', sec), N = rows.length;
    let cur = 0;
    const show = (i) => {
      if (i === cur) return; const prev = rows[cur], dir = i > cur ? 1 : -1; cur = i;
      rows.forEach((r, k) => { r.classList.toggle('on', k === i); r.setAttribute('aria-hidden', k !== i); });
      btns.forEach((b, k) => b.classList.toggle('on', k === i));
      if (RM) return;
      gsap.to($$('.anv b, .anu, .ans, .ant', prev), { opacity: 0, filter: 'blur(12px)', y: -24 * dir, duration: 0.35, ease: 'power2.in', overwrite: true });
      gsap.fromTo($$('.anv b', rows[i]), { opacity: 0, filter: 'blur(18px)', y: 40 * dir }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 1, stagger: 0.12, delay: 0.15, ease: 'expo.out', overwrite: true });
      gsap.fromTo($$('.ant, .anu, .ans', rows[i]), { opacity: 0, filter: 'blur(8px)', y: 10 * dir }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.8, stagger: 0.05, delay: 0.3, ease: 'expo.out', overwrite: true });
    };
    const trig = ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => '+=' + innerHeight * (N - 0.2), pin: '.anhold', pinSpacing: true, anticipatePin: 1,
      onUpdate: (st) => {
        const p = st.progress * N, i = Math.min(N - 1, Math.floor(p)), local = Math.min(1, p - i);
        show(i);
        /* today is struck through, then the arrow draws, as each point plays out */
        rows[i].style.setProperty('--st', gsap.utils.clamp(0, 1, (local - 0.05) / 0.35).toFixed(3));
        rows[i].style.setProperty('--ar', gsap.utils.clamp(0, 1, (local - 0.1) / 0.35).toFixed(3));
        btns.forEach((b, k) => { $('em', b).style.transform = `scaleX(${gsap.utils.clamp(0, 1, p - k).toFixed(3)})`; });
      },
    });
    btns.forEach((b, k) => b.addEventListener('click', () => {
      const y = trig.start + ((trig.end - trig.start) * (k + 0.5)) / N;
      window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' });
    }));
  }
}

/* ---------- 6 · block staircases: the Loop enters from the centre out; Company enters
   corner to corner, the same blocks running the other way (vensaone) ---------- */
const stairs = (el, cols, rows, delay, cover = null) => {
  const T = rows + Math.max(...Array.from({ length: cols }, (_, c) => delay(c)));
  const shape = (p) => {
    const n = Math.floor(p * (T + 1));                          // whole steps only: crisp blocks
    if (n <= 0) return 'polygon(0 0,100% 0,100% 0,0 0)';
    if (n >= T + 1) return 'none';
    const pts = ['0% 0%'];
    for (let c = 0; c < cols; c++) {
      const r = Math.max(0, Math.min(rows, n - Math.round(delay(c))));
      const y = (r / rows) * 100, x0 = (c / cols) * 100, x1 = ((c + 1) / cols) * 100;
      pts.push(`${x0}% ${y}%`, `${x1}% ${y}%`);
    }
    pts.push('100% 0%');
    if (!cover) return `polygon(${pts.join(',')})`;
    /* cover mode: a paper-coloured sheet over the section, eaten away block by block from the top */
    return `polygon(0% 100%,${pts.slice(1, -1).join(',')},100% 100%)`;
  };
  const tgt = cover || el;
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'top 8%',
    onUpdate: (s) => { tgt.style.clipPath = shape(s.progress); tgt.style.visibility = ''; },
    onLeave: () => { if (cover) cover.style.visibility = 'hidden'; else el.style.clipPath = 'none'; }, onEnterBack: (s) => { tgt.style.clipPath = shape(s.progress); tgt.style.visibility = ''; },
    onLeaveBack: () => { tgt.style.clipPath = shape(0); } });
  tgt.style.clipPath = shape(0);
};
{
  const loop = $('#loop');
  if (loop) stairs(loop, 16, 10, (c) => Math.abs(c - 7.5) * 1.15);
  /* Tessera → Thor, same paper: Tessera holds still while Thor's sheet slides over it and shows through
     block by block, centre out, as the Loop does */
  const th = $('#thor'), ts = $('#products');
  if (th && ts) {
    ScrollTrigger.create({ trigger: ts, start: 'bottom bottom', end: () => '+=' + innerHeight, pin: true, pinSpacing: false });
    stairs(th, 16, 10, (c) => Math.abs(c - 7.5) * 1.15);
  }
}

/* ---------- 7 · background shifts instead of rising sheets (colare) ---------- */
[]   /* Science → Applications no longer fades through grey; the paper meets the black at a clean edge */.forEach(([sel, from, to]) => {
  const el = $(sel); if (!el) return;
  gsap.fromTo(el, { backgroundColor: from }, { backgroundColor: to, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: true } });
});

/* ---------- 8 · products: the drawings load as they approach; the first rises out of the Loop's fade ---------- */
{
  const tabs = $$('.dtab');
  if (tabs.length) {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); import('./table3d.js'); } }, { rootMargin: '150% 0px' });
    io.observe(tabs[0]);
    gsap.fromTo([...$$('.dtx > *', tabs[0]), $('.dstage', tabs[0])].filter(Boolean), { y: 60, opacity: 0 },
      { y: 0, opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: tabs[0], start: 'top 95%', end: 'top 15%', scrub: true } });
  }
}

/* ---------- 9 · hand-offs between sections: each change of section has its own move ---------- */
if (!RM) {
  const scrub = (trigger, start, end) => ({ trigger, start, end, scrub: true });
  /* Gravity → Science: the dark page settles in, from a little small and soft to sharp */
  const sci = $('#science');
  if (sci) gsap.fromTo($('.wrap', sci), { scale: 0.94, opacity: 0.2 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: scrub(sci, 'top 95%', 'top 30%') });
  /* Science → Applications: the title is uncovered from below as the paper comes in */
  const ap = $('#applications');
  if (ap) gsap.fromTo($$('.head > *', ap), { yPercent: 60, opacity: 0, clipPath: 'inset(-10% -5% 100% -5%)' }, { yPercent: 0, opacity: 1, clipPath: 'inset(-10% -5% -30% -5%)', stagger: 0.1, ease: 'none', scrollTrigger: scrub(ap, 'top 85%', 'top 35%') });
  /* Applications → Access: the page lifts into place, one line after another */
  const ac = $('#access');
  if (ac) gsap.fromTo($$('.anhd > *, .anstage', ac), { y: 70, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: scrub(ac, 'top 90%', 'top 20%') });
  /* Thor → Mission data: the live panel opens out from a small card */
  const md = $('.dmission .mwin');
  if (md) gsap.fromTo(md, { scale: 0.86, opacity: 0, borderRadius: 32 }, { scale: 1, opacity: 1, borderRadius: 16, ease: 'none', scrollTrigger: scrub(md, 'top 95%', 'top 45%') });
  /* Mission → Company: the black page arrives as a rounded sheet and grows to the edges */
  const co = $('#company');
  if (co) {
    /* a paper frame around the section, its hole rounded: the black sheet looks inset, then grows to the edges */
    const fr = document.createElement('i'); fr.className = 'coframe'; co.prepend(fr);
    gsap.fromTo(co, { '--sw': '7vw', '--sr': '24px' }, { '--sw': '0vw', '--sr': '0px', ease: 'none', scrollTrigger: scrub(co, 'top bottom', 'top 10%') });
  }
  /* (Contact keeps its own orange portal from main.js; a second clip here fought it) */
}

ScrollTrigger.refresh();

/* ---------- 11 · objects arrive a little off and settle into place (one gesture) ---------- */
if (!RM) {
  const settle = (el, i) => {
    const d = i % 2 ? 1 : -1;
    gsap.fromTo(el, { rotate: d * 3.2, xPercent: d * 3, yPercent: 10, transformOrigin: d > 0 ? '0% 100%' : '100% 100%' },
      { rotate: 0, xPercent: 0, yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 45%', scrub: .8 } });
  };
  $$('.acard.v2').forEach(settle);
  [$('.scfig')].filter(Boolean).forEach(settle);
}
ScrollTrigger.refresh();

/* ---------- 12 · halftone field: square dots whose size follows a soft gradient (signature texture) ---------- */
{
  const fields = $$('canvas.dither');
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const draw = (cv, p) => {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width), H = Math.round(r.height);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const cta = cv.classList.contains('cta-d'), c = cta ? 10 : 9;
    g.fillStyle = cta ? 'rgba(11,13,12,.26)' : '#0B0D0C';
    for (let y = 0; y < H; y += c) for (let x = 0; x < W; x += c) {
      const u = x / W, v = y / H; let t;
      if (cta) t = Math.pow(v, 1.4) * Math.pow(u, 1.3) * 1.25 - 0.06 + p * 0.1;
      else { const d = Math.hypot((u - 0.5) * 1.15, (v - 0.55) * 1.5); t = (d - 0.28 + p * 0.08) * 1.55 + (1 - u) * 0.18 - 0.05; }
      t += (hash(x, y) - 0.5) * 0.22;
      t = Math.round(Math.min(1, Math.max(0, t)) * 5) / 5;
      if (t <= 0) continue;
      const s = c * 0.86 * t; g.fillRect(x + (c - s) / 2, y + (c - s) / 2, s, s);
    }
  };
  fields.forEach((cv) => {
    let p = 0, q = false;
    const go = () => { q = false; draw(cv, p); };
    draw(cv, 0); window.addEventListener('resize', () => draw(cv, p));
    if (!RM) ScrollTrigger.create({ trigger: cv.parentElement, start: 'top bottom', end: 'bottom top', onUpdate: (st) => { p = st.progress; if (!q) { q = true; requestAnimationFrame(go); } } });
  });
  // the tags on the mission window sway a little as you pass
  if (!RM) $$('.mtag').forEach((t, i) => gsap.fromTo(t, { y: 40, rotate: i ? 14 : -14 }, { y: -10, rotate: i ? 6 : -8, ease: 'none', scrollTrigger: { trigger: '.mstage', start: 'top bottom', end: 'bottom top', scrub: 1 } }));
}
ScrollTrigger.refresh();
