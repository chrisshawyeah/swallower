// Swallower's rules, with no drawing: the hole, what it can swallow, how it grows, the goals, the
// clock, the prickle balls and the pickups. js/main.js feeds it the finger and draws what it says;
// the automated player (js/bot.js) and the tests drive the very same rules.
//
// The numbers come from the study of four hole games (~/work/rea/hole-games/SPEC.md): the hole grows
// in steps ("Size N") with a meter for the next step, starts every level at size 1, crosses about
// 2.5 of its own widths a second when small, and a thing falls in once its middle is over the hole
// and it is small enough.
import { KINDS, buildLevel } from './levels.js';

export const R0 = 0.3;          // the hole's radius at size 1, in metres
export const GROW = 1.2;        // each size is 20% wider than the one before
export const FIT = 0.94;        // a thing fits when its r is at most this share of the hole's radius
export const NEED0 = 1;         // the floor on the worth to go from size 1 to 2 (one apple): need0For sets each board's own
export const NEED_GROW = 1.5;   // each size needs 50% more, a little more than the hole's area grows
export const MAX_SIZE = 12;
export const EDGE = Math.SQRT1_2; // the hole's middle stays this many radii in from each edge
export const BIG_GULP = 1.35;   // the Gobble Star pickup makes the hole this much wider...
export const BIG_GULP_TIME = 6; // ...for this many seconds
export const MAGNET_TIME = 5;
export const CLOCK_ADD = 10;
export const STAR3 = 0.4;       // three stars: the goal met with this share of the clock left
export const STAR2 = 0.2;

export const radiusOf = size => R0 * GROW ** (size - 1);
// The worth to swallow to go from this size to the next. A board's own first step (need0For) is
// set so that reaching the top size takes PACE of everything on it: a big board does not hand out
// size 11 in its first seconds, and a small board keeps NEED0 as the floor.
export const needFor = (size, need0 = NEED0) => need0 * NEED_GROW ** (size - 1);
export const PACE = 0.6;
const STEPS_TO_TOP = Array.from({ length: MAX_SIZE - 1 }, (_, k) => NEED_GROW ** k).reduce((a, b) => a + b, 0);
// What a thing adds to the growth meter: its footprint, counted in apples; a crumb (a kind with
// its own `worth`, like a pebble or a crumb of cake) adds a sliver of an apple.
export const valueOf = kind => KINDS[kind].worth ?? Math.max(1, Math.round((KINDS[kind].r / 0.2) ** 2));
export const need0For = items => Math.max(NEED0, PACE * items.reduce((a, it) => a + (KINDS[it.kind].hazard || KINDS[it.kind].pickup ? 0 : valueOf(it.kind)), 0) / STEPS_TO_TOP);
// The smallest size whose hole takes a thing of this kind.
export function sizeToFit(kind) {
  const r = KINDS[kind].r;
  for (let s = 1; s <= MAX_SIZE; s++) if (r <= FIT * radiusOf(s) + 1e-9) return s;
  return Infinity;
}
// Top speed in metres a second. Hole.io's growth table (~/work/rea/holeio/FILE-FINDINGS.md) has
// top speed rise as size**0.65 (3.6 at size 1.2 to 25.5 at size 24); ours does the same from 3.8 m/s
// (six of its own widths a second) to 14 m/s at size 12. The camera (js/render.js) shows the hole
// at shareOf of the screen's width, which grows as size**0.35, so on screen the hole crosses
// SCREENS_A_SECOND of the screen a second at every size. Hole.io's code moves its hole about 0.3
// camera distances a second at every size (~/work/rea/holeio/SPEC.md); on a phone held upright ours
// moves 0.30 of js/camera.js camDist a second too (tools/speed.mjs).
export const SPEED0 = 3.8;
export const SPEED_POW = 0.65;
export const SHARE0 = 0.15;
export const SCREENS_A_SECOND = 0.95;
export const speedFor = R => SPEED0 * (R / R0) ** SPEED_POW;
export const shareOf = R => SHARE0 * (R / R0) ** (1 - SPEED_POW);
export const STING_COST = 5; // seconds a prickle ball takes, never leaving under 5 s
export const starsFor = (left, time) => (left / time >= STAR3 ? 3 : left / time >= STAR2 ? 2 : 1);

