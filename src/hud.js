// DOM overlay: level/progress bar, weapon badge, army count labels, pop-up numbers, menus.
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const v = new THREE.Vector3();

export class Hud {
  constructor(camera) {
    this.camera = camera;
    this.labelsEl = $('labels');
    this.pool = [];
  }

  toScreen(x, y, z) {
    v.set(x, y, z).project(this.camera);
    return { left: (v.x + 1) / 2 * window.innerWidth, top: (1 - v.y) / 2 * window.innerHeight, behind: v.z > 1 };
  }

  setLevel(n) { $('level').textContent = `Level ${n}`; }
  setProgress(f) { $('progress-fill').style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; }
  setWeapon(name) { $('weapon').textContent = name; }
  hint(show) { $('hint').classList.toggle('show', show); }

  // items: [{x, y, z, text, cls}] -> reuse a pool of divs every frame.
  counts(items) {
    while (this.pool.length < items.length) {
      const d = document.createElement('div');
      this.labelsEl.appendChild(d);
      this.pool.push(d);
    }
    this.pool.forEach((d, i) => {
      const it = items[i];
      if (!it) { d.style.display = 'none'; return; }
      const p = this.toScreen(it.x, it.y, it.z);
      d.style.display = p.behind ? 'none' : '';
      d.className = `count ${it.cls}`;
      d.style.left = `${p.left}px`;
      d.style.top = `${p.top}px`;
      if (d.textContent !== it.text) d.textContent = it.text;
    });
  }

  pop(x, y, z, text, cls = '') {
    const p = this.toScreen(x, y, z);
    const d = document.createElement('div');
    d.className = `pop ${cls}`;
    d.textContent = text;
    d.style.left = `${p.left}px`;
    d.style.top = `${p.top}px`;
    this.labelsEl.appendChild(d);
    setTimeout(() => d.remove(), 900);
  }

  menu(title, text, button, onClick) {
    $('ov-title').textContent = title;
    $('ov-text').textContent = text;
    const btn = $('ov-btn');
    btn.textContent = button;
    btn.onclick = () => { $('overlay').classList.add('hidden'); onClick(); };
    $('overlay').classList.remove('hidden');
  }
}
