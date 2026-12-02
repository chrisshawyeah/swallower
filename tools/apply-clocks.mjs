// Writes the clocks `node tools/difficulty.mjs --suggest` prints into js/levels.js, in level order.
//   node tools/difficulty.mjs --suggest | node tools/apply-clocks.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const input = readFileSync(0, 'utf8');
const clocks = [...input.matchAll(/^level (\d+): .*-> clock (\d+)s/gm)].map(m => Number(m[2]));
const file = new URL('../js/levels.js', import.meta.url);
let src = readFileSync(file, 'utf8');
let k = 0;
src = src.replace(/(\{\n    world: '\w+', w: [\d.]+, d: [\d.]+, time: )(\d+)/g, (all, head) => (k < clocks.length ? head + clocks[k++] : all));
if (k !== clocks.length) throw new Error(`set ${k} clocks of ${clocks.length}`);
writeFileSync(file, src);
console.log(`set ${k} clocks: ${clocks.join(' ')}`);
