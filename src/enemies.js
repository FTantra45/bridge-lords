// Red enemy hordes: they wait, then march at the player and trade 1:1 on contact.
import * as THREE from 'three';

const MAX = 700;
const SPACING = 0.55;
const WAKE_DISTANCE = 32;
const dummy = new THREE.Object3D();
const RED = new THREE.Color(0xe0323c);
const ARMORED = new THREE.Color(0x8e1b2a);

export class Enemies {
  constructor(scene, geometry) {
    this.mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }), MAX);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.units = [];
    this.groups = [];
  }

  load(items) {
    this.units = [];
    this.groups = [];
    for (const it of items) {
      if (it.type !== 'army') continue;
      const g = { x: it.x, z: it.z, active: false, alive: it.count };
      this.groups.push(g);
      for (let i = 0; i < it.count; i++) {
        const r = SPACING * Math.sqrt(i), a = i * 2.39996;
        const ox = Math.cos(a) * r, oz = Math.sin(a) * r;
        this.units.push({ g, ox, oz, x: it.x + ox, z: it.z + oz, hp: it.hp, maxHp: it.hp, alive: true });
      }
    }
  }

  // True while live enemies are close in front: the squad stops to fight.
  blocking(squad) {
    const reach = squad.radius + 4;
    return this.units.some((u) => u.alive && squad.z - u.z < reach && squad.z - u.z > -2);
  }

  // Returns the first live soldier crossed by a bullet travelling from z0 to z1 (z1 < z0).
  hitTest(x, z0, z1) {
    for (const u of this.units) {
      if (u.alive && Math.abs(u.x - x) < 0.42 && u.z > z1 - 0.3 && u.z < z0 + 0.3) return u;
    }
    return null;
  }

  kill(u) {
    u.alive = false;
    u.g.alive--;
  }

  // onContact(unit) is called for each enemy that reaches the squad.
  update(dt, t, squad, onContact) {
    for (const g of this.groups) {
      if (!g.alive) continue;
      if (!g.active && g.z - squad.z > -WAKE_DISTANCE) g.active = true;
      if (g.active) {
        g.z += 3 * dt;
        g.x += (squad.x - g.x) * Math.min(1, dt * 1.2);
      }
    }
    const r = squad.radius;
    let n = 0;
    for (const u of this.units) {
      if (!u.alive) continue;
      const dx = squad.x - u.x, dz = squad.z - u.z;
      const d = Math.hypot(dx, dz);
      if (u.g.active && d < r + 3.5) {
        const step = Math.min(d, 6 * dt);
        u.x += (dx / d) * step;
        u.z += (dz / d) * step;
      } else {
        const k = Math.min(1, dt * 4);
        u.x += (u.g.x + u.ox - u.x) * k;
        u.z += (u.g.z + u.oz - u.z) * k;
      }
      if (d < r + 0.2 && squad.count > 0) { this.kill(u); onContact(u); continue; }
      if (n >= MAX) continue;
      const bob = u.g.active ? Math.abs(Math.sin(t * 10 + n * 1.3)) * 0.12 : 0;
      dummy.position.set(u.x, bob, u.z);
      dummy.rotation.set(0, Math.PI, 0);
      dummy.scale.setScalar(u.maxHp > 1 ? 1.15 : 1);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(n, dummy.matrix);
      this.mesh.setColorAt(n, u.maxHp > 1 ? ARMORED : RED);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  // Centre and size of each living horde, for the red count labels.
  labels() {
    const out = [];
    for (const g of this.groups) {
      if (!g.alive) continue;
      let sx = 0, sz = 0, minZ = Infinity;
      for (const u of this.units) if (u.alive && u.g === g) { sx += u.x; sz += u.z; minZ = Math.min(minZ, u.z); }
      out.push({ x: sx / g.alive, z: minZ, count: g.alive });
    }
    return out;
  }
}
