// Beach Day's things, made in code from chunky rounded shapes (the helpers come from js/models.js).
// A big board holds hundreds of shells, buckets and balls and thousands of pebbles, so the kinds
// laid in numbers are kept light: few segments, plain boxes (P) for small parts, rounded ones (B)
// only where the corners show.

// Red and white bands round a ring, by the angle round its own middle (a torus stands in x and y).
const bands = (n, a, b) => (x, y) => (Math.floor(((Math.atan2(y, x) / (Math.PI * 2) + 1) % 1) * n) % 2 ? b : a);

export default ({ THREE, S, C, B, T, K, W, flat, stripes, P = (w, h, d) => new THREE.BoxGeometry(w, h, d) }) => ({
  // A scallop: seven ribs fanning out from a hinge, tinted and white in turn.
  shell: s => {
    for (let k = 0; k < 7; k++) {
      const a = -0.8 + (k / 6) * 1.6;
      s.add(C(0.05, 0.016, 0.25, 4), k % 2 ? W : '#ffffff', [-Math.sin(a) * 0.11, 0.035, -Math.cos(a) * 0.11 + 0.07], [-Math.PI / 2, 0, a], [1, 1, 0.6]);
    }
    return s.add(P(0.1, 0.05, 0.06), W, [0, 0.025, 0.09]);
  },
  // Five fat arms round a middle, in the thing's tint, with a dotted top.
  starfish: s => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      s.add(S(0.07, 6, 4), W, [Math.cos(a) * 0.11, 0.04, Math.sin(a) * 0.11], [0, -a, 0], [1.9, 0.55, 0.85]);
      s.add(S(0.018, 4, 3), '#fff1c1', [Math.cos(a) * 0.12, 0.075, Math.sin(a) * 0.12]);
    }
    return s.add(S(0.08, 8, 5), W, [0, 0.045, 0], 0, [1, 0.6, 1]);
  },
  // A pail with a white rim and a white handle arching over it.
  bucket: s => s
    .add(C(0.22, 0.17, 0.36, 12), W, [0, 0.18, 0])
    .add(C(0.235, 0.235, 0.05, 12), '#ffffff', [0, 0.36, 0])
    .add(new THREE.TorusGeometry(0.2, 0.018, 4, 8, Math.PI), '#ffffff', [0, 0.38, 0], [0, 0, 0], [1, 0.8, 1]),
  beachball: s => s.add(S(0.3, 18, 10), stripes(['#ff4f5e', '#ffffff', '#2f9bff', '#ffe14d', '#ffffff', '#38c172']), [0, 0.3, 0]),
  surf: s => s
    .add(S(0.5, 14, 8), W, [0, 0.07, 0], 0, [1.15, 0.1, 0.32])
    .add(P(0.9, 0.03, 0.05), '#ffffff', [0, 0.12, 0]),
  // A deck chair: a tinted cloth seat and back with a white stripe, on a wooden frame.
  chair: s => s
    .add(B(0.6, 0.05, 0.9, 0.02), W, [0, 0.3, 0.15], [-0.15, 0, 0])
    .add(B(0.6, 0.05, 0.6, 0.02), W, [0, 0.52, -0.38], [-1.0, 0, 0])
    .add(P(0.14, 0.056, 0.9), '#ffffff', [0, 0.3, 0.15], [-0.15, 0, 0])
    .add(P(0.14, 0.056, 0.6), '#ffffff', [0, 0.52, -0.38], [-1.0, 0, 0])
    .add(P(0.05, 0.5, 0.05), '#c98a45', [-0.28, 0.22, 0.45], [0.3, 0, 0])
    .add(P(0.05, 0.5, 0.05), '#c98a45', [0.28, 0.22, 0.45], [0.3, 0, 0])
    .add(P(0.05, 0.6, 0.05), '#c98a45', [-0.28, 0.28, -0.3], [-0.4, 0, 0])
    .add(P(0.05, 0.6, 0.05), '#c98a45', [0.28, 0.28, -0.3], [-0.4, 0, 0]),
  sandcastle: s => s
    .add(B(1.1, 0.4, 1.1, 0.1), '#f5c86a', [0, 0.2, 0])
    .add(C(0.22, 0.26, 0.5, 10), '#f8d27d', [-0.38, 0.6, -0.38])
    .add(C(0.22, 0.26, 0.5, 10), '#f8d27d', [0.38, 0.6, -0.38])
    .add(C(0.22, 0.26, 0.5, 10), '#f8d27d', [-0.38, 0.6, 0.38])
    .add(C(0.22, 0.26, 0.5, 10), '#f8d27d', [0.38, 0.6, 0.38])
    .add(C(0.3, 0.34, 0.6, 12), '#ffe29a', [0, 0.7, 0])
    .add(K(0.3, 0.3, 12), '#f5c86a', [0, 1.15, 0])
    .add(C(0.01, 0.01, 0.3, 4), '#ffffff', [0, 1.4, 0])
    .add(P(0.16, 0.1, 0.01), '#ff4f5e', [0.08, 1.5, 0]),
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

  // ---------- Crumbs: laid in thousands, so a handful of triangles each ----------
  // A smooth pebble, squashed flat (16 triangles).
  pebble: s => s.add(S(0.06, 4, 3), W, [0, 0.03, 0], [0, 0.4, 0], [1.15, 0.55, 0.85]),
  // A sand dollar: a thin pale disc (24 triangles).
  sanddollar: s => s.add(C(0.075, 0.08, 0.025, 6), W, [0, 0.0125, 0]),

  // A crab: a round tinted shell, two claws up front, eyes on stalks and three legs a side.
  crab: s => {
    s.add(S(0.12, 8, 5), W, [0, 0.07, 0], 0, [1.2, 0.55, 0.9]);
    for (const x of [-1, 1]) {
      s.add(S(0.05, 6, 4), W, [x * 0.12, 0.07, 0.13], 0, [1, 0.8, 1.3]);
      s.add(C(0.012, 0.012, 0.08, 4), '#ffffff', [x * 0.04, 0.13, 0.07]);
      s.add(S(0.022, 4, 3), '#2d2340', [x * 0.04, 0.175, 0.07]);
      for (let k = 0; k < 3; k++) s.add(P(0.12, 0.025, 0.025), W, [x * 0.16, 0.035, -0.05 + k * 0.05], [0, x * (k - 1) * 0.35, x * -0.5]);
    }
    return s;
  },
  // A spade lying on the sand: a tinted blade, a white shaft and a T grip.
  spade: s => s
    .add(B(0.2, 0.04, 0.22, 0.02), W, [0, 0.03, -0.2])
    .add(C(0.022, 0.022, 0.4, 6), '#ffffff', [0, 0.04, 0.09], [Math.PI / 2, 0, 0])
    .add(P(0.14, 0.05, 0.04), W, [0, 0.04, 0.3]),
  // A red and white life ring lying flat.
  lifebuoy: s => s.add(new THREE.TorusGeometry(0.27, 0.085, 6, 16), bands(8, '#ff4f5e', '#ffffff'), [0, 0.085, 0], [Math.PI / 2, 0, 0]),
  // An ice chest: a tinted tub, a white lid and a white handle.
  icechest: s => s
    .add(B(0.66, 0.36, 0.44, 0.06), W, [0, 0.18, 0])
    .add(B(0.7, 0.09, 0.48, 0.04), '#ffffff', [0, 0.4, 0])
    .add(P(0.36, 0.05, 0.05), '#ffffff', [0, 0.47, 0])
    .add(P(0.04, 0.06, 0.05), '#ffffff', [-0.16, 0.45, 0])
    .add(P(0.04, 0.06, 0.05), '#ffffff', [0.16, 0.45, 0]),
  // A windbreak: three striped cloth panels on four poles, bent in a shallow curve.
  windbreak: s => {
    const cols = ['#ff4f5e', '#ffffff', '#2f9bff'];
    for (let k = 0; k < 3; k++) {
      const a = (k - 1) * 0.35;
      for (let j = 0; j < 3; j++) {
        const u = -0.2 + j * 0.2;
        s.add(P(0.2, 0.75, 0.025), cols[(k + j) % 3], [Math.sin(a) * 1.0 + Math.cos(a) * u, 0.5, Math.cos(a) * 1.0 - Math.sin(a) * u - 0.9], [0, a, 0]);
      }
    }
    for (let k = 0; k < 4; k++) {
      const a = (k - 1.5) * 0.35;
      s.add(C(0.03, 0.03, 1.0, 6), '#c98a45', [Math.sin(a) * 1.0, 0.5, Math.cos(a) * 1.0 - 0.88]);
    }
    return s;
  },
  // A rowing boat: a tinted hull with a wooden floor, two seats and a pair of oars.
  rowboat: s => s
    .add(new THREE.SphereGeometry(0.55, 14, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), W, [0, 0.5, 0], 0, [0.8, 0.85, 1.85])
    .add(C(0.53, 0.53, 0.04, 14), '#c98a45', [0, 0.42, 0], 0, [0.8, 1, 1.85])
    .add(T(0.53, 0.03, 18), '#ffffff', [0, 0.5, 0], [Math.PI / 2, 0, 0], [0.8, 1.85, 1])
    .add(P(0.8, 0.05, 0.18), '#a86b34', [0, 0.47, -0.3])
    .add(P(0.8, 0.05, 0.18), '#a86b34', [0, 0.47, 0.35])
    .add(C(0.02, 0.02, 1.3, 5), '#c98a45', [-0.5, 0.52, 0.05], [Math.PI / 2, 0, -0.25])
    .add(C(0.02, 0.02, 1.3, 5), '#c98a45', [0.5, 0.52, 0.05], [Math.PI / 2, 0, 0.25])
    .add(P(0.12, 0.02, 0.3), '#c98a45', [-0.66, 0.52, 0.65], [0, -0.25, 0])
    .add(P(0.12, 0.02, 0.3), '#c98a45', [0.66, 0.52, 0.65], [0, 0.25, 0]),
  // A snack shack: a white kiosk with a striped awning over its counter and a giant ice cream on
  // its roof.
  snackshack: s => {
    s.add(B(2.3, 1.6, 1.7, 0.1), '#fff4e0', [0, 0.8, 0])
      .add(B(2.5, 0.16, 1.9, 0.06), '#2f9bff', [0, 1.68, 0])
      .add(P(1.6, 0.6, 0.04), '#5b3a29', [0, 1.05, 0.86])
      .add(P(1.8, 0.1, 0.35), '#c98a45', [0, 0.72, 1.0]);
    for (let k = 0; k < 6; k++) s.add(P(0.3, 0.04, 0.6), k % 2 ? '#ffffff' : '#ff4f5e', [-0.75 + k * 0.3, 1.5, 1.12], [0.45, 0, 0]);
    return s
      .add(K(0.32, 0.8, 10), '#f5c86a', [0, 2.15, 0], [Math.PI, 0, 0])
      .add(S(0.36, 10, 7), '#ff9ec4', [0, 2.6, 0])
      .add(S(0.28, 10, 7), '#9ff0c8', [0, 2.95, 0])
      .add(S(0.07, 6, 4), '#ff4f5e', [0, 3.25, 0]);
  },
});
