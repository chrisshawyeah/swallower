// The rules' grid (js/logic.js) on a board of thousands: looking only at the cells around the hole
// plays exactly as looking at every thing on the board did. Its own file, as a bench board adds a
// stand-in crumb to KINDS (js/bench.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { benchGame } from '../js/bench.js';
import { Driver } from '../js/bot.js';
import { radiusOf } from '../js/logic.js';

// Plays `secs` of a bench board with the automated player; `whole` makes the grid one cell, so
// every step looks at every thing, as the rules did before the grid.
function play(style, whole, secs = 40, magnet = false) {
  const g = benchGame(3000, { seed: 11 });
  if (whole) { g.gridCell = 1000; g.regrid(); }
  // The hole, grown to size 9, set down on the board's magnet: in its first step the crumbs after
  // the magnet in `items`, up to 2.8 radii off, feel its pull at once.
  if (magnet) {
    const m = g.items.find(it => it.kind === 'magnet');
    Object.assign(g.hole, { x: m.x, z: m.z, size: 9, R: radiusOf(9) });
  }
  const drv = new Driver(g, { style });
  const ev = [];
  while (g.status === 'play' && g.t < secs) {
    g.input(...drv.steer(1 / 30));
    ev.push(...g.step(1 / 30));
  }
  return { ev, status: g.status, hole: g.hole, things: g.items.map(it => [it.state, it.x, it.z, it.pull, it.wobble]) };
}

for (const style of ['sharp', 'casual']) {
  test(`a ${style} game on a 3,000-thing board is the same with the grid as with every thing looked at`, () => {
    const a = play(style, false), b = play(style, true);
    assert.ok(a.ev.filter(e => e.type === 'gulp').length > 100);
    assert.deepEqual(a, b);
  });
}

test('a magnet swallowed in a step reaches the things after it in the same step, grid or not', () => {
  const a = play('sharp', false, 3, true), b = play('sharp', true, 3, true);
  assert.ok(a.ev.some(e => e.type === 'pickup' && e.kind === 'magnet'));
  assert.deepEqual(a, b);
});

test('things pushed onto the board after the start are found by the grid', () => {
  const g = benchGame(500, { seed: 3 });
  const h = g.hole, crumb = g.items[g.items.length - 1];
  g.items.push({ ...crumb, id: g.items.length, x: h.x + 0.05, z: h.z, home: [h.x + 0.05, h.z] });
  g.input(0, 0);
  const ev = g.step(1 / 60);
  assert.ok(ev.some(e => e.type === 'gulp' && e.id === g.items.length - 1));
});
