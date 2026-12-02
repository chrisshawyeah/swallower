// The page (js/main.js) run in node against a stand-in page: the drawing, sound and DOM are
// stubs, the rules (js/logic.js) and levels (js/levels.js) are real. Time, timers, frames and the
// network are driven by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { LEVELS, KINDS, WORLDS, buildLevel } from '../js/levels.js';
import { Game, sizeToFit } from '../js/logic.js';

const SRC = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8').replace(/^import .*;$/gm, '');

class El {
  constructor(id) {
    this.id = id; this.hidden = false; this.textContent = ''; this.innerHTML = ''; this.style = {}; this.dataset = {};
    this.attrs = {}; this.on = {}; this.cls = new Set(); this.firstChild = { textContent: '' }; this.open = false; this.offsetWidth = 0;
    this.children = id === 'end-stars' ? [{}, {}, {}] : [];
  }
  get classList() {
    const c = this.cls;
    return { toggle: (k, on) => ((on ?? !c.has(k)) ? c.add(k) : c.delete(k)), add: k => c.add(k), remove: k => c.delete(k), contains: k => c.has(k) };
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener(t, f, o) { (this.on[t] ||= []).push({ f, once: o?.once }); }
  dispatch(t, e = {}) {
    const ls = this.on[t] || [];
    this.on[t] = ls.filter(l => !l.once);
    for (const l of ls) l.f({ target: this, preventDefault() {}, ...e });
  }
  click() { this.dispatch('click'); }
  focus() {}
  closest() { return null; }
  querySelector() { return null; }
  getBoundingClientRect() { return { top: 0, bottom: 60, left: 0, right: 0 }; }
  setPointerCapture() {}
  showModal() { this.open = true; }
  close() { if (!this.open) return; this.open = false; page.later(() => this.dispatch('close')); } // as in browsers, a task later
}

let page;
// Loads the page. `live` is the version the site serves; `files` answers each other fetch.
async function load({ build = 'v1', stored = {}, live = 'v1', files = () => 200 } = {}) {
  const els = new Map(), timers = [], win = {}, doc = {}, store = new Map(Object.entries(stored));
  const calls = { sound: [], replaced: [], renderDt: [] };
  let now = 1_000_000, perf = 5000, rafFn = null, seq = 0;
  const $ = id => { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); };
  const listen = o => (t, f) => (o[t] ||= []).push(f);
  const fire = (o, t, e) => { for (const f of o[t] || []) f(e); };
  const sound = new Proxy({}, { get: (_, k) => (k === 'on' ? true : (...a) => calls.sound.push([k, ...a])), set: () => true });
  page = {
    $, calls, store,
    project: (x, y, z) => ({ x: 500, y: 400, behind: false }),
    drawCost: 0,
    live, files,
    get now() { return now; },
    later(fn, ms = 0) { const id = ++seq; timers.push({ at: now + ms, fn, id }); return id; },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!timers.length || timers[0].at > end) break;
        const t = timers.shift(); now = Math.max(now, t.at); t.fn();
        await page.settle();
      }
      now = end;
      await page.settle();
    },
    async settle() { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); },
    frame(ms = 1000 / 60) { perf += ms; const f = rafFn; rafFn = null; f(perf); },
    framePerf(t) { const f = rafFn; rafFn = null; f(t); },
    key(key, code = '', more = {}) { const e = { key, code, target: doc.body, prevented: false, preventDefault() { this.prevented = true; }, ...more }; fire(win.on, 'keydown', e); return e; },
    keyUp(code) { fire(win.on, 'keyup', { code }); },
    hide() { doc.visibilityState = 'hidden'; fire(doc.on, 'visibilitychange'); },
    show() { doc.visibilityState = 'visible'; fire(doc.on, 'visibilitychange'); },
    get sw() { return sandbox.swallower; },
    get fx() { return deps.fx; },
  };
  win.on = {}; doc.on = {};
  Object.assign(doc, {
    getElementById: $, visibilityState: 'visible', documentElement: { style: {} }, body: { style: {}, closest: () => null },
    querySelector: s => (s.includes('build') ? { content: build } : { setAttribute() {} }),
    addEventListener: listen(doc.on),
  });
  const deps = {
    LEVELS, KINDS, WORLDS, buildLevel, Game, sizeToFit,
    Sound: function () { return sound; },
    Buzz: function () { return { tick() {}, on: true }; },
    Fx: function () { deps.fx = this; Object.assign(this, { w: 1000, h: 800, arrows: [], badges: [], tag: null, finger: null, pop() {}, ring() {}, word() {}, party() {}, draw() {}, resize() {} }); },
    Render: function () {
      Object.assign(this, {
        project: (...a) => page.project(...a), icon: () => 'icon.png', load() {}, resize() {}, gulp() {}, sizeUp() {},
        update: dt => { calls.renderDt.push(dt); perf += page.drawCost; },
      });
    },
    Driver: function () { return { steer: () => [0, 0] }; },
  };
  const sandbox = {
    __deps: deps, document: doc, addEventListener: listen(win.on),
    location: { href: 'https://x.test/swallower/', pathname: '/swallower/', search: '', replace: u => calls.replaced.push(u) },
    history: { replaceState() {} }, URL, URLSearchParams,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    fetch: async url => {
      if (url === '/swallower/') return { ok: true, status: 200, text: async () => `<meta name="build" content="${page.live}">` };
      const status = page.files(url.replace('/swallower/', ''));
      return { ok: status === 200, status, arrayBuffer: async () => new ArrayBuffer(1) };
    },
    setTimeout: (fn, ms) => page.later(fn, ms), clearTimeout: id => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); },
    requestAnimationFrame: fn => { rafFn = fn; },
    performance: { now: () => perf },
    matchMedia: () => ({ matches: true }),
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(`Date.now = () => __now(); const { LEVELS, KINDS, WORLDS, buildLevel, Game, sizeToFit, Sound, Buzz, Fx, Render, Driver } = __deps;\n${SRC}`,
    Object.assign(sandbox, { __now: () => now }));
  return page;
}
// One frame whose rules give these events (then back to the real rules).
function events(p, ...ev) {
  const g = p.sw.game, step = g.step;
  g.step = () => { g.step = step; return ev; };
  p.frame(20);
}
// Into a level: the first arrow key starts it.
function play(p) { p.key('ArrowRight', 'ArrowRight'); p.frame(); p.keyUp('ArrowRight'); assert.equal(p.sw.state, 'play'); }

