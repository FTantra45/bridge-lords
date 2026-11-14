// Renderer, camera, lights and the static bridge world (road, walls, towers, finish gate).
import * as THREE from 'three';
import { disposeTree } from './models.js';

export const ROAD_HALF = 5;

export function createScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1d3a5f);
  scene.fog = new THREE.Fog(0x1d3a5f, 45, 120);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 220);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5a70, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 24, bottom: -24, near: 1, far: 70 });
  scene.add(sun, sun.target);

  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 72 : 58;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();
  return { renderer, scene, camera, sun };
}

const stone = new THREE.MeshLambertMaterial({ color: 0x8d939b });
const stoneDark = new THREE.MeshLambertMaterial({ color: 0x6f757d });

function wallRow(group, length, side) {
  const block = new THREE.BoxGeometry(0.8, 1.1, 1.7);
  const n = Math.ceil((length + 80) / 2);
  const mesh = new THREE.InstancedMesh(block, stone, n);
  const merlons = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.7, 0.9), stoneDark, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const z = 20 - i * 2;
    mesh.setMatrixAt(i, m.makeTranslation(side * (ROAD_HALF + 0.4), 0.25, z));
    merlons.setMatrixAt(i, m.makeTranslation(side * (ROAD_HALF + 0.4), 1.15, z));
  }
  for (const im of [mesh, merlons]) { im.castShadow = true; im.receiveShadow = true; im.userData.owned = true; group.add(im); }
}

function tower(group, x, z) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 9, 14), stone);
  t.position.set(x, 3.5, z - 2.2);
  t.castShadow = true;
  t.userData.owned = true;
  group.add(t);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.25, 18), stoneDark);
    ring.position.set(x, 0.0 + i * 2.5, z - 2.2);
    ring.userData.owned = true;
    group.add(ring);
  }
}

function finishGate(group, z) {
  const pillarGeo = new THREE.BoxGeometry(1.4, 7, 1.4);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pillarGeo, stone);
    p.position.set(s * (ROAD_HALF - 0.3), 3.5, z);
    p.castShadow = true; p.userData.owned = true;
    group.add(p);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2 + 1, 1.4, 1.6), stoneDark);
  top.position.set(0, 7.4, z);
  top.userData.owned = true;
  group.add(top);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2 - 2, 1.4), new THREE.MeshBasicMaterial({ color: 0x2f86ff, side: THREE.DoubleSide }));
  flag.position.set(0, 6, z + 0.2);
  flag.userData.owned = true;
  group.add(flag);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, 1.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.02, z);
  line.userData.owned = true;
  group.add(line);
}

// Builds a fresh world for one level; returns the group so it can be removed later.
export function buildWorld(scene, level) {
  const group = new THREE.Group();
  const len = level.length + 80;
  const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2, 1, len), new THREE.MeshLambertMaterial({ color: 0xe4ded3 }));
  road.position.set(0, -0.5, 20 - len / 2);
  road.receiveShadow = true;
  road.userData.owned = true;
  group.add(road);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, len + 200), new THREE.MeshLambertMaterial({ color: 0x1f4e7a }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -7, 20 - len / 2);
  water.userData.owned = true;
  group.add(water);

  wallRow(group, level.length, -1);
  wallRow(group, level.length, 1);
  const towerZs = new Set(level.items.filter((it) => it.type === 'col').map((it) => it.z));
  for (const z of towerZs) { tower(group, -8.2, z); tower(group, 8.2, z); }
  finishGate(group, -level.length);
  scene.add(group);
  return group;
}

export function destroyWorld(scene, group) {
  scene.remove(group);
  disposeTree(group);
}
