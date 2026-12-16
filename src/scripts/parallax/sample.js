import { createIso, depthSort } from '../../components/kontra/isometric.js';
import { at, dot, fmt, group, label, line, move, point, series, show, smooth, trace } from './drawing.js';

const k = createIso({ precision: 1 });
const polar = (r, a) => at(r * Math.cos(a), r * Math.sin(a));

// Rounded, slightly irregular cell membrane on the tangent plane.
function membrane(radius, phase) {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 9;
    return polar(radius * (1 + 0.09 * Math.sin(3 * a + phase) + 0.04 * Math.cos(5 * a)), a);
  });
  const mid = (i) => pts[i].map((v, j) => (v + pts[(i + 1) % pts.length][j]) / 2);
  return `M${point(mid(8))}` + pts.map((p, i) => `Q${point(p)} ${point(mid(i))}`).join('') + 'Z';
}

export function cells() {
  const count = 48;
  const membraneShapes = series(
    3,
    (i) =>
      `<g id="px-cell-${i}">
      ${line(membrane(22.5, i * 2), 'fill="var(--top)"')}
      ${line(membrane(20, i * 2), 'stroke-dasharray="18 5 8 45" opacity=".54"')}
      ${line(membrane(10, i + 2), 'fill="currentColor" fill-opacity=".06"')}
      ${dot(at(-1, 1), 6, 'opacity=".65"')}
      ${dot(at(1, 0), 1.7)}
      ${series(11, (j) => dot(polar(12 + ((j * 3.75) % 6), j * 2.4 + i), 0.38 + (j % 3) * 0.2))}
    </g>`
  );
  // Fibonacci distribution on the visible hemisphere. A tangent disk's
  // radial axis foreshortens by its normal's component toward the viewer.
  function surface(n, detail) {
    return series(n, (i) => {
      const z = (i + 0.5) / n;
      const a = i * 2.399963;
      const centre = polar(96 * Math.sqrt(1 - z * z), a);
      const tilt = `${move(centre)} rotate(${fmt((a * 180) / Math.PI)}) scale(${fmt(0.26 + 0.74 * z)} 1)`;
      const face = detail
        ? `<use href="#px-cell-${i % 3}"/>`
        : dot(at(0, 0), 29, 'fill="var(--surface)"') + dot(at(0, 0), 13, 'opacity=".79"');
      return `<g transform="${tilt}" opacity="${fmt(0.45 + 0.55 * z)}">${face}</g>`;
    });
  }
  return `${membraneShapes}
    <g id="px-sphere">${surface(count, true)}</g>
    <g id="px-small">${surface(25, false)}</g>
    <g id="px-flat">${series(15, (i) => {
      const centre = polar(Math.sqrt(i) * 21, i * 2.4);
      return `<g transform="${move(centre)} rotate(${i * 41}) scale(1.45 .74)"><use href="#px-cell-${i % 3}"/></g>`;
    })}</g>`;
}

// A small capped sample vial and its etched scale.
function vial() {
  const body = { x: 0, y: 0, z: 0, radius: 8, h: 32 };
  const cap = { ...body, z: 32, radius: 9.5, h: 7 };
  const shells = depthSort([body, cap], (p) => ({
    ...p,
    x: -p.radius,
    y: -p.radius,
    w: 2 * p.radius,
    d: 2 * p.radius,
  }));
  return (
    shells
      .map((part) => {
        const shell = k.cylinder(part);
        return (
          line(shell.left + shell.right, 'fill="var(--top)" stroke="none"') +
          line(shell.edges) +
          line(shell.top, 'fill="var(--top)"')
        );
      })
      .join('') +
    line(k.ring('z', [0, 0, 39], 6.5) + k.ring('z', [0, 0, 6], 8), 'opacity=".6"') +
    series(7, (i) =>
      line(k.seg(k.iso(1, 7.9, i * 3 + 10), k.iso(i % 2 ? 3 : 4, 7.4, i * 3 + 10)), 'opacity=".72"')
    )
  );
}

export function sample(w, h, landing) {
  const tall = w / h < 1.25;
  const r = tall ? Math.min(w * 0.32, h * 0.255) : Math.min(w * 0.2, h * 0.404);
  const cx = tall ? w * 0.5 : w * 0.414,
    cy = tall ? h * 0.32 : h * 0.5;
  const small = r * (tall ? 0.34 : 0.265);
  const vialScale = Math.max(0.52, r / 145);
  const top = 48 * vialScale + 3;
  const feed = tall
    ? at(cx - r * 1.17, Math.max(top, cy - r * 0.96))
    : at(cx - Math.max(r * 1.74, r + 54), Math.max(top, cy - r * 0.53));
  const anchor = at(cx - r * 0.74, cy - r * 0.66);
  const routes = [0, 1]
    .map((i) => {
      const sign = i ? 1 : -1;
      const x = tall ? cx + sign * w * 0.245 : cx + Math.min(w * 0.365, r * 2.38);
      const y = tall
        ? Math.min(h - small - 26, h * 0.808)
        : cy + sign * Math.min(h * 0.25, h / 2 - small - 26);
      const caption = h < 181 ? at(x + small + 10, y + 4) : at(x, y + small + 21);
      const start = tall ? at(cx + sign * r * 0.48, cy + r * 0.87) : at(cx + r * 0.946, cy + sign * r * 0.32);
      const end = tall ? at(x, y - small) : at(x - small, y);
      const d = trace(start, end);
      return `<g color="var(--${i ? 'iso-accent' : 'ground'})">
      ${line(d, 'opacity=".54"')}
      ${line(d, 'class="px-flow" stroke-dasharray="1 11"')}
      ${dot(start, 2)}
      ${group(at(x, y), '<use href="#px-small"/>', small / 100)}
      ${label(caption, i ? 'TESSERA  ·  µg' : 'EARTH  ·  1g', h < 181 ? 'start' : 'middle')}
    </g>`;
    })
    .join('');
  const ticks = series(120, (i) => {
    const a = (i * Math.PI) / 60;
    return k.seg(polar(115, a), polar(i % 10 === 0 ? 120 : 116, a));
  });
  const source =
    line(trace(feed, at(anchor[0], feed[1]), anchor), 'opacity=".58"') +
    dot(anchor, 2.3) +
    group(feed, vial(), vialScale) +
    (tall ? '' : label(at(feed[0], feed[1] + 30), 'CELL SAMPLE'));
  return {
    markup: `<g class="px-sample">
      <g class="px-branches">${source}${routes}</g>
      <g class="px-specimen">
        ${dot(at(0, 0), 110, 'stroke-dasharray="2 6" opacity=".35"')}
        ${line(ticks, 'opacity=".55"')}
        <use href="#px-sphere"/>
      </g>
    </g>`,
    bind(root) {
      const stage = root.querySelector('.px-sample');
      const branches = stage.querySelector('.px-branches');
      const body = stage.querySelector('.px-specimen');
      return (t) => {
        const exit = smooth(t, 0.09, 0.85);
        show(stage, 1 - smooth(t, 0.57, 0.84));
        if (t >= 0.84) return;
        show(branches, 1 - smooth(t, 0.06, 0.4));
        const position = at(cx + (landing[0] - cx) * exit, cy + (landing[1] - cy) * exit);
        body.setAttribute(
          'transform',
          move(position, (r / 100) * (1 - 0.95 * exit)) + ` rotate(${fmt(16 * t + 17 * exit)})`
        );
      };
    },
  };
}
