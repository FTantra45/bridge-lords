# MAP

Bridge Lords: a 3D crowd-runner browser game (Three.js, no build step). Open `index.html` through any static server.

- `index.html` page shell, HUD and menu markup; its import map points `three` at `vendor/three/`.
- `style.css` all styling for HUD, count labels, pop-ups and menus.
- `src/` game code, one job per file:
  - `main.js` game loop, input, firing, collisions, rewards, win/lose, level flow.
  - `levels.js` weapons table and the 5 level layouts (edit here to rebalance).
  - `scene.js` renderer, camera, lights and the bridge world (road, walls, towers, finish gate).
  - `models.js` soldier/barrel geometry, text sprites and the team `COLORS`.
  - `instances.js` shared helper that builds the one-mesh crowds and particle pools.
  - `formation.js` the spiral that packs any number of soldiers into a round blob.
  - `squad.js` the blue player army.
  - `enemies.js` red hordes and their AI.
  - `barrels.js` barrel towers, their rewards and crash damage.
  - `effects.js` bullets and particle chunks.
  - `hud.js` DOM overlay: progress, weapon badge, count labels, pop-ups, menus.
  - `autopilot.js` test bot used by `?auto=1`.
  - `save.js` reads/writes the saved level (junk or blocked storage falls back to level 1).
  - `boot-error.js` plain script that turns the menu into a "can't start" message + Reload when the game fails to load.
- `vendor/three/` Three.js 0.170.0 copied unchanged from npm (see `SOURCE.md`); no CDN at runtime.
- `tests/run.sh` one command for all tests (starts its own server); `--full` adds the slow playtest.
- `tests/playtest.py` headless run of the autopilot through every level.
- `tests/modules_test.py` fast behaviour tests for every module plus real steering input.
- `tests/resilience_test.py` failure tests: junk save, blocked storage, offline, missing file, no WebGL, vendored file hashes.
- `docs/untangle-log.md` what the 2026-11-27 cleanup changed and why.

## Where to change what

- Difficulty, rewards, enemy counts: `src/levels.js`.
- Run speed, fire cap, steering: constants at the top of `src/main.js`.
- Upgrade Three.js: `vendor/three/SOURCE.md`.
- Look and colours of soldiers/barrels: `src/models.js`. Bridge/towers: `src/scene.js`.
