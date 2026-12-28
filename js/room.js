// 機械室：巻胴・深度計・窓
import * as THREE from '../vendor/three.module.min.js';
import { Kit, lambert, canvasTexture, brick } from './kit.js';
import { TUNING as T } from './tuning.js';
const TAU = Math.PI * 2, R = 1.98; // 巻胴の半径（直径3.96m）

function windowPicture(g, w, h) {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#7fa6b8'); s.addColorStop(.6, '#e9cf9f'); s.addColorStop(1, '#d99a62');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#6d7a70'; g.beginPath(); g.moveTo(0, h * .82);
  g.quadraticCurveTo(w * .25, h * .68, w * .5, h * .8); g.quadraticCurveTo(w * .8, h * .7, w, h * .78); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.strokeStyle = '#33291f'; g.lineCap = 'round';
  const L = (a, b, c, d, t) => { g.lineWidth = t; g.beginPath(); g.moveTo(a * w, b * h); g.lineTo(c * w, d * h); g.stroke(); };
  L(.40, .34, .34, 1, 9); L(.60, .34, .66, 1, 9); L(.60, .36, .9, 1, 8); L(.33, .34, .67, .34, 10);
  for (let i = 0; i < 4; i++) { const y = .34 + i * .165, a = .4 - i * .015, b = .6 + i * .015; L(a, y, b + .015, y + .165, 4); L(b, y, a - .015, y + .165, 4); L(a - .015, y + .165, b + .015, y + .165, 4); }
}

