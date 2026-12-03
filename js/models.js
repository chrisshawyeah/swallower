// Every thing in Swallower, made in code from chunky rounded shapes: no model or picture files.
// Each kind becomes one geometry with its colours in its vertices, standing on the ground at
// y = 0 and centred on its spot, so a whole board of one kind draws in one call (js/render.js).
// A kind with `tints` (js/levels.js) has its W parts coloured per thing instead.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import park from './worlds/park-models.js';
import toys from './worlds/toys-models.js';
import beach from './worlds/beach-models.js';
import farm from './worlds/farm-models.js';

const W = 'tint'; // a part in W is white, marked to take the thing's tint; '#ffffff' stays white

// Parts are merged into one geometry: positions, normals, a colour for every vertex, and `tint`
// (1 on W parts, 0 elsewhere) for js/render.js.
class Shape {
  constructor() { this.parts = []; }
  add(geo, color, at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(Array.isArray(rot) ? rot : [0, 0, 0]))),
      new THREE.Vector3(...scale),
    );
    // Colour by the part's own coordinates before it moves (stripes on a ball, say).
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3), tint = new Float32Array(pos.count);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const v = typeof color === 'function' ? color(pos.getX(i), pos.getY(i), pos.getZ(i)) : color;
      tint[i] = v === W ? 1 : 0;
      c.set(v === W ? '#ffffff' : v);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 1));
    g.applyMatrix4(m);
    this.parts.push(g);
    return this;
  }
  build() {
    let n = 0;
    for (const p of this.parts) n += p.attributes.position.count;
    const out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['tint', 1]]) {
      const arr = new Float32Array(n * size);
      let o = 0;
      for (const p of this.parts) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    for (const p of this.parts) p.dispose();
    out.computeBoundingSphere();
    return out;
  }
}

const S = (r, ws = 18, hs = 12) => new THREE.SphereGeometry(r, ws, hs);
const C = (rt, rb, h, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg);
const B = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
const T = (r, tube, seg = 28) => new THREE.TorusGeometry(r, tube, 10, seg);
const K = (r, h, seg = 16) => new THREE.ConeGeometry(r, h, seg);
const flat = [-Math.PI / 2, 0, 0];

// Stripes around a ball or a canopy, by angle.
const stripes = (cols) => (x, y, z) => cols[Math.floor(((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * cols.length)];

// Each world's models live in js/worlds/<world>-models.js and get these helpers.
const helpers = { THREE, S, C, B, T, K, W, flat, stripes };
const BUILD = {
  ...park(helpers),
  ...toys(helpers),
  ...beach(helpers),
  ...farm(helpers),
  // The speed checks' stand-in crumb (js/bench.js): a six-sided pebble, 24 triangles.
  benchcrumb: s => s.add(C(0.06, 0.07, 0.05, 6), '#c9a27a', [0, 0.025, 0]),
  // ---------- On every board ----------
  grump: s => {
    s.add(S(0.21, 18, 14), '#8a4bd8', [0, 0.25, 0]);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, b = k % 2 ? 0.45 : -0.15;
      const dir = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const e = new THREE.Euler().setFromQuaternion(q);
      s.add(K(0.07, 0.18, 8), '#5b2aa0', [dir.x * 0.24, 0.25 + dir.y * 0.24, dir.z * 0.24], [e.x, e.y, e.z]);
    }
    s.add(K(0.07, 0.2, 8), '#5b2aa0', [0, 0.5, 0]);
    // Cross eyes and a frown face the camera (+z).
    s.add(S(0.06, 10, 8), '#ffffff', [-0.07, 0.3, 0.17]).add(S(0.06, 10, 8), '#ffffff', [0.07, 0.3, 0.17]);
    s.add(S(0.03, 8, 6), '#1e1530', [-0.06, 0.29, 0.22]).add(S(0.03, 8, 6), '#1e1530', [0.06, 0.29, 0.22]);
    s.add(B(0.1, 0.025, 0.02, 0.01), '#1e1530', [-0.08, 0.37, 0.19], [0, 0, -0.5]);
    s.add(B(0.1, 0.025, 0.02, 0.01), '#1e1530', [0.08, 0.37, 0.19], [0, 0, 0.5]);
    return s.add(T(0.05, 0.015, 12), '#1e1530', [0, 0.18, 0.2], [0, 0, 0], [1, 0.6, 1]);
  },
  gulp: s => {
    // A gold star on a stand: bite it for a bigger hole.
    const shape = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.09 : 0.2;
      if (k === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -0.04);
    return s.add(g, '#ffd23f', [0, 0.3, 0]).add(C(0.12, 0.15, 0.08, 14), '#ff8a1f', [0, 0.04, 0]);
  },
  clock: s => s
    .add(C(0.19, 0.19, 0.1, 22), '#ff4f5e', [0, 0.28, 0], [Math.PI / 2, 0, 0])
    .add(C(0.15, 0.15, 0.11, 22), '#ffffff', [0, 0.28, 0.0], [Math.PI / 2, 0, 0])
    .add(B(0.025, 0.11, 0.02, 0.01), '#1e1530', [0, 0.32, 0.06])
    .add(B(0.08, 0.025, 0.02, 0.01), '#1e1530', [0.035, 0.28, 0.06])
    .add(S(0.05, 8, 6), '#ffd23f', [-0.12, 0.46, 0]).add(S(0.05, 8, 6), '#ffd23f', [0.12, 0.46, 0])
    .add(C(0.06, 0.08, 0.06, 10), '#ff8a1f', [0, 0.03, 0]),
  magnet: s => s
    .add(new THREE.TorusGeometry(0.13, 0.055, 10, 18, Math.PI), '#ff4f5e', [0, 0.36, 0])
    .add(C(0.055, 0.055, 0.12, 10), '#ff4f5e', [-0.13, 0.3, 0])
    .add(C(0.055, 0.055, 0.12, 10), '#ff4f5e', [0.13, 0.3, 0])
    .add(C(0.056, 0.056, 0.08, 10), '#e8eef6', [-0.13, 0.2, 0])
    .add(C(0.056, 0.056, 0.08, 10), '#e8eef6', [0.13, 0.2, 0])
    .add(C(0.06, 0.08, 0.06, 10), '#ff8a1f', [0, 0.03, 0]),
};

const cache = new Map();
// The geometry for a kind, made once.
export function geometryFor(kind) {
  if (!cache.has(kind)) {
    const make = BUILD[kind];
    if (!make) throw new Error(`No model for ${kind}`);
    cache.set(kind, make(new Shape()).build());
  }
  return cache.get(kind);
}
