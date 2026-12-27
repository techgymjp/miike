// 人の体を作る部品：なめらかな面、管、顔の絵。写真は使わず、すべて計算で作る
import * as THREE from '../vendor/three.module.min.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, col = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// なめらかな乱数。x は n で1周してつながる
export function noise(x, y, n = 1e9) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, m = k => ((k % n) + n) % n, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
  const a = hash(m(i), j), b = hash(m(i + 1), j), c = hash(m(i), j + 1), d = hash(m(i + 1), j + 1);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}
const pw = (x, p) => Math.sign(x) * Math.abs(x) ** p;

const once = f => { let k, r; return x => x === k ? r : (r = f(k = x)); }; // 同じ輪の上では計算を使い回す

export class Shape {
  plain = false; // 織り目を付けない（肌、革）
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; }
  // f(u,v) が表す面。向きは u×v が外側。paint(u,v,点) は明るさ（1が元の色）か色を返す
  grid(nu, nv, f, color, paint, uv) {
    const P = [], N = [], C = [], T = [], base = new THREE.Color(color);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v), k = paint ? paint(u, v, p) : 1;
      if (typeof k === 'number') col.copy(base).multiplyScalar(k); else col.copy(k);
      P.push(p); C.push([col.r, col.g, col.b]); T.push(uv ? uv(u, v, p) : this.plain ? [.41, .41] : [u * 2, p.y * 3]);
    }
    // 面の向きは、となりの点から求める。1周する形なので端どうしをつなぐ
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const jj = clamp(j, 1, nv - 1), w = nu + 1, l = i % nu, e = (l + 1) % nu, q = (l + nu - 1) % nu; // 先端は1つ手前の輪で横の向きを見る
      const A = P[jj * w + e], B = P[jj * w + q], D = P[Math.min(nv, j + 1) * w + l], E = P[Math.max(0, j - 1) * w + l], x = A.x - B.x, y = A.y - B.y, z = A.z - B.z, X = D.x - E.x, Y = D.y - E.y, Z = D.z - E.z;
      const n = V(y * Z - z * Y, z * X - x * Z, x * Y - y * X); N.push(n.lengthSq() ? n.normalize() : V(0, 1, 0));
    }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * w + i, b = a + 1, d = a + w;
      for (const k of [a, b, d + 1, a, d + 1, d]) { const c = C[k], t = T[k], p = P[k], n = N[k]; this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.t.push(t[0], t[1]); }
    }
    return this;
  }
  skin(on = true) { this.plain = on; return this; }
  // 輪切りを積んだ形。rings: [高さ, 横, 奥行き, 中心の前後]
  loft(rings, nu, nv, color, { fold, paint, flat = .85, x = 0 } = {}) {
    const m = rings.length - 1, at = once(v => {
      const s = clamp(v) * m, i = Math.min(m - 1, Math.floor(s)), t = s - i, r = k => rings[clamp(k, 0, m)];
      return [0, 1, 2, 3].map(k => { const [a, b, c, d] = [r(i - 1), r(i), r(i + 1), r(i + 2)].map(q => q[k] || 0); return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); });
    });
    return this.grid(nu, nv, (u, v) => {
      const [y, rx, rz, cz] = at(v), a = u * TAU, d = fold ? fold(u, v, y) : 0;
      return V(x + pw(Math.sin(a), flat) * (Math.max(0, rx) + d), y, cz + pw(Math.cos(a), flat) * (Math.max(0, rz) + d));
    }, color, paint || (fold && ((u, v, p) => 1 + clamp(fold(u, v, p.y) * 45, -.35, .15))));
  }
  // 点をつないだ管。r は太さ、数か関数。wide は横に広げる割合
  tube(pts, r, nu, nv, color, { wide = 1, ref = V(0, 0, 1), closed = false, paint, bump } = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), R = typeof r === 'function' ? r : () => r;
    const ring = once(v => { const s = closed ? ((v % 1) + 1) % 1 : clamp(v), t = cv.getTangent(s), B = t.clone().cross(ref).normalize(); return { s, B, N: B.clone().cross(t).normalize(), c: cv.getPoint(s) }; });
    return this.grid(nu, nv, (u, v) => {
      const { s, B, N, c } = ring(v), a = u * TAU, k = R(s) + (bump ? bump(u, s) : 0);
      return c.clone().addScaledVector(N, Math.cos(a) * k).addScaledVector(B, Math.sin(a) * k * wide);
    }, color, paint);
  }
  // 丸い塊
  blob(x, y, z, rx, ry, rz, color, { nu = 12, nv = 8, flat = 1, floor = -9, paint } = {}) {
    return this.grid(nu, nv, (u, v) => {
      const t = v * Math.PI, a = u * TAU, r = pw(Math.sin(t), flat);
      return V(x + pw(Math.sin(a), flat) * r * rx, Math.max(floor, y - pw(Math.cos(t), flat) * ry), z + pw(Math.cos(a), flat) * r * rz);
    }, color, paint);
  }
  // three.js の形をそのまま足す
  geo(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); col.set(color);
    const { position: a, normal: n } = g.attributes;
    for (const q of a.array) this.p.push(q); for (const q of n.array) this.n.push(q);
    for (let i = 0; i < a.count; i++) { this.c.push(col.r, col.g, col.b); this.plain ? this.t.push(.41, .41) : this.t.push(a.getX(i) * 3, a.getY(i) * 3); }
    return this;
  }
  box(w, h, d, color, ...at) { return this.geo(new THREE.BoxGeometry(w, h, d), color, ...at); }
  cyl(r, h, color, x, y, z, rx = 0, ry = 0, rz = 0, seg = 16) { return this.geo(new THREE.CylinderGeometry(r, r, h, seg), color, x, y, z, rx, ry, rz); }
  mesh(mat) {
    const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('color', A(this.c, 3)); g.setAttribute('uv', A(this.t, 2));
    return new THREE.Mesh(g, mat);
  }
}

