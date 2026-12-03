// Toy Room: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

export const KINDS = {
  block: { r: 0.2, h: 0.4, name: 'block', names: 'blocks', tints: ['#ff5d73', '#ffd23f', '#3fc1ff', '#7be07b', '#b088ff'] },
  duck: { r: 0.22, h: 0.42, name: 'duck', names: 'ducks' },
  crayon: { r: 0.24, h: 0.16, name: 'crayon', names: 'crayons', tints: ['#ff4f5e', '#2f9bff', '#38c172', '#ffb627', '#a35dff'] },
  toyball: { r: 0.26, h: 0.52, name: 'ball', names: 'balls', tints: ['#ff6b9a', '#4ecbff', '#ffe14d', '#7ee081'] },
  car: { r: 0.4, h: 0.42, name: 'toy car', names: 'toy cars', tints: ['#ff4f5e', '#2f9bff', '#ffb627', '#38c172'] },
  stacker: { r: 0.35, h: 0.72, name: 'ring stack', names: 'ring stacks' },
  drum: { r: 0.42, h: 0.6, name: 'drum', names: 'drums' },
  robot: { r: 0.55, h: 1.05, name: 'robot', names: 'robots' },
  toybox: { r: 0.8, h: 0.9, name: 'toy box', names: 'toy boxes' },
  bed: { r: 1.5, h: 1.1, name: 'toy bed', names: 'toy beds', star: true },
  // The crumbs: spilt beads, marbles and confetti, laid by the thousand in rugs and stripes.
  bead: { r: 0.06, h: 0.08, name: 'bead', names: 'beads', crumb: true, worth: 0.15, tints: ['#ff5d73', '#ffd23f', '#3fc1ff', '#7be07b', '#b088ff'] },
  marble: { r: 0.08, h: 0.15, name: 'marble', names: 'marbles', crumb: true, worth: 0.25, tints: ['#4ecbff', '#ff6b9a', '#7ee081', '#ffe14d'] },
  confetti: { r: 0.07, h: 0.02, name: 'confetti', names: 'confetti', crumb: true, worth: 0.1, tints: ['#ff4f7a', '#ffd23f', '#3fc1ff', '#38c172', '#b088ff', '#ffffff'] },
  // One new kind for each size from 2 to 11, so every size the hole grows to opens something.
  teddy: { r: 0.3, h: 0.66, name: 'teddy bear', names: 'teddy bears' },
  toyrocket: { r: 0.64, h: 1.6, name: 'toy rocket', names: 'toy rockets' },
  rockhorse: { r: 0.95, h: 1.45, name: 'rocking horse', names: 'rocking horses' },
  toycastle: { r: 1.12, h: 1.45, name: 'toy castle', names: 'toy castles' },
  toytrain: { r: 1.35, h: 1.1, name: 'toy train', names: 'toy trains' },
  dollhouse: { r: 1.7, h: 3.3, name: 'dollhouse', names: 'dollhouses', star: true },
};

// Shapes the levels share.
// A town of block towers, `cols` by `rows` of them `gap` apart, from `low` to `high` blocks tall
// in a repeating pattern, so each town has its own skyline.
function town(b, cx, cz, cols, rows, gap, low, high) {
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const n = low + ((i * 2 + j * 3) % (high - low + 1));
      b.stack(cx + (i - (cols - 1) / 2) * gap, cz + (j - (rows - 1) / 2) * gap, Array(n).fill('block'));
    }
  }
}
// A race track's lane for b.path: two straights from cz - half to cz + half, `rad` either side of
// cx, joined by half circles, the whole loop measured out evenly.
const track = (cx, cz, half, rad) => t => {
  const straight = 2 * half, bend = Math.PI * rad, all = 2 * straight + 2 * bend;
  let l = t * all;
  if (l < straight) return [cx + rad, cz + half - l];
  l -= straight;
  if (l < bend) { const a = l / rad; return [cx + Math.cos(a) * rad, cz - half - Math.sin(a) * rad]; }
  l -= bend;
  if (l < straight) return [cx - rad, cz - half + l];
  l -= straight;
  const a = Math.PI + l / rad;
  return [cx + Math.cos(a) * rad, cz + half - Math.sin(a) * rad];
};
// For a field's `keep`: inside a ring from r0 to r1 round (cx, cz); in every other band `w` deep.
const disc = (cx, cz, r0, r1) => (x, z) => { const d = Math.hypot(x - cx, z - cz); return d >= r0 && d < r1; };
const bands = (w, odd = 0) => (x, z) => (Math.floor((z + 100) / w) + odd) % 2 === 0;
const not = keep => (x, z) => !keep(x, z);