// How long a swallowed thing takes to disappear down the hole (for the drawing; the rules count
// it the moment it tips in).
export const FALL_TIME = 0.6;

// The rules' grid (Game.regrid): cells this many metres wide (a game's own `gridCell`; the tests
// make one cell of the whole board to check the grid changes nothing).
export const GRID_CELL = 1;

export class Game {
  constructor(n) {
    const lv = buildLevel(n);
    this.n = n;
    this.lv = lv;
    this.w = lv.w; this.d = lv.d;
    this.time = lv.time;
    this.timeLeft = lv.time;
    this.t = 0;            // seconds since the level began, paused or not counted
    this.started = false;  // the clock starts at the first move
    this.played = 0;       // seconds the clock has run (a clock pickup adds time but not play)
    this.paused = false;
    this.status = 'play';  // then 'won' or 'lost'
    this.stars = 0;
    this.hole = {
      x: lv.start[0], z: lv.start[1], vx: 0, vz: 0,
      size: 1, xp: 0, R: radiusOf(1),
      gulpT: 0, magnetT: 0,
    };
    // Each thing: where it stands, and its state: 'ground', 'falling' (counted, sinking out of
    // sight) or 'gone'. A falling thing keeps where it is relative to the hole as it sinks.
    this.items = lv.items.map(it => ({
      ...it, r: KINDS[it.kind].r, home: [it.x, it.z],
      state: 'ground', fallT: 0, ox: 0, oz: 0, wobble: 0, pull: 0,
    }));
    this.goals = lv.goals.map(g => ({ ...g, got: 0 }));
    this.need0 = need0For(lv.items);
    this.goalKinds = new Set(this.goals.map(g => g.kind));
    this.ix = 0; this.iz = 0;
    this.swallowed = 0;
    this.combo = 0; this.comboT = 0;
    this.travel = 0;
    // `falling`: what is sinking now; `stirred`: the places in `items` of the things on the ground
    // still being drawn in or rocking. So a step need not look at every thing on a board of
    // thousands; the drawing (js/render.js) uses them too.
    this.regrid();
  }

  // The board in cells `gridCell` wide, each holding the places in `items` of the things on the
  // ground in it, so a step looks only at the cells around the hole. Code that swaps `items` for
  // another list, widens the board or moves a thing by hand calls this; things pushed onto `items`
  // are taken in by the next step on their own.
  regrid() {
    const C = this.gridCell ||= GRID_CELL;
    this.gx0 = -this.w / 2 - C; this.gz0 = -this.d / 2 - C;
    this.gnx = Math.ceil(this.w / C) + 2; this.gnz = Math.ceil(this.d / C) + 2;
    this.cells = Array.from({ length: this.gnx * this.gnz }, () => []);
    this.cellR = new Float64Array(this.gnx * this.gnz); // the widest thing ever put in each cell
    this.rMax = 0;
    this.cellOf = new Int32Array(Math.max(16, this.items.length)).fill(-1);
    this.gridItems = this.items; this.gridN = 0;
    this.candidates = new Int32Array(64);
    this.falling = []; this.stirred = [];
    // The places in `items` of the things still walking (js/levels.js), so a step moves them without
    // looking at every thing.
    this.walkers = [];
    this.adopt();
  }

  // Takes into the grid the things pushed onto `items` since it last looked.
  adopt() {
    if (this.gridItems !== this.items || this.items.length < this.gridN) { this.regrid(); return; }
    const n = this.items.length;
    if (this.cellOf.length < n) {
      const grown = new Int32Array(Math.max(n, this.cellOf.length * 2)).fill(-1);
      grown.set(this.cellOf);
      this.cellOf = grown;
    }
    for (let i = this.gridN; i < n; i++) {
      const it = this.items[i];
      if (it.state === 'ground') { this.gridPut(i); if (it.walk && !it.stopped) this.walkers.push(i); }
      else if (it.state === 'falling') this.falling.push(it);
    }
    this.gridN = n;
  }

