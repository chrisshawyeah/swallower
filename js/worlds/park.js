// Picnic Park: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).
//
// The park's things open a new size at every step from 1 to 11: crumbs, apples and cupcakes at
// size 1, a sandwich at 2, a basket or a lamp post at 3, a bush at 4, a cool box at 5, a tree or a
// bench at 6, a swing at 7, a picnic table at 8, a seesaw at 9, the ice-cream cart at 10 and the
// fountain at 11. Crumbs, petals and acorns lie by the thousand in the gaps, each worth a sliver.

export const KINDS = {
  apple: { r: 0.18, h: 0.38, name: 'apple', names: 'apples' },
  cupcake: { r: 0.2, h: 0.42, name: 'cupcake', names: 'cupcakes' },
  juice: { r: 0.2, h: 0.46, name: 'juice box', names: 'juice boxes' },
  donut: { r: 0.24, h: 0.16, name: 'donut', names: 'donuts' },
  sandwich: { r: 0.3, h: 0.3, name: 'sandwich', names: 'sandwiches' },
  basket: { r: 0.4, h: 0.5, name: 'basket', names: 'baskets' },
  bench: { r: 0.7, h: 0.62, name: 'bench', names: 'benches' },
  tree: { r: 0.6, h: 1.9, name: 'tree', names: 'trees' },
  table: { r: 0.95, h: 0.78, name: 'picnic table', names: 'picnic tables' },
  cart: { r: 1.3, h: 2.3, name: 'ice-cream cart', names: 'ice-cream carts', star: true },
  crumb: { r: 0.06, h: 0.06, name: 'crumb', names: 'crumbs', crumb: true, worth: 0.15, tints: ['#f3c77b', '#e0a15b', '#fff1c1'] },
  petal: { r: 0.07, h: 0.03, name: 'petal', names: 'petals', crumb: true, worth: 0.15, tints: ['#ff8fc4', '#ffffff', '#ffd23f', '#c9a0ff'] },
  acorn: { r: 0.08, h: 0.14, name: 'acorn', names: 'acorns', crumb: true, worth: 0.25 },
  flowerpot: { r: 0.22, h: 0.44, name: 'flower pot', names: 'flower pots', tints: ['#ff5fa2', '#ffd23f', '#b088ff', '#ff7b54'] },
  lamppost: { r: 0.36, h: 2.1, name: 'lamp post', names: 'lamp posts' },
  shrub: { r: 0.46, h: 0.7, name: 'bush', names: 'bushes', tints: ['#ffffff', '#ff8fc4', '#ffd23f'] },
  coolbox: { r: 0.55, h: 0.5, name: 'cool box', names: 'cool boxes', tints: ['#2f9bff', '#ff4f5e', '#38c172'] },
  swingset: { r: 0.82, h: 1.7, name: 'swing', names: 'swings' },
  seesaw: { r: 1.15, h: 0.8, name: 'seesaw', names: 'seesaws' },
  fountain: { r: 1.6, h: 2.1, name: 'fountain', names: 'fountains' },
};

