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
  from where it landed (full speed at 42 pixels). Arrow keys or WASD on a computer.
- Anything smaller than the hole that passes over it tips in. Each thing fills the ring round the
  hole; a full ring grows the hole a size (20% wider). Things too big rock on the rim, and the tag
  under the hole says which size takes them.
- The goal list at the top says what to swallow; a goal still too big carries a "size N" badge,
  in the list and over the thing itself. The clock starts at the first move. Three stars for
  finishing with 40% of the clock left, two for 20%. Each size needs 50% more than the last.
- Purple prickle balls (from level 7) roll slowly toward a hole that comes near, on a leash. One
  that falls in shrinks the hole a size (it keeps half that size's meter), slows it for 1.2
  seconds while it swallows nothing, and makes it spit up to 8 of its latest things (filler
  first) two to three hole widths away. A hole left with nothing it can swallow while a goal is
  still too big grows by itself ("Starving!"), so no level can be left unwinnable.
- Pickups on the board: Gobble Star, a gold star (a 35% wider hole for 6 seconds), clock (+10 seconds)
  and magnet (pulls things in for 5 seconds). The opening card explains each the first time.
- The hole has two cartoon eyes on its far rim that look where it goes and blink.
- The level's name opens every level with its stars, the restart button and "More games".
  Opened mid-level (or with Escape or P on a computer) it is the pause, with a Resume button.
  Every level is open from the start, as in Blockers.

## Files

- `js/levels.js`: the things (their size and names), the four scenes, and the 20 levels, laid out
  with shapes (rings, spirals, hearts, grids, waves) and seeded random spots.
- `js/logic.js`: the rules, with no drawing. `js/bot.js`: the automated player.
- `js/render.js`: three.js drawing (the board, the hole's shaft and rim, the things as instanced
  meshes with toon shading and outlines, blob shadows, the camera). `js/models.js`: every thing made
  from rounded shapes in code. `js/fx.js`: pops, words, confetti, arrows. `js/audio.js`: sounds made
  with the Web Audio API.
- `js/main.js`: the page: the finger, the loop, the cards, the level page, saving, the sound button,
  and loading a new version when the game is reopened (as Blockers does).
- `js/report.js`: errors and slow play go to GlitchTip (copied from Blockers; until Swallower has its
  own GlitchTip project it reports into Blockers' project with the tag `game=swallower`). A browser
  driven by a script (our checks) sends nothing.
- `vendor/`: three.js 0.187.0, served from this site (no CDN). `fonts/`: Nunito (SIL Open Font License).

## The levels

Measured by the automated players (`node tools/difficulty.mjs --json`): the sharp one plays well;
the casual one looks again only every 0.6 s, aims up to 25 degrees off and pushes 80%. The clocks
come from the casual player: its middle run of three uses about half the clock at level 1, rising
to about 80% at level 20, the hardest (`node tools/difficulty.mjs --suggest`).

| Level | Scene | Board (m) | Things | Prickle balls | Goals | Size needed | Clock (s) | Sharp player (s) | Casual player, 3 runs (s, or lost) | Casual stars |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Picnic Park | 7x11 | 59 | 0 | 24 apple | 1 | 20 | 4.97 | 6 / 6 / 6 | 3 3 3 |
| 2 | Picnic Park | 8x12 | 72 | 0 | 34 cupcake + 10 juice | 1 | 30 | 13.37 | 16 / 14 / 15 | 3 3 3 |
| 3 | Picnic Park | 9x13 | 88 | 0 | 30 donut + 3 bench | 4 | 30 | 12.5 | 16 / 15 / 15 | 3 3 3 |
| 4 | Picnic Park | 10x14 | 88 | 0 | 30 sandwich + 5 tree | 3 | 35 | 13 | 19 / 20 / 16 | 3 3 3 |
| 5 | Picnic Park | 11x15 | 110 | 0 | 40 apple + 1 cart | 7 | 40 | 15.87 | 20 / 19 / 19 | 3 3 3 |
| 6 | Toy Room | 10x14 | 113 | 0 | 64 block + 14 duck | 1 | 30 | 14.1 | 17 / 17 / 16 | 3 3 3 |
| 7 | Toy Room | 11x15 | 105 | 2 | 48 crayon + 10 car | 1 | 40 | 16.83 | 24 / 24 / 22 | 3 3 3 |
| 8 | Toy Room | 12x16 | 84 | 5 | 10 drum + 6 robot | 2 | 35 | 14.43 | 17 / 18 / 21 | 3 3 3 |
| 9 | Toy Room | 12x17 | 84 | 6 | 18 stacker + 5 toybox | 4 | 35 | 14.93 | 22 / 21 / 22 | 2 3 2 |
| 10 | Toy Room | 13x18 | 159 | 6 | 1 bed + 56 block | 8 | 75 | 19.93 | 25 / 24 / 29 | 3 3 3 |
| 11 | Beach Day | 13x18 | 115 | 5 | 60 shell + 18 bucket | 1 | 45 | 27.83 | 25 / 27 / 44 | 3 3 2 |
| 12 | Beach Day | 14x19 | 120 | 8 | 44 starfish + 20 beachball | 1 | 45 | 25.07 | 30 / 31 / 31 | 2 2 2 |
| 13 | Beach Day | 15x19 | 112 | 10 | 20 shell + 8 umbrella + 12 chair | 4 | 80 | 49.77 | 62 / 69 / 48 | 2 2 3 |
| 14 | Beach Day | 15x20 | 115 | 11 | 9 sandcastle + 10 surf | 4 | 45 | 21.27 | 28 / 42 / 28 | 2 2 2 |
| 15 | Beach Day | 15x21 | 123 | 11 | 1 hut + 30 beachball | 7 | 55 | 23.13 | 49 / 35 / 28 | 2 2 3 |
| 16 | Sunny Farm | 15x20 | 186 | 12 | 96 carrot + 34 chick | 1 | 40 | 25.8 | 28 / 28 / 39 | 2 2 2 |
| 17 | Sunny Farm | 16x21 | 143 | 14 | 52 pumpkin + 10 hay | 2 | 75 | 36.1 | 76 / 62 / 51 | 1 2 3 |
| 18 | Sunny Farm | 17x22 | 131 | 18 | 16 fence + 12 barrow | 3 | 95 | 44.27 | 60 / 48 / 49 | 3 3 3 |
| 19 | Sunny Farm | 17x23 | 138 | 13 | 7 tractor + 32 milk | 5 | 90 | 35.23 | 87 / 77 / 72 | 1 2 2 |
| 20 | Sunny Farm | 18x24 | 191 | 15 | 1 barn + 4 tractor + 38 pumpkin | 9 | 50 | 24.9 | 36 / 36 / 36 | 3 2 3 |

## Check it

- `node --test test/*.test.mjs`: the rules, and every level won by the automated player with time to
  spare, and harder scene by scene.
- `node tools/difficulty.mjs`: each level played by the sharp and casual automated players.
  `node tools/difficulty.mjs --suggest | node tools/apply-clocks.mjs` sets the clocks from them.
- `node tools/shots.mjs <dir>`: screenshots at 390x844 and 1280x800, failing on any script error.
- `node tools/perf.mjs`: at phone size while the automated player plays, what one step of the
  rules and one drawing cost the processor (on um690, a step is about 0.03 ms and a drawing 2 to
  7 ms, of a 16.7 ms frame), and the triangles drawn a frame. No box here has a graphics card a
  browser can use, so frames a second there only compare levels. `--bench 10000` plays a stress
  board of 10,000 crumbs; `--budget` fails a frame's own work over 8 ms, a step of the rules over
  0.2 ms, or over 1,000,000 triangles drawn.
- `node tools/bench.mjs`: how fast the rules and the automated player run on a board of 10,000
  things, step by step and whole games.
- `node tools/reopen-check.mjs`: the page loads a new version when reopened, at once if untouched,
  else at the level's end.
- `bash tools/test-remote.sh`: the tests on um690, from an exact copy of this checkout.

Tests and browser checks run on um690 or a Linux box, never on Chris's MacBook.

## Ship it

Every push to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/pages.yml`),
stamping the commit into `<meta name="build">`.
