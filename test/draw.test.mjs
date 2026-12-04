// The drawing side: the flat layer (js/fx.js), the sounds (js/audio.js), the models (js/models.js)
// and the 3D scene (js/render.js), with stand-ins for the browser's canvas, audio and WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';

// js/models.js and js/render.js import 'three' as the page does (its import map); here it is the
// repo's own copy in vendor/.
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c); }`));
const THREE = await import(three);
const { Fx } = await import('../js/fx.js');
const { Sound } = await import('../js/audio.js');
const { geometryFor } = await import('../js/models.js');
const { Render } = await import('../js/render.js');
const { Game, radiusOf, speedFor, shareOf, MAX_SIZE, EDGE } = await import('../js/logic.js');
const { camDist } = await import('../js/camera.js');
const { KINDS, LEVELS } = await import('../js/levels.js');

// Anything: every property and every call gives this back (a 2D context, a gradient, image data).
const any = new Proxy(function () {}, { get: () => any, apply: () => any, set: () => true });
globalThis.window = { devicePixelRatio: 1, innerWidth: 390, innerHeight: 844 };
globalThis.document = { createElement: () => ({ getContext: () => any, toDataURL: () => 'data:,' }) };

// A 2D context that keeps what was drawn and at what alpha. Like a real one, it ignores an alpha
// outside 0 to 1 and keeps the last one.
function fakeFx() {
  const drawn = [];
  let alpha = 1;
  const g = new Proxy({}, {
    get(t, p) {
      if (p === 'globalAlpha') return alpha;
      if (p === 'fillText' || p === 'fillRect') return (...a) => drawn.push({ text: a[0], alpha });
      if (p === 'measureText') return () => ({ width: 10 });
      return t[p] ?? (() => {});
    },
    set(t, p, v) {
      if (p === 'globalAlpha') { if (v >= 0 && v <= 1) alpha = v; } else t[p] = v;
      return true;
    },
  });
  return { fx: new Fx({ getContext: () => g }), drawn };
}

test('pops, words and confetti fade out on their last frame, never flash back to full', () => {
  const { fx, drawn } = fakeFx();
  fx.pop(100, 100, '+1');
  fx.word('Yum!');
  fx.party();
  for (const c of fx.confetti) c.life = 0.79;
  fx.draw(0.79);
  drawn.length = 0;
  fx.draw(0.4); // past every one's life: the pop's 0.8 s, the word's 1.1 s, the confetti's
  assert.ok(drawn.length > 0);
  for (const d of drawn) assert.ok(d.alpha < 0.05, `${d.text ?? 'confetti'} drawn at alpha ${d.alpha}`);
});

test('a new word takes the place of one still showing; one floating away finishes', () => {
  const { fx, drawn } = fakeFx();
  const words = () => drawn.filter(d => typeof d.text === 'string').map(d => d.text);
  fx.word('Yum!');
  fx.word('Size 3!'); // the same step: a run of gulps and the size up it brings
  fx.draw(1 / 60);
  assert.deepEqual(words(), ['Size 3!']);
  fx.draw(0.85); // 'Size 3!' now floats away
  fx.word('Perfect!');
  drawn.length = 0;
  fx.draw(1 / 60);
  assert.deepEqual(words(), ['Size 3!', 'Perfect!']);
});

test('no notes are made while the audio is not running, so none pile up to sound at once', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), frequency: param(), connect: x => x, disconnect() {}, start() {}, stop() {} });
  class AC {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.notes = 0; this.destination = node(); }
    resume() { return Promise.resolve(); }
    createGain() { return node(); }
    createOscillator() { this.notes++; return node(); }
  }
  globalThis.window.AudioContext = AC;
  const s = new Sound();
  s.unlock(); // a finger down that starts a drag: on a phone the audio stays suspended
  s.sizeUp(); s.goal(); s.gulp(4, true); s.gulp(5); s.tick(true);
  assert.equal(s.ctx.notes, 0);
  s.ctx.state = 'interrupted'; // iOS after a call
  s.pickup();
  assert.equal(s.ctx.notes, 0);
  s.ctx.state = 'running'; s.ctx.currentTime = 0.02;
  s.gulp(1); // the first gulp, just after the audio starts
  assert.equal(s.ctx.notes, 2);
});

test('only W parts take a thing\'s tint: white trim, glass, wheels and stripes keep their colours', () => {
  const tintOf = (kind, hex) => {
    const g = geometryFor(kind), col = g.attributes.color, tint = g.attributes.tint, c = new THREE.Color(hex), out = new Set();
    for (let i = 0; i < col.count; i++) if (Math.abs(col.getX(i) - c.r) + Math.abs(col.getY(i) - c.g) + Math.abs(col.getZ(i) - c.b) < 1e-4) out.add(tint.getX(i));
    return [...out];
  };
  assert.deepEqual(tintOf('car', '#e9f6ff'), [0]); // the glass
  assert.deepEqual(tintOf('car', '#2d2340'), [0]); // the wheels
  assert.deepEqual(tintOf('tractor', '#ffd23f'), [0]); // the hubs
  assert.deepEqual(tintOf('toyball', '#ffffff').sort(), [0, 1]); // the band stays white, the rest is tinted
  assert.deepEqual(tintOf('shell', '#ffffff').sort(), [0, 1]); // ribs alternate
  assert.deepEqual(tintOf('bucket', '#ffffff').sort(), [0, 1]); // the rim and handle stay white
  assert.deepEqual(tintOf('apple', '#ff3b4e'), [0]); // no tints, nothing marked
});

// A Render without WebGL: the renderer only notes what it is asked.
function fakeRender(w = 390, h = 844) {
  const asked = [];
  const r = Object.create(Render.prototype);
  Object.assign(r, {
    canvas: { clientWidth: w, clientHeight: h },
    renderer: new Proxy({}, { get: (t, p) => (...a) => { asked.push([p, ...a]); } }),
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(38, 1, 0.1, 200), ramp: new THREE.Texture(),
    sun: new THREE.DirectionalLight(), holeU: { value: new THREE.Vector3() }, shaftU: { value: new THREE.Vector3() }, boardU: { value: new THREE.Vector2() }, shadowTex: new THREE.Texture(),
    level: null, camDist: 12, camAt: new THREE.Vector3(), kick: 0, time: 0,
  });
  r.resize();
  return { r, asked };
}
const tinted = LEVELS.findIndex((_, n) => new Game(n).items.some(it => KINDS[it.kind].tints));
const toon = () => ({ uniforms: {}, vertexShader: THREE.ShaderLib.toon.vertexShader, fragmentShader: THREE.ShaderLib.toon.fragmentShader });

test('the growth ring fills in step with the meter, from the far side round to the right', () => {
  const { r } = fakeRender();
  const game = new Game(0);
  r.load(game);
  // The ring's shader (js/render.js meterMat) lights a point when atan(x, y) / 2pi of its own
  // position is under the meter.
  const pos = r.meter.geometry.attributes.position, f = [];
  for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getX(i), pos.getY(i)) / (2 * Math.PI); f.push(a < 0 ? a + 1 : a); }
  for (const p of [0.1, 0.4, 0.9]) {
    const lit = f.filter(a => a < p).length / f.length;
    assert.ok(Math.abs(lit - p) < 0.03, `meter ${p}: ${lit} of the ring lit`);
  }
  r.hole.updateMatrixWorld(true);
  const first = f.indexOf(Math.min(...f.filter(a => a > 0))), at = new THREE.Vector3().fromBufferAttribute(pos, first).applyMatrix4(r.meter.matrixWorld);
  assert.ok(at.z < game.hole.z && at.x > game.hole.x, 'it starts at the far side and turns to the right');
});

test('the floor far below and its shadow are cut across the whole shaft, as the board is at the hole', () => {
  const { r } = fakeRender();
  const game = new Game(0);
  r.load(game);
  const floor = r.level.children.find(o => o.geometry?.parameters?.width === 400);
  const under = r.level.children.find(o => o.material?.opacity === 0.8 && o.material.map === r.shadowTex);
  for (const m of [floor.material, under.material]) {
    const sh = toon();
    m.onBeforeCompile(sh);
    assert.match(sh.fragmentShader, /discard/);
    // A Size 1 shaft ends 0.7 m down, far above them: a cut there shows the sky under the board's edge.
    assert.equal(sh.uniforms.uHole?.value.z, 0);
    // From Size 11 the shaft goes past them. Its wall reaches all but a hair of its radius, so a cut
    // any narrower shows a pale arc.
    game.hole.R = radiusOf(11);
    r.update(0, game);
    assert.equal(sh.uniforms.uHole.value.z, game.hole.R);
    game.hole.R = radiusOf(10);
    r.update(0, game);
    assert.equal(sh.uniforms.uHole.value.z, 0, 'a Size 10 shaft ends 3.7 m down');
  }
});

test('a pickup has no instance colours: it is drawn by the plain instanced shader', () => {
  const n = LEVELS.findIndex((_, i) => new Game(i).items.some(it => KINDS[it.kind].pickup));
  const { r } = fakeRender();
  const game = new Game(n);
  r.load(game);
  const kind = game.items.find(it => KINDS[it.kind].pickup).kind;
  assert.equal(r.kinds.get(kind).mesh.instanceColor, null);
});

// The page's own files, read as text: what CSS alone decides.
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const CSS = read('css/game.css').replace(/\/\*[\s\S]*?\*\//g, '');
// The declarations of every rule whose selector list holds this selector, run together.
const rule = sel => [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].split(',').some(s => s.trim() === sel)).map(m => m[2]).join(';');
const zOf = sel => Number(/z-index:\s*(-?\d+)/.exec(rule(sel))?.[1] ?? 0);

test('a met goal shows no size badge, even when the hole is smaller than its things', () => {
  assert.match(rule('.goals li.done .need'), /display:\s*none/);
});

test('the sound and level buttons stay above the end card\'s backdrop; the loading screen covers them', () => {
  assert.ok(zOf('.top') > zOf('.card-wrap'), `.top ${zOf('.top')}, .card-wrap ${zOf('.card-wrap')}`);
  assert.ok(zOf('.loading') > zOf('.top'), `.loading ${zOf('.loading')}, .top ${zOf('.top')}`);
});

test('every module js/main.js imports, however deep, is preloaded by the page', () => {
  const preloaded = new Set([...read('index.html').matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]));
  const seen = new Set(), todo = ['js/main.js'];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    for (const m of read(f).matchAll(/^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
      const s = m[1] ?? m[2];
      todo.push(s === 'three' ? 'vendor/three.module.js' : new URL(s, 'file:///' + f).pathname.slice(1));
    }
  }
  seen.delete('js/main.js'); // the page's own script tag
  assert.ok(seen.size >= 9, [...seen].join(' '));
  for (const f of seen) assert.ok(preloaded.has(f), `${f} not preloaded`);
});

test('a tinted kind\'s shader puts the thing\'s colour on its W parts only', () => {
  const { r } = fakeRender();
  const game = new Game(tinted);
  r.load(game);
  const kind = game.items.find(it => KINDS[it.kind].tints).kind;
  const sh = toon();
  r.kinds.get(kind).mesh.material.onBeforeCompile(sh);
  assert.match(sh.vertexShader, /attribute float tint;/);
  assert.match(sh.vertexShader, /vColor\.rgb \*= mix\(vec3\(1\.0\), instanceColor\.rgb, tint\);/);
  assert.doesNotMatch(sh.vertexShader, /vColor\.rgb \*= instanceColor\.rgb;/);
});

test('a thing rocking right over the hole\'s middle tilts without squashing', () => {
  const { r } = fakeRender();
  const game = new Game(0);
  r.load(game);
  const it = game.items.find(i => !KINDS[i.kind].hazard && !KINDS[i.kind].pickup);
  Object.assign(it, { state: 'ground', x: game.hole.x, z: game.hole.z, rot: Math.PI / 2, wobble: 1, pull: 0, popT: 0 });
  r.time = (Math.PI / 2 - it.id) / 18; // the rock at its widest
  r.update(0, game);
  const m = new THREE.Matrix4();
  r.matrixOf(it, m);
  const s = new THREE.Vector3().setFromMatrixScale(m);
  for (const v of [s.x, s.y, s.z]) assert.ok(Math.abs(v - 1) < 1e-6, `scale ${s.toArray()}`);
});

test('a level thrown away frees its shadows\' plane, and an icon frees its outline', () => {
  const { r } = fakeRender();
  r.load(new Game(0));
  let freed = false;
  r.shadows.geometry.addEventListener('dispose', () => { freed = true; });
  r.unload();
  assert.ok(freed);
  // The icon's picture is drawn in a scene of its own: every material put in it is freed after.
  const used = new Set(), gone = new Set(), add = THREE.Object3D.prototype.add, dispose = THREE.Material.prototype.dispose;
  THREE.Object3D.prototype.add = function (...o) { if (this.isScene) for (const x of o) if (x.material) used.add(x.material); return add.apply(this, o); };
  THREE.Material.prototype.dispose = function () { gone.add(this); return dispose.call(this); };
  try { r.icon('apple'); } finally { THREE.Object3D.prototype.add = add; THREE.Material.prototype.dispose = dispose; }
  assert.equal(used.size, 2);
  for (const m of used) assert.ok(gone.has(m), `${m.type} not freed`);
});

test('a move to a sharper screen redraws the 3D at its pixel ratio', () => {
  const { r, asked } = fakeRender();
  globalThis.window.devicePixelRatio = 2;
  try { r.resize(); } finally { globalThis.window.devicePixelRatio = 1; }
  assert.deepEqual(asked.filter(a => a[0] === 'setPixelRatio').at(-1), ['setPixelRatio', 2]);
});

test('a big hole hanging over the board\'s corner is cut at the edge: shaft pressed to it, rim and ring stop at it, eyes on the board', () => {
  const { r } = fakeRender();
  const game = new Game(LEVELS.length - 1);
  r.load(game);
  const h = game.hole;
  Object.assign(h, { size: MAX_SIZE, R: radiusOf(MAX_SIZE) });
  h.x = game.w / 2 - h.R * EDGE; h.z = -game.d / 2 + h.R * EDGE; // the far right corner, as far as it goes
  r.update(0, game);
  assert.deepEqual([r.boardU.value.x, r.boardU.value.y], [game.w / 2, game.d / 2]);
  // The shaft's wall and floor: every point pressed onto the board.
  const [wall, floor] = r.hole.children;
  for (const m of [wall.material, floor.material]) {
    assert.match(m.vertexShader, /clamp\(w\.x, -uBoard\.x, uBoard\.x\)/);
    assert.match(m.vertexShader, /clamp\(w\.z, -uBoard\.y, uBoard\.y\)/);
    assert.equal(m.uniforms.uBoard, r.boardU);
  }
  // The rim (and its outline) and the growth ring: nothing past the edge.
  const rimMats = r.rim.children.map(o => o.material);
  assert.equal(rimMats.length, 2);
  for (const m of rimMats) {
    const sh = toon();
    m.onBeforeCompile(sh);
    assert.match(sh.fragmentShader, /if \(abs\(vBPos\.x\) > uBoard\.x \|\| abs\(vBPos\.z\) > uBoard\.y\) discard;/);
    assert.equal(sh.uniforms.uBoard, r.boardU);
    assert.match(m.customProgramCacheKey(), /\|board$/, 'its own program, not the uncut one');
  }
  assert.match(r.meter.material.fragmentShader, /abs\(vB\.x\) > uBoard\.x/);
  // The ground and the floor below are cut only on the board.
  const sh = toon();
  r.level.children.find(o => o.geometry?.parameters?.width === 400).material.onBeforeCompile(sh);
  assert.match(sh.fragmentShader, /abs\(vWPos\.x\) < uBoard\.x && abs\(vWPos\.z\) < uBoard\.y\) discard/);
  // The eyes peek over the far edge rather than float past it.
  r.hole.updateMatrixWorld(true);
  for (const eye of r.eyes.children) {
    const p = eye.getWorldPosition(new THREE.Vector3());
    assert.ok(p.z - 0.27 * h.R >= -game.d / 2 - 1e-6 && p.x + 0.27 * h.R <= game.w / 2, `eye at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  }
});

