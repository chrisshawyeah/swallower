// Swallower's page: the finger, the game loop, the goal list and clock, the cards between levels,
// the page of every level, saving, sound, and loading a new version when the game is reopened.
// The rules live in js/logic.js, the drawing in js/render.js and js/fx.js.
import { LEVELS, KINDS, WORLDS, buildLevel } from './levels.js';
import { Game, sizeToFit, STING_COST } from './logic.js';
import { Sound, Buzz } from './audio.js';
import { Fx } from './fx.js';
import { Render } from './render.js';
import { Driver } from './bot.js';
import { ZOOM_MIN, ZOOM_MAX } from './camera.js';

const $ = id => document.getElementById(id);
const KEY = {
  level: 'swallower.level',     // the level being played (0-based)
  stars: 'swallower.stars',     // the best stars won on each level, "3,2,0,..."
  sound: 'swallower.sound',     // "0" when the sound is off
  update: 'swallower.update-to', // the version the page last reloaded to load, and when
  zoom: 'swallower.zoom',       // the pinch: how far back the camera stands, 1 as it comes
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch { /* storage blocked */ } },
  remove(k) { try { localStorage.removeItem(k); } catch { /* storage blocked */ } },
};
const BUILD = document.querySelector('meta[name="build"]')?.content || 'dev';
const params = new URLSearchParams(location.search);
const AUTOPLAY = params.get('autoplay'); // "sharp" or "casual": the automated player has the finger (checks only)
// ?bench=10000 plays a stress board of that many crumbs instead of the level (js/bench.js), for the
// frame-time check (tools/perf.mjs) only; its module loads only then (see the end of this file).
let benchBoard = null;

const STEP = 1 / 60;        // the rules advance in steps this long
const DEAD = 4;             // pixels of drag that do nothing yet
const CHEERS = [[6, 'Yum!'], [12, 'Munch!'], [20, 'Gobble!'], [30, 'Feast!'], [45, 'Bottomless!']];
const PICKUP_WORDS = { gulp: 'Gobble Star!', clock: '+10 seconds!', magnet: 'Magnet!' };

const sound = new Sound();
const buzz = new Buzz($('haptic'));
const fx = new Fx($('fx'));
let render;
try { render = new Render($('gl')); } catch (e) {
  $('loading').querySelector('b').textContent = 'This browser cannot draw the game (WebGL is off)';
  throw e;
}

let current = 0, game = null, state = 'loading', driver = null;
let bestStars = String(store.get(KEY.stars) || '').split(',').map(Number).map(n => (Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0));
while (bestStars.length < LEVELS.length) bestStars.push(0);
bestStars.length = LEVELS.length;
let endTimer = 0, lastSecond = -1, tagHot = 0, tagText = '', tagSize = 0;
// Crumbs are worth a fraction of a point each: their points rise as a whole "+1" once they add up
// to one, not as a pile of "+0.15".
let crumbPoints = 0;

