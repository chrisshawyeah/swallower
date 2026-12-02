// Proves the page loads a new version when it is reopened (js/main.js checkForUpdate), in headless
// Chromium against a local copy whose build the check changes under it:
//   1. the page opens as build "aaa1111" and a level starts;
//   2. the site moves on to "bbb2222";
//   3. the page is put away for longer than AWAY_MS (its clock is moved on) and brought back;
//   4. it must reload by itself and come back as "bbb2222", on the same level.
// Then the same again while a level is being played and touched after coming back: it must wait
// for the level's end (the lose card here) and load the new build only then.
// The server caches as GitHub Pages does (max-age=600) and stamps the build into js/main.js too, so
// the check fails if a file of the new version could come from the browser's cache.
//   node tools/reopen-check.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from './playwright.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let build = 'aaa1111';
let held = null; // while set, the server answers only once it settles
const server = createServer(async (req, res) => {
  await held;
  // The same guards as tools/serve.mjs: bad percent-encoding is a 400, a path out of the repo a 403.
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); res.end(); return; }
  if (!path.startsWith('/swallower/')) { res.writeHead(404); res.end(); return; }
  path = path.slice('/swallower/'.length) || 'index.html';
  if (!normalize(join(ROOT, path)).startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  try {
    let body = await readFile(join(ROOT, path));
    if (path === 'index.html') body = Buffer.from(String(body).replace('<meta name="build" content="dev">', `<meta name="build" content="${build}">`));
    if (path === 'js/main.js') body = Buffer.from(`${body}\nglobalThis.__jsBuild = '${build}';\n`);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/swallower/`;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
// The page's clock can be moved on, and its visibility set, from the check.
await page.addInitScript(() => {
  let shift = 0, hidden = false;
  const now = Date.now.bind(Date);
  Date.now = () => now() + shift;
  globalThis.__away = ms => { shift += ms; };
  Object.defineProperty(document, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible') });
  globalThis.__hide = h => { hidden = h; document.dispatchEvent(new Event('visibilitychange')); };
});
const meta = () => page.evaluate(() => document.querySelector('meta[name="build"]').content);
const jsBuild = () => page.evaluate(() => globalThis.__jsBuild);
const state = () => page.evaluate(() => globalThis.swallower?.state);
const fail = msg => { console.log('FAIL:', msg); process.exitCode = 1; };

// 1 and 2: open level 4 as aaa1111, then the site moves on.
await page.goto(`${url}?level=4`, { waitUntil: 'load' });
await page.waitForFunction(() => globalThis.swallower?.state === 'intro');
console.log('opened as', await meta(), 'level', await page.evaluate(() => globalThis.swallower.level + 1));
build = 'bbb2222';
// 3: away 40 seconds, back.
await page.evaluate(() => { globalThis.__hide(true); globalThis.__away(40000); globalThis.__hide(false); });
// 4: it reloads by itself as bbb2222 on level 4.
try {
  await page.waitForFunction(() => document.querySelector('meta[name="build"]')?.content === 'bbb2222' && globalThis.swallower?.state === 'intro', null, { timeout: 20000 });
  const lv = await page.evaluate(() => globalThis.swallower.level + 1);
  console.log('reopened: now', await meta(), 'level', lv);
  if (lv !== 4) fail(`came back on level ${lv}, not 4`);
  if (await jsBuild() !== 'bbb2222') fail(`the page is bbb2222 but its js/main.js is ${await jsBuild()} (from the cache)`);
} catch {
  // The rest would read a failure here as its own: stop.
  fail(`did not reload: still ${await meta()}, state ${await state()}`);
  await browser.close(); server.close(); process.exit(1);
}

// The second case: playing, touched after coming back: no reload until the level ends.
await page.mouse.move(195, 600); await page.mouse.down(); await page.mouse.move(195, 560, { steps: 5 });
await page.waitForFunction(() => globalThis.swallower?.state === 'play');
build = 'ccc3333';
// The page asks for the new version the moment it comes back; the server holds its answers until
// the touch is in, so the touch always comes first, however fast the files are read.
let answer; held = new Promise(r => { answer = r; });
await page.evaluate(() => { globalThis.__hide(true); globalThis.__away(40000); globalThis.__hide(false); });
await page.waitForTimeout(300);
// Coming back, the level waits paused for a touch; the touch means the player is playing.
await page.mouse.up(); await page.mouse.move(195, 600); await page.mouse.down(); await page.mouse.move(195, 640, { steps: 5 });
held = null; answer();
// Not a fixed wait: once the page holds the new version, ready to load, it must still not load it.
try {
  await page.waitForFunction(() => globalThis.swallower?.waiting === 'ccc3333' || document.querySelector('meta[name="build"]')?.content !== 'bbb2222', null, { timeout: 20000 });
  await page.waitForTimeout(500);
  if (await meta() !== 'bbb2222') fail(`reloaded mid-level to ${await meta()}`);
  else console.log('mid-level after a touch: still', await meta(), 'with', await page.evaluate(() => globalThis.swallower.waiting), 'waiting, state', await state());
} catch { fail(`the page never fetched ccc3333 mid-level: state ${await state()}`); }
await page.mouse.up();
// Run the clock out: the lose card is a level boundary, and the new version loads there.
await page.evaluate(() => { globalThis.swallower.game.timeLeft = 0.05; });
try {
  await page.waitForFunction(() => document.querySelector('meta[name="build"]')?.content === 'ccc3333' && globalThis.swallower?.state === 'intro', null, { timeout: 25000 });
  const lv = await page.evaluate(() => globalThis.swallower.level + 1);
  console.log('after the level ended: now', await meta(), 'level', lv);
  if (lv !== 4) fail(`came back on level ${lv}, not 4`);
  if (await jsBuild() !== 'ccc3333') fail(`the page is ccc3333 but its js/main.js is ${await jsBuild()} (from the cache)`);
} catch { fail(`did not load the new version after the level ended: ${await meta()}, state ${await state()}`); }
await browser.close();
server.close();
if (!process.exitCode) console.log('reopen check passed');
