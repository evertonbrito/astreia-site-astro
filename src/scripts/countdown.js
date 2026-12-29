// Mission 1. Particle typography inspired by Countdown Vapor Digits
// (nikolas-sapa, MIT). Move the grains directly between successive glyphs.
const clamp = t => Math.max(0, Math.min(1, t));
const smooth = t => t * t * (3 - 2 * t);
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// Sample all ten figures on the same staggered grid. A grid cell keeps its
// identity across figures, including where their strokes overlap.
function sampleFont(font, size, width, height) {
  const mask = document.createElement('canvas');
  const scale = 3;
  mask.width = Math.ceil(width * scale);
  mask.height = Math.ceil(height * scale);
  const ink = mask.getContext('2d', { willReadFrequently: true });
  ink.scale(scale, scale);
  ink.font = font;
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  const pitch = Math.max(1.65, Math.min(3.6, size / 42));
  const rowHeight = pitch * Math.sqrt(3) / 2;
  const columns = Math.floor(width / pitch);
  const rows = Math.floor(height / rowHeight);
  const glyphs = Array.from({ length: 10 }, (_, n) => {
    ink.clearRect(0, 0, width, height);
    ink.fillText(String(n), width / 2, height / 2);
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    const dots = new Map();
    for (let row = 0; row < rows; row++) {
      const y = height / 2 + (row - (rows - 1) / 2) * rowHeight;
      for (let col = 0; col < columns; col++) {
        const x = width / 2 + (col - (columns - 1) / 2 + (row % 2 ? .25 : -.25)) * pitch;
        const i = Math.floor(y * scale) * mask.width + Math.floor(x * scale);
        if (pixels[i * 4 + 3] > 110) dots.set(row * columns + col, { x, y });
      }
    }
    return dots;
  });
  return { pitch, glyphs };
}

function nearest(dots, point) {
  let best = 0, min = Infinity;
  for (let i = 0; i < dots.length; i++) {
    const d = distance2(dots[i], point);
    if (d < min) { min = d; best = i; }
  }
  return best;
}

// Anchor the common strokes. Pair the rest locally, then swap destinations
// where that reduces the total squared distance travelled.
function routes(from, to, size) {
  const shared = [], sources = [], targets = [];
  for (const [id, pt] of from) (to.has(id) ? shared : sources).push(pt);
  for (const [id, pt] of to) if (!from.has(id)) targets.push(pt);

  const growing = targets.length > sources.length;
  const pool = growing ? targets : sources;
  const pairs = (growing ? sources : targets).map(a => {
    const [b] = pool.splice(nearest(pool, a), 1);
    return growing ? { a, b } : { a: b, b: a };
  });
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    for (let j = 0; j < i; j++) {
      const q = pairs[j];
      if ((p.a.x - q.a.x) * (p.b.x - q.b.x) + (p.a.y - q.a.y) * (p.b.y - q.b.y) < 0) {
        [p.b, q.b] = [q.b, p.b];
      }
    }
  }

  // Extra grains split from or merge into a nearby stroke, so even 1 ↔ 0
  // never needs a second, fading copy of the entire number.
  const anchors = [...(growing ? from : to).values()];
  for (const pt of pool) {
    const anchor = anchors[nearest(anchors, pt)];
    pairs.push(growing ? { a: anchor, b: pt, split: true } : { a: pt, b: anchor, merge: true });
  }

  // Let a few grains on shared strokes join the wave, even for similar
  // shapes such as 6 and 5. Leave the rest as a readable outline.
  const fixed = [];
  shared.forEach((pt, i) => {
    if (i % 3) fixed.push(pt);
    else pairs.push({ a: pt, b: pt });
  });
  const paths = pairs.map(({ a, b, split, merge }, i) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    // Successive grains fan out at the golden angle. Their paths are
    // deterministic and scale with the type, including on small screens.
    const angle = i * Math.PI * (3 - Math.sqrt(5)) + a.y / size;
    const phase = Math.sin(a.x * 1.7 + b.y * 2.3 + i);
    const spread = size * (.045 + .18 * ((phase + 1) / 2) ** 2);
    return {
      x: a.x, y: a.y, dx, dy, split, merge,
      arcX: Math.cos(angle) * spread - dy * .18,
      arcY: Math.sin(angle) * spread * 1.25 + dx * .16 - size * .08,
      delay: 130 * (1 - a.y / size) + 25 * a.x / size + 15 * phase,
      duration: 545 + 120 * Math.sqrt(distance / size) + 28 * phase
    };
  });
  return { fixed, paths };
}