// ---------- sound and its button ----------
const soundBtn = $('sound');
function setSound(on) {
  sound.on = on; buzz.on = on;
  soundBtn.setAttribute('aria-pressed', String(on));
  store.set(KEY.sound, on ? '1' : '0');
}
setSound(store.get(KEY.sound) !== '0');
soundBtn.addEventListener('click', () => { sound.unlock(); setSound(!sound.on); sound.tap(); });
// Sound starts on the first tap anywhere (browsers allow it only then).
for (const type of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(type, () => sound.unlock(), { capture: true, passive: true });

// ---------- the goal list and the clock ----------
const goalsEl = $('goals');
function drawGoals() {
  goalsEl.innerHTML = game.goals.map(g => `<li data-kind="${g.kind}"><img alt="" src="${render.icon(g.kind)}"><b><span>${g.count - g.got}</span></b>` +
    (sizeToFit(g.kind) > 1 ? `<i class="need">size ${sizeToFit(g.kind)}</i>` : '') + '</li>').join('');
  markReady();
  goalsEl.setAttribute('aria-label', 'Swallow ' + game.goals.map(g => `${g.count} ${g.count === 1 ? KINDS[g.kind].name : KINDS[g.kind].names}`).join(' and '));
}
// A goal thing still too big for the hole shows the size that takes it; the badge goes once the
// hole takes it, at that size or wider with a Gobble Star (and comes back when the Gobble Star ends).
function markReady() {
  for (const li of goalsEl.children) li.classList.toggle('ready', game.canEat(li.dataset.kind));
}
function bumpGoal(kind) {
  const li = goalsEl.querySelector(`[data-kind="${kind}"]`);
  if (!li) return;
  const g = game.goals.find(q => q.kind === kind);
  li.querySelector('span').textContent = Math.max(0, g.count - g.got);
  li.classList.toggle('done', g.got >= g.count);
  li.classList.remove('bump'); void li.offsetWidth; li.classList.add('bump');
}
const clockEl = $('clock'), clockText = $('clock-text');
function drawClock() {
  const s = Math.ceil(game.timeLeft);
  clockEl.classList.toggle('low', state === 'play' && !game.paused && s <= 10); // and off the moment play stops
  if (s === lastSecond) return;
  if (state === 'play' && s <= 10 && s > 0 && lastSecond > s) { sound.tick(s <= 5); }
  lastSecond = s;
  clockText.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------- starting a level ----------
const intro = $('intro');
const goalWords = goals => goals.map(g => (g.count === 1 ? `the ${KINDS[g.kind].name}` : `${g.count} ${KINDS[g.kind].names}`))
  .join(goals.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1');
function start(n) {
  n = Math.max(0, Math.min(LEVELS.length - 1, n));
  if (newBuild && reloadAt(n)) return; // a level boundary: a new version loads now
  clearTimeout(endTimer);
  tagHot = 0; crumbPoints = 0;
  touch = null; keys.clear(); fingers.clear(); pinch = null; // a finger or key held from the last level does not start this one
  fx.clear();
  current = n;
  store.set(KEY.level, n);
  game = benchBoard ? benchBoard() : new Game(n);
  driver = AUTOPLAY ? new Driver(game, { style: AUTOPLAY === 'casual' ? 'casual' : 'sharp' }) : null;
  render.load(game);
  const world = WORLDS[game.lv.world];
  // The page behind the game, and the phone's bar above it, take the scene's sky.
  document.documentElement.style.background = document.body.style.background = world.sky;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', world.sky);
  $('level-name').textContent = `Level ${n + 1}`;
  $('world-name').textContent = world.name;
  drawGoals();
  lastSecond = -1; drawClock();
  $('end').hidden = true;
  $('intro-world').textContent = world.name;
  $('intro-title').textContent = `Level ${n + 1}`;
  $('intro-goal').textContent = `Swallow ${goalWords(game.goals)}`;
  $('intro-icons').innerHTML = game.goals.map(g => `<li><img alt="" src="${render.icon(g.kind)}">${g.count}</li>`).join('');
  $('intro-hints').innerHTML = hintsFor(n).slice(0, 3).map(([icon, text]) => `<li>${icon}<span>${text}</span></li>`).join('');
  intro.hidden = false;
  state = 'intro';
  $('sr').textContent = `Level ${n + 1}. Swallow ${goalWords(game.goals)}.`;
}

// The opening card's tips, each with its picture: how to move (level 1), what to grow into, the
// prickle balls, and each pickup the first time a level has it.
const FINGER = '<svg class="hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2L4 15.5a1.6 1.6 0 0 1 2.4-2.1L9 15V11"/></svg>';
const PICKUP_TIPS = { gulp: 'A gold star makes the hole bigger for 6 seconds', clock: 'A clock gives you 10 more seconds', magnet: 'A magnet pulls things in for 5 seconds' };
const desktop = matchMedia('(hover: hover) and (pointer: fine)').matches;
function hintsFor(n) {
  const out = [];
  const img = kind => `<img alt="" src="${render.icon(kind)}">`;
  if (n === 0) out.push([FINGER, desktop ? 'Arrow keys, or drag anywhere, to move the hole' : 'Drag anywhere to move the hole']);
  const big = game.goals.filter(g => sizeToFit(g.kind) > 1).sort((a, b) => sizeToFit(b.kind) - sizeToFit(a.kind))[0];
  if (big) out.push([img(big.kind), `Grow to size ${sizeToFit(big.kind)} to swallow ${big.count === 1 ? 'the ' + KINDS[big.kind].name : 'the ' + KINDS[big.kind].names}`]);
  if (game.items.some(i => i.kind === 'grump')) out.push([img('grump'), `Steer round the purple prickle balls: each one the hole runs over costs ${STING_COST} seconds`]);
  for (const kind of ['gulp', 'clock', 'magnet']) {
    const first = LEVELS.findIndex((_, k) => k <= n && buildLevelKinds(k).has(kind));
    if (first === n) out.push([img(kind), PICKUP_TIPS[kind]]);
  }
  if (!out.length) out.push([FINGER, desktop ? 'Arrow keys, or drag anywhere, to move the hole' : 'Drag anywhere to move the hole']);
  return out;
}
const kindsCache = new Map();
function buildLevelKinds(k) {
  if (!kindsCache.has(k)) kindsCache.set(k, new Set(buildLevel(k).items.map(i => i.kind)));
  return kindsCache.get(k);
}

// ---------- the finger ----------
// A floating stick: put a finger down anywhere and drag; the hole goes that way, faster the
// further the finger is from where it landed, full speed at reach() pixels. Beyond that, where it
// landed follows the finger, so turning round is instant. The reach is a short drag (34 pixels on
// a 390-wide phone), so the hole answers the finger at once.
let touch = null; // { id, ax, ay, x, y }
let touchedAt = 0;
const keys = new Set();
const gl = $('gl');
const reach = () => Math.max(28, Math.min(44, 0.088 * Math.min(fx.w, fx.h)));
// The pinch: two fingers set how far back the camera stands, ZOOM_MIN (nearer) to ZOOM_MAX
// (further), kept on the device; a quick two-finger tap twice puts it back to 1. The mouse wheel,
// and a trackpad's pinch, do the same on a desktop. Steering waits while two fingers are down,
// and the finger left steers again from where it is, so nothing jumps. The page itself never
// zooms, and the hole's speed never follows the zoom.
const clampZoom = z => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number.isFinite(z) && z > 0 ? z : 1));
function setZoom(z) { render.zoom = clampZoom(z); store.set(KEY.zoom, render.zoom.toFixed(3)); }
render.zoom = clampZoom(Number(store.get(KEY.zoom) || 1));
const fingers = new Map(); // every finger down on the board: id -> { x, y }
let pinch = null;          // { d0, z0, t0 }: the fingers' spread, the zoom and the time when it began
let twoTapAt = 0;          // when the last quick two-finger tap ended
const spread = () => { const [a, b] = fingers.values(); return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)); };
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(type, e => e.preventDefault()); // Safari's own page zoom
gl.addEventListener('wheel', e => {
  e.preventDefault();
  const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1); // lines or pages, in pixels
  setZoom(render.zoom * Math.exp(px * (e.ctrlKey ? 0.01 : 0.0015))); // a trackpad's pinch comes as small steps with Ctrl
}, { passive: false });
gl.addEventListener('pointerdown', e => {
  if (e.isPrimary) fingers.clear(); // the first finger of a new touch: none of the old ones is still down
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) {
    pinch = { d0: spread(), z0: render.zoom, t0: Date.now() };
    touch = null;
    try { gl.setPointerCapture(e.pointerId); } catch { /* not every browser */ }
    e.preventDefault();
    return;
  }
  if (touch || pinch || !game || (state !== 'play' && state !== 'intro' && state !== 'paused')) return;
  touchedAt = Date.now();
  touch = { id: e.pointerId, ax: e.clientX, ay: e.clientY, x: e.clientX, y: e.clientY };
  try { gl.setPointerCapture(e.pointerId); } catch { /* not every browser */ }
  if (state === 'paused') { state = 'play'; game.paused = false; intro.hidden = true; }
  if (state === 'intro') intro.hidden = true; // a tap clears the card; the clock starts at the first move
  e.preventDefault();
});
gl.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId);
  if (f) { f.x = e.clientX; f.y = e.clientY; }
  if (pinch) { if (fingers.size >= 2) setZoom(pinch.z0 * (pinch.d0 / spread())); return; }
  if (!touch || e.pointerId !== touch.id) return;
  touch.x = e.clientX; touch.y = e.clientY;
  const dx = touch.x - touch.ax, dy = touch.y - touch.ay, d = Math.hypot(dx, dy), r = reach();
  if (d > r) { touch.ax = touch.x - (dx / d) * r; touch.ay = touch.y - (dy / d) * r; }
});
const lift = e => {
  fingers.delete(e.pointerId);
  if (pinch) {
    if (fingers.size >= 2) return;
    // A quick two-finger tap that hardly zoomed, twice within half a second, puts the zoom back to 1.
    if (Date.now() - pinch.t0 < 250 && Math.abs(render.zoom - pinch.z0) < 0.03) {
      if (Date.now() - twoTapAt < 500) { setZoom(1); twoTapAt = 0; } else twoTapAt = Date.now();
    }
    pinch = null;
    const [id, p] = [...fingers][0] || [];
    touch = p && (state === 'play' || state === 'intro') ? { id, ax: p.x, ay: p.y, x: p.x, y: p.y } : null;
    return;
  }
  if (touch && e.pointerId === touch.id) touch = null;
};
gl.addEventListener('pointerup', lift);
gl.addEventListener('pointercancel', lift);
gl.addEventListener('lostpointercapture', lift);
gl.addEventListener('contextmenu', e => e.preventDefault());
const KEYMAP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; // the browser's own shortcuts
  if (e.repeat && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) { e.preventDefault(); return; } // held down, the page opens or closes once
  if (levelsBox.open) { if (e.key === 'p' || e.key === 'P') { e.preventDefault(); $('resume').click(); } return; } // P again carries on (Escape closes it by itself)
  if (KEYMAP[e.code]) {
    keys.add(e.code); e.preventDefault();
    touchedAt = Date.now();
    if (state === 'paused') { state = 'play'; game.paused = false; intro.hidden = true; }
  }
  if ((e.key === 'Enter' || e.key === ' ') && !$('end').hidden && !e.target.closest?.('button, a')) { e.preventDefault(); $('end-next').click(); } // a focused button takes its own key
  if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && game) { e.preventDefault(); openLevels(); } // the level page is the pause
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); touch = null; fingers.clear(); pinch = null; });
// The finger as a direction on the board: screen right is +x, screen down is +z.
function fingerInput() {
  let x = 0, z = 0;
  for (const k of keys) { x += KEYMAP[k][0]; z += KEYMAP[k][1]; }
  if (x || z) { const l = Math.hypot(x, z); return [x / l, z / l]; }
  if (!touch) return [0, 0];
  const dx = touch.x - touch.ax, dy = touch.y - touch.ay, d = Math.hypot(dx, dy);
  if (d < DEAD) return [0, 0];
  const m = Math.min(1, (d - DEAD) / (reach() - DEAD)) ** 0.8;
  return [(dx / d) * m, (dy / d) * m];
}

