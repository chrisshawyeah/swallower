// A stress board for the speed checks only (tools/bench.mjs, and the page's ?bench=N that
// tools/perf.mjs uses): a real level stretched to the 31 x 42 board of the biggest levels, with N
// crumb-sized things spread over it at random. No player ever sees it.
import { KINDS, rng } from './levels.js';
import { Game, need0For } from './logic.js';

// The worlds' own crumbs when they have them; until then a plain pebble made for this board only
// (its model is in js/models.js), added to KINDS only when a bench board is made.
const crumbKinds = () => {
  const real = Object.keys(KINDS).filter(k => KINDS[k].crumb && !KINDS[k].bench);
  if (real.length) return real;
  KINDS.benchcrumb ||= { r: 0.07, worth: 0.2, crumb: true, bench: true };
  return ['benchcrumb'];
};

export function benchGame(count = 10000, { n = 19, w = 31, d = 42, seed = 7 } = {}) {
  const g = new Game(n);
  g.w = g.lv.w = w; g.d = g.lv.d = d;
  g.lv.start = [0, d / 2 - 1.0];
  g.hole.x = g.lv.start[0]; g.hole.z = g.lv.start[1];
  const kinds = crumbKinds(), rand = rng(seed);
  for (let i = 0; i < count; i++) {
    const kind = kinds[Math.floor(rand() * kinds.length)], k = KINDS[kind];
    const x = (rand() - 0.5) * (w - 0.4), z = (rand() - 0.5) * (d - 0.4);
    g.items.push({
      id: g.items.length, kind, x, z, rot: rand() * Math.PI * 2, tint: k.tints ? Math.floor(rand() * k.tints.length) : -1,
      r: k.r, home: [x, z], state: 'ground', fallT: 0, ox: 0, oz: 0, wobble: 0, pull: 0,
    });
  }
  // The growth pace counts the crumbs, as a real board's would; the rules' grid takes the wider
  // board and the new things.
  g.need0 = need0For(g.items);
  g.regrid?.();
  return g;
}
