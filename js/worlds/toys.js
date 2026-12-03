// Toy Room: its things and its five levels, as plain data (js/levels.js puts the worlds together).
// A kind's `r` is how wide the hole must be to take it, `h` how tall it stands; see js/levels.js.
// Each level's `layout(b)` lays its things out with the board's helpers (Board in js/levels.js).

export const KINDS = {
  block: { r: 0.2, h: 0.4, name: 'block', names: 'blocks', tints: ['#ff5d73', '#ffd23f', '#3fc1ff', '#7be07b', '#b088ff'] },
  duck: { r: 0.22, h: 0.42, name: 'duck', names: 'ducks' },
  crayon: { r: 0.24, h: 0.16, name: 'crayon', names: 'crayons', tints: ['#ff4f5e', '#2f9bff', '#38c172', '#ffb627', '#a35dff'] },
  toyball: { r: 0.26, h: 0.52, name: 'ball', names: 'balls', tints: ['#ff6b9a', '#4ecbff', '#ffe14d', '#7ee081'] },
  car: { r: 0.4, h: 0.42, name: 'toy car', names: 'toy cars', tints: ['#ff4f5e', '#2f9bff', '#ffb627', '#38c172'] },
  stacker: { r: 0.35, h: 0.72, name: 'ring stack', names: 'ring stacks' },
  drum: { r: 0.42, h: 0.6, name: 'drum', names: 'drums' },
  robot: { r: 0.55, h: 1.05, name: 'robot', names: 'robots' },
  toybox: { r: 0.8, h: 0.9, name: 'toy box', names: 'toy boxes' },
  bed: { r: 1.5, h: 1.1, name: 'toy bed', names: 'toy beds', star: true },
};

export const LEVELS = [
  {
    world: 'toys', w: 10, d: 14, time: 20, goals: [['block', 64], ['duck', 14]],
    layout(b) {
      b.grid('block', -2.4, -3.6, 5, 5, 0.5);
      b.grid('block', 2.4, -3.6, 5, 5, 0.5);
      b.ring('duck', 0, 1.2, 1.6, 12);
      b.one('toyball', 0, 1.2);
      b.wave('crayon', -6.0, 0.25, 11, -4.4, 4.4);
      b.grid('block', 0, 4.0, 6, 2, 0.5);
      b.scatter('toyball', 8);
      b.scatter('car', 5);
      b.scatter('block', 8);
      b.scatter('duck', 4);
      b.one('clock', 4.2, 5.0); b.one('gulp', -4.2, 5.0);
    },
  },
  {
    world: 'toys', w: 11, d: 15, time: 20, goals: [['crayon', 48], ['car', 10]],
    layout(b) {
      b.spiral('crayon', -2.4, -3.6, 0.3, 2.0, 1.6, 16);
      b.spiral('crayon', 2.4, 2.0, 0.3, 2.0, 1.6, 16);
      b.wave('crayon', -6.6, 0.2, 12, -4.6, 4.6);
      b.line('car', -5.0, 5.8, -5.0, -5.6, 8);
      b.line('car', 5.0, -5.4, 5.0, -2.0, 3);
      b.grid('block', 2.4, -4.0, 4, 4, 0.5);
      b.ring('duck', -2.4, 2.0, 1.4, 8);
      b.scatter('grump', 3, [-3.5, -1.5, 3.5, 3.5]);
      b.scatter('toyball', 10);
      b.scatter('stacker', 3);
      b.scatter('crayon', 10);
      b.one('clock', 0, -5.8);
    },
  },
  {
    world: 'toys', w: 12, d: 16, time: 40, goals: [['drum', 10], ['robot', 6]],
    layout(b) {
      b.line('drum', -4, -6.8, 4, -6.8, 5);
      b.one('robot', -4.2, -2); b.one('robot', 4.2, -2); b.one('robot', -4.2, -4.6); b.one('robot', 4.2, -4.6); b.one('robot', 0, -4.0); b.one('robot', 0, 4.2);
      b.one('drum', 0, 0.4); b.one('drum', -4.4, 4.0); b.one('drum', 4.4, 4.0); b.one('drum', -2.2, 2.4); b.one('drum', 2.2, 2.4);
      b.ring('block', 0, 0.4, 1.2, 10);
      b.ring('grump', 0, 0.4, 2.6, 4, 0.25);
      b.grid('duck', -2.8, 5.6, 4, 2, 0.6);
      b.grid('block', 2.8, 5.6, 4, 2, 0.5);
      b.scatter('grump', 2, [-5, -6, 5, -1]);
      b.scatter('crayon', 14);
      b.scatter('toyball', 10);
      b.scatter('car', 5);
      b.scatter('stacker', 4);
      b.scatter('drum', 2);
      b.one('gulp', -5.4, 0.6); b.one('clock', 5.4, 0.6);
    },
  },
  {
    world: 'toys', w: 12, d: 17, time: 30, goals: [['stacker', 18], ['toybox', 5]],
    layout(b) {
      b.one('toybox', -4.2, -6.0, 0); b.one('toybox', 4.2, -6.0, 0); b.one('toybox', 0, -1.8, 0); b.one('toybox', -4.2, 2.6, 0.4); b.one('toybox', 4.2, 2.6, -0.4);
      b.ring('stacker', 0, -1.8, 1.8, 8);
      b.line('stacker', -1.6, 4.4, 1.6, 4.4, 4);
      b.grid('block', 0, 6.0, 6, 2, 0.5);
      b.wave('crayon', -4.2, 0.3, 8, -2.6, 2.6);
      b.scatter('grump', 7, [-5.5, -7.5, 5.5, 4]);
      b.scatter('stacker', 8);
      b.scatter('duck', 12);
      b.scatter('toyball', 10);
      b.scatter('car', 6);
      b.scatter('drum', 3);
      b.one('clock', 0, -7.8); b.one('gulp', 5.4, -1.8);
    },
  },
  {
    world: 'toys', w: 13, d: 18, time: 35, goals: [['bed', 1], ['block', 56]],
    layout(b) {
      b.one('bed', 0, -6.0, 0);
      b.one('grump', -4.4, -6.0); b.one('grump', 4.4, -6.0);
      b.scatter('grump', 4, [-6, -3, 6, 7]);
      b.grid('block', -3.4, 1.4, 5, 5, 0.5);
      b.grid('block', 3.4, 1.4, 5, 5, 0.5);
      b.one('toybox', -5.2, -1.4, 0.3); b.one('toybox', 5.2, -1.4, -0.3);
      b.one('robot', 0, 1.4); b.one('robot', -1.8, -1.0); b.one('robot', 1.8, -1.0);
      b.line('drum', -5, 6.2, 5, 6.2, 5);
      b.spiral('crayon', 0, 4.2, 0.8, 1.6, 1, 10);
      b.scatter('toybox', 2);
      b.scatter('robot', 2);
      b.scatter('block', 16);
      b.scatter('duck', 14);
      b.scatter('toyball', 12);
      b.scatter('car', 10);
      b.scatter('stacker', 8);
      b.scatter('drum', 6);
      b.scatter('toybox', 4);
      b.scatter('car', 6);
      b.scatter('robot', 2);
      b.one('gulp', -5.6, -7.6); b.one('gulp', 5.6, -7.6); b.one('clock', 0, -0.4);
    },
  },
];
