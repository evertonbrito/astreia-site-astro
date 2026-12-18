import { mix, clamp } from './timeline.js';
export const AMBER = '#d7a35c',
  EMBER = '#C8622A',
  CONTROL = '#B8B8B8';
const TAU = Math.PI * 2;
export const ramp = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (v) => v * v * (3 - 2 * v);
export function diseaseThreshold(p, seconds = 0, reduced = false) {
  return 1 - 0.55 * ramp(p, 0.2, 0.5) + (reduced ? 0 : 0.01 * Math.sin(seconds * TAU * 0.3)) * ramp(p, 0.2, 0.5);
}
// Desktop: the sample and its two copies form one group centred in the frame.
export function patientFrame(l) {
  const r = Math.min(l.unit, l.w * 0.24);
  if (l.mobile) return { r, x: l.w * (l.w < 360 ? 0.41 : 0.46), copyX: Math.min(l.w * 0.82, l.w - l.gutter - 46) };
  const dx = Math.min(l.w * 0.3, r * 2.3),
    x = l.w / 2 - (dx - r * 0.78) / 2;
  return { r, x, copyX: x + dx };
}
export function aggregatePose(l, p = 0) {
  const f = patientFrame(l);
  // Mobile keeps its fixed offset. Desktop starts centred, makes room as the copies split off, and re-centres after.
  const aside = l.mobile ? 1 - smooth(ramp(p, 0.8, 1)) : smooth(ramp(p, 0.44, 0.52)) * (1 - smooth(ramp(p, 0.8, 1)));
  return {
    x: l.w / 2 + (f.x - l.w / 2) * aside,
    y: l.top + l.height * 0.53 + (l.mobile ? Math.min(32, l.height * 0.15) : 0),
    r: f.r,
  };
}
// One persistent sample becomes well B3; the other 23 split from its pose.
// Shrink before separation so large overlapping copies never fill the frame.
export function assayArrival(start, target, p, index) {
  const shrink = smooth(ramp(p, 0, 0.085)),
    spread = smooth(ramp(p, 0.04, 0.2));
  return {
    x: start.x + (target.x - start.x) * spread,
    y: start.y + (target.y - start.y) * spread,
    r: start.r + (target.r * 0.78 - start.r) * shrink,
    alpha: index === 8 ? 1 : smooth(ramp(p, 0.095, 0.17)),
    dish: smooth(ramp(p, 0.12, 0.2)),
  };
}
export function patientState(p) {
  const out = smooth(ramp(p, 0.5, 0.62)),
    back = smooth(ramp(p, 0.8, 0.9));
  return {
    travel: out * (1 - back),
    copies: ramp(p, 0.5, 0.515) * (1 - ramp(p, 0.88, 0.9)),
    guides: ramp(p, 0.5, 0.515) * (1 - ramp(p, 0.88, 0.9)),
    delta: ramp(p, 0.66, 0.68) * (1 - ramp(p, 0.84, 0.86)),
    marker: ramp(p, 0.32, 0.34) * (1 - ramp(p, 0.76, 0.78)),
    vial: 1 - ramp(p, 0.88, 0.9),

    active:
      p >= 0.2 && p < 0.5 ? 'ember' : p >= 0.5 && p < 0.66 ? 'copies' : p >= 0.66 && p < 0.8 ? 'delta' : 'none',
  };
}
export function followPatientProgress(current, target, dt, reduced = false) {
  return reduced ? target : current + (target - current) * (1 - Math.pow(0.9, Math.max(0, dt) * 60));
}
function patientGuides(pose, targets) {
  return targets.map((target) => {
    const a = Math.atan2(target.y - pose.y, target.x - pose.x);
    const start = pose.surface(a);
    return [start, [target.x - Math.cos(a) * target.r * 1.08, target.y - Math.sin(a) * target.r * 1.08]];
  });
}
export function createPatientScene() {
  let lastTime = null,
    markerStart = null,
    markerWasVisible = false;
  const weights = { ember: 0, copies: 0, delta: 0, neutral: 1 };
  return {
    reset() {
      lastTime = null;
      markerStart = null;
      markerWasVisible = false;
    },
    draw(ctx, l, p, seconds, reduced, helpers) {
      const { path, dot, text, aggregate: drawAggregate } = helpers,
        state = patientState(p),
        main = aggregatePose(l, p);
      const dt = lastTime == null ? 0 : Math.max(0, Math.min(0.1, seconds - lastTime));
      lastTime = seconds;
      for (const key of Object.keys(weights)) {
        const target = key === 'neutral' ? (state.active === 'none' ? 1 : 0) : state.active === key ? 1 : 0;
        if (reduced || dt === 0) weights[key] = target;
        else
          weights[key] += Math.sign(target - weights[key]) * Math.min(Math.abs(target - weights[key]), dt / 0.4);
      }
      const dim = (key) => 0.35 + 0.65 * Math.max(weights.neutral, weights[key]);
      const body = drawAggregate(ctx, {
        ...main,
        seconds,
        reduced,
        disease: p,
        annotate: true,
        emberAlpha: dim('ember'),
        neutralAlpha: 0.35 + 0.65 * weights.neutral,
        halo: state.active === 'ember' ? weights.ember * 0.6 : 0,
      });
      // Tube: 40 CSS px, rounded base, two cap strokes and a 60% fill.
      // On desktop it sits with the group, up and to the left of the sample.
      const frame = patientFrame(l),
        vx = l.mobile ? l.gutter + 18 : Math.max(l.gutter + 18, main.x - frame.r * 1.3 - 40),
        vy = l.top + 8,
        vial = state.vial;
      if (vial > 0) {
        const outline = [
          [vx - 9, vy + 4],
          [vx - 9, vy + 31],
        ];
        for (let i = 0; i <= 12; i++) {
          const a = Math.PI - (i * Math.PI) / 12;
          outline.push([vx + Math.cos(a) * 9, vy + 31 + Math.sin(a) * 9]);
        }
        outline.push([vx + 9, vy + 4], [vx - 9, vy + 4]);
        path(outline, AMBER, vial, ramp(p, 0.02, 0.055), 0.85);
        path(
          [
            [vx - 11, vy],
            [vx + 11, vy],
          ],
          AMBER,
          vial,
          ramp(p, 0.055, 0.065),
          0.85,
        );
        path(
          [
            [vx - 11, vy + 4],
            [vx + 11, vy + 4],
          ],
          AMBER,
          vial,
          ramp(p, 0.065, 0.075),
          0.85,
        );
        path(
          [
            [vx - 8, vy + 17],
            [vx + 8, vy + 17],
          ],
          AMBER,
          vial,
          ramp(p, 0.075, 0.085),
          0.75,
        );
        for (let i = 0; i < 24 * ramp(p, 0.085, 0.1); i++)
          dot(vx + Math.sin(i * 2.399) * 6, vy + 19 + ((i * 0.618) % 1) * 15, 0.6, AMBER, vial * 0.7);
        ['PATIENT-DERIVED', 'RARE DISEASE', 'n = 1'].forEach((line, i) =>
          text(
            line,
            vx - 14,
            vy + 57 + i * 15,
            AMBER,
            vial * ramp(p, 0.1 + i * 0.03, 0.12 + i * 0.03),
            'left',
            10,
          ),
        );
        const end = body.surface(-2.05);
        // From the mouth along the exterior upper-left corridor, not to the label.
        const guide = ramp(p, 0.08, 0.1) * vial;
        const lineX = l.mobile ? Math.max(l.gutter + 98, end[0]) : end[0];
        path(
          [[vx + 11, vy], [lineX, Math.min(vy, end[1] - 24)], [lineX, end[1] - 12], end],
          AMBER,
          0.55 * guide,
          1,
          0.75,
        );
        if (guide > 0) dot(...end, 1.5, AMBER, guide);
      }
      const visible = state.marker > 0;
      if (visible && !markerWasVisible) markerStart = seconds;
      if (!visible) markerStart = null;
      markerWasVisible = visible;
      if (visible) {
        // Anchor stays on the visible contour of the upper-left diseased lobe.
        const angle = -2.35,
          anchor = body.surface(angle);
        const compact = !l.mobile && l.height < 220;
        // Desktop: the label joins the vial's column, under its caption, and the
        // leader turns once to reach the lobe (the same elbow as the vial's line).
        const column = !l.mobile && !compact;
        const lx = l.mobile ? l.w * 0.66 : column ? vx - 14 : body.x - body.r * 1.08 - 10,
          ly = l.mobile
            ? Math.max(l.top + 96, body.y - body.r * 1.08 - 24)
            : compact
              ? l.top + 43
              : Math.max(anchor[1], vy + 57 + 30 + 40);
        const elapsed = reduced ? 10 : Math.max(0, seconds - markerStart);
        const sequence = Math.min(ramp(p, 0.32, 0.36), elapsed / 0.35),
          opacity = 0.85 * state.marker;
        const end = l.mobile ? [lx, ly + 7] : column ? [lx, ly] : [lx + 8, ly];
        path(
          l.mobile ? [anchor, [anchor[0], ly + 7], end] : column ? [anchor, [anchor[0], ly], end] : [anchor, end],
          EMBER,
          opacity,
          Math.min(1, sequence * 2),
          0.75,
        );
        dot(...anchor, 1.5, EMBER, opacity);
        path(
          l.mobile
            ? [
                [lx - 8, ly + 7],
                [lx + 8, ly + 7],
              ]
            : [
                [end[0], ly - 5],
                [end[0], ly + 5],
              ],
          EMBER,
          opacity,
          ramp(sequence, 0.5, 1),
          0.75,
        );
        const chars = reduced
          ? 14
          : Math.min(14, Math.floor(Math.max(0, elapsed - 0.35) * 40), Math.floor(ramp(p, 0.34, 0.39) * 14));
        ctx.save();
        ctx.letterSpacing = '0.12em';
        text(
          (compact ? 'MARKER' : 'DISEASE MARKER').slice(0, chars),
          lx,
          l.mobile ? ly - 5 : ly - 9,
          EMBER,
          opacity,
          l.mobile ? 'center' : column ? 'left' : 'right',
          compact ? 10 : l.mobile ? 11 : 12,
        );
        ctx.restore();
      }
      const gap = Math.min(l.height * 0.33, Math.max(main.r * 0.65, main.r * 0.22 + 46)),
        copyX = frame.copyX;
      const targets = [
        { x: copyX, y: main.y - gap, r: main.r * 0.22 },
        { x: copyX, y: main.y + gap, r: main.r * 0.22 },
      ];
      const guides = patientGuides(body, targets);
      if (state.guides > 0)
        guides.forEach((guide, i) => path(guide, i ? AMBER : CONTROL, state.guides * 0.5, 1, 0.75));
      if (state.copies > 0)
        targets.forEach((target, i) => {
          const travel = state.travel,
            x = mix(main.x, target.x, travel),
            y = mix(main.y, target.y, travel),
            r = main.r * mix(1, 0.22, travel);
          const alpha = state.copies * dim('copies');
          ctx.save();
          ctx.shadowColor = i ? AMBER : CONTROL;
          ctx.shadowBlur = state.active === 'copies' ? 8 * weights.copies : 0;
          drawAggregate(ctx, {
            x,
            y,
            r,
            seconds,
            reduced,
            ink: i ? AMBER : CONTROL,
            disease: i ? p : 0,
            moving: !!i,
            alpha,
            halo: 0,
            groupGlow: state.active === 'copies' ? weights.copies : 0,
          });
          ctx.restore();
          const captionAlpha = ramp(p, i ? 0.64 : 0.62, i ? 0.66 : 0.64) * (1 - ramp(p, 0.8, 0.84));
          text(
            i ? 'ORBIT SAMPLE' : 'EARTH CONTROL',
            target.x,
            Math.min(l.bottom + 5, target.y + target.r * 1.15 + (l.height < 180 ? 11 : 17)),
            i ? AMBER : CONTROL,
            captionAlpha,
            'center',
            l.mobile ? 9 : 11,
          );
        });
      if (state.delta > 0) {
        const amplitude = p >= 0.7 && p <= 0.8 ? 0.2 : 0.1,
          pulse = reduced ? 1 : 1 + amplitude * Math.sin(seconds * TAU * 0.5),
          x = copyX,
          y = main.y + 7;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(pulse, pulse);
        ctx.shadowColor = AMBER;
        ctx.shadowBlur = state.active === 'delta' ? 8 : 0;
        text('Δ', 0, 0, AMBER, state.delta * (state.active === 'delta' ? 0.6 : dim('delta')), 'center', 24);
        ctx.shadowBlur = 0;
        text('Δ', 0, 0, AMBER, state.delta * dim('delta'), 'center', 24);
        ctx.restore();
      }
      return state;
    },
  };
}
