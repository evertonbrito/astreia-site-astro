import { createIso, fit, mix, ramp, earth, orbit } from './geometry.js';
import { drawMolecule } from './molecule.js';
import { chartPlane, drawCharts } from './charts.js';

const white = '#e0e5e6',
  gold = '#ffb967',
  mint = '#68e1cc';
const slideScale = fit([{ x: -16, y: -40, z: -2.3, w: 32, d: 80, h: 22.3 }], { width: 391 }).scale;
const crystalScale = fit([{ x: -10, y: -34, z: -10, w: 20, d: 68, h: 20 }], { width: 421 }).scale;
const between = (p, q, t) => p.map((v, i) => mix(v, q[i], t));

// All eight steps share a single space. Keep the camera and every dimension
// reversible: no queued timelines, bitmap crossfades or state carried between steps.
export function renderStory(c, step, t, small, view = {}) {
  const { tall, unit = 1 } = view;
  // Stagger the two specimens vertically in portrait, keeping identical scales
  // for Earth and orbit. The silhouettes then fold into the same chart planes.
  const textScale = Math.min(1.65, Math.max(0.7, 0.5 + 0.42 / unit));
  const [mx, my] = tall ? [350, 489] : [227, 261];
  const [cx, cy] = tall ? [571, 48] : [706, 260];
  const gemScale = tall ? crystalScale * 1.38 : crystalScale;
  const labScale = tall ? slideScale * 1.48 : slideScale;
  function fade(opacity, fn) {
    if (opacity <= 0) return;
    c.save();
    c.globalAlpha *= opacity;
    fn();
    c.restore();
  }
  function line(points, color, alpha = 1, dash = [], mask = false) {
    if (alpha <= 0) return;
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    if (mask) {
      c.fillStyle = '#000';
      c.fill();
    }
    const op = c.globalAlpha;
    c.setLineDash(dash);
    c.globalAlpha *= alpha;
    c.strokeStyle = color;
    c.stroke();
    c.globalAlpha = op;
  }
  function text(value, x, y, color = white, align = 'center', size = 18, opacity = 1) {
    if (opacity <= 0) return;
    c.save();
    c.globalAlpha *= opacity;
    c.font = size * textScale + 'px "Geist Mono", Menlo, monospace';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(value, x, y);
    c.restore();
  }
  // Faceted schematic. Only the long axis, parallel to y, is measured.
  function gem(iso, L, d, col) {
    const y = L / 2;
    const ring = (y, r) =>
      [
        [-0.68, -0.88],
        [0.4, -0.88],
        [1, -0.33],
        [1, 0.46],
        [0.55, 0.85],
        [-0.32, 0.85],
        [-1, 0.43],
        [-1, -0.47],
      ].map(([x, z]) => [x * r, y, z * r]);
    const rings = [ring(-y, 0.45 * d), ring(-y + 0.68 * d, d), ring(y - 0.76 * d, d), ring(y, 0.52 * d)];
    const side = (pt, qt, rt) => {
      const [x, y, z] = qt.map((v, i) => v - pt[i]),
        [u, v, w] = rt.map((v, i) => v - pt[i]);
      return y * w - z * v + (z * u - x * w) + (x * v - y * u);
    };
    const faces = [];
    for (let k = 1; k < 4; k++)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        const face = [rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i]];
        if (side(...face) < 0) faces.push({ face, k, i });
      }
    faces.push({ face: rings.at(-1), k: 4, i: -1 });
    for (const { face, k, i } of faces) {
      const points = face.map((p) => iso(...p));
      line([...points, points[0]], col, k === 2 ? 0.87 : 0.96, [], true);
      if (k === 2) {
        const [a, b, d, e] = face;
        // Fine engraved lines follow the facet and stop at its chamfers.
        for (let f of i === 2
          ? [0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.9]
          : i === 3
            ? [0.21, 0.41, 0.61, 0.81]
            : [0.13, 0.87]) {
          line([iso(...between(a, b, f)), iso(...between(e, d, f))], col, 0.29);
        }
      }
    }
    // Shared edges are painted once on top of the black face masks.
    for (const { face } of faces)
      line(
        [...face, face[0]].map((p) => iso(...p)),
        col,
        0.95,
      );
    return rings;
  }
  function dimension(iso, rings, str, k, color, slideEdge) {
    if (k <= 0) return;
    // Rotate into the projected length axis. Measure each extension from the
    // visible edge of its own facet, even as the specimen grows or changes scale.
    const a = iso(0, rings.at(-1)[0][1]);
    const b = iso(0, rings[0][0][1]);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const local = ([x, y]) => [
      (x - a[0]) * cos + (y - a[1]) * sin,
      (y - a[1]) * cos - (x - a[0]) * sin,
    ];
    const points = rings.map(ring => ring.map(vertex => local(iso(...vertex))));
    const edge = (x) => {
      let y = 0;
      function intersect([u, v], [p, q]) {
        if ((u <= x) !== (p <= x)) y = Math.min(y, mix(v, q, (x - u) / (p - u)));
      }
      points.forEach((ring, i) => ring.forEach((point, j) => {
        intersect(point, ring[(j + 1) % ring.length]);
        if (i) intersect(point, points[i - 1][j]);
      }));
      return y;
    };
    const gap = Math.min(26, Math.max(10, 13 / unit));
    const tick = Math.min(8, Math.max(3, 4 / unit));
    // Keep the scale clear of the slide rim, including at the shortest length.
    const rim = slideEdge ? local(slideEdge)[1] - 2 * tick : Infinity;
    const y = Math.min(rim, Math.min(...points.flat().map(p => p[1])) - gap);
    c.save();
    c.translate(...a);
    c.rotate(angle);
    c.globalAlpha *= k;
    c.lineWidth *= 0.9;
    for (const x of [0, length]) {
      line([[x, edge(x) - tick * 0.75], [x, y]], color, 0.55);
      line([[x, y - tick], [x, y + tick]], color);
    }
    line([[0, y], [length, y]], color);
    text(str, length / 2, y - 15 * textScale, color, 'center', 17);
    c.restore();
  }
  function microscope(index, hour, arrival, fold) {
    const color = index ? gold : white;
    const readings = index ? orbit : earth;
    const j = Math.min(5, Math.floor(hour));
    const length = mix(readings[j], readings[j + 1], hour - j);
    const radius = length * 0.124 + 1.9;
    const x = tall ? (index ? 590 : 370) : (index ? 717 : 243);
    const y = tall ? (index ? 50 : 502) : 294;
    const { iso } = createIso({ origin: [x, y], scale: labScale });
    const outline = (z, inset = 0) => [
      iso(-16 + inset, 40 - inset, z),
      iso(-16 + inset, -40 + inset, z),
      iso(16 - inset, -40 + inset, z),
      iso(16 - inset, 40 - inset, z),
    ];
    const plane = [
      chartPlane(index, 0, 65),
      chartPlane(index, 6, 65),
      chartPlane(index, 6, 15),
      chartPlane(index, 0, 15),
    ];
    // The long edge of each slide becomes a time axis, with its own series.
    const corners = outline(0).map((p, i) => between(p, plane[i], fold));
    const support = ramp(0.08, 0.8, arrival) * (1 - ramp(0.78, 1, fold));
    line([...corners, corners[0]], white, 0.69 * support);
    fade(support * (1 - ramp(0, 0.52, fold)), () => {
      const front = outline(-2.3),
        top = outline(0),
        inner = outline(0, 1.8);
      line([front[0], front[3], front[2], front[1]], white, 0.44);
      for (const i of [0, 3, 2, 1]) line([top[i], front[i]], white, 0.44);
      line([...inner, inner[0]], white, 0.32);
      for (let i = -30; i <= 30; i += 2) {
        line([iso(14, i), iso(14 - (i % 10 === 0 ? 2.55 : 0.98), i)], white, i % 10 === 0 ? 0.84 : 0.5);
      }
      for (const y of [-35, 35])
        for (const dx of [-11, 11]) {
          c.beginPath();
          c.ellipse(...iso(dx, y), 3.6, 2.1, 0, 0, Math.PI * 2);
          c.setLineDash([]);
          c.strokeStyle = '#879090';
          c.stroke();
        }
      line([iso(0, 34), iso(0, -34)], color, 0.36, [4, 5]);
    });
    // Start the orbital specimen exactly where the large schematic ended.
    const start = index ? 0 : 0.28;
    const k = ramp(start, 0.94, arrival);
    const initialLength = index ? 68 : 6;
    const r = mix(index ? 10 : 2, radius, k) * (1 - 0.54 * fold);
    const L = mix(initialLength, length, k) * (1 - 0.54 * fold);
    const end = chartPlane(index, 0, readings[0]);
    const center = between([mix(index ? cx : x, x, k), mix(index ? cy : y, y - 0.88 * r * labScale, k)], end, fold);
    center[1] += (index ? -38 : 38) * Math.sin(Math.PI * fold);
    const graph = createIso({ origin: center, scale: mix(gemScale, labScale, k) }).iso;
    const alpha = (index ? 1 : ramp(0.27, 0.58, arrival)) * (1 - ramp(0.14, 0.76, fold));
    fade(alpha, () => {
      const rings = gem(graph, L, r, index && arrival < 0.6 ? interpolateGold(ramp(0, 0.6, arrival)) : color);
      dimension(graph, rings, 'LENGTH', index ? 1 - ramp(0, 0.26, arrival) : 0, mint);
      dimension(
        graph,
        rings,
        Math.round(length) + ' µm',
        ramp(0.53, 0.91, arrival) * (1 - ramp(0, 0.25, fold)),
        color,
        corners[0],
      );
    });
    text(
      index ? 'ORBIT' : 'EARTH',
      tall ? x - 265 : x,
      tall ? y - 152 : 68,
      color,
      tall ? 'left' : 'center',
      20,
      ramp(0.48, 0.89, arrival) * (1 - ramp(0, 0.45, fold)),
    );
    // Retrace the measurements from the common baseline.
    if (fold > 0)
      fade(ramp(0.4, 0.78, fold) * (1 - ramp(0.88, 1, fold)), () => {
        const [u, v] = center,
          s = 7;
        const marks = index
          ? [
              [0, -s],
              [s, 0],
              [0, s],
              [-s, 0],
              [0, -s],
            ]
          : [
              [-s, -s],
              [s, -s],
              [s, s],
              [-s, s],
              [-s, -s],
            ];
        line(
          marks.map(([a, b]) => [u + a, v + b]),
          color,
          1,
          [],
          true,
        );
      });
  }
  function interpolateGold(k) {
    return (
      'rgb(' +
      Math.round(mix(224, 255, k)) +
      ',' +
      Math.round(mix(229, 185, k)) +
      ',' +
      Math.round(mix(230, 103, k)) +
      ')'
    );
  }
  const handoff = step === 3 ? ramp(0, 0.74, t) : step > 3 ? 1 : 0;
  if (step < 3 || handoff < 0.46) {
    const zoom = step === 1 ? 0 : step === 2 ? ramp(0, 0.56, t) : 1;
    const travel = step === 1 ? t : step === 2 ? 1 - 0.96 * ramp(0, 0.82, t) : 0.04;
    const blend = 1 - ramp(0, 0.46, handoff);
    fade(blend, () =>
      drawMolecule(
        c,
        mix(480, mx, zoom),
        mix(263, my, zoom),
        mix(tall ? 835 : 656, tall ? 520 : 364, zoom) * (0.35 + 0.65 * blend),
        travel,
        (view.rx || 0) * (1 - zoom),
        (view.ry || 0) * (1 - zoom),
      ),
    );
    fade(1 - zoom, () => {
      const labelY = tall ? -110 : 46,
        legendY = tall ? 650 : 500;
      text('SUCROSE', 44, labelY, white, 'left', 18);
      text('C₁₂H₂₂O₁₁', 44, labelY + 32, gold, 'left', 19);
      // Keep the element key compact and legible independently of zoom.
      const keySize = Math.min(26, Math.max(8, 12 / unit));
      c.font = '300 ' + keySize + 'px "Söhne", sans-serif';
      c.textBaseline = 'middle';
      ['C', 'O'].forEach((e, i) => {
        const x = 916 - (4.5 - 3 * i) * keySize;
        const radius = keySize * 0.45;
        c.beginPath();
        c.arc(x, legendY, radius, 0, Math.PI * 2);
        c.moveTo(x + radius * 0.4, legendY);
        c.ellipse(x, legendY, radius * 0.4, radius, 0, 0, Math.PI * 2);
        c.strokeStyle = c.fillStyle = i ? gold : white;
        c.stroke();
        c.fillText(e, x + keySize * 0.87, legendY);
      });
    });
    fade(ramp(0.43, 0.74, step === 2 ? t : step === 1 ? 0 : 1) * blend, () => {
      text('MOLECULE', mx, tall ? my + 220 : 465);
      text('CRYSTAL', cx, tall ? cy + 216 : 465);
    });
  }
  if (step === 2)
    fade(ramp(0.27, 0.52, t), () => {
      const m = ramp(0.23, 0.74, t);
      const { iso } = createIso({ origin: [cx, cy], scale: gemScale });
      const L = 30 + m * 38,
        d = 6 + m * 4;
      const rings = gem(iso, L, d, white);
      dimension(iso, rings, 'LENGTH', ramp(0.54, 0.8, t), mint);
    });
  if (step === 3 || step === 4) {
    const hour = step === 3 ? 0 : 6 * ramp(0, 0.57, t);
    const fold = step === 3 ? 0 : ramp(0.7, 1, t);
    for (const index of [1, 0]) microscope(index, hour, handoff, fold);
    fade(ramp(0.69, 1, handoff) * (1 - ramp(0, 0.25, fold)), () => {
      text('PAIR A', 480, tall ? 722 : 453, white, 'center', 16);
      text(+hour.toFixed(1) + ' h', 480, tall ? 765 : 493, mint, 'center', 21);
    });
    fade(ramp(0.6, 1, fold), () => drawCharts(c, 5, 0, small));
  }
  if (step >= 5) drawCharts(c, step, t, small);
}
