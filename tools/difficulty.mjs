// Plays every level with the automated player (js/bot.js), sharp and casual, and prints how each
// went: won or not, the time it took against the clock, the size it reached and how far it went.
//   node tools/difficulty.mjs          a table
//   node tools/difficulty.mjs --json   the same as JSON (the README's table comes from it)
//   node tools/difficulty.mjs --suggest  also the clock each level would need for its target margin
//   node tools/difficulty.mjs --levels 16-20  only those levels (apply-clocks.mjs wants all 20)
import { LEVELS, buildLevel } from '../js/levels.js';
import { playLevel } from '../js/bot.js';
import { sizeToFit, valueOf, needFor, need0For } from '../js/logic.js';
import { KINDS } from '../js/levels.js';

const suggest = process.argv.includes('--suggest');
const only = process.argv[process.argv.indexOf('--levels') + 1]?.match(/^(\d+)-(\d+)$/);
const [first, last] = process.argv.includes('--levels') && only ? [only[1] - 1, +only[2]] : [0, LEVELS.length];
const rows = [], long = [];
for (let n = first; n < Math.min(last, LEVELS.length); n++) {
  const lv = buildLevel(n);
  // The table is played on the level's own clock. With --suggest the players also play with all the
  // time they need, to measure how long each level takes.
  const sharp = playLevel(n, { style: 'sharp' });
  const casual = [1, 2, 3].map(seed => playLevel(n, { style: 'casual', seed }));
  if (suggest) long.push({ sharp: playLevel(n, { style: 'sharp', clock: 600 }), casual: [1, 2, 3].map(seed => playLevel(n, { style: 'casual', seed, clock: 600 })) });
  // A lost run stops when the clock does, so the casual time is of the runs that won.
  const won = casual.filter(c => c.won), wonTime = won.reduce((a, c) => a + c.time, 0) / won.length;
  const need = Math.max(...lv.goals.map(g => sizeToFit(g.kind)));
  // Growth on the board against growth the biggest goal needs: under about 1.4 the player must
  // swallow nearly everything. Only what the hole takes before that size counts: a thing that needs
  // the size (or a bigger one) cannot help it get there.
  const xp = lv.items.reduce((a, i) => a + (KINDS[i.kind].hazard || KINDS[i.kind].pickup || sizeToFit(i.kind) >= need ? 0 : valueOf(i.kind)), 0);
  let xpNeed = 0; for (let s = 1; s < need; s++) xpNeed += needFor(s, need0For(lv.items));
  rows.push({
    level: n + 1, world: lv.world, board: `${lv.w}x${lv.d}`, things: lv.items.length,
    hazards: lv.items.filter(i => i.kind === 'grump').length, dropped: lv.dropped, short: lv.short,
    goals: lv.goals.map(g => `${g.count} ${g.kind}`).join(' + '), sizeNeeded: need, clock: lv.time, growthRoom: xpNeed ? +(xp / xpNeed).toFixed(2) : null,
    sharpWon: sharp.won, sharpTime: sharp.time, sharpSize: sharp.maxSize, travel: sharp.travel,
    pace: +(sharp.time / lv.time).toFixed(2), casualTimes: casual.map(c => c.time),
    casualWon: won.length, casualTime: won.length ? +wonTime.toFixed(1) : null,
    casualPace: won.length ? +(wonTime / lv.time).toFixed(2) : null,
    casualStars: casual.map(c => c.stars).join(''),
  });
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else {
  console.log('lvl world board  things haz drop short size room clock | sharp  time pace size travel | casual won time pace stars | goals');
  for (const r of rows) {
    console.log(`${String(r.level).padStart(3)} ${r.world.padEnd(5)} ${r.board.padEnd(6)} ${String(r.things).padStart(5)} ${String(r.hazards).padStart(3)} ${String(r.dropped).padStart(4)} ${String(r.short).padStart(5)} ${String(r.sizeNeeded).padStart(4)} ${String(r.growthRoom ?? '-').padStart(4)} ${String(r.clock).padStart(5)} | ${r.sharpWon ? 'won ' : 'LOST'} ${String(r.sharpTime).padStart(5)} ${r.pace.toFixed(2)} ${String(r.sharpSize).padStart(4)} ${String(r.travel).padStart(6)} | ${r.casualWon}/3 ${String(r.casualTime ?? '-').padStart(5)} ${r.casualPace?.toFixed(2) ?? '   -'} ${r.casualStars.padStart(5)} | ${r.goals}`);
  }
}
if (suggest) {
  // The clock each level should have, from the casual player (a careless one, who still sees the
  // whole board): its middle run of three should use half the clock at level 1, rising evenly to
  // 80% at level 20, the hardest; the sharp player must finish inside 72%; never under 20 seconds,
  // rounded up to 5 seconds. Then, if the sharp player would use under 39% of that clock (a level it
  // walks through), the clock comes down a second at a time until it uses 39%, even under 20 seconds:
  // the sharp player's band stays 0.39-0.63 of the clock, as it was before the hole got faster.
  rows.forEach((r, i) => {
    const { sharp, casual } = long[i];
    const use = 0.5 + (0.3 * (r.level - 1)) / (LEVELS.length - 1);
    // The middle of the three casual runs is the yardstick (one unlucky run of stings should not
    // loosen a level's clock for everyone); a run that did not win has no time to go by.
    // A run's time is the longer of the time it played and the clock it used (a sting takes five
    // seconds off the clock, a clock pickup gives ten).
    const took = r => Math.max(r.time, r.used);
    const mid = casual.map(c => (c.won ? took(c) : Infinity)).sort((a, b) => a - b)[1];
    // Not won even in 600 seconds: no clock for this level, and no line apply-clocks.mjs would take.
    if (!sharp.won || mid === Infinity) { console.log(`level ${r.level}: not won in 600s (sharp ${sharp.won ? 'won' : 'lost'}, casual ${casual.filter(c => c.won).length}/3)`); process.exitCode = 1; return; }
    let clock = Math.max(20, Math.ceil(mid / use / 5) * 5);
    while (took(sharp) / clock > 0.72) clock += 5;
    while (took(sharp) / (clock - 1) <= 0.72 && took(sharp) / clock < 0.39) clock -= 1;
    console.log(`level ${r.level}: sharp ${took(sharp)}s, casual ${mid}s -> clock ${clock}s (casual uses ${use.toFixed(2)})`);
  });
}
