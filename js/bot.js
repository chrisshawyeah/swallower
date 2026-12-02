// The automated player: plays a level through the real rules (js/logic.js) with no screen, to prove
// every level can be won and to measure how hard each one is (tools/difficulty.mjs, the tests).
// The page can also hand it the finger (?autoplay=1) for the frame-time check and screenshots.
//
// "sharp" plays like a good player: it looks again every 0.2 s, heads for the best thing it can
// swallow (goal things first, growth while a goal is still too big for it), steers around prickle
// balls and takes pickups when they help. "casual" plays like someone new: it looks again only every
// 0.6 s, its aim wanders by up to 25 degrees, and it pushes the finger only 80% of the way.
import { Game, FIT, valueOf, sizeToFit } from './logic.js';
import { KINDS, rng } from './levels.js';

const STYLES = {
  sharp: { replan: 0.2, wander: 0, push: 1 },
  casual: { replan: 0.6, wander: 0.45, push: 0.8 },
};

export class Driver {
  constructor(game, { style = 'sharp', seed = 1 } = {}) {
    this.g = game;
    this.S = STYLES[style];
    this.rand = rng(seed + game.n * 31);
    this.plan = 0; this.target = null; this.wander = 0;
    this.skip = new Map(); // things given up on for now: id -> until when
    this.tries = new Map(); // how often each thing was given up on
    this.since = 0;         // when the current target was chosen
    this.ate = 0; this.ateAt = 0; // how many it had swallowed, and when that last changed
  }

  // The finger for the next dt seconds: [x, z], each -1 to 1.
  steer(dt) {
    const g = this.g, S = this.S, h = g.hole;
    if (this.plan <= 0) {
      const was = this.target;
      this.target = choose(g, this.skip);
      if (this.target !== was) this.since = g.t;
      this.wander = S.wander ? (this.rand() * 2 - 1) * S.wander : 0;
      this.plan = S.replan;
    }
    this.plan -= dt;
    const target = this.target;
    let dx = 0, dz = 0;
    if (target && target.state === 'ground') { dx = target.x - h.x; dz = target.z - h.z; } else this.plan = 0;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    // Of 16 headings, the one closest to the target's whose next half second does not run the
    // hole over a prickle ball.
    // A target given up on twice is worth a prickle ball: it goes straight for it.
    // Eight seconds without a swallow makes it brave until the next one.
    if (g.swallowed > this.ate) this.ateAt = g.t;
    this.ate = g.swallowed; // a sting takes some back: that is no swallow
    const brave = target && ((this.tries.get(target.id) || 0) >= 2 || g.t - this.since > 6 || g.t - this.ateAt > 8);
    const near = brave ? [] : g.items.filter(it => it.kind === 'grump' && it.state === 'ground' && Math.hypot(it.x - h.x, it.z - h.z) < h.R + 2.5);
    if (near.length) {
      const sp = Math.max(1, Math.hypot(h.vx, h.vz), 2.4);
      let bx = 0, bz = 0, bs = -Infinity;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const cx = Math.cos(a), cz = Math.sin(a);
        let s = cx * dx + cz * dz;
        for (const q of near) {
          // A ball near the hole rolls toward it: expect it a little closer each moment.
          const qx = h.x - q.x, qz = h.z - q.z, ql = Math.hypot(qx, qz) || 1;
          for (const t of [0.12, 0.3, 0.5]) {
            const px = q.x + (qx / ql) * 0.5 * t, pz = q.z + (qz / ql) * 0.5 * t;
            const d = Math.hypot(h.x + cx * sp * t - px, h.z + cz * sp * t - pz);
            if (d < h.R + 0.35) s -= (0.6 - t) * 6;
          }
        }
        if (s > bs) { bs = s; bx = cx; bz = cz; }
      }
      // Every heading hits one: back away from the nearest, and leave this target alone for a while.
      if (bs < -0.5) {
        const q = near.reduce((a, b) => (Math.hypot(a.x - h.x, a.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? a : b));
        const ax = h.x - q.x, az = h.z - q.z, l = Math.hypot(ax, az) || 1;
        bx = ax / l; bz = az / l;
        if (target) { this.skip.set(target.id, g.t + 3); this.tries.set(target.id, (this.tries.get(target.id) || 0) + 1); }
        this.plan = 0;
      }
      dx = bx; dz = bz;
    }
    if (this.wander) { const c = Math.cos(this.wander), s = Math.sin(this.wander); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; }
    return [dx * S.push, dz * S.push];
  }
}

// `clock` replaces the level's clock (the difficulty tool measures with a long one, to see how long
// a level really takes).
export function playLevel(n, { style = 'sharp', seed = 1, dt = 1 / 30, limit = 600, clock } = {}) {
  const g = new Game(n);
  if (clock) g.time = g.timeLeft = clock;
  const drv = new Driver(g, { style, seed });
  let maxSize = 1, ouches = 0, pickups = 0;
  while (g.status === 'play' && g.t < limit) {
    g.input(...drv.steer(dt));
    for (const e of g.step(dt)) {
      if (e.type === 'size') maxSize = Math.max(maxSize, e.size);
      if (e.type === 'ouch') ouches++;
      if (e.type === 'pickup') pickups++;
    }
  }
  return {
    level: n + 1, style, won: g.status === 'won', time: +g.played.toFixed(2),
    timeLeft: +g.timeLeft.toFixed(2), clock: g.time, stars: g.stars, maxSize, ouches, pickups,
    travel: +g.travel.toFixed(1), swallowed: g.swallowed, items: g.items.length,
    missing: g.missing(),
  };
}

// The best thing to head for now.
function choose(g, skip) {
  const h = g.hole;
  const R = h.R;
  // A goal that is still too big for the hole makes growing the job.
  const growing = g.goals.some(q => q.got < q.count && sizeToFit(q.kind) > h.size);
  const late = g.timeLeft < g.time * 0.35;
  const grumps = g.items.filter(q => q.kind === 'grump' && q.state === 'ground');
  let best = null, bestScore = -Infinity;
  for (const it of g.items) {
    if (it.state !== 'ground') continue;
    const k = KINDS[it.kind];
    if (k.hazard || it.r > FIT * R || (skip.get(it.id) || 0) > g.t) continue;
    const d = Math.hypot(it.x - h.x, it.z - h.z);
    // Things beside a prickle ball are harder to reach: worth less.
    const risky = grumps.some(q => Math.hypot(q.x - it.x, q.z - it.z) < R + 0.6);
    let w;
    if (k.pickup) {
      w = it.kind === 'clock' ? (late ? 30 : 2) : it.kind === 'gulp' ? (growing ? 14 : 3) : 6;
    } else {
      const v = valueOf(it.kind);
      const wanted = g.goalLeft(it.kind) > 0;
      w = (wanted ? (growing ? 2 : 6) : 1) * v ** (growing ? 1 : 0.6);
    }
    const score = (w * (risky ? 0.3 : 1)) / (d + R * 0.8);
    if (score > bestScore) { bestScore = score; best = it; }
  }
  return best;
}