function particleDisplay(root, digits, reduce, signal) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  canvas.className = 'kvc';
  canvas.setAttribute('aria-hidden', 'true');
  root.append(canvas);

  const cache = new Map();
  let cells = [], font, scaleX, scaleY, size, frame = 0, entrance = 0;
  let visible = false, entered = false;
  const canDraw = () => !signal.aborted && visible && !document.hidden && !reduce.matches && cells.length > 0;

  function paint(cell, now) {
    const { width, height, move } = cell;
    const radius = font.pitch * (size < 60 ? .365 : .335);
    ctx.setTransform(scaleX, 0, 0, scaleY, cell.x * scaleX, cell.y * scaleY);
    const bleed = height * .15;
    ctx.clearRect(-1, -bleed, width + 2, height + bleed * 2);
    ctx.beginPath();

    function dot(x, y, weight = 1) {
      if (entrance) {
        // A single wave draws the timer on entry, left to right.
        const u = clamp((now - entrance - cell.index * 28 - 90 * y / height) / 560);
        const drift = (1 - smooth(u)) * size;
        x += drift * (.12 * Math.sin(y * .13) - .04);
        y -= drift * (.16 + .06 * Math.cos(x * .23));
        weight *= smooth(clamp(u * 1.6));
      }
      const r = radius * weight;
      if (r < .05) return;
      x = Math.max(r, Math.min(width - r, x));
      y = Math.max(r - bleed, Math.min(height + bleed - r, y));
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 2 * Math.PI);
    }

    if (!move) {
      for (const pt of font.glyphs[cell.value].values()) dot(pt.x, pt.y);
    } else {
      for (const pt of move.fixed) dot(pt.x, pt.y);
      let settled = true;
      for (const p of move.paths) {
        const u = clamp((now - cell.start - p.delay) / p.duration);
        if (u < 1) settled = false;
        // Zero velocity at both ends, with a small overshoot before settling.
        const envelope = (u * (1 - u)) ** 2;
        const travel = smooth(u) + 4.25 * envelope;
        const arc = 16 * envelope;
        const turn = .8 * (u - .5);
        const x = p.x + p.dx * travel, y = p.y + p.dy * travel;
        const offsetX = arc * (p.arcX - turn * p.arcY);
        const offsetY = arc * (p.arcY + turn * p.arcX);
        // Ease the outward drift near the cell edges instead of clipping it.
        const roomX = Math.max(1, (offsetX < 0 ? x : width - x) - radius);
        const roomY = Math.max(1, (offsetY < 0 ? y : height - y) + bleed - radius);
        const weight = p.split ? smooth(clamp(2 * u)) : p.merge ? smooth(clamp(2 - 2 * u)) : 1;
        dot(x + roomX * Math.tanh(offsetX / roomX), y + roomY * Math.tanh(offsetY / roomY), weight * (1 - .28 * arc));
      }
      if (settled) cell.move = null;
    }
    ctx.fill();
  }

  function render(now) {
    for (const cell of cells) if (entrance || cell.move) paint(cell, now);
    if (now - entrance >= 900) entrance = 0;
    frame = entrance || cells.some(cell => cell.move) ? requestAnimationFrame(render) : 0;
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = entrance = 0;
    if (!canDraw()) return;
    const now = performance.now();
    if (!entered) {
      entrance = now;
      entered = true;
      frame = requestAnimationFrame(render);
    }
    for (const cell of cells) {
      cell.move = null;
      cell.value = digits[cell.index].textContent;
      paint(cell, now);
    }
  }

  function layout() {
    const style = getComputedStyle(digits[0]);
    const face = [style.fontWeight, style.fontSize, style.fontFamily].join(' ');
    size = parseFloat(style.fontSize);
    ctx.font = face;
    const widest = Math.max(...Array.from('0123456789', d => ctx.measureText(d).width));
    root.style.setProperty('--dw', Math.ceil(widest + 1) + 'px');
    const box = root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // Sample glyphs in local pixels even while the section scales into view.
    const width = root.clientWidth, height = root.clientHeight;
    const sx = width / box.width, sy = height / box.height;
    cells = digits.map((digit, index) => {
      const r = digit.getBoundingClientRect();
      return { index, x: (r.left - box.left) * sx, y: (r.top - box.top) * sy, width: r.width * sx, height: r.height * sy };
    });
    const dpr = Math.max(2, Math.min(3, devicePixelRatio));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scaleX = canvas.width / width;
    scaleY = canvas.height / height;
    ctx.fillStyle = style.color;
    font = sampleFont(face, size, cells[0].width, cells[0].height);
    cache.clear();
    root.classList.add('kvon');
    sync();
  }

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(layout);
  visibility.observe(root);
  document.fonts.ready.then(() => {
    if (!signal.aborted) resize.observe(root);
  });
  signal.addEventListener('abort', () => {
    visibility.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
  });

  function update(now) {
    if (!canDraw()) return;
    let carry = 0;
    for (let i = cells.length - 1; i >= 0; i--) {
      const cell = cells[i], next = digits[i].textContent;
      if (cell.value === next) continue;
      const key = cell.value + next;
      if (!cache.has(key)) cache.set(key, routes(font.glyphs[cell.value], font.glyphs[next], size));
      cell.move = cache.get(key);
      cell.value = next;
      cell.start = now + Math.min(carry++ * 30, 90);
    }
    if (!frame) frame = requestAnimationFrame(render);
  }
  return { update, sync };
}

