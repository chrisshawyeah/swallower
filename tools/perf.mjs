// Frame times at phone size (390x844 at 3x, as an iPhone) while the automated player plays, on a
// few levels, in headless Chromium using the machine's graphics card when it has one.
//   node tools/perf.mjs [--url https://...] [--levels 1,10,20] [--seconds 12] [--size 12] [--bench 10000] [--budget]
// Prints, per level, the graphics the browser drew with; what one step of the rules and one drawing
// cost the processor (setting up every thing's place and the calls to the graphics), which a phone's
// processor pays too, and their sum, a frame's own work at 60 frames a second (budget 16.7 ms); the
// whole frame's own work as measured; the triangles drawn a frame (shadows included), p95 and most;
// and the frames a second the browser managed, which on a box without a graphics card (SwiftShader)
// only compares levels with each other.
// --bench 10000 also plays the stress board of js/bench.js with that many crumbs (the page's
// ?bench=, which only this tool uses); given without --levels, it plays only that board.
// --budget exits 1 when, on any board, a frame's own work is over 8 ms at p95, the rules' step alone
// (rulesMs, without the page's sounds and numbers after it) over 0.2 ms at p95, or a frame draws over
// 1,000,000 triangles. The browser's clock counts in tenths of a millisecond, so a step's time is the
// mean of a frame's steps, and only coarse.
import { serve } from './serve.mjs';
import { chromium } from './playwright.mjs';

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : d; };
const bench = Number(opt('--bench', 0));
const levels = opt('--levels', bench ? '' : '1,10,20').split(',').filter(Boolean).map(Number);
const BUDGET = { frameMs: 8, rulesMs: 0.2, tris: 1e6 };
// Each board: a level, then the stress board (shown as level 20, the level it stretches).
const boards = [...levels.map(n => ({ level: n, query: `level=${n}` })), ...(bench ? [{ level: 20, bench, query: `level=20&bench=${bench}` }] : [])];
const seconds = Number(opt('--seconds', '12'));
// --size 12 starts the hole at that size, as late in a level: the camera stands furthest back and
// sees the most of the board.
const startSize = Number(opt('--size', 0));
const local = opt('--url') ? null : await serve();
const base = opt('--url') || local.url;
// The real graphics card needs a full (not headless) browser: run it under a virtual screen,
//   xvfb-run -a node tools/perf.mjs --headed
// and it draws with um690's Radeon through OpenGL. Headless it falls back to SwiftShader, drawing
// on the processor, which is far slower than any phone and only good for comparing levels.
const headed = args.includes('--headed');
const browser = await chromium.launch(headed
  ? { headless: false, args: ['--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] }
  : { args: ['--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(opt('--dpr', '3')), isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const rows = [];
// A step that throws (a page that never starts) still prints the page's own errors, which say why.
let stopped = null;
try {
for (const { query, ...board } of boards) {
  await page.goto(`${base}?${query}&autoplay=sharp`, { waitUntil: 'load' });
  await page.waitForFunction(() => globalThis.swallower?.state === 'play', null, { timeout: 30000 });
  if (startSize) await page.evaluate(n => { const h = globalThis.swallower.game.hole; h.size = n; h.xp = 0; }, startSize);
  const r = await page.evaluate(secs => new Promise(done => {
    const gl = document.getElementById('gl').getContext('webgl2');
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
    const gaps = [];

    // A gap is between two frames' own times: the first frame only starts the measurement.
    let last = 0, end = 0;
    const tick = now => {
      gaps.push(now - last); last = now;
      // A level won (or lost) early ends the measurement: after it come the win card and the next level.
      if (now < end && globalThis.swallower.state === 'play') requestAnimationFrame(tick);
      else {
        gaps.sort((a, b) => a - b);
        const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        const c = globalThis.swallower.frameCost(), k = Math.min(600, gaps.length);
        const pick = (arr, q) => { const a = arr.slice(-k).filter(v => v > 0).sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * q))].toFixed(2) : 0; };
        // At 60 frames a second a frame runs one step of the rules and one drawing.
        const at60 = { p50: +(pick(c.step, 0.5) + pick(c.draw, 0.5)).toFixed(2), p95: +(pick(c.step, 0.95) + pick(c.draw, 0.95)).toFixed(2) };
        const tris = c.tris.slice(-k);
        done({ gpu, frameOwnMs: { p50: pick(c.frame, 0.5), p95: pick(c.frame, 0.95) }, trisDrawn: { p95: pick(tris, 0.95), max: Math.max(0, ...tris) }, rulesMs: { p50: pick(c.rules, 0.5), p95: pick(c.rules, 0.95) }, stepMs: { p50: pick(c.step, 0.5), p95: pick(c.step, 0.95) }, drawMs: { p50: pick(c.draw, 0.5), p95: pick(c.draw, 0.95) }, frameWorkAt60fpsMs: at60, frames: gaps.length, fps: +(1000 / mean).toFixed(1), meanMs: +mean.toFixed(1), p95Ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), over33: gaps.filter(g => g > 33.4).length, things: globalThis.swallower.game.items.length, size: globalThis.swallower.game.hole.size });
      }
    };
    requestAnimationFrame(now => { last = now; end = now + secs * 1000; requestAnimationFrame(tick); });
  }), seconds);
  rows.push({ ...board, ...r });
  console.log(JSON.stringify({ ...board, ...r }));
}
} catch (e) { stopped = e; } finally {
  await browser.close().catch(() => {});
  if (local) await local.close();
}
if (stopped) errors.push(`stopped: ${String(stopped.message).split('\n')[0]}`);
if (errors.length) { console.log('ERRORS: ' + errors.join(' | ')); process.exitCode = 1; }
if (args.includes('--budget')) {
  const over = rows.flatMap(r => [
    r.frameOwnMs.p95 > BUDGET.frameMs && `frame ${r.frameOwnMs.p95} ms at p95 (budget ${BUDGET.frameMs})`,
    r.rulesMs.p95 > BUDGET.rulesMs && `rules ${r.rulesMs.p95} ms a step at p95 (budget ${BUDGET.rulesMs})`,
    r.trisDrawn.max > BUDGET.tris && `${r.trisDrawn.max} triangles in a frame (budget ${BUDGET.tris})`,
  ].filter(Boolean).map(m => `level ${r.level}${r.bench ? ` bench ${r.bench}` : ''}: ${m}`));
  if (!rows.length) over.push('no board measured');
  console.log(over.length ? 'OVER BUDGET: ' + over.join(' | ') : 'Within budget on every board.');
  if (over.length) process.exitCode = 1;
}
