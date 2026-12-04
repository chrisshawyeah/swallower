// The rules (js/logic.js): what the hole can swallow, how it grows, the clock, prickle balls,
// pickups, winning and losing.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Game, radiusOf, sizeToFit, valueOf, FIT, STAR3, STAR2, starsFor, CLOCK_ADD, BIG_GULP, MAX_SIZE, EDGE, speedFor, shareOf, SCREENS_A_SECOND, STING_COST } from '../js/logic.js';

// A game on level 1 with its board emptied, to place things by hand, and one goal: 10 apples (so
// these rules do not hang on how level 1 is laid out).
function bare(n = 0) {
  const g = new Game(n);
  for (const it of g.items) it.state = 'gone';
  g.goals = [{ kind: 'apple', count: 10, got: 0 }];
  g.goalKinds = new Set(['apple']);
  // One cupcake far off in a corner, so the hole never finds the board bare (it would grow).
  put(g, 'cupcake', -g.w / 2 + 0.4, -g.d / 2 + 0.4);
  return g;
}
function put(g, kind, x, z) {
  const it = { id: g.items.length, kind, x, z, rot: 0, tint: -1, r: KINDS_R[kind], home: [x, z], state: 'ground', fallT: 0, ox: 0, oz: 0, wobble: 0, pull: 0 };
  g.items.push(it);
  return it;
}
import { KINDS, LEVELS, buildLevel, MAX_WALKERS } from '../js/levels.js';
import { Driver } from '../js/bot.js';
const KINDS_R = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.r]));
const run = (g, secs, x = 0, z = 0) => { const ev = []; for (let t = 0; t < secs; t += 1 / 60) { g.input(x, z); ev.push(...g.step(1 / 60)); } return ev; };

test('each size is 20% wider, and the sizes that take the showpieces', () => {
  assert.equal(radiusOf(1), 0.3);
  assert.ok(Math.abs(radiusOf(2) / radiusOf(1) - 1.2) < 1e-9);
  assert.equal(sizeToFit('apple'), 1);
  assert.equal(sizeToFit('bench'), 6);
  assert.equal(sizeToFit('cart'), 10);
  assert.equal(sizeToFit('bed'), 11);
  assert.equal(sizeToFit('hut'), 10);
  assert.equal(sizeToFit('barn'), 12);
  for (const kind of Object.keys(KINDS)) assert.ok(sizeToFit(kind) <= MAX_SIZE, `${kind} fits some size`);
});

test('a thing that fits falls in once its middle is over the hole, and counts at once', () => {
  const g = bare();
  const h = g.hole;
  const apple = put(g, 'apple', h.x + h.R + 0.5, h.z); // beside the hole, out of reach
  run(g, 0.2);
  assert.equal(apple.state, 'ground');
  apple.x = h.x + 0.1;
  const ev = run(g, 1 / 60);
  assert.equal(apple.state, 'falling');
  assert.ok(ev.some(e => e.type === 'gulp' && e.kind === 'apple' && e.value === valueOf('apple')));
  assert.equal(g.goals[0].got, 1);
  run(g, 1);
  assert.equal(apple.state, 'gone');
});

test('near the rim a thing is drawn in; a prickle ball stands still, even with the hole beside it', () => {
  const g = bare();
  const h = g.hole;
  const apple = put(g, 'apple', h.x + h.R + 0.05, h.z);
  run(g, 1);
  assert.notEqual(apple.state, 'ground');
  const g2 = bare();
  g2.started = true;
  const ball = put(g2, 'grump', g2.hole.x + g2.hole.R + 0.9, g2.hole.z);
  run(g2, 1);
  run(g2, 1, -1, 0);
  assert.equal(ball.state, 'ground');
  assert.deepEqual([ball.x, ball.z], ball.home);
});

test('the prickle balls on a level never move', () => {
  const g = new Game(6);
  const balls = g.items.filter(it => it.kind === 'grump');
  assert.ok(balls.length);
  const was = balls.map(b => [b.x, b.z]);
  run(g, 2, 1, -1);
  balls.forEach((b, i) => assert.deepEqual([b.x, b.z], was[i], `ball ${b.id} moved`));
});

test('a thing too big rocks on the rim and the screen hears which size takes it', () => {
  const g = bare();
  const h = g.hole;
  const bench = put(g, 'bench', h.x, h.z);
  const ev = run(g, 0.5);
  assert.equal(bench.state, 'ground');
  const big = ev.find(e => e.type === 'tooBig');
  assert.ok(big);
  assert.equal(big.size, sizeToFit('bench'));
  assert.ok(bench.wobble > 0);
});