// ---------- the loop ----------
let last = performance.now(), acc = 0, warmTick = 0, warmNext = 0;
// What each frame's own work cost, the last 600 frames, for the frame-time check (tools/perf.mjs):
// the whole frame, one step of the rules with the page's answer to it (sounds, numbers; a slow frame
// runs several), the rules' step alone, the drawing (setting up every thing's place, and the calls to
// the graphics), and the triangles the graphics drew (shadows included).
const cost = { frame: new Float32Array(600), step: new Float32Array(600), rules: new Float32Array(600), draw: new Float32Array(600), tris: new Float32Array(600), n: 0 };
let stepMs = 0, rulesMs = 0, drawMs = 0, drawnTris = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const t0 = performance.now();
  stepMs = 0; rulesMs = 0; drawMs = 0; drawnTris = 0;
  work(now);
  const i = cost.n++ % 600;
  cost.frame[i] = performance.now() - t0; cost.step[i] = stepMs; cost.rules[i] = rulesMs; cost.draw[i] = drawMs; cost.tris[i] = drawnTris;
}
function work(now) {
  // A late frame (a busy phone, a slow browser) catches the rules up to the clock, up to a tenth of
  // a second at a time, rather than letting the game slow down.
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // the first frame's time can be before `last`
  last = now;
  if (!game || state === 'loading' || state === 'gone') return;
  const steering = !game.paused && (state === 'play' || state === 'intro'); // the open level page pauses
  if (driver && steering) game.input(...driver.steer(dt));
  else if (steering) game.input(...fingerInput());
  else game.input(0, 0);
  if (state === 'intro' && game.started) { state = 'play'; intro.hidden = true; }
  acc += dt;
  let steps = 0;
  const t1 = performance.now();
  while (acc >= STEP && steps < 8) { const r = performance.now(), ev = game.step(STEP); rulesMs += performance.now() - r; handle(ev); acc -= STEP; steps++; }
  if (steps === 8) acc = 0;
  const t2 = performance.now();
  stepMs = steps ? (t2 - t1) / steps : 0;
  rulesMs = steps ? rulesMs / steps : 0;
  render.update(dt, game);
  drawnTris = render.renderer?.info.render.triangles ?? 0; // (the page checks' stand-in draws nothing)
  overlay(dt);
  drawMs = performance.now() - t2;
  // While nobody is playing (the opening card, a card between levels), the level page's pictures
  // are drawn one at a time, so opening the page later does not stall.
  if ((state === 'intro' || state === 'won' || state === 'lost') && ++warmTick % 8 === 0 && warmNext < LEVELS.length) render.icon(tileKind(warmNext++));
  drawClock();
}