  cellAt(x, z) {
    const cx = Math.min(this.gnx - 1, Math.max(0, Math.floor((x - this.gx0) / this.gridCell)));
    const cz = Math.min(this.gnz - 1, Math.max(0, Math.floor((z - this.gz0) / this.gridCell)));
    return cz * this.gnx + cx;
  }

  gridPut(i) {
    const it = this.items[i], c = this.cellAt(it.x, it.z);
    this.cells[c].push(i);
    this.cellOf[i] = c;
    if (it.r > this.cellR[c]) this.cellR[c] = it.r;
    if (it.r > this.rMax) this.rMax = it.r;
  }

  gridDrop(i) {
    const c = i < this.gridN ? this.cellOf[i] : -1;
    if (c < 0) return;
    const cell = this.cells[c], k = cell.indexOf(i);
    // Not where cellOf says (it never should be): leave the cell as it is rather than drop another.
    if (k >= 0) { cell[k] = cell[cell.length - 1]; cell.pop(); }
    this.cellOf[i] = -1;
  }

  // The places in `items` of the things on the ground that may stand within `reach` + their own r
  // of the spot, in no order, in this.candidates; returns how many.
  gridNear(x, z, reach, n = 0) {
    const C = this.gridCell, far = reach + this.rMax;
    const x0 = Math.max(0, Math.floor((x - far - this.gx0) / C)), x1 = Math.min(this.gnx - 1, Math.floor((x + far - this.gx0) / C));
    const z0 = Math.max(0, Math.floor((z - far - this.gz0) / C)), z1 = Math.min(this.gnz - 1, Math.floor((z + far - this.gz0) / C));
    for (let cz = z0; cz <= z1; cz++) {
      // The cells at the board's edge hold whatever lies beyond it too.
      const lz = cz === 0 ? -Infinity : this.gz0 + cz * C, hz = cz === this.gnz - 1 ? Infinity : this.gz0 + (cz + 1) * C;
      const dz = z < lz ? lz - z : z > hz ? z - hz : 0;
      for (let cx = x0; cx <= x1; cx++) {
        const c = cz * this.gnx + cx, cell = this.cells[c];
        if (!cell.length) continue;
        const lx = cx === 0 ? -Infinity : this.gx0 + cx * C, hx = cx === this.gnx - 1 ? Infinity : this.gx0 + (cx + 1) * C;
        const dx = x < lx ? lx - x : x > hx ? x - hx : 0;
        const r = reach + this.cellR[c];
        if (dx * dx + dz * dz > r * r) continue;
        if (n + cell.length > this.candidates.length) this.grow(n + cell.length);
        for (let k = 0; k < cell.length; k++) this.candidates[n++] = cell[k];
      }
    }
    return n;
  }

  grow(need) {
    const more = new Int32Array(Math.max(need, this.candidates.length * 2));
    more.set(this.candidates);
    this.candidates = more;
  }

  // The things the hole may touch this step, a magnet's pull counted (with `magnet` on): those
  // near it and those still drawn in or rocking from before, in the order of `items` (the order
  // the rules have always taken them in), each once.
  nearHole(magnet) {
    const h = this.hole;
    let n = this.gridNear(h.x, h.z, (magnet ? h.R * 2.8 : h.R) + 0.05 + 1e-6);
    if (n + this.stirred.length > this.candidates.length) this.grow(n + this.stirred.length);
    for (const i of this.stirred) this.candidates[n++] = i;
    const list = this.candidates.subarray(0, n).sort();
    let m = 0;
    for (let k = 0; k < n; k++) if (k === 0 || list[k] !== list[k - 1]) list[m++] = list[k];
    return Array.from(list.subarray(0, m));
  }

