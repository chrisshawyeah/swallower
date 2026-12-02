// Swallower's rules, with no drawing: the hole, what it can swallow, how it grows, the goals, the
// clock, the prickle balls and the pickups. js/main.js feeds it the finger and draws what it says;
// the automated player (js/bot.js) and the tests drive the very same rules.
//
// The numbers come from the study of four hole games (~/work/rea/hole-games/SPEC.md): the hole grows
// in steps ("Size N") with a meter for the next step, starts every level at size 1, crosses about
// 2.5 of its own widths a second when small, and a thing falls in once its middle is over the hole
// and it is small enough.
import { KINDS, buildLevel } from './levels.js';

export const R0 = 0.5;          // the hole's radius at size 1, in metres
export const GROW = 1.2;        // each size is 20% wider than the one before
export const FIT = 0.94;        // a thing fits when its r is at most this share of the hole's radius
export const NEED0 = 8;         // worth to swallow to go from size 1 to 2 (eight apples)
export const NEED_GROW = 1.5;   // each size needs 50% more, a little more than the hole's area grows
export const MAX_SIZE = 12;
export const EDGE = Math.SQRT1_2; // the hole's middle stays this many radii in from each edge
export const ACCEL = 14;        // how fast the hole reaches the speed the finger asks for (per second)
export const BIG_GULP = 1.35;   // the Gobble Star pickup makes the hole this much wider...
export const BIG_GULP_TIME = 6; // ...for this many seconds
export const MAGNET_TIME = 5;
export const CLOCK_ADD = 10;
export const STUN_TIME = 1.2;   // a prickle ball slows the hole for this long, and it swallows nothing meanwhile
export const SPIT = 8;          // ...and it spits out up to this many things
export const STAR3 = 0.4;       // three stars: the goal met with this share of the clock left
export const STAR2 = 0.2;
export const CHASE = 0.5;       // a prickle ball rolls toward a hole this near (metres beyond its rim)...
export const CHASE_SPEED = 0.5; // ...this fast (the hole is five times faster)...
export const LEASH = 1.6;       // ...but never further than this from its spot

export const radiusOf = size => R0 * GROW ** (size - 1);
export const needFor = size => NEED0 * NEED_GROW ** (size - 1);
// What a thing adds to the growth meter: its footprint, counted in apples.
export const valueOf = kind => Math.max(1, Math.round((KINDS[kind].r / 0.2) ** 2));
// The smallest size whose hole takes a thing of this kind.
export function sizeToFit(kind) {
  const r = KINDS[kind].r;
  for (let s = 1; s <= MAX_SIZE; s++) if (r <= FIT * radiusOf(s) + 1e-9) return s;
  return Infinity;
}
// Top speed in metres a second: a bigger hole is faster, though less so than it is wider, so it
// feels heavier while covering more ground.
export const speedFor = R => 2.4 * (R / R0) ** 0.5;
export const starsFor = (left, time) => (left / time >= STAR3 ? 3 : left / time >= STAR2 ? 2 : 1);

