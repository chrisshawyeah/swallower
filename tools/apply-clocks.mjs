// Writes the clocks `node tools/difficulty.mjs --suggest` prints into js/levels.js, in level order.
//   node tools/difficulty.mjs --suggest | node tools/apply-clocks.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const input = readFileSync(0, 'utf8');
// Each clock goes to the level its line names, and every level must have one: an empty or partial
// input (difficulty.mjs run without --suggest, or cut short) changes nothing and fails.
const clocks = new Map([...input.matchAll(/^level (\d+): .*-> clock (\d+)s/gm)].map(m => [Number(m[1]), Number(m[2])]));
const file = new URL('../js/levels.js', import.meta.url);
let src = readFileSync(file, 'utf8');
let n = 0, k = 0;
src = src.replace(/(\{\n    world: '\w+', w: [\d.]+, d: [\d.]+, time: )(\d+)/g, (all, head) => (clocks.has(++n) ? (k++, head + clocks.get(n)) : all));
if (!n || k !== n || clocks.size !== n) throw new Error(`read ${clocks.size} clocks for ${n} levels, ${k} of them matched`);
writeFileSync(file, src);
console.log(`set ${k} clocks: ${[...clocks.keys()].sort((a, b) => a - b).map(l => clocks.get(l)).join(' ')}`);
