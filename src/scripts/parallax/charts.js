import { fit, createIso, earth, orbit, mix, ramp } from './geometry.js';
import { titleFont, bodyFont } from './typography.js';

// Simulated paired measurements in µm. The last reading on each time series
// becomes the first comparison row, and the very same rows drive the summary.
const series = [earth, orbit];
const lastHour = earth.length - 1;
const pairs = [[earth[lastHour], orbit[lastHour]], [50, 56], [52, 50], [46, 54]];
const differences = pairs.map(([ground, space]) => space - ground);
const mean = differences.reduce((sum, value) => sum + value, 0) / pairs.length;
const ground = '#e0e5e6', space = '#ffb967', delta = '#68e1cc';
const axis = '#97a1a5', thin = '#515a5e';
const signed = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v);
const offset = ([x, y], dx, dy) => [x + dx, y + dy];
const between = ([x, y], [u, v], t) => [mix(x, u, t), mix(y, v, t)];

const box = { x: -104, y: -185, z: -66, w: 208, d: 370, h: 132 };
const { scale } = fit([box], { width: 420 });
const { iso } = createIso({ scale, origin: [434, 282] });
const plotBottom = 414;

// The two upright planes share the same scales. Rotate them into registration
// before measuring the gap, so perspective never changes the comparison.
export function chartPlane(lab, hour, length = 15, turn = 0, hourWidth = 94) {
  const x = (0.5 - lab) * box.w, y = (0.5 - hour / lastHour) * box.d;
  const z = ((length - 15) / 50 - 0.5) * box.h;
  return between(iso(x, y, z), [141 + hour * hourWidth, plotBottom - (length - 15) * 5.6], turn);
}

const row = i => 162 + i * 73;
const absoluteX = v => 190 + 27 * (v - 42);
const relativeX = v => 190 + 36 * (v + 4);

