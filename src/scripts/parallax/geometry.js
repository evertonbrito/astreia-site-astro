// Illustrative lengths in µm, sampled at hours 0 through 6 for pair A.
// The crystals and the plots read from the same series.
export const earth = [20, 24, 31, 35, 39, 44, 48];
export const orbit = [20, 25, 30, 39, 49, 56, 60];

export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v) => Math.max(0, Math.min(1, v));
export function ramp(a, b, value) {
  const f = clamp((value - a) / (b - a));
  return f * f * (3 - 2 * f);
}

// Orthographic isometry. Keep the stroke in screen space at every zoom level.
const cos30 = Math.cos(Math.PI / 6);
export function createIso({ scale = 1, origin = [0, 0] } = {}) {
  return {
    iso: (x, y, z = 0) => [origin[0] + (x - y) * cos30 * scale, origin[1] + ((x + y) / 2 - z) * scale],
  };
}

export function fit(boxes, { width, pad = 0 }) {
  const { iso } = createIso();
  // The extremal corners of a box follow from the signs of the projection.
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (const { x, y, z, w, d, h } of boxes) {
    left = Math.min(left, iso(x, y + d)[0]);
    right = Math.max(right, iso(x + w, y)[0]);
    top = Math.min(top, iso(x, y, z + h)[1]);
    bottom = Math.max(bottom, iso(x + w, y + d, z)[1]);
  }
  const scale = (width - 2 * pad) / (right - left);
  return {
    scale,
    origin: [pad - left * scale, pad - top * scale],
    width,
    height: Math.ceil((bottom - top) * scale + 2 * pad),
  };
}
