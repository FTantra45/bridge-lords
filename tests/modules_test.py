"""Behaviour tests for the game modules, run inside a real browser page (the modules import Three.js
through the page's import map). Usage: python3 tests/modules_test.py [base-url]  (needs a static server)."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/"

MODULE_TESTS = r"""
async () => {
  const THREE = await import('three');
  const { LEVELS, WEAPONS } = await import('/src/levels.js');
  const { Barrels } = await import('/src/barrels.js');
  const { Bullets, Chunks } = await import('/src/effects.js');
  const { Enemies } = await import('/src/enemies.js');
  const { Squad } = await import('/src/squad.js');
  const { soldierGeometry } = await import('/src/models.js');
  const { autopilotX } = await import('/src/autopilot.js');
  const { Hud } = await import('/src/hud.js');
  const fails = [];
  let passed = 0;
  const ok = (cond, name) => { if (cond) passed++; else fails.push(name); };
  const near = (a, b) => Math.abs(a - b) < 1e-6;

  // Level specs
  const first = LEVELS[0].items[0];
  ok(LEVELS.length === 5, 'five levels');
  ok(first.type === 'col' && first.x === 3.5 && first.z === -30, 'col on the right edge');
  ok(JSON.stringify(first.barrels[0]) === JSON.stringify({ hp: 2, kind: 'add', n: 2, label: '+2' }), 'add spec');
  const mul = LEVELS[0].items[4].barrels[1];
  ok(mul.kind === 'mul' && mul.n === 2 && mul.label === '×2' && mul.hp === 8, 'mul spec');
  const bow = LEVELS[0].items[1].barrels[0];
  ok(bow.kind === 'weapon' && bow.tier === 1 && bow.label === 'BOW' && LEVELS[0].items[1].x === -3.5, 'weapon spec');
  ok(WEAPONS[0].name === 'Sling' && WEAPONS.length === 5, 'weapons table');
  ok(LEVELS.every((l) => l.length > 0 && l.stream.every > 0 && l.stream.size.length === 2), 'level streams');

  // Barrel tower lifecycle
  const scene = new THREE.Scene();
  const barrels = new Barrels(scene);
  const labelMats = () => barrels.group.children.filter((o) => o.isSprite).map((o) => o.material);
  const disposed = new Map();
  const watch = () => labelMats().forEach((m) => { if (!disposed.has(m)) { disposed.set(m, 0); m.addEventListener('dispose', () => disposed.set(m, disposed.get(m) + 1)); } });
  const tower = { type: 'col', x: 3.5, z: -10, barrels: [
    { hp: 2, kind: 'add', n: 2, label: '+2' }, { hp: 4, kind: 'mul', n: 2, label: '×2' }] };
  barrels.load([tower, { type: 'army', x: 0, z: -40, count: 3, hp: 1 }]);
  watch();
  ok(barrels.cols.length === 1 && barrels.group.children.length === 5, 'tower built: 2 barrels, 2 tags, hp label');
  const c = barrels.cols[0];
  ok(barrels.hitTest(3.5, -9, -11) === c && barrels.hitTest(0, -9, -11) === null, 'barrel hit test');
  ok(barrels.damage(c, 1) === null && c.stack[0].hp === 1, 'damage keeps barrel standing');
  const broken = barrels.damage(c, 1.5);
  ok(broken && broken.kind === 'add' && broken.n === 2 && broken.x === 3.5 && broken.z === -10, 'broken barrel returns its reward');
  ok(c.stack.length === 1 && barrels.group.children.length === 3, 'broken barrel removed');
  barrels.update(1);
  ok(near(c.stack[0].y, 0.62), 'stack eases down to the base');
  ok(barrels.damage(c, 10).kind === 'mul', 'last barrel breaks');
  ok(barrels.group.children.length === 0 && barrels.hitTest(3.5, -9, -11) === null && barrels.cols.length === 0, 'empty tower is gone');
  const squadAt = (x, z) => ({ x, z, radius: 1, count: 5 });
  ok(barrels.crashCheck(squadAt(3.5, -10)) === null, 'empty tower cannot be crashed into');
  barrels.load([tower]);
  watch();
  const c2 = barrels.cols[0];
  ok(barrels.crashCheck(squadAt(0, -10)) === null, 'no crash from the middle of the road');
  ok(barrels.crashCheck(squadAt(3.5, -9)) === c2, 'crash when running into the tower');
  ok(barrels.smash(c2) === 2 && barrels.group.children.length === 0, 'smash removes the whole tower and hurts by its hp');
  barrels.clear();
  ok(barrels.cols.length === 0, 'clear empties the towers');
  ok(disposed.size === 6 && [...disposed.values()].every((n) => n === 1), 'every label texture disposed exactly once');

  // Bullets
  const bullets = new Bullets(scene);
  for (let i = 0; i < 300; i++) bullets.spawn(0, 0, 1, 0xffffff);
  ok(bullets.list.length === 260, 'bullet pool capped');
  bullets.update(0.01, () => false);
  ok(bullets.mesh.count === 260 && near(bullets.list[0].z, -0.3), 'bullets fly forward');
  let hits = 0;
  bullets.update(0.01, (b, z0, z1) => { hits++; return z1 < z0; });
  ok(hits === 260 && bullets.list.length === 0 && bullets.mesh.count === 0, 'hit bullets are removed');
  bullets.spawn(0, 0, 1, 0xffffff);
  bullets.update(0.5, () => false);
  ok(bullets.list.length === 1, 'bullet alive within range');
  bullets.update(0.5, () => false);
  ok(bullets.list.length === 0, 'bullet expires past range');
  bullets.spawn(0, 0, 1, 0xffffff);
  bullets.clear();
  ok(bullets.list.length === 0 && bullets.mesh.count === 0, 'bullets clear');

  // Chunks
  const chunks = new Chunks(scene);
  chunks.burst(0, 1, 0, 0xff0000, 10);
  chunks.update(0.01);
  ok(chunks.mesh.count === 10, 'chunks burst');
  chunks.burst(0, 1, 0, 0xff0000, 500);
  ok(chunks.list.length === 240, 'chunk pool capped');
  chunks.update(2);
  ok(chunks.mesh.count === 0 && chunks.list.length === 0, 'chunks fade out');

  // Enemies
  const geo = soldierGeometry();
  const enemies = new Enemies(scene, geo);
  enemies.spawn(0, -20, 5);
  const u0 = enemies.units[0];
  ok(enemies.units.length === 5 && u0.x === 0 && u0.z === -20 && u0.hp === 1, 'horde spawns in a spiral from its centre');
  const u1 = enemies.units[1];
  ok(near(u1.ox, Math.cos(2.39996) * 0.55) && near(u1.oz, Math.sin(2.39996) * 0.55), 'horde spiral spacing');
  const far = { x: 0, z: 0, radius: 1, count: 5 };
  enemies.update(0.1, 0, far, () => fails.push('no contact when far'));
  ok(enemies.mesh.count === 5 && enemies.mesh.instanceColor, 'horde drawn with colours');
  ok(enemies.groups[0].z > -20, 'streamed horde runs at the squad');
  const hit = enemies.hitTest(0, -19, -21);
  ok(hit && hit.alive, 'enemy hit test');
  enemies.kill(hit); enemies.kill(hit);
  enemies.update(0.01, 0, far, () => {});
  ok(enemies.labels()[0].count === 4 && enemies.groups[0].alive === 4 && enemies.units.length === 4, 'kill counts once');
  enemies.load([{ type: 'army', x: 0, z: -100, count: 4, hp: 2 }, { type: 'col' }]);
  enemies.update(0.1, 0, far, () => {});
  ok(enemies.units.length === 4 && enemies.groups[0].active === false && enemies.groups[0].z === -100, 'placed horde sleeps until the squad nears');
  ok(enemies.units[0].maxHp === 2, 'armoured horde keeps its hp');
  let contacts = 0;
  enemies.load([]);
  enemies.spawn(0, 0, 3);
  enemies.update(0.01, 0, far, () => contacts++);
  ok(contacts === 3 && enemies.units.length === 0 && enemies.labels().length === 0, 'enemies touching the squad trade 1:1');
  enemies.spawn(0, 10, 2);
  enemies.update(0.01, 0, far, () => contacts++);
  ok(contacts === 3 && enemies.units.length === 0, 'enemies behind the squad vanish');

  // Squad
  const squad = new Squad(scene, geo);
  ok(squad.count === 5 && squad.x === 0 && squad.z === 0, 'squad starts with 5');
  ok(near(squad.radius, 0.44 * Math.sqrt(5) + 0.35), 'squad radius');
  for (let i = 0; i < 200; i++) squad.update(0.1, i, true);
  const p1 = squad.unitPos(1);
  ok(near(p1.x, Math.cos(2.39996) * 0.44) && near(p1.z, Math.sin(2.39996) * 0.44 * 0.85), 'squad spiral formation');
  ok(squad.mesh.count === 5, 'squad drawn');
  squad.add(2.4); ok(squad.count === 7, 'add rounds');
  ok(squad.unitPos(6).x === 0, 'new soldier fires from the centre until placed');
  squad.add(-3); ok(squad.count === 7, 'add ignores negatives');
  squad.count = 1000; ok(squad.drawn === 300, 'drawn capped');
  squad.remove(5000); ok(squad.count === 0, 'remove floors at zero');
  squad.reset(); ok(squad.count === 5 && squad.slots.length === 0, 'reset');

  // Autopilot
  const cols = (stack, x = 3.5, z = -10) => ({ cols: [{ x, z, stack }] });
  const pilot = { z: 0, count: 5, radius: 1.3 };
  ok(near(autopilotX(pilot, cols([{ hp: 2, kind: 'add', n: 2 }])), 3.15), 'autopilot heads for a tower ahead');
  ok(autopilotX(pilot, cols([{ hp: 2, kind: 'add', n: 2 }], 3.5, -3)) === -1.5, 'autopilot sidesteps before impact');
  ok(autopilotX(pilot, cols([{ hp: 2, kind: 'add', n: 2 }], 3.5, 5)) === 0, 'autopilot ignores towers behind');
  ok(autopilotX(pilot, { cols: [] }) === 0, 'autopilot holds the middle');

  // HUD pop-ups clean themselves up
  const hud = new Hud(new THREE.PerspectiveCamera());
  hud.pop(0, 0, -5, '+3');
  const popEl = [...document.querySelectorAll('#labels .pop')].pop();
  ok(popEl && popEl.textContent === '+3', 'pop shown');
  await new Promise((r) => setTimeout(r, 1300));
  ok(!popEl.isConnected, 'pop removed after its animation');

  return { passed, fails };
}
"""


def controls_test(page):
    """Real input on the live game: keyboard and drag steer, both clamped to the road."""
    fails = []
    page.goto(URL)
    page.wait_for_function("window.__game && document.getElementById('ov-btn').textContent === 'Play'")
    page.click("#ov-btn")
    page.wait_for_function("__game.state.phase === 'play'")
    page.keyboard.down("ArrowRight")
    page.wait_for_function("__game.state.targetX >= 3.79", timeout=90000)
    page.wait_for_timeout(1000)
    page.keyboard.up("ArrowRight")
    x = page.evaluate("__game.state.targetX")
    if abs(x - 3.8) > 1e-6:
        fails.append(f"keyboard steer clamps right (got {x})")
    page.mouse.move(300, 400)
    page.mouse.down()
    page.mouse.move(10, 400, steps=5)
    page.mouse.up()
    x = page.evaluate("__game.state.targetX")
    if abs(x - (-3.8)) > 1e-6:
        fails.append(f"drag steer clamps left (got {x})")
    if page.evaluate("document.getElementById('hint').classList.contains('show')"):
        fails.append("hint hides after a drag")
    return 3 - len(fails), fails


with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    page = b.new_page(viewport={"width": 390, "height": 844})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL)
    page.wait_for_function("window.__game")
    r = page.evaluate(MODULE_TESTS)
    passed, fails = r["passed"], r["fails"]
    cp, cf = controls_test(page)
    passed += cp
    fails += cf + [f"page error: {e}" for e in errs]
    b.close()

for f in fails:
    print("FAIL", f)
print(f"{passed} passed, {len(fails)} failed")
if fails:
    sys.exit(1)
print("MODULE TESTS OK")