test('on a board of thousands only the things in view are drawn, each where it stands, gone ones not at all', async () => {
  const { benchGame } = await import('../js/bench.js');
  const { r } = fakeRender();
  const game = benchGame(3000);
  r.load(game);
  // The bench spreads the worlds' crumb kinds over the board: each kind is its own mesh.
  const all = [...new Set(game.items.slice(-3000).map(it => it.kind))].map(k => r.kinds.get(k));
  for (const c of all) assert.equal(c.out, null, 'a crumb has no outline');
  const crumbs = { list: all.flatMap(c => c.list), get count() { return all.reduce((a, c) => a + c.mesh.count, 0); } };
  const m = new THREE.Matrix4(), p = new THREE.Vector3();
  // The meshes hold 32-bit numbers: a thing at x = 3.9055000028 is drawn at 3.9054999352, so both
  // sides are rounded to 32 bits before they are compared (else 3.906 against 3.905).
  const key = (x, z) => `${Math.fround(x).toFixed(3)},${Math.fround(z).toFixed(3)}`;
  const frame = () => {
    r.update(1 / 60, game);
    r.camera.updateMatrixWorld();
    r.showThings(r.camera); // what the scene does just before it is drawn
    const drawn = new Set();
    for (const c of all) for (let i = 0; i < c.mesh.count; i++) { c.mesh.getMatrixAt(i, m); drawn.add(key(m.elements[12], m.elements[14])); }
    return drawn;
  };
  let drawn = frame();
  assert.ok(crumbs.count > 0 && crumbs.count < crumbs.list.length / 2, `${crumbs.count} of ${crumbs.list.length} drawn`);
  // The hole runs up the board for three seconds, swallowing crumbs as it goes.
  for (let f = 0; f < 180; f++) { game.input(0.3, -1); game.step(1 / 60); drawn = frame(); }
  assert.ok(game.swallowed > 5, `${game.swallowed} swallowed`);
  let inView = 0;
  for (const it of crumbs.list) {
    p.set(it.x, 0, it.z).project(r.camera);
    const seen = Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95 && p.z < 1;
    if (it.state === 'gone') assert.ok(!drawn.has(key(it.x, it.z)), `gone crumb ${it.id} still drawn`);
    else if (seen) { inView++; assert.ok(drawn.has(key(it.x, it.z)), `crumb ${it.id} in view not drawn`); }
  }
  assert.ok(inView > 20, `${inView} in view`);
  // Stopped, the camera comes to rest and the crumbs still falling in are written where they are
  // drawn: what is drawn then is what filling the meshes afresh draws.
  let patched = 0;
  const patch = r.patch;
  r.patch = function () { patched++; return patch.call(this); };
  for (let f = 0; f < 60; f++) { game.input(0, 0); game.step(1 / 60); drawn = frame(); }
  assert.ok(patched > 20, `${patched} frames written in place`);
  const shadows = () => Array.from({ length: r.shadows.count }, (_, i) => (r.shadows.getMatrixAt(i, m), m.elements[0] ? key(m.elements[12], m.elements[14]) : null)).filter(Boolean).sort();
  const before = shadows();
  drawn.delete(key(0, 0)); // a thing gone since the last fill: nothing, at the middle
  r.full = true;
  const again = frame();
  assert.deepEqual([...drawn].sort(), [...again].sort());
  assert.deepEqual(before, shadows());
});