function handle(events) {
  for (const e of events) {
    const it = e.id !== undefined ? game.items[e.id] : null;
    const at = it ? render.project(it.x, 0.3, it.z) : null;
    if (e.type === 'gulp') {
      const big = e.value >= 6;
      sound.gulp(e.combo, big);
      buzz.tick(big ? 0 : 70);
      render.gulp(e.value >= 4);
      if (e.value >= 1) fx.pop(at.x, at.y - 10, `+${e.value}`, e.goal ? 'gold' : 'plain');
      else if ((crumbPoints += e.value) >= 1 - 1e-9) {
        const whole = Math.floor(crumbPoints + 1e-9);
        crumbPoints -= whole;
        fx.pop(at.x, at.y - 10, `+${whole}`, e.goal ? 'gold' : 'plain');
      }
      if (e.value >= 4) { const c = holeOnScreen(); fx.ring(c.x, c.y, '#ffffff', c.r * 0.9, c.r * 1.6, 0.35, 5, true); }
      if (e.goal) bumpGoal(e.kind);
      for (const [n, w] of CHEERS) if (e.combo === n) fx.word(w, '#ffffff', 40);
    } else if (e.type === 'size') {
      render.sizeUp(); sound.sizeUp(); buzz.tick(0);
      tagHot = 0; // "Size N eats this" may be this size now
      // A ring from the rim out to twice the hole in 0.38 s, riding with the hole, and the new size
      // for 0.6 s; the camera holds still a moment (js/render.js), so the hole is seen to grow.
      { const c = holeOnScreen(); fx.ring(c.x, c.y, '#ffd23f', c.r, c.r * 2, 0.38, 9, true); }
      fx.word(e.starving ? `Starving! Size ${e.size}` : `Size ${e.size}!`, '#ffd23f', 46, 0.6);
      markReady();
    } else if (e.type === 'goal') {
      sound.goal();
    } else if (e.type === 'tooBig') {
      // A thing needing another size shows its own at once; the same size keeps the tag as it is.
      if (Date.now() - tagHot > 1500 || e.size !== tagSize) { tagHot = Date.now(); tagSize = e.size; tagText = `Size ${e.size} eats this`; }
    } else if (e.type === 'ouch') {
      sound.ouch(); buzz.tick(0);
      fx.word('Ouch!', '#c58cff', 48);
      // It costs time, never size: the seconds it took fly from the hole to the clock in 0.4 s.
      if (e.took > 0) {
        const c = holeOnScreen(), k = clockEl.getBoundingClientRect();
        fx.pop(c.x, c.y - c.r * 0.9, `−${Math.round(e.took)} s`, 'bad', { x: (k.left + k.right) / 2, y: (k.top + k.bottom) / 2, life: 0.4 });
      }
      markReady();
    } else if (e.type === 'pickup') {
      sound.pickup(); buzz.tick(0);
      if (e.kind === 'gulp') tagHot = 0;
      fx.word(PICKUP_WORDS[e.kind], '#ffd23f', 42);
    } else if (e.type === 'won') {
      won(e.stars);
    } else if (e.type === 'lost') {
      lost();
    }
  }
}

