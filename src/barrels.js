// Barrel towers: shoot the bottom barrel to break it and win its reward; run into one and you lose soldiers.
// A tower leaves `cols` the moment its last barrel goes, so every tower in `cols` has a bottom barrel.
import * as THREE from 'three';
import { barrelGeometry, makeLabel, disposeLabel } from './models.js';

const GAP = 1.3;
const BASE_Y = 0.62;

export class Barrels {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.geometry = barrelGeometry();
    this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.cols = [];
  }

  clear() {
    for (const c of [...this.cols]) this.removeCol(c);
  }

  load(items) {
    this.clear();
    for (const it of items) {
      if (it.type !== 'col') continue;
      const c = { x: it.x, z: it.z, stack: [], hpLabel: null };
      it.barrels.forEach((spec, i) => {
        const mesh = new THREE.Mesh(this.geometry, this.material);
        mesh.castShadow = true;
        mesh.position.set(c.x, BASE_Y + i * GAP, c.z);
        const weapon = spec.kind === 'weapon';
        const tag = makeLabel(spec.label, weapon
          ? { bg: '#f5b301', shade: '#a87800', fg: '#fff', w: 220, scale: 0.85 }
          : { scale: 0.85 });
        this.group.add(mesh, tag);
        c.stack.push({ ...spec, mesh, tag, y: mesh.position.y });
      });
      c.hpLabel = makeLabel(String(c.stack[0].hp), { bg: null, w: 110, h: 80, scale: 0.85 });
      this.group.add(c.hpLabel);
      this.cols.push(c);
      this.place(c, 1);
    }
  }

  // Ease barrels down after the bottom one breaks; keep tags and the HP number attached.
  place(c, k) {
    const inward = c.x < 0 ? 1.55 : -1.55;
    c.stack.forEach((b, i) => {
      b.y += (BASE_Y + i * GAP - b.y) * k;
      b.mesh.position.y = b.y;
      b.tag.position.set(c.x + inward, b.y + 0.35, c.z + 0.3);
    });
    c.hpLabel.position.set(c.x, c.stack[0].y, c.z + 0.75);
  }

  update(dt) {
    const k = Math.min(1, dt * 10);
    for (const c of this.cols) this.place(c, k);
  }

  hitTest(x, z0, z1) {
    for (const c of this.cols) {
      if (Math.abs(c.x - x) < 0.75 && c.z > z1 - 0.6 && c.z < z0 + 0.6) return c;
    }
    return null;
  }

  // Applies damage to the bottom barrel. Returns the broken barrel spec, or null.
  damage(c, dmg) {
    const b = c.stack[0];
    b.hp -= dmg;
    if (b.hp > 0) { c.hpLabel.userData.draw(String(Math.ceil(b.hp))); return null; }
    c.stack.shift();
    this.dropBarrel(b);
    if (c.stack.length) c.hpLabel.userData.draw(String(Math.ceil(c.stack[0].hp)));
    else this.removeCol(c);
    return { ...b, x: c.x, y: b.y, z: c.z };
  }

  // A column the squad is running into right now, or null.
  crashCheck(squad) {
    for (const c of this.cols) {
      const dz = squad.z - c.z;
      if (dz < squad.radius * 0.7 + 0.7 && dz > -1.2 && Math.abs(squad.x - c.x) < squad.radius * 0.75 + 0.6) return c;
    }
    return null;
  }

  // Squad smashed through: the whole column is gone, no rewards. Returns the HP that hurt the squad.
  smash(c) {
    const hurt = Math.ceil(c.stack[0].hp);
    this.removeCol(c);
    return hurt;
  }

  dropBarrel(b) {
    this.group.remove(b.mesh, b.tag);
    disposeLabel(b.tag);
  }

  removeCol(c) {
    for (const b of c.stack) this.dropBarrel(b);
    c.stack = [];
    this.group.remove(c.hpLabel);
    disposeLabel(c.hpLabel);
    this.cols.splice(this.cols.indexOf(c), 1);
  }
}
