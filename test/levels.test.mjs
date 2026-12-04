// The 20 levels (js/levels.js): well formed, every one winnable by the automated player
// (js/bot.js) with time to spare, and harder as they go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LEVELS, KINDS, WORLDS, buildLevel } from '../js/levels.js';
import { sizeToFit, valueOf, needFor, need0For, MAX_SIZE } from '../js/logic.js';
import { playLevel } from '../js/bot.js';

const levels = LEVELS.map((_, n) => buildLevel(n));

test('20 levels in four scenes of five', () => {
  assert.equal(LEVELS.length, 20);
  const worlds = LEVELS.map(l => l.world);
  for (const w of Object.keys(WORLDS)) assert.equal(worlds.filter(x => x === w).length, 5, w);
});

test('every kind has a model', () => {
  // The shared models are in js/models.js, each world's in js/worlds/<world>-models.js.
  const files = ['models.js', ...readdirSync(new URL('../js/worlds/', import.meta.url)).filter(f => f.endsWith('-models.js')).map(f => `worlds/${f}`)];
  const src = files.map(f => readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8')).join('\n');
  // A world's file may build its models inside a function, so a model may sit deeper in.
  for (const kind of Object.keys(KINDS)) assert.match(src, new RegExp(`\\n {2,}${kind}: s =>`), kind);
});

test('every thing stands on its board, apart from the others, and every shape placed whole', () => {
  for (const lv of levels) {
    assert.equal(lv.dropped, 0, `level ${lv.n + 1} drops ${lv.drops}`);
    assert.ok(lv.short <= 3, `level ${lv.n + 1} could place ${lv.short} fewer random things than asked`);
    for (const it of lv.items) {
      const r = KINDS[it.kind].r;
      assert.ok(Math.abs(it.x) <= lv.w / 2 - r && Math.abs(it.z) <= lv.d / 2 - r, `level ${lv.n + 1} ${it.kind} off the board`);
    }
  }
});

test('every goal can be met: enough of each kind, and enough to grow on for the biggest', () => {
  for (const lv of levels) {
    for (const g of lv.goals) {
      const have = lv.items.filter(i => i.kind === g.kind).length;
      assert.ok(have >= g.count, `level ${lv.n + 1}: ${have} ${g.kind} for a goal of ${g.count}`);
      assert.ok(sizeToFit(g.kind) <= MAX_SIZE);
    }
    const need = Math.max(...lv.goals.map(g => sizeToFit(g.kind)));
    let xpNeed = 0;
    // The board's own growth steps (need0For: a bigger board asks more of each size).
    for (let s = 1; s < need; s++) xpNeed += needFor(s, need0For(lv.items));
    // Only what the hole takes before it reaches that size counts, as in tools/difficulty.mjs: a
    // thing that needs the size (or a bigger one) cannot help it get there.
    const xp = lv.items.reduce((a, i) => a + (KINDS[i.kind].hazard || KINDS[i.kind].pickup || sizeToFit(i.kind) >= need ? 0 : valueOf(i.kind)), 0);
    assert.ok(xp >= xpNeed * 1.4, `level ${lv.n + 1}: ${xp} to grow on for ${xpNeed.toFixed(0)} needed`);
  }
});

const sharp = LEVELS.map((_, n) => playLevel(n, { style: 'sharp' }));
const casual = LEVELS.map((_, n) => [1, 2, 3].map(seed => playLevel(n, { style: 'casual', seed })));
// The clock a run took: the time it played, or more when prickle balls took seconds off the clock
// (as tools/difficulty.mjs counts it), so a sting can never hide in the bands below.
const took = r => Math.max(r.time, r.used);

test('the sharp automated player wins every level with time to spare', () => {
  for (const r of sharp) {
    assert.ok(r.won, `level ${r.level} lost: ${JSON.stringify(r.missing)}`);
    assert.ok(took(r) <= r.clock * 0.75, `level ${r.level}: ${took(r)}s of ${r.clock}s`);
  }
});

test('the casual automated player wins most runs, and at least two of three on every level', () => {
  const wins = casual.flat().filter(r => r.won).length;
  assert.ok(wins >= 48, `${wins} of 60 casual runs won`);
  for (const runs of casual) assert.ok(runs.filter(r => r.won).length >= 2, `level ${runs[0].level}: ${runs.filter(r => r.won).length} casual wins`);
});

test('difficulty rises: each scene asks more of the player than the one before', () => {
  // The share of the clock the casual player needs (the middle of its three runs: the clocks are
  // set from it), how long the sharp player plays, and the prickle balls, by scene.
  const order = ['park', 'toys', 'beach', 'farm'];
  const levelsOf = w => LEVELS.map((l, n) => n).filter(n => LEVELS[n].world === w);
  const mid = n => [...casual[n].map(took)].sort((a, b) => a - b)[1] / LEVELS[n].time;
  const share = order.map(w => levelsOf(w).reduce((a, n) => a + mid(n), 0) / 5);
  const time = order.map(w => levelsOf(w).reduce((a, n) => a + sharp[n].time, 0) / 5);
  const hazards = order.map(w => levels.filter(l => l.world === w).reduce((a, l) => a + l.items.filter(i => KINDS[i.kind].hazard).length, 0));
  for (let k = 1; k < 4; k++) {
    assert.ok(share[k] > share[k - 1], `share ${share.map(p => p.toFixed(2))}`);
    assert.ok(time[k] > time[k - 1], `time ${time.map(p => p.toFixed(1))}`);
    assert.ok(hazards[k] > hazards[k - 1], `prickle balls ${hazards}`);
  }
  assert.ok(mid(19) > mid(0) + 0.2, `level 20 asks ${mid(19).toFixed(2)} of its clock, level 1 ${mid(0).toFixed(2)}`);
});
