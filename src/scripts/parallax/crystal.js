import { mix, ramp } from './geometry.js';

// Stylised crystal, with its measured axis along +z. Each plane is a cut
// a*x + b*y + c*z <= d in the unit specimen. Build the facets once.
const prism = [
  [1, 0, 0, 1],
  [0, 1, 0, 0.91],
  [-1, 0, 0, 1],
  [0, -1, 0, 0.86],
  [1, 1, 0, 1.48],
  [1, -1, 0, 1.44],
  [-1, 1, 0, 1.54],
  [-1, -1, 0, 1.4],
  [-1, 0.38, 0, 1.12],
  [0.38, 1, 0, 1.12],
];
const crown = [
  [0.47, 0.03, 1, 1.9208],
  [-0.84, 0.08, 1, 2.1656],
  [-0.72, -0.72, 1, 2],
  [0.26, 1.38, 1, 2.48],
  [1.25, 0.46, 1, 2.38],
  [-0.94, 0.93, 1, 2.92],
  [0.58, -0.73, 1, 2.19],
  [-0.16, 1.08, 1, 2.36],
];
const foot = [
  [0, 0, -1, 2],
  [0.58, 0.58, -1, 2],
  [0.98, 0.15, -1, 2.27],
  [0.09, 1.15, -1, 2.29],
  [-0.4, 0.78, -1, 2.39],
  [0.54, -0.45, -1, 2.29],
];
// Set the aspect ratio and sharpen the crown before testing visibility.
// The foot is at z = 0 and the tip at z = 1 / radius.
const radius = 0.205;
const slope = 1.54;
const cuts = [
  ...prism,
  ...crown.map(([a, b, c, d]) => [a, b, (c * 4 * radius) / slope, d - 2 + 4 / slope]),
  ...foot.map(([a, b, c, d]) => [a, b, c * 4 * radius, d - 2]),
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
const lerp = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const epsilon = 1e-6;

const centroid = (points) => [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);

function makeFacets() {
  const vertices = [];
  for (let i = 0; i < cuts.length; i++) {
    for (let j = i + 1; j < cuts.length; j++) {
      for (let k = j + 1; k < cuts.length; k++) {
        const a = cuts[i],
          b = cuts[j],
          c = cuts[k];
        const bc = cross(b, c),
          ca = cross(c, a),
          ab = cross(a, b);
        const det = dot(a, bc);
        if (Math.abs(det) < epsilon) continue;
        const point = bc.map((v, n) => (a[3] * v + b[3] * ca[n] + c[3] * ab[n]) / det);
        if (cuts.some((plane) => dot(plane, point) > plane[3] + epsilon)) continue;
        if (!vertices.some((p) => p.every((v, n) => Math.abs(v - point[n]) < epsilon))) vertices.push(point);
      }
    }
  }
  const faces = [];
  for (const plane of cuts) {
    // Orthographic view along (1,1,1). The visible faces form a closed silhouette.
    if (plane[0] + plane[1] + plane[2] <= epsilon) continue;
    const points = vertices.filter((p) => Math.abs(dot(plane, p) - plane[3]) < epsilon);
    if (points.length < 3) continue;
    const center = centroid(points);
    const u = cross(plane, Math.abs(plane[2]) > 0.5 ? [1, 0, 0] : [0, 0, 1]);
    const v = cross(plane, u);
    const angle = (p) => {
      const d = p.map((x, i) => x - center[i]);
      return Math.atan2(dot(v, d), dot(u, d));
    };
    points.sort((a, b) => angle(a) - angle(b));
    faces.push({ points, lines: engrave(plane, points, center) });
  }
  // Shared edges are drawn once. Unshared edges trace the silhouette in winding order.
  const edges = new Map();
  for (const { points } of faces) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length];
      const u = vertices.indexOf(a),
        v = vertices.indexOf(b);
      const key = Math.min(u, v) * vertices.length + Math.max(u, v);
      if (edges.has(key)) edges.get(key).shared = true;
      else edges.set(key, { a, b });
    }
  }
  const shared = [],
    boundary = new Map();
  for (const { a, b, shared: internal } of edges.values()) {
    if (internal) shared.push([a, b]);
    else boundary.set(a, b);
  }
  const outline = [boundary.keys().next().value];
  for (let i = 0; i < boundary.size; i++) outline.push(boundary.get(outline.at(-1)));
  const tip = vertices.reduce((a, b) => (a[2] > b[2] ? a : b));
  return { faces, outline, shared, tip };
}

// Engraving stays on the facet as the shaft elongates. A line at fractional
// height or width is clipped against the real edges, including bevels.
function section(points, axis, fraction) {
  const values = points.map((p) => dot(p, axis));
  const level = mix(Math.min(...values), Math.max(...values), fraction);
  const ends = [];
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    const below = values[i] < level;
    if (below !== values[j] < level) {
      ends.push(lerp(points[i], points[j], (level - values[i]) / (values[j] - values[i])));
    }
  }
  return ends;
}

// Precompute the vectors once. Only projection and level of detail vary on scroll.
function engrave(plane, points, center) {
  const lines = [];
  const hatch = (axis, f, alpha, part = 1, fine = false) => {
    const ends = section(points, axis, f);
    if (ends.length === 2) lines.push({ path: [ends[0], lerp(...ends, part)], alpha, fine });
  };
  const across = [-plane[1], plane[0], 0];
  if (plane[2] === 0) {
    const weight = plane[0] > plane[1] ? 0.3 : 0.18;
    for (const f of [0.16, 0.86]) hatch(across, f, weight);
    for (const f of [0.05, 0.09, 0.31, 0.62, 0.78, 0.94]) hatch(across, f, weight, 1, true);
    for (const f of [0.14, 0.165, 0.57, 0.81]) hatch([0, 0, 1], f, 0.32, f === 0.57 ? 0.64 : 1);
    for (const f of [0.2, 0.22, 0.26, 0.84, 0.87]) hatch([0, 0, 1], f, 0.2, 0.48, true);
  } else {
    if (plane[2] > 0) {
      if (plane[1] > 1.3 || plane[0] < 0 || plane[1] < 0) {
        const normal = [plane[0], plane[1], 0];
        for (const f of [0.12, 0.17, 0.23, 0.32, 0.46, 0.76, 0.82, 0.86])
          hatch(normal, f, plane[0] < 0 ? 0.23 : 0.36);
      } else {
        for (const f of [0.11, 0.175, 0.29, 0.71, 0.8]) hatch(across, f, 0.21);
      }
    }
    const path = points.map((p) => lerp(p, center, 0.12));
    lines.push({ path: [...path, path[0]], alpha: 0.48 });
  }
  return lines;
}

const mesh = makeFacets();
export function drawCrystal({ iso, length, color, unit, line }) {
  const r = radius * length;
  const point = ([x, y, z]) => iso(r * x, r * y, r * z);
  line(mesh.outline.map(point), color, 1, [], true);
  for (const { points, lines } of mesh.faces) {
    const xs = points.map((p) => point(p)[0]);
    const w = (Math.max(...xs) - Math.min(...xs)) * unit;
    const detail = ramp(5, 22, w);
    if (!detail) continue;
    const wide = ramp(30, 62, w);
    for (const { path, alpha, fine } of lines) {
      if (!fine || wide) line(path.map(point), color, alpha * detail * (fine ? wide : 1));
    }
  }
  for (const edge of mesh.shared) line(edge.map(point), color, 0.88);
  return point(mesh.tip);
}
