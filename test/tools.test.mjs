// The repo's own tools (tools/*.mjs) that change files or measure the levels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LEVELS, KINDS, buildLevel } from '../js/levels.js';
import { sizeToFit, valueOf, needFor, need0For } from '../js/logic.js';

// tools/apply-clocks.mjs run on a copy of js/levels.js and the world files, so the real ones are
// never touched.
async function applyClocks(input) {
  const dir = mkdtempSync(join(tmpdir(), 'swallower-clocks-'));
  try {
    mkdirSync(join(dir, 'tools')); mkdirSync(join(dir, 'js/worlds'), { recursive: true });
    copyFileSync(new URL('../tools/apply-clocks.mjs', import.meta.url), join(dir, 'tools/apply-clocks.mjs'));
    copyFileSync(new URL('../js/levels.js', import.meta.url), join(dir, 'js/levels.js'));
    for (const w of ['park', 'toys', 'beach', 'farm']) copyFileSync(new URL(`../js/worlds/${w}.js`, import.meta.url), join(dir, `js/worlds/${w}.js`));
    const run = spawnSync(process.execPath, [join(dir, 'tools/apply-clocks.mjs')], { input, encoding: 'utf8' });
    const { LEVELS: after } = await import(pathToFileURL(join(dir, 'js/levels.js')).href);
    return { status: run.status, clocks: after.map(l => l.time) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
// tools/difficulty.mjs's rows, as JSON (it prints its --suggest lines after them).
const difficulty = (...flags) => {
  const run = spawnSync(process.execPath, [new URL('../tools/difficulty.mjs', import.meta.url).pathname, '--json', ...flags], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout.slice(0, run.stdout.indexOf('\n]') + 2));
};

test('difficulty.mjs scores its table on each level\'s own clock, with --suggest too, and times only the casual runs that won', () => {
  const plain = difficulty(), suggest = difficulty('--suggest');
  const verdicts = rows => rows.map(r => [r.level, r.sharpWon, r.sharpTime, r.casualWon, r.casualStars, r.casualTime]);
  assert.deepEqual(verdicts(suggest), verdicts(plain));
  for (const r of plain) {
    const won = r.casualTimes.filter((_, i) => r.casualStars[i] !== '0');
    assert.equal(r.casualWon, won.length, `level ${r.level}`);
    if (won.length) assert.equal(r.casualTime, +(won.reduce((a, t) => a + t, 0) / won.length).toFixed(1), `level ${r.level}`);
  }
  // Growth room counts only what the hole takes before the size the biggest goal needs.
  const lv20 = buildLevel(19), need = Math.max(...lv20.goals.map(g => sizeToFit(g.kind)));
  let xpNeed = 0; for (let s = 1; s < need; s++) xpNeed += needFor(s, need0For(lv20.items));
  const helps = lv20.items.filter(i => !KINDS[i.kind].hazard && !KINDS[i.kind].pickup && sizeToFit(i.kind) < need).reduce((a, i) => a + valueOf(i.kind), 0);
  assert.equal(plain[19].growthRoom, +(helps / xpNeed).toFixed(2));
  assert.ok(lv20.items.some(i => sizeToFit(i.kind) >= need && !KINDS[i.kind].hazard && valueOf(i.kind) > 0), 'level 20 has things that do not count');
});

const line = (level, clock) => `level ${level}: sharp 10s, casual 20s -> clock ${clock}s (casual uses 0.50)`;

test('apply-clocks puts each clock on the level its line names, and refuses empty or partial input', async () => {
  const now = LEVELS.map(l => l.time);
  // Every level, listed backwards: each still gets its own.
  const all = LEVELS.map((_, i) => line(i + 1, 100 + i)).reverse().join('\n');
  const full = await applyClocks(all);
  assert.equal(full.status, 0);
  assert.deepEqual(full.clocks, LEVELS.map((_, i) => 100 + i));
  // Nothing to read (difficulty.mjs without --suggest), or only one level's line: it fails and
  // changes nothing.
  for (const input of ['lvl world board ...\n', line(LEVELS.length, 99)]) {
    const r = await applyClocks(input);
    assert.notEqual(r.status, 0, `fails on ${JSON.stringify(input)}`);
    assert.deepEqual(r.clocks, now);
  }
});
