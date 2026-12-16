import { createIso, fit } from '../../components/kontra/isometric.js';
import { at, callout, dot, fmt, group, label, line, series, show, smooth, trace } from './drawing.js';

// The 6 x 4 paired wells form two sheets. Refine the same grid into
// an illustrative prediction surface, then plot independent observations.
const width = 150,
  depth = 90;
const observed = [
  [0.2, 0.667, 9],
  [0.6, 0.333, -12],
  [0.8, 0.667, 7],
];
const heightAt = (u, v) =>
  19 * Math.sin(7 * u - 2 * v) + 14 * Math.cos(5 * v + 4 * u) + 10 * Math.sin(8 * (u + v));

export function model(w, h, plates) {
  const tall = w / h < 1.25;
  const box = { x: 0, y: 0, z: -44, w: width, d: depth, h: 88 };
  const frame = fit([box], { width: Math.min(w * (tall ? 0.92 : 0.59), h * 0.92), pad: 4 });
  const k = createIso(frame);
  const x = (w - frame.width) / 2,
    y = (h - frame.height) / 2;
  const pos = (u, v, z) => k.iso(width * u, depth * v, z);
  const outer = ([a, b]) => at(x + a, y + b);
  const grid = (nx, ny, height) => {
    const row = (n, fn) => trace(...Array.from({ length: n + 1 }, (_, i) => fn(i / n)));
    return (
      series(nx + 1, (i) => row(ny, (v) => pos(i / nx, v, height(i / nx, v)))) +
      series(ny + 1, (i) => row(nx, (u) => pos(u, i / ny, height(u, i / ny))))
    );
  };
  // Projection is fixed. Cache the screen coordinates and vertical
  // displacement once so the morph only interpolates each vertex's y.
  function surface() {
    const n = h < 230 ? 3 : tall ? 5 : 7;
    const nx = 5 * n,
      ny = 3 * n;
    const rows = Array.from({ length: ny + 1 }, (_, j) =>
      Array.from({ length: nx + 1 }, (_, i) => {
        const u = i / nx,
          v = j / ny;
        const [x, y] = pos(u, v, 0);
        return { x: fmt(x), y, dy: k.shift(0, 0, heightAt(u, v)).y };
      })
    );
    const columns = rows[0].map((_, i) => rows.map((row) => row[i]));
    const lines = [...rows, ...columns];
    return (bend) =>
      lines.map((row) => 'M' + row.map((p) => p.x + ' ' + fmt(p.y + p.dy * bend)).join('L')).join('');
  }
  function layer(z) {
    return (
      line(
        grid(5, 3, () => z),
        'opacity=".8"'
      ) + series(24, (i) => dot(pos((i % 6) / 5, Math.floor(i / 6) / 3, z), tall || h < 230 ? 2.2 : 3))
    );
  }
  const join = series(24, (i) => {
    const pt = (z) => pos((i % 6) / 5, Math.floor(i / 6) / 3, z);
    return k.seg(pt(-24), pt(24));
  });
  const measured = observed
    .map(([u, v, d]) => {
      const foot = pos(u, v, heightAt(u, v)),
        actual = pos(u, v, heightAt(u, v) + d);
      return (
        line(k.seg(foot, actual)) +
        dot(foot, 3, 'fill="var(--surface)"') +
        dot(actual, 3.5) +
        dot(actual, 7, 'class="px-pulse" opacity=".66"')
      );
    })
    .join('');
  const span = Math.min(w * 0.46, frame.width * 0.76);
  const upper = Math.max(23 - h / 2, -frame.height * (tall ? 0.57 : 0.32));
  const lower = Math.min(h / 2 - 24, frame.height * (tall ? 0.57 : 0.38));
  const left = (hOffset) => at(w / 2 - span, h / 2 + hOffset);
  const right = (hOffset) => at(w / 2 + span, h / 2 + hOffset);
  const caption = (p, name, color) => group(p, `<g color="${color}">${label(at(0, 0), name)}</g>`);
  const [u, v, d] = observed[0];
  const b3 = (z) => pos(2 / 5, 1 / 3, z);
  const path = trace(b3(-24), b3(24));
  const index =
    line(path) +
    line(path, 'class="px-flow" stroke-dasharray="1 11"') +
    dot(b3(-24), 3) +
    dot(b3(24), 3) +
    dot(b3(-24), 7, 'class="px-pulse" opacity=".7"') +
    dot(b3(24), 7, 'class="px-pulse" opacity=".7"');
  // The layers start on the actual cassette wells. Only after they align
  // do the vertical lines connect each well to its counterpart.
  const ratio = plates.spacing / k.shift(width / 5, 0).x;
  function layerPosition(i, t, bend) {
    const z = i ? 24 : -24,
      [cx, cy] = pos(0.5, 0.5, z);
    const s = 1 + (ratio - 1) * (1 - t);
    const [a, b] = plates.centres[i];
    const ox = (a - x - cx) * (1 - t) + cx * (1 - s);
    const oy = (b - y - cy) * (1 - t) + cy * (1 - s) + k.shift(0, 0, -z * bend).y;
    return `translate(${ox} ${oy}) scale(${s})`;
  }
  return {
    markup: `<g class="px-model">
      <g transform="translate(${x} ${y})">
        <g color="var(--ground)">${layer(-24)}</g>
        ${line(join, 'opacity=".38" stroke-dasharray="2 5"')}
        <g>${layer(24)}</g>
        <g color="var(--signal)">${index}</g>
        <path class="px-mesh"/>
        <g color="var(--signal)">${measured}</g>
      </g>
      <g class="px-training">
        ${callout(outer(pos(1, 0, 24)), right(upper), 'ORBIT')}
        <g color="var(--ground)">${callout(outer(pos(0, 1, -24)), left(lower), 'EARTH')}</g>
        ${h > 260 ? caption(at(w / 2, h * 0.95), 'B3  /  PAIRED MEASUREMENTS', 'var(--signal)') : ''}
      </g>
      <g class="px-validation">
        ${callout(outer(pos(1, 0, heightAt(1, 0))), right(upper), 'PREDICTION')}
        <g color="var(--signal)">${callout(outer(pos(u, v, heightAt(u, v) + d)), left(lower), 'OBSERVATION')}</g>
      </g>
    </g>`,
    bind(root) {
      const stage = root.querySelector('.px-model');
      const [plot, training, validation] = stage.children;
      const [earth, links, orbit, markers, mesh, data] = plot.children;
      let last, morph;
      return (t) => {
        const enter = smooth(t, 2.38, 3.0),
          bend = smooth(t, 3.05, 4);
        show(stage, smooth(t, 2.19, 2.48));
        if (t <= 2.19) return;
        show(earth, 1 - bend, layerPosition(0, enter, bend));
        show(orbit, 1 - bend, layerPosition(1, enter, bend));
        show(links, smooth(t, 2.81, 3) * (1 - smooth(t, 3.03, 3.28)));
        show(markers, smooth(t, 2.79, 3) * (1 - smooth(t, 3.06, 3.31)));
        show(training, smooth(t, 2.77, 3) * (1 - smooth(t, 3.08, 3.36)));
        show(validation, smooth(t, 3.7, 4));
        show(mesh, smooth(t, 3.05, 3.62));
        show(data, smooth(t, 3.65, 3.95));
        if (bend && bend !== last) {
          morph ??= surface();
          mesh.setAttribute('d', morph(bend));
        }
        last = bend;
      };
    },
  };
}
