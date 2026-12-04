// The page (js/main.js) run in node against a stand-in page: the drawing, sound and DOM are
// stubs, the rules (js/logic.js) and levels (js/levels.js) are real. Time, timers, frames and the
// network are driven by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { LEVELS, KINDS, WORLDS, buildLevel } from '../js/levels.js';
import { Game, sizeToFit, STING_COST } from '../js/logic.js';
import { Fx as RealFx } from '../js/fx.js';
import { ZOOM_MIN, ZOOM_MAX } from '../js/camera.js';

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
// The real effects layer (js/fx.js), drawing onto nothing, on a 1000x800 screen.
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
class TestFx extends RealFx { resize() { this.dpr = 1; this.w = 1000; this.h = 800; } }
// Loads the page. `live` is the version the site serves; `files` answers each other fetch.
// `search` is the address's query ("?autoplay=sharp"); `blocked` makes every storage call throw.
async function load({ build = 'v1', stored = {}, live = 'v1', files = () => 200, realFx = false, search = '', blocked = false } = {}) {
  const els = new Map(), timers = [], win = {}, doc = {}, store = new Map(Object.entries(stored));
  const calls = { sound: [], replaced: [], renderDt: [], steer: 0 };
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
    LEVELS, KINDS, WORLDS, buildLevel, Game, sizeToFit, STING_COST, ZOOM_MIN, ZOOM_MAX,
    Sound: function () { return sound; },
    Buzz: function () { return { tick() {}, on: true }; },
    Fx: function () {
      if (realFx) return (deps.fx = new TestFx({ getContext: () => ctx2d }));
      deps.fx = this; Object.assign(this, { w: 1000, h: 800, arrows: [], badges: [], tag: null, finger: null, pop() {}, ring() {}, word() {}, party() {}, draw() {}, resize() {}, clear() {} });
    },
    Render: function () {
      Object.assign(this, {
        project: (...a) => page.project(...a), icon: () => 'icon.png', load() {}, resize() {}, gulp() {}, sizeUp() {},
        update: dt => { calls.renderDt.push(dt); perf += page.drawCost; },
      });
    },
    Driver: function () { return { steer: () => { calls.steer++; return [0, 0]; } }; },
  };
  const sandbox = {
    __deps: deps, document: doc, addEventListener: listen(win.on),
    location: { href: `https://x.test/swallower/${search}`, pathname: '/swallower/', search, replace: u => calls.replaced.push(u) },
    history: { replaceState() {} }, URL, URLSearchParams,
    localStorage: blocked ? { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } }
      : { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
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
  vm.runInContext(`Date.now = () => __now(); const { LEVELS, KINDS, WORLDS, buildLevel, Game, sizeToFit, STING_COST, ZOOM_MIN, ZOOM_MAX, Sound, Buzz, Fx, Render, Driver } = __deps;\n${SRC}`,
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
  assert.equal(p.sw.game.paused, true);
  assert.equal(p.$('intro').hidden, true, 'no second pause card behind the page');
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
  assert.equal(p.sw.game.paused, true);
  assert.equal(p.$('intro').hidden, true, 'no second pause card behind the page');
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

test('a level chosen on the level page while a new version waits is the one that loads, and the old level stays still meanwhile', async () => {
  const p = await load({ stored: { 'swallower.level': 2 } });
  play(p);
  p.live = 'v2';
  await p.advance(4500); // the new version is fetched, and waits: the level is being played
  assert.deepEqual(p.calls.replaced, []);
  p.key('Escape');
  p.$('levels').dispatch('click', { target: { closest: s => (s === '.lv' ? { dataset: { n: '6' } } : null) } });
  assert.equal(p.calls.replaced.length, 1);
  p.sw.game.timeLeft = 0.01; // the old level's clock would run out while the new page is fetched
  await p.advance(10); // the page's close
  for (let k = 0; k < 5; k++) p.frame();
  await p.advance(3000);
  assert.equal(p.calls.replaced.length, 1, 'one reload');
  assert.equal(p.store.get('swallower.level'), '6');
  // The win card loads the next level; Enter on it meanwhile does not send the reload back to this one.
  const q = await load({ stored: { 'swallower.level': 2 } });
  play(q);
  q.live = 'v2';
  await q.advance(4500);
  events(q, { type: 'won', stars: 3 });
  await q.advance(3000);
  assert.equal(q.calls.replaced.length, 1);
  q.key('Enter', 'Enter');
  assert.equal(q.calls.replaced.length, 1);
  assert.equal(q.store.get('swallower.level'), '3');
});

test('an arrow to a goal thing off to the side, with the hole under the goal bar, sits on that side', async () => {
  const p = await load({ stored: { 'swallower.level': 2 } }); // a bench to swallow, at size 4
  play(p);
  const g = p.sw.game, h = g.hole;
  const bench = g.items.find(it => it.kind === 'bench');
  for (const it of g.items) if (it.kind === 'bench' && it !== bench) it.state = 'gone';
  for (const y of [40, 50, 60]) { // a little above the hole, level with it, a little below
    p.project = (x, _, z) => (x === bench.x && z === bench.z ? { x: 1200, y, behind: false } : x === h.x && z === h.z ? { x: 500, y: 50, behind: false } : { x: 400, y: 500, behind: false });
    p.frame();
    const a = p.fx.arrows[0];
    assert.ok(Math.abs(a.x - 970) < 1e-6 && a.y === 60 + 34, `bench at y ${y}: arrow at ${a.x},${a.y}, not on the right edge`);
  }
});

test('hiding the game behind the open pause page leaves one pause: closing the page carries on', async () => {
  for (const close of ['levels-close', 'Escape']) {
    const p = await load();
    play(p);
    p.key('Escape');
    p.hide(); p.show();
    if (close === 'Escape') p.$('levels').close(); // the browser's own Escape on a dialog
    else p.$(close).click();
    await p.advance(10);
    assert.equal(p.sw.state, 'play', close);
    assert.equal(p.sw.game.paused, false, close);
    assert.equal(p.$('intro').hidden, true, close);
  }
});

test('the clock stops throbbing red while the pause page is open', async () => {
  const p = await load();
  play(p);
  p.sw.game.timeLeft = 5.5;
  p.frame();
  assert.equal(p.$('clock').classList.contains('low'), true);
  p.key('Escape');
  p.frame();
  assert.equal(p.$('clock').classList.contains('low'), false);
});

test('a key held across a new level, or across the level page, does not start the level', async () => {
  const p = await load();
  play(p);
  events(p, { type: 'won', stars: 3 });
  await p.advance(3000);
  p.key('ArrowRight', 'ArrowRight'); // held: no keyup
  p.key('Enter', 'Enter');
  p.frame();
  assert.equal(p.sw.level, 1);
  assert.equal(p.sw.state, 'intro', 'the next level waits for a move');
  assert.equal(p.$('intro').hidden, false);
  p.keyUp('ArrowRight');
  // On the opening card: an arrow key and Escape in the same frame.
  p.key('ArrowRight', 'ArrowRight');
  p.key('Escape');
  p.frame();
  p.$('levels-close').click();
  await p.advance(10);
  p.frame();
  assert.equal(p.sw.state, 'intro');
});

test('a new level starts without the last one\'s confetti, words and pops', async () => {
  const p = await load({ realFx: true });
  play(p);
  events(p, { type: 'gulp', id: 0, value: 2, combo: 6, goal: false, kind: p.sw.game.items[0].kind }, { type: 'won', stars: 3 });
  await p.advance(1500); // the card shows while the confetti still falls
  assert.ok(p.fx.confetti.length && p.fx.words.length && p.fx.pops.length);
  p.$('end-next').click();
  assert.deepEqual([p.fx.confetti.length, p.fx.words.length, p.fx.pops.length, p.fx.rings.length], [0, 0, 0, 0]);
});

test('a new version waits while the finger that cleared the opening card is down', async () => {
  const p = await load({ live: 'v2' });
  p.$('gl').dispatch('pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
  await p.advance(4500);
  assert.deepEqual(p.calls.replaced, []);
});

test('P or Escape held down opens the pause page once, and does not close it', async () => {
  const p = await load();
  play(p);
  p.key('p', 'KeyP');
  assert.equal(p.$('levels').open, true);
  p.key('p', 'KeyP', { repeat: true });
  assert.equal(p.$('levels').open, true, 'P repeating');
  assert.equal(p.key('Escape', 'Escape', { repeat: true }).prevented, true, 'Escape repeating is kept from the dialog');
  p.$('resume').click();
  await p.advance(10);
  p.key('Escape', 'Escape', { repeat: true });
  assert.equal(p.$('levels').open, false, 'a held Escape does not open it again');
});

test('growing into the size, or a Gobble Star, ends "Size N eats this"', async () => {
  for (const grow of [{ type: 'size', size: 4 }, { type: 'pickup', kind: 'gulp' }]) {
    const p = await load();
    play(p);
    events(p, { type: 'tooBig', size: 4 });
    assert.equal(p.fx.tag.text, 'Size 4 eats this');
    events(p, grow);
    assert.equal(p.fx.tag.text, `Size ${p.sw.game.hole.size}`, grow.type);
  }
});

test('an arrow to a goal thing off to the side, with the hole just above the safe box, sits on that side (not by the hole)', async () => {
  const p = await load({ stored: { 'swallower.level': 2 } });
  play(p);
  const g = p.sw.game, h = g.hole;
  const bench = g.items.find(it => it.kind === 'bench');
  for (const it of g.items) if (it.kind === 'bench' && it !== bench) it.state = 'gone';
  // The hole at y 90, just above the box's top (60 + 34); the bench up and to the right.
  p.project = (x, _, z) => (x === bench.x && z === bench.z ? { x: 1200, y: 70, behind: false } : x === h.x && z === h.z ? { x: 500, y: 90, behind: false } : { x: 400, y: 500, behind: false });
  p.frame();
  const a = p.fx.arrows[0];
  assert.ok(Math.abs(a.x - 970) < 1e-6 && a.y === 94, `arrow at ${a.x},${a.y}, not on the right edge`);
  // Straight up from a hole on the box's top line: no 0/0.
  p.project = (x, _, z) => (x === bench.x && z === bench.z ? { x: 500, y: 10, behind: false } : x === h.x && z === h.z ? { x: 500, y: 94, behind: false } : { x: 400, y: 500, behind: false });
  p.frame();
  assert.ok(Number.isFinite(p.fx.arrows[0].x) && Number.isFinite(p.fx.arrows[0].y), `arrow at ${p.fx.arrows[0].x},${p.fx.arrows[0].y}`);
});

test('reopened after tapping the opening card away, untouched since: the new version loads', async () => {
  const p = await load();
  p.$('gl').dispatch('pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
  p.$('gl').dispatch('pointerup', { pointerId: 1 });
  assert.equal(p.sw.state, 'intro');
  assert.equal(p.$('intro').hidden, true);
  p.hide();
  await p.advance(31000);
  p.live = 'v2';
  p.show();
  await p.advance(100);
  assert.equal(p.calls.replaced.length, 1);
});

test('an arrow key held on the opening card keeps a new version from loading over it', async () => {
  const p = await load();
  p.key('ArrowRight', 'ArrowRight'); // pressed, the level starts on the next frame
  p.live = 'v2';
  await p.advance(4500);
  assert.deepEqual(p.calls.replaced, []);
});

test('a new version loading during the win flourish: no end card, chimes or Next after it', async () => {
  const p = await load({ stored: { 'swallower.level': 3 } });
  play(p);
  await p.advance(3500);
  events(p, { type: 'won', stars: 3 }); // its card is due 1.1 s or more from now
  p.key('Escape', 'Escape'); // the level page, opened during the flourish
  p.live = 'v2';
  await p.advance(600); // the check (4 s after opening) finds the new version
  assert.equal(p.sw.waiting, 'v2');
  // A level chosen on the page: the page closes, and the new version loads, card still due.
  p.$('levels').close(); p.sw.start(5);
  assert.equal(p.calls.replaced.length, 1);
  assert.equal(p.sw.state, 'gone');
  const sounds = p.calls.sound.length;
  await p.advance(5000);
  assert.equal(p.$('end').hidden, true, 'no end card');
  assert.equal(p.calls.sound.length, sounds, 'no chimes');
  p.key('p', 'KeyP');
  assert.equal(p.$('levels').open, false, 'the level page does not open over it');
});

test('the automated player does not steer while the level page pauses the game', async () => {
  const p = await load({ search: '?autoplay=sharp' });
  p.frame();
  p.key('Escape', 'Escape');
  assert.equal(p.sw.game.paused, true);
  const was = p.calls.steer;
  for (let i = 0; i < 10; i++) p.frame();
  assert.equal(p.calls.steer, was);
});

test('a thing needing another size shows its own "Size N eats this" at once', async () => {
  const p = await load();
  play(p);
  events(p, { type: 'tooBig', size: 4 });
  assert.equal(p.fx.tag.text, 'Size 4 eats this');
  await p.advance(300);
  events(p, { type: 'tooBig', size: 6 });
  assert.equal(p.fx.tag.text, 'Size 6 eats this');
});

test('the "Size N" badge over a goal thing goes while a Gobble Star lets the hole take it, and comes back after', async () => {
  const p = await load({ stored: { 'swallower.level': 2 } });
  play(p);
  const g = p.sw.game, h = g.hole;
  const kind = g.goals.find(q => sizeToFit(q.kind) > 1).kind;
  h.size = sizeToFit(kind) - 1;
  p.frame();
  assert.ok(p.fx.badges.length > 0, 'a badge while too big');
  h.gulpT = 3;
  p.frame();
  assert.equal(g.canEat(kind), true, `a Gobble Star at size ${h.size} takes a ${kind}`);
  assert.equal(p.fx.badges.length, 0, 'no badge while the Gobble Star takes it');
  h.gulpT = 0;
  p.frame();
  assert.ok(p.fx.badges.length > 0, 'back when the Gobble Star ends');
});

test('with storage blocked, a reload for a new version is remembered in the address: a page served old again does not reload in a loop', async () => {
  const p = await load({ blocked: true, live: 'v2' });
  await p.advance(4500);
  assert.equal(p.calls.replaced.length, 1);
  const to = new URL(p.calls.replaced[0]);
  assert.match(to.searchParams.get('updated') || '', /^v2@\d+$/);
  // The cache served v1 again: the page knows it already tried v2 a moment ago.
  const again = await load({ blocked: true, live: 'v2', search: to.search });
  await again.advance(4500);
  assert.deepEqual(again.calls.replaced, [], 'no second reload within the minute');
  await again.advance(60000);
  again.hide(); await again.advance(31000); again.show(); await again.advance(100);
  assert.equal(again.calls.replaced.length, 1, 'a minute on, it tries again');
  // v2 itself: nothing to do.
  const done = await load({ blocked: true, build: 'v2', live: 'v2', search: to.search });
  await done.advance(4500);
  assert.deepEqual(done.calls.replaced, []);
});

test('the size tag stays on the screen when the hole is at the front edge or a side', async () => {
  const p = await load({ realFx: true });
  for (const [x, y] of [[500, 830], [-20, 400], [1040, 790]]) {
    const [tx, ty] = p.fx.tagAt(x, y, 140);
    assert.ok(tx - 70 >= 0 && tx + 70 <= 1000 && ty - 13 >= 0 && ty + 13 <= 800, `${x},${y}: tag at ${tx},${ty}`);
  }
  assert.deepEqual(p.fx.tagAt(500, 400, 140), [500, 400], 'in the middle it is where it was');
});

// ---------- the finger, the pinch, and how a size up and a sting look ----------
const down = (p, id, x, y) => p.$('gl').dispatch('pointerdown', { pointerId: id, isPrimary: id === 1, clientX: x, clientY: y });
const move = (p, id, x, y) => p.$('gl').dispatch('pointermove', { pointerId: id, clientX: x, clientY: y });
const up = (p, id) => p.$('gl').dispatch('pointerup', { pointerId: id });
const steer = p => { p.frame(); return [p.sw.game.ix, p.sw.game.iz]; };

test('the finger on a 390-wide phone: full speed within a 35-pixel drag, straight the way it drags, and turning round is at once', async () => {
  const p = await load();
  play(p);
  p.fx.w = 390; p.fx.h = 844;
  down(p, 1, 200, 500);
  move(p, 1, 203, 500);
  assert.deepEqual(steer(p), [0, 0], 'a 3-pixel wobble moves nothing');
  move(p, 1, 212, 516); // 20 pixels, down and right
  let [x, z] = steer(p);
  assert.ok(Math.hypot(x, z) > 0.5 && Math.hypot(x, z) < 0.9, `20 pixels is part speed: ${Math.hypot(x, z)}`);
  assert.ok(Math.abs(z / x - 16 / 12) < 1e-9, 'the way it drags');
  move(p, 1, 221, 528); // 35 pixels
  [x, z] = steer(p);
  assert.ok(Math.hypot(x, z) > 0.98 && Math.abs(z / x - 28 / 21) < 1e-9, `35 pixels is full speed: ${x}, ${z}`);
  up(p, 1);
  // Past full speed, where it landed follows the finger: 40 pixels back is already the other way.
  down(p, 1, 200, 500);
  move(p, 1, 300, 500);
  assert.ok(steer(p)[0] > 0.98);
  move(p, 1, 260, 500);
  assert.ok(steer(p)[0] < 0, '40 pixels back goes back');
  move(p, 1, 225, 500);
  assert.ok(steer(p)[0] < -0.98, '75 pixels back is full speed back');
  up(p, 1);
  assert.deepEqual(steer(p), [0, 0], 'lifted: still');
  // The keys still steer.
  p.key('ArrowUp', 'ArrowUp');
  assert.deepEqual(steer(p), [0, -1]);
  p.keyUp('ArrowUp');
});

test('two fingers pinch the camera nearer or further, 0.7 to 1.6, kept on the device; steering waits meanwhile, and the finger left steers on from where it is', async () => {
  const p = await load();
  play(p);
  p.fx.w = 390; p.fx.h = 844;
  assert.equal(p.sw.view.zoom, 1);
  down(p, 1, 100, 400);
  move(p, 1, 140, 400);
  assert.ok(steer(p)[0] > 0.98);
  down(p, 2, 300, 400);
  assert.deepEqual(steer(p), [0, 0], 'two fingers down: no steering');
  move(p, 2, 340, 400); // spread 160 to 200: nearer
  assert.ok(Math.abs(p.sw.view.zoom - 0.8) < 1e-9);
  move(p, 2, 900, 400);
  assert.equal(p.sw.view.zoom, ZOOM_MIN);
  assert.equal(p.store.get('swallower.zoom'), '0.700');
  move(p, 2, 160, 400); // spread 20: as far as it goes
  assert.equal(p.sw.view.zoom, ZOOM_MAX);
  assert.deepEqual(steer(p), [0, 0]);
  up(p, 2);
  assert.deepEqual(steer(p), [0, 0], 'the finger left does not jump');
  move(p, 1, 180, 400);
  assert.ok(steer(p)[0] > 0.98, 'and steers from where it was');
  up(p, 1);
  // Kept on the device; anything odd kept there is 1.
  for (const [kept, z] of [['1.6', 1.6], ['1.2', 1.2], ['9', ZOOM_MAX], ['0.1', ZOOM_MIN], ['0', 1], ['abc', 1]]) {
    const q = await load({ stored: { 'swallower.zoom': kept } });
    play(q);
    assert.equal(q.sw.view.zoom, z, `kept ${kept}`);
  }
});

test('a quick two-finger tap twice puts the zoom back to 1; one, or a slow pair, does not', async () => {
  const p = await load({ stored: { 'swallower.zoom': '1.4' } });
  play(p);
  const tap = async ms => { down(p, 1, 100, 400); down(p, 2, 200, 400); await p.advance(ms); up(p, 1); up(p, 2); };
  await tap(100);
  assert.equal(p.sw.view.zoom, 1.4, 'one tap');
  await p.advance(700);
  await tap(100);
  assert.equal(p.sw.view.zoom, 1.4, 'the second too late');
  await p.advance(200);
  await tap(400);
  assert.equal(p.sw.view.zoom, 1.4, 'the second held too long');
  await tap(100);
  await p.advance(200);
  await tap(100);
  assert.equal(p.sw.view.zoom, 1, 'two quick taps');
  assert.equal(p.store.get('swallower.zoom'), '1.000');
});

test('the mouse wheel, and a trackpad\'s pinch, zoom on a desktop within the same limits', async () => {
  const p = await load();
  play(p);
  const wheel = (deltaY, more = {}) => p.$('gl').dispatch('wheel', { deltaY, deltaMode: 0, ...more });
  wheel(100);
  assert.ok(p.sw.view.zoom > 1.1 && p.sw.view.zoom < 1.2, `down a notch: further, ${p.sw.view.zoom}`);
  wheel(-200);
  assert.ok(p.sw.view.zoom < 1 && p.sw.view.zoom > 0.8, `up two: nearer, ${p.sw.view.zoom}`);
  wheel(-20, { ctrlKey: true }); // fingers spread on a trackpad
  assert.ok(p.sw.view.zoom < 0.8);
  wheel(1e5);
  assert.equal(p.sw.view.zoom, ZOOM_MAX);
  wheel(-1e5);
  assert.equal(p.sw.view.zoom, ZOOM_MIN);
  wheel(30, { deltaMode: 1 }); // lines, not pixels
  assert.ok(p.sw.view.zoom > ZOOM_MIN * 1.9);
});

test('a size up: a ring from the rim out to twice the hole in 0.38 s that rides with the hole, and "Size N!" for 0.6 s', async () => {
  const p = await load({ realFx: true });
  p.project = (x, y, z) => ({ x: 500 + x * 50, y: 400 + z * 50, behind: false });
  play(p);
  const h = p.sw.game.hole, r = h.R * 50;
  events(p, { type: 'size', size: 2 });
  const ring = p.fx.rings.find(q => q.color === '#ffd23f');
  assert.ok(ring, 'a ring');
  assert.ok(Math.abs(ring.r0 - r) < 1e-6 && Math.abs(ring.r1 - 2 * r) < 1e-6 && ring.life === 0.38, `${ring.r0} to ${ring.r1} in ${ring.life}`);
  assert.ok(Math.abs(ring.at - r) < 1e-6, 'riding with the hole');
  const word = p.fx.words.find(w => w.text === 'Size 2!');
  assert.ok(word && word.life === 0.6 && word.color === '#ffd23f');
  h.x += 1; p.frame();
  assert.ok(Math.abs(p.fx.hole.x - (500 + h.x * 50)) < 1e-6, 'the ring is drawn where the hole is now');
});

test('a sting: the seconds it took fly from the hole to the clock in 0.4 s', async () => {
  const p = await load({ realFx: true });
  p.project = (x, y, z) => ({ x: 500 + x * 50, y: 400 + z * 50, behind: false });
  p.$('clock').getBoundingClientRect = () => ({ top: 10, bottom: 50, left: 450, right: 550 });
  play(p);
  const h = p.sw.game.hole;
  h.vx = 0; h.vz = 0; // still, so where it was is where it is
  events(p, { type: 'ouch', took: 4.6, kinds: [] });
  const pop = p.fx.pops.find(q => q.to);
  assert.ok(pop, 'a flying pop');
  assert.equal(pop.text, '−5 s');
  assert.ok(Math.abs(pop.x0 - (500 + h.x * 50)) < 1e-6 && Math.abs(pop.y0 - (400 + h.z * 50 - h.R * 45)) < 1e-6, 'from just above the hole');
  assert.deepEqual({ ...pop.to }, { x: 500, y: 30, life: 0.4 }, 'to the clock\'s middle in 0.4 s');
  for (let i = 0; i < 25 && p.fx.pops.includes(pop); i++) p.frame(20);
  assert.ok(!p.fx.pops.includes(pop), 'gone by 0.4 s');
  assert.ok(pop.t >= 0.4 && pop.t < 0.44, `landed at ${pop.t}`);
  assert.ok(p.fx.rings.some(q => q.x === 500 && q.y === 30), 'a ring at the clock as it lands');
});
