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
};

export const LEVELS = [
  {
    world: 'beach', w: 13, d: 18, time: 20, goals: [['shell', 60], ['bucket', 18]],
    layout(b) {
      b.wave('shell', -6.8, 0.4, 18, -5.8, 5.8);
      b.wave('shell', -4.4, 0.4, 18, -5.8, 5.8);
      b.wave('shell', -2.0, 0.3, 14, -4.6, 4.6);
      b.ring('bucket', 0, 2.2, 2.0, 12);
      b.ring('starfish', 0, 2.2, 1.1, 8);
      b.one('umbrella', -4.6, 4.6); b.one('umbrella', 4.6, 4.6);
      b.one('chair', -4.6, 7.2, 0.3); b.one('chair', 4.6, 7.2, -0.3);
      b.scatter('grump', 6, [-6, -1, 6, 6]);
      b.scatter('beachball', 8);
      b.scatter('bucket', 10);
      b.scatter('shell', 16);
      b.one('magnet', 0, -8.2); b.one('clock', -5.8, 0.2);
    },
  },
  {
    world: 'beach', w: 14, d: 19, time: 25, goals: [['starfish', 44], ['beachball', 20]],
    layout(b) {
      b.heart('starfish', -3.0, -4.8, 2.2, 18);
      b.heart('starfish', 3.0, -4.8, 2.2, 18);
      b.line('beachball', -6.0, 7.6, -6.0, -1.0, 7);
      b.line('beachball', 6.0, 7.6, 6.0, -1.0, 7);
      b.one('sandcastle', 0, 1.8);
      b.ring('shell', 0, 1.8, 1.2, 10);
      b.ring('grump', 0, 1.8, 2.5, 5, 0.1);
      b.one('surf', -2.8, 5.8, 0.2); b.one('surf', 2.8, 5.8, -0.2);
      b.scatter('grump', 4, [-6, -2, 6, 7]);
      b.scatter('starfish', 12);
      b.scatter('beachball', 10);
      b.scatter('bucket', 10);
      b.scatter('shell', 14);
      b.one('magnet', 0, -8.6); b.one('gulp', -6.4, -8.6); b.one('clock', 6.4, -8.6);
    },
  },
  {
    world: 'beach', w: 15, d: 19, time: 100, goals: [['shell', 20], ['umbrella', 8], ['chair', 12]],
    layout(b) {
      b.one('umbrella', -5, -6.8); b.one('umbrella', 5, -6.8); b.one('umbrella', -5, -1); b.one('umbrella', 5, -1); b.one('umbrella', 0, -4); b.one('umbrella', 0, 3.4); b.one('umbrella', -5, 4.8); b.one('umbrella', 5, 4.8);
      b.line('chair', -2.6, -7.8, 2.6, -7.8, 3);
      b.line('chair', -2.4, 0.6, 2.4, 0.6, 3);
      b.one('chair', -2.6, 6.6); b.one('chair', 2.6, 6.6); b.one('chair', 5, 7.6, -0.4);
      b.ring('grump', 0, -4, 2.6, 5, 0.3);
      b.scatter('grump', 5, [-6.5, -8, 6.5, 7]);
      b.scatter('chair', 3);
      b.scatter('beachball', 14);
      b.scatter('bucket', 16);
      b.scatter('shell', 26);
      b.scatter('starfish', 20);
      b.scatter('surf', 3);
      b.one('magnet', 6.6, 8.6); b.one('gulp', -6.6, -8.6); b.one('clock', 6.6, -8.6);
    },
  },
  {
    world: 'beach', w: 15, d: 20, time: 55, goals: [['sandcastle', 9], ['surf', 10]],
    layout(b) {
      b.ring('sandcastle', 0, -3.6, 3.8, 6, 0.5);
      b.ring('grump', 0, -3.6, 2.0, 5);
      b.one('magnet', 0, -3.6);
      b.one('sandcastle', -4.0, 6.8); b.one('sandcastle', 4.0, 6.8);
      b.line('surf', -6.2, 8.4, -6.2, 0.6, 4);
      b.line('surf', 6.2, 8.4, 6.2, 0.6, 4);
      b.wave('starfish', 3.4, 0.4, 14, -4.4, 4.4);
      b.wave('shell', -9.0, 0.2, 18, -6.6, 6.6);
      b.scatter('grump', 7, [-6, -1, 6, 9]);
      b.scatter('sandcastle', 2);
      b.scatter('surf', 4);
      b.scatter('bucket', 14);
      b.scatter('beachball', 14);
      b.scatter('chair', 3);
      b.scatter('shell', 16);
      b.one('gulp', -6.6, -8.4); b.one('clock', 6.6, -8.4);
    },
  },
  {
    world: 'beach', w: 15, d: 21, time: 40, goals: [['hut', 1], ['beachball', 30]],
    layout(b) {
      b.one('hut', 0, -7.2, 0);
      b.one('grump', -4.2, -7.2); b.one('grump', 4.2, -7.2);
      b.scatter('grump', 4, [-6.5, -4, 6.5, 0]);
      b.spiral('beachball', 0, 1.8, 1.2, 3.6, 1.2, 14);
      b.one('sandcastle', 0, 1.8);
      b.one('umbrella', -5.6, -3); b.one('umbrella', 5.6, -3); b.one('umbrella', -5.6, 6.4); b.one('umbrella', 5.6, 6.4);
      b.line('chair', -3.4, -2.0, 3.4, -2.0, 4);
      b.one('surf', -6.4, -6.4, 0); b.one('surf', -6.4, -9.0, 0); b.one('surf', 6.4, -6.4, 0); b.one('surf', 6.4, -9.0, 0);
      b.scatter('grump', 7, [-6.5, 0, 6.5, 9]);
      b.scatter('beachball', 20);
      b.scatter('bucket', 16);
      b.scatter('starfish', 20);
      b.scatter('shell', 24);
      b.one('gulp', -6.8, 9.6); b.one('gulp', 6.8, 0.6); b.one('clock', -6.8, 0.6); b.one('magnet', 6.8, 9.6);
    },
  },
];
