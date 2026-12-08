/* Craft layer · ideas from the reference sites (endurosat, zrk, venturi, vensaone, axialdrone, colare).
   Runs after main.js and motion.js; uses the same globals (gsap, ScrollTrigger, plugins). */
const { gsap, ScrollTrigger } = window;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BONE = '#F1F1EC', BLACK = '#000000';

/* ---------- 1 · mission phase bar (endurosat) + UTC clock (zrk) ---------- */
{
  const PH = [['why', 'Gravity'], ['science', 'Science'], ['applications', 'Applications'], ['access', 'Access'], ['loop', 'The Loop'], ['products', 'Thor'], ['tessera', 'Tessera'], ['company', 'Company']]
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
  ['#loop'].forEach((sel) => $(sel) && ScrollTrigger.create({ trigger: sel, start: 'top 40%', end: 'bottom 60%',
    onToggle: (s) => { s.isActive ? busy.add(sel) : busy.delete(sel); bar.classList.toggle('inloop', busy.size > 0); } }));
  bar.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const t = $(a.getAttribute('href')); window.__lenis ? window.__lenis.scrollTo(t) : t.scrollIntoView({ behavior: 'smooth' }); });

  const utc = $('#utc');
  if (utc) { const tick = () => { const d = new Date(); utc.textContent = 'UTC ' + d.toISOString().slice(11, 19); }; tick(); setInterval(tick, 1000); }
}

/* ---------- 2 · (hero title decode removed at the client's request) ---------- */

/* ---------- 3–5 · content sections are feature blocks now (feature.js) ---------- */
import('./feature.js');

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

/* ---------- 8 · products: drawing tables load as they approach ---------- */
{
  const first = $('[data-table]');
  if (first) {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); import('./table3d.js'); } }, { rootMargin: '120% 0px' });
    io.observe(first);
  }
}

ScrollTrigger.refresh();
