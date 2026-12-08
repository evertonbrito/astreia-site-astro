/* Craft layer · ideas from the reference sites (endurosat, zrk, venturi, vensaone, axialdrone, colare).
   Runs after main.js and motion.js; uses the same globals (gsap, ScrollTrigger, plugins). */
const { gsap, ScrollTrigger } = window;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BONE = '#F1F1EC', BLACK = '#000000';

/* ---------- 1 · mission phase bar (endurosat) + UTC clock (zrk) ---------- */
{
  const PH = [['why', 'Gravity'], ['science', 'Science'], ['applications', 'Applications'], ['access', 'Access'], ['loop', 'The Loop'], ['products', 'Products'], ['company', 'Company']]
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
  ['#access', '#loop', '#products'].forEach((sel) => $(sel) && ScrollTrigger.create({ trigger: sel, start: 'top 40%', end: 'bottom 60%',
    onToggle: (s) => { s.isActive ? busy.add(sel) : busy.delete(sel); bar.classList.toggle('inloop', busy.size > 0); } }));
  bar.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const t = $(a.getAttribute('href')); window.__lenis ? window.__lenis.scrollTo(t) : t.scrollIntoView({ behavior: 'smooth' }); });

  const utc = $('#utc');
  if (utc) { const tick = () => { const d = new Date(); utc.textContent = 'UTC ' + d.toISOString().slice(11, 19); }; tick(); setInterval(tick, 1000); }
}

/* ---------- 2 · (hero title decode removed at the client's request) ---------- */

/* ---------- 3 · science images come into focus (axialdrone "focus lock") ---------- */
$$('#science .cmp').forEach((c) => {
  gsap.fromTo(c, { filter: 'blur(14px) brightness(.7)' }, { filter: 'blur(0px) brightness(1)', ease: 'none',
    scrollTrigger: { trigger: c, start: 'top 95%', end: 'top 45%', scrub: true } });
});

/* ---------- 4 · application lists draw their rules one by one (astrobase) ---------- */
$$('.acard.v2').forEach((card) => {
  const rows = $$('.arow', card);
  if (!rows.length) return;
  gsap.fromTo(rows, { '--ln': 0 }, { '--ln': 1, duration: 1.1, stagger: 0.12, ease: 'expo.out',
    scrollTrigger: { trigger: card, start: 'top 70%', toggleActions: 'play none none reverse' } });
});

/* ---------- 5 · access: before and after (holds while four points turn over) ---------- */
{
  const sec = $('#access.acx');
  if (sec) {
    const panes = $$('.apane', sec), segs = $$('.ars', sec), N = panes.length;
    let cur = -1, trig = null;
    const show = (i) => {
      if (i === cur) return; cur = i;
      panes.forEach((p, k) => p.classList.toggle('on', k === i));
      segs.forEach((s, k) => s.classList.toggle('on', k === i));
      const p = panes[i]; if (RM) return;
      gsap.fromTo($$('.acol', p), { opacity: 0, filter: 'blur(10px)', y: 14 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.8, stagger: 0.12, ease: 'expo.out', overwrite: true });
      gsap.fromTo($$('.b .aviz rect.o, .b .aviz rect.h, .b .aviz path', p), { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.012, ease: 'back.out(2)', delay: 0.25, overwrite: true });
    };
    show(0);
    trig = ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => '+=' + innerHeight * (N - 0.2), pin: true, pinSpacing: true, anticipatePin: 1,
      onUpdate: (st) => {
        const p = st.progress * N, i = Math.min(N - 1, Math.floor(p)), local = Math.min(1, p - i);
        show(i);
        /* today is struck through as the point plays out */
        panes[i].style.setProperty('--st', gsap.utils.clamp(0, 1, (local - 0.1) / 0.4).toFixed(3));
        segs.forEach((sg, k) => { $('em', sg).style.transform = `scaleX(${gsap.utils.clamp(0, 1, p - k).toFixed(3)})`; });
      },
    });
    /* the ruler jumps to a point */
    segs.forEach((sg, k) => sg.addEventListener('click', () => {
      const y = trig.start + ((trig.end - trig.start) * (k + 0.35)) / N;
      window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' });
    }));
  }
}