// Where the hole's mouth is on the screen, and its radius there in pixels.
function holeOnScreen() {
  const h = game.hole, c = render.project(h.x, 0, h.z), e = render.project(h.x + h.R, 0, h.z);
  return { x: c.x, y: c.y, r: Math.abs(e.x - c.x) };
}

// The hole's size tag, arrows to goal things out of sight, and the finger's ring.
function overlay(dt) {
  const h = game.hole;
  fx.hole = holeOnScreen(); // the rings that ride with the hole
  if (state === 'play' || state === 'intro') {
    markReady(); // a Gobble Star coming and going changes what the hole takes
    const p = render.project(h.x, 0, h.z + h.R * 1.35);
    const hot = Date.now() - tagHot < 1500;
    fx.tag = { x: p.x, y: p.y + 16, text: hot ? tagText : `Size ${h.size}`, hot };
    fx.arrows = [];
    fx.badges = [];
    // Badges over goal things still too big for the hole.
    for (const g of game.goals) {
      const need = sizeToFit(g.kind);
      if (g.got >= g.count || game.canEat(g.kind)) continue;
      for (const it of game.items) {
        if (it.kind !== g.kind || it.state !== 'ground') continue;
        const q = render.project(it.x, KINDS[it.kind].h + 0.25, it.z);
        if (!q.behind && q.x > 0 && q.x < fx.w && q.y > goalsEl.getBoundingClientRect().bottom + 24 && q.y < fx.h) fx.badges.push({ x: q.x, y: q.y, text: `Size ${need}` });
      }
    }
    const top = goalsEl.getBoundingClientRect().bottom + 34, edge = 30;
    for (const g of game.goals) {
      if (g.got >= g.count) continue;
      let best = null, bd = Infinity;
      for (const it of game.items) {
        if (it.kind !== g.kind || it.state !== 'ground') continue;
        const d = Math.hypot(it.x - h.x, it.z - h.z);
        if (d < bd) { bd = d; best = it; }
      }
      if (!best) continue;
      const q = render.project(best.x, 0.2, best.z);
      if (!q.behind && q.x > edge && q.x < fx.w - edge && q.y > top && q.y < fx.h - edge) continue;
      const c = render.project(h.x, 0, h.z);
      // A thing behind the camera shows mirrored: the way to it is the other way.
      const ang = q.behind ? Math.atan2(c.y - q.y, c.x - q.x) : Math.atan2(q.y - c.y, q.x - c.x);
      // Where the line from the hole to it leaves the safe box, kept inside the box (the hole can be
      // outside it, under the goal bar).
      const bx0 = edge, bx1 = fx.w - edge, by0 = top, by1 = fx.h - edge;
      // A side the hole is already beyond, the line heading further out, does not stop it (its
      // distance is negative); the clamp below keeps the arrow on that side of the box.
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const tx = cs > 1e-9 ? (bx1 - c.x) / cs : cs < -1e-9 ? (bx0 - c.x) / cs : Infinity;
      const ty = sn > 1e-9 ? (by1 - c.y) / sn : sn < -1e-9 ? (by0 - c.y) / sn : Infinity;
      const ahead = Math.min(tx >= 0 ? tx : Infinity, ty >= 0 ? ty : Infinity), t = Number.isFinite(ahead) ? ahead : 0;
      fx.arrows.push({ x: Math.max(bx0, Math.min(bx1, c.x + cs * t)), y: Math.max(by0, Math.min(by1, c.y + sn * t)), angle: ang, icon: render.icon(g.kind) });
    }
  } else { fx.tag = null; fx.arrows = []; fx.badges = []; }
  if (state === 'intro' && !intro.hidden) fx.arrows = [];
  fx.finger = touch && state === 'play' && !driver ? { ax: touch.ax, ay: touch.ay, x: touch.x, y: touch.y, reach: reach() } : null;
  fx.draw(dt);
}

