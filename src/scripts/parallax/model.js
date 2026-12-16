import { mix, clamp } from './timeline.js';
// Carry each existing lattice edge into a piece of the three authored protein
// rails. A travelling bend advances along the stroke, so no blank-frame swap or
// disconnected grid of line fragments is needed. All coordinates are 2D plates.
const smooth = (v) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
export function proteinRailSegments(paths, count) {
  const segments = [];
  for (let rail = 0; rail < 3; rail++) {
    const n = Math.floor(count / 3) + (rail < count % 3 ? 1 : 0),
      last = paths[rail].length - 1;
    for (let part = 0; part < n; part++)
      segments.push({ rail, start: Math.floor((part * last) / n), end: Math.floor(((part + 1) * last) / n) });
  }
  return segments;
}
export function bendProteinRail(edge, points, next, segment, pose, blend, progress, index, count) {
  const { start, end } = segment,
    delay = (0.12 * index) / Math.max(1, count - 1),
    result = [];
  for (let k = start; k <= end; k++) {
    const u = (k - start) / (end - start),
      bend = smooth((progress - delay - u * 0.2) / 0.68);
    const tx = pose.x + mix(points[k][0], next[k][0], blend) * pose.r,
      ty = pose.y + mix(points[k][1], next[k][1], blend) * pose.r;
    result.push([mix(mix(edge[0][0], edge[1][0], u), tx, bend), mix(mix(edge[0][1], edge[1][1], u), ty, bend)]);
  }
  return result;
}
export const proteinRungDraw = (progress, index, count) =>
  smooth((progress - 0.48 - (0.24 * index) / Math.max(1, count - 1)) / 0.28);
