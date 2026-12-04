// Sunny Farm: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

export const KINDS = {
  // Crumbs: grain, eggs and corn, laid by the thousand in fields between the farm's districts.
  grain: { r: 0.05, h: 0.06, name: 'grain', names: 'grains', crumb: true, worth: 0.1 },
  egg: { r: 0.07, h: 0.16, name: 'egg', names: 'eggs', crumb: true, worth: 0.1 },
  corn: { r: 0.08, h: 0.1, name: 'corn cob', names: 'corn cobs', crumb: true, worth: 0.15 },
  carrot: { r: 0.16, h: 0.14, name: 'carrot', names: 'carrots' },
  chick: { r: 0.2, h: 0.34, walk: 0.6, waddle: 0.04, name: 'chick', names: 'chicks' },
  milk: { r: 0.25, h: 0.62, name: 'milk can', names: 'milk cans' },
  pumpkin: { r: 0.3, h: 0.45, name: 'pumpkin', names: 'pumpkins' },
  lamb: { r: 0.38, h: 0.6, walk: 0.7, waddle: 0.04, name: 'lamb', names: 'lambs' },
  piglet: { r: 0.46, h: 0.6, walk: 0.8, waddle: 0.04, name: 'piglet', names: 'piglets' },
  hay: { r: 0.5, h: 0.72, name: 'hay bale', names: 'hay bales' },
  fence: { r: 0.55, h: 0.6, name: 'fence', names: 'fences' },
  barrow: { r: 0.65, h: 0.62, name: 'wheelbarrow', names: 'wheelbarrows' },
  // The big farm things are worth far more than their size, as the big things in Hole.io are: a board
  // with silos and windmills asks more for each size, so the hole stays small for longer, and eating
  // the first silo is a jump.
  cow: { r: 0.78, h: 1.25, name: 'cow', names: 'cows', worth: 100 },
  tractor: { r: 0.9, h: 1.25, name: 'tractor', names: 'tractors', tints: ['#ff4f5e', '#38c172', '#2f9bff'], worth: 60 },
  haycart: { r: 1.12, h: 1.45, name: 'hay cart', names: 'hay carts', worth: 300 },
  silo: { r: 1.38, h: 3.72, name: 'silo', names: 'silos', worth: 2500 },
  windmill: { r: 1.62, h: 3.5, name: 'windmill', names: 'windmills', worth: 3500 },
  barn: { r: 1.9, h: 3.1, name: 'barn', names: 'barns', star: true, worth: 1200 },
};

// Things in a straight row, all facing one way, so rows of crops read as rows.
function row(b, kind, x0, z0, x1, z1, n, rot = 0) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    b.one(kind, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, rot);
  }
}
// A bed of crops: `rows` rows of `n` from x0 to x1, the first at z0 and each `gap` further on.
function bed(b, kind, x0, x1, z0, rows, n, gap) {
  for (let j = 0; j < rows; j++) row(b, kind, x0, z0 + j * gap, x1, z0 + j * gap, n);
}
// A pen: fences round a box `w` by `d` about (cx, cz), with a gate left open in the middle of the
// side nearest the player. Fences stand at least 1.2 m apart, so none crowds out the next.
function pen(b, cx, cz, w, d) {
  const x0 = cx - w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const nx = Math.floor(w / 1.2) + 1, nz = Math.floor((d - 2.4) / 1.2) + 1;
  for (let i = 0; i < nx; i++) {
    const x = x0 + (w * i) / (nx - 1);
    b.one('fence', x, z0, 0);
    if (Math.abs(x - cx) >= 1.3) b.one('fence', x, z1, 0);
  }
  for (let j = 0; j < nz; j++) {
    const z = z0 + 1.2 + ((d - 2.4) * j) / Math.max(1, nz - 1);
    b.one('fence', x0, z, Math.PI / 2); b.one('fence', x0 + w, z, Math.PI / 2);
  }
}
// Shapes for the crumb fields (Board.field's `keep`): furrows across the board, and a round patch.
const furrows = (period, share) => (x, z) => (((z % period) + period) % period) < period * share;
const patch = (cx, cz, r0, r1) => (x, z) => { const d = Math.hypot(x - cx, z - cz); return d >= r0 && d <= r1; };

