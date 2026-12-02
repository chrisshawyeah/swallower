// Swallower's scenes, the things in them and its 20 levels.
// Everything here is plain data and small helpers, with no drawing, so the rules (js/logic.js), the
// automated player (js/bot.js) and the tests read exactly what the game shows.
//
// Sizes are in metres of the toy world. A thing's `r` is how wide the hole must be to take it: it
// falls in once the hole's radius times FIT (js/logic.js) reaches `r`. `h` is how tall it stands,
// for the drawing and for the icons. A thing's worth, what it adds to the hole's growth meter,
// follows its footprint (valueOf in js/logic.js).

export const KINDS = {
  // Picnic Park
  apple: { r: 0.18, h: 0.38, name: 'apple', names: 'apples' },
  cupcake: { r: 0.2, h: 0.42, name: 'cupcake', names: 'cupcakes' },
  juice: { r: 0.2, h: 0.46, name: 'juice box', names: 'juice boxes' },
  donut: { r: 0.24, h: 0.16, name: 'donut', names: 'donuts' },
  sandwich: { r: 0.3, h: 0.3, name: 'sandwich', names: 'sandwiches' },
  basket: { r: 0.4, h: 0.5, name: 'basket', names: 'baskets' },
  bench: { r: 0.7, h: 0.62, name: 'bench', names: 'benches' },
  tree: { r: 0.6, h: 1.9, name: 'tree', names: 'trees' },
  table: { r: 0.95, h: 0.78, name: 'picnic table', names: 'picnic tables' },
  cart: { r: 1.3, h: 2.3, name: 'ice-cream cart', names: 'ice-cream carts', star: true },
  // Toy Room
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
  // Beach Day
  shell: { r: 0.16, h: 0.12, name: 'shell', names: 'shells', tints: ['#ffb3c7', '#ffd6a5', '#fff1c1'] },
  starfish: { r: 0.22, h: 0.09, name: 'starfish', names: 'starfish', tints: ['#ff7b54', '#ffb627', '#ff5d8f'] },
  bucket: { r: 0.24, h: 0.42, name: 'bucket', names: 'buckets', tints: ['#2f9bff', '#ff4f5e', '#38c172', '#ffb627'] },
  beachball: { r: 0.3, h: 0.6, name: 'beach ball', names: 'beach balls' },
  surf: { r: 0.55, h: 0.16, name: 'surfboard', names: 'surfboards', tints: ['#ff7b54', '#4ecbff', '#ffe14d'] },
  chair: { r: 0.6, h: 0.62, name: 'deck chair', names: 'deck chairs', tints: ['#2f9bff', '#ff4f5e', '#38c172'] },
  sandcastle: { r: 0.7, h: 1.05, name: 'sandcastle', names: 'sandcastles' },
  umbrella: { r: 0.8, h: 1.9, name: 'sun umbrella', names: 'sun umbrellas' },
  hut: { r: 1.4, h: 2.7, name: 'lifeguard hut', names: 'lifeguard huts', star: true },
  // Sunny Farm
  carrot: { r: 0.16, h: 0.14, name: 'carrot', names: 'carrots' },
  chick: { r: 0.2, h: 0.34, name: 'chick', names: 'chicks' },
  milk: { r: 0.25, h: 0.62, name: 'milk can', names: 'milk cans' },
  pumpkin: { r: 0.3, h: 0.45, name: 'pumpkin', names: 'pumpkins' },
  hay: { r: 0.5, h: 0.72, name: 'hay bale', names: 'hay bales' },
  fence: { r: 0.55, h: 0.6, name: 'fence', names: 'fences' },
  barrow: { r: 0.65, h: 0.62, name: 'wheelbarrow', names: 'wheelbarrows' },
  tractor: { r: 0.9, h: 1.25, name: 'tractor', names: 'tractors', tints: ['#ff4f5e', '#38c172', '#2f9bff'] },
  barn: { r: 1.9, h: 3.1, name: 'barn', names: 'barns', star: true },
  // On every board: a prickle ball shrinks the hole a size; the three pickups help.
  grump: { r: 0.24, h: 0.5, zone: 0.72, name: 'prickle ball', names: 'prickle balls', hazard: true },
  gulp: { r: 0.22, h: 0.5, name: 'Gobble Star', names: 'Gobble Stars', pickup: true },
  clock: { r: 0.22, h: 0.5, name: 'clock', names: 'clocks', pickup: true },
  magnet: { r: 0.22, h: 0.5, name: 'magnet', names: 'magnets', pickup: true },
};

