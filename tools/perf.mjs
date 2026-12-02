// Frame times at phone size (390x844 at 3x, as an iPhone) while the automated player plays, on a
// few levels, in headless Chromium using the machine's graphics card when it has one.
//   node tools/perf.mjs [--url https://...] [--levels 1,10,20] [--seconds 12]
// Prints, per level, the graphics the browser drew with; workMs, what each frame's own work cost the
// processor (the rules, the drawing's set-up and its calls to the graphics), which is what a phone's
// processor pays too; and the frames a second the browser managed, which on a box without a graphics
// card (SwiftShader) only compares levels with each other.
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
for (const n of levels) {
  await page.goto(`${base}?level=${n}&autoplay=sharp`, { waitUntil: 'load' });
  await page.waitForFunction(() => globalThis.swallower?.state === 'play', null, { timeout: 30000 });
  const r = await page.evaluate(secs => new Promise(done => {
    const gl = document.getElementById('gl').getContext('webgl2');
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
    const gaps = [];
    const before = globalThis.swallower.frameCost().length;
    let last = performance.now();
    const end = last + secs * 1000;
    const tick = now => {
      gaps.push(now - last); last = now;
      if (now < end) requestAnimationFrame(tick);
      else {
        gaps.sort((a, b) => a - b);
        const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        const work = globalThis.swallower.frameCost().slice(-Math.min(600, gaps.length)).sort((a, b) => a - b);
        const workP = q => +work[Math.min(work.length - 1, Math.floor(work.length * q))].toFixed(2);
        done({ gpu, workMs: { p50: workP(0.5), p95: workP(0.95), max: workP(1) }, frames: gaps.length, fps: +(1000 / mean).toFixed(1), meanMs: +mean.toFixed(1), p95Ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), over33: gaps.filter(g => g > 33.4).length, things: globalThis.swallower.game.items.length, size: globalThis.swallower.game.hole.size });
      }
    };
    requestAnimationFrame(tick);
  }), seconds);
  rows.push({ level: n, ...r });
  console.log(JSON.stringify({ level: n, ...r }));
}
await browser.close();
if (local) await local.close();
if (errors.length) { console.log('ERRORS: ' + errors.join(' | ')); process.exitCode = 1; }
