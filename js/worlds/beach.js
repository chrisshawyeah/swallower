// Beach Day: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

export const KINDS = {
  shell: { r: 0.16, h: 0.12, name: 'shell', names: 'shells', tints: ['#ffb3c7', '#ffd6a5', '#fff1c1'] },
  starfish: { r: 0.22, h: 0.09, name: 'starfish', names: 'starfish', tints: ['#ff7b54', '#ffb627', '#ff5d8f'] },
  bucket: { r: 0.24, h: 0.42, name: 'bucket', names: 'buckets', tints: ['#2f9bff', '#ff4f5e', '#38c172', '#ffb627'] },
  beachball: { r: 0.3, h: 0.6, name: 'beach ball', names: 'beach balls' },
  surf: { r: 0.55, h: 0.16, name: 'surfboard', names: 'surfboards', tints: ['#ff7b54', '#4ecbff', '#ffe14d'] },
  chair: { r: 0.6, h: 0.62, name: 'deck chair', names: 'deck chairs', tints: ['#2f9bff', '#ff4f5e', '#38c172'] },
  sandcastle: { r: 0.7, h: 1.05, name: 'sandcastle', names: 'sandcastles' },
  umbrella: { r: 0.8, h: 1.9, name: 'sun umbrella', names: 'sun umbrellas' },
  hut: { r: 1.4, h: 2.7, name: 'lifeguard hut', names: 'lifeguard huts', star: true },
  // Crumbs: thousands of them in fields and bands, a sliver of growth each.
  pebble: { r: 0.06, h: 0.04, name: 'pebble', names: 'pebbles', crumb: true, worth: 0.1, tints: ['#b9b2a6', '#8f8a84', '#d8cbb5', '#a7c0c9'] },
  sanddollar: { r: 0.08, h: 0.03, name: 'sand dollar', names: 'sand dollars', crumb: true, worth: 0.1, tints: ['#f4e7c5', '#ead2a4', '#fff6dc'] },
  // One kind for nearly every size the hole passes through, so each size opens something new.
  crab: { r: 0.2, h: 0.18, walk: 0.8, sideways: true, waddle: 0.02, name: 'crab', names: 'crabs', tints: ['#ff5d4a', '#ff8a3d', '#e8455f'] },
  spade: { r: 0.33, h: 0.08, name: 'spade', names: 'spades', tints: ['#ff4f5e', '#2f9bff', '#ffb627', '#38c172'] },
  lifebuoy: { r: 0.38, h: 0.17, name: 'life ring', names: 'life rings' },
  icechest: { r: 0.45, h: 0.5, name: 'ice chest', names: 'ice chests', tints: ['#2f9bff', '#ff4f5e', '#38c172'] },
  // The big things are worth far more than their size, so the hole stays small and slow while
  // it sweeps the sand, and the first one swallowed is a jump.
  windbreak: { r: 0.95, h: 1.0, worth: 600, name: 'windbreak', names: 'windbreaks' },
  rowboat: { r: 1.1, h: 0.75, worth: 900, name: 'rowing boat', names: 'rowing boats', tints: ['#2f9bff', '#ff4f5e', '#ffffff'] },
  snackshack: { r: 1.65, h: 3.3, worth: 2000, name: 'snack shack', names: 'snack shacks', star: true },
};

// A five-pointed star outline round (cx, cz), points `out` from its middle and inner corners `inn`,
// for b.path (one point up the board).
const star = (cx, cz, out, inn) => t => {
  const k = t * 10, i = Math.floor(k) % 10, u = k - Math.floor(k);
  const at = j => { const a = (j * Math.PI) / 5, rad = j % 2 ? inn : out; return [cx + Math.sin(a) * rad, cz - Math.cos(a) * rad]; };
  const [x0, z0] = at(i), [x1, z1] = at(i + 1);
  return [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u];
};
// A field's shapes: inside a circle, inside a band round it, in stripes across the board.
const disc = (cx, cz, rad) => (x, z) => Math.hypot(x - cx, z - cz) < rad;
const band = (cx, cz, r0, r1) => (x, z) => { const d = Math.hypot(x - cx, z - cz); return d > r0 && d < r1; };

