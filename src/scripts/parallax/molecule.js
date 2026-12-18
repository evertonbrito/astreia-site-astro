import { fit, createIso, clamp, ramp } from './geometry.js';

// Sucrose, PubChem CID 5988. 3D conformer in Å, bonds indexed from zero.
// https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/5988/record/SDF?record_type=3d
const atoms = [
  [-1.4680,  0.4385, -0.9184, 'O'],
  [-0.6033, -0.8919,  0.8122, 'O'],
  [ 0.9285,  0.4834, -0.3053, 'O'],
  [-3.0702, -2.0054,  1.1933, 'O'],
  [-4.6200,  0.6319,  0.7326, 'O'],
  [ 1.2231,  0.2156,  2.5658, 'O'],
  [ 3.6108, -1.7286,  0.6379, 'O'],
  [ 3.1500,  1.8347,  1.1537, 'O'],
  [-1.9582, -1.8480, -2.4300, 'O'],
  [-1.3845,  3.2450, -0.8933, 'O'],
  [ 3.8369,  0.2057, -2.5044, 'O'],
  [-1.4947, -0.8632, -0.3037, 'C'],
  [-2.9301, -1.0229,  0.1866, 'C'],
  [-3.2290,  0.3737,  0.6887, 'C'],
  [-2.5505,  1.2243, -0.3791, 'C'],
  [ 0.7534, -0.7453,  0.3971, 'C'],
  [ 1.6462, -0.7853,  1.6390, 'C'],
  [ 3.1147, -0.5553,  1.2746, 'C'],
  [ 3.2915,  0.6577,  0.3521, 'C'],
  [ 2.2579,  0.7203, -0.7858, 'C'],
  [-1.0903, -1.9271, -1.3122, 'C'],
  [-2.0027,  2.5323,  0.1653, 'C'],
  [ 2.5886, -0.1903, -1.9666, 'C'],
  [-3.6217, -1.2732, -0.6273, 'H'],
  [-2.8148,  0.5301,  1.6917, 'H'],
  [-3.2289,  1.4361, -1.2150, 'H'],
  [ 1.0588, -1.5992, -0.2109, 'H'],
  [ 1.5257, -1.7530,  2.1409, 'H'],
  [ 3.6908, -0.4029,  2.1956, 'H'],
  [ 4.3100,  0.6750, -0.0511, 'H'],
  [ 2.2441,  1.7505, -1.1644, 'H'],
  [-1.1311, -2.9324, -0.8803, 'H'],
  [-0.0995, -1.7686, -1.7400, 'H'],
  [-1.2448,  2.3605,  0.9369, 'H'],
  [-2.7990,  3.1543,  0.5841, 'H'],
  [ 1.8210, -0.1132, -2.7443, 'H'],
  [ 2.6532, -1.2446, -1.6891, 'H'],
  [-3.9800, -1.9485,  1.5318, 'H'],
  [-4.7364,  1.5664,  0.9746, 'H'],
  [ 0.2787,  0.0666,  2.7433, 'H'],
  [ 4.5490, -1.5769,  0.4327, 'H'],
  [ 3.3427,  2.6011,  0.5871, 'H'],
  [-1.6962, -2.5508, -3.0488, 'H'],
  [-0.6790,  2.6806, -1.2535, 'H'],
  [ 3.7489,  1.1234, -2.8135, 'H'],
];
const bonds = [
  [0, 11], [0, 14], [1, 11], [1, 15], [2, 15], [2, 19], [3, 12], [3, 37],
  [4, 13], [4, 38], [5, 16], [5, 39], [6, 17], [6, 40], [7, 18], [7, 41],
  [8, 20], [8, 42], [9, 21], [9, 43], [10, 22], [10, 44], [11, 12], [11, 20],
  [12, 13], [12, 23], [13, 14], [13, 24], [14, 21], [14, 25], [15, 16], [15, 26],
  [16, 17], [16, 27], [17, 18], [17, 28], [18, 19], [18, 29], [19, 22], [19, 30],
  [20, 31], [20, 32], [21, 33], [21, 34], [22, 35], [22, 36],
];

const silver = '#e0e5e6', amber = '#ffb967';
const radii = { C: 0.37, O: 0.334, H: 0.172 };
const heavyAtoms = atoms.filter(atom => atom[3] !== 'H');

// Rotate the scientific coordinates, then express the camera basis in the
// isometric world. Increasing depth moves an atom towards the viewer.
function orientation(a, b, roll) {
  const ca = Math.cos(a), sa = Math.sin(a);
  const cb = Math.cos(b), sb = Math.sin(b);
  const cd = Math.cos(roll), sd = Math.sin(roll);
  return ([x, y, z]) => {
    const v = y * ca - z * sa, w = y * sa + z * ca;
    const u = x * cb - w * sb;
    return [u * cd - v * sd, u * sd + v * cd, x * sb + w * cb];
  };
}

const unitScale = Math.sqrt(2 / 3);
const unitIso = createIso({ scale: unitScale }).iso;
function world([u, v, w]) {
  const a = u / Math.sqrt(2), b = v / Math.sqrt(6), c = w / Math.sqrt(3);
  return [a + b + c, -a + b + c, c - 2 * b];
}

