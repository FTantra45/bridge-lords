// Test bot for ?auto=1: steers toward the nearest barrel tower ahead, else the middle.
// Used to check that every level can be beaten; players never see it.

export function autopilotX(squad, barrels, enemies) {
  let best = null;
  for (const c of barrels.cols) {
    if (!c.stack.length) continue;
    const ahead = squad.z - c.z;
    if (ahead < 2 || ahead > 28) continue;
    const reward = c.stack.reduce((s, b) => s + (b.kind === 'weapon' ? 12 : b.kind === 'mul' ? squad.count : b.n), 0);
    const score = reward / (1 + c.stack[0].hp);
    if (!best || score > best.score) best = { c, score, ahead };
  }
  if (best) {
    // Shoot from in front, then sidestep just before impact if the bottom barrel still stands.
    if (best.ahead < squad.radius + 3 && best.c.stack[0].hp > 0) return best.c.x > 0 ? -1.5 : 1.5;
    return best.c.x * 0.9;
  }
  return 0;
}
