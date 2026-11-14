// Bullets (pooled InstancedMesh) and wood/blood chunk particles.
import * as THREE from 'three';

const MAX_BULLETS = 260;
const BULLET_SPEED = 30;
const RANGE = 26;
const MAX_CHUNKS = 240;
const dummy = new THREE.Object3D();

export class Bullets {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.55), new THREE.MeshBasicMaterial(), MAX_BULLETS);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.color = new THREE.Color();
    for (let i = 0; i < MAX_BULLETS; i++) this.mesh.setColorAt(i, this.color);
    scene.add(this.mesh);
    this.list = [];
  }

  clear() { this.list = []; this.mesh.count = 0; }

  spawn(x, z, dmg, color) {
    if (this.list.length >= MAX_BULLETS) return;
    this.list.push({ x, y: 0.62, z, dist: 0, dmg, color });
  }

  // hit(bullet, z0, z1) returns true when the bullet struck something.
  update(dt, hit) {
    const step = BULLET_SPEED * dt;
    let n = 0;
    const keep = [];
    for (const b of this.list) {
      const z0 = b.z;
      b.z -= step;
      b.dist += step;
      if (b.dist > RANGE || hit(b, z0, b.z)) continue;
      keep.push(b);
      dummy.position.set(b.x, b.y, b.z);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(n, dummy.matrix);
      this.mesh.setColorAt(n, this.color.setHex(b.color));
      n++;
    }
    this.list = keep;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

export class Chunks {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshLambertMaterial(), MAX_CHUNKS);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.color = new THREE.Color();
    for (let i = 0; i < MAX_CHUNKS; i++) this.mesh.setColorAt(i, this.color);
    scene.add(this.mesh);
    this.list = [];
  }

  clear() { this.list = []; this.mesh.count = 0; }

  burst(x, y, z, color, count) {
    for (let i = 0; i < count && this.list.length < MAX_CHUNKS; i++) {
      this.list.push({
        x, y, z, color, life: 0.7 + Math.random() * 0.4,
        vx: (Math.random() - 0.5) * 7, vy: 3 + Math.random() * 5, vz: (Math.random() - 0.3) * 6,
        rx: Math.random() * 6, ry: Math.random() * 6,
      });
    }
  }

  update(dt) {
    let n = 0;
    const keep = [];
    for (const p of this.list) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vy -= 18 * dt;
      p.x += p.vx * dt; p.y = Math.max(0.1, p.y + p.vy * dt); p.z += p.vz * dt;
      keep.push(p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx * p.life * 4, p.ry * p.life * 4, 0);
      dummy.scale.setScalar(Math.min(1, p.life * 2));
      dummy.updateMatrix();
      this.mesh.setMatrixAt(n, dummy.matrix);
      this.mesh.setColorAt(n, this.color.setHex(p.color));
      n++;
    }
    dummy.scale.setScalar(1);
    this.list = keep;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}
