// One world-space stack, registered to the 200-unit plate used for the approved
// drawings. The art and its interactive annotations stay in native pixel space.
import { createIso, depthSort, fit } from './isometric.js';

const deck = { x:-100, y:-100, w:200, d:200, h:4 };
const rise = 12;
const levels = [404,209,0];
const plates = levels.map((z,i) => ({ ...deck, z:z-deck.h, i }));
export const frame = fit([
  ...plates,
  { ...plates[0], z:levels[0]+rise-deck.h },
], {width:1536,pad:77});
const k = createIso(frame);
export const lift = k.shift(0,0,rise).y;
export const span = k.shift(0,0,levels[0]).y;

// Pixel contours for clipping the white artboards. The near corner of the lab
// bench is slightly offset. Preserve its original outline, including the bevel.
const rims = [
  'M89 537V550Q89 557 101 563L746 943Q768 954 790 943L1435 563Q1447 558 1447 550V537',
  'M89 537V550Q89 557 100 563L728 951Q750 964 773 951L1435 563Q1447 558 1447 550V537',
  'M89 537V551Q89 557 100 562L746 940Q768 952 790 940L1436 562Q1447 557 1447 551V537',
];
const rear = 'Q1447 528 1435 521L789 145Q768 133 747 145L100 521Q89 528 89 537Z';
const outboard = [
  // Far solar array
  'M870 284 1251 178 1296 301 915 412Z',
  // Microscope, camera, eyepieces and arm extending above the rear edges
  'M285 432V326Q285 307 297 285L342 203Q351 189 387 187V152Q385 112 442 126V116L477 99H490L524 115V151L516 160V188L536 175Q545 139 572 145Q585 144 592 157L608 134Q645 124 644 164L590 240V302Z M1060 350L1100 302Q1106 283 1122 282Q1142 222 1193 221Q1278 211 1276 361L1265 405L1278 451Z',
  '',
];
const files = ['01-space-lab','02-ground-lab','03-parallax'];
export const stack = depthSort(plates).map(({i}) => {
  const y = k.iso(0,0,levels[i])[1]-536;
  return {
    i, y, asset:'/assets/parallax/'+files[i]+'.webp',
    rim:rims[i], mask:rims[i]+rear, extension:outboard[i],
  };
});
export const guides = [-1,1].map(side => {
  const x = 98*side;
  return k.seg(k.iso(x,-x,0),k.iso(x,-x,levels[0]));
});
