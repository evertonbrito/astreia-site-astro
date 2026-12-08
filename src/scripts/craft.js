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
  ['#access', '#loop'].forEach((sel) => $(sel) && ScrollTrigger.create({ trigger: sel, start: 'top 40%', end: 'bottom 60%',
    onToggle: (s) => { s.isActive ? busy.add(sel) : busy.delete(sel); bar.classList.toggle('inloop', busy.size > 0); } }));
  bar.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); const t = $(a.getAttribute('href')); window.__lenis ? window.__lenis.scrollTo(t) : t.scrollIntoView({ behavior: 'smooth' }); });

  const utc = $('#utc');
  if (utc) { const tick = () => { const d = new Date(); utc.textContent = 'UTC ' + d.toISOString().slice(11, 19); }; tick(); setInterval(tick, 1000); }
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
    gsap.fromTo(cmp, { clipPath: 'inset(12% 18% 12% 18% round 12px)' }, { clipPath: 'inset(0% 0% 0% 0% round 12px)', ease: 'none', scrollTrigger: { trigger: fig, start: 'top 90%', end: 'top 30%', scrub: true } });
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
      
      if (RM) return;
      gsap.to(prev.children, { opacity: 0, filter: 'blur(10px)', y: -10, duration: 0.35, stagger: 0.03, ease: 'power2.in', overwrite: true });
      gsap.fromTo(items[i].children, { opacity: 0, filter: 'blur(12px)', y: 14 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.9, stagger: 0.06, delay: 0.2, ease: 'expo.out', overwrite: true });
    };
    /* from the Loop into Products: the bone page opens over the splashdown like a hatch,
       a circular aperture with an orange rim that grows until it fills the screen */
    const rim = document.createElement('i'); rim.className = 'pdrim'; sec.prepend(rim);
    const R0 = () => Math.hypot(innerWidth, innerHeight) / 2 + 40;
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true } })
      .fromTo(sec, { '--ap': 0 }, { '--ap': 1, ease: 'power2.in', onUpdate: () => {
        const r = gsap.getProperty(sec, '--ap') * R0();
        sec.style.clipPath = r >= R0() - 1 ? 'none' : `circle(${r.toFixed(1)}px at 50% calc(${innerHeight}px - ${(innerHeight / 2).toFixed(0)}px))`;
        rim.style.width = rim.style.height = (r * 2).toFixed(1) + 'px'; rim.style.opacity = r > 2 && r < R0() - 1 ? 1 : 0;
      } }, 0);
    gsap.fromTo($$('.pdtext > *, .psv', sec), { opacity: 0, filter: 'blur(14px)', y: 30 }, { opacity: 1, filter: 'blur(0px)', y: 0, stagger: 0.06, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 40%', end: 'top -20%', scrub: true } });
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
