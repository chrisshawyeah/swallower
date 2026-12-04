// Swallower's scenes, the things in them and its 20 levels.
// Everything here is plain data and small helpers, with no drawing, so the rules (js/logic.js), the
// automated player (js/bot.js) and the tests read exactly what the game shows.
//
// Sizes are in metres of the toy world. A thing's `r` is how wide the hole must be to take it: it
// falls in once the hole's radius times FIT (js/logic.js) reaches `r`. `h` is how tall it stands,
// for the drawing and for the icons. A thing's worth, what it adds to the hole's growth meter,
// follows its footprint (valueOf in js/logic.js), or its own `worth`: a sliver of an apple for a
// crumb, several times its footprint for a big prize (Hole.io pays 50 for a big thing against 1-8).
// A kind with `walk` (metres a second) may be chosen on levels 8-20 to go back and forth on its own
// leg (Board.walkers below; `sideways` for a crab, `waddle` how high it bobs as it goes).
//
// Each world's things and levels live in js/worlds/<world>.js; this file puts them together and
// holds the board's helpers.
import * as park from './worlds/park.js';
import * as toys from './worlds/toys.js';
import * as beach from './worlds/beach.js';
import * as farm from './worlds/farm.js';

// Each world names its own kinds: one name used twice would quietly lose a kind.
{
  const seen = new Set(['grump', 'gulp', 'clock', 'magnet']);
  for (const w of [park, toys, beach, farm]) for (const k of Object.keys(w.KINDS)) {
    if (seen.has(k)) throw new Error(`The kind ${k} is named twice`);
    seen.add(k);
  }
}
export const KINDS = {
  ...park.KINDS,
  ...toys.KINDS,
  ...beach.KINDS,
  ...farm.KINDS,
  // On every board: a prickle ball takes five seconds off the clock; the three pickups help.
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
// keep at 0 for the shapes (only `scatter` and `field` may give up on a spot and try another).
// Things are kept in a grid of 1 m cells, so a board of many thousands still lays out at once.
const CELL = 1;
const reachOf = kind => KINDS[kind].zone || KINDS[kind].r;
let FAR = 0; // the widest reach of any kind, so a search of the grid misses nothing
class Board {
  constructor(w, d, start, seed) {
    this.w = w; this.d = d; this.start = start;
    this.items = [];
    this.dropped = 0;
    this.rand = rng(seed);
    this.cells = new Map();
    if (!FAR) FAR = Math.max(...Object.keys(KINDS).map(reachOf));
  }
  cellKey(x, z) { return (Math.floor(x / CELL) + 512) * 4096 + Math.floor(z / CELL) + 512; }
  // A prickle ball keeps a wider space (its `zone`) clear. Crumbs may touch each other.
  fits(kind, x, z) {
    const r = reachOf(kind), crumb = KINDS[kind].crumb;
    if (Math.abs(x) > this.w / 2 - r - 0.08 || Math.abs(z) > this.d / 2 - r - 0.08) return false;
    if (Math.hypot(x - this.start[0], z - this.start[1]) < 1.1 + r && r > 0.4) return false;
    const far = r + FAR + 0.05;
    for (let cx = Math.floor((x - far) / CELL); cx <= Math.floor((x + far) / CELL); cx++) {
      for (let cz = Math.floor((z - far) / CELL); cz <= Math.floor((z + far) / CELL); cz++) {
        const cell = this.cells.get((cx + 512) * 4096 + cz + 512);
        if (!cell) continue;
        for (const it of cell) {
          const gap = crumb && KINDS[it.kind].crumb ? 0.01 : 0.05;
          if (Math.hypot(it.x - x, it.z - z) < r + reachOf(it.kind) + gap) return false;
        }
      }
    }
    return true;
  }
  add(it) {
    this.items.push(it);
    const key = this.cellKey(it.x, it.z);
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push(it);
  }
  one(kind, x, z, rot) {
    if (!KINDS[kind]) throw new Error(`No kind ${kind}`);
    if (!this.fits(kind, x, z)) { this.dropped++; (this.drops ||= []).push(`${kind} ${x.toFixed(1)},${z.toFixed(1)}`); return false; }
    this.add(this.thing(kind, x, z, rot));
    return true;
  }
  thing(kind, x, z, rot) {
    const tints = KINDS[kind].tints;
    return { kind, x, z, rot: rot ?? this.rand() * Math.PI * 2, tint: tints ? Math.floor(this.rand() * tints.length) : -1 };
  }
  // A stack: things one on another at one spot, `kinds` from the bottom up, none wider than the one
  // under it. A thing on another is held up by it (js/logic.js): it falls only once what is under
  // it has gone. Only the bottom one needs room on the board.
  stack(x, z, kinds, rot) {
    for (let i = 1; i < kinds.length; i++) {
      if (KINDS[kinds[i]].r > KINDS[kinds[i - 1]].r) throw new Error(`A ${kinds[i]} is wider than the ${kinds[i - 1]} under it`);
    }
    if (!this.one(kinds[0], x, z, rot)) { this.dropped += kinds.length - 1; return false; }
    for (let i = 1; i < kinds.length; i++) {
      const below = this.items.length - 1;
      const it = this.thing(kinds[i], x, z, rot === undefined ? undefined : rot + i * 0.4);
      it.on = below;
      this.items[below].above = this.items.length;
      this.add(it);
    }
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
  // A field of one kind (crumbs, mostly) filling a box on a grid `gap` apart, each spot nudged at
  // random, laid down last of all in the gaps the rest leave; `keep(x, z)` can shape it (rows, a
  // ring). A spot with no room is simply left empty.
  field(kind, gap, box, keep) { (this.fill ||= []).push([kind, gap, box, keep]); }
  fieldNow(kind, gap, box, keep) {
    const [x0, z0, x1, z1] = box || [-this.w / 2, -this.d / 2, this.w / 2, this.d / 2];
    for (let z = z0 + gap / 2; z < z1; z += gap) {
      for (let x = x0 + gap / 2; x < x1; x += gap) {
        const px = x + (this.rand() - 0.5) * gap * 0.7, pz = z + (this.rand() - 0.5) * gap * 0.7;
        if (keep && !keep(px, pz)) continue;
        if (Math.hypot(px - this.start[0], pz - this.start[1]) < 0.5) continue;
        if (this.fits(kind, px, pz)) this.add(this.thing(kind, px, pz));
      }
    }
  }
  scatterNow(kind, n, box) {
    const [x0, z0, x1, z1] = box || [-this.w / 2, -this.d / 2, this.w / 2, this.d / 2];
    let placed = 0;
    for (let tries = 0; placed < n && tries < n * 60; tries++) {
      const x = x0 + this.rand() * (x1 - x0), z = z0 + this.rand() * (z1 - z0);
      if (Math.hypot(x - this.start[0], z - this.start[1]) < 1.3) continue;
      if (!this.fits(kind, x, z)) continue;
      // Prickle balls dropped at random keep well apart, so they never wall a grown hole in.
      if (KINDS[kind].hazard && this.items.some(it => KINDS[it.kind].hazard && Math.hypot(it.x - x, it.z - z) < 3.8)) continue; // few tries: a plain search is fine
      const before = this.dropped;
      this.one(kind, x, z);
      this.dropped = before;
      placed++;
    }
    this.short = (this.short || 0) + (n - placed);
  }
  // Up to `n` of the things already down, of a kind that walks (its `walk`, metres a second), set
  // walking: back and forth along a straight leg from where each stands (js/logic.js moves them).
  // A leg keeps on the board and clear of every other thing but crumbs, and of the other legs;
  // a thing in a stack never walks. Chosen with the board's own rng, so a level is the same every
  // time. Hole.io keeps to 30 things moving at once.
  walkers(n) {
    n = Math.min(n, MAX_WALKERS);
    const pool = [];
    this.items.forEach(it => { if (KINDS[it.kind].walk && it.on == null && it.above == null) pool.push(it); });
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const legs = [];
    for (const it of pool) {
      if (legs.length >= n) break;
      const k = KINDS[it.kind], want = 2 + this.rand() * 4;
      // A leg 2-6 m long; where things are in the way, the longest of a few headings (cut short
      // where it would leave the board or meet something), if it is long enough to be a walk.
      let a = 0, len = 0;
      for (let turn = 0; turn < 12 && len < 2; turn++) {
        const a1 = Math.round(this.rand() * Math.PI * 2 * 1e4) / 1e4, l1 = this.legFree(it, Math.cos(a1), Math.sin(a1), want, legs);
        if (l1 > len) { a = a1; len = l1; }
      }
      if (len < MIN_LEG) continue;
      const v = Math.min(1.5, Math.max(0.5, k.walk * (0.85 + this.rand() * 0.3)));
      it.walk = { a, len: Math.round(len * 100) / 100, v: Math.round(v * 100) / 100 };
      if (k.sideways) it.walk.side = true;
      it.rot = -a; // its front (+x in the models) toward the way it sets off
      legs.push([it.x, it.z, it.x + Math.cos(a) * it.walk.len, it.z + Math.sin(a) * it.walk.len, k.r]);
    }
    return legs.length;
  }
  // How far (up to `want`) a thing can walk from where it stands along (dx, dz): on the board, off
  // the hole's starting spot as fits() keeps it, clear of all but crumbs and of the legs in `legs`.
  legFree(self, dx, dz, want, legs) {
    const r = KINDS[self.kind].r, step = 0.3;
    let len = 0;
    for (let s = step; s <= want + 1e-9; s += step) {
      const x = self.x + dx * s, z = self.z + dz * s;
      if (Math.abs(x) > this.w / 2 - r - 0.08 || Math.abs(z) > this.d / 2 - r - 0.08) break;
      if (Math.hypot(x - this.start[0], z - this.start[1]) < 1.1 + r && r > 0.4) break;
      if (!this.clearOf(self, x, z, r)) break;
      if (legs.some(([x0, z0, x1, z1, r1]) => segDist(x, z, x0, z0, x1, z1) < r + r1 + 0.05)) break;
      len = s;
    }
    return len;
  }
  clearOf(self, x, z, r) {
    const far = r + FAR + 0.05;
    for (let cx = Math.floor((x - far) / CELL); cx <= Math.floor((x + far) / CELL); cx++) {
      for (let cz = Math.floor((z - far) / CELL); cz <= Math.floor((z + far) / CELL); cz++) {
        const cell = this.cells.get((cx + 512) * 4096 + cz + 512);
        if (!cell) continue;
        for (const it of cell) {
          if (it === self || KINDS[it.kind].crumb) continue;
          if (Math.hypot(it.x - x, it.z - z) < r + reachOf(it.kind) + 0.05) return false;
        }
      }
    }
    return true;
  }
}

// Hole.io's most things moving at once.
export const MAX_WALKERS = 30;
const MIN_LEG = 1.5; // a leg shorter than this is no walk; a longer one is cut short at what is in its way

// How far a point is from a segment.
function segDist(x, z, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2)) : 0;
  return Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
}

