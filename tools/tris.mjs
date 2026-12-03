// The triangles on each whole board: every thing's model, its outline (none for kinds with a radius
// under OUTLINE_R, as js/render.js draws them) and its shadow, against 1,500,000 (the camera sees
// part of a board: what it draws must stay under 1,000,000 a frame, which tools/perf.mjs
// measures), with the kinds that cost most.
//   node tools/tris.mjs            every level
//   node tools/tris.mjs 16 20      levels 16 to 20
import { register } from 'node:module';

// js/models.js imports 'three' as the page does (its import map); here it is the repo's own copy.
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c); }`));
const { geometryFor } = await import('../js/models.js');
const { LEVELS, KINDS, buildLevel } = await import('../js/levels.js');
const { OUTLINE_R } = await import('../js/render.js');

const BUDGET = 1_500_000;
const trisOf = kind => { const g = geometryFor(kind); return (g.index ? g.index.count : g.attributes.position.count) / 3; };
const [from = 1, to = LEVELS.length] = process.argv.slice(2).map(Number);
let worst = 0;
for (let n = from - 1; n < Math.min(to, LEVELS.length); n++) {
  const lv = buildLevel(n);
  const per = new Map();
  for (const it of lv.items) per.set(it.kind, (per.get(it.kind) || 0) + 1);
  let total = 0;
  const kinds = [...per].map(([kind, count]) => {
    const t = trisOf(kind) * count * (KINDS[kind].r < OUTLINE_R ? 1 : 2) + count * 2;
    total += t;
    return { kind, count, each: trisOf(kind), t };
  }).sort((a, b) => b.t - a.t);
  worst = Math.max(worst, total);
  console.log(`level ${n + 1} ${lv.world} ${lv.w}x${lv.d}: ${lv.items.length} things, ${total.toLocaleString('en')} triangles${total > BUDGET ? '  OVER BUDGET' : ''}`);
  console.log('   ' + kinds.slice(0, 5).map(k => `${k.kind} ${k.count}x${k.each}=${k.t.toLocaleString('en')}`).join(', '));
}
if (worst > BUDGET) process.exitCode = 1;