const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// 布の織り目と、しみ
const weave = tex(256, 256, g => {
  const d = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const twill = ((x + y) % 4 < 2 ? 0 : -13) + ((x - y + 256) % 8 < 1 ? -8 : 0), dirt = (noise(x / 32, y / 32, 8) - .5) * 34 + (noise(x / 9, y / 9) - .5) * 14, i = (y * 256 + x) * 4;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = clamp(240 + twill + dirt + (hash(x, y) - .5) * 12, 0, 255); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
});
weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
export const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, map: weave });
export const gloss = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#5a5a55', shininess: 38 });

// ---- 頭 ----
const HB = .118;
const G = (x, y, x0, y0, sx, sy) => Math.exp(-(((x - x0) / sx) ** 2) - ((y - y0) / sy) ** 2);
export function headShape(o) {
  const { jaw = 1, nose = 1, age = .4, cheek = 1 } = o;
  return (u, v) => {
    const a = 2 * Math.asin(clamp(2 * u - 1, -1, 1)), t = v * Math.PI, y = -HB * Math.cos(t), r = Math.sin(t) ** .72;
    const ca = Math.cos(a), sa = Math.sin(a), low = 1 - ease(-.115, -.005, y);
    const w = .0765 * (1 - low * .27 / jaw), zf = .093 - .004 * low, zb = .104 * (1 - low * .5);
    const x = pw(sa, .92) * r * w; let z = ca * r * (ca > 0 ? zf : zb);
    const f = ease(.05, .45, ca), ax = Math.abs(x);
    z += f * (.007 * nose * G(x, y, 0, .008, .0085, .022) + .0195 * nose * G(x, y, 0, -.026, .0095, .0135) + .009 * nose * G(x, y, 0, -.012, .009, .016) + .0085 * nose * G(ax, y, .0125, -.032, .0065, .007)
      - .013 * G(ax, y, .0315, .008, .0175, .0125) - .0075 * G(ax, y, .0225, .007, .0065, .0085) + .0055 * G(ax, y, .029, .03, .024, .008) + .005 * cheek * G(ax, y, .043, -.017, .016, .014)
      - .003 * age * G(ax, y, .034, -.046, .012, .016) + .0055 * G(x, y, 0, -.0565, .019, .005) + .005 * G(x, y, 0, -.0665, .016, .0055) - .0045 * G(x, y, 0, -.0615, .024, .0022)
      - .0035 * G(x, y, 0, -.077, .02, .005) + .008 * G(x, y, 0, -.096, .019, .012) - .0022 * G(x, y, 0, -.045, .004, .006));
    return V(x, y, z);
  };
}
// 顔の絵。横は角度、縦は高さに合わせる
export function facePaint(o) {
  const { skin, age = .4, beard = .5, brow = '#1d1613', hair = '#1b1512', lip = '#9c5a48', moustache, soot = .5, seed = 1, smile = 0 } = o, W = 512, H = 384;
  const X = x => W / 2 + x * 1400, Y = y => H * (1 - (y + .13) / .26);
  let s = seed * 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return tex(W, H, g => {
    g.fillStyle = skin; g.fillRect(0, 0, W, H);
    const spot = (x, y, rx, ry, c, a) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * 1400, ry * 1477); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    const line = (pts, w, c, a) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); g.quadraticCurveTo(X(pts[2]), Y(pts[3]), X(pts[4]), Y(pts[5])); g.stroke(); g.globalAlpha = 1; };
    spot(0, -.028, .022, .02, '#b0503a', .32); spot(0, .05, .07, .035, '#7a4426', .2);
    for (const m of [-1, 1]) {
      spot(m * .046, -.022, .03, .026, '#b4503c', .3); spot(m * .031, .008, .027, .019, '#5a2f22', .26); spot(m * .031, -.008, .02, .008, '#5a3226', .2 + age * .3); spot(m * .07, -.06, .035, .05, '#6b3d28', .35);
      spot(m * .0075, -.0385, .005, .0035, '#2a120c', .9); spot(m * .016, -.031, .004, .01, '#6a3524', .4);
      line([m * .019, -.032, m * .03, -.044, m * .03, -.06], 3.4, '#5c2f20', age * .3);
      if (age > .3) { for (let i = 0; i < 3; i++) line([m * .05, .012 - i * .006, m * .058, .012 - i * .008, m * .064, .016 - i * .011], 1.2, '#5c2f20', age * .4); line([m * .02, -.004, m * .032, -.013, m * .045, -.006], 1.5, '#5c2f20', age * .45); }
    }
    if (age > .3) for (let i = 0; i < 3; i++) line([-.04, .047 + i * .009, 0, .05 + i * .009, .04, .047 + i * .009], 1.4, '#5c2f20', age * .3);
    spot(0, -.073, .02, .006, '#5c2f20', .35);
    // ひげの剃りあと
    if (beard) for (let i = 0; i < 3200; i++) { const x = (rnd() - .5) * .17, y = -.04 - rnd() * .085, k = Math.hypot(x / .085, (y + .03) / .1); if (rnd() > ease(1.05, .8, k) || Math.abs(x) < .03 && y > -.043 || k > 1.05 || Math.abs(x) > .035 && y > -.055 + (.075 - Math.abs(x)) * .1) continue; g.globalAlpha = beard * (.2 + rnd() * .5); g.fillStyle = '#2b2422'; g.fillRect(X(x), Y(y), 1.4, 1.9); }
    // くちびる
    g.globalAlpha = .8; g.fillStyle = lip; g.beginPath(); g.moveTo(X(-.024), Y(-.0612 + smile * .0042)); g.quadraticCurveTo(X(-.008), Y(-.052), X(0), Y(-.0555)); g.quadraticCurveTo(X(.008), Y(-.052), X(.024), Y(-.0612 + smile * .0042)); g.quadraticCurveTo(X(0), Y(-.0755), X(-.024), Y(-.0612 + smile * .0042)); g.fill();
    line([-.026, -.0608 + smile * .0052, 0, -.0632 - smile * .004, .026, -.0608 + smile * .0052], 2.2, '#3d1712', .85); if (smile) for (const m of [-1, 1]) { line([m * .017, -.036, m * .034, -.044, m * .034, -.062], 2.6, '#6a3524', smile * .35); for (let i = 0; i < 2; i++) line([m * .049, .006 - i * .005, m * .056, .004 - i * .007, m * .062, .005 - i * .01], 1.3, '#5c2f20', smile * .35); } spot(0, -.0675, .012, .003, '#e0a592', .35);
    // 毛穴とむら
    for (let i = 0; i < 1800; i++) { g.globalAlpha = .05 + rnd() * .08; g.fillStyle = rnd() < .5 ? '#ffd9b8' : '#53291b'; g.fillRect(rnd() * W, rnd() * H, 2, 2); }
    // 炭じんの薄い汚れ
    for (let i = 0; i < 9; i++) { const m = i % 2 ? 1 : -1; spot(m * (.02 + rnd() * .055), -.1 + rnd() * .15, .014 + rnd() * .024, .008 + rnd() * .018, '#1b1716', soot * (.18 + rnd() * .24)); }
    // 髪と毛：1本ずつ
    const strands = (n, f, c, w = 1.3) => { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < n; i++) { const [x, y, dx, dy] = f(); g.globalAlpha = .45 + rnd() * .5; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + dx), Y(y + dy)); g.stroke(); } };
    for (const m of [-1, 1]) strands(190, () => { const q = rnd(), x = .012 + q * .037, y = .0265 + Math.sin(Math.min(1, q * 1.5) * 1.5) * .0065 - ease(.6, 1, q) * .006 + (rnd() - .5) * .006 * (1 - q * .6); return [m * x, y, m * (.004 + rnd() * .003), .002 - q * .003]; }, brow);
    if (moustache) for (const m of [-1, 1]) strands(420, () => { const q = rnd(), x = q * .03; return [m * x, -.043 - q * .007 - rnd() * .009, m * (.002 + rnd() * .004), -.004]; }, rnd() < .5 ? '#d9d4c8' : moustache);
    g.globalAlpha = 1; // 横と後ろの髪（角度が大きい所）
    for (const m of [-1, 1]) for (let i = 0; i < 100; i++) { const q = i / 100, lo = .006 + ease(.0, .12, q) * -.02 + ease(.14, .3, q) * .026 - ease(.42, .75, q) * .095; g.globalAlpha = .86 * ease(0, .08, q); g.fillStyle = hair; g.fillRect(W / 2 + m * (W * .29 + q * W * .215) - 1, Y(.12), 2.4, Y(lo) - Y(.12)); } // 地の色を先に塗り、肌が透けないようにする
    for (const m of [-1, 1]) for (let i = 0; i < 1500; i++) { const q = rnd(), x = W / 2 + m * (W * .29 + q * W * .215), lo = -.004 + ease(.0, .12, q) * -.02 + ease(.14, .3, q) * .026 - ease(.42, .75, q) * .095; g.globalAlpha = .5 + rnd() * .5; g.strokeStyle = rnd() < .3 ? '#4a3c34' : hair; g.lineWidth = 2.1; const y = lo + rnd() * (.12 - lo); g.beginPath(); g.moveTo(x, Y(y)); g.lineTo(x + (rnd() - .5) * 3, Y(y) + 8); g.stroke(); }
    g.globalAlpha = 1;
  });
}
