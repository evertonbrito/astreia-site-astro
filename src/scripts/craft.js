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
});

/* ---------- 5 · access as an instrument (zrk): holds, and each point turns over ---------- */
{
  const sec = $('#access.inst');
  const data = $$('#access .sr-only li').map((li) => ({ k: li.dataset.k, a: li.dataset.a, b: li.dataset.b }));
  if (sec && data.length) {
    const N = data.length, iN = $('#iN'), iK = $('#iK'), iA = $('#iA'), iB = $('#iB'), ia = $('#access .ia'), ib = $('#access .ib');
    const segs = $$('#access .iseg');
    const CH = 'abcdefghijklmnopqrstuvwxyz';
    let cur = 0;
    const show = (i, dir) => {
      const d = data[i];
      gsap.fromTo(iN, { yPercent: 60 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: true, onStart: () => { iN.textContent = String(i + 1).padStart(2, '0'); } });
      gsap.fromTo([iK, iA], { y: 12 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.05, overwrite: true,
        onStart: () => { iK.textContent = d.k; iA.textContent = d.a; } });
      if (RM || !window.ScrambleTextPlugin) iB.textContent = d.b;
      else gsap.to(iB, { duration: 1.1, ease: 'none', overwrite: true, scrambleText: { text: d.b, chars: CH, revealDelay: 0.15, speed: 0.7 } });
    };
    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => '+=' + innerHeight * (N - 0.2), pin: true, pinSpacing: true, anticipatePin: 1,
      onUpdate: (st) => {
        const p = st.progress * N, i = Math.min(N - 1, Math.floor(p)), local = Math.min(1, p - i);
        if (i !== cur) { const dir = i > cur ? 1 : -1; cur = i; show(i, dir); }
        const strike = gsap.utils.clamp(0, 1, (local - 0.12) / 0.38), light = gsap.utils.clamp(0, 1, (local - 0.25) / 0.35);
        ia.style.setProperty('--st', strike.toFixed(3));
        ia.style.opacity = (1 - 0.55 * strike).toFixed(3);
        ib.style.opacity = (0.22 + 0.78 * light).toFixed(3);
        segs.forEach((sg, k) => { $('b', sg).style.transform = `scaleX(${gsap.utils.clamp(0, 1, p - k).toFixed(3)})`; sg.classList.toggle('on', k === i); });
      },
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
[['#applications', BLACK, BONE]].forEach(([sel, from, to]) => {
  const el = $(sel); if (!el) return;
  gsap.fromTo(el, { backgroundColor: from }, { backgroundColor: to, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: true } });
});

/* ---------- 8 · the hangar, in the Loop's language: dial, phase copy, step bar ---------- */
{
  const stage = $('#hstage');
  if (stage) {
    const st = { p: 0 }, B = [0, 0.1, 0.36, 0.52, 0.74, 1.0001];
    const phs = $$('#products .hph'), steps = $$('#products .hsteps div'), specs = $$('#products .hs'), dialN = $('#hDialN'), arc = $('#hArc');
    const arcD = (t) => { const a = -Math.PI / 2, e = a + Math.PI * 2 * Math.min(0.9999, t), r = 60;
      return `M${66 + r * Math.cos(a)} ${66 + r * Math.sin(a)} A${r} ${r} 0 ${e - a > Math.PI ? 1 : 0} 1 ${(66 + r * Math.cos(e)).toFixed(2)} ${(66 + r * Math.sin(e)).toFixed(2)}`; };
    let cur = 0;
    const go = (i, prev) => {
      const dir = i > prev ? 1 : -1;
      dialN.textContent = String(i + 1).padStart(2, '0');
      if (!RM) gsap.fromTo(dialN, { attr: { y: 76 + 18 * dir }, opacity: 0 }, { attr: { y: 76 }, opacity: 1, duration: 0.55, ease: 'expo.out', overwrite: true });
      phs.forEach((e, k) => {
        const els = $$('.t-label,.t-h2,.t-body', e);
        if (k === i) { gsap.set(e, { autoAlpha: 1 }); gsap.fromTo(els, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: 'expo.out', overwrite: true }); }
        else if (k === prev) gsap.to(els, { y: -14, opacity: 0, duration: 0.3, overwrite: true, onComplete: () => { if (cur !== k) gsap.set(e, { autoAlpha: 0 }); } });
        else gsap.set(e, { autoAlpha: 0 });
      });
      steps.forEach((d, k) => { d.classList.toggle('cur', k === i); d.classList.toggle('done', k < i); });
      specs.forEach((d) => d.classList.toggle('on', +d.dataset.hk === (i >= 4 ? 1 : 0)));
    };
    phs.forEach((e, k) => gsap.set(e, { autoAlpha: k === 0 ? 1 : 0 }));
    ScrollTrigger.create({ trigger: stage, start: 'top top', end: () => '+=' + innerHeight * 5, pin: true, pinSpacing: true, anticipatePin: 1,
      onUpdate: (s) => {
        const p = s.progress; st.p = p; if (window.__hangar) window.__hangar.p = p;
        let i = 0; while (i < 4 && p >= B[i + 1]) i++;
        if (i !== cur) { const prev = cur; cur = i; go(i, prev); }
        arc.setAttribute('d', arcD(p));
        steps.forEach((d, k) => { $('b', d).style.transform = `scaleX(${gsap.utils.clamp(0, 1, (p - B[k]) / (B[k + 1] - B[k])).toFixed(3)})`; });
      } });
    arc.setAttribute('d', arcD(0.001));
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); import('./hangar.js').then(() => { if (window.__hangar) window.__hangar.p = st.p; }); } }, { rootMargin: '150% 0px' });
    io.observe(stage);
  }
}

ScrollTrigger.refresh();