// The four scenes. `ground` and `ground2` are the board's two colours, `edge` its sides, `sky`
// the backdrop, `lip` the hole's rim and `mark` the patterns drawn on the board (js/render.js).
export const WORLDS = {
  park: { name: 'Picnic Park', ground: '#7fd957', ground2: '#6cc94a', edge: '#8a5a3c', sky: '#a6e4ff', lip: '#ff5fa2', mark: 'blankets' },
  toys: { name: 'Toy Room', ground: '#f2b872', ground2: '#e5a45c', edge: '#b0703f', sky: '#ffd9ec', lip: '#22c7b8', mark: 'rugs' },
  beach: { name: 'Beach Day', ground: '#ffe29a', ground2: '#f8d27d', edge: '#c99b52', sky: '#8fe3ff', lip: '#ff7b3d', mark: 'waves' },
  farm: { name: 'Sunny Farm', ground: '#9be15d', ground2: '#c99a5b', edge: '#7a4b2a', sky: '#bfe9ff', lip: '#ffcc1f', mark: 'rows' },
};

// A small seeded random number generator, so a level comes out the same every time.
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// The board's helpers for laying things out. Each adds things of one kind in a shape; a thing that
// would stand outside the board, on top of another thing, or (when the hole could not take it at
// the start) on the hole's starting spot is left out and counted in `dropped`, which the tests
// keep at 0 for the shapes (only `scatter` may give up on a spot and try another).
class Board {
  constructor(w, d, start, seed) {
    this.w = w; this.d = d; this.start = start;
    this.items = [];
    this.dropped = 0;
    this.rand = rng(seed);
  }
  // A prickle ball rolls around its spot, so it keeps a wider space (its `zone`) clear.
  fits(kind, x, z) {
    const r = KINDS[kind].zone || KINDS[kind].r;
    if (Math.abs(x) > this.w / 2 - r - 0.08 || Math.abs(z) > this.d / 2 - r - 0.08) return false;
    if (Math.hypot(x - this.start[0], z - this.start[1]) < 1.1 + r && r > 0.4) return false;
    for (const it of this.items) {
      if (Math.hypot(it.x - x, it.z - z) < r + (KINDS[it.kind].zone || KINDS[it.kind].r) + 0.05) return false;
    }
    return true;
  }
  one(kind, x, z, rot) {
    if (!KINDS[kind]) throw new Error(`No kind ${kind}`);
    if (!this.fits(kind, x, z)) { this.dropped++; (this.drops ||= []).push(`${kind} ${x.toFixed(1)},${z.toFixed(1)}`); return false; }
    const tints = KINDS[kind].tints;
    this.items.push({
      kind, x, z,
      rot: rot ?? this.rand() * Math.PI * 2,
      tint: tints ? Math.floor(this.rand() * tints.length) : -1,
    });
    return true;
  }
  line(kind, x0, z0, x1, z1, n) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      this.one(kind, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    }
  }
  ring(kind, cx, cz, rad, n, phase = 0) {
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      this.one(kind, cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, -a);
    }
  }
  // Things evenly spaced by distance along a curve `at(t)`, t from 0 to 1 (closed curves leave
  // out the end, which is the start again).
  path(kind, at, n, closed = false) {
    const steps = 800, lens = [0];
    let [px, pz] = at(0), len = 0;
    for (let i = 1; i <= steps; i++) {
      const [x, z] = at(i / steps);
      len += Math.hypot(x - px, z - pz); lens.push(len);
      px = x; pz = z;
    }
    for (let k = 0; k < n; k++) {
      const want = closed ? (k / n) * len : (k / Math.max(1, n - 1)) * len;
      let i = lens.findIndex(l => l >= want - 1e-9);
      if (i < 0) i = steps;
      const [x, z] = at(i / steps);
      this.one(kind, x, z);
    }
  }
  // An Archimedean spiral from radius r0 to r1 over `turns` turns.
  spiral(kind, cx, cz, r0, r1, turns, n) {
    this.path(kind, t => { const a = t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; }, n);
  }
  // Part of a circle, from angle a0 to a1 (in turns of pi; 0.5 is straight toward the player).
  arc(kind, cx, cz, rad, n, a0, a1) {
    for (let i = 0; i < n; i++) {
      const a = (a0 + ((a1 - a0) * i) / Math.max(1, n - 1)) * Math.PI;
      this.one(kind, cx + Math.cos(a) * rad, cz + Math.sin(a) * rad);
    }
  }
  grid(kind, cx, cz, cols, rows, gap) {
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        this.one(kind, cx + (i - (cols - 1) / 2) * gap, cz + (j - (rows - 1) / 2) * gap, 0);
      }
    }
  }
  // A heart drawn with its point toward the player (down the screen).
  heart(kind, cx, cz, size, n) {
    this.path(kind, t => {
      const a = t * Math.PI * 2;
      const x = 16 * Math.sin(a) ** 3;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      return [cx + (x / 17) * size, cz - (y / 17) * size];
    }, n, true);
  }
  // A wavy row across the board.
  wave(kind, z, amp, n, x0 = -this.w / 2 + 0.6, x1 = this.w / 2 - 0.6) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      this.one(kind, x0 + (x1 - x0) * t, z + Math.sin(t * Math.PI * 3) * amp);
    }
  }
  // Things dropped at random spots in a box, once the shapes are down (the whole board when none is given), never on the
  // hole's starting spot.
  scatter(kind, n, box) { (this.later ||= []).push([kind, n, box]); }
  scatterNow(kind, n, box) {
    const [x0, z0, x1, z1] = box || [-this.w / 2, -this.d / 2, this.w / 2, this.d / 2];
    let placed = 0;
    for (let tries = 0; placed < n && tries < n * 60; tries++) {
      const x = x0 + this.rand() * (x1 - x0), z = z0 + this.rand() * (z1 - z0);
      if (Math.hypot(x - this.start[0], z - this.start[1]) < 1.3) continue;
      if (!this.fits(kind, x, z)) continue;
      // Prickle balls dropped at random keep well apart, so they never wall a grown hole in.
      if (KINDS[kind].hazard && this.items.some(it => KINDS[it.kind].hazard && Math.hypot(it.x - x, it.z - z) < 3.8)) continue;
      const before = this.dropped;
      this.one(kind, x, z);
      this.dropped = before;
      placed++;
    }
    this.short = (this.short || 0) + (n - placed);
  }
}

