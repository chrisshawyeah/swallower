// Toy Room: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

export const KINDS = {
  block: { r: 0.2, h: 0.4, name: 'block', names: 'blocks', tints: ['#ff5d73', '#ffd23f', '#3fc1ff', '#7be07b', '#b088ff'] },
  duck: { r: 0.22, h: 0.42, name: 'duck', names: 'ducks' },
  crayon: { r: 0.24, h: 0.16, name: 'crayon', names: 'crayons', tints: ['#ff4f5e', '#2f9bff', '#38c172', '#ffb627', '#a35dff'] },
  toyball: { r: 0.26, h: 0.52, name: 'ball', names: 'balls', tints: ['#ff6b9a', '#4ecbff', '#ffe14d', '#7ee081'] },
  car: { r: 0.4, h: 0.42, walk: 1.1, name: 'toy car', names: 'toy cars', tints: ['#ff4f5e', '#2f9bff', '#ffb627', '#38c172'] },
  stacker: { r: 0.35, h: 0.72, name: 'ring stack', names: 'ring stacks' },
  drum: { r: 0.42, h: 0.6, name: 'drum', names: 'drums' },
  robot: { r: 0.55, h: 1.05, name: 'robot', names: 'robots' },
  toybox: { r: 0.8, h: 0.9, name: 'toy box', names: 'toy boxes' },
  bed: { r: 1.5, h: 1.1, name: 'toy bed', names: 'toy beds', star: true },
  // The crumbs: spilt beads, marbles and confetti, laid by the thousand in rugs and stripes.
  bead: { r: 0.06, h: 0.08, name: 'bead', names: 'beads', crumb: true, worth: 0.1, tints: ['#ff5d73', '#ffd23f', '#3fc1ff', '#7be07b', '#b088ff'] },
  marble: { r: 0.08, h: 0.15, name: 'marble', names: 'marbles', crumb: true, worth: 0.1, tints: ['#4ecbff', '#ff6b9a', '#7ee081', '#ffe14d'] },
  confetti: { r: 0.07, h: 0.02, name: 'confetti', names: 'confetti', crumb: true, worth: 0.1, tints: ['#ff4f7a', '#ffd23f', '#3fc1ff', '#38c172', '#b088ff', '#ffffff'] },
  // New kinds for sizes 2, 6, 8, 9, 10 and 11. The big toys are worth five to eight times their
  // footprint: they hold most of a board's worth, so the hole stays small while it hunts the goals,
  // and the first big toy it swallows is a jump.
  teddy: { r: 0.3, h: 0.66, name: 'teddy bear', names: 'teddy bears' },
  toyrocket: { r: 0.64, h: 1.6, worth: 50, name: 'toy rocket', names: 'toy rockets' },
  rockhorse: { r: 0.95, h: 1.45, worth: 160, name: 'rocking horse', names: 'rocking horses' },
  toycastle: { r: 1.12, h: 1.45, worth: 240, name: 'toy castle', names: 'toy castles' },
  toytrain: { r: 1.35, h: 1.1, walk: 0.5, worth: 320, name: 'toy train', names: 'toy trains' },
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
    world: 'toys', w: 17, d: 25, time: 90, goals: [['block', 160], ['duck', 35]],
    layout(b) {
      // Block fences down both walls and across the far wall, so the last blocks are a long way off.
      b.line('block', -7.9, -11.9, -7.9, 9.9, 23);
      b.line('block', 7.9, -11.9, 7.9, 9.9, 23);
      b.line('block', -6.6, -11.9, 6.6, -11.9, 13);
      // Four little block towns, one or two blocks tall.
      town(b, -4.6, -8.2, 3, 2, 1.0, 1, 2);
      town(b, 4.6, -8.2, 3, 2, 1.0, 1, 2);
      town(b, -4.8, 6.0, 3, 2, 1.0, 1, 2);
      town(b, 4.8, 6.0, 3, 2, 1.0, 1, 2);
      // The duck pond: a ring of ducks round a pool of marbles, teddy bears watching from the bank.
      b.ring('duck', 0, -1.4, 2.7, 14);
      b.ring('teddy', 0, -1.4, 3.7, 8, 0.4);
      // Cars parked along the far wall, balls at the street corners.
      b.line('car', -3, -10.4, 3, -10.4, 4);
      b.one('toyball', -2.2, -5.6); b.one('toyball', 2.2, -5.6); b.one('toyball', -6.2, -1.4); b.one('toyball', 6.2, -1.4);
      b.wave('crayon', 10.2, 0.3, 20, -6.8, 6.8);
      // The big toys stand about the room, too big to swallow until the hole has grown.
      b.scatter('toytrain', 3); b.scatter('toycastle', 5); b.scatter('rockhorse', 6);
      b.scatter('block', 70);
      b.scatter('duck', 23);
      b.scatter('toyball', 18);
      b.scatter('stacker', 10);
      b.scatter('teddy', 8);
      b.scatter('car', 6);
      b.scatter('crayon', 40);
      b.one('clock', 6.4, -10.4); b.one('gulp', -6.4, 9.6); b.one('magnet', 0, -7.4);
      // The rugs: marbles in the pond, then beads and confetti in stripes across the room.
      b.field('marble', 0.24, [-1.4, -2.8, 1.4, 0], disc(0, -1.4, 0, 1.2));
      b.field('bead', 0.27, null, bands(1.6));
      b.field('confetti', 0.38, null, bands(1.6, 1));
    },
  },
  {
    world: 'toys', w: 19, d: 27, time: 100, goals: [['crayon', 120], ['car', 25]],
    layout(b) {
      // The race track: cars spread round the lane, crayons marking both its edges.
      b.path('car', track(0, -2, 4, 5.2), 14, true);
      b.path('crayon', track(0, -2, 4, 6.1), 40, true);
      b.path('crayon', track(0, -2, 4, 4.3), 30, true);
      b.line('crayon', -6, -12.9, 6, -12.9, 13);
      // Grandstands of block stacks down both sides, teddy bears in the front row.
      for (const x of [-8.4, 8.4]) {
        for (let k = 0; k < 10; k++) b.stack(x, -9.4 + k * 1.45, ['block', 'block', 'block'].slice(0, 2 + (k % 2)));
        b.line('teddy', x * 0.86, -8.6, x * 0.86, 3.4, 9);
      }
      // The infield: the big toys parked inside the loop, a ring of balls round a trophy of ring stacks.
      b.one('toytrain', 0, -7.0);
      b.one('toycastle', 0, 2.4);
      b.one('rockhorse', -2.5, -2.4); b.one('rockhorse', 2.5, -2.4);
      b.ring('toyball', 0, -2.4, 1.0, 6);
      b.stack(0, -2.4, ['stacker', 'stacker', 'stacker']);
      // The pit lane below the track: cars waiting, ducks cheering.
      b.line('car', -7.6, 10.4, -3.2, 10.4, 4);
      b.line('car', 3.2, 10.4, 7.6, 10.4, 4);
      b.line('duck', -7.6, 12.2, -3.0, 12.2, 8);
      b.line('duck', 3.0, 12.2, 7.6, 12.2, 8);
      b.one('grump', -8.0, -11.8);
      b.one('grump', 7.4, 7.4);
      b.scatter('toytrain', 5); b.scatter('toycastle', 4); b.scatter('rockhorse', 5);
      b.scatter('crayon', 42);
      b.scatter('car', 5);
      b.scatter('toyball', 14);
      b.scatter('stacker', 8);
      b.scatter('block', 14);
      b.scatter('teddy', 12);
      b.one('clock', 8.2, -12.2); b.one('gulp', -5.0, 8.2); b.one('magnet', 5.0, 8.2);
      // Marbles in the infield, confetti on the track's lane, beads round the outside.
      b.field('marble', 0.34, [-3.9, -10, 3.9, 6], (x, z) => Math.abs(x) < 3.9 && Math.hypot(Math.max(0, Math.abs(z + 2) - 4), x) < 3.9);
      b.field('confetti', 0.34, null, (x, z) => { const d = Math.hypot(Math.max(0, Math.abs(z + 2) - 4), x); return d > 4.4 && d < 6.0; });
      b.field('bead', 0.31, null, (x, z) => Math.hypot(Math.max(0, Math.abs(z + 2) - 4), x) > 6.2);
    },
  },
  {
    world: 'toys', w: 21, d: 28, time: 110, goals: [['drum', 25], ['robot', 15]], walkers: 10,
    layout(b) {
      // The band corner: an arc of drums behind a band of teddy bears; the rest of the band has wandered off.
      b.arc('drum', -5.5, -8.0, 3.3, 7, 1.12, 1.88);
      b.grid('teddy', -5.5, -6.9, 4, 2, 0.75);
      // A line of balls across the middle.
      b.line('toyball', -8.8, -1.4, -2.2, -1.4, 6);
      // The robot lab: four robots on the bench, a line of ring stacks in front, two rockets on test.
      b.grid('robot', 5.6, -10.2, 2, 2, 2.0);
      b.line('stacker', 2.4, -5.6, 9.2, -5.6, 6);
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
      // The big toys stand about the room, too big to swallow until the hole has grown.
      b.scatter('toytrain', 13); b.scatter('toycastle', 9); b.scatter('rockhorse', 10);
      b.scatter('robot', 12);
      b.scatter('drum', 20);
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
      b.field('marble', 0.34, null, bands(1.4));
      b.field('bead', 0.31, null, bands(1.4, 1));
    },
  },
  {
    world: 'toys', w: 21, d: 30, time: 140, goals: [['stacker', 45], ['toybox', 12]], walkers: 11,
    layout(b) {
      // The shelves along the far wall: toy boxes with toys piled on them, a row of ring stacks, a row of cars.
      b.stack(-8.4, -13.6, ['toybox', 'drum', 'stacker']);
      b.stack(-4.2, -13.6, ['toybox', 'robot', 'car']);
      b.stack(0, -13.6, ['toybox', 'robot', 'drum']);
      b.stack(4.2, -13.6, ['toybox', 'drum', 'stacker']);
      b.stack(8.4, -13.6, ['toybox', 'robot']);
      b.line('stacker', -9.6, -11.6, 9.6, -11.6, 9);
      b.line('car', -9.2, -10.0, 9.2, -10.0, 10);
      // The launch pad: a ring of rockets round a ring of ring stacks and one rocket ready to go.
      b.one('toyrocket', 5.4, -2.0);
      b.ring('stacker', 5.4, -2.0, 1.6, 8);
      b.ring('toyrocket', 5.4, -2.0, 3.0, 4, 0.5);
      // The ring stack garden: a spiral of them.
      b.spiral('stacker', -5.4, -2.0, 0.9, 3.4, 1.3, 10);
      // The playroom below: toy boxes topped with ring stacks, block towns, ducks, balls; the other
      // toy boxes lie about the room.
      b.stack(-7.0, 9.6, ['toybox', 'stacker']);
      b.stack(7.0, 9.6, ['toybox', 'stacker']);
      town(b, -6.6, 5.0, 2, 3, 1.0, 2, 3);
      town(b, 6.6, 5.0, 2, 3, 1.0, 2, 3);
      b.ring('duck', 0, 8.6, 2.0, 12);
      b.line('teddy', -9.4, -7.6, -9.4, 3.6, 8);
      b.line('drum', 9.4, -7.6, 9.4, 1.6, 5);
      b.wave('crayon', 2.6, 0.3, 18, -9.4, 9.4);
      b.one('grump', -8.8, 6.6);
      b.one('grump', 8.4, 12.6);
      // The big toys stand about the room, too big to swallow until the hole has grown.
      b.scatter('toytrain', 12); b.scatter('toycastle', 10); b.scatter('rockhorse', 8);
      b.scatter('toybox', 6);
      b.scatter('stacker', 15);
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
      b.field('marble', 0.33, null, bands(1.5));
      b.field('bead', 0.3, null, bands(1.5, 1));
    },
  },
  {
    world: 'toys', w: 23, d: 31, time: 155, goals: [['bed', 1], ['dollhouse', 1], ['block', 140]], walkers: 12,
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
      town(b, 5.0, -3.6, 4, 3, 1.0, 1, 3);
      town(b, 5.0, 2.6, 4, 2, 1.0, 1, 2);
      b.one('toyrocket', 9.8, -5.0); b.one('toyrocket', 9.8, 1.6);
      b.one('toycastle', 0.6, -5.6, 0);
      // The way in: two block avenues up from the start, ducks and cars between them.
      b.line('block', -2.0, 12.4, -2.0, 4.4, 17);
      b.line('block', 2.0, 12.4, 2.0, 4.4, 17);
      b.line('duck', 0, 11.6, 0, 4.4, 9);
      b.line('car', -9.8, 4.6, -9.8, 12.8, 6);
      b.line('car', 9.8, 6.8, 9.8, 12.8, 5);
      town(b, -6.2, 8.4, 3, 3, 1.0, 1, 2);
      town(b, 6.2, 10.4, 3, 2, 1.0, 1, 2);
      b.one('toyrocket', -4.6, 2.4);
      b.one('rockhorse', 5.8, 6.6, 0.6);
      b.one('grump', -9.6, 3.0);
      b.one('grump', 9.2, 5.2 - 0.6);
      b.one('grump', -1.0, -1.8);
      b.one('grump', 3.4, -11.8 + 4.4);
      // More big toys about the room: the hole must swallow a good many of them to grow big enough
      // for the bed and the dollhouse.
      b.scatter('toytrain', 8); b.scatter('toycastle', 7); b.scatter('rockhorse', 7);
      b.scatter('block', 56);
      b.scatter('duck', 34);
      b.scatter('toyball', 48);
      b.scatter('crayon', 96);
      b.scatter('stacker', 18);
      b.scatter('car', 12);
      b.scatter('drum', 12);
      b.scatter('robot', 8);
      b.scatter('teddy', 16);
      b.one('gulp', -11.0 + 0.4, 14.8 - 0.4); b.one('gulp', 0, -9.0 + 0.4); b.one('clock', 10.6, 14.4); b.one('magnet', -4.6, 13.8);
      // Dust in the attic, beads on the bedroom rug, marbles and beads in stripes elsewhere.
      b.field('confetti', 0.34, [-11.5, -15.5, 11.5, -10.2]);
      b.field('bead', 0.24, [-10.5, -7, -2.5, 1], disc(-6.6, -3.2, 1.9, 3.6));
      b.field('marble', 0.34, null, bands(1.6));
      b.field('bead', 0.29, null, bands(1.6, 1));
    },
  },
];