// The levels. `w` by `d` is the board (the player starts near the bottom edge, which is nearest the
// camera), `time` the clock in seconds, `goals` what wins it. Times come from the automated player
// (node tools/difficulty.mjs): it must win every level with room to spare, and the room shrinks
// level by level.
export const LEVELS = [...park.LEVELS, ...toys.LEVELS, ...beach.LEVELS, ...farm.LEVELS];

// Builds level n (0-based): the board, its things (each with an id) and its goals.
export function buildLevel(n) {
  const def = LEVELS[n];
  if (!def) throw new Error(`No level ${n + 1}`);
  const start = [0, def.d / 2 - 1.0];
  const b = new Board(def.w, def.d, start, 1000 + n * 7919);
  def.layout(b);
  // Random spots are picked after every shape is down, so they fill the gaps between them.
  for (const [kind, k, box] of b.later || []) b.scatterNow(kind, k, box);
  // Fields fill what is left.
  for (const f of b.fill || []) b.fieldNow(...f);
  // Then some of what is down sets off walking (the level's `walkers`, none in Picnic Park).
  if (def.walkers) b.walkers(def.walkers);
  return {
    n, world: def.world, w: def.w, d: def.d, time: def.time, start,
    goals: def.goals.map(([kind, count]) => ({ kind, count })),
    items: b.items.map((it, id) => ({ id, ...it })),
    dropped: b.dropped, short: b.short || 0, drops: b.drops || [],
  };
}
