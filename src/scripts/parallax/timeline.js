// V3 uses the patient-to-formulation excerpt of Astreia's Inside Tessera film.
// Distances are in small viewport heights. End before the flight home.
export function sequence(portrait) {
  const lengths = portrait ? [240, 270, 240, 300] : [360, 400, 360, 450];
  // Release the pin when the crystals finish growing or the desktop insets close.
  const endOfFormulation = portrait ? 0.6 : 0.72;
  const span = lengths[0] + lengths[1] + lengths[2] + lengths[3] * endOfFormulation;
  return {
    span,
    at(progress) {
      let t = clamp(progress) * span;
      let scene = 0;
      while (scene < lengths.length - 1 && t >= lengths[scene]) t -= lengths[scene++];
      return { scene, p: t / lengths[scene] };
    },
  };
}
export const clamp = (v) => Math.max(0, Math.min(1, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (v) => {
  v = clamp(v);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
};
export const phase = (p, a, b) => ease((p - a) / (b - a));
export const windowAt = (p, a, b, c, d) => phase(p, a, b) * (1 - phase(p, c, d));
export const signalNodes = [7, 14, 20];
// The actual shared caption block defines the drawing's lower safe edge.
export function filmLayout(w, h, nav, copyTop, still = false) {
  const mobile = w <= h,
    top = still ? 18 : Math.max(nav + 28, h * 0.16),
    bottom = still ? h - 18 : copyTop - 44,
    height = Math.max(100, bottom - top);
  return {
    w,
    h,
    mobile,
    top,
    bottom,
    height,
    cx: w / 2,
    cy: top + height * 0.49,
    unit: Math.min(w * (mobile ? 0.34 : 0.24), height * 0.42),
    gutter: w * (mobile ? 0.06 : 0.038),
  };
}
export function wellPoint(i, l, lift = 0) {
  const dx = Math.min(l.w * (l.mobile ? 0.135 : 0.108), Math.max(52, l.height * 0.24)),
    dy = l.height * 0.205;
  return {
    x: l.cx + ((i % 6) - 2.5) * dx,
    y: l.cy + (Math.floor(i / 6) - 1.5) * dy - lift * l.height * 0.16,
    r: Math.min(dx * 0.33, dy * 0.36),
  };
}
// Complete the Earth feedback before transferring the existing model strokes.
// Annotations retract while the lattice edges fold into the protein rails.
export function dataProteinFrame(p) {
  p = clamp(p);
  return {
    construction: p <= 0.8 ? Math.min(p, 0.76) : 0.76 * (1 - phase(p, 0.8, 0.9)),
    retract: phase(p, 0.8, 0.9),
    protein: p >= 1 ? 1 : clamp((p - 0.8) / 0.2),
  };
}

// Two balanced outlets and a feedback rail, entirely inside the caption-safe frame.
export function dataFlowLayout(l) {
  const inset = Math.min(18, l.w * 0.025),
    edge = l.w - l.gutter - inset;
  const gap = Math.max(24, Math.min(64, l.w * 0.045));
  const width = Math.min(180, (l.w - 2 * l.gutter - 4 * inset - gap) / 2);
  const height = Math.max(18, Math.min(30, l.height * 0.18));
  const y = l.bottom - height / 2 - 10,
    busY = y - height / 2 - Math.max(8, Math.min(18, l.height * 0.06));
  return {
    x1: l.cx - (width + gap) / 2,
    x2: l.cx + (width + gap) / 2,
    width,
    height,
    y,
    busY,
    edge,
    railY: l.top + 26,
    labelY: l.top + 14,
    font: l.mobile ? 10 : 11,
  };
}

// Use the union of all authored views: turning cannot change the fit or clip a strand.
export function drawingBounds(frames) {
  const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const frame of frames)
    for (const points of [...frame.paths, frame.dots])
      for (const [x, y] of points) {
        b.minX = Math.min(b.minX, x);
        b.maxX = Math.max(b.maxX, x);
        b.minY = Math.min(b.minY, y);
        b.maxY = Math.max(b.maxY, y);
      }
  return b;
}
export function fitProteinPose(l, b, x, y, r) {
  const pad = Math.min(16, l.height * 0.08),
    left = l.gutter + pad,
    right = l.w - l.gutter - pad,
    top = l.top + pad,
    bottom = l.bottom - pad;
  const fit = Math.min(
    1,
    (right - left) / ((b.maxX - b.minX) * l.unit),
    (bottom - top) / ((b.maxY - b.minY) * l.unit),
  );
  const radius = Math.max(0, r * fit),
    cx = x - ((b.minX + b.maxX) * radius) / 2,
    cy = y - ((b.minY + b.maxY) * radius) / 2;
  return {
    x: Math.max(left - b.minX * radius, Math.min(right - b.maxX * radius, cx)),
    y: Math.max(top - b.minY * radius, Math.min(bottom - b.maxY * radius, cy)),
    r: radius,
  };
}