// ---------- the end of a level ----------
function won(stars) {
  state = 'won';
  touch = null;
  if (stars > bestStars[current]) { bestStars[current] = stars; store.set(KEY.stars, bestStars.join(',')); }
  const slurped = game.finale();
  if (current === LEVELS.length - 1) sound.allClear(); else sound.win();
  buzz.tick(0);
  fx.party();
  fx.word(stars === 3 ? 'Perfect!' : 'Swallowed!', '#ffd23f', 52);
  endTimer = setTimeout(() => showEnd(true, stars), 1100 + Math.min(slurped, 20) * 25);
}
function lost() {
  state = 'lost';
  touch = null;
  sound.lose();
  fx.word('Out of time!', '#ff8f9a', 44);
  endTimer = setTimeout(() => showEnd(false, 0), 900);
}
// How much of the goal list was swallowed, 0 to 1.
const closeness = () => game.goals.reduce((a, g) => a + Math.min(g.got, g.count), 0) / game.goals.reduce((a, g) => a + g.count, 0);
function showEnd(win, stars) {
  if (state === 'gone') return; // a new version is loading
  // The level page opened during the flourish: the card waits for it to close (unless a level starts).
  if (levelsBox.open) { levelsBox.addEventListener('close', () => { if (state === 'won' || state === 'lost') showEnd(win, stars); }, { once: true }); return; }
  const last = current === LEVELS.length - 1;
  $('end-title').textContent = win ? (last ? 'All 20 levels swallowed!' : `Level ${current + 1} done!`) : 'Out of time!';
  const starEls = $('end-stars').children;
  $('end-stars').hidden = !win;
  for (let k = 0; k < 3; k++) { starEls[k].className = ''; if (win && k < stars) { void starEls[k].offsetWidth; starEls[k].className = 'on'; sound.star(k); } }
  const spare = Math.ceil(game.timeLeft);
  $('end-sub').textContent = win
    ? (last ? `${bestStars.reduce((a, b) => a + b, 0)} of ${LEVELS.length * 3} stars. ${spare} seconds to spare.` : `${spare} second${spare === 1 ? '' : 's'} to spare · ${game.swallowed} swallowed · size ${game.hole.size}`)
    : (closeness() >= 0.8 ? 'So close! Still to swallow:' : 'Still to swallow:');
  $('end-missing').innerHTML = win ? '' : game.missing().map(m => `<li><img alt="" src="${render.icon(m.kind)}">${m.left}</li>`).join('');
  $('end-again').textContent = win ? 'Play again' : 'Levels';
  $('end-next').textContent = win ? (last ? 'Play level 1' : 'Next level') : 'Try again';
  $('end').hidden = false;
  $('end-next').focus({ preventScroll: true });
  $('sr').textContent = win ? `Level ${current + 1} done with ${stars} star${stars === 1 ? '' : 's'}.` : 'Out of time.';
  if (newBuild) loadNewBuildWhenFree();
  if (AUTOPLAY) endTimer = setTimeout(() => $('end-next').click(), 1200);
}
$('end-next').addEventListener('click', () => {
  sound.tap();
  if (state === 'won') start(current === LEVELS.length - 1 ? 0 : current + 1);
  else start(current);
});
$('end-again').addEventListener('click', () => {
  sound.tap();
  if (state === 'won') start(current); else openLevels();
});