export const LEVELS = [
  {
    world: 'farm', w: 26, d: 35, time: 150, goals: [['carrot', 240], ['chick', 85]], walkers: 22,
    layout(b) {
      // Vegetable rows: a carrot bed at the far end and carrots coming up all over the farm, with three
      // hay carts and a windmill standing over them.
      bed(b, 'carrot', -5.5, 5.5, -17, 3, 12, 0.6);
      b.scatter('carrot', 216);
      b.one('haycart', -8.4, -15.4, -0.3); b.one('haycart', 8.4, -15.4, 0.3); b.one('haycart', -8.4, 2.2, 1.2); b.one('windmill', 8.4, 2.2);
      // The hen yard: a pen of chicks in rings round a hay tower, its floor strewn with eggs.
      pen(b, 0, -7.5, 9, 8);
      b.stack(0, -7.5, ['hay', 'hay', 'hay']);
      b.ring('chick', 0, -7.5, 1.3, 9); b.ring('chick', 0, -7.5, 2.1, 14); b.ring('chick', 0, -7.5, 2.9, 19);
      b.field('egg', 0.3, [-4.1, -11.1, 4.1, -3.9]);
      // A second brood out in the open, near the start.
      b.stack(8, 11, ['hay', 'hay']);
      b.ring('chick', 8, 11, 1.0, 7); b.ring('chick', 8, 11, 1.8, 12);
      b.field('egg', 0.3, [4.4, 7.4, 11.6, 14.6], patch(8, 11, 0, 3.4));
      // The lamb pen.
      pen(b, -8, 11, 7.2, 6);
      b.grid('lamb', -8, 11, 3, 2, 1.4);
      // The dairy corner: milk cans and four cows.
      b.grid('milk', -9, -10.5, 5, 3, 0.62);
      row(b, 'cow', -12.0, -6, -6.4, -6, 4, 0.2);
      row(b, 'milk', -12, -2.5, -6, -2.5, 6);
      // The east yard: piglets, two tractors and the barrows.
      b.grid('piglet', 8.5, -10.5, 3, 2, 1.2);
      b.one('tractor', 7, -6, 0.3); b.one('tractor', 11, -6, -0.3);
      row(b, 'barrow', 6, -2.2, 11, -2.2, 3, Math.PI / 2);
      // The middle: a hay cart, two hay towers and a pumpkin patch in a little cornfield.
      b.one('haycart', 0, 1.0, 0);
      b.stack(-2.6, 4.5, ['hay', 'hay', 'hay']); b.stack(2.6, 4.5, ['hay', 'hay']);
      b.grid('pumpkin', 0, 8.5, 6, 3, 0.75);
      b.field('corn', 0.34, [-4.2, 5.6, 4.2, 11.2], furrows(0.68, 0.5));
      b.scatter('chick', 30); b.scatter('milk', 30); b.scatter('lamb', 12); b.scatter('piglet', 12);
      b.one('tree', -12, 16.4); b.one('tree', 12, 16.4); b.one('tree', 12.1, -12.5); b.one('tree', -12.1, -4.2);
      for (const [x, z] of [[-6.5, -13], [2.4, -13.2], [6.5, 6.0], [-11.8, 5.6]]) b.one('grump', x, z);
      b.one('clock', -3.5, 15); b.one('gulp', 5.5, -13); b.one('magnet', -6.5, 6.5);
      // Grain in furrows over the rest of the farm.
      b.field('grain', 0.32, null, furrows(1.2, 0.66));
    },
  },
  {
    world: 'farm', w: 28, d: 37, time: 170, goals: [['pumpkin', 130], ['hay', 25]], walkers: 24,
    layout(b) {
      // Pumpkin fields: four fields of pumpkins in rows, corn growing between them, and strays everywhere.
      for (const [cx, cz] of [[-8.5, -13], [8.5, -13], [-8.5, 4.5], [8.5, 4.5]]) {
        b.grid('pumpkin', cx, cz, 5, 4, 1.1);
        b.field('corn', 0.39, [cx - 2.8, cz - 2.0, cx + 2.8, cz + 2.0]);
      }
      // The hay loft: a pen of hay towers, ringed with bales.
      pen(b, 0, -4, 10, 10);
      for (const x of [-1.6, 0, 1.6]) for (const z of [-4.8, -3.2]) b.stack(x, z, ['hay', 'hay', 'hay']);
      b.ring('hay', 0, -4, 3.4, 10);
      b.one('haycart', -3.2, 5.0, 0.2); b.one('haycart', 3.2, 5.0, -0.2);
      // The west yard: a silo and three cows; the east yard: lambs, piglets and a tractor.
      b.one('silo', -11.8, -4.5);
      row(b, 'cow', -8, -7.2, -8, -1.6, 3, 1.2);
      pen(b, 10, -5, 4.8, 4.8); b.grid('lamb', 10, -5, 3, 3, 1.0);
      row(b, 'piglet', 7.5, -1.2, 12.5, -1.2, 4);
      b.one('tractor', 10, -9, 0.4);
      // Near the start: carrot beds, milk cans, a brood of chicks round a tree in a ring of pumpkins.
      bed(b, 'carrot', -7, -2, 9.0, 4, 10, 0.6); bed(b, 'carrot', 2, 7, 9.0, 4, 10, 0.6);
      b.grid('milk', -10, 13, 4, 3, 0.62);
      b.one('tree', 10, 13);
      b.ring('chick', 10, 13, 1.2, 8); b.ring('chick', 10, 13, 2.0, 12); b.ring('pumpkin', 10, 13, 2.8, 16);
      b.field('egg', 0.3, [6.6, 9.6, 13.4, 16.4], patch(10, 13, 0.9, 3.3));
      b.one('tractor', -5, 15, 0.3); b.one('tractor', 5, 15.5, -0.3);
      b.one('barrow', -2.5, 13.5, 1.2); b.one('barrow', 2.5, 13.5, 1.9);
      b.one('tree', -12.8, 17.2); b.one('silo', 12.3, -16.8);
      // Two windmills and two more silos stand over the fields.
      b.one('windmill', 0, -16.3, 0.4); b.one('windmill', 0, 12.5, 1.1); b.one('silo', 12.4, 7.6); b.one('silo', -12.3, -16.8);
      b.scatter('pumpkin', 40);
      b.scatter('chick', 20); b.scatter('milk', 14);
      for (const [x, z] of [[-4, -14.5], [12.4, -9.5], [-12.4, 1.2], [-4.6, 7.2]]) b.one('grump', x, z);
      b.one('clock', 0, 9.5); b.one('gulp', 0, -14); b.one('magnet', -12.5, 8);
      b.field('grain', 0.31, null, furrows(1.2, 0.66));
    },
  },
  {
    world: 'farm', w: 30, d: 38, time: 210, goals: [['fence', 40], ['barrow', 30]], walkers: 26,
    layout(b) {
      // Four pens: lambs, piglets, cows and a brood of chicks.
      pen(b, -8.5, -12.5, 9.6, 7.2); b.grid('lamb', -8.5, -12.5, 4, 3, 1.1);
      pen(b, 8.5, -12.5, 9.6, 7.2); b.grid('piglet', 8.5, -12.5, 4, 2, 1.3);
      pen(b, -8.5, 1.5, 9.6, 7.2); b.grid('cow', -8.5, 1.5, 3, 2, 2.0);
      pen(b, 8.5, 1.5, 9.6, 7.2); b.stack(8.5, 1.5, ['hay', 'hay']);
      b.ring('chick', 8.5, 1.5, 1.0, 7); b.ring('chick', 8.5, 1.5, 1.8, 12); b.ring('chick', 8.5, 1.5, 2.6, 17);
      b.field('egg', 0.3, [4.0, -1.8, 13.0, 4.8]);
      // Between the pens: a lane of wheelbarrows, a carrot bed and pumpkin rows.
      row(b, 'barrow', 0, -15, 0, 3, 8, Math.PI / 2);
      bed(b, 'carrot', -10.6, -4.5, -6.6, 3, 11, 0.6);
      bed(b, 'pumpkin', 4.5, 10.6, -6.6, 3, 9, 0.75);
      // Two silos at the ends of the beds, and two windmills over the tool yard.
      b.one('silo', -13.4, -5.8); b.one('silo', 13.4, -5.8);
      b.one('windmill', -8.5, 16.8, 0.3); b.one('windmill', 8.5, 16.8, -0.3);
      // The tool yard: wheelbarrows in rows, a hay cart, hay towers, milk cans, two tractors and a silo.
      row(b, 'barrow', -9, 8.5, 9, 8.5, 10, Math.PI / 2); row(b, 'barrow', -9, 10.5, 9, 10.5, 10, Math.PI / 2);
      b.field('corn', 0.35, [-10, 7.6, 10, 11.4]);
      b.one('haycart', 0, 13.6, 0);
      b.stack(-5, 14.5, ['hay', 'hay', 'hay']); b.stack(5, 14.5, ['hay', 'hay']);
      b.grid('milk', -11, 12.6, 4, 3, 0.62);
      b.one('tractor', -12.5, 16, 0.3); b.one('tractor', 12.5, 16, -0.3);
      b.one('silo', 12.6, 9.5);
      b.one('tree', -14, -18); b.one('tree', 14, -18);
      b.scatter('barrow', 4, [-14, -17, 14, 16]);
      b.scatter('chick', 10); b.scatter('milk', 20); b.scatter('carrot', 30);
      for (const [x, z] of [[-1.8, -7.0], [13.8, 6.8], [-6, 7.0]]) b.one('grump', x, z);
      b.one('clock', 0, 6.5); b.one('gulp', -14, 9); b.one('magnet', 0, -17.5);
      b.field('grain', 0.3, null, furrows(1.2, 0.66));
    },
  },
  {
    world: 'farm', w: 30, d: 40, time: 210, goals: [['tractor', 18], ['milk', 80]], walkers: 28,
    layout(b) {
      // The dairy: milk cans by the churn-full, a herd of cows, and a silo ringed with more cans.
      b.grid('milk', -10, -15.5, 7, 4, 0.62); b.scatter('milk', 14);
      b.field('corn', 0.36, [-13, -18, -2.6, -13.6]);
      b.grid('cow', -9, -9.5, 6, 2, 1.9);
      b.one('silo', 9, -14);
      b.ring('milk', 9, -14, 2.3, 18); b.ring('milk', 9, -14, 3.0, 22);
      b.one('windmill', 0, -16.8, 0.5);
      // The tractor sheds: three rows of tractors, each with a wall of hay behind it.
      for (const z of [-1.5, 4.5, 10.5]) {
        row(b, 'hay', -6, z - 1.6, 6, z - 1.6, 11, Math.PI / 2);
        row(b, 'tractor', -5, z, 5, z, 6, Math.PI / 2);
      }
      // Beside the sheds: a lamb pen, a silo and a windmill, piglets, more tractors and wheelbarrows.
      pen(b, -11, 4, 6.0, 7.2); b.grid('lamb', -11, 4, 3, 3, 1.1);
      b.one('silo', 13.4, 0.2); b.one('windmill', -12.4, -2.4, 0.3);
      b.grid('piglet', 11, 4, 3, 3, 1.1);
      b.one('tractor', 11, 10, -0.3); b.one('tractor', -11, 11.5, -0.2);
      row(b, 'barrow', 7.5, -6, 13, -6, 3, Math.PI / 2);
      // By the start: carrot beds, a row of milk cans, chicks and a hay cart.
      bed(b, 'carrot', -9, -3, 14, 3, 10, 0.6); bed(b, 'carrot', 3, 9, 14, 3, 10, 0.6);
      row(b, 'milk', -3, 12.6, 3, 12.6, 6);
      b.ring('chick', 12, 16, 1.4, 10);
      b.field('egg', 0.3, [9.6, 13.6, 14.4, 18.4], patch(12, 16, 0, 2.3));
      b.one('haycart', -12.5, 16.5, 0.3);
      b.one('tree', 14, -19); b.one('tree', -14.2, -19.2);
      b.scatter('chick', 40); b.scatter('carrot', 30); b.scatter('pumpkin', 24); b.scatter('lamb', 8);
      for (const [x, z] of [[-1, -8.5], [13, -8.5], [-7, 10.5], [7.5, 7.5]]) b.one('grump', x, z);
      b.one('clock', 0, 16); b.one('gulp', 0, -11.5); b.one('magnet', -14, -5.5);
      b.field('grain', 0.28, null, furrows(1.2, 0.66));
    },
  },
  {
    world: 'farm', w: 31, d: 42, time: 235, goals: [['barn', 1], ['tractor', 8], ['pumpkin', 90]], walkers: 30,
    layout(b) {
      // The barnyard: the barn in a ring of hay and a ring of pumpkins, two silos and two hay carts.
      b.one('barn', 0, -15.5, 0);
      b.ring('hay', 0, -15.5, 3.6, 16); b.ring('pumpkin', 0, -15.5, 4.6, 26);
      b.one('silo', -9, -17); b.one('silo', 9, -17);
      b.one('haycart', -12.8, -17.5, 0.3); b.one('haycart', 12.8, -17.5, -0.3);
      // The fields: two pumpkin fields with corn between the rows, a carrot bed and a herd of cows.
      b.grid('pumpkin', -9, -5, 7, 5, 0.86); b.grid('pumpkin', 9, -5, 7, 5, 0.86);
      b.field('corn', 0.39, [-12.2, -7, -5.8, -3]); b.field('corn', 0.39, [5.8, -7, 12.2, -3]);
      bed(b, 'carrot', -4, 4, -10, 3, 14, 0.6);
      b.grid('cow', 0, -3, 2, 3, 2.0);
      // The pens: lambs on the left, piglets on the right, chicks round hay between them.
      pen(b, -9.5, 7.5, 9.6, 7.2); b.grid('lamb', -9.5, 7.5, 4, 3, 1.1);
      pen(b, 9.5, 7.5, 9.6, 7.2); b.grid('piglet', 9.5, 7.5, 4, 2, 1.3);
      b.stack(0, 4.5, ['hay', 'hay', 'hay']);
      b.ring('chick', 0, 4.5, 1.2, 8); b.ring('chick', 0, 4.5, 2.0, 12);
      b.field('egg', 0.3, [-2.6, 1.9, 2.6, 7.1], patch(0, 4.5, 0.7, 2.6));
      b.stack(-3, 8, ['hay', 'hay', 'hay']); b.stack(3, 8, ['hay', 'hay', 'hay']);
      // The farmyard: two rows of tractors, a windmill, milk cans and wheelbarrows.
      row(b, 'tractor', -12, 13.5, -4, 13.5, 5, Math.PI / 2); row(b, 'tractor', 4, 13.5, 12, 13.5, 5, Math.PI / 2);
      b.one('windmill', -12.5, 17.8, 0);
      b.grid('milk', 8, 17.5, 6, 3, 0.62);
      row(b, 'barrow', -3, 17, 3, 17, 3, Math.PI / 2);
      // Four more hay carts stand round the fields, and a third silo in the farmyard's corner.
      b.one('haycart', 12.0, -10.5, 0.4); b.one('haycart', -11.5, -10.5, -0.4); b.one('haycart', 13.6, -0.6, 1.2); b.one('haycart', -13.4, 0.2, 1.9); b.one('silo', 12.5, 17.5);
      b.scatter('chick', 60); b.scatter('carrot', 65); b.scatter('milk', 50); b.scatter('lamb', 20); b.scatter('piglet', 20);
      for (const [x, z] of [[-5.5, -11.5], [5.5, -11.5], [-14.3, -11.0], [13.6, 2.2], [-6.0, 16.0]]) b.one('grump', x, z);
      b.one('clock', 0, 12); b.one('clock', -14.8, 12.5); b.one('gulp', -5, -20); b.one('magnet', 14.6, -11);
      b.field('grain', 0.25, null, furrows(1.2, 0.7));
    },
  },
];
