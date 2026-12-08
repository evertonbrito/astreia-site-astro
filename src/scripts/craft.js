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
  ScrollTrigger.create({ trigger: '#loop', start: 'top 40%', end: 'bottom 60%', onToggle: (s) => bar.classList.toggle('inloop', s.isActive) });
  bar.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const t = $(a.getAttribute('href')); window.__lenis ? window.__lenis.scrollTo(t) : t.scrollIntoView({ behavior: 'smooth' }); });

  const utc = $('#utc');
  if (utc) { const tick = () => { const d = new Date(); utc.textContent = 'UTC ' + d.toISOString().slice(11, 19); }; tick(); setInterval(tick, 1000); }
}

/* ---------- 2 · hero title decodes (venturi) ---------- */
if (!RM && window.ScrambleTextPlugin) {
  const lines = $$('#heroTitle .ln>span');
  lines.forEach((s) => { s.dataset.txt = s.textContent; });
  const go = () => lines.forEach((s, i) => gsap.to(s, { duration: 1.5, delay: 0.15 + i * 0.14, ease: 'none',
    scrambleText: { text: s.dataset.txt, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*<>/', revealDelay: 0.35, speed: 0.55 } }));
  /* start with the intro: when the first line begins to rise */
  const wait = () => { const r = lines[0] && gsap.getProperty(lines[0], 'yPercent'); if (r !== undefined && r < 100) go(); else requestAnimationFrame(wait); };
  requestAnimationFrame(wait);
}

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
  gsap.from(rows.map((r) => r.children), { y: 14, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out',
    scrollTrigger: { trigger: card, start: 'top 70%', toggleActions: 'play none none reverse' } });
});

/* ---------- 5 · access: "today" gets struck out, "with the loop" lights up (colare-style scrub) ---------- */
{
  const rows = $$('#access .haxr:not(.h)');
  if (rows.length) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#access .haxt', start: 'top 72%', end: 'bottom 62%', scrub: 0.6 } });
    rows.forEach((r, i) => {
      tl.fromTo(r, { '--st': 0 }, { '--st': 1, duration: 1, ease: 'none' }, i * 0.8)
        .fromTo($('.b', r), { opacity: 0.25 }, { opacity: 1, duration: 0.8, ease: 'none' }, i * 0.8 + 0.4)
        .fromTo($('.a', r), { opacity: 1 }, { opacity: 0.45, duration: 0.8, ease: 'none' }, i * 0.8 + 0.4);
    });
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
[['#applications', BLACK, BONE], ['#products', BLACK, BONE], ['#company', BONE, 'rgba(0,0,0,0)']].forEach(([sel, from, to]) => {
  const el = $(sel); if (!el) return;
  gsap.fromTo(el, { backgroundColor: from }, { backgroundColor: to, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: true } });
});

ScrollTrigger.refresh();