// The meridians and parallels share one spherical mesh. Secondary curves
// fade away as the camera recedes, leaving the main contours in place.
const tilt = orientation(-0.89, 0.44, 0.27);
function ring(fn) {
  return Array.from({ length: 41 }, (_, k) => {
    const t = k * Math.PI / 20;
    return tilt(fn(Math.cos(t), Math.sin(t)));
  });
}
function meridian(t) {
  return ring((x, y) => [x * Math.cos(t), x * Math.sin(t), y]);
}
function parallel(t) {
  return ring((x, y) => [x * Math.cos(t), y * Math.cos(t), Math.sin(t)]);
}
const arc = Math.PI / 5;
const contours = [meridian(0), meridian(2 * arc), meridian(3 * arc), parallel(0)];
const details = [meridian(arc), meridian(4 * arc), parallel(-arc), parallel(arc)];
const hydrogen = [meridian(0), meridian(Math.PI / 2), parallel(0)];

// Project once per orientation, not once per atom. Clip each curve at the
// near hemisphere so the atom's back edges never show through its face.
function hemisphere(curves, rotate) {
  const path = new Path2D();
  for (const curve of curves) {
    let px, py, pz;
    for (const point of curve) {
      const rotated = rotate(point);
      const [x, y] = unitIso(...world(rotated)), z = rotated[2];
      if (pz !== undefined && (pz < 0) !== (z < 0)) {
        const t = z / (z - pz);
        const u = x + t * (px - x), v = y + t * (py - y);
        if (z < 0) path.lineTo(u, v);
        else path.moveTo(u, v);
      }
      if (z >= 0) {
        if (pz === undefined) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      px = x; py = y; pz = z;
    }
  }
  return path;
}

function drawAtom(ctx, atom, paths, opacity) {
  const { x, y, radius, element, depth } = atom;
  const light = element === 'H';
  const intensity = opacity * clamp(0.84 + 0.092 * depth) * (light ? 0.84 : 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.lineWidth /= radius;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = element === 'O' ? amber : silver;
  ctx.globalAlpha = intensity;
  ctx.stroke();
  ctx.globalAlpha = intensity * (light ? 0.45 : 0.54) * ramp(3, 7, radius);
  ctx.stroke(light ? paths.hydrogen : paths.contours);
  if (!light && radius > 12) {
    ctx.globalAlpha *= ramp(12, 21, radius);
    ctx.stroke(paths.details);
  }
  ctx.restore();
}

function drawBond(ctx, a, b, scale, opacity) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < Math.min(a.radius, b.radius)) return;
  const offset = b.element === 'H' ? 0 : scale * 0.066 * ramp(14, 36, scale);
  const u = -dy * offset / length, v = dx * offset / length;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(a.x + u, a.y + v);
  ctx.lineTo(b.x + u, b.y + v);
  if (offset > 0) {
    ctx.lineTo(b.x - u, b.y - v);
    ctx.lineTo(a.x - u, a.y - v);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = silver;
  ctx.globalAlpha = opacity * clamp(0.76 + (a.depth + b.depth) * 0.058) * (b.element === 'H' ? 0.78 : 1);
  ctx.stroke();
  ctx.restore();
}

export function drawMolecule(ctx, x, y, size, pose, rx = 0, ry = 0, showH = false) {
  if (size <= 0 || ctx.globalAlpha === 0) return;
  const travel = 0.82 * ramp(0, 1, pose);
  const rotate = orientation(3.204 - 0.93 * travel + ry, 0.04 - 0.7 * travel + rx, -0.218 + 0.16 * travel);
  const visible = showH ? atoms : heavyAtoms;
  const view = visible.map(atom => {
    const rotated = rotate(atom), element = atom[3];
    const center = world(rotated);
    const [u, v] = unitIso(...center);
    return { center, element, u, v, depth: rotated[2], radius: radii[element] };
  });
  const boxes = view.map(({ center: [a, b, c], radius: r }) => ({
    x: a - r, y: b - r, z: c - r, w: 2 * r, d: 2 * r, h: 2 * r,
  }));
  const frame = fit(boxes, { width: size * 1.53 });
  const left = Math.min(...view.map(a => a.u - a.radius));
  const right = Math.max(...view.map(a => a.u + a.radius));
  const top = Math.min(...view.map(a => a.v - a.radius));
  const bottom = Math.max(...view.map(a => a.v + a.radius));
  const scale = Math.min(frame.scale / unitScale, size / (right - left), size * 0.69 / (bottom - top), size / 9.65);
  const { iso } = createIso({
    origin: [x - scale * (left + right) / 2, y - scale * (top + bottom) / 2],
    scale: scale * unitScale,
  });
  const paths = {
    contours: hemisphere(contours, rotate),
    details: hemisphere(details, rotate),
    hydrogen: showH ? hemisphere(hydrogen, rotate) : null,
  };
  const opacity = ctx.globalAlpha;
  const layers = view.map(atom => {
    [atom.x, atom.y] = iso(...atom.center);
    atom.radius *= scale;
    return { depth: atom.depth, draw: () => drawAtom(ctx, atom, paths, opacity) };
  });
  for (const [i, j] of bonds) {
    const a = view[i], b = view[j];
    if (!b) continue;
    // Render the rod behind both connected spheres, including equal-depth poses.
    layers.push({ depth: Math.min(a.depth, b.depth) - 0.001, draw: () => drawBond(ctx, a, b, scale, opacity) });
  }
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.lineJoin = ctx.lineCap = 'round';
  layers.sort((a, b) => a.depth - b.depth).forEach(layer => layer.draw());
  ctx.restore();
}
