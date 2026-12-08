/* Feature blocks: one active point at a time. The point, its panel rows and its visual
   change together; the list turns over by itself while the block is on screen, and stops
   for good once someone picks a point. */
import { gsap } from 'gsap';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DUR = 6;

document.querySelectorAll('[data-fb]').forEach((sec) => {
  const $$ = (s) => [...sec.querySelectorAll(s)];
  const items = $$('.ka li'), figs = $$('.fbf'), groups = $$('.ixg[data-i]'), tabs = $$('.ixr[data-i]'), count = sec.querySelector('.ixh b');
  const N = items.length;
  let cur = 0, auto = !RM, tw = null, seen = false;

  const set = (i, user) => {
    if (user) auto = false;
    cur = i;
    items.forEach((li, k) => {
      const on = k === i;
      li.classList.toggle('on', on);
      li.querySelector('button').setAttribute('aria-expanded', on);
      const p = li.querySelector('p');
      gsap.to(p, { height: on ? 'auto' : 0, opacity: on ? 1 : 0, duration: RM ? 0 : 0.55, ease: 'expo.out', overwrite: true });
      const bar = li.querySelector('b');
      gsap.killTweensOf(bar);
      gsap.set(bar, { scaleY: on && !auto ? 1 : 0 });
    });
    figs.forEach((f, k) => {
      const on = k === i;
      f.classList.toggle('on', on);
      if (!RM) gsap.fromTo(f, on ? { opacity: 0, filter: 'blur(10px)', scale: 0.985 } : {}, on ? { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.8, ease: 'expo.out', overwrite: true } : { opacity: 0, duration: 0.3, overwrite: true });
    });
    groups.forEach((g, k) => g.classList.toggle('on', k === i));
    tabs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i); });
    const g = groups[i];
    if (g && count) count.textContent = String(g.children.length).padStart(2, '0');
    if (g && !RM) gsap.fromTo(g.children, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.04, ease: 'expo.out' });
    if (auto && seen) run();
  };

  /* the bar of the active point fills over DUR seconds, then the next point takes over */
  const run = () => {
    tw && tw.kill();
    const bar = items[cur].querySelector('b');
    tw = gsap.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: DUR, ease: 'none', onComplete: () => auto && set((cur + 1) % N) });
  };

  items.forEach((li, k) => li.querySelector('button').addEventListener('click', () => { tw && tw.kill(); set(k, true); }));
  tabs.forEach((t) => t.addEventListener('click', () => { tw && tw.kill(); set(+t.dataset.i, true); }));
  sec.addEventListener('pointerenter', () => tw && tw.pause());
  sec.addEventListener('pointerleave', () => tw && auto && tw.resume());

  /* the comparison slider counts as a pick */
  $$('.cmp input').forEach((r) => r.addEventListener('pointerdown', () => { auto = false; tw && tw.kill(); }));

  items.forEach((li, k) => gsap.set(li.querySelector('p'), { height: k === 0 ? 'auto' : 0, opacity: k === 0 ? 1 : 0 }));
  figs.forEach((f, k) => gsap.set(f, { opacity: k === 0 ? 1 : 0 }));
  if (groups[0] && count) count.textContent = String(groups[0].children.length).padStart(2, '0');

  new IntersectionObserver((es) => {
    const v = es[0].isIntersecting;
    if (v && !seen) { seen = true; if (auto) run(); }
    else if (tw) v && auto ? tw.resume() : tw.pause();
  }, { threshold: 0.35 }).observe(sec);
});