test('a thing the new size takes is not called too big while the mouth eases wider', () => {
  const g = bare();
  const h = g.hole;
  h.size = sizeToFit('hut'); h.R = radiusOf(h.size - 1); // just grew: the mouth is still the old width
  put(g, 'hut', h.x, h.z);
  const ev = run(g, 1 / 60);
  assert.ok(!ev.some(e => e.type === 'tooBig'));
});

test('a thing a Gobble Star takes is not called too big while the mouth eases wider', () => {
  const g = bare();
  const h = g.hole;
  h.size = sizeToFit('cart') - 1; h.R = radiusOf(h.size); h.gulpT = 6; // just took a Gobble Star: the mouth is still its plain width
  put(g, 'cart', h.x, h.z);
  assert.ok(sizeToFit('cart') > h.size && KINDS.cart.r <= FIT * g.targetR());
  const ev = run(g, 1 / 60);
  assert.ok(!ev.some(e => e.type === 'tooBig'));
});

test('swallowing a size worth grows the hole a size, and its mouth eases wider', () => {
  const g = bare();
  const h = g.hole;
  const need = Math.ceil(g.needAt(1));
  for (let k = 0; k < need; k++) put(g, 'apple', h.x + (k % 3) * 0.05, h.z);
  const ev = run(g, 0.1);
  assert.ok(ev.some(e => e.type === 'size' && e.size === 2));
  assert.equal(h.size, 2);
  run(g, 1);
  assert.ok(Math.abs(h.R - radiusOf(2)) < 0.01);
});

test('the clock starts at the first move and stops while paused', () => {
  const g = bare();
  run(g, 1);
  assert.equal(g.timeLeft, g.time);
  run(g, 1, 1, 0);
  assert.ok(Math.abs(g.timeLeft - (g.time - 1)) < 0.05);
  g.paused = true;
  run(g, 2, 1, 0);
  assert.ok(Math.abs(g.timeLeft - (g.time - 1)) < 0.05);
});

test('a finger too slight to start the clock does not move the hole either, nor does one while paused', () => {
  const g = bare();
  const x0 = g.hole.x;
  run(g, 2, 0.05, 0);
  assert.equal(g.started, false);
  assert.equal(g.hole.x, x0);
  g.paused = true;
  g.input(1, 0);
  assert.equal(g.started, false);
  // ...and a push made while paused does not move the hole once play carries on.
  g.paused = false;
  g.step(1 / 60);
  assert.equal(g.hole.x, x0);
  assert.equal(g.hole.vx, 0);
});

test('the hole moves the way the finger says, at once, stops dead when it lets go, and is faster as it grows: 0.95 of the screen a second at every size', () => {
  // On the biggest board, with nothing on it and a goal not on it, so it never stops or grows.
  const g = new Game(19);
  for (const it of g.items) it.state = 'gone';
  g.goals = [{ kind: 'grump', count: 1, got: 0 }];
  const h = g.hole;
  const z0 = h.z;
  // Full speed from the first step, as Hole.io's hole (acceleration 99,999): no wind-up to feel.
  g.input(0, -1); g.step(1 / 60);
  assert.ok(h.z < z0);
  assert.ok(Math.abs(Math.hypot(h.vx, h.vz) - speedFor(h.R)) < 1e-9, `${Math.hypot(h.vx, h.vz)} of ${speedFor(h.R)}`);
  run(g, 0.1, 0, -1);
  const z1 = h.z;
  for (let k = 0; k < 15; k++) { g.input(0, -1); g.step(1 / 60); }
  const speed = (z1 - h.z) / 0.25;
  assert.ok(Math.abs(speed - speedFor(radiusOf(1))) < 0.15, `speed ${speed}`);
  // Let go and it stops on the next step, with no slide.
  const z2 = h.z;
  g.input(0, 0); g.step(1 / 60);
  assert.equal(h.vx, 0); assert.equal(h.vz, 0); assert.equal(h.z, z2);
  g.input(0, -1);
  // Each size is faster than the one before, and the camera's view widens with the hole so it
  // still crosses the same share of the screen each second.
  for (let s = 2; s <= MAX_SIZE; s++) {
    assert.ok(speedFor(radiusOf(s)) > speedFor(radiusOf(s - 1)));
    const screens = speedFor(radiusOf(s)) * shareOf(radiusOf(s)) / (2 * radiusOf(s));
    assert.ok(Math.abs(screens - SCREENS_A_SECOND) < 1e-9, `size ${s}: ${screens} screens a second`);
  }
  assert.ok(speedFor(radiusOf(MAX_SIZE)) > 3 * speedFor(radiusOf(1)), 'the biggest hole is over three times as fast as the smallest');
});