  // What walks goes back and forth along its leg from where it was put (its `walk`: heading `a`,
  // length `len`, speed `v`), placed by the level's clock, so a level plays the same every time.
  // Drawn toward the hole, rocking on its rim, falling or gone, it stops for good where it is. It
  // faces the way it goes (a crab, `side`, goes sideways). The grid follows it, cell by cell.
  walk() {
    let left = 0;
    for (const i of this.walkers) {
      const it = this.items[i], w = it.walk;
      if (it.state !== 'ground' || it.pull !== 0 || it.wobble > 0) { it.stopped = true; continue; }
      this.walkers[left++] = i;
      const u = ((this.t * w.v) / w.len) % 2, back = u > 1, s = (back ? 2 - u : u) * w.len;
      it.x = it.home[0] + Math.cos(w.a) * s; it.z = it.home[1] + Math.sin(w.a) * s;
      it.rot = back && !w.side ? Math.PI - w.a : -w.a;
      if (this.cellOf[i] >= 0 && this.cellAt(it.x, it.z) !== this.cellOf[i]) { this.gridDrop(i); this.gridPut(i); }
    }
    this.walkers.length = left;
  }

  // The finger: a direction on the board, its length from 0 (stand still) to 1 (full speed).
  input(x, z) {
    // Paused or over, the finger moves nothing: a direction kept from then would move the hole the
    // moment play carries on, before the clock had started.
    if (this.paused || this.status !== 'play') { this.ix = 0; this.iz = 0; return; }
    const len = Math.hypot(x, z);
    if (len <= 0.05) { x = 0; z = 0; } // too slight to start the clock is too slight to move the hole
    else if (len > 1) { x /= len; z /= len; }
    this.ix = x; this.iz = z;
    if (len > 0.05 && !this.started) this.started = true;
  }

  needAt(size) { return needFor(size, this.need0); }

  targetR() {
    const h = this.hole;
    return radiusOf(h.size) * (h.gulpT > 0 ? BIG_GULP : 1);
  }

  // Whether the hole takes a thing of this kind now, a Gobble Star's width counted.
  canEat(kind) {
    return KINDS[kind].r <= FIT * this.targetR() + 1e-9;
  }

  goalLeft(kind) {
    const g = this.goals.find(q => q.kind === kind);
    return g ? Math.max(0, g.count - g.got) : 0;
  }

