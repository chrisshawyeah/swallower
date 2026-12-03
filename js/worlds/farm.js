// Sunny Farm: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

export const KINDS = {
  carrot: { r: 0.16, h: 0.14, name: 'carrot', names: 'carrots' },
  chick: { r: 0.2, h: 0.34, name: 'chick', names: 'chicks' },
  milk: { r: 0.25, h: 0.62, name: 'milk can', names: 'milk cans' },
  pumpkin: { r: 0.3, h: 0.45, name: 'pumpkin', names: 'pumpkins' },
  hay: { r: 0.5, h: 0.72, name: 'hay bale', names: 'hay bales' },
  fence: { r: 0.55, h: 0.6, name: 'fence', names: 'fences' },
  barrow: { r: 0.65, h: 0.62, name: 'wheelbarrow', names: 'wheelbarrows' },
  tractor: { r: 0.9, h: 1.25, name: 'tractor', names: 'tractors', tints: ['#ff4f5e', '#38c172', '#2f9bff'] },
  barn: { r: 1.9, h: 3.1, name: 'barn', names: 'barns', star: true },
};

export const LEVELS = [
  {
    world: 'farm', w: 15, d: 20, time: 20, goals: [['carrot', 96], ['chick', 34]],
    layout(b) {
      for (let k = 0; k < 4; k++) b.line('carrot', -6.0 + k * 0.9, -9.0, -6.0 + k * 0.9, -1.6, 14);
      for (let k = 0; k < 4; k++) b.line('carrot', 3.3 + k * 0.9, -9.0, 3.3 + k * 0.9, -1.6, 14);
      b.ring('chick', 0, 3.4, 1.4, 10);
      b.ring('chick', 0, 3.4, 2.3, 16);
      b.one('hay', 0, -5.4);
      b.ring('grump', 0, -5.4, 1.8, 5);
      b.one('tree', -6.4, 8.4); b.one('tree', 6.4, 8.4);
      b.scatter('grump', 7, [-6, -0.5, 6, 8.5]);
      b.scatter('chick', 10);
      b.scatter('pumpkin', 12);
      b.scatter('milk', 8);
      b.one('magnet', 0, -9.2); b.one('clock', -6.8, 0); b.one('gulp', 6.8, 0);
    },
  },
  {
    world: 'farm', w: 16, d: 21, time: 65, goals: [['pumpkin', 52], ['hay', 10]],
    layout(b) {
      b.grid('pumpkin', -4.2, -6.6, 4, 4, 0.72);
      b.grid('pumpkin', 4.2, -6.6, 4, 4, 0.72);
      b.ring('pumpkin', 0, 4.4, 1.9, 10);
      b.ring('chick', 0, 4.4, 0.9, 6);
      b.line('hay', -6, 0.8, 6, 0.8, 5);
      b.line('hay', -4.2, 7.4, 4.2, 7.4, 3);
      b.ring('grump', 0, -6.6, 1.5, 4);
      b.wave('grump', -2.2, 0.3, 3, -6, -2.6); b.wave('grump', -2.2, 0.3, 3, 2.6, 6);
      b.scatter('grump', 4, [-7, 1.5, 7, 9]);
      b.scatter('pumpkin', 14);
      b.scatter('hay', 2);
      b.scatter('carrot', 30);
      b.scatter('milk', 10);
      b.scatter('chick', 10);
      b.scatter('fence', 4);
      b.one('clock', -7.2, -9.8); b.one('gulp', 7.2, -9.8); b.one('magnet', 0, -0.8);
    },
  },
  {
    world: 'farm', w: 17, d: 22, time: 115, goals: [['fence', 16], ['barrow', 12]],
    layout(b) {
      b.line('fence', -6.4, -9.4, 6.4, -9.4, 6);
      b.line('fence', -6.4, 3.0, 6.4, 3.0, 6);
      b.line('barrow', -5.6, -4.6, 5.6, -4.6, 5);
      b.one('barrow', -5.6, 6.6); b.one('barrow', 5.6, 6.6); b.one('barrow', 0, -1.7); b.one('barrow', 0, 7.6);
      b.wave('grump', -7.0, 0.4, 3, -6.4, -3.0); b.wave('grump', -7.0, 0.4, 3, 3.0, 6.4);
      b.wave('grump', 0.8, 0.4, 3, -2.0, 2.0);
      b.wave('grump', 5.2, 0.3, 2, -6.4, -3.4); b.wave('grump', 5.2, 0.3, 2, 3.4, 6.4);
      b.scatter('grump', 5, [-7, -6, 7, 9]);
      b.scatter('fence', 6);
      b.scatter('barrow', 5);
      b.scatter('pumpkin', 18);
      b.scatter('carrot', 30);
      b.scatter('chick', 16);
      b.scatter('milk', 10);
      b.scatter('hay', 4);
      b.one('clock', -7.6, -2.4); b.one('gulp', 7.6, -2.4); b.one('magnet', 0, -10.4);
    },
  },
  {
    world: 'farm', w: 17, d: 23, time: 75, goals: [['tractor', 7], ['milk', 32]],
    layout(b) {
      b.one('tractor', -5.6, -8.6, 0.3); b.one('tractor', 5.6, -8.6, -0.3); b.one('tractor', 0, -4.4, 0); b.one('tractor', -5.6, 2.4, 0.6); b.one('tractor', 5.6, 2.4, -0.6); b.one('tractor', 0, 7.0, 0);
      b.ring('milk', 0, -4.4, 2.2, 10);
      b.line('milk', -7.4, -10.6, 7.4, -10.6, 12);
      b.one('grump', -3.3, -8.6); b.one('grump', 3.3, -8.6); b.one('grump', -5.6, -6.3); b.one('grump', 5.6, -6.3);
      b.arc('grump', 0, 7.0, 2.2, 4, 1.05, 1.95);
      b.wave('grump', 0.0, 0.4, 3, -2, 2);
      b.line('hay', -7.4, -4.4, -7.4, 8.6, 4); b.line('hay', 7.4, -4.4, 7.4, 8.6, 4);
      b.scatter('grump', 2, [-6, -6, 6, 6]);
      b.scatter('milk', 14);
      b.scatter('tractor', 1);
      b.scatter('pumpkin', 18);
      b.scatter('carrot', 30);
      b.scatter('chick', 16);
      b.scatter('fence', 4);
      b.scatter('barrow', 3);
      b.one('clock', -3, 10.6); b.one('gulp', 3, 10.6); b.one('magnet', 0, 1.4);
    },
  },
  {
    world: 'farm', w: 18, d: 24, time: 25, goals: [['barn', 1], ['tractor', 4], ['pumpkin', 38]],
    layout(b) {
      b.one('barn', 0, -8.6, 0);
      b.one('grump', -5.0, -6.4); b.one('grump', 5.0, -6.4);
      b.scatter('grump', 5, [-8, -5, 8, 0]);
      b.one('tractor', -6.2, -2.2, 0.4); b.one('tractor', 6.2, -2.2, -0.4); b.one('tractor', 0, 4.4, 0); b.one('tractor', -6.2, 8.6, 0.4); b.one('tractor', 6.2, 8.6, -0.4);
      b.ring('pumpkin', 0, 4.4, 2.3, 12);
      b.grid('pumpkin', -5.4, -10.0, 3, 3, 0.7);
      b.grid('pumpkin', 5.4, -10.0, 3, 3, 0.7);
      b.line('hay', -3.6, -2.2, 3.6, -2.2, 4);
      b.line('fence', -7.6, 1.4, -7.6, 6.4, 3); b.line('fence', 7.6, 1.4, 7.6, 6.4, 3);
      b.one('tree', -7.6, -6); b.one('tree', 7.6, -6); b.one('tree', 7.0, 10.6);
      b.wave('grump', 0.8, 0.5, 3, -2.2, 2.2);
      b.scatter('grump', 8, [-8, 2, 8, 10]);
      b.scatter('pumpkin', 18);
      b.scatter('carrot', 40);
      b.scatter('chick', 24);
      b.scatter('milk', 22);
      b.scatter('barrow', 4);
      b.scatter('hay', 8);
      b.scatter('fence', 4);
      b.scatter('tractor', 2);
      b.one('gulp', -8.2, -11.4); b.one('gulp', 8.2, -11.4); b.one('clock', -8.2, 0); b.one('magnet', 8.2, 0); b.one('clock', 0, -1.0);
    },
  },
];
