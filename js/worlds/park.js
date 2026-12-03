// Picnic Park: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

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
};

export const LEVELS = [
  {
    world: 'park', w: 7, d: 11, time: 20, goals: [['apple', 24]],
    layout(b) {
      b.grid('apple', 0, 1.4, 4, 3, 0.5);
      b.ring('apple', 0, -2.6, 1.2, 12);
      b.ring('apple', 0, -2.6, 0.55, 5);
      b.line('cupcake', -2.7, -4.6, -2.7, 3.8, 12);
      b.line('juice', 2.7, -4.6, 2.7, 3.8, 12);
      b.line('donut', -1.6, -4.8, 1.6, -4.8, 6);
    },
  },
  {
    world: 'park', w: 8, d: 12, time: 20, goals: [['cupcake', 34], ['juice', 10]],
    layout(b) {
      b.spiral('cupcake', 0, -2.2, 0.3, 2.2, 2, 22);
      b.grid('cupcake', -2.3, 2.6, 3, 3, 0.5);
      b.line('juice', -3.4, -5.2, -3.4, -0.5, 6);
      b.line('juice', 3.4, -5.2, 3.4, -0.5, 6);
      b.grid('apple', 2.3, 2.6, 3, 3, 0.48);
      b.line('donut', -2, -5.4, 2, -5.4, 7);
      b.line('cupcake', -3, 0.9, 3, 0.9, 9);
      b.scatter('sandwich', 4);
    },
  },
  {
    world: 'park', w: 9, d: 13, time: 20, goals: [['donut', 30], ['bench', 3]],
    layout(b) {
      b.heart('donut', 0, -2.4, 2.2, 20);
      b.grid('apple', 0, -2.15, 3, 2, 0.5);
      b.one('bench', -3.0, 4.0, 0); b.one('bench', 3.0, 4.0, 0); b.one('bench', 0, 0.9, 0); b.one('bench', 0, -5.6, 0);
      b.line('cupcake', -3.9, -5.6, -3.9, 2.0, 11);
      b.line('juice', 3.9, -5.6, 3.9, 2.0, 11);
      b.wave('apple', 2.6, 0.3, 12, -2.8, 2.8);
      b.arc('donut', -3.0, 4.0, 1.1, 5, 0.1, 0.9); b.arc('donut', 3.0, 4.0, 1.1, 5, 0.1, 0.9);
      b.scatter('donut', 6);
      b.scatter('sandwich', 6);
      b.scatter('basket', 2);
    },
  },
  {
    world: 'park', w: 10, d: 14, time: 20, goals: [['sandwich', 30], ['tree', 5]],
    layout(b) {
      b.one('tree', -3.8, -5.8); b.one('tree', 3.8, -5.8); b.one('tree', -3.8, 0.6); b.one('tree', 3.8, 0.6); b.one('tree', 0, -3.4);
      b.ring('sandwich', 0, -3.4, 1.7, 12);
      b.line('sandwich', -2.6, 3.0, 2.6, 3.0, 8);
      b.line('sandwich', -4.4, 2.4, -4.4, 5.6, 5);
      b.arc('sandwich', -3.8, -5.8, 1.2, 4, 0, 0.6); b.arc('sandwich', 3.8, -5.8, 1.2, 4, 0.4, 1.0);
      b.grid('cupcake', -1.6, -0.4, 4, 3, 0.5);
      b.grid('apple', 1.6, -0.4, 4, 3, 0.48);
      b.one('bench', -2.6, 5.4, 0.3); b.one('bench', 2.8, 5.4, -0.3);
      b.one('gulp', 0, -6.4);
      b.scatter('juice', 10);
      b.scatter('donut', 10);
      b.scatter('basket', 3);
    },
  },
  {
    world: 'park', w: 11, d: 15, time: 20, goals: [['apple', 40], ['cart', 1]],
    layout(b) {
      b.one('cart', 0, -4.8, 0.3);
      b.ring('donut', 0, -4.8, 2.2, 14);
      b.one('table', -3.4, -1.0, 0.2); b.one('table', 3.4, -1.0, -0.2);
      b.ring('cupcake', -3.4, -1.0, 1.5, 10); b.ring('juice', 3.4, -1.0, 1.5, 10);
      b.one('tree', -4.6, 5.2); b.one('tree', 4.6, 5.2); b.one('tree', -4.6, -6.6); b.one('tree', 4.6, -6.6);
      b.one('basket', 0, 1.0);
      b.ring('apple', 0, 1.0, 1.1, 11);
      b.grid('apple', 0, 4.0, 5, 2, 0.48);
      b.line('apple', -1.6, -1.9, 1.6, -1.9, 7);
      b.one('bench', -2.6, 5.6, 0.2); b.one('bench', 2.6, 5.6, -0.2);
      b.scatter('apple', 16);
      b.scatter('sandwich', 14);
      b.scatter('basket', 6);
      b.one('gulp', -5.0, 1.4); b.one('gulp', 5.0, -3.6);
    },
  },
];
