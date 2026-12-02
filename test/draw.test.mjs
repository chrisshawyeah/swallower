// The drawing side: the flat layer (js/fx.js), the sounds (js/audio.js), the models (js/models.js)
// and the 3D scene (js/render.js), with stand-ins for the browser's canvas, audio and WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// js/models.js and js/render.js import 'three' as the page does (its import map); here it is the
// repo's own copy in vendor/.
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : n(s, c); }`));
const THREE = await import(three);
const { Fx } = await import('../js/fx.js');
const { Sound } = await import('../js/audio.js');
const { geometryFor } = await import('../js/models.js');
const { Render } = await import('../js/render.js');
const { Game } = await import('../js/logic.js');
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
function fakeRender() {
  const asked = [];
  const r = Object.create(Render.prototype);
  Object.assign(r, {
    canvas: { clientWidth: 390, clientHeight: 844 },
    renderer: new Proxy({}, { get: (t, p) => (...a) => { asked.push([p, ...a]); } }),
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(38, 1, 0.1, 200), ramp: new THREE.Texture(),
    sun: new THREE.DirectionalLight(), holeU: { value: new THREE.Vector3() }, shaftU: { value: new THREE.Vector3() }, shadowTex: new THREE.Texture(),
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
    // The shaft's wall reaches all but a hair of its radius, so a cut any narrower shows a pale arc.
    assert.equal(sh.uniforms.uHole?.value.z, game.hole.R);
  }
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
  r.kinds.get(it.kind).mesh.getMatrixAt(it.slot, m);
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