export function drawCharts(ctx, step, t, small, unit = 1) {
  // Compensate for the smaller canvas on phones. Scale numbers stay
  // subordinate to axis names, readings, and the highlighted difference.
  const size = Math.min(1.7, Math.max(1, 0.5 + 0.49 / unit));
  const type = {
    title: 23, axis: small ? 16 : 13.5, tick: small ? 14 : 12,
    series: 15, pair: 16, value: 17.5, difference: 21,
  };
  const phase = (scene, start, end) => ramp(start, end, step - scene + t);
  const turn = phase(6, 0, .56);
  const gap = phase(6, .51, .76);
  const fold = phase(7, .1, .52);
  const compare = phase(8, .04, .58);
  const valuesVisible = 1 - phase(8, .02, .24);
  const differencesVisible = phase(8, .32, .56);

  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.textBaseline = 'middle';

  function alpha(opacity, paint) {
    if (opacity <= 0) return;
    const saved = ctx.globalAlpha;
    ctx.globalAlpha *= opacity;
    paint();
    ctx.globalAlpha = saved;
  }
  function segment(a, b, color = thin, dash = []) {
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  function marker([x, y], color, radius) {
    ctx.setLineDash([]);
    ctx.beginPath();
    if (color === ground) {
      const r = .84 * radius;
      ctx.rect(x - r, y - r, 2 * r, 2 * r);
    } else if (color === space) {
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x + radius, y);
      ctx.lineTo(x, y + radius);
      ctx.lineTo(x - radius, y);
      ctx.closePath();
    } else ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function heading(value, point, color = axis, align = 'center', fontSize = type.axis) {
    label(value, point, color, align, fontSize, false, titleFont);
  }
  function label(value, [x, y], color = axis, align = 'center', fontSize = type.tick, knockOut = false, font = bodyFont) {
    ctx.font = font(fontSize * size);
    ctx.textAlign = align;
    if (knockOut) {
      const w = ctx.measureText(value).width;
      ctx.fillStyle = '#000';
      ctx.fillRect(x - (align === 'center' ? w / 2 : align === 'right' ? w : 0) - 3,
        y - fontSize * size * .6, w + 6, fontSize * size * 1.2);
    }
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  const headerY = 49;
  const axisY = 111;
  const tickY = plotBottom + 26;
  const captionY = plotBottom + 68;
  const paired = phase(7, .22, .49);
  function header() {
    const title = name => heading(name, [80, headerY], ground, 'left', type.title);
    alpha(1 - phase(7, .04, .22), () => {
      title('Crystal growth');
      heading('PAIR A', [865, headerY], axis, 'right');
    });
    alpha(paired * valuesVisible, () => {
      title('Length at 6 h');
      let right = 865;
      for (const [name, color] of [['ORBIT', space], ['EARTH', ground]]) {
        heading(name, [right, headerY], color, 'right', type.series);
        right -= ctx.measureText(name).width + 17;
        marker([right, headerY], color, 6.5);
        right -= 32;
      }
    });
    alpha(differencesVisible, () => title('Orbit − Earth'));
    segment([80, 80], [865, 80], '#343b3c');
  }

  const hour = lastHour * phase(5, 0, .83);
  // Reserve room at the right for the two readings as their type grows.
  const hourWidth = 94 - 17 * (size - 1);
  const project = (lab, h, length) => chartPlane(lab, h, length, turn, hourWidth);
  function reading(lab, h) {
    const i = Math.min(lastHour - 1, Math.floor(h));
    const values = series[lab];
    return project(lab, h, mix(values[i], values[i + 1], h - i));
  }

  function plane(lab) {
    const start = project(lab, 0), end = project(lab, lastHour);
    const top = project(lab, 0, 65), far = project(lab, lastHour, 65);
    segment(start, end, axis);
    segment(start, top, axis);
    alpha(.72 * (1 - turn), () => {
      segment(top, far);
      segment(far, end);
    });
    for (let h = 0; h <= lastHour; h++) {
      const tick = project(lab, h);
      segment(tick, offset(tick, 0, 6), axis);
      if (!lab && h % 2 === 0) label(h, offset(tick, 0, tickY - plotBottom));
    }
    for (let length = 20; length <= 60; length += 10) {
      const tick = project(lab, 0, length);
      segment(tick, offset(tick, -6, 0), axis);
      if (!lab && length % 20 === 0) label(length, offset(project(1, 0, length), -15, 0), axis, 'right');
    }
  }

  function traces() {
    alpha(1 - turn, () => {
      for (const h of [0, lastHour]) segment(project(0, h), project(1, h), thin, [2, 6]);
      plane(1);
    });
    plane(0);
    heading('LENGTH (µm)', [mix(180 - 58 * size, 141, turn), mix(194, axisY, turn)], axis, 'left');
    heading('TIME (h)', [project(0, lastHour / 2)[0] + 30 * (1 - turn), captionY]);
    alpha(1 - turn, () => {
      for (const lab of [0, 1]) segment(reading(lab, hour), project(lab, hour), thin, [3, 5]);
      segment(project(0, hour), project(1, hour), axis, [5, 5]);
    });

    for (const lab of [1, 0]) {
      const color = lab ? space : ground;
      for (let i = 0; i < hour; i++) {
        segment(reading(lab, i), reading(lab, Math.min(hour, i + 1)), color, lab ? [] : [6, 6]);
      }
      for (let i = 0; i < hour; i++) {
        const radius = i === 0 ? (lab ? 9 : 3.7) : i <= 2 ? 3.5 : 5.6;
        alpha(Math.min(1, (hour - i) * 4), () => marker(reading(lab, i), color, mix(5.6, radius, turn)));
      }
      const end = reading(lab, lastHour);
      alpha(1 - turn, () => segment(offset(end, 14, 0), offset(end, 36, 0), color));
      alpha(1 - phase(7, 0, .11), () => heading(lab ? 'ORBIT' : 'EARTH', offset(end, 43, 0), color, 'left', type.series));
    }
  }

  // The two end points stay on screen. Their vertical dimension line rotates
  // into the first horizontal pair. Remaining pairs fan down into place.
  function pairedRow(i) {
    const reveal = i ? phase(7, .42 + i * .05, .68 + i * .05) : 1;
    if (!reveal) return;
    const [a, b] = pairs[i], diff = differences[i];
    const fan = phase(7, .4, .78);
    const y = mix(row(0), row(i), fan);
    const x0 = mix(absoluteX(a), relativeX(0), compare);
    const x1 = mix(absoluteX(b), relativeX(diff), compare);
    // Unfold the negative pair in the opposite direction to avoid swapping markers.
    const [left, right] = pairs[0];
    const from = i ? [mix(absoluteX(diff < 0 ? right : left), x0, fan), y]
      : between(reading(0, hour), [x0, y], fold);
    const to = i ? [mix(absoluteX(diff < 0 ? left : right), x1, fan), y]
      : between(reading(1, hour), [x1, y], fold);
    const aligned = i ? 1 : fold;
    const open = i ? phase(7, .555 + i * .047, .72 + i * .047) : fold;

    alpha(i ? open : phase(7, .23, .5), () => {
      heading('ABCD'[i], [101, y], ground, 'center', type.pair);
      segment([190, y], [mix(absoluteX(62), relativeX(14), compare), y], '#323b3e', [1, 7]);
    });
    const start = offset(from, 24 * (1 - aligned), 0);
    const end = offset(to, 24 * (1 - aligned), 0);
    alpha(gap * reveal, () => {
      segment(start, between(start, end, gap), delta);
      alpha(1 - aligned, () => {
        for (const p of [start, end]) segment(offset(p, -7, 0), offset(p, 7, 0), delta);
      });
    });
    alpha(reveal * (1 - compare), () => {
      marker(to, space, mix(7.5, 10, aligned));
      marker(from, ground, mix(7.5, 9, aligned));
    });
    alpha(valuesVisible * (i ? open : turn), () => {
      const side = a > b ? 1 : -1;
      const x = 50 + 72 * size;
      const arc = Math.sin(aligned * Math.PI);
      const readingOffset = 18 + size * 12;
      const settle = 1 - (1 - aligned) ** 2;
      const valueA = offset(from, mix(x, side * readingOffset, settle), 50 * arc);
      const valueB = offset(to, mix(x, -side * readingOffset, settle), -24 * arc);
      label(a, valueA, ground, 'center', type.value, true);
      label(b, valueB, space, 'center', type.value, true);
      const startDelta = offset(between(reading(0, hour), reading(1, hour), .5), 47 + 24 * size, 0);
      const d = between(startDelta, [833, y], aligned);
      const fontSize = mix(23, type.difference, aligned);
      const number = phase(6, .65, .83);
      alpha(number, () => label(signed(diff), d, delta, 'center', fontSize, true));
      alpha(1 - phase(7, 0, .11), () => {
        label('µm', offset(valueA, size * 15, 0), ground, 'left', type.axis);
        label('µm', offset(valueB, size * 15, 0), space, 'left', type.axis);
        alpha(number, () => label('µm', offset(d, size * 24, 0), delta, 'left', type.axis));
      });
    });
    alpha(compare, () => marker(to, delta, 8));
    alpha(differencesVisible, () => {
      label(signed(diff), offset(to, diff < 0 ? -20 : 20, 0), delta, diff < 0 ? 'right' : 'left', type.difference, true);
    });
  }

  function pairedAxes() {
    const base = plotBottom, top = 135;
    const zero = relativeX(0), average = relativeX(mean);
    function scaleTicks(low, high, x, format, name) {
      segment([x(low), base], [x(high), base], axis);
      for (let i = low; i <= high; i++) {
        const tick = i % 2 === 0;
        segment([x(i), base], [x(i), base + (tick ? 7 : 3)], tick ? axis : thin);
        if (tick) label(format(i), [x(i), tickY]);
      }
      heading(name, [(x(low) + x(high)) / 2, captionY]);
    }
    heading('PAIR', [101, axisY]);
    alpha(valuesVisible, () => {
      heading('Δ (µm)', [833, axisY], delta);
      scaleTicks(42, 62, absoluteX, String, 'LENGTH (µm)');
    });
    alpha(differencesVisible, () => {
      heading('ZERO', [zero, axisY]);
      segment([zero, top], [zero, base], axis, [4, 6]);
      scaleTicks(-4, 14, relativeX, signed, 'DIFFERENCE (µm)');
    });
    const showMean = phase(8, .5, .84);
    alpha(showMean, () => {
      segment([average, top], [average, mix(top, base, showMean)], delta, [6, 6]);
      label(signed(mean) + ' µm', [865, headerY], delta, 'right', type.difference);
      const meanX = 865 - ctx.measureText(signed(mean) + ' µm').width - 12;
      heading('MEAN', [meanX, headerY], delta, 'right');
      const keyX = meanX - ctx.measureText('MEAN').width - 12;
      segment([keyX - 30, headerY], [keyX, headerY], delta, [6, 6]);
    });
  }

  header();
  alpha(1 - phase(7, 0, .22), traces);
  alpha(paired, pairedAxes);
  pairs.forEach((_, i) => pairedRow(i));
  ctx.restore();
}