// The levels. `w` by `d` is the board (the player starts near the bottom edge, which is nearest the
// camera), `time` the clock in seconds, `goals` what wins it. Times come from the automated player
// (node tools/difficulty.mjs): it must win every level with room to spare, and the room shrinks
// level by level.
export const LEVELS = [
  // ---------- Picnic Park ----------
  {
    world: 'park', w: 7, d: 11, time: 20, goals: [['apple', 24]],
    layout(b) {
      b.grid('apple', 0, 1.4, 4, 3, 0.5);
      b.ring('apple', 0, -2.6, 1.2, 12);
      b.ring('apple', 0, -2.6, 0.55, 5);
      b.line('cupcake', -2.7, -4.6, -2.7, 3.8, 12);
      b.line('juice', 2.7, -4.6, 2.7, 3.8, 12);
      b.line('donut', -1.6, -4.8, 1.6, -4.8, 6);
    },
  },
  {
    world: 'park', w: 8, d: 12, time: 30, goals: [['cupcake', 34], ['juice', 10]],
    layout(b) {
      b.spiral('cupcake', 0, -2.2, 0.3, 2.2, 2, 22);
      b.grid('cupcake', -2.3, 2.6, 3, 3, 0.5);
      b.line('juice', -3.4, -5.2, -3.4, -0.5, 6);
      b.line('juice', 3.4, -5.2, 3.4, -0.5, 6);
      b.grid('apple', 2.3, 2.6, 3, 3, 0.48);
      b.line('donut', -2, -5.4, 2, -5.4, 7);
      b.line('cupcake', -3, 0.9, 3, 0.9, 9);
      b.scatter('sandwich', 4);
    },
  },
  {
    world: 'park', w: 9, d: 13, time: 30, goals: [['donut', 30], ['bench', 3]],
    layout(b) {
      b.heart('donut', 0, -2.4, 2.2, 20);
      b.grid('apple', 0, -2.15, 3, 2, 0.5);
      b.one('bench', -3.0, 4.0, 0); b.one('bench', 3.0, 4.0, 0); b.one('bench', 0, 0.9, 0); b.one('bench', 0, -5.6, 0);
      b.line('cupcake', -3.9, -5.6, -3.9, 2.0, 11);
      b.line('juice', 3.9, -5.6, 3.9, 2.0, 11);
      b.wave('apple', 2.6, 0.3, 12, -2.8, 2.8);
      b.arc('donut', -3.0, 4.0, 1.1, 5, 0.1, 0.9); b.arc('donut', 3.0, 4.0, 1.1, 5, 0.1, 0.9);
      b.scatter('donut', 6);
      b.scatter('sandwich', 6);
      b.scatter('basket', 2);
    },
  },
  {
    world: 'park', w: 10, d: 14, time: 35, goals: [['sandwich', 30], ['tree', 5]],
    layout(b) {
      b.one('tree', -3.8, -5.8); b.one('tree', 3.8, -5.8); b.one('tree', -3.8, 0.6); b.one('tree', 3.8, 0.6); b.one('tree', 0, -3.4);
      b.ring('sandwich', 0, -3.4, 1.7, 12);
      b.line('sandwich', -2.6, 3.0, 2.6, 3.0, 8);
      b.line('sandwich', -4.4, 2.4, -4.4, 5.6, 5);
      b.arc('sandwich', -3.8, -5.8, 1.2, 4, 0, 0.6); b.arc('sandwich', 3.8, -5.8, 1.2, 4, 0.4, 1.0);
      b.grid('cupcake', -1.6, -0.4, 4, 3, 0.5);
      b.grid('apple', 1.6, -0.4, 4, 3, 0.48);
      b.one('bench', -2.6, 5.4, 0.3); b.one('bench', 2.8, 5.4, -0.3);
      b.one('gulp', 0, -6.4);
      b.scatter('juice', 10);
      b.scatter('donut', 10);
      b.scatter('basket', 3);
    },
  },
  {
    world: 'park', w: 11, d: 15, time: 40, goals: [['apple', 40], ['cart', 1]],
    layout(b) {
      b.one('cart', 0, -4.8, 0.3);
      b.ring('donut', 0, -4.8, 2.2, 14);
      b.one('table', -3.4, -1.0, 0.2); b.one('table', 3.4, -1.0, -0.2);
      b.ring('cupcake', -3.4, -1.0, 1.5, 10); b.ring('juice', 3.4, -1.0, 1.5, 10);
      b.one('tree', -4.6, 5.2); b.one('tree', 4.6, 5.2); b.one('tree', -4.6, -6.6); b.one('tree', 4.6, -6.6);
      b.one('basket', 0, 1.0);
      b.ring('apple', 0, 1.0, 1.1, 11);
      b.grid('apple', 0, 4.0, 5, 2, 0.48);
      b.line('apple', -1.6, -1.9, 1.6, -1.9, 7);
      b.one('bench', -2.6, 5.6, 0.2); b.one('bench', 2.6, 5.6, -0.2);
      b.scatter('apple', 16);
      b.scatter('sandwich', 14);
      b.scatter('basket', 6);
      b.one('gulp', -5.0, 1.4); b.one('gulp', 5.0, -3.6);
    },
  },
  // ---------- Toy Room ----------
  {
    world: 'toys', w: 10, d: 14, time: 30, goals: [['block', 64], ['duck', 14]],
    layout(b) {
      b.grid('block', -2.4, -3.6, 5, 5, 0.5);
      b.grid('block', 2.4, -3.6, 5, 5, 0.5);
      b.ring('duck', 0, 1.2, 1.6, 12);
      b.one('toyball', 0, 1.2);
      b.wave('crayon', -6.0, 0.25, 11, -4.4, 4.4);
      b.grid('block', 0, 4.0, 6, 2, 0.5);
      b.scatter('toyball', 8);
      b.scatter('car', 5);
      b.scatter('block', 8);
      b.scatter('duck', 4);
      b.one('clock', 4.2, 5.0); b.one('gulp', -4.2, 5.0);
    },
  },
  {
    world: 'toys', w: 11, d: 15, time: 40, goals: [['crayon', 48], ['car', 10]],
    layout(b) {
      b.spiral('crayon', -2.4, -3.6, 0.3, 2.0, 1.6, 16);
      b.spiral('crayon', 2.4, 2.0, 0.3, 2.0, 1.6, 16);
      b.wave('crayon', -6.6, 0.2, 12, -4.6, 4.6);
      b.line('car', -5.0, 5.8, -5.0, -5.6, 8);
      b.line('car', 5.0, -5.4, 5.0, -2.0, 3);
      b.grid('block', 2.4, -4.0, 4, 4, 0.5);
      b.ring('duck', -2.4, 2.0, 1.4, 8);
      b.scatter('grump', 3, [-3.5, -1.5, 3.5, 3.5]);
      b.scatter('toyball', 10);
      b.scatter('stacker', 3);
      b.scatter('crayon', 10);
      b.one('clock', 0, -5.8);
    },
  },
  {
    world: 'toys', w: 12, d: 16, time: 35, goals: [['drum', 10], ['robot', 6]],
    layout(b) {
      b.line('drum', -4, -6.8, 4, -6.8, 5);
      b.one('robot', -4.2, -2); b.one('robot', 4.2, -2); b.one('robot', -4.2, -4.6); b.one('robot', 4.2, -4.6); b.one('robot', 0, -4.0); b.one('robot', 0, 4.2);
      b.one('drum', 0, 0.4); b.one('drum', -4.4, 4.0); b.one('drum', 4.4, 4.0); b.one('drum', -2.2, 2.4); b.one('drum', 2.2, 2.4);
      b.ring('block', 0, 0.4, 1.2, 10);
      b.ring('grump', 0, 0.4, 2.6, 4, 0.25);
      b.grid('duck', -2.8, 5.6, 4, 2, 0.6);
      b.grid('block', 2.8, 5.6, 4, 2, 0.5);
      b.scatter('grump', 2, [-5, -6, 5, -1]);
      b.scatter('crayon', 14);
      b.scatter('toyball', 10);
      b.scatter('car', 5);
      b.scatter('stacker', 4);
      b.scatter('drum', 2);
      b.one('gulp', -5.4, 0.6); b.one('clock', 5.4, 0.6);
    },
  },
  {
    world: 'toys', w: 12, d: 17, time: 35, goals: [['stacker', 18], ['toybox', 5]],
    layout(b) {
      b.one('toybox', -4.2, -6.0, 0); b.one('toybox', 4.2, -6.0, 0); b.one('toybox', 0, -1.8, 0); b.one('toybox', -4.2, 2.6, 0.4); b.one('toybox', 4.2, 2.6, -0.4);
      b.ring('stacker', 0, -1.8, 1.8, 8);
      b.line('stacker', -1.6, 4.4, 1.6, 4.4, 4);
      b.grid('block', 0, 6.0, 6, 2, 0.5);
      b.wave('crayon', -4.2, 0.3, 8, -2.6, 2.6);
      b.scatter('grump', 7, [-5.5, -7.5, 5.5, 4]);
      b.scatter('stacker', 8);
      b.scatter('duck', 12);
      b.scatter('toyball', 10);
      b.scatter('car', 6);
      b.scatter('drum', 3);
      b.one('clock', 0, -7.8); b.one('gulp', 5.4, -1.8);
    },
  },
  {
    world: 'toys', w: 13, d: 18, time: 75, goals: [['bed', 1], ['block', 56]],
    layout(b) {
      b.one('bed', 0, -6.0, 0);
      b.one('grump', -4.4, -6.0); b.one('grump', 4.4, -6.0);
      b.scatter('grump', 4, [-6, -3, 6, 7]);
      b.grid('block', -3.4, 1.4, 5, 5, 0.5);
      b.grid('block', 3.4, 1.4, 5, 5, 0.5);
      b.one('toybox', -5.2, -1.4, 0.3); b.one('toybox', 5.2, -1.4, -0.3);
      b.one('robot', 0, 1.4); b.one('robot', -1.8, -1.0); b.one('robot', 1.8, -1.0);
      b.line('drum', -5, 6.2, 5, 6.2, 5);
      b.spiral('crayon', 0, 4.2, 0.8, 1.6, 1, 10);
      b.scatter('toybox', 2);
      b.scatter('robot', 2);
      b.scatter('block', 16);
      b.scatter('duck', 14);
      b.scatter('toyball', 12);
      b.scatter('car', 10);
      b.scatter('stacker', 8);
      b.scatter('drum', 6);
      b.scatter('toybox', 4);
      b.scatter('car', 6);
      b.scatter('robot', 2);
      b.one('gulp', -5.6, -7.6); b.one('gulp', 5.6, -7.6); b.one('clock', 0, -0.4);
    },
  },
  // ---------- Beach Day ----------
  {
    world: 'beach', w: 13, d: 18, time: 45, goals: [['shell', 60], ['bucket', 18]],
    layout(b) {
      b.wave('shell', -6.8, 0.4, 18, -5.8, 5.8);
      b.wave('shell', -4.4, 0.4, 18, -5.8, 5.8);
      b.wave('shell', -2.0, 0.3, 14, -4.6, 4.6);
      b.ring('bucket', 0, 2.2, 2.0, 12);
      b.ring('starfish', 0, 2.2, 1.1, 8);
      b.one('umbrella', -4.6, 4.6); b.one('umbrella', 4.6, 4.6);
      b.one('chair', -4.6, 7.2, 0.3); b.one('chair', 4.6, 7.2, -0.3);
      b.scatter('grump', 6, [-6, -1, 6, 6]);
      b.scatter('beachball', 8);
      b.scatter('bucket', 10);
      b.scatter('shell', 16);
      b.one('magnet', 0, -8.2); b.one('clock', -5.8, 0.2);
    },
  },
  {
    world: 'beach', w: 14, d: 19, time: 45, goals: [['starfish', 44], ['beachball', 20]],
    layout(b) {
      b.heart('starfish', -3.0, -4.8, 2.2, 18);
      b.heart('starfish', 3.0, -4.8, 2.2, 18);
      b.line('beachball', -6.0, 7.6, -6.0, -1.0, 7);
      b.line('beachball', 6.0, 7.6, 6.0, -1.0, 7);
      b.one('sandcastle', 0, 1.8);
      b.ring('shell', 0, 1.8, 1.2, 10);
      b.ring('grump', 0, 1.8, 2.5, 5, 0.1);
      b.one('surf', -2.8, 5.8, 0.2); b.one('surf', 2.8, 5.8, -0.2);
      b.scatter('grump', 4, [-6, -2, 6, 7]);
      b.scatter('starfish', 12);
      b.scatter('beachball', 10);
      b.scatter('bucket', 10);
      b.scatter('shell', 14);
      b.one('magnet', 0, -8.6); b.one('gulp', -6.4, -8.6); b.one('clock', 6.4, -8.6);
    },
  },
  {
    world: 'beach', w: 15, d: 19, time: 80, goals: [['shell', 20], ['umbrella', 8], ['chair', 12]],
    layout(b) {
      b.one('umbrella', -5, -6.8); b.one('umbrella', 5, -6.8); b.one('umbrella', -5, -1); b.one('umbrella', 5, -1); b.one('umbrella', 0, -4); b.one('umbrella', 0, 3.4); b.one('umbrella', -5, 4.8); b.one('umbrella', 5, 4.8);
      b.line('chair', -2.6, -7.8, 2.6, -7.8, 3);
      b.line('chair', -2.4, 0.6, 2.4, 0.6, 3);
      b.one('chair', -2.6, 6.6); b.one('chair', 2.6, 6.6); b.one('chair', 5, 7.6, -0.4);
      b.ring('grump', 0, -4, 2.6, 5, 0.3);
      b.scatter('grump', 5, [-6.5, -8, 6.5, 7]);
      b.scatter('chair', 3);
      b.scatter('beachball', 14);
      b.scatter('bucket', 16);
      b.scatter('shell', 26);
      b.scatter('starfish', 20);
      b.scatter('surf', 3);
      b.one('magnet', 6.6, 8.6); b.one('gulp', -6.6, -8.6); b.one('clock', 6.6, -8.6);
    },
  },
  {
    world: 'beach', w: 15, d: 20, time: 45, goals: [['sandcastle', 9], ['surf', 10]],
    layout(b) {
      b.ring('sandcastle', 0, -3.6, 3.8, 6, 0.5);
      b.ring('grump', 0, -3.6, 2.0, 5);
      b.one('magnet', 0, -3.6);
      b.one('sandcastle', -4.0, 6.8); b.one('sandcastle', 4.0, 6.8);
      b.line('surf', -6.2, 8.4, -6.2, 0.6, 4);
      b.line('surf', 6.2, 8.4, 6.2, 0.6, 4);
      b.wave('starfish', 3.4, 0.4, 14, -4.4, 4.4);
      b.wave('shell', -9.0, 0.2, 18, -6.6, 6.6);
      b.scatter('grump', 7, [-6, -1, 6, 9]);
      b.scatter('sandcastle', 2);
      b.scatter('surf', 4);
      b.scatter('bucket', 14);
      b.scatter('beachball', 14);
      b.scatter('chair', 3);
      b.scatter('shell', 16);
      b.one('gulp', -6.6, -8.4); b.one('clock', 6.6, -8.4);
    },
  },
  {
    world: 'beach', w: 15, d: 21, time: 55, goals: [['hut', 1], ['beachball', 30]],
    layout(b) {
      b.one('hut', 0, -7.2, 0);
      b.one('grump', -4.2, -7.2); b.one('grump', 4.2, -7.2);
      b.scatter('grump', 4, [-6.5, -4, 6.5, 0]);
      b.spiral('beachball', 0, 1.8, 1.2, 3.6, 1.2, 14);
      b.one('sandcastle', 0, 1.8);
      b.one('umbrella', -5.6, -3); b.one('umbrella', 5.6, -3); b.one('umbrella', -5.6, 6.4); b.one('umbrella', 5.6, 6.4);
      b.line('chair', -3.4, -2.0, 3.4, -2.0, 4);
      b.one('surf', -6.4, -6.4, 0); b.one('surf', -6.4, -9.0, 0); b.one('surf', 6.4, -6.4, 0); b.one('surf', 6.4, -9.0, 0);
      b.scatter('grump', 7, [-6.5, 0, 6.5, 9]);
      b.scatter('beachball', 20);
      b.scatter('bucket', 16);
      b.scatter('starfish', 20);
      b.scatter('shell', 24);
      b.one('gulp', -6.8, 9.6); b.one('gulp', 6.8, 0.6); b.one('clock', -6.8, 0.6); b.one('magnet', 6.8, 9.6);
    },
  },
  // ---------- Sunny Farm ----------
  {
    world: 'farm', w: 15, d: 20, time: 40, goals: [['carrot', 96], ['chick', 34]],
    layout(b) {
      for (let k = 0; k < 4; k++) b.line('carrot', -6.0 + k * 0.9, -9.0, -6.0 + k * 0.9, -1.6, 14);
      for (let k = 0; k < 4; k++) b.line('carrot', 3.3 + k * 0.9, -9.0, 3.3 + k * 0.9, -1.6, 14);
      b.ring('chick', 0, 3.4, 1.4, 10);
      b.ring('chick', 0, 3.4, 2.3, 16);
      b.one('hay', 0, -5.4);
      b.ring('grump', 0, -5.4, 1.8, 5);
      b.one('tree', -6.4, 8.4); b.one('tree', 6.4, 8.4);
      b.scatter('grump', 7, [-6, -0.5, 6, 8.5]);
      b.scatter('chick', 10);
      b.scatter('pumpkin', 12);
      b.scatter('milk', 8);
      b.one('magnet', 0, -9.2); b.one('clock', -6.8, 0); b.one('gulp', 6.8, 0);
    },
  },
  {
    world: 'farm', w: 16, d: 21, time: 75, goals: [['pumpkin', 52], ['hay', 10]],
    layout(b) {
      b.grid('pumpkin', -4.2, -6.6, 4, 4, 0.72);
      b.grid('pumpkin', 4.2, -6.6, 4, 4, 0.72);
      b.ring('pumpkin', 0, 4.4, 1.9, 10);
      b.ring('chick', 0, 4.4, 0.9, 6);
      b.line('hay', -6, 0.8, 6, 0.8, 5);
      b.line('hay', -4.2, 7.4, 4.2, 7.4, 3);
      b.ring('grump', 0, -6.6, 1.5, 4);
      b.wave('grump', -2.2, 0.3, 3, -6, -2.6); b.wave('grump', -2.2, 0.3, 3, 2.6, 6);
      b.scatter('grump', 4, [-7, 1.5, 7, 9]);
      b.scatter('pumpkin', 14);
      b.scatter('hay', 2);
      b.scatter('carrot', 30);
      b.scatter('milk', 10);
      b.scatter('chick', 10);
      b.scatter('fence', 4);
      b.one('clock', -7.2, -9.8); b.one('gulp', 7.2, -9.8); b.one('magnet', 0, -0.8);
    },
  },
  {
    world: 'farm', w: 17, d: 22, time: 95, goals: [['fence', 16], ['barrow', 12]],
    layout(b) {
      b.line('fence', -6.4, -9.4, 6.4, -9.4, 6);
      b.line('fence', -6.4, 3.0, 6.4, 3.0, 6);
      b.line('barrow', -5.6, -4.6, 5.6, -4.6, 5);
      b.one('barrow', -5.6, 6.6); b.one('barrow', 5.6, 6.6); b.one('barrow', 0, -1.7); b.one('barrow', 0, 7.6);
      b.wave('grump', -7.0, 0.4, 3, -6.4, -3.0); b.wave('grump', -7.0, 0.4, 3, 3.0, 6.4);
      b.wave('grump', 0.8, 0.4, 3, -2.0, 2.0);
      b.wave('grump', 5.2, 0.3, 2, -6.4, -3.4); b.wave('grump', 5.2, 0.3, 2, 3.4, 6.4);
      b.scatter('grump', 5, [-7, -6, 7, 9]);
      b.scatter('fence', 6);
      b.scatter('barrow', 5);
      b.scatter('pumpkin', 18);
      b.scatter('carrot', 30);
      b.scatter('chick', 16);
      b.scatter('milk', 10);
      b.scatter('hay', 4);
      b.one('clock', -7.6, -2.4); b.one('gulp', 7.6, -2.4); b.one('magnet', 0, -10.4);
    },
  },
  {
    world: 'farm', w: 17, d: 23, time: 90, goals: [['tractor', 7], ['milk', 32]],
    layout(b) {
      b.one('tractor', -5.6, -8.6, 0.3); b.one('tractor', 5.6, -8.6, -0.3); b.one('tractor', 0, -4.4, 0); b.one('tractor', -5.6, 2.4, 0.6); b.one('tractor', 5.6, 2.4, -0.6); b.one('tractor', 0, 7.0, 0);
      b.ring('milk', 0, -4.4, 2.2, 10);
      b.line('milk', -7.4, -10.6, 7.4, -10.6, 12);
      b.one('grump', -3.3, -8.6); b.one('grump', 3.3, -8.6); b.one('grump', -5.6, -6.3); b.one('grump', 5.6, -6.3);
      b.arc('grump', 0, 7.0, 2.2, 4, 1.05, 1.95);
      b.wave('grump', 0.0, 0.4, 3, -2, 2);
      b.line('hay', -7.4, -4.4, -7.4, 8.6, 4); b.line('hay', 7.4, -4.4, 7.4, 8.6, 4);
      b.scatter('grump', 2, [-6, -6, 6, 6]);
      b.scatter('milk', 14);
      b.scatter('tractor', 1);
      b.scatter('pumpkin', 18);
      b.scatter('carrot', 30);
      b.scatter('chick', 16);
      b.scatter('fence', 4);
      b.scatter('barrow', 3);
      b.one('clock', -3, 10.6); b.one('gulp', 3, 10.6); b.one('magnet', 0, 1.4);
    },
  },
  {
    world: 'farm', w: 18, d: 24, time: 50, goals: [['barn', 1], ['tractor', 4], ['pumpkin', 38]],
    layout(b) {
      b.one('barn', 0, -8.6, 0);
      b.one('grump', -5.0, -6.4); b.one('grump', 5.0, -6.4);
      b.scatter('grump', 5, [-8, -5, 8, 0]);
      b.one('tractor', -6.2, -2.2, 0.4); b.one('tractor', 6.2, -2.2, -0.4); b.one('tractor', 0, 4.4, 0); b.one('tractor', -6.2, 8.6, 0.4); b.one('tractor', 6.2, 8.6, -0.4);
      b.ring('pumpkin', 0, 4.4, 2.3, 12);
      b.grid('pumpkin', -5.4, -10.0, 3, 3, 0.7);
      b.grid('pumpkin', 5.4, -10.0, 3, 3, 0.7);
      b.line('hay', -3.6, -2.2, 3.6, -2.2, 4);
      b.line('fence', -7.6, 1.4, -7.6, 6.4, 3); b.line('fence', 7.6, 1.4, 7.6, 6.4, 3);
      b.one('tree', -7.6, -6); b.one('tree', 7.6, -6); b.one('tree', 7.0, 10.6);
      b.wave('grump', 0.8, 0.5, 3, -2.2, 2.2);
      b.scatter('grump', 8, [-8, 2, 8, 10]);
      b.scatter('pumpkin', 18);
      b.scatter('carrot', 40);
      b.scatter('chick', 24);
      b.scatter('milk', 22);
      b.scatter('barrow', 4);
      b.scatter('hay', 8);
      b.scatter('fence', 4);
      b.scatter('tractor', 2);
      b.one('gulp', -8.2, -11.4); b.one('gulp', 8.2, -11.4); b.one('clock', -8.2, 0); b.one('magnet', 8.2, 0); b.one('clock', 0, -1.0);
    },
  },
];

// Builds level n (0-based): the board, its things (each with an id) and its goals.
export function buildLevel(n) {
  const def = LEVELS[n];
  if (!def) throw new Error(`No level ${n + 1}`);
  const start = [0, def.d / 2 - 1.0];
  const b = new Board(def.w, def.d, start, 1000 + n * 7919);
  def.layout(b);
  // Random spots are picked after every shape is down, so they fill the gaps between them.
  for (const [kind, k, box] of b.later || []) b.scatterNow(kind, k, box);
  return {
    n, world: def.world, w: def.w, d: def.d, time: def.time, start,
    goals: def.goals.map(([kind, count]) => ({ kind, count })),
    items: b.items.map((it, id) => ({ id, ...it })),
    dropped: b.dropped, short: b.short || 0, drops: b.drops || [],
  };
}
