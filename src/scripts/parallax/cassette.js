import { createIso, depthSort, fit } from '../../components/kontra/isometric.js';
import { at, callout, dot, fmt, group, label, line, move, series, show, smooth, trace } from './drawing.js';

const plate = { x: -75, y: -53, z: -14, w: 150, d: 106, h: 14, r: 4 };
const scan = { x: -66, y: -45, z: 0, w: 132, d: 90, h: 6 };
const frame = fit([plate, scan], { width: 740, pad: 4 });
const k = createIso(frame);
const { iso, seg, ring, outline, onPlane } = k;
const active = iso(-11, -11, 0); // B3, in both cassettes

function cassette(compact) {
  const { left, right, edges, top } = k.slab(plate);
  const wells = depthSort(
    Array.from({ length: 24 }, (_, i) => ({
      x: -55 + (i % 6) * 22,
      y: -33 + Math.floor(i / 6) * 22,
      z: 0,
      w: 19,
      d: 19,
      h: 1,
      i,
    }))
  );
  const shell =
    line(left, 'fill="var(--left)" stroke="none"') +
    line(right, 'fill="var(--right)" stroke="none"') +
    line(edges) +
    line(top, 'fill="var(--top)"') +
    line(outline(-73, -51, 146, 102, 3, 0) + outline(-68, -46, 136, 92, 3, 0), 'opacity=".52"');
  const seam = k.slab({ ...plate, z: -10, h: 10 }).edges;
  const contacts = series(16, (i) => {
    const y = i * 2.1 - 12;
    return seg(iso(75, y, -4), iso(75, y, -8));
  });
  const bolts = [-69, 69]
    .map((x) =>
      [-47, 47].map((y) => ring('z', [x, y, 0], 1.7) + seg(iso(x - 1, y, 0), iso(x + 1, y, 0))).join('')
    )
    .join('');
  const parts =
    line(seam + contacts + bolts, 'opacity=".65"') +
    series(
      6,
      (i) =>
        `<text stroke="none" fill="currentColor" style="font-size:4px" transform="${onPlane('top', [-56 + 22 * i, -47, 0])}">${i + 1}</text>`
    ) +
    series(
      4,
      (i) =>
        `<text stroke="none" fill="currentColor" style="font-size:4px" transform="${onPlane('top', [-72, -32 + 22 * i, 0])}">${'ABCD'[i]}</text>`
    ) +
    `<text stroke="none" fill="currentColor" style="font-size:4px;letter-spacing:.14em" transform="${onPlane('left', [-63, 53, -6.8])}">ASTREIA   /   RESEARCH CASSETTE</text>` +
    series(3, (i) =>
      line(
        k.face([
          [51 + 4 * i, 53, -3],
          [53 + 4 * i, 53, -3],
          [53 + 4 * i, 53, -6],
          [51 + 4 * i, 53, -6],
        ]),
        i === 0 ? 'fill="var(--signal)" stroke="none"' : 'opacity=".65"'
      )
    );
  const well =
    line(ring('z', [0, 0, 0], 9.5), 'opacity=".59"') +
    line(ring('z', [0, 0, 0], 8.25), 'fill="var(--surface)"') +
    line(ring('z', [0, 0, 0], 7), 'stroke-dasharray="24 6 2 5" opacity=".4"');
  // One reusable well and one set of rings for the paired views.
  const rings = wells
    .map(({ x, y, i }) => {
      const pos = k.shift(x, y);
      return `<use href="#px-rim" x="${pos.x}" y="${pos.y}" ${i === 8 ? 'color="var(--signal)"' : ''}/>`;
    })
    .join('');
  const cell = compact
    ? dot(at(0, 0), 7, 'fill="currentColor" fill-opacity=".25"')
    : series(7, (i) => {
        const a = (i * Math.PI) / 3;
        return dot(i ? at(7 * Math.cos(a), 6 * Math.sin(a)) : at(0, 0), 4, 'fill="var(--top)"');
      });
  const contents = wells
    .map(({ x, y, i }) =>
      group(
        iso(x, y, 0),
        `<use href="#px-cluster" transform="rotate(${i * 137})"/>`,
        0.75 + ((i * 7) % 5) / 14
      )
    )
    .join('');
  const lens = line(ring('z', [-11, -11, 0], 10.6), 'color="var(--signal)" stroke-dasharray="5 5"');
  return `<g id="px-rim">${well}</g><g id="px-cluster">${cell}</g>
    <g id="px-tray">${shell}${parts}${rings}${contents}${lens}</g>`;
}

