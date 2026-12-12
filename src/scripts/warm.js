/* Warm-up: once per visit, after the page is ready and the browser is idle,
   download the other pages and what they need (styles, scripts, images, videos, 3D models)
   into the browser cache, so moving between pages does not wait on the network again. */
const KEY = 'astreia-warm-v1';
const conn = navigator.connection || {};
const slow = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');

const seen = new Set();
const same = u => { try { const x = new URL(u, location.href); return x.origin === location.origin ? x.href.split('#')[0] : null; } catch { return null; } };
const get = async (u, as) => {
  if (!u || seen.has(u)) return null; seen.add(u);
  try { const r = await fetch(u, { priority: 'low', credentials: 'same-origin' }); return as === 'text' ? await r.text() : (await r.arrayBuffer(), null); } catch { return null; }
};
const idle = () => new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }));

async function pool(list, n, fn) {
  const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { await fn(q.shift()); await idle(); } }));
}

function assetsOf(html, base) {
  const doc = new DOMParser().parseFromString(html, 'text/html'), out = [];
  const add = u => { const a = u && same(new URL(u, base).href); a && out.push(a); };
  doc.querySelectorAll('link[rel=stylesheet],link[rel=modulepreload]').forEach(l => add(l.getAttribute('href')));
  doc.querySelectorAll('script[src]').forEach(s => add(s.getAttribute('src')));
  doc.querySelectorAll('img').forEach(i => add(i.currentSrc || i.getAttribute('src')));
  doc.querySelectorAll('video[poster]').forEach(v => add(v.getAttribute('poster')));
  if (!slow) doc.querySelectorAll('video source[src], video[src]').forEach(v => add(v.getAttribute('src')));
  doc.querySelectorAll('[data-kx3]').forEach(e => { try { add(JSON.parse(e.dataset.kx3).model); } catch {} });
  return out;
}

async function run() {
  try { if (sessionStorage.getItem(KEY)) return; } catch {}
  // pages: every internal link in the menu and on this page that stays inside this section of the site
  const root = location.pathname.replace(/\/[^/]*$/, '').replace(/\/v3(\/.*)?$/, '/v3');
  const pages = [...new Set([...document.querySelectorAll('a[href]')].map(a => same(a.getAttribute('href')))
    .filter(u => u && new URL(u).pathname.startsWith(root) && !/\.(pdf|zip|mp4)$/i.test(u) && u !== location.href.split('#')[0]))];
  const assets = [];
  await pool(pages, 2, async u => { const h = await get(u, 'text'); h && assets.push(...assetsOf(h, u)); });
  // scripts also load parts of themselves later (the 3D viewer): fetch those pieces too
  const js = [...new Set(assets)].filter(u => /\.js$/.test(u));
  while (js.length) {
    const batch = js.splice(0);
    await pool(batch, 2, async u => {
      const t = await get(u, 'text'); if (!t) return;
      for (const m of t.matchAll(/["'`](\.{1,2}\/[\w.\-]+\.js)["'`]/g)) { const a = same(new URL(m[1], u).href); a && !seen.has(a) && !js.includes(a) && js.push(a); }
    });
  }
  // light things first, heavy media last
  const heavy = u => /\.(mp4|webm|glb|gltf)$/i.test(u);
  const rest = [...new Set(assets)].filter(u => !seen.has(u));
  await pool(rest.filter(u => !heavy(u)), 3, get);
  await pool(rest.filter(heavy), 1, get);
  try { sessionStorage.setItem(KEY, '1'); } catch {}
}

const start = () => setTimeout(() => idle().then(run), 1200);
(window.__astreiaReady || !document.getElementById('apre')) ? start() : addEventListener('astreia:ready', start, { once: true });
