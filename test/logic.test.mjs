// The rules (js/logic.js): what the hole can swallow, how it grows, the clock, prickle balls,
// pickups, winning and losing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, radiusOf, sizeToFit, valueOf, needFor, FIT, STAR3, STAR2, starsFor, CLOCK_ADD, BIG_GULP, MAX_SIZE } from '../js/logic.js';

// A game on level 1 with its board emptied, to place things by hand.
function bare(n = 0) {
  const g = new Game(n);
  for (const it of g.items) it.state = 'gone';
  return g;
}
function put(g, kind, x, z) {
  const it = { id: g.items.length, kind, x, z, rot: 0, tint: -1, r: KINDS_R[kind], home: [x, z], state: 'ground', fallT: 0, ox: 0, oz: 0, wobble: 0, pull: 0 };
  g.items.push(it);
  return it;
}
import { KINDS } from '../js/levels.js';
const KINDS_R = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.r]));
const run = (g, secs, x = 0, z = 0) => { const ev = []; for (let t = 0; t < secs; t += 1 / 60) { g.input(x, z); ev.push(...g.step(1 / 60)); } return ev; };

test('each size is 20% wider, and the sizes that take the showpieces', () => {
  assert.equal(radiusOf(1), 0.5);
  assert.ok(Math.abs(radiusOf(2) / radiusOf(1) - 1.2) < 1e-9);
  assert.equal(sizeToFit('apple'), 1);
  assert.equal(sizeToFit('bench'), 4);
  assert.equal(sizeToFit('cart'), 7);
  assert.equal(sizeToFit('bed'), 8);
  assert.equal(sizeToFit('hut'), 7);
  assert.equal(sizeToFit('barn'), 9);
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

test('near the rim a thing is drawn in; a prickle ball is not', () => {
  const g = bare();
  const h = g.hole;
  const apple = put(g, 'apple', h.x + h.R + 0.05, h.z);
  run(g, 1);
  assert.notEqual(apple.state, 'ground');
  const g2 = bare();
  // It rolls round its spot 0.45 away, so at times it passes within the rim's pull.
  const ball = put(g2, 'grump', g2.hole.x + g2.hole.R + 0.6, g2.hole.z);
  const ev = run(g2, 0.3);
  assert.equal(ev.filter(e => e.type === 'ouch').length, 0);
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

test('swallowing a size worth grows the hole a size, and its mouth eases wider', () => {
  const g = bare();
  const h = g.hole;
  const need = Math.ceil(needFor(1));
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

test('the hole moves the way the finger says, about 2.5 hole widths a second when small', () => {
  const g = bare();
  const x0 = g.hole.x;
  run(g, 0.5, 1, 0);
  const x1 = g.hole.x;
  run(g, 0.5, 1, 0);
  const speed = (g.hole.x - x1) / 0.5;
  assert.ok(g.hole.x > x0);
  assert.ok(speed / (2 * g.hole.R) > 2 && speed / (2 * g.hole.R) < 3, `speed ${speed}`);
});

test('the hole stays on the board', () => {
  const g = bare();
  run(g, 10, 1, -1);
  assert.ok(g.hole.x <= g.w / 2 - g.hole.R + 1e-9);
  assert.ok(g.hole.z >= -g.d / 2 + g.hole.R - 1e-9);
});

test('a prickle ball shrinks the hole a size and slows it', () => {
  const g = bare();
  const h = g.hole;
  h.size = 3; h.R = radiusOf(3); h.xp = 2;
  const ball = put(g, 'grump', h.x, h.z);
  ball.home = [h.x - Math.cos(ball.id * 1.7) * 0.45, h.z - Math.sin(ball.id * 1.7) * 0.45];
  const ev = run(g, 0.1);
  assert.ok(ev.some(e => e.type === 'ouch'));
  assert.equal(h.size, 2);
  assert.equal(h.xp, 0);
  assert.ok(h.stunT > 0);
});

test('pickups: a clock adds time, a Big Gulp widens the hole, a magnet pulls things in', () => {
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
