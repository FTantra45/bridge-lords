// Game loop: input, firing, collisions, rewards, win/lose and level flow.
import * as THREE from 'three';
import { createScene, buildWorld, destroyWorld, ROAD_HALF } from './scene.js';
import { soldierGeometry, COLORS } from './models.js';
import { Squad } from './squad.js';
import { Enemies } from './enemies.js';
import { Barrels } from './barrels.js';
import { Bullets, Chunks } from './effects.js';
import { Hud } from './hud.js';
import { LEVELS, WEAPONS } from './levels.js';
import { autopilotX } from './autopilot.js';

const SPEED = 6;
const STREAM_AHEAD = 60;
const MAX_SHOTS_PER_SEC = 60;
const X_LIMIT = ROAD_HALF - 1.2;
const SAVE_KEY = 'bridgelords.level'; // tests/playtest.py writes it to pick the level
const AUTO = new URLSearchParams(location.search).has('auto');

const { renderer, scene, camera, sun } = createScene(document.getElementById('game'));
const soldierGeo = soldierGeometry();
const squad = new Squad(scene, soldierGeo);
const enemies = new Enemies(scene, soldierGeo);
const barrels = new Barrels(scene);
const bullets = new Bullets(scene);
const chunks = new Chunks(scene);
const hud = new Hud(camera);

const state = { phase: 'menu', level: +(localStorage.getItem(SAVE_KEY) || 1), world: null, dragged: false };

function loadLevel(n) {
  const def = LEVELS[(n - 1) % LEVELS.length];
  if (state.world) destroyWorld(scene, state.world);
  state.world = buildWorld(scene, def);
  squad.reset();
  enemies.load(def.items);
  barrels.load(def.items);
  bullets.clear();
  chunks.clear();
  Object.assign(state, {
    length: def.length, stream: def.stream, weapon: 0, targetX: 0, fireAcc: 0,
    nextSpawn: 7, // first horde after the opening barrels
  });
  hud.setLevel(n);
  hud.setWeapon(WEAPONS[0].name);
  hud.setProgress(0);
}

function start() {
  state.phase = 'play';
  hud.hint(!state.dragged && !AUTO);
}

function reward(b) {
  if (b.kind === 'add') { squad.add(b.n); hud.pop(b.x, b.y + 1, b.z, `+${b.n}`); }
  if (b.kind === 'mul') { const n = squad.count * (b.n - 1); squad.add(n); hud.pop(b.x, b.y + 1, b.z, `×${b.n}`); }
  if (b.kind === 'weapon') {
    if (b.tier > state.weapon) { state.weapon = b.tier; hud.setWeapon(WEAPONS[b.tier].name); }
    hud.pop(b.x, b.y + 1, b.z, WEAPONS[b.tier].name, 'gold');
  }
}

function fire(dt) {
  const w = WEAPONS[state.weapon];
  const wanted = squad.count * w.rate;
  const shots = Math.min(wanted, MAX_SHOTS_PER_SEC);
  const dmg = w.dmg * (wanted / shots);
  state.fireAcc += shots * dt;
  while (state.fireAcc >= 1) {
    state.fireAcc -= 1;
    const p = squad.unitPos(Math.floor(Math.random() * squad.drawn));
    bullets.spawn(p.x, p.z - 0.4, dmg, w.color);
  }
}

function onBulletHit(b, z0, z1) {
  const e = enemies.hitTest(b.x, z0, z1);
  if (e) {
    e.hp -= b.dmg;
    if (e.hp <= 0) { enemies.kill(e); chunks.burst(e.x, 0.7, e.z, COLORS.red, 3); }
    return true;
  }
  const c = barrels.hitTest(b.x, z0, z1);
  if (c) {
    const broken = barrels.damage(c, b.dmg);
    if (broken) { chunks.burst(c.x, broken.y, c.z, COLORS.wood, 14); reward(broken); }
    return true;
  }
  return false;
}

function end(won) {
  state.phase = 'over';
  hud.hint(false);
  if (won) {
    const next = state.level + 1;
    const loop = state.level % LEVELS.length === 0;
    localStorage.setItem(SAVE_KEY, String(next));
    hud.menu('Victory!', `${squad.count} soldiers made it across.${loop ? ` All ${LEVELS.length} bridges cleared!` : ''}`, 'Next level', () => {
      state.level = next; loadLevel(next); start();
    });
  } else {
    hud.menu('Defeated', 'The red horde held the bridge. Grab more barrels before the fight.', 'Try again', () => {
      loadLevel(state.level); start();
    });
  }
}