test('a new version that arrives during the win flourish waits for the card, then loads the next level (level 20: level 1)', async () => {
  for (const [lv, next] of [[3, 4], [LEVELS.length - 1, 0]]) {
    let checked = false;
    const p = await load({ stored: { 'swallower.level': lv }, files: () => { checked = true; return 200; } });
    play(p);
    await p.advance(3500);
    events(p, { type: 'won', stars: 3 });
    p.live = 'v2';
    await p.advance(1000); // the check 4s after opening lands in the flourish (1.1s or more)
    assert.ok(checked, 'the check ran');
    assert.equal(p.sw.state, 'won');
    assert.equal(p.$('end').hidden, true);
    assert.deepEqual(p.calls.replaced, [], 'no reload under the flourish');
    await p.advance(3500);
    assert.equal(p.calls.replaced.length, 1, 'the card shows, and the new version loads');
    assert.equal(p.store.get('swallower.level'), String(next));
  }
});

test('Resume on the pause page, after the game was put away and a new version came, carries on the level', async () => {
  const p = await load();
  await p.advance(5000); // the first check: nothing new
  play(p);
  p.key('Escape');
  assert.equal(p.$('levels').open, true);
  assert.equal(p.$('resume').hidden, false);
  p.hide();
  assert.equal(p.sw.state, 'paused');
  await p.advance(31_000);
  p.live = 'v2';
  p.show();
  await p.settle();
  assert.deepEqual(p.calls.replaced, [], 'the page is open: no reload yet');
  await p.advance(2000);
  p.$('resume').click();
  await p.advance(10);
  assert.deepEqual(p.calls.replaced, [], 'Resume is a touch: the level is kept');
  assert.equal(p.sw.state, 'play');
  assert.equal(p.sw.game.paused, false);
  assert.equal(p.$('intro').hidden, true);
});

test('P on the pause page, after the game was put away behind it, carries on too', async () => {
  const p = await load();
  play(p);
  p.key('p');
  p.hide(); p.show();
  assert.equal(p.sw.state, 'paused');
  p.key('p');
  await p.advance(10);
  assert.equal(p.$('levels').open, false);
  assert.equal(p.sw.state, 'play');
  assert.equal(p.sw.game.paused, false);
});

test('arrows to goal things out of sight: behind the camera they point the true way, and stay inside the safe box', async () => {
  const p = await load({ stored: { 'swallower.level': 2 } }); // a bench to swallow, at size 4
  play(p);
  const g = p.sw.game;
  const bench = g.items.find(it => it.kind === 'bench');
  for (const it of g.items) if (it.kind === 'bench' && it !== bench) it.state = 'gone';
  const hole = { x: 500, y: 400 };
  let item = { x: 500, y: 100, behind: true }; // mirrored to the top: it is really off the bottom
  const h = g.hole;
  // The hole where `hole` says, the bench where `item` says, everything else in plain sight.
  p.project = (x, y, z) => (x === bench.x && z === bench.z ? { ...item } : x === h.x && z === h.z ? { ...hole, behind: false } : { x: 400, y: 500, behind: false });
  p.frame();
  assert.equal(p.fx.badges.length, 0, 'no size badge for a thing behind the camera');
  assert.equal(p.fx.arrows.length, 1, 'an arrow for it');
  assert.ok(Math.abs(p.fx.arrows[0].angle - Math.PI / 2) < 1e-9, 'pointing down');
  assert.equal(p.fx.arrows[0].y, 800 - 30);
  // The hole under the goal bar (above the safe box), the bench off to the left.
  Object.assign(hole, { x: 500, y: 50 }); item = { x: -200, y: 30, behind: false };
  p.frame();
  const a = p.fx.arrows[0];
  assert.ok(a.x >= 30 && a.x <= 970 && a.y >= 60 + 34 && a.y <= 770, `arrow at ${a.x},${a.y} is inside the safe box`);
});