test('the hole stays on the board: its mouth hangs over an edge by at most 30% of its radius', () => {
  const g = bare();
  run(g, 10, 1, -1);
  assert.ok(g.hole.x <= g.w / 2 - g.hole.R * EDGE + 1e-9);
  assert.ok(g.hole.z >= -g.d / 2 + g.hole.R * EDGE - 1e-9);
  assert.ok(g.hole.x + g.hole.R - g.w / 2 <= 0.3 * g.hole.R, 'overhang');
});

test('at every size, and at the largest with a Gobble Star, the hole swallows a small thing in each corner of every board', () => {
  const small = Object.keys(KINDS).filter(k => !KINDS[k].hazard && !KINDS[k].pickup).sort((a, b) => KINDS[a].r - KINDS[b].r)[0];
  const cases = [];
  for (let n = 0; n < 20; n++) cases.push([n, MAX_SIZE, false], [n, MAX_SIZE, true]);
  for (let s = 1; s < MAX_SIZE; s++) cases.push([19, s, false]);
  for (const [n, size, gulp] of cases) {
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const g = new Game(n);
      for (const it of g.items) it.state = 'gone';
      const r = KINDS[small].r;
      const it = put(g, small, sx * (g.w / 2 - r), sz * (g.d / 2 - r));
      // A goal not on the board, so the level goes on.
      g.goals = [{ kind: 'grump', count: 1, got: 0 }];
      Object.assign(g.hole, { size, gulpT: gulp ? 100 : 0 });
      g.hole.R = g.targetR();
      g.time = g.timeLeft = 1000;
      run(g, 20, sx, sz);
      assert.notEqual(it.state, 'ground', `level ${n + 1} (${g.w}x${g.d}), size ${size}${gulp ? ' with a Gobble Star' : ''}: the ${small} in the ${sx},${sz} corner is left`);
    }
  }
});

test('the goal met, nothing later in the same step takes the win back', () => {
  const g = bare();
  const h = g.hole;
  Object.assign(h, { size: MAX_SIZE, R: radiusOf(MAX_SIZE) });
  const goal = g.goals[0];
  goal.got = goal.count - 1;
  for (const q of g.goals.slice(1)) q.got = q.count;
  // The last goal thing, then a prickle ball, both under the hole: one step swallows both.
  const last = put(g, goal.kind, h.x, h.z);
  put(g, 'grump', h.x, h.z);
  g.started = true;
  const ev = g.step(1 / 60);
  assert.notEqual(last.state, 'ground');
  assert.equal(goal.got, goal.count);
  assert.equal(g.status, 'won');
  assert.ok(!ev.some(e => e.type === 'ouch'));
});

test('what the hole can eat counts a Gobble Star', () => {
  const g = bare();
  const kind = Object.keys(KINDS).find(k => sizeToFit(k) === 2);
  assert.equal(g.canEat(kind), false);
  g.hole.gulpT = 3;
  assert.equal(g.canEat(kind), true);
  assert.equal(KINDS[kind].r <= FIT * radiusOf(1) * BIG_GULP, true);
});

test('a prickle ball takes five seconds off the clock and nothing else: no size, no meter, nothing spat out', () => {
  const g = bare();
  const h = g.hole;
  g.started = true;
  h.size = 3; h.R = radiusOf(3); h.xp = 2;
  g.need0 = 50; // four apples do not grow it
  for (let k = 0; k < 4; k++) put(g, 'apple', h.x, h.z);
  run(g, 0.1);
  const got = g.goals[0].got, swallowed = g.swallowed, xp = h.xp;
  assert.equal(got, 4);
  g.timeLeft = 30;
  put(g, 'grump', h.x, h.z);
  const ouch = run(g, 1 / 60).find(e => e.type === 'ouch');
  assert.equal(ouch.took, STING_COST);
  assert.ok(Math.abs(g.timeLeft - (30 - STING_COST - 1 / 60)) < 1e-6);
  assert.equal(h.size, 3);
  assert.equal(h.xp, xp);
  assert.equal(g.goals[0].got, got);
  assert.equal(g.swallowed, swallowed);
  assert.equal(g.items.filter(it => it.kind === 'apple' && it.state === 'ground').length, 0, 'nothing spat out');
  // It goes on swallowing at once.
  const apple = put(g, 'apple', h.x, h.z);
  run(g, 1 / 60);
  assert.notEqual(apple.state, 'ground');
});

