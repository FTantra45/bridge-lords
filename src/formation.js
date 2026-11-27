// Crowd formation: unit i sits on a sunflower spiral, so any head count packs into an even round blob.
const GOLDEN_ANGLE = 2.39996;

export function spiralSlot(i, spacing) {
  const r = spacing * Math.sqrt(i), a = i * GOLDEN_ANGLE;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r };
}
