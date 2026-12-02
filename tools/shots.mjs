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
const out = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) || 'shots';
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
    // The level's opening card, before the first move.
    await page.goto(`${base}?level=${n}`, { waitUntil: 'load' });
    await page.waitForFunction(() => globalThis.swallower?.state === 'intro', null, { timeout: 30000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${size.name}-level${n}-start.png` });
    // Then the automated player plays for a while.
    await page.goto(`${base}?level=${n}&autoplay=sharp`, { waitUntil: 'load' });
    await page.waitForFunction(() => globalThis.swallower?.state === 'play', null, { timeout: 30000 });
    // Mid-play: after `play` seconds, or sooner once three quarters of the goal is swallowed, on a
    // level won quicker than that (level 1 takes the sharp player about 5 s).
    await page.waitForFunction(() => {
      const g = globalThis.swallower.game;
      return g.goals.reduce((a, q) => a + Math.min(q.got, q.count), 0) >= 0.75 * g.goals.reduce((a, q) => a + q.count, 0);
    }, null, { timeout: play * 1000, polling: 'raf' }).catch(e => { if (e.name !== 'TimeoutError') throw e; });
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