test('a sting never leaves under five seconds on the clock, and costs nothing before the first move', () => {
  const g = bare();
  const h = g.hole;
  g.started = true;
  g.timeLeft = 7;
  put(g, 'grump', h.x, h.z);
  // The step's own sixtieth of a second goes first: the sting takes what is left above five.
  assert.ok(Math.abs(run(g, 1 / 60).find(e => e.type === 'ouch').took - (2 - 1 / 60)) < 1e-9);
  assert.ok(Math.abs(g.timeLeft - 5) < 1e-9);
  g.timeLeft = 4;
  put(g, 'grump', h.x, h.z);
  assert.equal(run(g, 1 / 60).find(e => e.type === 'ouch').took, 0);
  assert.ok(g.timeLeft > 3.9);
  const g2 = bare();
  put(g2, 'grump', g2.hole.x, g2.hole.z);
  assert.equal(run(g2, 1 / 60).find(e => e.type === 'ouch').took, 0);
  assert.equal(g2.timeLeft, g2.time);
});

test('only food counts as swallowed and in a streak: not a pickup, not a prickle ball', () => {
  const g = bare();
  const h = g.hole;
  g.started = true;
  put(g, 'magnet', h.x, h.z);
  for (let k = 0; k < 5; k++) put(g, 'apple', h.x, h.z);
  const ev = run(g, 0.1);
  assert.equal(g.swallowed, 5);
  assert.deepEqual(ev.filter(e => e.type === 'gulp').map(e => e.combo).sort((a, b) => a - b), [1, 2, 3, 4, 5]);
  put(g, 'grump', h.x, h.z);
  const ev2 = run(g, 1 / 60);
  assert.ok(ev2.some(e => e.type === 'ouch'));
  assert.ok(!ev2.some(e => e.type === 'gulp'));
  assert.equal(g.swallowed, 5);
});

test('the automated player counts a swallow only when the count goes up', () => {
  const g = new Game(5);
  const drv = new Driver(g);
  g.swallowed = 3; g.t = 1;
  drv.steer(1 / 30);
  assert.equal(drv.ateAt, 1);
  g.swallowed = 1; g.t = 5; // the count went down (a new game, say): no swallow
  drv.steer(1 / 30);
  assert.equal(drv.ateAt, 1);
  g.swallowed = 2; g.t = 6;
  drv.steer(1 / 30);
  assert.equal(drv.ateAt, 6);
});

test('a hole with nothing left it can swallow grows by itself, so no level is left unwinnable', () => {
  const g = bare();
  g.started = true;
  for (const it of g.items) it.state = 'gone';
  g.goals = [{ kind: 'bench', count: 1, got: 0 }];
  put(g, 'bench', g.hole.x + 3, g.hole.z - 3);
  const ev = run(g, 3.5);
  assert.ok(ev.some(e => e.type === 'size' && e.starving));
  assert.ok(g.hole.size >= sizeToFit('bench'));
});

test('a pickup left on the board is no food: the hole still starves and grows', () => {
  const g = bare();
  g.started = true;
  for (const it of g.items) it.state = 'gone';
  g.goals = [{ kind: 'bench', count: 1, got: 0 }];
  put(g, 'bench', g.hole.x + 3, g.hole.z - 3);
  put(g, 'magnet', g.hole.x - 3, g.hole.z + 3);
  const ev = run(g, 1);
  assert.ok(ev.some(e => e.type === 'size' && e.starving));
});

test('pickups: a clock adds time, a Gobble Star widens the hole, a magnet pulls things in', () => {
  const g = bare();
  const h = g.hole;
  g.started = true;
  put(g, 'clock', h.x, h.z);
  const before = g.timeLeft;
  run(g, 1 / 60);
  assert.ok(g.timeLeft > before + CLOCK_ADD - 0.1);
  put(g, 'gulp', h.x, h.z);
  run(g, 1);
  assert.ok(h.R > radiusOf(1) * (BIG_GULP - 0.05));
  run(g, 7);
  assert.ok(Math.abs(h.R - radiusOf(1)) < 0.01);
  put(g, 'magnet', h.x, h.z);
  run(g, 1 / 60);
  const far = put(g, 'apple', h.x + h.R * 2.2, h.z);
  run(g, 1);
  assert.notEqual(far.state, 'ground');
});

