// Picnic Park's things, made in code from chunky rounded shapes (the helpers come from js/models.js).
// The things a board holds by the hundred (apples, cupcakes, donuts, sandwiches) use few segments,
// and the crumbs (crumbs, petals, acorns) at most 24 triangles, so a board of thousands stays light.
// A plain box (THREE.BoxGeometry, 12 triangles) stands in for a rounded one inside a thing, where
// its edges do not show.
export default ({ THREE, S, C, B, T, K, W, flat, stripes }) => ({
  apple: s => s
    .add(S(0.18, 12, 8), '#ff3b4e', [0, 0.17, 0], 0, [1, 0.92, 1])
    .add(C(0.018, 0.022, 0.12, 5), '#6b3a1f', [0, 0.36, 0])
    .add(S(0.07, 6, 4), '#3ccf4e', [0.06, 0.38, 0], [0, 0, 0.6], [1.4, 0.4, 0.8]),
  cupcake: s => s
    .add(C(0.19, 0.14, 0.2, 10), '#4fb3ff', [0, 0.1, 0])
    .add(S(0.19, 12, 7), '#fff1f7', [0, 0.24, 0], 0, [1, 0.62, 1])
    .add(S(0.13, 10, 6), '#ff8fc4', [0, 0.32, 0], 0, [1, 0.7, 1])
    .add(S(0.055, 6, 4), '#ff2e4c', [0, 0.41, 0]),
  juice: s => s
    .add(B(0.26, 0.36, 0.18, 0.05), '#ffb627', [0, 0.18, 0])
    .add(new THREE.BoxGeometry(0.272, 0.15, 0.192), '#ff6b3d', [0, 0.16, 0])
    .add(C(0.016, 0.016, 0.2, 5), '#ffffff', [0.06, 0.42, 0], [0, 0, -0.3]),
  donut: s => s
    .add(new THREE.TorusGeometry(0.16, 0.075, 7, 14), '#e0a15b', [0, 0.075, 0], flat)
    .add(new THREE.TorusGeometry(0.16, 0.06, 6, 14), '#ff7ac1', [0, 0.11, 0], flat, [1, 1, 0.7]),
  sandwich: s => s
    .add(B(0.5, 0.08, 0.42, 0.04), '#f3c77b', [0, 0.04, 0])
    .add(new THREE.BoxGeometry(0.52, 0.05, 0.44), '#56d364', [0, 0.105, 0])
    .add(new THREE.BoxGeometry(0.48, 0.05, 0.4), '#ff5d5d', [0, 0.155, 0])
    .add(B(0.5, 0.09, 0.42, 0.04), '#f3c77b', [0, 0.225, 0]),
  basket: s => s
    .add(B(0.66, 0.34, 0.48, 0.07), '#c98a45', [0, 0.17, 0])
    .add(B(0.68, 0.06, 0.5, 0.03), '#ff4f5e', [0, 0.28, 0])
    .add(T(0.22, 0.03, 16), '#9c6430', [0, 0.34, 0], [0, 0, 0], [1, 0.9, 1]),
  bench: s => s
    .add(B(1.3, 0.08, 0.36, 0.04), '#ff8a3d', [0, 0.36, 0])
    .add(B(1.3, 0.24, 0.07, 0.035), '#ff8a3d', [0, 0.58, -0.17])
    .add(B(0.09, 0.36, 0.3, 0.03), '#5a3c8a', [-0.52, 0.18, 0])
    .add(B(0.09, 0.36, 0.3, 0.03), '#5a3c8a', [0.52, 0.18, 0]),
  tree: s => s
    .add(C(0.11, 0.15, 0.8, 8), '#8a5a3c', [0, 0.4, 0])
    .add(S(0.5, 14, 10), '#38c172', [0, 1.05, 0])
    .add(S(0.38, 12, 8), '#4fd884', [-0.26, 1.35, 0.06])
    .add(S(0.34, 12, 8), '#2faa60', [0.28, 1.3, -0.08])
    .add(S(0.3, 10, 8), '#5fe08d', [0, 1.62, 0]),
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
  // ---------- Crumbs: laid by the thousand, 16 to 24 triangles each ----------
  // A crumb of bread or cake.
  crumb: s => s.add(S(0.06, 4, 3), W, [0, 0.03, 0], [0, 0.4, 0], [1.2, 0.7, 0.9]),
  // A fallen petal, flat on the grass.
  petal: s => s.add(S(0.07, 4, 3), W, [0, 0.015, 0], [0, 0.785, 0], [1, 0.3, 0.6]),
  // An acorn: a brown nut under its cap.
  acorn: s => s
    .add(S(0.055, 4, 3), '#b06a2c', [0, 0.055, 0], [0, 0.785, 0], [1, 1.2, 1])
    .add(K(0.068, 0.05, 4), '#6b4320', [0, 0.115, 0]),
  // ---------- The park's other new things, smallest first ----------
  // A clay pot with one big flower in it, its petals in the pot's tint.
  flowerpot: s => {
    s.add(C(0.2, 0.14, 0.24, 10), '#d9774a', [0, 0.12, 0])
      .add(C(0.22, 0.22, 0.05, 10), '#c4643a', [0, 0.245, 0])
      .add(C(0.18, 0.18, 0.02, 8), '#5a3c2a', [0, 0.262, 0])
      .add(C(0.014, 0.014, 0.12, 4), '#38a84e', [0, 0.32, 0]);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      s.add(S(0.065, 6, 4), W, [Math.cos(a) * 0.075, 0.385, Math.sin(a) * 0.075], 0, [1, 0.5, 1]);
    }
    return s.add(S(0.045, 6, 4), '#ffd23f', [0, 0.4, 0]);
  },
  // A lamp post: a dark pole with a warm round lamp under a little hat.
  lamppost: s => s
    .add(C(0.18, 0.24, 0.16, 8), '#3b3550', [0, 0.08, 0])
    .add(C(0.045, 0.055, 1.6, 6), '#3b3550', [0, 0.9, 0])
    .add(S(0.17, 10, 6), '#fff2a8', [0, 1.82, 0])
    .add(K(0.22, 0.16, 8), '#3b3550', [0, 2.0, 0])
    .add(C(0.1, 0.12, 0.06, 8), '#3b3550', [0, 1.66, 0]),
  // A round bush with a few flowers in its tint.
  shrub: s => {
    s.add(S(0.36, 10, 7), '#2faa60', [0, 0.3, 0], 0, [1, 0.85, 1])
      .add(S(0.24, 8, 6), '#38c172', [-0.2, 0.42, 0.08])
      .add(S(0.22, 8, 6), '#4fd884', [0.2, 0.44, -0.06])
      .add(S(0.2, 8, 6), '#38c172', [0.02, 0.5, 0.18]);
    for (const [x, y, z] of [[-0.24, 0.55, 0.16], [0.18, 0.6, 0.12], [0.06, 0.64, -0.16], [-0.12, 0.62, -0.12], [0.3, 0.42, 0.18]]) {
      s.add(S(0.05, 5, 3), W, [x, y, z]);
    }
    return s;
  },
  // A cool box in its tint, with a white lid and a handle.
  coolbox: s => s
    .add(B(0.86, 0.38, 0.56, 0.08), W, [0, 0.19, 0])
    .add(B(0.9, 0.1, 0.6, 0.05), '#ffffff', [0, 0.41, 0])
    .add(T(0.2, 0.03, 12), '#ffffff', [0, 0.46, 0], [0, 0, 0], [1, 0.8, 1]),
  // A swing set: two A-frames, a top bar and two seats on ropes.
  swingset: s => {
    for (const x of [-0.72, 0.72]) {
      s.add(C(0.045, 0.055, 1.7, 6), '#ff4f5e', [x, 0.82, 0.3], [-0.33, 0, 0])
        .add(C(0.045, 0.055, 1.7, 6), '#ff4f5e', [x, 0.82, -0.3], [0.33, 0, 0]);
    }
    s.add(C(0.055, 0.055, 1.56, 8), '#ffd23f', [0, 1.62, 0], [0, 0, Math.PI / 2]);
    for (const x of [-0.34, 0.34]) {
      s.add(C(0.012, 0.012, 1.1, 4), '#5a3c2a', [x - 0.12, 1.07, 0])
        .add(C(0.012, 0.012, 1.1, 4), '#5a3c2a', [x + 0.12, 1.07, 0])
        .add(B(0.34, 0.05, 0.18, 0.02), '#4fb3ff', [x, 0.52, 0]);
    }
    return s;
  },
  // A seesaw: a long plank tipped on a stand, a handle and a seat pad at each end.
  seesaw: s => s
    .add(C(0.04, 0.28, 0.42, 4), '#ff8a3d', [0, 0.21, 0], [0, Math.PI / 4, 0])
    .add(B(2.1, 0.08, 0.3, 0.04), '#4fb3ff', [0, 0.46, 0], [0, 0, 0.2])
    .add(B(0.26, 0.06, 0.32, 0.03), '#ffd23f', [-0.86, 0.3, 0], [0, 0, 0.2])
    .add(B(0.26, 0.06, 0.32, 0.03), '#ffd23f', [0.86, 0.66, 0], [0, 0, 0.2])
    .add(T(0.1, 0.022, 10), '#ff4f5e', [-0.62, 0.36, 0], [0, 0, 0.2])
    .add(T(0.1, 0.022, 10), '#ff4f5e', [0.62, 0.62, 0], [0, 0, 0.2]),
  // A stone fountain: a wide basin of water, a pillar, a small bowl and a jet on top.
  fountain: s => s
    .add(C(1.5, 1.56, 0.42, 24), '#d9d2c5', [0, 0.21, 0])
    .add(C(1.36, 1.36, 0.05, 24), '#5ec8ff', [0, 0.41, 0])
    .add(C(0.2, 0.28, 0.9, 10), '#cfc6b6', [0, 0.85, 0])
    .add(C(0.62, 0.3, 0.22, 16), '#d9d2c5', [0, 1.38, 0])
    .add(C(0.56, 0.56, 0.04, 16), '#5ec8ff', [0, 1.48, 0])
    .add(K(0.1, 0.5, 8), '#c9f1ff', [0, 1.74, 0])
    .add(S(0.09, 8, 6), '#c9f1ff', [0, 2.0, 0]),
});