test('a frame that swallows hundreds starts a few numbers and one puff, and a few sounds', () => {
  const { fx } = fakeFx();
  for (let i = 0; i < 300; i++) { fx.pop((i * 97) % 390, (i * 61) % 844, '+1'); fx.ring(200, 400, '#ffffff', 10, 20); }
  fx.ring(200, 400, '#ffd23f', 10, 30); // the size up it brings still shows
  assert.ok(fx.pops.length <= 7, `${fx.pops.length} numbers`);
  assert.equal(fx.pops.reduce((a, p) => a + p.n, 0), 300, 'every point counted');
  assert.deepEqual(fx.rings.map(r => r.color), ['#ffffff', '#ffd23f']);
  fx.draw(1 / 60);
  fx.ring(200, 400, '#ffffff', 10, 20);
  assert.equal(fx.rings.length, 3, 'the next frame puffs again');
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ gain: param(), frequency: param(), connect: x => x, disconnect() {}, start() {}, stop() {} });
  globalThis.window.AudioContext = class { constructor() { this.state = 'running'; this.currentTime = 1; this.notes = 0; this.destination = node(); } resume() { return Promise.resolve(); } createGain() { return node(); } createOscillator() { this.notes++; return node(); } };
  const s = new Sound();
  s.unlock();
  for (let i = 0; i < 50; i++) { s.gulp(i, i % 2 === 0); s.gulp(i); }
  assert.equal(s.ctx.notes, 2, 'one thump (two notes) in the same instant');
});

