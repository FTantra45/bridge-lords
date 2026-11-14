// Weapons and the 5 level layouts (stream = endless red hordes: seconds between, size from start to end). Edit here to rebalance the game.

export const WEAPONS = [
  { name: 'Sling', dmg: 1, rate: 1.5, color: 0xb8c0c8 },
  { name: 'Bow', dmg: 2, rate: 1.4, color: 0xffd34d },
  { name: 'Crossbow', dmg: 3, rate: 1.7, color: 0xffa020 },
  { name: 'Gold Crossbow', dmg: 5, rate: 2.0, color: 0xfff08a },
  { name: 'Cannon', dmg: 9, rate: 1.6, color: 0x2b2b2b },
];
const WEAPON_KEYS = { bow: 1, crossbow: 2, gold: 3, cannon: 4 };

// A barrel spec is "hp:reward". Reward: "+3" adds soldiers, "x2" doubles them, a weapon key upgrades the weapon.
function parse(spec) {
  const [hp, reward] = spec.split(':');
  if (reward[0] === '+') return { hp: +hp, kind: 'add', n: +reward.slice(1), label: reward };
  if (reward[0] === 'x') return { hp: +hp, kind: 'mul', n: +reward.slice(1), label: '×' + reward.slice(1) };
  const tier = WEAPON_KEYS[reward];
  return { hp: +hp, kind: 'weapon', tier, label: WEAPONS[tier].name.toUpperCase() };
}

// A barrel tower stands on the left (L) or right (R) edge of the bridge.
const col = (z, side, specs) => ({ type: 'col', z, x: side === 'L' ? -3.5 : 3.5, barrels: specs.map(parse) });
const army = (z, x, count, hp = 1) => ({ type: 'army', z, x, count, hp });

export const LEVELS = [
  { length: 170, stream: { every: 3.5, size: [1, 4] }, items: [
    col(-30, 'R', ['2:+2', '4:+3', '8:+4']),
    col(-30, 'L', ['3:bow', '6:+3']),
    army(-75, 0, 6),
    col(-105, 'L', ['6:+4', '10:+6', '16:crossbow']),
    col(-105, 'R', ['5:+3', '8:x2']),
    army(-145, 0, 18),
  ] },
  { length: 200, stream: { every: 3, size: [2, 6] }, items: [
    col(-30, 'L', ['3:+3', '6:+3', '10:bow']),
    col(-30, 'R', ['4:+2', '8:+5']),
    army(-70, -1.5, 10),
    col(-100, 'R', ['8:+5', '14:crossbow', '20:+10']),
    col(-100, 'L', ['6:+4', '12:x2']),
    army(-140, 1, 25),
    army(-175, 0, 30),
  ] },
  { length: 220, stream: { every: 2.8, size: [2, 8] }, items: [
    col(-30, 'R', ['3:+3', '6:+4', '12:bow']),
    col(-30, 'L', ['5:+3', '10:+5']),
    army(-65, 0, 15),
    col(-95, 'L', ['10:crossbow', '16:+8', '24:+12']),
    col(-95, 'R', ['8:+6', '14:x2']),
    army(-130, -1, 20, 2),
    col(-160, 'R', ['20:gold', '30:+15']),
    col(-160, 'L', ['15:+10', '25:x2']),
    army(-195, 0, 45),
  ] },
  { length: 240, stream: { every: 2.6, size: [3, 10] }, items: [
    col(-30, 'L', ['4:+4', '8:bow', '14:+6']),
    col(-30, 'R', ['3:+2', '6:+3', '9:+4']),
    army(-62, 1, 12),
    army(-80, -1, 12),
    col(-110, 'R', ['12:crossbow', '20:+10', '30:x2']),
    col(-110, 'L', ['10:+8', '18:+8']),
    army(-150, 0, 40, 2),
    col(-180, 'L', ['25:gold', '40:+20']),
    col(-180, 'R', ['20:+12', '35:cannon']),
    army(-215, 0, 70),
  ] },
  { length: 270, stream: { every: 2.4, size: [3, 12] }, items: [
    col(-30, 'R', ['3:+3', '6:+4', '11:bow']),
    col(-30, 'L', ['3:+3', '7:x2']),
    army(-65, 0, 14),
    col(-95, 'L', ['8:crossbow', '16:+12']),
    col(-95, 'R', ['8:+8', '16:x2']),
    army(-130, -1.5, 18, 2),
    army(-136, 1.5, 18, 2),
    col(-170, 'R', ['25:gold', '40:+25']),
    col(-170, 'L', ['30:+20', '50:cannon']),
    army(-210, 0, 60, 2),
    army(-245, 0, 90),
  ] },
];