// How long a swallowed thing takes to disappear down the hole (for the drawing; the rules count
// it the moment it tips in).
export const FALL_TIME = 0.6;
// How long a coughed-up thing flies before it lands (for the drawing).
export const POP_TIME = 0.6;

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
      gulpT: 0, magnetT: 0, stunT: 0,
    };
    // Each thing: where it stands, and its state: 'ground', 'falling' (counted, sinking out of
    // sight) or 'gone'. A falling thing keeps where it is relative to the hole as it sinks.
    this.items = lv.items.map(it => ({
      ...it, r: KINDS[it.kind].r, home: [it.x, it.z],
      state: 'ground', fallT: 0, ox: 0, oz: 0, wobble: 0, pull: 0,
    }));
    // A prickle ball starts where its roll round its spot (in step) has it at the first moment.
    for (const it of this.items) if (it.kind === 'grump') { it.x += Math.cos(it.id * 1.7) * 0.45; it.z += Math.sin(it.id * 1.7) * 0.45; }
    this.goals = lv.goals.map(g => ({ ...g, got: 0 }));
    this.goalKinds = new Set(this.goals.map(g => g.kind));
    this.ix = 0; this.iz = 0;
    this.swallowed = 0;
    this.eaten = []; // what the hole has swallowed, in order (a prickle ball makes it cough some up)
    this.combo = 0; this.comboT = 0;
    this.travel = 0;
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
    // Things already falling sink on, whatever the state of the level.
    for (const it of this.items) {
      if (it.state !== 'falling') continue;
      it.fallT += dt;
      if (it.fallT <= 0) continue; // waiting its turn in the win's flourish
      const k = Math.exp(-dt * 7);
      it.ox *= k; it.oz *= k;
      it.x = h.x + it.ox; it.z = h.z + it.oz;
      if (it.fallT >= FALL_TIME) it.state = 'gone';
    }
    if (this.status !== 'play') return ev;

    if (this.started) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      this.played += dt;
    }
    // The hole steers toward the finger's speed, and is slowed while stung.
    const slow = h.stunT > 0 ? 0.45 : 1;
    const top = speedFor(h.R) * slow;
    const a = 1 - Math.exp(-dt * ACCEL);
    h.vx += (this.ix * top - h.vx) * a;
    h.vz += (this.iz * top - h.vz) * a;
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
    h.stunT = Math.max(0, h.stunT - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    if (this.comboT === 0) this.combo = 0;

    const R = h.R;
    const pull = 2.2 * Math.sqrt(R / R0);
    for (const it of this.items) {
      // Once every goal is met in this step the level is won: nothing after it (a prickle ball
      // spitting out a goal thing) can take the win back.
      if (this.goals.every(g => g.got >= g.count)) break;
      if (it.state !== 'ground') continue;
      // A thing the hole coughed up is in the air until it lands.
      if (it.popT > 0) { it.popT = Math.max(0, it.popT - dt); continue; }
      // Prickle balls roll slowly round where they started, and toward a hole that comes near,
      // on a leash: standing still beside one is asking for it.
      if (it.kind === 'grump') {
        const ph = it.id * 1.7;
        const bx = Math.cos(this.t * 0.9 + ph) * 0.45, bz = Math.sin(this.t * 0.9 + ph) * 0.45;
        it.cx ??= 0; it.cz ??= 0;
        const gx = h.x - (it.home[0] + it.cx), gz = h.z - (it.home[1] + it.cz), gd = Math.hypot(gx, gz);
        if (this.started && gd < h.R + CHASE + 0.45 && gd > 1e-6) { it.cx += (gx / gd) * CHASE_SPEED * dt; it.cz += (gz / gd) * CHASE_SPEED * dt; }
        else { const back = Math.min(1, dt * 0.8); it.cx -= it.cx * back; it.cz -= it.cz * back; }
        const cl = Math.hypot(it.cx, it.cz);
        if (cl > LEASH) { it.cx *= LEASH / cl; it.cz *= LEASH / cl; }
        it.x = it.home[0] + it.cx + bx;
        it.z = it.home[1] + it.cz + bz;
      }
      let dx = h.x - it.x, dz = h.z - it.z;
      let d = Math.hypot(dx, dz);
      const fits = it.r <= FIT * R;
      it.pull = 0;
      if (h.stunT > 0 && it.kind !== 'grump') {
        // Stung, the hole swallows nothing (a prickle ball can still roll in).
      } else if (fits && it.kind === 'grump') {
        // A prickle ball is never drawn in: it falls only when the hole goes right over it.
        if (d < R - it.r * 0.35) this.swallow(it, ev);
      } else if (fits) {
        // Near the rim a thing is drawn in; with the magnet on, from further away and faster.
        const reach = h.magnetT > 0 ? R * 2.8 + it.r : R + it.r * 0.6 + 0.05;
        if (d < reach && d > 1e-6) {
          const sp = (h.magnetT > 0 ? Math.max(pull, 3.6) : pull) * dt;
          const m = Math.min(sp, d);
          it.x += (dx / d) * m; it.z += (dz / d) * m;
          it.pull = 1;
          dx = h.x - it.x; dz = h.z - it.z; d = Math.hypot(dx, dz);
        }
        if (d < R - it.r * 0.35) this.swallow(it, ev);
      } else if (d < R + it.r * 0.5) {
        // Too big: it rocks on the rim, and the screen says which size takes it (not while the
        // mouth is still easing up to a size that already takes it).
        if (it.wobble < 0.3 && it.r > FIT * this.targetR()) ev.push({ type: 'tooBig', id: it.id, kind: it.kind, size: sizeToFit(it.kind) });
        it.wobble = 1;
      }
      if (it.wobble > 0) it.wobble = Math.max(0, it.wobble - dt * 1.6);

    }

    // A hole with nothing left on the board it can swallow, and a goal still too big, is starving:
    // it grows a size by itself, so no level can be left with no way to win.
    this.hungerT = (this.hungerT || 0) + dt;
    if (this.hungerT > 0.5) {
      this.hungerT = 0;
      if (this.started && h.size < MAX_SIZE && this.goals.some(g => g.got < g.count) &&
          !this.items.some(q => q.state === 'ground' && !KINDS[q.kind].hazard && !KINDS[q.kind].pickup && q.r <= FIT * radiusOf(h.size))) {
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
    const h = this.hole;
    it.state = 'falling';
    it.fallT = 0;
    it.ox = it.x - h.x; it.oz = it.z - h.z;
    const k = KINDS[it.kind];
    if (k.hazard) {
      // A prickle ball: the hole shrinks a size (keeping half of that size's meter), smarts for a
      // moment (slow, and swallowing nothing), and spits out a few of the last things it swallowed,
      // filler before goal things, thrown two to three hole widths away to be swallowed again.
      const was = h.size;
      if (h.size > 1) { h.size--; h.xp = needFor(h.size) * 0.5; } else h.xp = 0;
      h.stunT = STUN_TIME;
      this.combo = 0;
      const recent = this.eaten.slice(-16);
      const out = [...recent.filter(e => !this.goalKinds.has(e.kind)), ...recent.filter(e => this.goalKinds.has(e.kind))]
        .slice(0, was > 1 ? SPIT : Math.ceil(SPIT / 2));
      this.eaten = this.eaten.filter(e => !out.includes(e));
      this.swallowed -= out.length; // they count again when swallowed again
      // They are thrown two to three hole widths out, in a ring.
      const R1 = radiusOf(h.size);
      const lost = [];
      out.forEach((e, i) => {
        const a = (i / out.length) * Math.PI * 2 + this.t;
        const d = R1 * 4 + e.r + 0.6 + (i % 3) * R1;
        e.px = h.x; e.pz = h.z;
        const land = ang => [
          Math.min(this.w / 2 - e.r - 0.1, Math.max(-this.w / 2 + e.r + 0.1, h.x + Math.cos(ang) * d)),
          Math.min(this.d / 2 - e.r - 0.1, Math.max(-this.d / 2 + e.r + 0.1, h.z + Math.sin(ang) * d)),
        ];
        // Thrown at the board's edge it would land by the hole: it goes the other way instead.
        let [x, z] = land(a);
        if (Math.hypot(x - h.x, z - h.z) < R1 * 3.2) [x, z] = land(a + Math.PI);
        e.x = x; e.z = z;
        e.state = 'ground'; e.fallT = 0; e.wobble = 0; e.pull = 0; e.popT = POP_TIME;
        const g = this.goals.find(q => q.kind === e.kind);
        if (g && e.counted) {
          e.counted = false;
          // One of its kind still inside, swallowed after the goal was met, counts in its place.
          const spare = this.eaten.find(q => q.kind === e.kind && !q.counted);
          if (spare) spare.counted = true; else { g.got--; lost.push(e.kind); }
        }
      });
      ev.push({ type: 'ouch', id: it.id, size: h.size, shrank: h.size < was, coughed: out.map(e => e.id), kinds: [...new Set(lost)], lostGoals: lost.length });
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
    this.eaten.push(it);
    if (g && g.got < g.count) {
      g.got++;
      goal = true;
      it.counted = true;
      if (g.got === g.count) ev.push({ type: 'goal', kind: it.kind });
    }
    ev.push({ type: 'gulp', id: it.id, kind: it.kind, value, goal, combo: this.combo });
    if (h.size < MAX_SIZE) {
      h.xp += value;
      while (h.size < MAX_SIZE && h.xp >= needFor(h.size)) {
        h.xp -= needFor(h.size);
        h.size++;
        ev.push({ type: 'size', size: h.size });
      }
      if (h.size === MAX_SIZE) h.xp = 0;
    }
  }

  // The win's flourish: things near the hole that fit drop in one after another, nearest first.
  // Only for the eye: the level is already won and nothing more is counted.
  finale() {
    const h = this.hole;
    const near = this.items
      .filter(it => it.state === 'ground' && !KINDS[it.kind].hazard && it.r <= FIT * h.R && Math.hypot(it.x - h.x, it.z - h.z) < h.R * 3.6 + 1)
      .sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))
      .slice(0, 36);
    near.forEach((it, i) => { it.state = 'falling'; it.fallT = -0.25 - i * 0.04; it.ox = it.x - h.x; it.oz = it.z - h.z; });
    return near.length;
  }

  // The share of the way to the next size, 0 to 1.
  meter() {
    const h = this.hole;
    return h.size >= MAX_SIZE ? 1 : Math.min(1, h.xp / needFor(h.size));
  }

  // What is still wanted, for the lose card: [{ kind, left }].
  missing() {
    return this.goals.filter(g => g.got < g.count).map(g => ({ kind: g.kind, left: g.count - g.got }));
  }
}
