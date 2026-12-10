/* Loop test: a small switch to compare the line 3D (loop3d.js) with a rendered video.
   The video follows the same scroll value the 3D uses (window.__loopT, 0..7), both ways.
   It only adds a <video> over the canvas and a fixed pill; nothing else in the layout changes. */
const SRC = '/video/loop.mp4';
const KEY = 'astreia-loop-mode';

export function initLoopVideo() {
  const cv = document.getElementById('l3d');
  const sec = document.getElementById('loop');
  if (!cv || !sec || document.getElementById('lvid')) return;

  const v = document.createElement('video');
  v.id = 'lvid';
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  v.src = SRC;
  cv.after(v);

  const st = document.createElement('style');
  st.textContent = `
#lvid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;background:#000;opacity:0;pointer-events:none;transition:opacity .45s ease;z-index:${getComputedStyle(cv).zIndex === 'auto' ? 'auto' : getComputedStyle(cv).zIndex}}
.lv-on #lvid{opacity:1}
.lv-on #l3d{visibility:hidden}
.lv-on .heatwash,.lv-on #lClouds,.lv-on #lsvg{opacity:0!important}
.lvsw{position:fixed;right:20px;bottom:76px;z-index:9998;display:flex;align-items:center;gap:4px;padding:5px;border-radius:12px;background:rgba(11,13,12,.9);border:1px solid rgba(241,241,236,.16);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:500 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:#F1F1EC;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .35s,transform .35s,visibility .35s}
.lvsw.in{opacity:1;visibility:visible;transform:none}
.lvsw span{padding:0 8px;color:rgba(241,241,236,.5)}
.lvsw button{all:unset;cursor:pointer;padding:9px 11px;border-radius:8px;color:#F1F1EC}
.lvsw button[aria-pressed="true"]{background:#E5602A;color:#0B0D0C}
.lvsw button:focus-visible{outline:1px solid #E5602A;outline-offset:2px}
.lvsw button[disabled]{opacity:.35;cursor:default}
@media(max-width:600px){.lvsw{right:12px;bottom:auto;top:46vh}}`;
  document.head.appendChild(st);

  const sw = document.createElement('div');
  sw.className = 'lvsw';
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Loop view');
  sw.innerHTML = '<span>Loop</span><button type="button" data-m="line">Line</button><button type="button" data-m="video">3D</button>';
  document.body.appendChild(sw);
  const bts = [...sw.querySelectorAll('button')];

  let mode = 'line';
  try { if (localStorage.getItem(KEY) === 'video') mode = 'video'; } catch (e) {}
  let ok = true;

  const apply = () => {
    const on = mode === 'video' && ok;
    sec.classList.toggle('lv-on', on);
    bts.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === (on ? 'video' : 'line'))));
    try { localStorage.setItem(KEY, mode); } catch (e) {}
  };
  bts.forEach(b => b.addEventListener('click', () => { if (b.disabled) return; mode = b.dataset.m; apply(); }));
  v.addEventListener('error', () => { ok = false; bts[1].disabled = true; bts[1].title = 'Video not found'; apply(); });
  apply();

  /* show the pill only while the loop is on screen */
  new IntersectionObserver(es => sw.classList.toggle('in', es.some(e => e.isIntersecting)), { threshold: 0.15 }).observe(sec);

  /* scrub: ease the playhead toward the scroll position */
  let cur = 0, seeking = false;
  v.addEventListener('seeked', () => { seeking = false; });
  const tick = () => {
    requestAnimationFrame(tick);
    if (!sec.classList.contains('lv-on') || !v.duration || v.readyState < 1) return;
    const t = Math.max(0, Math.min(7, window.__loopT || 0));
    const target = (t / 7) * (v.duration - 0.05);
    cur += (target - cur) * 0.2;
    if (Math.abs(cur - target) < 0.004) cur = target;
    if (!seeking && Math.abs(v.currentTime - cur) > 1 / 60) { seeking = true; v.currentTime = cur; }
  };
  requestAnimationFrame(tick);
}