  // Advances the game by dt seconds and says what happened, for the drawing and the sounds.
  step(dt) {
    const ev = [];
    if (this.paused) return ev;
    this.t += dt;
    const h = this.hole;
    if (this.gridItems !== this.items || this.gridN !== this.items.length) this.adopt();
    // Things already falling sink on, whatever the state of the level.
    let left = 0;
    for (const it of this.falling) {
      if (it.state !== 'falling') continue;
      this.falling[left++] = it;
      it.fallT += dt;
      if (it.fallT <= 0) continue; // waiting its turn in the win's flourish
      const k = Math.exp(-dt * 7);
      it.ox *= k; it.oz *= k;
      it.x = h.x + it.ox; it.z = h.z + it.oz;
      if (it.fallT >= FALL_TIME) { it.state = 'gone'; left--; }
    }
    this.falling.length = left;
    if (this.status !== 'play') return ev;

    if (this.started) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      this.played += dt;
    }
    // The hole goes at the finger's speed at once, and stops dead when the finger lets go, as
    // Hole.io's does (its acceleration is 99,999): no wind-up, no slide.
    const top = speedFor(h.R);
    h.vx = this.ix * top;
    h.vz = this.iz * top;
    const ox = h.x, oz = h.z;
    h.x += h.vx * dt; h.z += h.vz * dt;
    // The hole stays on the board, its middle no nearer an edge than R/√2: its mouth may hang over
    // an edge by about 30% of its radius, so at every size it reaches a thing in a corner. The
    // drawing cuts the mouth off at the board's edge (js/render.js).
    const edge = h.R * EDGE;
    const mx = Math.max(0, this.w / 2 - edge), mz = Math.max(0, this.d / 2 - edge);
    h.x = Math.min(mx, Math.max(-mx, h.x));
    h.z = Math.min(mz, Math.max(-mz, h.z));
    this.travel += Math.hypot(h.x - ox, h.z - oz);
    // The mouth eases to its size (a size up, a Gobble Star) rather than jumping.
    h.R += (this.targetR() - h.R) * (1 - Math.exp(-dt * 8));
    h.gulpT = Math.max(0, h.gulpT - dt);
    h.magnetT = Math.max(0, h.magnetT - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (this.comboT === 0) this.combo = 0;

    if (this.walkers.length) this.walk();

    const R = h.R;
    const pull = 2.2 * Math.sqrt(R / R0);
    // Only the things near the hole (and those still drawn in or rocking from the last step) can
    // be touched: nothing further off than its reach, a magnet's counted, plus its own r. They are
    // taken in the order of `items`, as when every thing on the board was looked at.
    let magnet = h.magnetT > 0;
    let near = this.nearHole(magnet);
    for (let k = 0; k < near.length; k++) {
      const i = near[k], it = this.items[i];
      // Once every goal is met in this step the level is won: nothing after it (a prickle ball's
      // seconds) can take the win back.
      if (this.goals.every(g => g.got >= g.count)) break;
      if (it.state !== 'ground') { this.gridDrop(i); continue; }
      // A thing on another (a stack) is held up by it until what is under it has gone.
      if (it.on != null) continue;
      let dx = h.x - it.x, dz = h.z - it.z;
      let d = Math.hypot(dx, dz);
      // What the hole takes goes by the size it has grown to, at once, while its mouth eases wider.
      const fits = it.r <= FIT * this.targetR();
      it.pull = 0;
      if (fits && it.kind === 'grump') {
        // A prickle ball is never drawn in: it falls only when the hole goes right over it.
        if (d < R - it.r * 0.35) this.swallow(it, ev);
      } else if (fits) {
        // Near the rim a thing is drawn in; with the magnet on, from further away and faster.
        const reach = h.magnetT > 0 ? R * 2.8 + it.r : R + it.r * 0.6 + 0.05;
        if (d < reach && d > 1e-6) {
          const sp = (h.magnetT > 0 ? Math.max(pull, 3.6) : pull) * dt;
          const m = Math.min(sp, d), mx = (dx / d) * m, mz = (dz / d) * m;
          it.x += mx; it.z += mz;
          it.pull = 1;
          // What stands on it slides with it, rather than staying up in the air where it was.
          for (let s = it.above; s != null; s = this.items[s].above) {
            const top = this.items[s];
            top.x += mx; top.z += mz;
            if (this.cellOf[s] >= 0 && this.cellAt(top.x, top.z) !== this.cellOf[s]) { this.gridDrop(s); this.gridPut(s); }
          }
          dx = h.x - it.x; dz = h.z - it.z; d = Math.hypot(dx, dz);
          if (this.cellAt(it.x, it.z) !== this.cellOf[i]) { this.gridDrop(i); this.gridPut(i); }
        }
        if (d < R - it.r * 0.35) this.swallow(it, ev);
      } else if (d < R + it.r * 0.5) {
        // Too big: it rocks on the rim, and the screen says which size takes it (not while the
        // mouth is still easing up to a size that already takes it).
        if (it.wobble < 0.3 && it.r > FIT * this.targetR()) ev.push({ type: 'tooBig', id: it.id, kind: it.kind, size: sizeToFit(it.kind) });
        it.wobble = 1;
      }
      if (it.wobble > 0) it.wobble = Math.max(0, it.wobble - dt * 1.6);
      // A magnet swallowed in this step reaches further for the things after it in the order.
      if (!magnet && h.magnetT > 0) {
        magnet = true;
        near = [...near.slice(0, k + 1), ...this.nearHole(true).filter(j => j > i)];
      }
    }
    // What is still drawn in or rocking is looked at again next step, wherever the hole goes.
    this.stirred = near.filter(i => { const it = this.items[i]; return it.state === 'ground' && (it.pull !== 0 || it.wobble > 0); });
    // The drawing (js/render.js) sets `stirredLog` to a list and empties it each frame, so a thing
    // drawn in during one of a frame's steps and still by the last is drawn where it stopped.
    if (this.stirredLog) for (const i of this.stirred) this.stirredLog.push(i);

    // A hole with nothing left on the board it can swallow, and a goal still too big, is starving:
    // it grows a size by itself, so no level can be left with no way to win.
    this.hungerT = (this.hungerT || 0) + dt;
    if (this.hungerT > 0.5) {
      this.hungerT = 0;
      if (this.started && h.size < MAX_SIZE && this.goals.some(g => g.got < g.count) &&
          !this.items.some(q => q.state === 'ground' && q.on == null && !KINDS[q.kind].hazard && !KINDS[q.kind].pickup && q.r <= FIT * radiusOf(h.size))) {
        h.size++; h.xp = 0;
        ev.push({ type: 'size', size: h.size, starving: true });
      }
    }

    if (this.goals.every(g => g.got >= g.count)) {
      this.status = 'won';
      this.stars = starsFor(this.timeLeft, this.time);
      ev.push({ type: 'won', stars: this.stars });
    } else if (this.started && this.timeLeft <= 0) {
      this.status = 'lost';
      ev.push({ type: 'lost' });
    }
    return ev;
  }

