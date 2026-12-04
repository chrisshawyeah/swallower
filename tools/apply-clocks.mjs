// Writes the clocks `node tools/difficulty.mjs --suggest` prints into each world's file
// (js/worlds/park.js, toys.js, beach.js, farm.js: levels 1-5, 6-10, 11-15, 16-20), in level order.
//   node tools/difficulty.mjs --suggest | node tools/apply-clocks.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const WORLDS = ['park', 'toys', 'beach', 'farm'];
const input = readFileSync(0, 'utf8');
// Each clock goes to the level its line names, and every level must have one: an empty or partial
// input (difficulty.mjs run without --suggest, or cut short) changes nothing and fails.
const clocks = new Map([...input.matchAll(/^level (\d+): .*-> clock (\d+)s/gm)].map(m => [Number(m[1]), Number(m[2])]));
let n = 0, k = 0;
const files = WORLDS.map(w => {
  const file = new URL(`../js/worlds/${w}.js`, import.meta.url);
  const src = readFileSync(file, 'utf8').replace(/(\{\n    world: '\w+', w: [\d.]+, d: [\d.]+, time: )(\d+)/g, (all, head) => (clocks.has(++n) ? (k++, head + clocks.get(n)) : all));
  return { file, src };
});
// Nothing is written unless every level found its clock.
if (!n || k !== n || clocks.size !== n) throw new Error(`read ${clocks.size} clocks for ${n} levels, ${k} of them matched`);
for (const { file, src } of files) writeFileSync(file, src);
console.log(`set ${k} clocks: ${[...clocks.keys()].sort((a, b) => a - b).map(l => clocks.get(l)).join(' ')}`);
