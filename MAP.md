# MAP

Bridge Lords: a 3D crowd-runner browser game (Three.js, no build step). Open `index.html` through any static server.

- `index.html` page shell, HUD and menu markup; loads Three.js from a CDN.
- `style.css` all styling for HUD, count labels, pop-ups and menus.
- `src/` game code, one job per file:
  - `main.js` game loop, input, firing, collisions, rewards, win/lose, level flow.
  - `levels.js` weapons table and the 5 level layouts (edit here to rebalance).
  - `scene.js` renderer, camera, lights and the bridge world (road, walls, towers, finish gate).
  - `models.js` soldier/barrel geometry and text sprites.
  - `squad.js` the blue player army.
  - `enemies.js` red hordes and their AI.
  - `barrels.js` barrel towers, their rewards and crash damage.
  - `effects.js` bullets and particle chunks.
  - `hud.js` DOM overlay: progress, weapon badge, count labels, pop-ups, menus.
  - `autopilot.js` test bot used by `?auto=1`.
- `tests/playtest.py` headless run of the autopilot through every level (needs a local server on :8765).

## Where to change what

- Difficulty, rewards, enemy counts: `src/levels.js`.
- Run speed, fire cap, steering: constants at the top of `src/main.js`.
- Look of soldiers/barrels: `src/models.js`. Bridge/towers: `src/scene.js`.