export const LEVELS = [
  {
    world: 'beach', w: 23, d: 31, time: 115, goals: [['shell', 150], ['bucket', 45]], walkers: 14,
    layout(b) {
      // The tide line along the far edge: three wavy rows of shells the sea left behind, starfish
      // below them, on a strip of shingle.
      b.wave('shell', -14.6, 0.3, 36, -10.8, 10.8);
      b.wave('starfish', -13.0, 0.45, 26, -10.4, 10.4);
      b.wave('shell', -11.3, 0.4, 30, -9.8, 9.8);
      b.wave('starfish', -9.7, 0.3, 12, -9.0, 9.0);
      b.field('pebble', 0.28, [-11.5, -15.5, 11.5, -9.2], (x, z) => Math.sin(x * 0.9 + z * 0.5) > -0.35);
      // Four rock pools: crabs round the rim, starfish in the water, sand dollars on the bottom and
      // a ring of pebbles outside.
      for (const [cx, cz] of [[-6.5, -5.5], [6.2, -6.3], [-6.2, 3.6], [6.5, 2.6]]) {
        b.one('shell', cx, cz);
        b.ring('starfish', cx, cz, 1.0, 6);
        b.ring('crab', cx, cz, 1.75, 10, 0.2);
        b.ring('shell', cx, cz, 2.35, 12, 0.1);
        b.field('sanddollar', 0.22, [cx - 1.5, cz - 1.5, cx + 1.5, cz + 1.5], disc(cx, cz, 1.5));
        b.field('pebble', 0.19, [cx - 3, cz - 3, cx + 3, cz + 3], band(cx, cz, 1.95, 2.95));
      }
      // The bucket towers: eight stacks of three round a sandcastle, its spades, and a ring of
      // buckets outside, in a ring of pebbles.
      b.one('sandcastle', 0, -3.5);
      b.ring('spade', 0, -3.5, 1.45, 6, 0.5);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        b.stack(Math.cos(a) * 2.5, -3.5 + Math.sin(a) * 2.5, ['bucket', 'bucket', 'bucket']);
      }
      b.ring('bucket', 0, -3.5, 3.4, 10, 0.2);
      b.field('pebble', 0.2, [-4.8, -8.3, 4.8, 1.3], band(0, -3.5, 3.85, 4.7));
      // Near the start: two marching lines of buckets, two arcs of shells, deck chairs under
      // umbrellas in the corners, and sand dollars in diagonal stripes.
      b.line('bucket', -5.0, 13.6, -10.0, 6.5, 5);
      b.line('bucket', 5.0, 13.6, 10.0, 6.5, 5);
      b.arc('shell', 0, 9.5, 3.0, 14, 0, 1);
      b.arc('crab', 0, 9.5, 4.2, 16, 0, 1);
      b.one('sandcastle', -4.6, 6.4); b.one('sandcastle', 4.6, 6.4);
      for (const x of [-1, 1]) {
        b.one('umbrella', x * 9.9, 12.6);
        b.one('chair', x * 8.6, 14.5, 0); b.one('chair', x * 10.4, 14.6, 0);
      }
      b.line('surf', 10.3, -3.2, 10.3, 1.0, 4);
      b.line('lifebuoy', -10.6, -2.2, -10.6, 0.8, 3);
      b.field('sanddollar', 0.3, [-11.5, 5.0, 11.5, 15.5], (x, z) => (((x - z) % 3) + 3) % 3 < 1.2);
      // The big things the hole grows into: a snack shack ahead of the start, windbreaks, and two
      // rowing boats pulled up between the rock pools.
      b.one('snackshack', 0.25, 7.25, 0);
      b.one('windbreak', 1.75, 4.0, 0.3); b.one('windbreak', 7.25, 6.75, -0.4); b.one('windbreak', -6.25, 8.25, 0.4);
      b.one('windbreak', 2.25, 0.9, -0.3);
      b.one('rowboat', -7.75, -0.75, 0.2); b.one('rowboat', 5.75, -1.75, -0.2);
      b.one('grump', -1.8, 4.6); b.one('grump', 9.8, -7.8); b.one('grump', -9.6, 9.6);
      b.one('magnet', 0, 2.0); b.one('gulp', -10.6, 4.2); b.one('clock', 10.6, 5.0);
      b.scatter('shell', 22);
      b.scatter('bucket', 6);
      b.scatter('beachball', 12, [-10, -9, 10, 13]);
      b.scatter('crab', 8);
      b.scatter('spade', 6);
      b.scatter('icechest', 4);
      b.scatter('lifebuoy', 3);
    },
  },
  {
    world: 'beach', w: 24, d: 34, time: 120, goals: [['starfish', 110], ['beachball', 50]], walkers: 16,
    layout(b) {
      // The dunes: three wavy ridges across the far half, starfish along each crest, pebbles
      // heaped along it, windbreaks in the hollows and crabs scuttling between.
      const crest = (k, x) => -15 + k * 4 + Math.sin(x * 0.45) * 0.9;
      for (let k = 0; k < 3; k++) {
        b.path('starfish', t => [-11 + t * 22, crest(k, -11 + t * 22)], 20);
        b.field('pebble', 0.21, [-12, crest(k, 0) - 2.2, 12, crest(k, 0) + 2.2], (x, z) => Math.abs(z - crest(k, x)) < 0.95);
      }
      for (const [x, k] of [[-7.5, 0], [5.0, 0], [-2.0, 1], [8.5, 1]]) b.one('windbreak', x, crest(k, x) + 2.0, 0);
      b.field('sanddollar', 0.42, [-12, -17, 12, -4.2], (x, z) => Math.abs(z - crest(0, x) - 2) < 0.8 || Math.abs(z - crest(1, x) - 2) < 0.8);
      b.scatter('crab', 26, [-11, -16.5, 11, -4.5]);
      b.scatter('shell', 14, [-11, -16.5, 11, -4.5]);
      // The ball court: a rectangle of beach balls, a net of buckets between two stacked ice
      // chests, a rack of spare balls in each half and raked sand inside.
      b.line('beachball', -5, -1.5, 5, -1.5, 11);
      b.line('beachball', -5, 5.5, 5, 5.5, 11);
      b.line('beachball', -5, -0.8, -5, 4.8, 6);
      b.line('beachball', 5, -0.8, 5, 4.8, 6);
      b.line('bucket', -4.0, 2.0, 4.0, 2.0, 11);
      b.stack(-5.9, 2.0, ['icechest', 'icechest']); b.stack(5.9, 2.0, ['icechest', 'icechest']);
      b.grid('beachball', 0, 0.3, 5, 2, 0.8);
      b.grid('bucket', 0, 3.7, 5, 2, 0.8);
      b.field('sanddollar', 0.24, [-4.7, -1.2, 4.7, 5.2]);
      // Spectators: deck chairs and umbrellas down both sides of the court.
      for (const x of [-1, 1]) {
        b.line('chair', x * 7.6, -1.0, x * 7.6, 4.0, 3);
        b.one('umbrella', x * 9.6, 1.5);
      }
      // Two big stars of starfish near the start, sand dollars filling them.
      for (const x of [-7.5, 7.5]) {
        b.path('starfish', star(x, 11, 3.0, 1.3), 20, true);
        b.one('sandcastle', x, 11.2);
        b.field('pebble', 0.3, [x - 3.4, 7.5, x + 3.4, 15], band(x, 11, 3.3, 4.0));
      }
      b.arc('shell', 0, 11.5, 2.4, 11, 1, 2);
      b.line('surf', -11.2, 6.5, -11.2, 3.0, 3); b.line('surf', 11.2, 6.5, 11.2, 3.0, 3);
      // A snack shack in the dunes and two rowing boats dragged up behind them.
      b.one('snackshack', -3.75, -4.75, 0);
      b.one('rowboat', 7.75, -4.25, 0.3); b.one('rowboat', -7.0, -4.25, -0.3);
      b.one('grump', -9.5, -2.6); b.one('grump', 9.0, 8.0); b.one('grump', 2.0, -3.6);
      b.one('magnet', 0, 8.5); b.one('gulp', -11.0, 15.8); b.one('clock', 11.0, -3.5);
      b.scatter('beachball', 12);
      b.scatter('starfish', 16);
      b.scatter('bucket', 18, [-11, 6.5, 11, 16]);
      b.scatter('spade', 10);
      b.scatter('lifebuoy', 8);
      b.scatter('icechest', 2);
      b.scatter('shell', 22, [-11, -4, 11, 16]);
      b.field('sanddollar', 0.5, [-12, 6.2, 12, 17], (x, z) => Math.abs(((x * 0.7 + z) % 2.4 + 2.4) % 2.4 - 1.2) < 0.4);
    },
  },
  {
    world: 'beach', w: 26, d: 33, time: 145, goals: [['shell', 50], ['umbrella', 20], ['chair', 30]], walkers: 16,
    layout(b) {
      // The sunbathing rows: four rows of six umbrellas, a deck chair by each, shells washed up
      // between the rows and a towel of sand dollars under each umbrella.
      for (let r = 0; r < 4; r++) {
        const z = -8 + r * 4.2;
        for (let k = 0; k < 6; k++) {
          const x = -10.5 + k * 4.2;
          b.one('umbrella', x, z);
          b.one('chair', x + ((k + r) % 2 ? 0.7 : -0.7), z + 1.6, 0);
          b.field('sanddollar', 0.2, [x - 1.6, z - 0.4, x + 1.6, z + 2.4], (px, pz) => Math.abs(px - x) < 1.4 && pz > z + 0.9);
        }
        b.wave('starfish', z + 2.9, 0.12, 14, -12.2, 12.2);
      }
      // The chair hire: two stacks of four deck chairs.
      b.stack(-6.3, 10.2, ['chair', 'chair', 'chair', 'chair']); b.stack(6.3, 10.2, ['chair', 'chair', 'chair', 'chair']);
      // The boat ramp at the far end: a stripe of pebbles down to the sea, rowing boats either side,
      // life rings along its edges and a boat loaded with an ice chest, a life ring and a bucket.
      b.field('pebble', 0.2, [-3.0, -16.5, 3.0, -10.6], (x, z) => (((z * 2) % 2) + 2) % 2 < 1.3);
      b.stack(0, -13.6, ['rowboat', 'icechest', 'lifebuoy', 'bucket'], 0);
      b.one('rowboat', -6.2, -14.2, 0); b.one('rowboat', 6.2, -14.2, 0);
      b.line('lifebuoy', -3.6, -15.8, -3.6, -11.2, 4); b.line('lifebuoy', 3.6, -15.8, 3.6, -11.2, 4);
      b.wave('shell', -10.6, 0.2, 12, -12, 12);
      b.field('pebble', 0.22, [-13, -16.5, 13, -10.2], (x, z) => Math.abs(x) > 3.2 && Math.sin(x * 1.3) > -0.3);
      // The near end: a snack shack ringed by ice chests, a windbreak, surfboards and sandcastles.
      b.one('snackshack', -9.2, 12.4, 0);
      b.arc('icechest', -9.2, 12.4, 2.6, 5, -0.25, 0.45);
      b.one('windbreak', 9.4, 13.8, 0);
      b.line('surf', 11.8, 9.0, 11.8, 12.6, 3);
      b.one('sandcastle', -2.4, 9.8); b.one('sandcastle', 2.4, 9.8);
      b.arc('shell', 0, 12.6, 2.3, 12, 1, 2);
      b.field('pebble', 0.2, [-13, 7.4, 13, 16.5], (x, z) => Math.hypot(x, z - 12.6) > 2.7 && Math.cos(Math.hypot(x, z - 12.6) * 2.2) > 0.1);
      b.one('grump', -8.4, -3.6); b.one('grump', 4.4, 13.8); b.one('grump', 8.4, 4.8);
      b.one('magnet', -6.3, 8.6); b.one('gulp', 0, -9.0); b.one('clock', 6.3, 8.6);
      b.scatter('beachball', 20);
      b.scatter('bucket', 24);
      b.scatter('starfish', 26);
      b.scatter('crab', 24);
      b.scatter('spade', 8);
      b.scatter('shell', 34);
      b.scatter('lifebuoy', 6);
      b.scatter('icechest', 4);
    },
  },
  {
    world: 'beach', w: 26, d: 35, time: 160, goals: [['sandcastle', 22], ['surf', 25]], walkers: 14,
    layout(b) {
      // The castle contest: nine plots, each a sandcastle in a ring of buckets and a ring of shells
      // on a bed of sand dollars, with towers of castle, ball, bucket and shell in the alleys.
      for (const z of [-14, -8.6, -3.2]) {
        for (const x of [-8.4, 0, 8.4]) {
          b.one('sandcastle', x, z);
          b.ring('bucket', x, z, 1.45, 6, 0.3);
          b.ring('shell', x, z, 2.15, 12);
          b.field('sanddollar', 0.21, [x - 2.6, z - 2.6, x + 2.6, z + 2.6], band(x, z, 1.75, 2.6));
        }
      }
      for (const x of [-4.2, 4.2]) for (const z of [-11.3, -5.9]) b.stack(x, z, ['sandcastle', 'beachball', 'bucket', 'shell']);
      b.field('pebble', 0.27, [-13, -17.5, 13, -0.2], (x, z) => Math.abs(((x + 4.2) % 8.4 + 8.4) % 8.4 - 4.2) > 2.7);
      // The entries still being built near the start: a three by three grid of sandcastles.
      b.grid('sandcastle', -2.6, 7.6, 2, 2, 2.6);
      b.field('pebble', 0.22, [-6.6, 3.6, 1.4, 11.6], (x, z) => Math.hypot(((x + 2.6) % 2.6 + 2.6) % 2.6 - 1.3, ((z - 7.6) % 2.6 + 2.6) % 2.6 - 1.3) > 0.55);
      // The surf shop: a snack shack with racks of three boards, an arc of boards round it, and
      // two lines of boards along the left edge for hire.
      b.one('snackshack', 8.8, 6.0, 0);
      b.arc('surf', 8.8, 6.0, 3.0, 3, 0.5, 1.5);
      b.stack(11.8, 1.2, ['surf', 'surf', 'surf'], 0); b.stack(11.8, 10.8, ['surf', 'surf', 'surf'], 0);
      b.field('sanddollar', 0.28, [4.0, 0.5, 13, 12.5], band(8.8, 6.0, 3.7, 6.0));
      for (const x of [-1, 1]) { b.one('umbrella', x * 6.0, 14.2); b.one('chair', x * 7.6, 15.6, 0); b.one('chair', x * 4.4, 15.6, 0); }
      b.one('windbreak', 0, 1.2, 0);
      // A second snack shack on the far side, three rowing boats and two windbreaks between the plots.
      b.one('snackshack', -10.75, 5.75, 0);
      b.one('rowboat', 2.75, 8.75, 0.2); b.one('rowboat', -4.25, 2.25, -0.2); b.one('rowboat', -7.75, 10.75, 0.4);
      b.one('windbreak', 4.75, 2.75, 0); b.one('windbreak', -11.0, 1.75, 0.2);
      b.one('grump', -6.4, -0.6); b.one('grump', 3.2, 12.6); b.one('grump', 11.6, -11.3);
      b.one('magnet', -4.2, -8.6); b.one('gulp', 4.2, -0.6); b.one('clock', -11.6, 14.0);
      b.scatter('surf', 16);
      b.scatter('sandcastle', 6);
      b.scatter('beachball', 14);
      b.scatter('starfish', 16);
      b.scatter('crab', 16);
      b.scatter('spade', 10);
      b.scatter('lifebuoy', 6);
      b.scatter('icechest', 5);
      b.scatter('shell', 16, [-12, 0, 12, 17]);
      b.field('pebble', 0.4, [-13, 11.8, 13, 17.5]);
    },
  },
  {
    world: 'beach', w: 26, d: 37, time: 195, goals: [['hut', 2], ['beachball', 75]], walkers: 18,
    layout(b) {
      // Two lifeguard posts at the far corners: a hut in a ring of life rings, a stack of rings, a
      // rowing boat and a windbreak.
      for (const x of [-1, 1]) {
        b.one('hut', x * 8.4, -14.2, 0);
        b.ring('lifebuoy', x * 8.4, -14.2, 2.6, 10, 0.05);
        b.stack(x * 4.2, -16.6, ['lifebuoy', 'lifebuoy', 'lifebuoy']);
        b.one('rowboat', x * 11.4, -8.6, 0);
        b.one('windbreak', x * 5.6, -10.0, 0);
        b.field('pebble', 0.2, [x * 8.4 - 3.6, -18.5, x * 8.4 + 3.6, -10.4], band(x * 8.4, -14.2, 1.9, 3.5));
      }
      // The boardwalk up the middle: planks of sand dollars, a line of beach balls down each side,
      // snack shacks and umbrellas off it, and two spirals of balls on the sand.
      b.field('sanddollar', 0.18, [-1.4, -12.5, 1.4, 12.5], (x, z) => (((z * 2) % 2) + 2) % 2 < 1.1);
      b.line('beachball', -2.0, 11.6, -2.0, -11.0, 10);
      b.line('beachball', 2.0, 11.6, 2.0, -11.0, 10);
      b.line('shell', -3.0, 12.2, -3.0, -11.6, 26);
      b.line('shell', 3.0, 12.2, 3.0, -11.6, 26);
      b.one('snackshack', -5.6, 4.0, 0); b.one('snackshack', 5.6, -4.0, 0);
      for (const z of [-6.0, 9.0]) { b.one('umbrella', -4.8, z); b.one('chair', -6.4, z + 1.2, 0); }
      for (const z of [1.0, 11.0]) { b.one('umbrella', 4.8, z); b.one('chair', 6.4, z + 1.2, 0); }
      b.spiral('beachball', -9.0, -1.0, 1.25, 3.2, 1.3, 8);
      b.spiral('beachball', 9.0, 6.0, 1.25, 3.2, 1.3, 8);
      b.one('sandcastle', -9.0, -1.0); b.one('sandcastle', 9.0, 6.0);
      // The sand either side: surfboards, crabs and starfish, ice chests and a field of pebbles in
      // waves.
      b.line('surf', -11.8, 9.0, -11.8, 14.0, 4); b.line('surf', 11.8, -2.4, 11.8, 1.8, 3);
      b.ring('starfish', -8.4, 12.0, 1.6, 9); b.ring('crab', 9.4, 13.6, 1.6, 9);
      b.field('pebble', 0.25, [-13, -10, 13, 18.5], (x, z) => Math.abs(x) > 2.5 && Math.sin(z * 0.8 + x * 0.25) > -0.2);
      b.one('rowboat', 9.75, -5.25, 0.3);
      b.one('grump', -10.6, 5.4); b.one('grump', 10.0, -10.8); b.one('grump', 6.2, 16.0);
      b.one('magnet', -4.2, -12.0); b.one('gulp', 4.2, 15.0); b.one('clock', 11.6, 16.6);
      b.scatter('beachball', 39);
      b.scatter('bucket', 30);
      b.scatter('starfish', 22);
      b.scatter('crab', 18);
      b.scatter('shell', 32);
      b.scatter('spade', 10);
      b.scatter('icechest', 6);
      b.scatter('chair', 4);
      b.scatter('lifebuoy', 6);
    },
  },
];