export function cassettes(w, h) {
  const tall = w / h < 1.25;
  const full = Math.min(w * (tall ? 0.96 : 0.71), h * 1.43) / frame.width;
  const paired = Math.min(w * (tall ? 0.76 : 0.39), h * (tall ? 0.58 : 1.05)) / frame.width;
  const centre = at(w / 2, h / 2);
  // Centre each drawing using the same registration point when zooming out.
  const origin = (c, s) => at(c[0] - (frame.width * s) / 2, c[1] - (frame.height * s) / 2);
  const world = (p, c, s) => {
    const [x, y] = origin(c, s);
    return at(x + p[0] * s, y + p[1] * s);
  };
  const size = frame.width * full;
  const pad = Math.min(w * 0.475, size * 0.69);
  const dh = Math.min(h * 0.41, size * 0.41);
  const notes =
    callout(world(iso(-75, 26, 0), centre, full), at(w / 2 - pad, h / 2 - dh * 0.66), '24 WELLS') +
    callout(world(active, centre, full), at(w / 2 + pad, Math.max(36, h / 2 - dh * 0.87)), 'WELL B3');
  const target = (i) => (tall ? at(w * 0.5, h * (i ? 0.76 : 0.266)) : at(w * (i ? 0.74 : 0.26), h * 0.575));
  const magnified = (i) => {
    const c = target(i);
    const r = Math.min(paired * frame.width * 0.16, h * (tall ? 0.072 : 0.115));
    const x = c[0] + r * (tall ? 2.22 : 1.9);
    const y = c[1] - frame.height * paired * 0.45;
    const start = world(active, c, paired);
    const content = i ? 'small' : 'flat';
    return `<g color="var(--${i ? 'iso-accent' : 'ground'})">
      <g class="px-lens">
      ${line(trace(start, at(x, y)), 'class="px-flow" stroke="var(--signal)" stroke-dasharray="3 9"')}
      ${dot(start, 2.5, 'fill="var(--signal)" stroke="none"')}
      ${dot(at(x, y), r, 'fill="var(--surface)"')}
      ${dot(at(x, y), r * 1.09, 'stroke-dasharray="1 4" opacity=".52"')}
      ${group(at(x, y), `<use href="#px-${content}"/>`, r * 0.008)}
      </g>
      ${label(at(c[0] - frame.width * paired * 0.35, y - 9), i ? 'TESSERA' : 'EARTH')}
      ${label(at(c[0] - frame.width * paired * 0.35, y + 8), 'B3')}
    </g>`;
  };
  const drift = k.shift(6, 0);
  const scanner =
    line(k.quad(-66, -45, 3, 90, 1), 'fill="currentColor" fill-opacity=".12"') +
    line(
      k.face([
        [-66, -45, 1],
        [-66, -45, 6],
        [-66, 45, 6],
        [-66, 45, 1],
      ]),
      'fill="currentColor" fill-opacity=".05" opacity=".58"'
    ) +
    series(4, (i) => dot(iso(-66, i * 22 - 33, 1), 2.5));
  return {
    landing: world(active, centre, full),
    // Hand off the projected well centres to the paired measurement grids.
    spacing: k.shift(22, 0).x * paired,
    centres: [0, 1].map((i) => world(iso(0, 0, 0), target(i), paired)),
    markup: `<defs>${cassette(w < 520 || h < 300)}</defs>
      <g class="px-cassettes">
        <g color="var(--ground)" class="px-earth"><use href="#px-tray"/></g>
        <g class="px-orbit">
          <use href="#px-tray"/>
          <g class="px-scan" color="var(--signal)">
            <g class="px-sweep" style="--scan-x:${drift.x}px;--scan-y:${drift.y}px">${scanner}</g>
          </g>
        </g>
        <g class="px-notes">${notes}</g>
        <g class="px-pair">${magnified(0)}${magnified(1)}</g>
      </g>`,
    bind(root) {
      const stage = root.querySelector('.px-cassettes');
      const [earth, orbit, notes, pair] = stage.children;
      const beam = stage.querySelector('.px-scan');
      const lenses = pair.querySelectorAll('.px-lens');
      const anchors = [0, 1].map((i) => world(active, target(i), paired));
      return (t) => {
        const enter = smooth(t, 0.27, 0.87),
          split = smooth(t, 1.07, 1.91);
        const visible = smooth(t, 0.27, 0.7) * (1 - smooth(t, 2.24, 2.6));
        show(stage, visible);
        if (!visible) return;
        const s = (full + (paired - full) * split) * (0.76 + 0.24 * enter);
        const centres = [0, 1].map((i) => target(i).map((v, j) => centre[j] + (v - centre[j]) * split));
        show(orbit, 1, move(origin(centres[1], s), s));
        show(earth, smooth(split, 0.05, 0.55), move(origin(centres[0], s), s));
        show(notes, smooth(t, 0.68, 0.96) * (1 - smooth(t, 1.04, 1.32)));
        // Grow each magnification from its own B3 well, then return to it
        // as the paired grids lift off. The leaders stay attached.
        show(pair, smooth(t, 1.68, 1.96) * (1 - smooth(t, 2.08, 2.41)));
        lenses.forEach((lens, i) => {
          const zoom = smooth(t, 1.6 + i * 0.055, 1.99) * (1 - smooth(t, 2.01, 2.48));
          const scale = 0.25 + 0.75 * zoom;
          const [x, y] = anchors[i];
          const [cx, cy] = world(active, centres[i], s);
          lens.setAttribute('transform', move(at(cx - x * scale, cy - y * scale), scale));
        });
        const sweep = k.shift(smooth(t, 0.57, 1.46) * 132, 0);
        show(
          beam,
          smooth(t, 0.58, 0.84) * (1 - smooth(t, 1.19, 1.45)),
          `translate(${fmt(sweep.x)} ${fmt(sweep.y)})`
        );
      };
    },
  };
}
