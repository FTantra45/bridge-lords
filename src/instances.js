// Crowds and particles are each one InstancedMesh, built at full size; only the first `count` instances are drawn.
import * as THREE from 'three';

export function instancedMesh(scene, geometry, material, max, { color = 0xffffff, shadow = false } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, max);
  const c = new THREE.Color(color);
  for (let i = 0; i < max; i++) mesh.setColorAt(i, c);
  mesh.castShadow = shadow;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  return mesh;
}

// Call after writing this frame's matrices/colours into instances 0..n-1.
export function showInstances(mesh, n) {
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
}