// ---------- every level ----------
const levelsBox = $('levels');
// Chris's other games, a card each under the levels: one line a game. They live on the same site,
// so a plain link opens one in place.
const MORE_GAMES = [
  { name: 'Blockers', line: 'pop the cube sculptures', href: 'https://chrisshawyeah.github.io/voxel-pop/' },
  { name: 'Tiddier', line: 'tidy the room', href: 'https://chrisshawyeah.github.io/cubby-crew/' },
];
$('more-games').innerHTML = MORE_GAMES.map(g => `<li><a class="game" href="${g.href}"><span><b>${g.name}</b> — ${g.line}</span>` +
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></a></li>').join('');
function renderLevels() {
  $('levels-total').textContent = `${bestStars.reduce((a, b) => a + b, 0)} of ${LEVELS.length * 3} stars`;
  $('restart-words').textContent = `Restart level ${current + 1}`;
  const worlds = [];
  LEVELS.forEach((lv, i) => {
    if (!worlds.length || worlds[worlds.length - 1].id !== lv.world) worlds.push({ id: lv.world, levels: [] });
    worlds[worlds.length - 1].levels.push(i);
  });
  $('levels-list').innerHTML = worlds.map(w => `<h3><i style="background:${WORLDS[w.id].lip}"></i>${WORLDS[w.id].name}</h3><ol>` +
    w.levels.map(i => `<li><button class="lv${i === current ? ' current' : ''}" data-n="${i}" aria-label="Level ${i + 1}, ${bestStars[i]} star${bestStars[i] === 1 ? '' : 's'}"><img alt="" src="${render.icon(tileKind(i))}">${i + 1}<span class="s">${[0, 1, 2].map(k => `<i class="${k < bestStars[i] ? 'on' : ''}"></i>`).join('')}</span></button></li>`).join('') +
    '</ol>').join('');
}
// The picture on a level's tile: its showpiece, else its first goal.
const tileKind = i => { const goals = LEVELS[i].goals.map(g => g[0]); return goals.find(k => KINDS[k].star) || goals[0]; };
function openLevels() {
  if (!game || state === 'gone') return; // a new version is loading
  renderLevels();
  // Opened in the middle of a level, the page is the pause: it says so and offers to carry on.
  const midLevel = (state === 'play' || state === 'paused') && game.started;
  $('levels-title').firstChild.textContent = midLevel ? 'Paused ' : 'Levels ';
  $('resume').hidden = !midLevel;
  if (game) game.paused = true;
  touch = null; keys.clear();
  levelsBox.showModal();
  levelsBox.querySelector('.lv.current')?.scrollIntoView({ block: 'center' });
}
function closeLevels() { if (levelsBox.open) levelsBox.close(); }
levelsBox.addEventListener('close', () => { touchedAt = Date.now(); if (game && state !== 'paused') game.paused = false; if (newBuild) loadNewBuildWhenFree(); });
$('level-btn').addEventListener('click', () => { sound.tap(); openLevels(); });
$('levels-close').addEventListener('click', () => { sound.tap(); closeLevels(); });
levelsBox.addEventListener('click', e => {
  if (e.target === levelsBox) { closeLevels(); return; }
  const b = e.target.closest('.lv');
  if (b) { sound.tap(); closeLevels(); start(Number(b.dataset.n)); }
});
$('restart').addEventListener('click', () => { sound.tap(); closeLevels(); start(current); });
$('resume').addEventListener('click', () => { sound.tap(); if (state === 'paused') { state = 'play'; intro.hidden = true; } closeLevels(); });

// ---------- away and back ----------
// Put away mid-level, the clock stops and waits for the next touch.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt = Date.now();
    touch = null; keys.clear(); fingers.clear(); pinch = null;
    if (game && state === 'play' && !levelsBox.open) { // the open level page is the pause already
      game.paused = true; state = 'paused';
      $('intro-title').textContent = 'Paused';
      $('intro-goal').textContent = `Swallow ${goalWords(game.missing().map(m => ({ kind: m.kind, count: m.left })))}`;
      $('intro-icons').innerHTML = '';
      $('intro-hints').innerHTML = `<li>${FINGER}<span>${desktop ? 'Press an arrow key or drag' : 'Drag'} to carry on</span></li>`;
      intro.hidden = false;
    }
  } else {
    const away = hiddenAt && Date.now() - hiddenAt >= AWAY_MS;
    hiddenAt = 0;
    if (away) { reopenedAt = Date.now(); recheck(); } else checkForUpdate();
  }
});
addEventListener('resize', () => { render.resize(); fx.resize(); });

// ---------- a new version ----------
// The page asks the live site which version it is when it comes back after AWAY_MS away, and a
// few seconds after it opens. When there is a new one, every file of it is fetched again first; it
// loads only when nothing is lost by it: before the first move of a level, on a card between
// levels, or reopened and not touched since (the level then starts again; levels are short).
// (The shape of this comes from Blockers' js/main.js.)
const FRESH = ['index.html', 'css/game.css', 'fonts/nunito.woff2', 'js/main.js', 'js/levels.js', 'js/logic.js', 'js/bot.js', 'js/render.js', 'js/camera.js', 'js/models.js', 'js/fx.js', 'js/audio.js', 'js/report.js',
  'vendor/three.module.js', 'vendor/three.core.js', 'vendor/RoundedBoxGeometry.js'];
