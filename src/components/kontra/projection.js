// Smintfy isometric-technical-drawing kernel. All dimensions are in board units.
import { createIso, fit, depthSort } from './isometric.js';
export { depthSort };
export const deck = { x:-140, y:-140, z:-8, w:280, d:280, h:8, r:12 };
export const levels = [321,144,0];
export const frame = fit([
  ...levels.map(z => ({...deck, z:z-8})),
  {...deck, z:levels[0]+20-8}, // selected layer travel
  {x:-32,y:-172,z:levels[0],w:64,d:344,h:94}, // raised arrays
  {x:-40,y:-40,z:levels[0],w:80,d:80,h:128}, // docking ring and entry
], { width:600, pad:20 });
export const { iso, slab, cylinder, ring, quad, outline, seg, onPlane, shift, extrude } =
  createIso({scale:frame.scale});
export const at = (x,y,z=0) => 'translate(' + iso(x,y,z).join(' ') + ')';
export const line = (a,b) => seg(iso(...a),iso(...b));
export const range = n => Array.from({length:n}, (_,i) => i);