test('a level is won when every goal is met, with stars for the clock left', () => {
  const g = bare();
  const h = g.hole;
  g.started = true;
  const need = g.goals[0].count;
  for (let k = 0; k < need; k++) put(g, 'apple', h.x, h.z);
  const ev = run(g, 0.1);
  const win = ev.find(e => e.type === 'won');
  assert.ok(win);
  assert.equal(g.status, 'won');
  assert.equal(win.stars, 3);
  assert.equal(starsFor(STAR3 * 100, 100), 3);
  assert.equal(starsFor(STAR3 * 100 - 1, 100), 2);
  assert.equal(starsFor(STAR2 * 100, 100), 2);
  assert.equal(starsFor(STAR2 * 100 - 1, 100), 1);
});

test('a level is lost when the clock runs out', () => {
  const g = bare();
  g.timeLeft = 0.5;
  const ev = run(g, 1, 1, 0);
  assert.ok(ev.some(e => e.type === 'lost'));
  assert.equal(g.status, 'lost');
  assert.deepEqual(g.missing(), [{ kind: 'apple', left: g.goals[0].count }]);
});

test('the win flourish drops nearby things in without counting them', () => {
  const g = new Game(0);
  // A few apples beside the hole, whatever level 1's layout puts near it.
  for (let k = 0; k < 3; k++) put(g, 'apple', g.hole.x + 0.4 * (k - 1), g.hole.z - 0.8);
  g.status = 'won';
  const before = g.goals[0].got, swallowed = g.swallowed;
  const n = g.finale();
  assert.ok(n > 0);
  for (let k = 0; k < 120; k++) g.step(1 / 60);
  assert.equal(g.goals[0].got, before);
  assert.equal(g.swallowed, swallowed);
  assert.ok(g.items.filter(i => i.state === 'gone').length >= n);
  assert.ok(FIT < 1);
});

test("the opening card says what a prickle ball does now: seconds off the clock, not a smaller hole", () => {
  const src = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  const hint = src.split('\n').find(l => l.includes("img('grump')"));
  assert.ok(hint, 'a hint for the prickle balls');
  assert.match(hint, /\$\{STING_COST\} seconds/);
  assert.doesNotMatch(hint, /shrink|spit|roll/i);
  assert.equal(STING_COST, 5);
});

test('a thing drawn toward the hole carries what stands on it, so nothing is left up in the air', () => {
  const g = bare();
  const h = g.hole, R = radiusOf(h.size);
  const base = put(g, 'apple', h.x + R + KINDS_R.apple * 0.5, h.z);
  const top = put(g, 'apple', base.x, base.z);
  top.on = base.id; base.above = top.id;
  const x0 = base.x;
  g.step(1 / 60);
  assert.ok(base.x < x0, 'the base is drawn in');
  assert.equal(top.x, base.x);
  assert.equal(top.z, base.z);
  // The top one stays in the grid where it now stands: once the base is gone the hole finds it.
  for (let k = 0; k < 120 && top.state === 'ground'; k++) g.step(1 / 60);
  assert.notEqual(top.state, 'ground');
});

// Things that walk (js/levels.js walkers(), js/logic.js walk()).
const walkersOf = lv => lv.items.filter(it => it.walk);
// Every thing on the ground is in the grid's cell where it stands, and in no other.
function gridExact(g) {
  const want = new Map();
  g.items.forEach((it, i) => { if (it.state === 'ground') want.set(i, g.cellAt(it.x, it.z)); });
  for (const [i, c] of want) {
    assert.equal(g.cellOf[i], c, `${g.items[i].kind} ${i} at ${g.items[i].x.toFixed(2)},${g.items[i].z.toFixed(2)}`);
    assert.ok(g.cells[c].includes(i), `${g.items[i].kind} ${i} not in its cell`);
  }
  g.cells.forEach((cell, c) => { for (const i of cell) if (want.has(i)) assert.equal(want.get(i), c, `${i} also in cell ${c}`); });
}

