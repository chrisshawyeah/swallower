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
- The goal list at the top says what to swallow. The clock starts at the first move. Three stars
  for finishing with 35% of the clock left, two for 15%.
- Purple prickle balls (from level 7) shrink the hole a size. Pickups on the board: Big Gulp (a
  35% wider hole for 6 seconds), clock (+10 seconds) and magnet (pulls things in for 5 seconds).
- The level's name opens every level with its stars, the restart button and "More games".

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
  own GlitchTip project it reports into Blockers' project with the tag `game=swallower`).
- `vendor/`: three.js 0.187.0, served from this site (no CDN). `fonts/`: Nunito (SIL Open Font License).

## Check it

- `node --test test/*.test.mjs`: the rules, and every level won by the automated player with time to
  spare, and harder scene by scene.
- `node tools/difficulty.mjs`: each level played by the sharp and casual automated players.
  `node tools/difficulty.mjs --suggest | node tools/apply-clocks.mjs` sets the clocks from them.
- `node tools/shots.mjs <dir>`: screenshots at 390x844 and 1280x800, failing on any script error.
- `node tools/perf.mjs`: frame times at phone size while the automated player plays.

Tests and browser checks run on um690 or a Linux box, never on Chris's MacBook.

## Ship it

Every push to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/pages.yml`),
stamping the commit into `<meta name="build">`.