// Endless trickle of red hordes running at the player; hordes grow as the level goes on.
function stream(dt) {
  const s = state.stream;
  state.nextSpawn -= dt;
  if (state.nextSpawn > 0 || -squad.z > state.length - STREAM_AHEAD - 10) return;
  state.nextSpawn = s.every * (0.8 + Math.random() * 0.4);
  const f = -squad.z / state.length;
  const size = Math.round(s.size[0] + (s.size[1] - s.size[0]) * f);
  enemies.spawn((Math.random() * 2 - 1) * 2.5, squad.z - STREAM_AHEAD, size);
}

// The squad never stops: the bridge, barrels and enemies flow down the screen toward it.
function step(dt, t) {
  squad.z -= SPEED * dt;
  stream(dt);
  if (AUTO) state.targetX = autopilotX(squad, barrels);
  squad.x += (state.targetX - squad.x) * Math.min(1, dt * 12);
  fire(dt);
  bullets.update(dt, onBulletHit);

  const crash = barrels.crashCheck(squad);
  if (crash) {
    const y = crash.stack[0].y;
    const hurt = barrels.smash(crash);
    squad.remove(hurt);
    chunks.burst(crash.x, y, crash.z, COLORS.wood, 20);
    hud.pop(crash.x, y + 1, crash.z, `-${hurt}`, 'bad');
  }
  enemies.update(dt, t, squad, (u) => {
    squad.remove(1);
    chunks.burst(u.x, 0.6, u.z, COLORS.blue, 2);
  });
  hud.setProgress(-squad.z / state.length);
  if (squad.count <= 0) end(false);
  else if (squad.z <= -state.length) end(true);
}

function follow() {
  // Camera locked to the squad's z, fixed x: the army stays put on screen, only sliding left/right.
  camera.position.set(0, 14, squad.z + 12);
  camera.lookAt(0, 0, squad.z - 11);
  sun.position.set(squad.x + 6, 22, squad.z + 6);
  sun.target.position.set(squad.x, 0, squad.z - 10);
}

function labels() {
  const items = [];
  if (squad.count > 0) items.push({ x: squad.x, y: 1.8, z: squad.z - squad.radius, text: String(squad.count), cls: 'blue' });
  for (const g of enemies.labels()) items.push({ x: g.x, y: 1.9, z: g.z, text: String(g.count), cls: 'red' });
  hud.counts(items);
}

function steer(x) {
  state.targetX = THREE.MathUtils.clamp(x, -X_LIMIT, X_LIMIT);
}

// Drag anywhere to steer; arrow keys / A-D on desktop.
let drag = null;
const keys = new Set();
window.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, target: state.targetX }; });
window.addEventListener('pointermove', (e) => {
  if (!drag || state.phase !== 'play') return;
  steer(drag.target + (e.clientX - drag.x) / window.innerWidth * 13);
  if (!state.dragged && Math.abs(e.clientX - drag.x) > 20) { state.dragged = true; hud.hint(false); }
});
window.addEventListener('pointerup', () => { drag = null; });
window.addEventListener('keydown', (e) => keys.add(e.key));
window.addEventListener('keyup', (e) => keys.delete(e.key));

const clock = new THREE.Clock();
function frame() {
  // Headless test browsers draw only a few frames a second; a longer step keeps ?auto=1 runs short.
  const dt = Math.min(clock.getDelta(), AUTO ? 1 / 8 : 1 / 30);
  const t = clock.elapsedTime;
  const playing = state.phase === 'play';
  if (playing) {
    const dir = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
    if (dir) steer(state.targetX + dir * 9 * dt);
    step(dt, t);
  } else {
    enemies.update(0, t, squad, () => {});
  }
  squad.update(dt, t, playing);
  barrels.update(dt);
  chunks.update(dt);
  follow();
  labels();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

loadLevel(state.level);
if (AUTO) { document.getElementById('overlay').classList.add('hidden'); start(); }
else hud.menu('Bridge Lords', 'Drag to steer. Shoot barrels to grow your army and grab better weapons, then crush the red horde.', 'Play', start);
window.__game = { state, squad, enemies, barrels }; // read by tests/playtest.py and tests/modules_test.py
frame();
