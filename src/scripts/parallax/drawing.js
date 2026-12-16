import { createIso, fit } from '../../components/kontra/isometric.js';

export const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const fmt = (n) => +n.toFixed(2);
export const point = (p) => p.map(fmt).join(' ');
export const move = ([x, y], scale = 1) => `translate(${fmt(x)} ${fmt(y)}) scale(${scale})`;
export const group = (position, content, scale) => `<g transform="${move(position, scale)}">${content}</g>`;
export const dot = (p, r, attrs = 'fill="currentColor" stroke="none"') =>
  `<circle vector-effect="non-scaling-stroke" cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="${r}" ${attrs}/>`;
export const line = (d, attrs = '') => `<path vector-effect="non-scaling-stroke" d="${d}" ${attrs}/>`;
export const label = (p, name, anchor = 'middle') =>
  `<text x="${fmt(p[0])}" y="${fmt(p[1])}" text-anchor="${anchor}">${name}</text>`;
export const smooth = (t, a, b) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// Lay out figures and horizontal type on the plane facing the viewer.
// Its horizontal direction is (+x, -y), its vertical direction is -z.
const unit = createIso();
const across = unit.iso(1, -1, 0)[0];
const paper = (u, v) => [u / across, -u / across, -v];
export const at = (u, v) => unit.iso(...paper(u, v));
export const trace = (...points) => unit.pathOf(points, false);
export function sheet(width, height) {
  const bounds = [
    [0, 0],
    [width, height],
  ].map(([x, y]) => {
    const [u, v, z] = paper(x, y);
    return { x: u, y: v, z, w: 0, d: 0, h: 0 };
  });
  return fit(bounds, { width, pad: 0 });
}

// Leader in two runs, with a small registration ring on the actual part.
export function callout(anchor, end, title) {
  const [x, y] = end,
    side = x < anchor[0] ? -1 : 1;
  return (
    line(trace(anchor, at(x - side * 24, y), end), 'opacity=".62"') +
    dot(anchor, 3, 'fill="var(--surface)"') +
    label(at(x, y + (y > anchor[1] ? 16 : -7)), title, side < 0 ? 'start' : 'end')
  );
}

export function show(node, opacity, transform) {
  node.style.display = opacity <= 0 ? 'none' : '';
  if (opacity <= 0) return;
  node.style.opacity = opacity;
  if (transform) node.setAttribute('transform', transform);
}
