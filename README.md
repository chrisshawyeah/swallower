# Swallower

A bright cartoon hole game: steer a hungry hole across toy-box scenes, swallow everything smaller
than it, grow, and swallow the list before the clock runs out. 20 levels in four scenes (Picnic
Park, Toy Room, Beach Day, Sunny Farm), one finger, no ads.

Play: https://chrisshawyeah.github.io/swallower/

It is the third of Chris's games, beside Blockers (https://chrisshawyeah.github.io/voxel-pop/) and
Tiddier (https://chrisshawyeah.github.io/cubby-crew/). The mechanics come from a study of four of
the best-rated hole games (`~/work/rea/hole-games/SPEC.md`); the name, scenes, things, art, sounds
and levels are Swallower's own.

## How it plays

- Put a finger down anywhere and drag: the hole goes that way, faster the further the finger is
  from where it landed (full speed after a short drag, about 34 pixels on a phone). It goes at the
  speed asked for at once and stops dead when the finger lifts, and crosses 0.95 of a phone's width
  a second at every size (3.8 m/s at size 1 up to 14 m/s at size 12), while the camera stands back so
  the hole fills 15% of the screen's short side at size 1 and 30% at size 12. Two fingers pinch the
  view nearer or further (0.7 to 1.6 times; a quick two-finger tap twice puts it back); the mouse
  wheel or a trackpad's pinch does the same. Arrow keys or WASD on a computer.
- Anything smaller than the hole that passes over it tips in. Each thing fills the ring round the
  hole; a full ring grows the hole a size (20% wider). Things too big rock on the rim, and the tag
  under the hole says which size takes them.
- The goal list at the top says what to swallow; a goal still too big carries a "size N" badge,
  in the list and over the thing itself. The clock starts at the first move. Three stars for
  finishing with 40% of the clock left, two for 20%. Each size needs 50% more than the last.
- Purple prickle balls (from level 7, at most five a level) stand still. Driving right over one
  costs 5 seconds of the clock (never leaving under 5), never a size; the seconds fly up to the
  clock. A hole left with nothing it can swallow while a goal is still too big grows by itself
  ("Starving!"), so no level can be left unwinnable.
- Boards hold about 1,600 to 10,400 things: thousands of crumbs (petals, beads, pebbles, grain)
  among the bigger things, and the biggest are worth far more than their size, so a big prize is
  a real step up.
- Pickups on the board: Gobble Star, a gold star (a 35% wider hole for 6 seconds), clock (+10 seconds)
  and magnet (pulls things in for 5 seconds). The opening card explains each the first time.
- The hole has two cartoon eyes on its far rim that look where it goes and blink.
- The level's name opens every level with its stars, the restart button and "More games".
  Opened mid-level (or with Escape or P on a computer) it is the pause, with a Resume button.
  Every level is open from the start, as in Blockers.

## Files

- `js/levels.js`: the shared things (their size, names and worth) and the builder that lays out
  the levels with shapes (rings, spirals, hearts, grids, waves, furrowed fields) and seeded random
  spots. `js/worlds/<scene>.js`: each scene's own things and its five levels;
  `js/worlds/<scene>-models.js`: their models.
- `js/logic.js`: the rules, with no drawing. `js/bot.js`: the automated player.
- `js/render.js`: three.js drawing (the board, the hole's shaft and rim, the things as instanced
  meshes with toon shading and outlines, blob shadows, the camera). `js/models.js`: every thing made
  from rounded shapes in code. `js/fx.js`: pops, words, confetti, arrows. `js/audio.js`: sounds made
  with the Web Audio API.
- `js/camera.js`: how far back the camera stands for a hole of a size on a screen of a shape.
- `js/main.js`: the page: the finger and the pinch, the loop, the cards, the level page, saving, the sound button,
  and loading a new version when the game is reopened (as Blockers does).
- `js/report.js`: errors and slow play go to GlitchTip (copied from Blockers; until Swallower has its
  own GlitchTip project it reports into Blockers' project with the tag `game=swallower`). A browser
  driven by a script (our checks) sends nothing.
- `vendor/`: three.js 0.187.0, served from this site (no CDN). `fonts/`: Nunito (SIL Open Font License).

## The levels

Measured by the automated players (`node tools/difficulty.mjs --json`): the sharp one plays well;
the casual one looks again only every 0.6 s, aims up to 25 degrees off and pushes 80%. The clocks
come from the casual player: its middle run of three uses about half the clock at level 1, rising
to about 80% at level 20, the hardest, while the sharp one uses 39% to 72% of every clock
(`node tools/difficulty.mjs --suggest`).

| Level | Scene | Board (m) | Things | Prickle balls | Goals | Size needed | Clock (s) | Sharp player (s) | Casual player, 3 runs (s, or lost) | Casual stars |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Picnic Park | 12x20 | 1,579 | 0 | 60 apple + 12 flowerpot | 1 | 19 | 7.67 | 8 / 9 / 10 | 3 3 3 |
| 2 | Picnic Park | 14x21 | 2,045 | 0 | 85 cupcake + 25 juice | 1 | 20 | 8.57 | 10 / 10 / 10 | 3 3 3 |
| 3 | Picnic Park | 16x23 | 2,348 | 0 | 75 donut + 8 bench | 6 | 25 | 10.3 | 12 / 13 / 13 | 3 3 3 |
| 4 | Picnic Park | 17x25 | 2,684 | 0 | 75 sandwich + 12 tree | 6 | 30 | 11.9 | 17 / 19 / 15 | 3 2 3 |
| 5 | Picnic Park | 19x27 | 3,241 | 0 | 100 apple + 2 cart | 10 | 35 | 14.87 | 19 / 19 / 22 | 3 3 2 |
| 6 | Toy Room | 17x25 | 2,679 | 0 | 160 block + 35 duck | 1 | 70 | 37.9 | 35 / 40 / 48 | 3 3 3 |
| 7 | Toy Room | 19x27 | 2,926 | 2 | 120 crayon + 25 car | 3 | 90 | 37.57 | 51 / 51 / 51 | 3 3 3 |
| 8 | Toy Room | 21x28 | 3,287 | 2 | 25 drum + 15 robot | 5 | 90 | 40.53 | 52 / 53 / 53 | 3 3 3 |
| 9 | Toy Room | 21x30 | 3,631 | 2 | 45 stacker + 12 toybox | 7 | 115 | 60.57 | 70 / 82 / 64 | 3 2 3 |
| 10 | Toy Room | 23x31 | 4,143 | 4 | 1 bed + 1 dollhouse + 140 block | 11 | 115 | 54.7 | 66 / 74 / 71 | 2 2 2 |
| 11 | Beach Day | 23x31 | 3,597 | 3 | 150 shell + 45 bucket | 1 | 95 | 51.73 | 60 / 55 / 68 | 2 3 2 |
| 12 | Beach Day | 24x34 | 3,833 | 3 | 110 starfish + 50 beachball | 2 | 95 | 45 | 57 / 61 / 72 | 2 2 2 |
| 13 | Beach Day | 26x33 | 4,235 | 3 | 50 shell + 20 umbrella + 30 chair | 7 | 115 | 62.33 | 76 / 81 / 76 | 3 2 2 |
| 14 | Beach Day | 26x35 | 5,241 | 3 | 22 sandcastle + 25 surf | 6 | 125 | 65.8 | 83 / 85 / 89 | 3 2 2 |
| 15 | Beach Day | 26x37 | 5,464 | 3 | 2 hut + 75 beachball | 10 | 160 | 88.2 | 114 / 110 / 112 | 2 2 2 |
| 16 | Sunny Farm | 26x35 | 5,149 | 4 | 240 carrot + 85 chick | 1 | 100 | 57.5 | 75 / 72 / 76 | 2 2 2 |
| 17 | Sunny Farm | 28x37 | 5,671 | 4 | 130 pumpkin + 25 hay | 5 | 130 | 78.8 | 96 / 94 / 103 | 2 2 2 |
| 18 | Sunny Farm | 30x38 | 6,818 | 3 | 40 fence + 30 barrow | 6 | 165 | 97.67 | 130 / 121 / 124 | 2 2 2 |
| 19 | Sunny Farm | 30x40 | 7,780 | 4 | 18 tractor + 80 milk | 8 | 175 | 107.73 | 135 / 133 / 138 | 2 2 2 |
| 20 | Sunny Farm | 31x42 | 10,421 | 5 | 1 barn + 8 tractor + 90 pumpkin | 12 | 185 | 114.67 | 138 / 144 / 147 | 2 2 2 |

## Check it

- `node --test test/*.test.mjs`: the rules, and every level won by the automated player with time to
  spare, and harder scene by scene.
- `node tools/difficulty.mjs`: each level played by the sharp and casual automated players.
  `node tools/difficulty.mjs --suggest | node tools/apply-clocks.mjs` sets the clocks from them.
- `node tools/shots.mjs <dir>`: screenshots at 390x844 and 1280x800, failing on any script error.
- `node tools/perf.mjs`: at phone size while the automated player plays, what one step of the
  rules and one drawing cost the processor, and the triangles drawn a frame. On um690, level 20
  (10,421 things) costs a frame about 3 ms of its own work at p95 with the hole at size 1 and
  about 6 ms at size 12 (`--size 12`, the camera furthest back, about 310,000 triangles), of a
  16.7 ms frame; a step of the rules is 0.05 to 0.2 ms. No box here has a graphics card a
  browser can use, so frames a second there only compare levels. `--bench 10000` plays a stress
  board of 10,000 crumbs; `--budget` fails a frame's own work over 8 ms, a step of the rules over
  0.2 ms, or over 1,000,000 triangles drawn.
- `node tools/speed.mjs`: the hole's top speed, the camera's distance and the hole's share of the
  screen size by size, beside Hole.io's numbers.
- `node tools/bench.mjs`: how fast the rules and the automated player run on a board of 10,000
  things, step by step and whole games.
- `node tools/reopen-check.mjs`: the page loads a new version when reopened, at once if untouched,
  else at the level's end.
- `bash tools/test-remote.sh`: the tests on um690, from an exact copy of this checkout.

Tests and browser checks run on um690 or a Linux box, never on Chris's MacBook.

## Ship it

Every push to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/pages.yml`),
stamping the commit into `<meta name="build">`.
