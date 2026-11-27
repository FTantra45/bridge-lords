// The player's blue army: position, size and the formation drawn with one InstancedMesh.
import * as THREE from 'three';
import { instancedMesh, showInstances } from './instances.js';
import { spiralSlot } from './formation.js';
import { COLORS } from './models.js';

const MAX_DRAWN = 300;
const SPACING = 0.44;
const dummy = new THREE.Object3D();

export class Squad {
  constructor(scene, geometry) {
    this.mesh = instancedMesh(scene, geometry, new THREE.MeshLambertMaterial({ vertexColors: true }), MAX_DRAWN, { color: COLORS.blue, shadow: true });
    this.reset();
  }

  reset() {
    this.x = 0;
    this.z = 0;
    this.count = 5;
    this.slots = [];
  }

  get drawn() { return Math.min(this.count, MAX_DRAWN); }
  get radius() { return SPACING * Math.sqrt(this.drawn) + 0.35; }

  add(n) { this.count += Math.max(0, Math.round(n)); }
  remove(n) { this.count = Math.max(0, this.count - n); }

  // World position of soldier i (used to spawn bullets).
  unitPos(i) {
    const s = this.slots[i] || { x: 0, z: 0 };
    return { x: this.x + s.x, z: this.z + s.z };
  }

  update(dt, t, moving) {
    const n = this.drawn;
    while (this.slots.length < n) this.slots.push({ x: 0, z: 0 });
    this.slots.length = n;
    const k = Math.min(1, dt * 8);
    for (let i = 0; i < n; i++) {
      const goal = spiralSlot(i, SPACING);
      const s = this.slots[i];
      s.x += (goal.x - s.x) * k;
      s.z += (goal.z * 0.85 - s.z) * k;
      const bob = moving ? Math.abs(Math.sin(t * 11 + i * 1.7)) * 0.12 : 0;
      dummy.position.set(this.x + s.x, bob, this.z + s.z);
      dummy.rotation.set(0, 0, moving ? Math.sin(t * 11 + i) * 0.06 : 0);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
    }
    showInstances(this.mesh, n);
  }
}
