// Plays every level with the automated player (js/bot.js), sharp and casual, and prints how each
// went: won or not, the time it took against the clock, the size it reached and how far it went.
//   node tools/difficulty.mjs          a table
//   node tools/difficulty.mjs --json   the same as JSON (the README's table comes from it)
//   node tools/difficulty.mjs --suggest  also the clock each level would need for its target margin
import { LEVELS, buildLevel } from '../js/levels.js';
import { playLevel } from '../js/bot.js';
import { sizeToFit, valueOf, needFor } from '../js/logic.js';
import { KINDS } from '../js/levels.js';

const rows = [];
for (let n = 0; n < LEVELS.length; n++) {
  const lv = buildLevel(n);
  // With --suggest the players get all the time they need, to measure how long each level takes.
  const clock = process.argv.includes('--suggest') ? 600 : undefined;
  const sharp = playLevel(n, { style: 'sharp', clock });
  const casual = [1, 2, 3].map(seed => playLevel(n, { style: 'casual', seed, clock }));
  const need = Math.max(...lv.goals.map(g => sizeToFit(g.kind)));
  // Growth on the board against growth the biggest goal needs: under about 1.4 the player must
  // swallow nearly everything.
  const xp = lv.items.reduce((a, i) => a + (KINDS[i.kind].hazard || KINDS[i.kind].pickup ? 0 : valueOf(i.kind)), 0);
  let xpNeed = 0; for (let s = 1; s < need; s++) xpNeed += needFor(s);
  rows.push({
    level: n + 1, world: lv.world, board: `${lv.w}x${lv.d}`, things: lv.items.length,
    hazards: lv.items.filter(i => i.kind === 'grump').length, dropped: lv.dropped, short: lv.short,
    goals: lv.goals.map(g => `${g.count} ${g.kind}`).join(' + '), sizeNeeded: need, clock: lv.time, growthRoom: xpNeed ? +(xp / xpNeed).toFixed(2) : null,
    sharpWon: sharp.won, sharpTime: sharp.time, sharpSize: sharp.maxSize, travel: sharp.travel,
    pace: +(sharp.time / lv.time).toFixed(2), casualTimes: casual.map(c => c.time),
    casualWon: casual.filter(c => c.won).length, casualTime: +(casual.reduce((a, c) => a + c.time, 0) / 3).toFixed(1),
    casualPace: +(casual.reduce((a, c) => a + c.time, 0) / 3 / lv.time).toFixed(2),
    casualStars: casual.map(c => c.stars).join(''),
  });
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else {
  console.log('lvl world board  things haz drop short size room clock | sharp  time pace size travel | casual won time pace stars | goals');
  for (const r of rows) {
    console.log(`${String(r.level).padStart(3)} ${r.world.padEnd(5)} ${r.board.padEnd(6)} ${String(r.things).padStart(5)} ${String(r.hazards).padStart(3)} ${String(r.dropped).padStart(4)} ${String(r.short).padStart(5)} ${String(r.sizeNeeded).padStart(4)} ${String(r.growthRoom ?? '-').padStart(4)} ${String(r.clock).padStart(5)} | ${r.sharpWon ? 'won ' : 'LOST'} ${String(r.sharpTime).padStart(5)} ${r.pace.toFixed(2)} ${String(r.sharpSize).padStart(4)} ${String(r.travel).padStart(6)} | ${r.casualWon}/3 ${String(r.casualTime).padStart(5)} ${r.casualPace.toFixed(2)} ${r.casualStars.padStart(5)} | ${r.goals}`);
  }
}
if (process.argv.includes('--suggest')) {
  // The clock each level should have, from the casual player (a careless one, who still sees the
  // whole board): its middle run of three should use half the clock at level 1, rising evenly to
  // 80% at level 20, the hardest; the sharp player must finish inside 72%; never under 20 seconds,
  // rounded up to 5 seconds.
  for (const r of rows) {
    const use = 0.5 + (0.3 * (r.level - 1)) / (LEVELS.length - 1);
    // The middle of the three casual runs is the yardstick (one unlucky run of stings should not
    // loosen a level's clock for everyone).
    const mid = [...r.casualTimes].sort((a, b) => a - b)[1];
    let clock = Math.max(20, Math.ceil(mid / use / 5) * 5);
    while (r.sharpTime / clock > 0.72) clock += 5;
    console.log(`level ${r.level}: sharp ${r.sharpTime}s, casual ${r.casualTime}s -> clock ${clock}s (casual uses ${use.toFixed(2)})`);
  }
}
