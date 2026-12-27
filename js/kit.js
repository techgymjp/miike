// 小さな立体を1つにまとめ、描く回数を減らす（スマホ向け）
import * as THREE from '../vendor/three.module.min.js';
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
export const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m4);
    c.set(color);
    const pa = g.attributes.position.array, na = g.attributes.normal.array;
    for (let i = 0; i < pa.length; i++) { this.p.push(pa[i]); this.n.push(na[i]); }
    for (let i = 0; i < pa.length / 3; i++) this.c.push(c.r, c.g, c.b);
    g.dispose();
    return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(r, h, color, x, y, z, rx, ry, rz, seg = 12, r2 = r) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, sx, sy, sz) { return this.add(new THREE.SphereGeometry(r, 12, 8), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
  mesh(mat = lambert) { return new THREE.Mesh(this.geometry(), mat); }
}

export function canvasTexture(w, h, draw, repeat) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const brick = (base, repeat) => canvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = base.mortar; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) {
    g.fillStyle = base.tones[(r * 7 + ((i + 4) % 4) * 5 + (r % 3)) % base.tones.length];
    g.fillRect(i * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
  }
}, repeat);