test('things walk only on levels 8-20, at most 30 a level, never one in a stack, legs on the board, the same each time', () => {
  for (let n = 0; n < LEVELS.length; n++) {
    const lv = buildLevel(n), walkers = walkersOf(lv);
    if (n < 7) { assert.equal(walkers.length, 0, `level ${n + 1}`); continue; }
    assert.ok(walkers.length >= 3 && walkers.length <= MAX_WALKERS && MAX_WALKERS === 30, `level ${n + 1}: ${walkers.length} walk`);
    for (const it of walkers) {
      assert.ok(KINDS[it.kind].walk, it.kind);
      assert.ok(it.on == null && it.above == null, `a ${it.kind} in a stack walks on level ${n + 1}`);
      const { a, len, v } = it.walk, r = KINDS[it.kind].r;
      assert.ok(len >= 1.5 && len <= 6 && v >= 0.5 && v <= 1.5, JSON.stringify(it.walk));
      for (const s of [0, len]) {
        const x = it.x + Math.cos(a) * s, z = it.z + Math.sin(a) * s;
        assert.ok(Math.abs(x) <= lv.w / 2 - r && Math.abs(z) <= lv.d / 2 - r, `level ${n + 1}: a ${it.kind}'s leg leaves the board`);
      }
    }
    // Built again, the same things walk the same way (the level's own seeded rng).
    assert.deepEqual(walkersOf(buildLevel(n)).map(it => [it.id, it.walk, it.rot]), walkers.map(it => [it.id, it.walk, it.rot]));
  }
});

test('a walker goes back and forth on the board by the clock, and the grid follows it exactly', () => {
  const g = new Game(LEVELS.length - 1);
  const walkers = g.walkers.map(i => g.items[i]);
  assert.ok(walkers.length > 0);
  const far = new Map(walkers.map(it => [it, 0]));
  for (let f = 1; f <= 360; f++) {
    g.step(1 / 60);
    for (const it of walkers) {
      far.set(it, Math.max(far.get(it), Math.hypot(it.x - it.home[0], it.z - it.home[1])));
      assert.ok(Math.abs(it.x) <= g.w / 2 - it.r && Math.abs(it.z) <= g.d / 2 - it.r, `a ${it.kind} off the board`);
    }
    if (f % 30 === 0) gridExact(g);
  }
  // Six seconds at 0.5 m/s or more: every one has gone a good way along its leg.
  for (const [it, d] of far) assert.ok(d > 1.2, `a ${it.kind} went ${d.toFixed(2)} m`);
  // Where a walker is follows the clock alone: a second game at the same time has it in the same place.
  const g2 = new Game(LEVELS.length - 1);
  for (let f = 0; f < 120; f++) g2.step(1 / 20);
  for (const i of g.walkers) assert.ok(Math.abs(g2.items[i].x - g.items[i].x) < 1e-6 && Math.abs(g2.items[i].z - g.items[i].z) < 1e-6);
});

test('a walker drawn toward the hole, or rocking on its rim, stops walking for good', () => {
  const g = new Game(LEVELS.length - 1);
  const h = g.hole;
  const small = g.walkers.map(i => g.items[i]).find(it => it.r <= FIT * radiusOf(h.size) && Math.hypot(it.x - h.x, it.z - h.z) > 4);
  const big = g.walkers.map(i => g.items[i]).find(it => it.r > FIT * radiusOf(h.size) * 1.2 && Math.hypot(it.x - h.x, it.z - h.z) > 4 && Math.hypot(it.x - small?.x, it.z - small?.z) > 4);
  assert.ok(small && big, 'a walker the hole takes and one it does not');
  // The hole set down beside the small one, inside its pull, not over it.
  g.step(1 / 60);
  h.x = small.x + h.R + small.r * 0.3; h.z = small.z;
  g.step(1 / 60);
  assert.equal(small.pull, 1, 'drawn in');
  // Taken away at once: the walker stays where it was left, and walks no more.
  h.x = big.x + h.R + big.r * 0.2; h.z = big.z;
  g.step(1 / 60);
  assert.ok(big.wobble > 0, 'rocking');
  const was = [small.x, small.z];
  [h.x, h.z] = g.lv.start;
  for (let f = 0; f < 180; f++) g.step(1 / 60);
  assert.deepEqual([small.x, small.z], was);
  assert.ok(small.stopped && big.stopped);
  assert.ok(!g.walkers.includes(small.id) && !g.walkers.includes(big.id));
  gridExact(g);
});
