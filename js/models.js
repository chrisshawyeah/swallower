// Every thing in Swallower, made in code from chunky rounded shapes: no model or picture files.
// Each kind becomes one geometry with its colours in its vertices, standing on the ground at
// y = 0 and centred on its spot, so a whole board of one kind draws in one call (js/render.js).
// A kind with `tints` (js/levels.js) has its W parts coloured per thing instead.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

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

const BUILD = {
  // ---------- Picnic Park ----------
  apple: s => s
    .add(S(0.18), '#ff3b4e', [0, 0.17, 0], 0, [1, 0.92, 1])
    .add(C(0.018, 0.022, 0.12, 6), '#6b3a1f', [0, 0.36, 0])
    .add(S(0.07, 8, 6), '#3ccf4e', [0.06, 0.38, 0], [0, 0, 0.6], [1.4, 0.4, 0.8]),
  cupcake: s => s
    .add(C(0.19, 0.14, 0.2, 14), '#4fb3ff', [0, 0.1, 0])
    .add(S(0.19, 16, 10), '#fff1f7', [0, 0.24, 0], 0, [1, 0.62, 1])
    .add(S(0.13, 14, 10), '#ff8fc4', [0, 0.32, 0], 0, [1, 0.7, 1])
    .add(S(0.055, 10, 8), '#ff2e4c', [0, 0.41, 0]),
  juice: s => s
    .add(B(0.26, 0.36, 0.18, 0.05), '#ffb627', [0, 0.18, 0])
    .add(B(0.27, 0.16, 0.19, 0.04), '#ff6b3d', [0, 0.16, 0])
    .add(C(0.016, 0.016, 0.2, 6), '#ffffff', [0.06, 0.42, 0], [0, 0, -0.3]),
  donut: s => s
    .add(T(0.16, 0.075, 24), '#e0a15b', [0, 0.075, 0], flat)
    .add(T(0.16, 0.06, 24), '#ff7ac1', [0, 0.11, 0], flat, [1, 1, 0.7]),
  sandwich: s => s
    .add(B(0.5, 0.08, 0.42, 0.04), '#f3c77b', [0, 0.04, 0])
    .add(B(0.52, 0.05, 0.44, 0.02), '#56d364', [0, 0.11, 0])
    .add(B(0.48, 0.05, 0.4, 0.02), '#ff5d5d', [0, 0.16, 0])
    .add(B(0.5, 0.09, 0.42, 0.04), '#f3c77b', [0, 0.23, 0]),
  basket: s => s
    .add(B(0.66, 0.34, 0.48, 0.07), '#c98a45', [0, 0.17, 0])
    .add(B(0.68, 0.06, 0.5, 0.03), '#ff4f5e', [0, 0.28, 0])
    .add(T(0.22, 0.03, 20), '#9c6430', [0, 0.34, 0], [0, 0, 0], [1, 0.9, 1]),
  bench: s => s
    .add(B(1.3, 0.08, 0.36, 0.04), '#ff8a3d', [0, 0.36, 0])
    .add(B(1.3, 0.24, 0.07, 0.035), '#ff8a3d', [0, 0.58, -0.17])
    .add(B(0.09, 0.36, 0.3, 0.03), '#5a3c8a', [-0.52, 0.18, 0])
    .add(B(0.09, 0.36, 0.3, 0.03), '#5a3c8a', [0.52, 0.18, 0]),
  tree: s => s
    .add(C(0.11, 0.15, 0.8, 10), '#8a5a3c', [0, 0.4, 0])
    .add(S(0.5, 16, 12), '#38c172', [0, 1.05, 0])
    .add(S(0.38, 14, 10), '#4fd884', [-0.26, 1.35, 0.06])
    .add(S(0.34, 14, 10), '#2faa60', [0.28, 1.3, -0.08])
    .add(S(0.3, 12, 10), '#5fe08d', [0, 1.62, 0]),
  table: s => s
    .add(B(1.7, 0.1, 0.8, 0.05), '#ffffff', [0, 0.74, 0])
    .add(B(0.2, 0.106, 0.81, 0.02), '#ff4f5e', [-0.64, 0.74, 0])
    .add(B(0.2, 0.106, 0.81, 0.02), '#ff4f5e', [-0.21, 0.74, 0])
    .add(B(0.2, 0.106, 0.81, 0.02), '#ff4f5e', [0.21, 0.74, 0])
    .add(B(0.2, 0.106, 0.81, 0.02), '#ff4f5e', [0.64, 0.74, 0])
    .add(B(1.6, 0.07, 0.24, 0.03), '#b9783f', [0, 0.42, 0.55])
    .add(B(1.6, 0.07, 0.24, 0.03), '#b9783f', [0, 0.42, -0.55])
    .add(B(0.08, 0.72, 0.08, 0.03), '#8a5a3c', [-0.65, 0.36, 0])
    .add(B(0.08, 0.72, 0.08, 0.03), '#8a5a3c', [0.65, 0.36, 0]),
  cart: s => s
    .add(B(1.6, 0.9, 1.0, 0.14), '#5ec8ff', [0, 0.75, 0])
    .add(B(1.64, 0.16, 1.04, 0.06), '#ffffff', [0, 1.24, 0])
    .add(B(1.0, 0.36, 1.04, 0.1), '#ff8fc4', [0, 0.72, 0.02], 0, [1, 1, 1])
    .add(C(0.3, 0.3, 0.14, 18), '#2d2340', [-0.55, 0.3, 0.52], [Math.PI / 2, 0, 0])
    .add(C(0.3, 0.3, 0.14, 18), '#2d2340', [-0.55, 0.3, -0.52], [Math.PI / 2, 0, 0])
    .add(C(0.14, 0.14, 0.16, 12), '#ffd23f', [-0.55, 0.3, 0.53], [Math.PI / 2, 0, 0])
    .add(C(0.14, 0.14, 0.16, 12), '#ffd23f', [-0.55, 0.3, -0.53], [Math.PI / 2, 0, 0])
    .add(C(0.035, 0.035, 0.9, 8), '#ffffff', [0, 1.7, 0])
    .add(K(1.1, 0.45, 16), stripes(['#ff4f5e', '#ffffff']), [0, 2.15, 0])
    .add(S(0.26, 14, 10), '#fff1f7', [0.5, 1.42, 0], 0, [1, 0.8, 1])
    .add(K(0.14, 0.3, 10), '#f3c77b', [0.5, 1.2, 0], [Math.PI, 0, 0]),
  // ---------- Toy Room ----------
  block: s => s
    .add(B(0.36, 0.36, 0.36, 0.06), W, [0, 0.18, 0])
    .add(B(0.2, 0.2, 0.37, 0.03), '#fff6e0', [0, 0.18, 0])
    .add(B(0.37, 0.2, 0.2, 0.03), '#fff6e0', [0, 0.18, 0]),
  duck: s => s
    .add(S(0.2, 16, 12), '#ffd93b', [0, 0.16, 0], 0, [1.15, 0.8, 1])
    .add(S(0.13, 14, 10), '#ffd93b', [0.12, 0.34, 0])
    .add(K(0.06, 0.14, 10), '#ff8a1f', [0.27, 0.33, 0], [0, 0, -Math.PI / 2])
    .add(S(0.03, 8, 6), '#1e1530', [0.19, 0.39, 0.08])
    .add(S(0.03, 8, 6), '#1e1530', [0.19, 0.39, -0.08])
    .add(K(0.09, 0.14, 8), '#ffd93b', [-0.22, 0.24, 0], [0, 0, 1.0]),
  crayon: s => s
    .add(C(0.075, 0.075, 0.36, 12), W, [-0.04, 0.075, 0], [0, 0, Math.PI / 2])
    .add(C(0.078, 0.078, 0.1, 12), '#fff6e0', [-0.04, 0.075, 0], [0, 0, Math.PI / 2])
    .add(K(0.075, 0.12, 12), W, [0.2, 0.075, 0], [0, 0, -Math.PI / 2]),
  toyball: s => s
    .add(S(0.25, 18, 14), (x, y) => (Math.abs(y) < 0.06 ? '#ffffff' : W), [0, 0.25, 0]),
  car: s => s
    .add(B(0.7, 0.22, 0.38, 0.09), W, [0, 0.19, 0])
    .add(B(0.36, 0.18, 0.32, 0.08), '#e9f6ff', [-0.04, 0.36, 0])
    .add(C(0.1, 0.1, 0.08, 14), '#2d2340', [0.22, 0.1, 0.2], [Math.PI / 2, 0, 0])
    .add(C(0.1, 0.1, 0.08, 14), '#2d2340', [-0.22, 0.1, 0.2], [Math.PI / 2, 0, 0])
    .add(C(0.1, 0.1, 0.08, 14), '#2d2340', [0.22, 0.1, -0.2], [Math.PI / 2, 0, 0])
    .add(C(0.1, 0.1, 0.08, 14), '#2d2340', [-0.22, 0.1, -0.2], [Math.PI / 2, 0, 0]),
  stacker: s => s
    .add(C(0.3, 0.32, 0.06, 18), '#4ecbff', [0, 0.03, 0])
    .add(T(0.18, 0.09, 22), '#ff4f5e', [0, 0.13, 0], flat)
    .add(T(0.15, 0.08, 22), '#ffb627', [0, 0.28, 0], flat)
    .add(T(0.12, 0.07, 22), '#38c172', [0, 0.41, 0], flat)
    .add(T(0.09, 0.06, 20), '#a35dff', [0, 0.52, 0], flat)
    .add(S(0.08, 10, 8), '#ff8fc4', [0, 0.64, 0]),
  drum: s => s
    .add(C(0.38, 0.38, 0.46, 22), (x, y) => (Math.abs(y) > 0.17 ? '#ffd23f' : '#ff4f5e'), [0, 0.25, 0])
    .add(C(0.36, 0.36, 0.03, 22), '#fff6e0', [0, 0.49, 0])
    .add(C(0.02, 0.02, 0.5, 6), '#c98a45', [0.1, 0.6, 0.05], [0.3, 0, 1.1])
    .add(C(0.02, 0.02, 0.5, 6), '#c98a45', [-0.05, 0.6, -0.1], [-0.2, 0, -1.2]),
  robot: s => s
    .add(B(0.5, 0.48, 0.36, 0.08), '#9aa7c7', [0, 0.42, 0])
    .add(B(0.38, 0.3, 0.32, 0.08), '#b8c4e0', [0, 0.84, 0])
    .add(S(0.05, 8, 6), '#3fe0ff', [0.1, 0.87, 0.17])
    .add(S(0.05, 8, 6), '#3fe0ff', [-0.1, 0.87, 0.17])
    .add(C(0.015, 0.015, 0.14, 6), '#5a5a7a', [0, 1.05, 0])
    .add(S(0.04, 8, 6), '#ff4f5e', [0, 1.13, 0])
    .add(B(0.12, 0.18, 0.12, 0.04), '#5a6a8a', [-0.14, 0.09, 0])
    .add(B(0.12, 0.18, 0.12, 0.04), '#5a6a8a', [0.14, 0.09, 0])
    .add(B(0.1, 0.34, 0.1, 0.04), '#ff8a3d', [-0.32, 0.44, 0], [0, 0, 0.2])
    .add(B(0.1, 0.34, 0.1, 0.04), '#ff8a3d', [0.32, 0.44, 0], [0, 0, -0.2])
    .add(B(0.2, 0.1, 0.02, 0.01), '#ffd23f', [0, 0.46, 0.18]),
  toybox: s => s
    .add(B(1.2, 0.7, 0.8, 0.1), '#ff6b9a', [0, 0.35, 0])
    .add(B(1.26, 0.14, 0.86, 0.06), '#ffd23f', [0, 0.74, 0])
    .add(B(0.5, 0.2, 0.02, 0.02), '#ffffff', [0, 0.38, 0.41])
    .add(S(0.16, 12, 10), '#4ecbff', [0.3, 0.86, 0.1])
    .add(B(0.22, 0.22, 0.22, 0.04), '#7be07b', [-0.32, 0.88, -0.1], [0.3, 0.4, 0.2]),
  bed: s => s
    .add(B(2.2, 0.3, 1.4, 0.08), '#b9783f', [0, 0.3, 0])
    .add(B(2.1, 0.28, 1.32, 0.12), '#ffffff', [0, 0.56, 0])
    .add(B(1.4, 0.3, 1.36, 0.12), '#7fb8ff', [0.34, 0.6, 0])
    .add(B(0.5, 0.2, 0.9, 0.1), '#fff1f7', [-0.76, 0.76, 0])
    .add(B(0.14, 1.1, 1.44, 0.06), '#ff8a3d', [-1.1, 0.55, 0])
    .add(B(0.14, 0.7, 1.44, 0.06), '#ff8a3d', [1.1, 0.35, 0])
    .add(S(0.12, 10, 8), '#ffd23f', [-1.1, 1.14, 0.6])
    .add(S(0.12, 10, 8), '#ffd23f', [-1.1, 1.14, -0.6]),
  // ---------- Beach Day ----------
  // A scallop: ribs fanning out from a hinge, in the thing's tint.
  shell: s => {
    for (let k = 0; k < 7; k++) {
      const a = -0.75 + (k / 6) * 1.5;
      s.add(B(0.07, 0.07, 0.26, 0.03), k % 2 ? W : '#ffffff', [Math.sin(a) * 0.1, 0.04, -Math.cos(a) * 0.1 + 0.06], [0, -a, 0], [1, 1 - Math.abs(a) * 0.3, 1]);
    }
    return s.add(B(0.1, 0.06, 0.06, 0.02), W, [0, 0.03, 0.1]);
  },
  // Five fat arms round a middle, in the thing's tint, with a dotted top.
  starfish: s => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      s.add(S(0.07, 10, 6), W, [Math.cos(a) * 0.11, 0.04, Math.sin(a) * 0.11], [0, -a, 0], [1.9, 0.55, 0.85]);
      s.add(S(0.018, 6, 4), '#fff1c1', [Math.cos(a) * 0.12, 0.075, Math.sin(a) * 0.12]);
    }
    return s.add(S(0.08, 12, 8), W, [0, 0.045, 0], 0, [1, 0.6, 1]);
  },
  bucket: s => s
    .add(C(0.22, 0.17, 0.36, 18), W, [0, 0.18, 0])
    .add(C(0.235, 0.235, 0.05, 18), '#ffffff', [0, 0.36, 0])
    .add(T(0.2, 0.018, 18), '#ffffff', [0, 0.38, 0], [0, 0, 0], [1, 0.8, 1]),
  beachball: s => s.add(S(0.3, 24, 16), stripes(['#ff4f5e', '#ffffff', '#2f9bff', '#ffe14d', '#ffffff', '#38c172']), [0, 0.3, 0]),
  surf: s => s
    .add(S(0.5, 18, 10), W, [0, 0.07, 0], 0, [1.15, 0.1, 0.32])
    .add(B(0.9, 0.03, 0.05, 0.01), '#ffffff', [0, 0.12, 0]),
  chair: s => s
    .add(B(0.6, 0.05, 0.9, 0.02), W, [0, 0.3, 0.15], [-0.15, 0, 0])
    .add(B(0.6, 0.05, 0.6, 0.02), W, [0, 0.52, -0.38], [-1.0, 0, 0])
    .add(B(0.14, 0.056, 0.9, 0.01), '#ffffff', [0, 0.3, 0.15], [-0.15, 0, 0])
    .add(B(0.14, 0.056, 0.6, 0.01), '#ffffff', [0, 0.52, -0.38], [-1.0, 0, 0])
    .add(B(0.05, 0.5, 0.05, 0.02), '#c98a45', [-0.28, 0.22, 0.45], [0.3, 0, 0])
    .add(B(0.05, 0.5, 0.05, 0.02), '#c98a45', [0.28, 0.22, 0.45], [0.3, 0, 0])
    .add(B(0.05, 0.6, 0.05, 0.02), '#c98a45', [-0.28, 0.28, -0.3], [-0.4, 0, 0])
    .add(B(0.05, 0.6, 0.05, 0.02), '#c98a45', [0.28, 0.28, -0.3], [-0.4, 0, 0]),
  sandcastle: s => s
    .add(B(1.1, 0.4, 1.1, 0.1), '#f5c86a', [0, 0.2, 0])
    .add(C(0.22, 0.26, 0.5, 12), '#f8d27d', [-0.38, 0.6, -0.38])
    .add(C(0.22, 0.26, 0.5, 12), '#f8d27d', [0.38, 0.6, -0.38])
    .add(C(0.22, 0.26, 0.5, 12), '#f8d27d', [-0.38, 0.6, 0.38])
    .add(C(0.22, 0.26, 0.5, 12), '#f8d27d', [0.38, 0.6, 0.38])
    .add(C(0.3, 0.34, 0.6, 14), '#ffe29a', [0, 0.7, 0])
    .add(K(0.3, 0.3, 12), '#f5c86a', [0, 1.15, 0])
    .add(C(0.01, 0.01, 0.3, 4), '#ffffff', [0, 1.4, 0])
    .add(B(0.16, 0.1, 0.01, 0.005), '#ff4f5e', [0.08, 1.5, 0]),
  umbrella: s => s
    .add(C(0.04, 0.04, 1.6, 8), '#ffffff', [0, 0.8, 0])
    .add(K(0.95, 0.42, 16), stripes(['#ff4f5e', '#ffffff', '#ffb627', '#ffffff']), [0, 1.72, 0])
    .add(S(0.06, 8, 6), '#ff4f5e', [0, 1.95, 0]),
  hut: s => s
    .add(B(0.12, 1.3, 0.12, 0.04), '#ffffff', [-0.7, 0.65, -0.6])
    .add(B(0.12, 1.3, 0.12, 0.04), '#ffffff', [0.7, 0.65, -0.6])
    .add(B(0.12, 1.3, 0.12, 0.04), '#ffffff', [-0.7, 0.65, 0.6])
    .add(B(0.12, 1.3, 0.12, 0.04), '#ffffff', [0.7, 0.65, 0.6])
    .add(B(1.8, 0.12, 1.6, 0.05), '#c98a45', [0, 1.32, 0])
    .add(B(1.4, 0.8, 1.2, 0.08), '#ff4f5e', [0, 1.78, 0])
    .add(B(1.42, 0.2, 1.22, 0.06), '#ffffff', [0, 1.72, 0])
    .add(B(0.6, 0.4, 0.02, 0.02), '#8fe3ff', [0, 1.84, 0.61])
    .add(K(1.2, 0.6, 4), '#ffd23f', [0, 2.48, 0], [0, Math.PI / 4, 0])
    .add(B(0.1, 1.4, 0.06, 0.02), '#ffffff', [0, 0.65, 1.0], [-0.5, 0, 0])
    .add(B(0.3, 0.3, 0.02, 0.01), '#ffffff', [0, 2.4, 0.7]),
  // ---------- Sunny Farm ----------
  carrot: s => s
    .add(K(0.07, 0.3, 10), '#ff8a1f', [0.02, 0.07, 0], [0, 0, Math.PI / 2])
    .add(K(0.03, 0.14, 6), '#38c172', [-0.18, 0.09, 0.03], [0, 0, -Math.PI / 2 - 0.3])
    .add(K(0.03, 0.14, 6), '#2faa60', [-0.18, 0.07, -0.04], [0.3, 0, -Math.PI / 2]),
  chick: s => s
    .add(S(0.17, 16, 12), '#ffe14d', [0, 0.16, 0], 0, [1, 0.95, 1])
    .add(K(0.04, 0.08, 8), '#ff8a1f', [0.18, 0.2, 0], [0, 0, -Math.PI / 2])
    .add(S(0.025, 8, 6), '#1e1530', [0.13, 0.24, 0.07])
    .add(S(0.025, 8, 6), '#1e1530', [0.13, 0.24, -0.07])
    .add(S(0.05, 8, 6), '#ffcf1f', [0, 0.33, 0], 0, [0.6, 1, 0.4]),
  milk: s => s
    .add(C(0.2, 0.22, 0.4, 16), '#dfe9f5', [0, 0.2, 0])
    .add(C(0.12, 0.2, 0.12, 16), '#dfe9f5', [0, 0.46, 0])
    .add(C(0.1, 0.1, 0.06, 14), '#2f9bff', [0, 0.55, 0])
    .add(C(0.205, 0.205, 0.08, 16), '#2f9bff', [0, 0.28, 0]),
  pumpkin: s => {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      s.add(S(0.17, 12, 10), '#ff8a1f', [Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12], 0, [0.9, 1.1, 0.9]);
    }
    return s.add(S(0.17, 12, 10), '#ff9a2e', [0, 0.22, 0]).add(C(0.03, 0.04, 0.12, 6), '#5a8a2a', [0, 0.42, 0], [0.2, 0, 0.1]);
  },
  hay: s => s
    .add(C(0.38, 0.38, 0.7, 20), '#ffd25a', [0, 0.38, 0], [Math.PI / 2, 0, 0])
    .add(C(0.3, 0.3, 0.71, 18), '#f3be3a', [0, 0.38, 0], [Math.PI / 2, 0, 0])
    .add(C(0.385, 0.385, 0.06, 20), '#e0a020', [0, 0.38, 0.18], [Math.PI / 2, 0, 0])
    .add(C(0.385, 0.385, 0.06, 20), '#e0a020', [0, 0.38, -0.18], [Math.PI / 2, 0, 0]),
  fence: s => s
    .add(B(0.1, 0.6, 0.1, 0.03), '#ffffff', [-0.45, 0.3, 0])
    .add(B(0.1, 0.6, 0.1, 0.03), '#ffffff', [0, 0.3, 0])
    .add(B(0.1, 0.6, 0.1, 0.03), '#ffffff', [0.45, 0.3, 0])
    .add(B(1.1, 0.08, 0.06, 0.03), '#ffffff', [0, 0.42, 0.06])
    .add(B(1.1, 0.08, 0.06, 0.03), '#ffffff', [0, 0.2, 0.06]),
  barrow: s => s
    .add(B(0.7, 0.3, 0.55, 0.08), '#38c172', [0.05, 0.38, 0], [0, 0, 0.1])
    .add(B(0.6, 0.12, 0.45, 0.05), '#9a6b3d', [0.05, 0.5, 0])
    .add(C(0.16, 0.16, 0.08, 14), '#2d2340', [0.5, 0.16, 0], [Math.PI / 2, 0, 0])
    .add(B(0.7, 0.05, 0.05, 0.02), '#c98a45', [-0.4, 0.3, 0.22])
    .add(B(0.7, 0.05, 0.05, 0.02), '#c98a45', [-0.4, 0.3, -0.22])
    .add(B(0.05, 0.25, 0.05, 0.02), '#c98a45', [-0.2, 0.12, 0.2])
    .add(B(0.05, 0.25, 0.05, 0.02), '#c98a45', [-0.2, 0.12, -0.2]),
  tractor: s => s
    .add(B(1.0, 0.45, 0.7, 0.12), W, [0.2, 0.55, 0])
    .add(B(0.6, 0.55, 0.62, 0.1), W, [-0.3, 0.95, 0])
    .add(B(0.5, 0.4, 0.64, 0.08), '#bfeaff', [-0.3, 1.0, 0])
    .add(B(0.66, 0.08, 0.7, 0.04), '#ffffff', [-0.3, 1.26, 0])
    .add(C(0.42, 0.42, 0.22, 20), '#2d2340', [-0.35, 0.42, 0.42], [Math.PI / 2, 0, 0])
    .add(C(0.42, 0.42, 0.22, 20), '#2d2340', [-0.35, 0.42, -0.42], [Math.PI / 2, 0, 0])
    .add(C(0.2, 0.2, 0.24, 12), '#ffd23f', [-0.35, 0.42, 0.43], [Math.PI / 2, 0, 0])
    .add(C(0.2, 0.2, 0.24, 12), '#ffd23f', [-0.35, 0.42, -0.43], [Math.PI / 2, 0, 0])
    .add(C(0.24, 0.24, 0.16, 16), '#2d2340', [0.55, 0.24, 0.32], [Math.PI / 2, 0, 0])
    .add(C(0.24, 0.24, 0.16, 16), '#2d2340', [0.55, 0.24, -0.32], [Math.PI / 2, 0, 0])
    .add(C(0.05, 0.05, 0.4, 8), '#5a5a7a', [0.45, 0.95, 0.15]),
  barn: s => s
    .add(B(2.6, 1.7, 2.2, 0.12), '#ff4f5e', [0, 0.85, 0])
    .add(B(2.66, 0.14, 2.26, 0.05), '#ffffff', [0, 1.66, 0])
    .add(B(0.14, 1.7, 2.26, 0.05), '#ffffff', [-1.27, 0.85, 0])
    .add(B(0.14, 1.7, 2.26, 0.05), '#ffffff', [1.27, 0.85, 0])
    .add(K(1.95, 1.2, 4), '#8a5a3c', [0, 2.3, 0], [0, Math.PI / 4, 0], [1, 1, 0.82])
    .add(B(0.9, 1.0, 0.04, 0.03), '#ffffff', [0, 0.5, 1.11])
    .add(B(0.8, 0.9, 0.05, 0.03), '#c22e3e', [0, 0.5, 1.12])
    .add(B(0.5, 0.5, 0.05, 0.04), '#ffffff', [0, 1.9, 1.0])
    .add(B(0.4, 0.4, 0.06, 0.03), '#ffe9a0', [0, 1.9, 1.01])
    .add(C(0.55, 0.55, 2.6, 18), '#e8eef6', [1.75, 1.3, -0.4])
    .add(new THREE.SphereGeometry(0.56, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#ff8a3d', [1.75, 2.6, -0.4]),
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