// The camera (js/camera.js, js/render.js) on the biggest board, the hole in its middle.
function camOn(w, h) {
  const { r } = fakeRender(w, h);
  const game = new Game(LEVELS.length - 1);
  r.load(game);
  Object.assign(game.hole, { x: 0, z: 0, vx: 0, vz: 0 });
  const run = (s, each = () => {}) => { for (let i = 0; i < Math.round(s * 60); i++) { each(); r.update(1 / 60, game); } r.camera.updateMatrixWorld(); };
  return { r, game, h: game.hole, run };
}

test('the camera stands back as the hole grows, so the hole takes shareOf(R) of the screen\'s short side, on a phone held upright and on a wide screen', () => {
  for (let s = 2; s <= MAX_SIZE; s++) assert.ok(camDist(radiusOf(s), 390, 844) > camDist(radiusOf(s - 1), 390, 844), `size ${s}`);
  for (const [w, hh] of [[390, 844], [1280, 800]]) {
    const { r, h, run } = camOn(w, hh);
    let last = 0;
    for (const size of [1, 4, 8, MAX_SIZE]) {
      Object.assign(h, { size, R: radiusOf(size) });
      run(4);
      assert.ok(r.camDist > last, `${w}x${hh} size ${size}: further back`);
      last = r.camDist;
      const c = r.project(0, 0, 0), e = r.project(h.R, 0, 0), share = (2 * Math.abs(e.x - c.x)) / Math.min(w, hh);
      assert.ok(Math.abs(share / shareOf(h.R) - 1) < 0.1, `${w}x${hh} size ${size}: the hole is ${share.toFixed(3)} of the short side, not ${shareOf(h.R).toFixed(3)}`);
    }
  }
});

