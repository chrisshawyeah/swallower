// How fast the hole is, size by size, and how fast that looks: its top speed, how far the camera
// stands back (js/camera.js), how much of the screen it crosses a second, and how soon it gets
// going, by the real rules (js/logic.js). Then Hole.io's numbers beside ours (numbers only, from
// ~/work/rea/holeio/SPEC.md). No browser.
//   node tools/speed.mjs [--json]
import { Game, radiusOf, speedFor, shareOf, MAX_SIZE, R0 } from '../js/logic.js';
import { LEVELS } from '../js/levels.js';
import { camDist } from '../js/camera.js';

const STEP = 1 / 60; // the page's step (js/main.js)
const PHONE = [390, 844], DESK = [1280, 800];

// Seconds from standing still to 90% of top speed, the finger full on, stepped by the real rules
// in the middle of the biggest board with nothing on it.
function toNinety(size) {
  const g = new Game(LEVELS.length - 1);
  g.items = [];
  const h = g.hole;
  h.size = size; h.R = radiusOf(size); h.x = 0; h.z = 0; h.vx = 0; h.vz = 0;
  const top = speedFor(h.R);
  let t = 0;
  while (h.vx < 0.9 * top && t < 2) { g.input(1, 0); g.step(STEP); t += STEP; }
  return t;
}

const rows = [];
for (let size = 1; size <= MAX_SIZE; size++) {
  const R = radiusOf(size), top = speedFor(R);
  // The hole is shareOf(R) of the short side: the phone's width, the desktop's height.
  const phoneWide = (2 * R) / shareOf(R), deskWide = ((2 * R) / shareOf(R)) * (DESK[0] / DESK[1]);
  rows.push({
    size, R, top, holes: top / (2 * R), phoneScreens: top / phoneWide, deskScreens: top / deskWide, to90: toNinety(size),
    phoneDist: camDist(R, ...PHONE), deskDist: camDist(R, ...DESK), share: shareOf(R),
    phonePx: shareOf(R) * PHONE[0], deskPx: shareOf(R) * DESK[1],
  });
}

if (process.argv.includes('--json')) { console.log(JSON.stringify(rows, null, 1)); process.exit(0); }

const f = (v, d = 2, w = 6) => v.toFixed(d).padStart(w);
console.log('size  R (m)  top m/s  holes/s  screens/s (390 | 1280)  to 90% (s)  camera m (390 | 1280)  hole px (390 | 1280)');
for (const r of rows) {
  console.log(`${String(r.size).padStart(4)} ${f(r.R)} ${f(r.top, 2, 8)} ${f(r.holes, 2, 8)}   ${f(r.phoneScreens)} | ${f(r.deskScreens, 2, 4)}        ${f(r.to90, 3)}       ${f(r.phoneDist, 1)} | ${f(r.deskDist, 1, 5)}         ${f(r.phonePx, 0, 4)} | ${f(r.deskPx, 0, 4)}`);
}
const a = rows[0], b = rows[rows.length - 1];
console.log('');
console.log('                 ours (size 1 to 12)                Hole.io (one round)');
console.log(`hole grows       ${f(b.R / a.R, 1, 4)}x (${a.R} to ${b.R.toFixed(2)} m)            about 20x`);
console.log(`top speed        ${f(a.top, 1, 4)} to ${b.top.toFixed(1)} m/s = ${(b.top / a.top).toFixed(1)}x           3.6 to 25.5 units/s = 7.1x (3.6, 6.0, 8, 12, 15, 18.4, 22, 25.5)`);
console.log(`camera distance  ${f(a.phoneDist, 1, 4)} to ${b.phoneDist.toFixed(1)} m = ${(b.phoneDist / a.phoneDist).toFixed(1)}x (390x844)  12 to 42 = 3.5x (12 at 1.2, 25 at 4, 36 at 8, 67 at 16, 135 at 34)`);
console.log(`hole's share     ${f(a.share, 2, 4)} to ${b.share.toFixed(2)} of the short side    about 0.19 to 0.48 of the width`);
console.log(`on the screen    ${f(a.phoneScreens, 2, 4)} screen widths a second (phone)  about 0.56, every size`);
console.log(`camera distances ${f(a.top / a.phoneDist, 2, 4)} a second (phone), ${(a.top / a.deskDist).toFixed(2)} (desktop)   about 0.30, every size`);
console.log(`to 90% speed     ${f(a.to90, 3, 5)} s (one step: instant)         instant (acceleration 99,999)`);
console.log(`pinch zoom       0.7 to 1.6 x the camera distance     none`);
console.log(`(R0 ${R0} m; the speed is in metres, the zoom never changes it)`);
