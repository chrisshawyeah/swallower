// Opens the game in headless Chromium and takes screenshots, failing on any script error.
//   node tools/shots.mjs [out-dir] [--url https://...] [--levels 1,5,10] [--engine webkit]
// For each level asked for it shows the level's start (the goal card), then lets the automated
// player drive for a few seconds and shoots mid-play, at 390x844 (an iPhone) and 1280x800.
// With --url it checks that address (the live site) instead of a local copy.
import { mkdir } from 'node:fs/promises';
import { serve } from './serve.mjs';
import * as pw from './playwright.mjs';

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : d; };
const out = args[0] && !args[0].startsWith('--') ? args[0] : 'shots';
const levels = opt('--levels', '1,5,10,15,20').split(',').map(Number);
const engine = opt('--engine', 'chromium');
const play = Number(opt('--play', '6'));
await mkdir(out, { recursive: true });
const local = opt('--url') ? null : await serve();
const base = opt('--url') || local.url;
const browser = await pw[engine].launch(engine === 'chromium' ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
const errors = [];
const sizes = [
  { name: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: engine === 'chromium', hasTouch: true },
  { name: 'desktop', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
];
for (const size of sizes) {
  const ctx = await browser.newContext({ ...size, name: undefined });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${size.name}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${size.name} console: ${m.text()}`); });
  for (const n of levels) {
    await page.goto(`${base}?level=${n}&autoplay=sharp`, { waitUntil: 'load' });
    await page.waitForFunction(() => globalThis.swallower?.state === 'intro' || globalThis.swallower?.state === 'play', null, { timeout: 30000 });
    // The goal card before the first move: stop the automated player for a moment by pausing.
    await page.evaluate(() => { const g = globalThis.swallower.game; g.paused = true; });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${size.name}-level${n}-start.png` });
    await page.evaluate(() => { globalThis.swallower.game.paused = false; });
    await page.waitForTimeout(play * 1000);
    await page.screenshot({ path: `${out}/${size.name}-level${n}-play.png` });
    const s = await page.evaluate(() => ({ state: globalThis.swallower.state, size: globalThis.swallower.game.hole.size, swallowed: globalThis.swallower.game.swallowed }));
    console.log(size.name, 'level', n, JSON.stringify(s));
  }
  // The page of every level.
  await page.goto(`${base}?level=3`, { waitUntil: 'load' });
  await page.waitForFunction(() => globalThis.swallower?.state === 'intro', null, { timeout: 30000 });
  await page.click('#level-btn');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${size.name}-levels.png` });
  await ctx.close();
}
await browser.close();
if (local) await local.close();
if (errors.length) { console.log('ERRORS:\n' + [...new Set(errors)].join('\n')); process.exitCode = 1; } else console.log('no script errors');