  swallow(it, ev) {
    if (this.gridItems !== this.items || this.gridN !== this.items.length) this.adopt();
    const h = this.hole;
    it.state = 'falling';
    it.fallT = 0;
    this.gridDrop(this.items[it.id] === it ? it.id : this.items.indexOf(it));
    this.falling.push(it);
    it.ox = it.x - h.x; it.oz = it.z - h.z;
    // Gone from its stack: what stood on it now stands on what was under it (or on the ground).
    if (it.above != null) this.items[it.above].on = it.on;
    if (it.on != null) this.items[it.on].above = it.above;
    it.on = it.above = null;
    const k = KINDS[it.kind];
    if (k.hazard) {
      // A prickle ball is swallowed and gone, gives nothing, and takes STING_COST seconds off the
      // clock, never leaving under 5 s (Chris, 18dec: it costs time, never size).
      const took = this.started ? Math.max(0, Math.min(STING_COST, this.timeLeft - 5)) : 0;
      this.timeLeft -= took;
      this.combo = 0;
      ev.push({ type: 'ouch', id: it.id, took });
      return;
    }
    if (k.pickup) {
      if (it.kind === 'gulp') h.gulpT = BIG_GULP_TIME;
      if (it.kind === 'magnet') h.magnetT = MAGNET_TIME;
      if (it.kind === 'clock') this.timeLeft += CLOCK_ADD;
      ev.push({ type: 'pickup', id: it.id, kind: it.kind });
      return;
    }
    this.swallowed++;
    this.combo++; this.comboT = 0.45;
    const value = valueOf(it.kind);
    const g = this.goals.find(q => q.kind === it.kind);
    let goal = false;
    if (g && g.got < g.count) {
      g.got++;
      goal = true;
      it.counted = true;
      if (g.got === g.count) ev.push({ type: 'goal', kind: it.kind });
    }
    ev.push({ type: 'gulp', id: it.id, kind: it.kind, value, goal, combo: this.combo });
    if (h.size < MAX_SIZE) {
      h.xp += value;
      while (h.size < MAX_SIZE && h.xp >= this.needAt(h.size)) {
        h.xp -= this.needAt(h.size);
        h.size++;
        ev.push({ type: 'size', size: h.size });
      }
      if (h.size === MAX_SIZE) h.xp = 0;
    }
  }

  // The win's flourish: things near the hole that fit drop in one after another, nearest first.
  // Only for the eye: the level is already won and nothing more is counted.
  finale() {
    if (this.gridItems !== this.items || this.gridN !== this.items.length) this.adopt();
    const h = this.hole;
    const near = this.items
      .filter(it => it.state === 'ground' && it.on == null && !KINDS[it.kind].hazard && it.r <= FIT * h.R && Math.hypot(it.x - h.x, it.z - h.z) < h.R * 3.6 + 1)
      .sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))
      .slice(0, 36);
    near.forEach((it, i) => {
      it.state = 'falling'; it.fallT = -0.25 - i * 0.04; it.ox = it.x - h.x; it.oz = it.z - h.z;
      this.gridDrop(this.items[it.id] === it ? it.id : this.items.indexOf(it));
      this.falling.push(it);
    });
    return near.length;
  }

  // The share of the way to the next size, 0 to 1.
  meter() {
    const h = this.hole;
    return h.size >= MAX_SIZE ? 1 : Math.min(1, h.xp / this.needAt(h.size));
  }

  // What is still wanted, for the lose card: [{ kind, left }].
  missing() {
    return this.goals.filter(g => g.got < g.count).map(g => ({ kind: g.kind, left: g.count - g.got }));
  }
}
