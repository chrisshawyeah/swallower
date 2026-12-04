// How fast the rules and the automated player run on a board of many thousands of things: level 20
// stretched to 31 x 42 with --count crumb-sized things spread over it (js/bench.js).
//   node tools/bench.mjs [--count 10000] [--seconds 20] [--json]
// It times (1) the rules' step alone and the sharp player's finger, step by step, over --seconds
// of play at 60 steps a second, and (2) whole sharp and casual games on that board as the
// difficulty tool plays them (30 steps a second, a long clock), in wall time.
import { benchGame } from '../js/bench.js';
import { Driver } from '../js/bot.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const count = Number(arg('count', 10000)), seconds = Number(arg('seconds', 20));
const ms = a => +a.toFixed(4);
const stats = list => {
  const s = [...list].sort((a, b) => a - b);
  return { mean: ms(list.reduce((a, b) => a + b, 0) / (list.length || 1)), p95: ms(s[Math.floor(s.length * 0.95)] || 0), max: ms(s[s.length - 1] || 0), n: list.length };
};

function timed(style) {
  const g = benchGame(count);
  const drv = new Driver(g, { style });
  const step = [], steer = [];
  for (let t = 0; t < seconds && g.status === 'play'; t += 1 / 60) {
    let a = performance.now();
    const f = drv.steer(1 / 60);
    steer.push(performance.now() - a);
    g.input(...f);
    a = performance.now();
    g.step(1 / 60);
    step.push(performance.now() - a);
  }
  return { step: stats(step), steer: stats(steer), size: g.hole.size, swallowed: g.swallowed };
}

function whole(style) {
  const t0 = performance.now();
  const g = benchGame(count);
  const made = performance.now() - t0;
  g.time = g.timeLeft = 600;
  const drv = new Driver(g, { style });
  const a = performance.now();
  while (g.status === 'play' && g.t < 600) { g.input(...drv.steer(1 / 30)); g.step(1 / 30); }
  return { style, won: g.status === 'won', played: +g.played.toFixed(2), swallowed: g.swallowed, size: g.hole.size, wallMs: Math.round(performance.now() - a), buildMs: Math.round(made) };
}

const out = { count, things: benchGame(count).items.length, board: '31x42', sharpSteps: timed('sharp'), casualSteps: timed('casual'), sharpGame: whole('sharp'), casualGame: whole('casual') };
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else {
  console.log(`Bench board: ${out.things} things on ${out.board} (${count} crumbs added)`);
  for (const k of ['sharpSteps', 'casualSteps']) {
    const r = out[k];
    console.log(`${k}: step mean ${r.step.mean} ms, p95 ${r.step.p95}, max ${r.step.max} | finger mean ${r.steer.mean} ms, p95 ${r.steer.p95}, max ${r.steer.max} | ${r.step.n} steps, size ${r.size}, swallowed ${r.swallowed}`);
  }
  for (const k of ['sharpGame', 'casualGame']) {
    const r = out[k];
    console.log(`${k}: ${r.won ? 'won' : 'not won'} in ${r.played} s of play, size ${r.size}, swallowed ${r.swallowed}: ${r.wallMs} ms wall (board built in ${r.buildMs} ms)`);
  }
}