function dialFace(g, w) {
  const c = w / 2; g.translate(c, c);
  const f = g.createRadialGradient(-c * .3, -c * .3, c * .1, 0, 0, c);
  f.addColorStop(0, '#fbf3dc'); f.addColorStop(1, '#e2cfa0');
  g.fillStyle = f; g.beginPath(); g.arc(0, 0, c, 0, TAU); g.fill();
  const tick = (a, r1, r2, t, col) => { g.strokeStyle = col; g.lineWidth = t; g.beginPath(); g.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1); g.lineTo(Math.sin(a) * r2, -Math.cos(a) * r2); g.stroke(); };
  const text = (s, a, r, px, col) => { g.fillStyle = col; g.font = `700 ${px}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, Math.sin(a) * r, -Math.cos(a) * r); };
  // 外側：長い針。1周24m
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; tick(a, 482, i % 6 ? 446 : 424, i % 6 ? 5 : 10, '#201a14'); if (i % 2 === 0 && i) text(i, a, 396, i % 6 ? 46 : 62, '#201a14'); }
  text(0, 0, 396, 50, '#201a14');
  // 内側：短い針。0〜264mを1回で示す
  g.translate(0, 60);
  const A = d => (-140 + d / T.depth * 280) / 360 * TAU, at = a => a - Math.PI / 2;
  g.lineWidth = 4; g.strokeStyle = '#201a14'; g.beginPath(); g.arc(0, 0, 280, at(A(0)), at(A(264))); g.stroke();
  for (let i = 0; i <= 11; i++) tick(A(i * 24), 280, 252, 6, '#201a14');
  for (const d of [0, 72, 192, 264]) text(d, A(d), 206, 46, '#23415a');
  text('m', 0, -170, 38, '#23415a');
}

export function buildRoom() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1c1310');
  scene.fog = new THREE.Fog('#1c1310', 13, 30);
  scene.add(new THREE.HemisphereLight('#ffe9c8', '#3a2620', 1.5));
  const sun = new THREE.DirectionalLight('#ffd9a0', 2.2); sun.position.set(-4, 9, 6); scene.add(sun);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(36, 16), new THREE.MeshLambertMaterial({ map: brick({ mortar: '#6b5146', tones: ['#9a4f36', '#8a432f', '#a65b3f', '#7d3c2b', '#94492f'] }, [18, 8]) }));
  wall.position.set(0, 6, -9); scene.add(wall);

  const k = new Kit(), iron = '#26262a', brass = '#b98a3a';
  k.box(36, .2, 20, '#4a3a30', 0, -.1, 0);
  for (let i = -8; i <= 8; i++) k.box(.04, .02, 20, '#2f241d', i * 1.6, .01, 0);
  // 巻胴の台
  k.box(1.0, 4.2, 3.4, '#71605a', -2.35, 2.1, -5.2).box(1.0, 4.2, 3.4, '#71605a', 2.35, 2.1, -5.2);
  k.box(1.1, .16, 3.6, '#8d7b72', -2.35, 4.24, -5.2).box(1.1, .16, 3.6, '#8d7b72', 2.35, 4.24, -5.2);
  for (const s of [-1, 1]) { k.box(.7, .8, 1, '#3e5145', s * 2.35, 4.6, -5.2); k.cyl(.5, .7, '#3e5145', s * 2.35, 4.95, -5.2, 0, 0, Math.PI / 2, 14); }
  // 窓枠
  for (const x of [0, -8, 8]) {
    const y = 9.1;
    k.box(.18, 3.4, .3, '#d8c6a4', x - 1.7, y, -8.9).box(.18, 3.4, .3, '#d8c6a4', x + 1.7, y, -8.9);
    k.box(3.9, .25, .5, '#cbb894', x, y - 1.7, -8.85).box(3.9, .3, .4, '#cbb894', x, y + 1.75, -8.9);
    k.box(.07, 3.3, .1, '#e6d8ba', x - .57, y, -8.88).box(.07, 3.3, .1, '#e6d8ba', x + .57, y, -8.88).box(3.4, .07, .1, '#e6d8ba', x, y + .1, -8.88);
  }
  // 山の神の棚
  { const X = -4.3, Y = 4.3, Zz = -8.7;
    k.box(1.5, .07, .6, '#a97a4a', X, Y, Zz + .1);
    for (const s of [-1, 1]) k.box(.07, .3, .4, '#7d5433', X + s * .55, Y - .17, Zz);
    k.box(.56, .5, .3, '#d2ab74', X, Y + .3, Zz).box(.2, .36, .02, '#8a5f3b', X, Y + .24, Zz + .16).box(.02, .36, .03, '#d2ab74', X, Y + .24, Zz + .165);
    for (const s of [-1, 1]) k.box(.5, .05, .5, '#7d5433', X + s * .19, Y + .66, Zz + .03, 0, 0, -s * .55);
    k.box(.07, .07, .52, '#5a3b24', X, Y + .8, Zz + .03);
    k.cyl(.035, .95, '#e3d3a0', X, Y + 1.02, Zz + .2, 0, 0, Math.PI / 2, 8);
    for (const x of [-.3, 0, .3]) k.box(.05, .14, .01, '#ffffff', X + x, Y + .92, Zz + .22).box(.05, .12, .01, '#ffffff', X + x + .03, Y + .81, Zz + .225);
    for (const s of [-1, 1]) { k.cyl(.05, .15, '#f2ede0', X + s * .5, Y + .11, Zz + .15); for (let i = 0; i < 6; i++) k.ball(.06, i % 2 ? '#3f7a45' : '#2f6438', X + s * .5 + Math.sin(i * 2.1) * .06, Y + .24 + i * .055, Zz + .15 + Math.cos(i * 2.1) * .04, 1, 1.3, .5); }
    k.cyl(.05, .04, '#f2ede0', X - .16, Y + .06, Zz + .3).cyl(.05, .04, '#f2ede0', X + .16, Y + .06, Zz + .3);
  }
  // 深度計の柱
  k.cyl(.17, 1.75, '#3e5145', 0, .875, 1.3, 0, 0, 0, 14, .12).cyl(.42, .14, '#3e5145', 0, .07, 1.3).cyl(.2, .08, brass, 0, 1.67, 1.3);
  // ベル
  k.box(.08, .08, 1.4, iron, 1.75, 6.6, -3.6); k.ball(.3, '#d6a53f', 1.75, 6.25, -3, 1, 1, .6);
  scene.add(k.mesh());

  const view = new THREE.MeshBasicMaterial({ map: canvasTexture(512, 512, windowPicture), fog: false });
  const wheels = [];
  const wk = new Kit().add(new THREE.TorusGeometry(.27, .035, 5, 20), '#33291f');
  for (let i = 0; i < 4; i++) wk.box(.52, .025, .02, '#33291f', 0, 0, 0, 0, 0, i * Math.PI / 4);
  const wg = wk.geometry(), wm = new THREE.MeshBasicMaterial({ color: '#33291f' });
  for (const x of [0, -8, 8]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), view); p.position.set(x, 9.1, -8.97); scene.add(p);
    const w = new THREE.Mesh(wg, wm); w.position.set(x, 9.95, -8.92); scene.add(w); wheels.push(w);
  }

  // 巻胴。正面から少しひねり、側面の腕も見せる
  const holder = new THREE.Group(); holder.position.set(0, 4.75, -5.2); holder.rotation.y = -.42; scene.add(holder);
  const drum = new THREE.Group(); holder.add(drum);
  const d = new Kit(), half = 1.15, Z = Math.PI / 2;
  d.cyl(R - .1, half * 2, '#1d1d21', 0, 0, 0, 0, 0, Z, 40);
  // 巻かれたロープ（油の光る溝）
  for (let i = 0; i < 17; i++) { const x = -half + .1 + i * (half * 2 - .2) / 16; if (Math.abs(x) < .06) continue; d.add(new THREE.TorusGeometry(R - .09, .058, 5, 40), i % 2 ? '#57534c' : '#6d675c', x, 0, 0, 0, Z, 0); }
  for (const s of [-1, 1]) {
    d.add(new THREE.TorusGeometry(R + .1, .1, 6, 44), '#34343a', s * (half + .08), 0, 0, 0, Z, 0);
    d.add(new THREE.TorusGeometry(R - .12, .07, 5, 40), '#a8782f', s * (half + .13), 0, 0, 0, Z, 0);
    d.cyl(.42, .4, '#34343a', s * (half + .1), 0, 0, 0, 0, Z, 16);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; d.box(.14, R * .95, .2, '#4a4a52', s * (half + .1), Math.cos(a) * R * .5, Math.sin(a) * R * .5, a, 0, 0); }
    // 回転が分かる白い印
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; d.box(.24, .12, .34, '#e8dfc8', s * (half + .08), Math.cos(a) * (R + .12), Math.sin(a) * (R + .12), a, 0, 0); }
  }
  d.box(.06, .05, .5, '#e8dfc8', 0, 0, R - .06, Z, 0, 0);
  drum.add(d.mesh());
  const rope = new Kit();
  const line = (x, y1, z1, y2, z2) => { const dy = y2 - y1, dz = z2 - z1, l = Math.hypot(dy, dz); rope.cyl(.045, l, '#8a8272', x, (y1 + y2) / 2, (z1 + z2) / 2, Math.atan2(dz, dy), 0, 0, 6); };
  line(-.55, R * .97, -.3, 4.2, -4); line(.55, R * .97, -.3, 4.2, -4);
  holder.add(rope.mesh());

  // 深度計
  const dial = new THREE.Group(); dial.position.set(0, 2.55, 1.42); scene.add(dial);
  const rim = new Kit().add(new THREE.TorusGeometry(.86, .075, 10, 48), '#c9973f').cyl(.86, .2, '#6d5020', 0, 0, -.11, Z, 0, 0, 40);
  for (let i = 0; i < 8; i++) rim.ball(.026, '#f0cd7c', Math.sin((i + .5) / 8 * TAU) * .87, Math.cos((i + .5) / 8 * TAU) * .87, .07);
  dial.add(rim.mesh());
  const face = new THREE.Mesh(new THREE.CircleGeometry(.81, 48), new THREE.MeshBasicMaterial({ map: canvasTexture(1024, 1024, dialFace), fog: false }));
  face.position.z = .01; dial.add(face);
  // 赤い印：止める深さ。長い針の目盛りの印と、青い針の終点の印
  const red = new THREE.MeshBasicMaterial({ color: '#b3261e', fog: false }), ink = new THREE.MeshBasicMaterial({ color: '#201a14', fog: false });
  const mark = new THREE.Group(), U = .81 / 512; mark.position.z = .02; dial.add(mark);
  const bar = (w, y1, y2, a, m) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w * U, (y2 - y1) * U), m); b.position.set(Math.sin(a) * (y1 + y2) / 2 * U, Math.cos(a) * (y1 + y2) / 2 * U, 0); b.rotation.z = -a; mark.add(b); };
  for (let i = -8; i <= 8; i++) if (i % 4) bar(3, 460, 482, i / 4 / T.dialTurn * TAU, ink);
  bar(13, 430, 490, 0, red);
  const tri = new THREE.Shape(); tri.moveTo(0, 440 * U); tri.lineTo(-24 * U, 492 * U); tri.lineTo(24 * U, 492 * U); mark.add(new THREE.Mesh(new THREE.ShapeGeometry(tri), red));
  const SMALL = d => (-140 + d / T.depth * 280) / 360 * TAU, LOW = -60 * U; // LOW: 内側の目盛りの中心
  const end = new THREE.Group(); const endBar = new THREE.Mesh(new THREE.PlaneGeometry(16 * U, 62 * U), red); endBar.position.y = 281 * U; end.add(endBar); end.position.set(0, LOW, .016); dial.add(end);
  // オレンジの帯：ブレーキをかけ始める目安
  const band = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#f08a1d', fog: false })); band.position.set(0, LOW, .015); dial.add(band);
  // 青い印：前の運転で、ブレーキをかけ始めた所
  const chalk = new THREE.Group(), tick = new THREE.Shape(); tick.moveTo(0, 300 * U); tick.lineTo(-17 * U, 338 * U); tick.lineTo(17 * U, 338 * U);
  chalk.add(new THREE.Mesh(new THREE.ShapeGeometry(tick), new THREE.MeshBasicMaterial({ color: '#1f6fb5', fog: false }))); chalk.position.set(0, LOW, .017); chalk.visible = false; dial.add(chalk);
  // メーターの上の言葉：「ここからブレーキ」「ここで止まる」。針より下に描き、針は決して隠さない
  const label = (w, h, back) => {
    const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * U, h * U), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, fog: false })); m.renderOrder = 1; m.visible = false; dial.add(m);
    m.write = (text, rtl) => {
      const g = cv.getContext('2d'), lines = text.split('\n'); let px = 128; const font = () => { g.font = `800 ${px}px system-ui,"Hiragino Sans","Noto Sans JP",sans-serif`; }; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.direction = rtl ? 'rtl' : 'ltr';
      font(); while (px > 40 && (Math.max(...lines.map(l => g.measureText(l).width)) > cv.width - 52 || px * 1.2 * lines.length > cv.height - 20)) { px -= 2; font(); }
      const W = Math.max(...lines.map(l => g.measureText(l).width)) + 48, H = Math.min(cv.height, px * 1.2 * lines.length + 26); m.half = [W / 4 * U, H / 4 * U];
      g.fillStyle = back; g.beginPath(); g.roundRect((cv.width - W) / 2, (cv.height - H) / 2, W, H, 26); g.fill();
      g.fillStyle = back === '#b3261e' ? '#fff' : '#241811'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => g.fillText(l, cv.width / 2, cv.height / 2 + (i - (lines.length - 1) / 2) * px * 1.2 + px * .05)); map.needsUpdate = true;
    };
    return m;
  };
  const lBrake = label(320, 190, '#f5a040'), lStop = label(560, 110, '#b3261e');
  let goalAt = T.depth, bandAt = 0;
  function place() {
    if (!lBrake.half) return;
    // ブレーキ：帯のすぐ外側（ブレーキをかけたら消える）。止まる所：赤い印のすぐ外側（画面からはみ出さない位置まで寄せる）
    const [w, h] = lBrake.half, sx = Math.sin(bandAt), sy = Math.cos(bandAt), k = 306 * U + Math.min(w / Math.max(.01, Math.abs(sx)), h / Math.max(.01, Math.abs(sy))); lBrake.position.set(Math.max(w - 1, Math.min(1 - w, sx * k)), LOW + sy * k, .018);
    const a = goalAt / T.dialTurn * TAU, x = Math.sin(a), y = Math.cos(a), [W, H] = lStop.half, lim = .93 - W;
    // 下寄りの時は、右下（左きき設定では左下）のレバーに重ならないよう、メーターの真下に置く
    if (y < -.3) lStop.position.set(Math.sign(x) * Math.min(Math.abs(x), Math.max(0, .3 - W)), -(.9 + H), .018);
    else lStop.position.set(Math.max(-lim, Math.min(lim, x * (.84 + W))), y * (.84 + H), .018);
  }
  const hand = (len, tail, w, col, z) => {
    const s = new THREE.Shape(); s.moveTo(-w, -tail); s.lineTo(w, -tail); s.lineTo(w * .8, len * .6); s.lineTo(0, len); s.lineTo(-w * .8, len * .6);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col, fog: false, transparent: true, depthTest: false })); m.position.z = z; m.renderOrder = z * 100; return m;
  };
  const small = hand(300 * U, .07, .026, '#1f6fb5', .03); small.position.y = LOW; dial.add(small);
  const long = hand(.765, .16, .02, '#16120e', .05); dial.add(long);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(.045, 20), new THREE.MeshBasicMaterial({ color: '#c9973f', fog: false, transparent: true, depthTest: false })); cap.position.z = .06; cap.renderOrder = 6; dial.add(cap);

  const camera = new THREE.PerspectiveCamera(50, 1, .1, 60);
  camera.position.set(0, 2.75, 6.5);
  return {
    scene, camera,
    resize(a) { // 縦長でも深度計の幅が必ず入る
      camera.aspect = a; camera.fov = Math.max(50, 2 * Math.atan(1.03 / a / 5.08) * 180 / Math.PI); camera.updateProjectionMatrix();
    },
    // 止める深さ d と、向き（1 = 下り）。far〜near: ブレーキをかけ始める目安（終点までの残り）
    target(d, way, far = 60, near = 39) { mark.rotation.z = -d / T.dialTurn * TAU; end.rotation.z = -SMALL(d);
      const a = SMALL(d - way * far), b = SMALL(d - way * near), from = Math.min(a, b), to = Math.max(a, b);
      band.geometry.dispose(); band.geometry = new THREE.RingGeometry(250 * U, 298 * U, 24, 1, Math.PI / 2 - to, to - from);
      goalAt = d; bandAt = (a + b) / 2; place();
    },
    words(brake, stop, rtl) { lBrake.write(brake, rtl); lStop.write(stop, rtl); place(); },
    // 言葉を出すかどうか
    say(brake, stop) { lBrake.visible = brake; lStop.visible = stop; },
    chalk(d) { chalk.visible = d !== null; if (d !== null) chalk.rotation.z = -SMALL(d); },
    // 朝の一礼。b: 頭の下がり具合 0〜1、go: 運転台へ向き直る 0〜1
    bow(b, go) {
      const m = (a, c) => a + (c - a) * go;
      camera.position.set(m(-4.3, 0), m(4.75 - b * .45, 2.75), m(-5.1, 6.5));
      camera.rotation.x = m(-b * .75, 0);
    },
    show(depth, shake = 0) {
      const a = depth / R;
      drum.rotation.x = a; wheels.forEach(w => { w.rotation.z = a * .8; });
      long.rotation.z = -depth / T.dialTurn * TAU;
      small.rotation.z = -(-140 + depth / T.depth * 280) / 360 * TAU;
      camera.position.set(0, 2.75 + shake, 6.5); camera.rotation.x = 0;
    },
  };
}
export { lambert };