const AWAY_MS = 30000, CHECK_MS = 20000, LIVE_MS = 8000, RETRY_MS = 60000;
let newBuild = '', checking = 0, hiddenAt = 0, reopenedAt = 0;
// The last reload for a new version ("build@time"), so a page the cache served old again does not
// reload in a loop: kept in storage and in memory, and with storage blocked carried across the
// reload in the address (?updated=, which is newer than anything stored when it is there).
let reloadMark = params.get('updated') || store.get(KEY.update) || '';
const lastReload = () => { const [build, at] = String(reloadMark).split('@'); return { build, at: Number(at) || 0 }; };
if (lastReload().build === BUILD) { store.remove(KEY.update); reloadMark = ''; } // that reload worked
async function liveBuild() {
  const page = await fetch(location.pathname, { cache: 'reload', signal: globalThis.AbortSignal?.timeout?.(LIVE_MS) });
  return (page.ok && /<meta name="build" content="([^"]*)"/.exec(await page.text())?.[1]) || '';
}
async function checkForUpdate() {
  if (BUILD === 'dev' || newBuild || Date.now() - checking < CHECK_MS) return;
  const started = checking = Date.now();
  try {
    const live = await liveBuild();
    if (!live || live === BUILD || live === 'dev') return;
    const was = lastReload();
    if (was.build === live && Math.abs(Date.now() - was.at) < RETRY_MS) return; // the cache has not let go yet
    const base = location.pathname.replace(/[^/]*$/, '');
    // A file this version has that the new one does not (404) has nothing to fetch.
    const got = await Promise.all(FRESH.map(f => fetch(base + f, { cache: 'reload' }).then(r => (r.ok || r.status === 404) && r.arrayBuffer().then(() => true), () => false)));
    if (!got.every(Boolean) || checking !== started) return;
    newBuild = live;
    loadNewBuildWhenFree();
  } catch { /* offline: next time */ } finally { if (checking === started) checking = 0; }
}
const recheck = () => (newBuild ? loadNewBuildWhenFree() : checkForUpdate());
// The opening card counts as untouched only with no key held (one pressed starts the level on the
// next frame); reopened and not touched since counts on the card too, tapped away or not.
const free = () => newBuild && !levelsBox.open && (
  (state === 'intro' && !game.started && !intro.hidden && !keys.size) || ((state === 'won' || state === 'lost') && !$('end').hidden) ||
  ((state === 'intro' || state === 'paused' || state === 'play') && reopenedAt > touchedAt));
function loadNewBuildWhenFree() {
  if (!free()) return;
  reloadAt(state === 'won' ? (current + 1) % LEVELS.length : current); // where the card's Next goes
}
function reloadAt(n) {
  if (state === 'gone') return true; // already on its way
  state = 'gone';
  clearTimeout(endTimer); // no end card, chimes or Next over the page that is going
  store.set(KEY.level, n);
  reloadMark = `${newBuild}@${Date.now()}`;
  store.set(KEY.update, reloadMark);
  const u = new URL(location.href);
  u.searchParams.delete('level'); u.searchParams.delete('updated');
  if (store.get(KEY.level) !== String(n)) u.searchParams.set('level', n + 1); // storage blocked
  if (store.get(KEY.update) !== reloadMark) u.searchParams.set('updated', reloadMark); // the same
  location.replace(u.href);
  return true;
}
window.addEventListener('pageshow', e => { if (e.persisted) checkForUpdate(); });
setTimeout(checkForUpdate, 4000);

// ---------- go ----------
// ?level=7 opens level 7 once; then the address forgets it (and ?updated=, kept in memory above),
// so a reload comes back to the level being played.
const asked = Number(params.get('level'));
let first = Number.isFinite(asked) && asked >= 1 ? asked - 1 : Number(store.get(KEY.level)) || 0;
if (params.has('level') || params.has('updated')) { const u = new URL(location.href); u.searchParams.delete('level'); u.searchParams.delete('updated'); history.replaceState(null, '', u.href); }
first = Math.max(0, Math.min(LEVELS.length - 1, Math.round(first)));
if (params.has('bench')) import('./bench.js').then(m => { benchBoard = () => m.benchGame(Number(params.get('bench')) || 10000); start(first); });
else start(first);
$('loading').hidden = true;
requestAnimationFrame(frame);

// What the error reports (js/report.js) and the checks read.
globalThis.swallower = {
  get level() { return current; },
  get state() { return state; },
  get game() { return game; },
  get build() { return BUILD; },
  get waiting() { return newBuild; }, // a new version fetched and waiting for a safe moment to load
  start,
  // Oldest first: once the ring has wrapped, the oldest frame is at slot n % 600.
  frameCost() { const k = Math.min(cost.n, 600), at = cost.n - k, read = a => Array.from({ length: k }, (_, j) => a[(at + j) % 600]); return { frame: read(cost.frame), step: read(cost.step), rules: read(cost.rules), draw: read(cost.draw), tris: read(cost.tris) }; },
  get held() { return game ? { level: current + 1, things: game.items.length, size: game.hole.size } : null; },
  // The hole on the screen (its middle and radius in pixels), the screen, the pinch and the
  // camera's distance, for the checks of the camera (tools/speed.mjs says what they should be).
  get view() { return game ? { ...holeOnScreen(), w: fx.w, h: fx.h, zoom: render.zoom, dist: render.camDist } : null; },
};