test('at a size up the camera holds still 0.3 s, so the hole is seen to grow, then eases back; the pinch moves it nearer or further', () => {
  const { r, h, run } = camOn(390, 844);
  const d1 = r.camDist;
  Object.assign(h, { size: 4, R: radiusOf(4) });
  r.sizeUp();
  run(0.25);
  assert.equal(r.camDist, d1, 'held');
  run(0.75);
  const want = camDist(radiusOf(4), 390, 844);
  assert.ok(r.camDist - d1 > 0.9 * (want - d1), `most of the way back within the next 0.7 s: ${r.camDist.toFixed(2)} of ${want.toFixed(2)}`);
  run(2);
  r.zoom = 1.6;
  run(0.5);
  assert.ok(Math.abs(r.camDist / want - 1.6) < 0.01, 'pinched out: 1.6 times as far');
  r.zoom = 0.7;
  run(0.5);
  assert.ok(Math.abs(r.camDist / want - 0.7) < 0.01, 'pinched in: 0.7 times as far');
});

test('a canvas of no size (hidden, turning) leaves the camera where it was, never at no distance', () => {
  const { r, run } = camOn(390, 844);
  run(1);
  const d = r.camDist;
  Object.assign(r, { w: 0, h: 0 });
  run(0.5);
  assert.ok(Number.isFinite(r.camDist) && r.camDist > 0, `distance ${r.camDist}`);
  assert.ok(Math.abs(r.camDist - d) < 1e-9, 'kept');
  Object.assign(r, { w: 390, h: 844 });
  run(0.5);
  assert.ok(Number.isFinite(r.camera.position.y), 'drawn from a real place');
});