test('Enter on a focused button of the end card is that button\'s; Ctrl, Cmd and Alt keys are the browser\'s', async () => {
  const p = await load();
  const s = p.key('s', 'KeyS', { metaKey: true });
  assert.equal(s.prevented, false, 'Cmd+S is left to the browser');
  const cp = p.key('p', 'KeyP', { ctrlKey: true });
  assert.equal(cp.prevented, false);
  assert.equal(p.$('levels').open, false, 'Ctrl+P does not open the level page');
  play(p);
  events(p, { type: 'lost' });
  await p.advance(1000);
  assert.equal(p.$('end').hidden, false);
  let next = 0;
  p.$('end-next').addEventListener('click', () => next++);
  const onButton = p.key('Enter', 'Enter', { target: { closest: s => (s.includes('button') ? {} : null) } });
  assert.equal(next, 0, 'Enter on "Levels" is not "Try again"');
  assert.equal(onButton.prevented, false);
  p.key('Enter', 'Enter');
  assert.equal(next, 1, 'Enter elsewhere is the card\'s main button');
});

test('the frame costs come back oldest first once the ring has wrapped', async () => {
  const p = await load();
  for (let k = 1; k <= 700; k++) { p.drawCost = k; p.frame(); }
  const { draw } = p.sw.frameCost();
  assert.equal(draw.length, 600);
  assert.deepEqual([...draw], Array.from({ length: 600 }, (_, j) => 101 + j));
});

test('the clock stops throbbing red when play stops with under 10 seconds left', async () => {
  const p = await load();
  play(p);
  p.sw.game.timeLeft = 5.5;
  p.frame();
  assert.equal(p.$('clock').classList.contains('low'), true);
  p.hide();
  p.frame();
  assert.equal(p.$('clock').classList.contains('low'), false, 'paused');
});

test('the end card waits while the level page is open, and shows when it closes', async () => {
  const p = await load();
  play(p);
  events(p, { type: 'lost' });
  p.key('Escape');
  await p.advance(1000);
  assert.equal(p.$('end').hidden, true, 'not behind the open page');
  assert.ok(!p.calls.sound.some(c => c[0] === 'star'));
  p.$('levels-close').click();
  await p.advance(10);
  assert.equal(p.$('end').hidden, false);
});

test('a level page start of another level during the flourish shows no stale card', async () => {
  const p = await load();
  play(p);
  events(p, { type: 'won', stars: 2 });
  p.key('Escape');
  await p.advance(2000);
  p.$('restart').click();
  await p.advance(10);
  assert.equal(p.sw.state, 'intro');
  assert.equal(p.$('end').hidden, true);
});

test('the first frame, timed before the page finished loading, moves nothing backwards', async () => {
  const p = await load();
  p.framePerf(4990);
  assert.ok(p.calls.renderDt.every(dt => dt >= 0), String(p.calls.renderDt));
});

test('a new level starts without the last one\'s "Size N eats this"', async () => {
  const p = await load();
  play(p);
  events(p, { type: 'tooBig', size: 5 });
  p.sw.start(1);
  p.frame();
  assert.equal(p.fx.tag.text, 'Size 1');
});

test('a bad entry in the saved stars costs that level its stars, not the levels after it', async () => {
  const p = await load({ stored: { 'swallower.stars': '3,NaN,2,2.5,1' } });
  p.key('Escape');
  const list = p.$('levels-list').innerHTML;
  for (const [n, s] of [[1, 3], [2, 0], [3, 2], [4, 0], [5, 1]]) assert.match(list, new RegExp(`Level ${n}, ${s} star`), `level ${n}`);
});

test('winning the last level plays the all-clear, other levels the win', async () => {
  for (const [lv, tune] of [[LEVELS.length - 1, 'allClear'], [0, 'win']]) {
    const p = await load({ stored: { 'swallower.level': lv } });
    play(p);
    events(p, { type: 'won', stars: 3 });
    const tunes = p.calls.sound.map(c => c[0]).filter(k => k === 'win' || k === 'allClear');
    assert.deepEqual(tunes, [tune], `level ${lv + 1}`);
  }
});

test('a file the new version no longer has (404) does not stop it loading', async () => {
  const p = await load({ live: 'v2', files: f => (f === 'vendor/RoundedBoxGeometry.js' ? 404 : 200) });
  await p.advance(4500);
  assert.equal(p.calls.replaced.length, 1);
  const q = await load({ live: 'v2', files: f => (f === 'js/fx.js' ? 500 : 200) });
  await q.advance(4500);
  assert.deepEqual(q.calls.replaced, [], 'a file that fails some other way still holds it back');
});