export const LEVELS = [
  {
    world: 'park', w: 12, d: 20, time: 25, goals: [['apple', 60], ['flowerpot', 12]],
    layout(b) {
      // Picnic rings at the top: apples in the middle, cupcakes round them, juice boxes outside,
      // and four small rings in the corners.
      b.ring('apple', 0, -6.2, 0.75, 7);
      b.ring('cupcake', 0, -6.2, 1.4, 13, 0.2);
      b.ring('juice', 0, -6.2, 2.05, 19);
      for (const x of [-4.2, 4.2]) {
        b.ring('cupcake', x, -8.2, 0.85, 8); b.one('apple', x, -8.2);
        b.ring('juice', x, -4.0, 0.85, 8); b.one('apple', x, -4.0);
      }
      // Two orchards of apples, a path of apples between them and juice boxes down the sides.
      b.grid('apple', -3.2, 0.2, 5, 5, 0.56);
      b.grid('apple', 3.2, 0.2, 5, 5, 0.56);
      b.line('apple', 0, -2.8, 0, 2.4, 7);
      b.line('juice', -5.3, -2.0, -5.3, 3.0, 8);
      b.line('juice', 5.3, -2.0, 5.3, 3.0, 8);
      b.wave('cupcake', 3.6, 0.35, 18, -5.2, 5.2);
      // The flower garden by the start: two beds of flower pots, petals fallen in them, and more
      // pots left out by the orchards and in the top corners.
      for (const x of [-3.4, 3.4]) { b.ring('flowerpot', x, 6.4, 1.25, 4, Math.PI / 4); b.one('flowerpot', x, 6.4); b.one('flowerpot', x * 1.53, -9.2); b.one('flowerpot', x * 0.3, -3.3); }
      const bed = (x, z) => Math.hypot(Math.abs(x) - 3.4, z - 6.4) < 1.9;
      b.field('petal', 0.24, [-5.4, 4.6, 5.4, 8.4], bed);
      // Crumbs everywhere else, but for a clear patch of grass where the hole starts.
      b.field('crumb', 0.37, null, (x, z) => !bed(x, z) && Math.hypot(x, z - 9) > 1.9);
    },
  },
  {
    world: 'park', w: 14, d: 21, time: 25, goals: [['cupcake', 85], ['juice', 25]],
    layout(b) {
      // The bakery spiral: cupcakes curling out from a cupcake tower, a ring of donuts round it.
      b.stack(0, -5.2, ['donut', 'cupcake', 'cupcake', 'cupcake']);
      b.spiral('cupcake', 0, -5.2, 0.62, 3.4, 3, 64);
      b.ring('donut', 0, -5.2, 4.1, 30);
      b.line('donut', -6.1, -9.6, -6.1, -2.6, 10);
      b.line('donut', 6.1, -9.6, 6.1, -2.6, 10);
      // Four juice stands: a basket with juice boxes piled on it, more juice round it.
      for (const [x, z] of [[-4.6, 0.4], [4.6, 0.4], [-4.6, 3.8], [4.6, 3.8]]) {
        b.stack(x, z, ['basket', 'juice', 'juice']);
        b.ring('juice', x, z, 0.82, 5);
      }
      // The lawn: apples between the stands, rows of cupcakes, beds of flower pots by the start.
      b.grid('apple', 0, 2.2, 5, 4, 0.55);
      b.grid('cupcake', 0, 6.0, 9, 3, 0.6);
      for (const x of [-4.6, 4.6]) b.ring('flowerpot', x, 7.6, 0.9, 8);
      b.scatter('sandwich', 10, [-6.8, -1, 6.8, 9.5]);
      const bed = (x, z) => Math.hypot(Math.abs(x) - 4.6, z - 7.6) < 1.5;
      b.field('petal', 0.22, [-6.6, 6.2, 6.6, 9.2], bed);
      b.field('crumb', 0.35, null, (x, z) => !bed(x, z));
    },
  },
  {
    world: 'park', w: 16, d: 23, time: 30, goals: [['donut', 75], ['bench', 8]],
    layout(b) {
      // The heart garden at the top: a heart of donuts round a ring of them, flower pots and petals
      // inside.
      b.heart('donut', 0, -8.4, 3.2, 26);
      b.ring('donut', 0, -7.6, 1.0, 10);
      b.one('flowerpot', 0, -7.6);
      for (const s of [-1, 1]) b.one('flowerpot', s * 1.5, -9.4);
      const heart = (x, z) => Math.hypot(x, z + 8.2) < 2;
      b.field('petal', 0.22, [-2.4, -10.4, 2.4, -6], heart);
      // Its corners: apples, cupcakes and juice boxes in blocks, a bush at each side.
      for (const s of [-1, 1]) {
        b.grid('apple', s * 5.6, -9.6, 4, 4, 0.5);
        b.grid(s < 0 ? 'cupcake' : 'juice', s * 5.6, -6.4, 4, 3, 0.5);
        b.one('shrub', s * 7.2, -4.4);
      }
      // The bench square in the middle: benches round a block of donuts.
      for (const x of [-1.8, 0, 1.8]) { b.one('bench', x, -1.1, 0); b.one('bench', x, 4.1, Math.PI); }
      for (const z of [0.6, 2.4]) { b.one('bench', -2.8, z, Math.PI / 2); b.one('bench', 2.8, z, -Math.PI / 2); }
      b.grid('donut', 0, 1.5, 4, 4, 0.6);
      // The lamp-lit loop round it: lamp posts in a ring between a ring of donuts and one of apples.
      b.ring('lamppost', 0, 1.5, 5.5, 12, Math.PI / 12);
      b.ring('donut', 0, 1.5, 4.8, 32);
      b.ring('apple', 0, 1.5, 6.15, 38);
      // The lawn by the start: rows of cupcakes and juice boxes, baskets in the corners.
      b.line('cupcake', -7.4, -2.5, -7.4, 6.5, 14);
      b.line('juice', 7.4, -2.5, 7.4, 6.5, 14);
      for (const s of [-1, 1]) { b.one('basket', s * 6.6, 9.8); b.one('shrub', s * 4.4, 10.6); b.ring('flowerpot', s * 5.4, 8.6, 0.7, 6); }
      b.scatter('sandwich', 22, [-7.5, -3, 7.5, 11]);
      const strip = (x, z) => z > -5.2 && z < -2.6;
      b.field('acorn', 0.36, [-8, -5.2, 8, -2.6]);
      b.field('crumb', 0.34, null, (x, z) => !heart(x, z) && !strip(x, z));
    },
  },
  {
    world: 'park', w: 17, d: 25, time: 40, goals: [['sandwich', 75], ['tree', 12]],
    layout(b) {
      // The grove at the top: a ring of trees round a picnic of sandwiches, rows of trees and bushes
      // down each side, acorns under them all.
      b.ring('tree', 0, -7.4, 3.0, 6);
      b.stack(0, -7.4, ['basket', 'sandwich', 'sandwich']);
      b.ring('sandwich', 0, -7.4, 1.6, 10);
      for (const s of [-1, 1]) {
        for (const z of [-11.2, -8.6, -6.0, -3.4]) b.one('tree', s * 6.9, z);
        for (const z of [-9.9, -7.3, -4.7]) b.one('shrub', s * 6.9, z);
        b.grid('apple', s * 4.6, -11.4, 3, 2, 0.5);
        b.grid('cupcake', s * 4.6, -7.4, 3, 6, 0.5);
      }
      b.one('gulp', 0, -11.6);
      b.field('acorn', 0.34, [-8.5, -12.5, 8.5, -1.6]);
      // A wavy row of sandwiches across the middle, and juice boxes and cupcakes under it.
      b.wave('sandwich', -0.6, 0.45, 20, -7.6, 7.6);
      b.wave('juice', 0.9, 0.35, 18, -7.4, 7.4);
      // The sandwich lawn: two blocks of sandwiches, piled picnic baskets between them, cool boxes
      // and benches by the paths, lamp posts down the middle.
      b.grid('sandwich', -4.4, 5.2, 4, 5, 0.72);
      b.grid('sandwich', 4.4, 5.2, 4, 5, 0.72);
      for (const z of [3.0, 5.2, 7.4]) b.stack(0, z, ['basket', 'sandwich', 'sandwich']);
      for (const s of [-1, 1]) {
        b.one('coolbox', s * 7.6, 2.8); b.one('coolbox', s * 7.6, 7.6);
        b.one('bench', s * 4.4, 9.2, 0);
        b.one('lamppost', s * 1.8, 2.6); b.one('lamppost', s * 1.8, 7.8);
        b.line('cupcake', s * 7.8, 4.0, s * 7.8, 6.4, 4);
      }
      b.scatter('donut', 28, [-8, 2, 8, 12]);
      b.scatter('apple', 20, [-8, 2, 8, 12]);
      b.scatter('cupcake', 14, [-8, 2, 8, 12]);
      b.scatter('juice', 14, [-8, 2, 8, 12]);
      b.field('crumb', 0.34, [-8.5, -1.6, 8.5, 12.5]);
    },
  },
  {
    world: 'park', w: 19, d: 27, time: 45, goals: [['apple', 100], ['cart', 2]],
    layout(b) {
      // The picnic hill at the top: a fountain, picnic tables laid with baskets and food, a swing
      // and a seesaw on each side, apples and cupcakes in rings round the fountain and apples in
      // rows beside it.
      b.one('fountain', 0, -9.4, 0);
      b.ring('apple', 0, -9.4, 2.15, 18);
      b.ring('cupcake', 0, -9.4, 2.75, 22, 0.1);
      for (const s of [-1, 1]) {
        b.stack(s * 4.6, -11.2, ['table', 'basket', 'sandwich', 'apple'], 0);
        b.stack(s * 4.6, -7.4, ['table', 'basket', 'sandwich', 'apple'], 0);
        b.one('swingset', s * 8.1, -12.0, Math.PI / 2);
        b.one('seesaw', s * 7.9, -8.6, Math.PI / 2);
        b.line('apple', s * 3.35, -13.1, s * 3.35, -5.6, 7);
        b.grid('sandwich', s * 7.9, -5.4, 2, 2, 0.7);
      }
      b.wave('juice', -4.9, 0.3, 22, -6.6, 6.6);
      // The cart square in the middle: three ice-cream carts, benches and lamp posts round them,
      // apples in a block in the middle.
      b.one('cart', -5.0, 0.4, 0.3); b.one('cart', 5.0, 0.4, -0.3); b.one('cart', 0, -2.2, 0);
      b.grid('apple', 0, 1.6, 6, 4, 0.5);
      for (const s of [-1, 1]) {
        b.one('bench', s * 2.6, -2.6, 0); b.one('bench', s * 2.6, 3.6, Math.PI);
        b.one('lamppost', s * 8.2, -2.6); b.one('lamppost', s * 8.2, 3.4);
        b.ring('cupcake', s * 5.0, 0.4, 1.9, 14);
        b.one('coolbox', s * 7.6, -3.85);
      }
      b.wave('cupcake', 4.9, 0.25, 30, -8.8, 8.8);
      // The orchard by the start: trees with rings of apples round them, cupcakes and juice boxes
      // laid out between.
      for (const [x, z] of [[-6.4, 6.8], [0, 6.8], [6.4, 6.8], [-6.4, 10.6], [6.4, 10.6]]) {
        b.one('tree', x, z);
        b.ring('apple', x, z, 1.05, 9);
      }
      b.grid('cupcake', -3.2, 8.7, 4, 4, 0.5);
      b.grid('juice', 3.2, 8.7, 4, 4, 0.5);
      for (const s of [-1, 1]) { b.one('shrub', s * 3.4, 12.2); b.ring('flowerpot', s * 8.4, 8.7, 0.6, 4); }
      b.one('gulp', -8.4, -1.0); b.one('gulp', 8.4, 6.0);
      b.scatter('basket', 6, [-9, -6, 9, 12]);
      b.scatter('sandwich', 16, [-9, -6, 9, 12]);
      b.scatter('donut', 22, [-9, -6, 9, 12]);
      const hill = (x, z) => Math.abs(x) < 3.2 && z > -12.6 && z < -6.2 && Math.hypot(x, z + 9.4) > 3.1;
      b.field('acorn', 0.36, [-9.5, 5.4, 9.5, 13.5]);
      b.field('petal', 0.26, [-3.2, -12.6, 3.2, -6.2], hill);
      b.field('crumb', 0.32, [-9.5, -13.5, 9.5, 5.4], (x, z) => !hill(x, z));
    },
  },
];