/* ---------- 6 · loop: enters as a pixel staircase (vensaone) ---------- */
{
  const loop = $('#loop');
  if (loop) {
    const COLS = 16, ROWS = 10, K = 1.15, MID = (COLS - 1) / 2, TOTAL = ROWS + MID * K;
    const shape = (p) => {
      const n = Math.floor(p * (TOTAL + 1));                    // whole steps only: crisp blocks
      if (n <= 0) return 'polygon(0 0,100% 0,100% 0,0 0)';
      if (n >= TOTAL + 1) return 'none';
      const pts = ['0% 0%'];
      for (let c = 0; c < COLS; c++) {
        const rows = Math.max(0, Math.min(ROWS, n - Math.round(Math.abs(c - MID) * K)));
        const y = (rows / ROWS) * 100, x0 = (c / COLS) * 100, x1 = ((c + 1) / COLS) * 100;
        pts.push(`${x0}% ${y}%`, `${x1}% ${y}%`);
      }
      pts.push('100% 0%');
      return `polygon(${pts.join(',')})`;
    };
    ScrollTrigger.create({ trigger: loop, start: 'top bottom', end: 'top 8%',
      onUpdate: (s) => { loop.style.clipPath = shape(s.progress); },
      onLeave: () => { loop.style.clipPath = 'none'; }, onEnterBack: (s) => { loop.style.clipPath = shape(s.progress); },
      onLeaveBack: () => { loop.style.clipPath = shape(0); } });
    loop.style.clipPath = shape(0);
  }
}

/* ---------- 7 · background shifts instead of rising sheets (colare) ---------- */
[['#applications', BLACK, BONE]].forEach(([sel, from, to]) => {
  const el = $(sel); if (!el) return;
  gsap.fromTo(el, { backgroundColor: from }, { backgroundColor: to, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: true } });
});

/* ---------- 8 · products: one stage, Thor hands over to Tessera-1 while the section holds ---------- */
{
  const sec = $('#products.pduo');
  if (sec) {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); import('./product3d.js'); } }, { rootMargin: '120% 0px' });
    io.observe(sec);
    const items = $$('.pdi', sec), tabs = $$('.pdtab', sec), code = $('.pdcode', sec), num = $('.pdnum', sec);
    const codes = ['AST-TH-01', 'AST-TS-01'];
    let cur = 0;
    const swap = (i) => {
      if (i === cur) return; const prev = items[cur]; cur = i;
      items.forEach((it, k) => { it.classList.toggle('on', k === i); it.setAttribute('aria-hidden', k !== i); });
      tabs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i); });
      code.textContent = codes[i]; num.textContent = '0' + (i + 1);
      if (RM) return;
      gsap.to(prev.children, { opacity: 0, filter: 'blur(10px)', y: -10, duration: 0.35, stagger: 0.03, ease: 'power2.in', overwrite: true });
      gsap.fromTo(items[i].children, { opacity: 0, filter: 'blur(12px)', y: 14 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.9, stagger: 0.06, delay: 0.2, ease: 'expo.out', overwrite: true });
    };
    window.__pduo = 0;
    const trig = ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => '+=' + innerHeight * 1.8, pin: '.pdhold', pinSpacing: true, anticipatePin: 1,
      onUpdate: (st) => {
        window.__pduo = st.progress;
        swap(st.progress < 0.5 ? 0 : 1);
        $('em', tabs[0]).style.transform = `scaleX(${Math.min(1, st.progress / 0.5).toFixed(3)})`;
        $('em', tabs[1]).style.transform = `scaleX(${Math.max(0, (st.progress - 0.5) / 0.5).toFixed(3)})`;
      },
    });
    tabs.forEach((t, k) => t.addEventListener('click', () => {
      const y = trig.start + (trig.end - trig.start) * (k ? 0.9 : 0.05);
      window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
    }));
  }
}

ScrollTrigger.refresh();