test('at top speed the camera keeps the hole near the middle of the screen', () => {
  for (const [w, hh] of [[390, 844], [1280, 800]]) {
    const { r, h, run } = camOn(w, hh);
    Object.assign(h, { size: 6, R: radiusOf(6), x: -2.5 });
    run(4);
    h.vx = speedFor(h.R);
    run(0.5, () => { h.x += h.vx / 60; });
    const c = r.project(h.x, 0, h.z);
    assert.ok(Math.abs(c.x - w / 2) < 0.05 * w, `${w}x${hh}: the hole ${(c.x - w / 2).toFixed(1)} pixels from the middle`);
  }
});

test('a walker is placed every frame: drawn where it is, its square of the board and its shadow going with it', () => {
  const { r } = fakeRender();
  const game = new Game(LEVELS.length - 1);
  // The board's 4 m squares, as js/render.js cuts them.
  const sq = (x, z) => Math.floor((x + game.w / 2 + 1) / 4) + Math.floor((z + game.d / 2 + 1) / 4) * Math.ceil((game.w + 2) / 4);
  const end = it => [it.x + Math.cos(it.walk.a) * it.walk.len, it.z + Math.sin(it.walk.a) * it.walk.len];
  const it = game.walkers.map(i => game.items[i]).find(q => sq(q.x, q.z) !== sq(...end(q)));
  assert.ok(it, 'a walker whose leg crosses into another square');
  // The hole (and so the camera) waits 2.5 m to one side of the middle of its leg, toward the board's middle.
  const [ex, ez] = end(it), mx = (it.x + ex) / 2, mz = (it.z + ez) / 2;
  let px = -Math.sin(it.walk.a) * 2.5, pz = Math.cos(it.walk.a) * 2.5;
  if (Math.hypot(mx + px, mz + pz) > Math.hypot(mx - px, mz - pz)) { px = -px; pz = -pz; }
  Object.assign(game.hole, { x: mx + px, z: mz + pz });
  r.load(game);
  const K = r.kinds.get(it.kind), m = new THREE.Matrix4();
  const near = (a, b) => Math.abs(a - b) < 1e-5;
  const squares = new Set();
  let drawn = 0, shadowed = 0;
  for (let f = 0; f < 60 * (it.walk.len / it.walk.v) * 1.1; f++) {
    game.step(1 / 60);
    r.update(1 / 60, game);
    r.camera.updateMatrixWorld();
    r.showThings(r.camera);
    assert.equal(it.state, 'ground');
    r.matrixOf(it, m);
    assert.ok(near(m.elements[12], it.x) && near(m.elements[14], it.z), `frame ${f}: placed at ${m.elements[12]},${m.elements[14]}, stands at ${it.x},${it.z}`);
    const t = K.tileOf[it.slot];
    assert.equal(t, sq(it.x, it.z), `frame ${f}: in square ${t}`);
    assert.ok(K.tiles[t].includes(it.slot));
    squares.add(t);
    if (K.at[it.slot] >= 0) {
      K.mesh.getMatrixAt(K.at[it.slot], m);
      assert.ok(near(m.elements[12], it.x) && near(m.elements[14], it.z), `frame ${f}: drawn where it was`);
      drawn++;
    }
    if (K.shAt[it.slot] >= 0) {
      r.shadows.getMatrixAt(K.shAt[it.slot], m);
      assert.ok(near(m.elements[12], it.x) && near(m.elements[14], it.z), `frame ${f}: shadow left behind`);
      shadowed++;
    }
  }
  assert.ok(squares.size >= 2, 'it crossed into another square');
  const frames = Math.floor(60 * (it.walk.len / it.walk.v) * 1.1);
  assert.ok(drawn > frames * 0.9 && shadowed > frames * 0.9, `${drawn} drawn, ${shadowed} shadowed of ${frames}`);
});