export function initCountdown(root, signal) {
  const target = Date.parse(root.dataset.target);
  const tag = root.closest('.knxs')?.querySelector('.knx-t');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const digits = [];
  for (const group of root.querySelectorAll('b[data-u]')) {
    group.parentElement.setAttribute('aria-hidden', 'true');
    group.replaceChildren();
    for (let i = 0; i < Number(group.dataset.n); i++) {
      const digit = document.createElement('span');
      digit.dataset.vcDigit = '';
      group.append(digit);
      digits.push(digit);
    }
  }
  const live = document.createElement('span');
  live.className = 'kvh';
  root.append(live);
  let display, timer, last;

  function tick(reset = false) {
    clearTimeout(timer);
    const remaining = Math.max(0, target - Date.now());
    const s = Math.ceil(remaining / 1000);
    if (s !== last) {
      const units = [Math.min(999, Math.floor(s / 86400)), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
      const parts = units.map((n, i) => String(n).padStart(i ? 2 : 3, '0'));
      const text = parts.join('');
      if (tag) {
        const [days, hours, minutes, seconds] = parts;
        tag.textContent = `T− ${days}D ${hours}H ${minutes}M ${seconds}S`;
      }
      digits.forEach((digit, i) => {
        if (digit.textContent !== text[i]) digit.textContent = text[i];
      });
      const labels = ['day', 'hour', 'minute', 'second'];
      live.textContent = units.map((n, i) => n + ' ' + labels[i] + (n === 1 ? '' : 's')).join(', ') + ' to Mission 1';
    }
    if (reset || s !== last) {
      if (!reset && last === s + 1) display?.update(performance.now());
      else display?.sync();
      last = s;
    }
    if (s && !document.hidden) timer = setTimeout(tick, (remaining % 1000 || 1000) + 5);
  }

  function resume() {
    if (!reduce.matches) display ??= particleDisplay(root, digits, reduce, signal);
    tick(true);
  }
  reduce.addEventListener('change', resume, { signal });
  document.addEventListener('visibilitychange', resume, { signal });
  signal.addEventListener('abort', () => clearTimeout(timer));
  resume();
}