export const LEVELS = [
  {
    world: 'toys', w: 17, d: 25, time: 20, goals: [['block', 160], ['duck', 35]],
    layout(b) {
      // Four block towns, one in each corner, each with a fence of single blocks along its front.
      town(b, -4.6, -8.6, 4, 3, 1.0, 2, 4);
      town(b, 4.6, -8.6, 4, 3, 1.0, 2, 4);
      b.line('block', -6.6, -6.4, -2.6, -6.4, 9);
      b.line('block', 2.6, -6.4, 6.6, -6.4, 9);
      town(b, -5.2, 5.6, 3, 3, 1.0, 2, 3);
      town(b, 5.2, 5.6, 3, 3, 1.0, 2, 3);
      b.line('block', -6.7, 3.6, -3.7, 3.6, 7);
      b.line('block', 3.7, 3.6, 6.7, 3.6, 7);
      // Two block roads up from the start to the pond.
      b.line('block', -1.3, 8.6, -1.3, 3.6, 11);
      b.line('block', 1.3, 8.6, 1.3, 3.6, 11);
      // The duck pond: two rings of ducks round a pool of marbles, teddy bears watching from the bank.
      b.ring('duck', 0, -1.4, 2.7, 18);
      b.ring('duck', 0, -1.4, 1.75, 10, 0.3);
      b.ring('teddy', 0, -1.4, 3.7, 8, 0.4);
      // Duck parades down both sides.
      b.line('duck', -7.4, -3.6, -7.4, 1.2, 8);
      b.line('duck', 7.4, -3.6, 7.4, 1.2, 8);
      // Cars parked down the street between the top towns, balls at the street corners.
      b.line('car', 0, -11.6, 0, -6.6, 4);
      b.one('toyball', -2.2, -5.6); b.one('toyball', 2.2, -5.6); b.one('toyball', -2.2, -11.8); b.one('toyball', 2.2, -11.8);
      b.wave('crayon', 10.2, 0.3, 22, -7.6, 7.6);
      b.scatter('block', 14);
      b.scatter('duck', 4);
      b.scatter('toyball', 18);
      b.scatter('stacker', 10);
      b.scatter('teddy', 8);
      b.scatter('car', 6);
      b.scatter('crayon', 30);
      b.one('clock', 7.6, -12.0); b.one('gulp', -7.6, 9.6); b.one('magnet', 0, -4.9);
      // The rugs: marbles in the pond, then beads and confetti in stripes across the room.
      b.field('marble', 0.24, [-1.4, -2.8, 1.4, 0], disc(0, -1.4, 0, 1.2));
      b.field('bead', 0.32, null, bands(1.6));
      b.field('confetti', 0.44, null, bands(1.6, 1));
    },
  },
  {
    world: 'toys', w: 19, d: 27, time: 20, goals: [['crayon', 120], ['car', 25]],
    layout(b) {
      // The race track: cars nose to tail round the lane, crayons marking both its edges.
      b.path('car', track(0, -2, 4, 5.2), 28, true);
      b.path('crayon', track(0, -2, 4, 6.1), 84, true);
      b.path('crayon', track(0, -2, 4, 4.3), 66, true);
      // Grandstands of block stacks down both sides, teddy bears in the front row.
      for (const x of [-8.4, 8.4]) {
        for (let k = 0; k < 10; k++) b.stack(x, -9.4 + k * 1.45, ['block', 'block', 'block'].slice(0, 2 + (k % 2)));
        b.line('teddy', x * 0.86, -8.6, x * 0.86, 3.4, 9);
      }
      // The infield: a pit of block towers, a ring of balls round a trophy of ring stacks.
      town(b, 0, 0.6, 3, 2, 1.0, 2, 3);
      b.ring('toyball', 0, -4.6, 1.6, 8);
      b.stack(0, -4.6, ['stacker', 'stacker', 'stacker']);
      // The pit lane below the track: cars waiting, ducks cheering.
      b.line('car', -7.6, 10.4, -3.2, 10.4, 4);
      b.line('car', 3.2, 10.4, 7.6, 10.4, 4);
      b.line('duck', -7.6, 12.2, -3.0, 12.2, 8);
      b.line('duck', 3.0, 12.2, 7.6, 12.2, 8);
      b.one('grump', -8.0, -11.8);
      b.one('grump', 7.4, 7.4);
      b.scatter('crayon', 12);
      b.scatter('toyball', 10);
      b.scatter('stacker', 6);
      b.scatter('block', 12);
      b.one('clock', 8.2, -12.2); b.one('gulp', -5.0, 8.2); b.one('magnet', 5.0, 8.2);
      // Marbles in the infield, confetti on the track's lane, beads round the outside.
      b.field('marble', 0.34, [-3.9, -10, 3.9, 6], (x, z) => Math.abs(x) < 3.9 && Math.hypot(Math.max(0, Math.abs(z + 2) - 4), x) < 3.9);
      b.field('confetti', 0.34, null, (x, z) => { const d = Math.hypot(Math.max(0, Math.abs(z + 2) - 4), x); return d > 4.4 && d < 6.0; });
      b.field('bead', 0.36, null, (x, z) => Math.hypot(Math.max(0, Math.abs(z + 2) - 4), x) > 6.2);
    },
  },
  {
    world: 'toys', w: 21, d: 28, time: 40, goals: [['drum', 25], ['robot', 15]],
    layout(b) {
      // The band corner: two arcs of drums behind a band of teddy bears, drum towers at its corners.
      b.arc('drum', -5.5, -8.0, 3.3, 9, 1.08, 1.92);
      b.arc('drum', -5.5, -8.0, 1.9, 5, 1.15, 1.85);
      b.grid('teddy', -5.5, -6.9, 4, 2, 0.75);
      for (const [x, z] of [[-9.6, -12.8], [-1.4, -12.8], [-9.6, -4.6], [-1.4, -4.6]]) b.stack(x, z, ['drum', 'drum']);
      // A marching band across the middle.
      b.line('drum', -8.8, -1.4, -2.2, -1.4, 6);
      // The robot lab: robots in rows, an assembly line in front, two rockets on test.
      b.grid('robot', 5.6, -10.2, 3, 3, 1.6);
      b.line('robot', 2.4, -5.6, 9.2, -5.6, 5);
      b.one('toyrocket', 9.4, -12.8); b.one('toyrocket', 1.8, -12.8);
      // The playroom below: two block towns, a ring of ducks, cars parked, ring stacks, balls.
      town(b, -6.4, 5.2, 3, 3, 1.0, 2, 3);
      town(b, 6.4, 5.2, 3, 3, 1.0, 2, 3);
      b.ring('duck', 0, 2.6, 2.4, 14);
      b.ring('stacker', 0, 2.6, 1.2, 5);
      b.line('car', -3.2, 9.4, 3.2, 9.4, 4);
      b.wave('crayon', 11.6, 0.3, 20, -9.4, 9.4);
      b.line('toyball', 2.0, -1.4, 9.0, -1.4, 7);
      b.one('grump', 8.8, 1.2);
      b.one('grump', -8.6, 10.6);
      b.scatter('robot', 6, [-10, -4, 10, 12]);
      b.scatter('drum', 4, [-10, -4, 10, 12]);
      b.scatter('block', 28);
      b.scatter('duck', 12);
      b.scatter('teddy', 8);
      b.scatter('stacker', 10);
      b.scatter('car', 6);
      b.scatter('crayon', 20);
      b.one('gulp', -9.4, 0.6); b.one('clock', 0, -12.6); b.one('magnet', 9.4, 9.2);
      // Confetti on the stage, circuits of beads under the lab, marbles and beads elsewhere.
      b.field('confetti', 0.28, [-10.5, -14, -0.5, -4], disc(-5.5, -8.0, 0, 4.6));
      b.field('bead', 0.2, [0.6, -14, 10.5, -4.8], (x, z) => (x + 20) % 0.8 < 0.2 || (z + 20) % 0.8 < 0.2);
      b.field('marble', 0.42, null, bands(1.4));
      b.field('bead', 0.38, null, bands(1.4, 1));
    },
  },
  {
    world: 'toys', w: 21, d: 30, time: 30, goals: [['stacker', 45], ['toybox', 12]],
    layout(b) {
      // The shelves along the far wall: piles of toy boxes, a row of ring stacks, a row of cars.
      b.stack(-8.4, -13.6, ['toybox', 'toybox', 'stacker']);
      b.stack(-4.2, -13.6, ['toybox', 'robot', 'car']);
      b.stack(0, -13.6, ['toybox', 'toybox', 'toybox']);
      b.stack(4.2, -13.6, ['toybox', 'drum', 'stacker']);
      b.stack(8.4, -13.6, ['toybox', 'toybox']);
      b.line('stacker', -9.6, -11.6, 9.6, -11.6, 20);
      b.line('car', -9.2, -10.0, 9.2, -10.0, 10);
      // The launch pad: a ring of rockets round a ring of ring stacks and one rocket ready to go.
      b.one('toyrocket', 5.4, -2.0);
      b.ring('stacker', 5.4, -2.0, 1.6, 8);
      b.ring('toyrocket', 5.4, -2.0, 3.0, 6, 0.5);
      // The ring stack garden: a spiral of them.
      b.spiral('stacker', -5.4, -2.0, 0.9, 3.4, 1.3, 16);
      // The playroom below: toy box piles, block towns, ducks, balls.
      b.stack(-7.0, 9.6, ['toybox', 'toybox']);
      b.stack(7.0, 9.6, ['toybox', 'toybox']);
      b.one('toybox', -3.2, 5.2); b.one('toybox', 3.2, 5.2);
      town(b, -6.6, 5.0, 2, 3, 1.0, 2, 3);
      town(b, 6.6, 5.0, 2, 3, 1.0, 2, 3);
      b.ring('duck', 0, 8.6, 2.0, 12);
      b.line('teddy', -9.4, -7.6, -9.4, 3.6, 8);
      b.line('drum', 9.4, -7.6, 9.4, 1.6, 5);
      b.wave('crayon', 2.6, 0.3, 18, -9.4, 9.4);
      b.one('grump', -8.8, 6.6);
      b.one('grump', 8.4, 12.6);
      b.scatter('stacker', 6);
      b.scatter('block', 28);
      b.scatter('duck', 14);
      b.scatter('crayon', 12);
      b.scatter('toyball', 14);
      b.scatter('car', 6);
      b.scatter('robot', 4);
      b.scatter('teddy', 6);
      b.one('clock', 0, -8.6); b.one('gulp', 0, 12.0); b.one('magnet', -2.6, -8.6);
      // Confetti on the launch pad, beads in the garden, marbles and beads in stripes elsewhere.
      b.field('confetti', 0.26, [1.9, -5.5, 8.9, 1.5], disc(5.4, -2.0, 0, 3.6));
      b.field('bead', 0.24, [-9.4, -6, -1.4, 2], disc(-5.4, -2.0, 0, 3.9));
      b.field('marble', 0.4, null, bands(1.5));
      b.field('bead', 0.36, null, bands(1.5, 1));
    },
  },
  {
    world: 'toys', w: 23, d: 31, time: 35, goals: [['bed', 1], ['dollhouse', 1], ['block', 140]],
    layout(b) {
      // The attic at the far end: the dollhouse between two rocking horses, old toy boxes piled up,
      // a castle and a train put away.
      b.one('dollhouse', 0, -12.6, 0);
      b.one('rockhorse', -4.4, -12.6, 0.3); b.one('rockhorse', 4.4, -12.6, -0.3);
      b.stack(-9.8, -13.8, ['toybox', 'toybox', 'robot']);
      b.stack(9.8, -13.8, ['toybox', 'toybox', 'drum']);
      b.one('toycastle', -8.6, -9.6, 0);
      b.one('toytrain', 8.4, -9.6, 0);
      b.line('stacker', -5.6, -9.4, 5.6, -9.4, 9);
      // The bedroom on the left: the bed, teddy bears on its rug, toy boxes, a robot on guard.
      b.one('bed', -6.6, -3.2, 0);
      b.ring('teddy', -6.6, -3.2, 2.7, 10, 0.2);
      b.one('toybox', -10.0, 0.6); b.one('toybox', -3.2, 0.6);
      b.one('robot', -10.2, -6.8);
      // The playroom on the right: block towns, rockets and a castle.
      town(b, 5.0, -3.6, 4, 3, 1.0, 2, 4);
      town(b, 5.0, 2.6, 4, 2, 1.0, 2, 3);
      b.one('toyrocket', 9.8, -5.0); b.one('toyrocket', 9.8, 1.6);
      b.one('toycastle', 0.6, -5.6, 0);
      // The way in: two block avenues up from the start, ducks and cars between them.
      b.line('block', -2.0, 12.4, -2.0, 4.4, 17);
      b.line('block', 2.0, 12.4, 2.0, 4.4, 17);
      b.line('duck', 0, 11.6, 0, 4.4, 9);
      b.line('car', -9.8, 4.6, -9.8, 12.8, 6);
      b.line('car', 9.8, 6.8, 9.8, 12.8, 5);
      town(b, -6.2, 8.4, 3, 3, 1.0, 2, 3);
      town(b, 6.2, 10.4, 3, 2, 1.0, 2, 3);
      b.one('toyrocket', -4.6, 2.4);
      b.one('rockhorse', 5.8, 6.6, 0.6);
      b.one('grump', -9.6, 3.0);
      b.one('grump', 9.2, 5.2 - 0.6);
      b.one('grump', -1.0, -1.8);
      b.one('grump', 3.4, -11.8 + 4.4);
      b.scatter('block', 24);
      b.scatter('duck', 12);
      b.scatter('toyball', 16);
      b.scatter('crayon', 20);
      b.scatter('stacker', 8);
      b.scatter('car', 6);
      b.scatter('drum', 6);
      b.scatter('robot', 4);
      b.scatter('teddy', 6);
      b.one('gulp', -11.0 + 0.4, 14.8 - 0.4); b.one('gulp', 0, -9.0 + 0.4); b.one('clock', 10.6, 14.4); b.one('magnet', -4.6, 13.8);
      // Dust in the attic, beads on the bedroom rug, marbles and beads in stripes elsewhere.
      b.field('confetti', 0.3, [-11.5, -15.5, 11.5, -10.2]);
      b.field('bead', 0.24, [-10.5, -7, -2.5, 1], disc(-6.6, -3.2, 1.9, 3.6));
      b.field('marble', 0.34, null, bands(1.6));
      b.field('bead', 0.3, null, bands(1.6, 1));
    },
  },
];
