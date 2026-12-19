import { createIso, fit, mix, ramp, earth, orbit } from './geometry.js';
import { drawCrystal } from './crystal.js';
import { drawMolecule } from './molecule.js';
import { chartPlane, drawCharts } from './charts.js';
import { titleFont, bodyFont } from './typography.js';

const white = '#e0e5e6',
  gold = '#ffb967',
  mint = '#68e1cc';
const slideScale = fit([{ x: -16, y: -16, z: -1.6, w: 32, d: 32, h: 61.6 }], { width: 260 }).scale;
const crystalScale = fit([{ x: -14, y: -14, z: 0, w: 28, d: 28, h: 68 }], { width: 226 }).scale;
const rulerPoint = (iso, z = 0) => iso(18.5, -18.5, z);
const between = (p, q, t) => p.map((v, i) => mix(v, q[i], t));

// All eight steps share a single space. Keep the camera and every dimension
// reversible: no queued timelines, bitmap crossfades or state carried between steps.
export function renderStory(c, step, t, small, view = {}) {
  const { tall, unit = 1 } = view;
  // Both specimens share a baseline and a scale, including in portrait.
  const textScale = Math.min(1.65, Math.max(0.7, 0.5 + 0.42 / unit));
  const [mx, my] = tall ? [480, 489] : [227, 261];
  const [cx, cy] = tall ? [402, 190] : [646, 416];
  const gemScale = tall ? crystalScale * 1.28 : crystalScale;
  const labScale = tall ? slideScale * 1.56 : slideScale;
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
  function text(font, value, x, y, color = white, align = 'center', size = 18, opacity = 1) {
    if (opacity <= 0) return;
    c.save();
    c.globalAlpha *= opacity;
    c.font = font(size * textScale);
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(value, x, y);
    c.restore();
  }
  // One upright axis for the length schematic and both calibrated scales.
  // Project the endpoints with the same camera used for the crown and foot.
  function specimen(iso, length, color, schematic, measured = 0) {
    const [x, bottom] = rulerPoint(iso);
    const [center] = iso(0, 0);
    const [tip, top] = drawCrystal({ iso, length, color, unit, line });
    const tick = 6 * textScale;
    const segment = (x1, y1, x2, y2, ink, opacity, dash) =>
      line(
        [
          [x1, y1],
          [x2, y2],
        ],
        ink,
        opacity,
        dash,
      );
    fade(schematic, () => {
      for (const [edge, y] of [
        [tip, top],
        [center, bottom],
      ]) {
        segment(edge, y, x - tick, y, mint, 0.48);
        segment(x - tick, y, x + tick, y, mint);
      }
      segment(x, top, x, bottom, mint);
      text(titleFont, 'LENGTH', x + 2 * tick, (top + bottom) / 2, mint, 'left', 15);
    });
    fade(measured, () => {
      segment(center, bottom, x + tick, bottom, color, 0.5);
      segment(tip, top, x, top, color, 0.64, [4, 4]);
      segment(x, rulerPoint(iso, 60)[1], x, bottom, color, 0.29);
      segment(x, top, x, bottom, color, 0.98);
      for (let z = 0; z <= 60; z += 2) {
        const y = rulerPoint(iso, z)[1];
        const major = z % 10 === 0;
        const active = mix(0.55, 1, ramp(z - 1, z, length));
        segment(x - (major ? 2 : 0.84) * tick, y, x, y, color, (major ? 0.9 : 0.46) * active);
      }
      const label = Math.round(length) + ' µm';
      if (tall) {
        text(bodyFont, '0', x, bottom + 3 * tick, color, 'center', 14, 0.65);
        text(bodyFont, label, x - 3 * tick, top - 3 * tick, color, 'right', 18);
      } else {
        text(bodyFont, '0', x + 2 * tick, bottom, color, 'left', 14, 0.65);
        text(bodyFont, label, x + 2 * tick, top, color, 'left', 18);
      }
    });
  }

  function slide(iso, index, arrival, fold) {
    const outline = (z, inset = 0) => [
      iso(-16 + inset, 16 - inset, z),
      iso(-16 + inset, -16 + inset, z),
      iso(16 - inset, -16 + inset, z),
      iso(16 - inset, 16 - inset, z),
    ];
    // The rear edge of each slide becomes the time axis of its series.
    const plane = [
      chartPlane(index, 0, 65),
      chartPlane(index, 6, 65),
      chartPlane(index, 6, 15),
      chartPlane(index, 0, 15),
    ];
    const top = outline(0);
    const corners = top.map((p, i) => between(p, plane[i], fold));
    const support = ramp(0.08, 0.8, arrival) * (1 - ramp(0.78, 1, fold));
    line([...corners, corners[0]], white, 0.65 * support);
    fade(support * (1 - ramp(0, 0.37, fold)), () => {
      const front = outline(-1.6),
        inner = outline(0, 1.35);
      line([front[0], front[3], front[2]], white, 0.58);
      for (const i of [0, 3, 2]) line([top[i], front[i]], white, 0.58);
      line([...inner, inner[0]], white, 0.29);
      for (const r of [13.6, 12.6]) {
        const ring = Array.from({ length: 73 }, (_, i) => {
          const a = (i * Math.PI) / 36;
          return iso(r * Math.cos(a), r * Math.sin(a));
        });
        line(ring, white, r === 13.6 ? 0.52 : 0.24);
      }
      for (const dx of [-11, 11]) {
        for (const dy of [-11, 11]) {
          if (dx > 0 && dy < 0) continue;
          line([iso(dx - 1.1, dy), iso(dx + 1.1, dy)], white, 0.58);
          line([iso(dx, dy - 1.1), iso(dx, dy + 1.1)], white, 0.58);
        }
      }
    });
  }

  function microscope(index, hour, arrival, fold) {
    const color = index ? gold : white;
    const readings = index ? orbit : earth;
    const j = Math.min(5, Math.floor(hour));
    const length = mix(readings[j], readings[j + 1], hour - j);
    const x = (tall ? 219 : 179) + index * 473;
    const y = tall ? 426 : 364;
    slide(createIso({ origin: [x, y], scale: labScale }).iso, index, arrival, fold);

    // Start the orbital specimen exactly where the large schematic ended.
    const k = ramp(index ? 0 : 0.28, 0.94, arrival);
    const origin = index ? between([cx, cy], [x, y], k) : [x, y];
    const { iso } = createIso({ origin, scale: mix(gemScale, labScale, k) });
    const visible = 1 - ramp(0.03, 0.55, fold);
    const height = mix(index ? 68 : 6, length, k);
    const calibrated = ramp(0.64, 0.94, arrival);
    fade((index ? 1 : ramp(0.27, 0.58, arrival)) * visible, () => {
      specimen(
        iso,
        height,
        index && arrival < 0.6 ? interpolateGold(ramp(0, 0.6, arrival)) : color,
        index ? 1 - ramp(0, 0.26, arrival) : 0,
        calibrated * (1 - ramp(0, 0.24, fold)),
      );
    });
    text(
      titleFont,
      index ? 'ORBIT' : 'EARTH',
      x,
      tall ? -133 : 36,
      color,
      'center',
      18,
      ramp(0.48, 0.89, arrival) * (1 - ramp(0, 0.38, fold)),
    );

    // The ruler cursor becomes the first point in the time series.
    fade(calibrated * (1 - ramp(0.88, 1, fold)), () => {
      const start = rulerPoint(iso, height);
      const [u, v] = between(start, chartPlane(index, 0, readings[0]), fold);
      const s = mix(5.5 * textScale, 7, fold);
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
      text(titleFont, 'SUCROSE', 44, labelY, white, 'left', 17);
      // The site's Söhne subset lacks subscript glyphs. Lower regular digits
      // relative to the letters so the whole formula stays in Söhne Leicht.
      const em = 20 * textScale;
      const baseline = labelY + 1.8 * em;
      let cursor = 44;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.fillStyle = gold;
      for (const [atom, count] of [['C', '12'], ['H', '22'], ['O', '11']]) {
        c.font = bodyFont(em);
        c.fillText(atom, cursor, baseline);
        cursor += c.measureText(atom).width + 0.03 * em;
        c.font = bodyFont(0.7 * em);
        c.fillText(count, cursor, baseline + 0.16 * em);
        cursor += c.measureText(count).width + 0.1 * em;
      }
      // Keep the element key compact and legible independently of zoom.
      const keySize = Math.min(26, Math.max(8, 12 / unit));
      c.font = titleFont(keySize);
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
      text(titleFont, 'MOLECULE', mx, tall ? my + 220 : 465);
      text(titleFont, 'CRYSTAL', cx, tall ? cy + 54 : 465);
    });
  }
  if (step === 2)
    fade(ramp(0.27, 0.52, t), () => {
      const m = ramp(0.23, 0.74, t);
      const { iso } = createIso({ origin: [cx, cy], scale: gemScale });
      specimen(iso, 30 + m * 38, white, ramp(0.54, 0.8, t));
    });
  // Ease the whole scene into the smaller plot frame as the slides fold.
  // The moving corners and the chart then have the same projection at the cut.
  const fold = step === 4 ? ramp(0.7, 1, t) : step > 4 ? 1 : 0;
  if (fold > 0) {
    const scale = mix(1, small ? 0.96 : 0.88, fold);
    c.save();
    c.translate(480, 270);
    c.scale(scale, scale);
    c.translate(-480, -270);
    c.lineWidth /= scale;
  }
  if (step === 3 || step === 4) {
    const hour = step === 3 ? 0 : 6 * ramp(0, 0.57, t);
    for (const index of [1, 0]) microscope(index, hour, handoff, fold);
    fade(ramp(0.69, 1, handoff) * (1 - ramp(0, 0.25, fold)), () => {
      text(titleFont, 'PAIR A', 480, tall ? 633 : 453, white, 'center', 16);
      text(bodyFont, +hour.toFixed(1) + ' h', 480, tall ? 685 : 493, mint, 'center', 21);
    });
    fade(ramp(0.6, 1, fold), () => drawCharts(c, 5, 0, small, unit));
  }
  if (step >= 5) drawCharts(c, step, t, small, unit);
  if (fold > 0) c.restore();
}
