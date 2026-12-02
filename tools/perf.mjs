// Frame times at phone size (390x844 at 3x, as an iPhone) while the automated player plays, on a
// few levels, in headless Chromium using the machine's graphics card when it has one.
//   node tools/perf.mjs [--url https://...] [--levels 1,10,20] [--seconds 12]
// Prints, per level, the graphics the browser drew with; what one step of the rules and one drawing
// cost the processor (setting up every thing's place and the calls to the graphics), which a phone's
// processor pays too, and their sum, a frame's own work at 60 frames a second (budget 16.7 ms); and
// the frames a second the browser managed, which on a box without a graphics card (SwiftShader)
// only compares levels with each other.
import { serve } from './serve.mjs';
import { chromium } from './playwright.mjs';

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : d; };
const levels = opt('--levels', '1,10,20').split(',').map(Number);
const seconds = Number(opt('--seconds', '12'));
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
for (const n of levels) {
  await page.goto(`${base}?level=${n}&autoplay=sharp`, { waitUntil: 'load' });
  await page.waitForFunction(() => globalThis.swallower?.state === 'play', null, { timeout: 30000 });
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
        done({ gpu, stepMs: { p50: pick(c.step, 0.5), p95: pick(c.step, 0.95) }, drawMs: { p50: pick(c.draw, 0.5), p95: pick(c.draw, 0.95) }, frameWorkAt60fpsMs: at60, frames: gaps.length, fps: +(1000 / mean).toFixed(1), meanMs: +mean.toFixed(1), p95Ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), over33: gaps.filter(g => g > 33.4).length, things: globalThis.swallower.game.items.length, size: globalThis.swallower.game.hole.size });
      }
    };
    requestAnimationFrame(now => { last = now; end = now + secs * 1000; requestAnimationFrame(tick); });
  }), seconds);
  rows.push({ level: n, ...r });
  console.log(JSON.stringify({ level: n, ...r }));
}
} catch (e) { stopped = e; } finally {
  await browser.close().catch(() => {});
  if (local) await local.close();
}
if (stopped) errors.push(`stopped: ${String(stopped.message).split('\n')[0]}`);
if (errors.length) { console.log('ERRORS: ' + errors.join(' | ')); process.exitCode = 1; }
