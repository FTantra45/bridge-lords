// Low-poly geometry (soldier, barrel) and text sprites. All built in code, no asset files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Team and material colours; hit particles reuse them so a burst matches what broke.
export const COLORS = { blue: 0x2f9bff, red: 0xe0323c, armored: 0x8e1b2a, wood: 0xd0802f };

function tint(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// Hooded soldier facing -z. Team colour comes from the instance colour.
export function soldierGeometry() {
  return mergeGeometries([
    tint(new THREE.ConeGeometry(0.32, 0.9, 8).translate(0, 0.45, 0), 0xffffff),
    tint(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 8).translate(0, 0.42, 0), 0x6a4a2a),
    tint(new THREE.SphereGeometry(0.21, 10, 8).translate(0, 0.98, 0), 0xe8e8e8),
    tint(new THREE.ConeGeometry(0.15, 0.32, 8).translate(0, 1.24, 0.03), 0xdddddd),
    tint(new THREE.SphereGeometry(0.13, 8, 6).translate(0, 0.95, -0.12), 0x2a1d18),
    tint(new THREE.BoxGeometry(0.12, 0.12, 0.42).translate(0.26, 0.62, -0.18), 0x555555),
  ]);
}

// Barrel lying on its side, lid facing the camera (+z).
export function barrelGeometry() {
  const body = tint(new THREE.CylinderGeometry(0.62, 0.62, 1.0, 16).rotateX(Math.PI / 2), COLORS.wood);
  const bandA = tint(new THREE.CylinderGeometry(0.645, 0.645, 0.09, 16).rotateX(Math.PI / 2).translate(0, 0, 0.3), 0x8a8a8a);
  const bandB = tint(new THREE.CylinderGeometry(0.645, 0.645, 0.09, 16).rotateX(Math.PI / 2).translate(0, 0, -0.3), 0x8a8a8a);
  const lid = tint(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16).rotateX(Math.PI / 2).translate(0, 0, 0.5), 0xa65a1c);
  return mergeGeometries([body, bandA, bandB, lid]);
}

// Text on a canvas, shown as a camera-facing sprite. sprite.userData.draw(text) redraws it.
export function makeLabel(text, { bg = '#2f86ff', shade = '#1b56b0', fg = '#ffffff', w = 160, h = 72, scale = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  sprite.scale.set(scale * w / 72, scale * h / 72, 1);
  sprite.userData.draw = (t) => {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    if (bg) {
      g.fillStyle = shade; g.beginPath(); g.roundRect(4, 8, w - 8, h - 10, 14); g.fill();
      g.fillStyle = bg; g.beginPath(); g.roundRect(4, 2, w - 8, h - 12, 14); g.fill();
    }
    const size = Math.min(h * 0.56, (w * 1.5) / Math.max(2, String(t).length));
    g.font = `900 ${size}px system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 7; g.strokeStyle = 'rgba(0,0,0,.5)';
    g.strokeText(t, w / 2, h / 2 - 3);
    g.fillStyle = fg; g.fillText(t, w / 2, h / 2 - 3);
    tex.needsUpdate = true;
  };
  sprite.userData.draw(text);
  return sprite;
}

export function disposeLabel(sprite) {
  sprite.material.map.dispose();
  sprite.material.dispose();
}

export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.userData.owned) { o.geometry?.dispose(); o.material?.dispose(); }
  });
}
