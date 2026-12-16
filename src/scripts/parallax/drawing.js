// Canvas adaptation of the four Inside Tessera illustrations. The projected
// curves are Astreia's own Blender drawings, stored as yaw frames.
import { proteinRailSegments, bendProteinRail, proteinRungDraw } from './model.js';
import { aggregatePose, assayArrival, diseaseThreshold, createPatientScene } from './sample.js';
import {
  dataFlowLayout,
  dataProteinFrame,
  drawingBounds,
  fitProteinPose,
  wellPoint,
  signalNodes,
  clamp,
  mix,
  phase,
  windowAt,
} from './timeline.js';
const A = '#d7a35c',
  G = '#a7afad',
  C = '#68c5b7',
  E = '#f2632a';
export function createDrawing(ctx, art, reduce = false) {
  const canvas = ctx.canvas,
    patientScene = createPatientScene(),
    cachedPaths = new Map();
  const proteinBounds = drawingBounds(art.protein.frames);
  let clock = 0,
    layout;
  function path(points, ink = A, alpha = 1, draw = 1, width = 1, dash = []) {
    if (alpha <= 0.001 || draw <= 0 || points.length < 2) return;
    ctx.strokeStyle = ink;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    const end = (points.length - 1) * clamp(draw),
      n = Math.floor(end);
    for (let i = 1; i <= n; i++) ctx.lineTo(...points[i]);
    if (n < points.length - 1)
      ctx.lineTo(mix(points[n][0], points[n + 1][0], end - n), mix(points[n][1], points[n + 1][1], end - n));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  function ellipse(x, y, rx, ry, ink = A, alpha = 1, draw = 1) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      Math.max(0.01, rx),
      Math.max(0.01, ry),
      0,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * clamp(draw),
    );
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function dot(x, y, r = 2, ink = A, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function glow(x, y, strength = 1, ink = A) {
    if (strength <= 0) return;
    const pulse = reduce ? 1 : 1 + 0.1 * Math.sin(clock * Math.PI);
    ctx.shadowColor = ink;
    ctx.shadowBlur = 8;
    dot(x, y, 2 * pulse, ink, strength);
    ctx.shadowBlur = 0;
  }
  function text(value, x, y, ink = A, alpha = 1, align = 'left', font = 11) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    ctx.textAlign = align;
    ctx.font = `${font}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillText(value, x, y);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  function label(value, anchor, x, y, progress = 1, ink = A, align = 'left') {
    if (progress <= 0) return;
    const f = clamp(progress),
      n = Math.floor(value.length * clamp((f - 0.35) / 0.65));
    path(
      [anchor, [x + (align === 'right' ? 8 : -8), y - 4], [x + (align === 'right' ? -8 : 8), y - 4]],
      ink,
      0.68,
      Math.min(1, f / 0.4),
      0.75,
    );
    dot(...anchor, 1.5, ink, 0.8);
    text(value.slice(0, n) + (n < value.length ? '▌' : ''), x, y - 10, ink, 1, align, layout.mobile ? 9 : 11);
  }
  function brackets(x, y, w, h, ink = A, alpha = 0.7, amount = 1) {
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const px = x + (sx * w) / 2,
        py = y + (sy * h) / 2;
      path(
        [
          [px - sx * 14, py],
          [px, py],
          [px, py - sy * 14],
        ],
        ink,
        alpha,
        amount,
      );
    }
  }
  // Curves and yaw frames were projected offline by Blender. The browser only
  // interpolates finished 2D paths; there is no 3D geometry or camera here.
  function asset(name, x, y, r, ink = A, alpha = 1, draw = 1, yaw = 0, stipple = true, twinkle = 3) {
    if (!art || alpha <= 0.001 || r < 0.1 || draw <= 0) return;
    const frames = art[name].frames,
      t = (((yaw % 1) + 1) % 1) * frames.length,
      k = Math.floor(t),
      f = frames[k],
      next = frames[(k + 1) % frames.length],
      blend = t - k;
    const xy = (p, j, i) => [
      x + mix(p[0], next.paths[j][i][0], blend) * r,
      y + mix(p[1], next.paths[j][i][1], blend) * r,
    ];
    const count = f.paths.length * clamp(draw / 0.78);
    ctx.strokeStyle = ink;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = layout.w > 1440 ? 1.25 : 1;
    ctx.beginPath();
    let head;
    if (draw >= 0.78 && (r < 70 || blend < 0.00001)) {
      const key = name + ':' + k;
      let shape = cachedPaths.get(key);
      if (!shape) {
        shape = new Path2D();
        for (const points of f.paths) {
          shape.moveTo(...points[0]);
          for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
        }
        cachedPaths.set(key, shape);
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(r, r);
      ctx.lineWidth = (layout.w > 1440 ? 1.25 : 1) / r;
      ctx.stroke(shape);
      ctx.restore();
    } else
      for (let j = 0; j < Math.min(Math.ceil(count), f.paths.length); j++) {
        const points = f.paths[j],
          end = (points.length - 1) * Math.min(1, count - j),
          n = Math.floor(end);
        ctx.moveTo(...xy(points[0], j, 0));
        for (let i = 1; i <= n; i++) ctx.lineTo(...xy(points[i], j, i));
        if (n < points.length - 1) {
          const a = xy(points[n], j, n),
            b = xy(points[n + 1], j, n + 1);
          head = [mix(a[0], b[0], end - n), mix(a[1], b[1], end - n)];
          ctx.lineTo(...head);
        }
      }
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (head && draw < 0.78) glow(...head, alpha * 0.8, ink);
    if (stipple && draw > 0.65) {
      const dots = f.dots,
        step = Math.max(1, Math.ceil(dots.length / Math.max(10, (r * r) / 16))),
        reveal = clamp((draw - 0.65) / 0.35);
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < dots.length * reveal; i += step) {
        const p = dots[i],
          n = next.dots[i];
        const dx = x + mix(p[0], n[0], blend) * r,
          dy = y + mix(p[1], n[1], blend) * r;
        ctx.rect(dx, dy, 1, 1);
      }
      ctx.globalAlpha = alpha * 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (!reduce && twinkle > 0) {
        ctx.beginPath();
        const tick = Math.floor(clock);
        for (let i = 0; i < dots.length; i += step) {
          if ((i * 37 + tick * 13) % 100 >= twinkle) continue;
          const p = dots[i],
            n = next.dots[i];
          ctx.rect(x + mix(p[0], n[0], blend) * r, y + mix(p[1], n[1], blend) * r, 1, 1);
        }
        ctx.globalAlpha = alpha * 0.25 * (0.5 + 0.5 * Math.sin(clock * Math.PI * 2));
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  function protein(x, y, r, draw = 1, alpha = 1) {
    const pose = fitProteinPose(layout, proteinBounds, x, y, r);
    asset('protein', pose.x, pose.y, pose.r, A, alpha, draw, clock / 60);
  }
  function crystal(x, y, r, ink = A, draw = 1, alpha = 1) {
    asset('crystal', x, y, r, ink, alpha, draw, ink === G ? 0 : clock / 60);
  }
  // The magnifier and the well render the same contents at different scales.
  function crystalWellContent(x, y, r, ink, growth) {
    if (ink === G)
      for (let j = 0; j < 3; j++)
        crystal(x + (j - 1) * r * 0.45, y + (j % 2) * r * 0.2, r * (0.3 + j * 0.1), ink, growth, 0.65);
    else crystal(x, y, r * 0.68, ink, growth);
  }
  function crystalInset(x, y, r, anchor, p, ink, growth) {
    if (p <= 0) return;
    path([anchor, [x - r - 20, y], [x - r, y]], ink, 0.5, p, 0.75);
    brackets(x, y, r * 2 + 12, r * 2 + 12, ink, 0.8, p);
    crystalWellContent(x, y, r * 0.9, ink, Math.min(growth, p));
    text('CRYSTAL DETAIL / NOT TO SCALE', x, y + r + 24, ink, p, 'center', 9);
  }
  function tray(x, y, r, ink, growth, p) {
    const hh = r * 0.63;
    path(
      [
        [x - r, y - hh],
        [x + r, y - hh],
        [x + r, y + hh],
        [x - r, y + hh],
        [x - r, y - hh],
      ],
      ink,
      0.8,
      p,
    );
    brackets(x, y, r * 2 + 10, hh * 2 + 10, ink, 0.4, p);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) ellipse(x + sx * (r - 6), y + sy * (hh - 6), 2, 2, ink, 0.8, p);
    for (let i = 0; i < 24; i++) {
      const xx = x + ((i % 6) - 2.5) * r * 0.29,
        yy = y + (Math.floor(i / 6) - 1.5) * r * 0.28,
        rr = r * 0.105;
      ellipse(xx, yy, rr, rr * 0.82, ink, 0.65, p);
      ellipse(xx, yy, rr * 0.88, rr * 0.72, ink, 0.2, p);
      if (growth > 0 || (ink === A && i < 3 && p === 1))
        crystalWellContent(xx, yy, rr, ink, ink === A && i < 3 ? 1 : growth);
    }
    text('ASTREIA / RESEARCH CASSETTE', x, y + hh + 18, ink, p, 'center', layout.mobile ? 7 : 9);
  }
  function drawAggregate(
    _ctx,
    {
      x,
      y,
      r,
      seconds = clock,
      reduced = reduce,
      ink = A,
      alpha = 1,
      disease = 0,
      response = 0,
      moving = true,
      emberAlpha = 1,
      neutralAlpha = 1,
      halo = 0,
      groupGlow = 0,
      annotate = false,
    },
  ) {
    const yaw = moving && !reduced ? seconds / 90 : 0,
      breath = moving && !reduced ? 1 + 0.02 * Math.sin((seconds * Math.PI) / 3) : 1;
    r *= breath;
    const region = [];
    const extent = Math.max(0, 1 - diseaseThreshold(disease, seconds, reduced)) * mix(1, 0.6, response);
    const markerInk = response > 0.5 ? C : '#C8622A';
    // Recolour the original 3D drawing through one connected, noisy lobe mask.
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2,
        q = 0.68 * (1 + 0.065 * Math.sin(a * 5 + 1.1) + 0.04 * Math.sin(a * 9 - 0.4)) * extent;
      region.push([x + (-0.6 + Math.cos(a) * q) * r, y + (-0.6 + Math.sin(a) * q) * r]);
    }
    const regionPath = () => {
      ctx.moveTo(...region[0]);
      for (const v of region.slice(1)) ctx.lineTo(...v);
      ctx.closePath();
    };
    ctx.save();
    ctx.shadowColor = ink + '99';
    ctx.shadowBlur = groupGlow ? 8 : 0;
    if (disease < 0.2 || extent === 0) asset('organoid', x, y, r, ink, alpha * neutralAlpha, 1, yaw, true, 0);
    else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4);
      regionPath();
      ctx.clip('evenodd');
      asset('organoid', x, y, r, ink, alpha * neutralAlpha, 1, yaw, true, 0);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      regionPath();
      ctx.clip();
      ctx.shadowColor = markerInk + '99';
      ctx.shadowBlur = halo ? 8 : 0;
      asset('organoid', x, y, r, markerInk, alpha * emberAlpha, 1, yaw, true, 2);
      ctx.restore();
    }
    ctx.restore();
    if (!annotate) return;
    const surface = (angle) => {
      const frames = art.organoid.frames,
        t = (((yaw % 1) + 1) % 1) * frames.length,
        k = Math.floor(t),
        f = frames[k],
        next = frames[(k + 1) % frames.length],
        blend = t - k,
        ux = Math.cos(angle),
        uy = Math.sin(angle);
      let best = -Infinity,
        point = [x, y];
      f.paths.forEach((points, j) =>
        points.forEach((v, i) => {
          const xx = mix(v[0], next.paths[j][i][0], blend),
            yy = mix(v[1], next.paths[j][i][1], blend),
            score = xx * ux + yy * uy;
          if (score > best) {
            best = score;
            point = [x + xx * r, y + yy * r];
          }
        }),
      );
      return point;
    };
    return { x, y, r, yaw: yaw * Math.PI * 2, surface };
  }
  function patient(p) {
    patientScene.draw(ctx, layout, p, clock, reduce, {
      path,
      dot,
      text,
      aggregate: drawAggregate,
    });
  }
  function screen(p) {
    const l = layout,
      arrival = phase(p, 0, 0.2),
      lift = phase(p, 0.8, 1),
      signals = phase(p, 0.52, 0.68),
      n = 24;
    const start = aggregatePose(layout, 1);
    for (let i = 0; i < n; i++) {
      const target = wellPoint(i, l, lift),
        pose = assayArrival(start, target, p, i),
        { x, y } = pose,
        r = target.r * (1 - lift);
      const responds = signalNodes.includes(i),
        response = responds
          ? phase(p, 0.52 + signalNodes.indexOf(i) * 0.04, 0.6 + signalNodes.indexOf(i) * 0.04)
          : 0,
        dim = (responds ? 1 : mix(1, 0.35, phase(p, 0.64, 0.72))) * pose.alpha;
      if (lift < 1 && dim > 0) {
        drawAggregate(ctx, {
          x,
          y,
          r: pose.r * (1 - lift),
          seconds: clock,
          reduced: reduce,
          disease: 1,
          response,
          alpha: dim,
        });
        ellipse(x, y, r, r, A, (1 - lift) * dim * pose.dish, pose.dish);
        ellipse(x, y, r * 1.12, r * 1.12, A, (1 - lift) * dim * 0.4 * pose.dish, pose.dish);
      }
      const index = String.fromCharCode(65 + Math.floor(i / 6)) + ((i % 6) + 1);
      text(index, x + r + 2, y + r + 6, A, phase(p, 0.17, 0.22) * (1 - lift), 'left', l.mobile ? 7 : 9);
      if (lift > 0) {
        dot(x, y, mix(1, 3, lift), responds ? C : A, 1);
        if (responds) glow(x, y, lift * 0.7, C);
      }
      if (response > 0) {
        dot(x + r * 0.7, y - r * 0.7, 3 * response, C, 1 - lift);
        if (i === 14 && lift < 1) glow(x, y, signals * (1 - lift));
      }
      const col = i % 6;
      if (col > 0) {
        const dp = clamp((p - (0.22 + col * 0.04)) / 0.1);
        if (dp > 0 && dp < 1) {
          for (let j = 0; j < (l.mobile ? 3 : 6); j++) {
            const yy = mix(l.top - 10, y, clamp(dp + j * 0.02)),
              xx = x + Math.sin(j * 3 + clock) * 2;
            path(
              [
                [xx, yy - 10],
                [xx, yy],
              ],
              C,
              0.6,
            );
            dot(xx, yy, 1.5, C);
          }
        }
      }
    }
    if (p < 0.82) {
      for (let col = 0; col < 6; col++) {
        const pt = wellPoint(col, l);
        text(
          col ? 'DOSE ' + String.fromCharCode(64 + col) : 'CONTROL',
          pt.x,
          l.top + 5,
          A,
          arrival,
          'center',
          l.mobile ? 7 : 10,
        );
      }
      if (!l.mobile) text('REPLICATES × 4', l.gutter, l.cy, G, arrival, 'left', 9);

      if (p > 0.5) {
        const gap = l.mobile ? 7 : 14;
        text('● NO SIGNAL SHOWN', l.cx - gap, l.bottom - 3, G, signals, 'right', l.mobile ? 7 : 10);
        text('● SIGNAL TO RE-TEST', l.cx + gap, l.bottom - 3, C, signals, 'left', l.mobile ? 7 : 10);
      }
    }
  }
  function modelToProtein(edges, progress) {
    if (progress >= 1) {
      protein(layout.cx, layout.cy, layout.unit);
      return;
    }
    const frames = art.protein.frames,
      t = ((clock / 60) % 1) * frames.length,
      k = Math.floor(t),
      a = frames[k],
      b = frames[(k + 1) % frames.length],
      blend = t - k;
    const pose = fitProteinPose(layout, proteinBounds, layout.cx, layout.cy, layout.unit),
      segments = proteinRailSegments(a.paths, edges.length),
      width = layout.w > 1440 ? 1.25 : 1;
    const movingRails = [[], [], []];
    segments.forEach((segment, i) => {
      const curve = bendProteinRail(
        edges[i],
        a.paths[segment.rail],
        b.paths[segment.rail],
        segment,
        pose,
        blend,
        progress,
        i,
        edges.length,
      );
      curve.forEach((v, j) => {
        movingRails[segment.rail][segment.start + j] = v;
      });
      path(curve, A, mix(0.65, 0.85, progress), 1, width);
    });
    // Cross-links grow out of the rails after they begin folding into the protein.
    for (let j = 3; j < a.paths.length; j++) {
      const draw = proteinRungDraw(progress, j - 3, a.paths.length - 3);
      if (draw > 0) {
        const vertex = (j - 3) * 3;
        path([movingRails[1][vertex], movingRails[2][vertex]], A, 0.85, draw, width);
      }
    }
    const stipple = phase(progress, 0.82, 1);
    if (stipple > 0)
      for (
        let i = 0, step = Math.max(1, Math.ceil(a.dots.length / Math.max(10, (pose.r * pose.r) / 16)));
        i < a.dots.length;
        i += step
      ) {
        const v = a.dots[i],
          n = b.dots[i];
        ctx.fillStyle = A;
        ctx.globalAlpha = 0.55 * stipple;
        ctx.fillRect(pose.x + mix(v[0], n[0], blend) * pose.r, pose.y + mix(v[1], n[1], blend) * pose.r, 1, 1);
      }
    ctx.globalAlpha = 1;
  }
  function model(p) {
    const l = layout,
      state = dataProteinFrame(p),
      q = state.construction,
      arrive = phase(p, 0, 0.25),
      pair = phase(q, 0.25, 0.38),
      points = [],
      edges = [];
    for (let i = 0; i < 24; i++) {
      const a = wellPoint(i, l, 1),
        frames = art[l.mobile ? 'lattice-portrait' : 'lattice'].frames,
        t = ((clock / 120) % 1) * frames.length,
        k = Math.floor(t),
        v = frames[k].dots[i],
        vv = frames[(k + 1) % frames.length].dots[i],
        span = Math.min(
          l.unit * (l.mobile ? 0.84 : 1.08),
          (l.height * (l.height < 140 ? 0.12 : l.height < 220 ? 0.2 : l.mobile ? 0.25 : 0.28)) /
            (l.mobile ? 1.016 : 0.755),
        ),
        b = {
          x: l.cx + mix(v[0], vv[0], t - k) * span,
          y: l.cy + mix(v[1], vv[1], t - k) * span - l.height * 0.1,
        };
      points.push({ x: mix(a.x, b.x, arrive), y: mix(a.y, b.y, arrive) });
    }
    const nodeScale = 1 - phase(state.protein, 0, 0.3);
    for (let i = 0; i < 24; i++) {
      const a = points[i];
      for (const j of l.mobile
        ? [i % 3 < 2 ? i + 1 : -1, Math.floor(i / 3) % 2 < 1 ? i + 3 : -1, i < 18 ? i + 6 : -1]
        : [i % 4 < 3 ? i + 1 : -1, Math.floor(i / 4) % 3 < 2 ? i + 4 : -1, i < 12 ? i + 12 : -1])
        if (j >= 0) {
          const b = points[j];
          edges.push([
            [a.x, a.y],
            [b.x, b.y],
          ]);
          if (state.protein === 0)
            path(
              [
                [a.x, a.y],
                [b.x, b.y],
              ],
              A,
              0.65,
              arrive,
            );
          if (pair > 0)
            path(
              [
                [a.x + 12, a.y - 12],
                [b.x + 12, b.y - 12],
              ],
              G,
              0.3,
              pair,
            );
        }
      if (pair > 0) {
        if (signalNodes.includes(i)) text('Δ', a.x + 8, a.y - 14, E, pair, 'left', 8);
        dot(a.x + 12, a.y - 12, 2, G, pair * 0.5);
        path(
          [
            [a.x + 12, a.y - 12],
            [a.x, a.y],
          ],
          signalNodes.includes(i) ? E : G,
          0.6,
          phase(q, 0.38, 0.48),
        );
      }
      if (nodeScale > 0) {
        dot(a.x, a.y, 3 * nodeScale, signalNodes.includes(i) ? C : A);
        if (signalNodes.includes(i)) glow(a.x, a.y, nodeScale * 0.7, C);
      }
    }
    const attrs = ['IMAGING', 'MORPHOLOGY', 'VIABILITY', 'DOSE–RESPONSE'];
    attrs.forEach((v, i) => {
      const pt = points[[0, 3, 20, 23][i]],
        compact = l.h < 500;
      label(
        v,
        [pt.x, pt.y],
        l.mobile
          ? i % 2
            ? l.w - l.gutter
            : l.gutter
          : compact
            ? l.w * (i % 2 ? 0.8 : 0.2)
            : pt.x + (i % 2 ? 70 : -70),
        l.mobile
          ? l.top + 54 + (i < 2 ? 0 : 20)
          : compact
            ? l.top + l.height * (i < 2 ? 0.55 : 0.38)
            : pt.y + (i < 2 ? -40 : 40),
        phase(q, 0.1 + i * 0.04, 0.2 + i * 0.04),
        A,
        i % 2 ? 'right' : 'left',
      );
    });
    const flow = phase(q, 0.5, 0.65),
      flowFrame = dataFlowLayout(l);
    if (q > 0.34)
      text('EARTH · PAIRED CONTROL', l.cx, flowFrame.labelY, G, phase(q, 0.34, 0.4), 'center', l.mobile ? 8 : 10);
    if (flow > 0) {
      const { x1, x2, width: bw, height: bh, y, busY, edge, railY, labelY, font } = flowFrame;
      const source = points.reduce((lowest, pt) => (pt.y > lowest.y ? pt : lowest), points[0]);
      // Descend from the lowest node, then divide symmetrically into the two outputs.
      const startY = source.y + 6,
        joinY = Math.min(busY - 5, startY + 12);
      path(
        [
          [source.x, startY],
          [source.x, joinY],
          [l.cx, joinY],
          [l.cx, busY],
        ],
        A,
        0.7,
        flow,
      );
      for (const [x, v] of [
        [x1, 'DATA TRANSFER'],
        [x2, 'PARTNER DATASET'],
      ]) {
        path(
          [
            [l.cx, busY],
            [x, busY],
            [x, y - bh / 2],
          ],
          A,
          0.7,
          flow,
        );
        brackets(x, y, bw, bh, A, 0.8, flow);
        text(v, x, y + font * 0.35, A, flow, 'center', font);
      }
      const feedback = phase(q, 0.66, 0.76);
      path(
        [
          [x2 + bw / 2, y],
          [edge, y],
          [edge, railY],
          [l.cx, railY],
        ],
        A,
        0.45 * flow,
        feedback,
        0.8,
        [3, 6],
      );
      text('NEXT CASSETTE', edge - 4, labelY, A, phase(q, 0.68, 0.72) * flow, 'right', l.mobile ? 9 : 11);
      const packets = Math.max(1, Math.min(8, Math.floor((busY - joinY) / 12)));
      for (let i = 0; i < packets; i++) {
        const f = (clock * 0.25 + i / packets) % 1;
        dot(l.cx, mix(joinY, busY, f), 1.5, C, flow);
      }
    }
    if (state.protein > 0) modelToProtein(edges, state.protein);
  }
  function formulation(p) {
    const l = layout,
      build = phase(p, 0.36, 0.48),
      r = l.unit;
    const tr = l.mobile
      ? Math.min(l.w * 0.37, Math.max(30, (l.height * 0.34 - 34) / 1.26))
      : Math.min(l.w * 0.2, l.height * 0.4);
    const centers = l.mobile
      ? [
          [l.cx, l.top + l.height * 0.18],
          [l.cx, l.top + l.height * 0.77],
        ]
      : [
          [l.w * 0.27, l.cy],
          [l.w * 0.73, l.cy],
        ];
    if (p < 0.48) {
      protein(l.cx, l.cy, r, 1, 1 - phase(p, 0.12, 0.2));
      for (let i = 0; i < 3; i++) {
        const transfer = phase(p, 0.36, 0.48),
          tx = centers[1][0] + (i - 2.5) * tr * 0.29,
          ty = centers[1][1] - 1.5 * tr * 0.28;
        const x = mix(l.cx + (i - 1) * r * 0.9, tx, transfer),
          y = mix(l.cy, ty, transfer),
          rr = mix(r * (0.16 + i * 0.12), tr * 0.105 * 0.68, transfer),
          f = phase(p, 0.04 + i * 0.05, 0.12 + i * 0.05);
        crystal(x, y, rr, A, f);
        text(
          ['NUCLEATION', 'GROWTH', 'MATURE'][i],
          x,
          l.cy + r * 0.62,
          A,
          f * (1 - transfer),
          'center',
          l.mobile ? 8 : 11,
        );
      }
    }
    if (build > 0)
      for (const [i, [x, y]] of centers.entries()) {
        const ink = i ? A : G;
        tray(x, y, tr, ink, phase(p, 0.48, 0.6), build);
        text(i ? 'ORBIT' : 'EARTH', x, y - tr * 0.75, ink, build, 'center', l.mobile ? 8 : 10);
        if (!l.mobile)
          crystalInset(
            x + tr * 0.7,
            y - tr * 0.95,
            tr * 0.18,
            [x + tr * 0.145, y - tr * 0.42],
            windowAt(p, 0.4 + i * 0.03, 0.48 + i * 0.03, 0.68, 0.72),
            ink,
            phase(p, 0.48, 0.6),
          );
      }
  }
  const renderers = [patient, screen, model, formulation];
  let previous;
  return (scene, p, frame, seconds = 0) => {
    layout = frame;
    clock = seconds;
    const l = layout,
      dpr = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(8000000 / Math.max(1, l.w * l.h)));
    const width = Math.round(l.w * dpr),
      height = Math.round(l.h * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, l.w, l.h);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.save();
    ctx.beginPath();
    ctx.rect(l.gutter, l.top - 16, l.w - l.gutter * 2, l.height + 32);
    ctx.clip();
    for (let i = 0; i < 85; i++) {
      const x = l.gutter + ((i * 73.137) % 1) * (l.w - 2 * l.gutter),
        y = l.top + ((i * 31.731) % 1) * l.height;
      dot(x, y, 0.55, A, 0.1);
    }
    if (scene === 0 && previous !== 0) patientScene.reset();
    previous = scene;
    renderers[scene](p);
    ctx.restore();
    brackets(l.cx, (l.top + l.bottom) / 2, l.w - l.gutter * 2, l.height + 24, A, 0.4);
  };
}
