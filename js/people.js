// 働く人。顔なじみの6人（名前と癖）と、そのほかの人。実在の人には似せず、すべて架空の顔
import * as THREE from '../vendor/three.module.min.js';
import { Shape, headShape, facePaint, cloth, gloss, noise, ease } from './body.js';
const TAU = Math.PI * 2, hairMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#2c2620', shininess: 14 }), lensMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' });

// o.low: 奥に立つ人用の軽い形。顔の絵を使わず、1つにまとめられる
const made = new Map(); // 同じ人を2つの乗り場に出す時は、形と絵を使い回す
export function buildPerson(...a) {
  const key = JSON.stringify(a), m = made.get(key);
  if (!m) { const p = sculpt(...a); made.set(key, p); return p; }
  const g = m.g.clone(), from = [], to = []; m.g.traverse(q => from.push(q)); g.traverse(q => to.push(q));
  const of = q => to[from.indexOf(q)], arm = q => Object.assign(of(q), { fore: of(q.fore) });
  if (m.g.shadow) g.shadow = of(m.g.shadow);
  return { ...m, g, head: of(m.head), armL: arm(m.armL), armR: arm(m.armR), legs: m.legs.map(l => ({ th: of(l.th), sh: of(l.sh) })) };
}
function sculpt(coat, pants, skin, scarf, o = {}) {
  const g = new THREE.Group(), low = o.low, q = n => low ? Math.max(5, Math.round(n * .5)) : n, wide = o.wide || 1, seed = o.seed || 1;
  const wrinkle = (amp, a, b, k = 0) => (u, v) => amp * (noise(((u % 1) + 1) % 1 * a, v * b + k + seed * 3.7, a) - .5) * 2;

  // 胴：しわの寄った作業着、帯革、腰の電池と水筒
  const body = new Shape(), crease = wrinkle(.0075, 7, 9);
  body.loft([[.785, .186 * wide, .158 * wide], [.82, .179 * wide, .143 * wide], [.885, .16 * wide, .114 * wide], [.95, .162 * wide, .118 * wide], [1.08, .172 * wide, .125 * wide], [1.2, .184, .122, .004], [1.3, .19, .11, .002], [1.36, .168, .094, -.004], [1.4, .108, .078, -.008], [1.425, .07, .064, -.008], [1.43, .05, .05, -.008]], q(30), q(26), coat, { fold: (u, v) => crease(u, v) * (1 - ease(.8, .95, v)), flat: .88 });
  body.blob(0, .83, 0, .148 * wide, .11, .104 * wide, pants, { nu: q(14), nv: q(8) });
  body.skin().loft([[1.36, .062, .06, -.008], [1.42, .054, .056, -.004], [1.51, .052, .056, .002]], q(14), q(4), skin, { flat: 1 }).skin(false);
  const B = .114 * wide;
  body.loft([[.885, .164 * wide, .118 * wide], [.905, .168 * wide, .122 * wide], [.925, .164 * wide, .119 * wide]], q(24), 3, '#33241a');
  if (!low) {
    body.box(.05, .042, .01, '#a89766', 0, .905, B + .012).box(.034, .026, .012, '#33241a', 0, .905, B + .013);
    body.box(.026, .44, .006, coat, 0, 1.13, .1245 * Math.max(1, wide * .97));
    for (let i = 0; i < 4; i++) body.cyl(.0075, .006, '#2a2420', 0, .98 + i * .1, .1295 * Math.max(1, wide * .98), Math.PI / 2, 0, 0, 10);
    const dark = '#' + new THREE.Color(coat).multiplyScalar(.72).getHexString();
    for (const m of [-1, 1]) body.box(.082, .092, .012, coat, m * .087, 1.175, .1115 * Math.max(1, wide * .96), -.02, m * .36, 0).box(.086, .03, .016, dark, m * .087, 1.215, .1125 * Math.max(1, wide * .96), -.02, m * .36, 0);
    // えり
    for (const m of [-1, 1]) body.tube([[m * .058, 1.44, -.035], [m * .07, 1.425, .025], [m * .05, 1.385, .08], [m * .018, 1.352, .108]], v => .017 * (1 - .4 * v), 8, 10, dark, { wide: .5 });
  }
  body.box(.09, .13, .05, '#26241f', .115 * wide, .87, -B + .012, 0, -.5, 0).cyl(.045, .12, '#6d6a5c', -.135 * wide, .86, -B * .72);
  // 首の手ぬぐい
  const tw = (u, v) => .006 * (noise(u * 6, v * 22, 6) - .5) * 2;
  body.tube([[0, 1.445, -.068], [.072, 1.432, -.02], [.06, 1.405, .06], [0, 1.383, .098], [-.06, 1.405, .06], [-.072, 1.432, -.02]], .018, q(10), q(30), scarf, { closed: true, ref: new THREE.Vector3(0, 1, .1), wide: .8, bump: tw, paint: (u, v) => .82 + noise(u * 6, v * 22, 6) * .3 });
  const end = o.towel ? .27 : .12;
  for (const m of [-1, 1]) body.tube([[m * .012, 1.39, .108], [m * .024, 1.35, .125], [m * .032, 1.37 - end, .137 * Math.max(1, wide * .97)]], v => .007, q(8), q(10), scarf, { wide: 3.4 + (o.towel ? 1 : 0), ref: new THREE.Vector3(0, 0, 1), paint: (u, v) => .8 + noise(u * 9, v * 5, 9) * .28 - (o.towel && v > .84 && v < .92 ? .4 : 0) });
  g.add(body.mesh(cloth));

  // 頭と帽子
  const head = new THREE.Group(); head.position.set(0, 1.546, .012); g.add(head);
  const F = headShape(o), hat = o.hat || '#6a675a', bits = new Shape(), cap = new Shape(), strap = new Shape(), face = new Shape();
  if (o.head) head.scale.set(...o.head);
  const shade = (u, v, p) => p.z > .02 ? 1 - .8 * Math.exp(-(((Math.abs(p.x) - .031) / .013) ** 2) - ((p.y - .009) / .0085) ** 2) - .35 * Math.exp(-((p.x / .02) ** 2) - ((p.y + .0615) / .005) ** 2) : p.y > -.03 ? .22 : .8;
  if (low) face.grid(32, 24, F, skin, shade); else face.grid(46, 36, F, '#ffffff', null, (u, v, p) => [u, (p.y + .13) / .26]);
  head.add(face.mesh(low ? cloth : new THREE.MeshPhongMaterial({ map: facePaint({ skin, ...o }), specular: '#33241c', shininess: 16 })));
  if (!low) for (const m of [-1, 1]) {
    const x = m * .0315, y = .008, z = F(.5 + .5 * Math.sin(m * .17), .5 + .0215).z - .009, S = (r, a, b) => new THREE.SphereGeometry(r, 16, 6, 0, TAU, a, b);
    bits.blob(x, y, z, .0132, .0132, .0132, '#d8cfc2', { nu: 16, nv: 12 });
    bits.blob(x - m * .0005, y - .0004, z + .0095, .0058, .0058, .0044, '#2e1a10', { nu: 14, nv: 8 }).blob(x - m * .0005, y - .0004, z + .0119, .0027, .0027, .0024, '#050403', { nu: 10, nv: 6 });
    bits.blob(x + .002, y + .0022, z + .014, .0009, .0009, .0006, '#ffffff', { nu: 6, nv: 4 });
    const lid = '#' + new THREE.Color(skin).multiplyScalar(.78).getHexString(), droop = o.droop || 0;
    bits.geo(S(.0145, 0, 1.08 + droop), lid, x, y, z, .2, 0, m * -.1).geo(S(.01465, 1.04 + droop, .08), '#1a100c', x, y, z, .2, 0, m * -.1);
    bits.geo(S(.0143, 0, .98), lid, x, y, z, Math.PI - .12, 0, 0);
    // 耳
    bits.tube([[m * .071, .018, -.008], [m * .0815, .024, -.02], [m * .085, .006, -.024], [m * .079, -.016, -.014], [m * .071, -.026, -.004]], v => .0052 - .001 * v, 8, 14, skin, { ref: new THREE.Vector3(1, 0, 0) }).blob(m * .0745, -.001, -.011, .0045, .019, .012, lid, { nu: 10, nv: 8 });
    if (o.glasses) bits.geo(new THREE.TorusGeometry(.0205, .0016, 6, 24), '#15110f', x * 1.03, .004, .094).tube([[m * .053, .006, .092], [m * .076, .01, .045], [m * .08, .012, -.015]], .0016, 6, 8, '#15110f').tube([[0, .009, .1025], [m * .0115, .006, .095]], .0015, 6, 4, '#15110f', { ref: new THREE.Vector3(0, 1, 0) });
  }
  if (o.hairUp) bits.blob(0, -.03, -.082, .06, .062, .038, '#1c1512', { nu: 18, nv: 12, paint: (u, v) => .7 + noise(u * 40, v * 2, 40) * .9 }).blob(0, -.085, -.088, .036, .034, .034, '#1c1512', { nu: 16, nv: 10, paint: (u, v) => .7 + noise(u * 30, v * 2, 30) * .9 });
  const cover = new THREE.Group(); head.add(cover); // 帽子は、休む時に脱げるように分ける
  // 保安帽：つば、中央のうね、あごひも、灯とコード
  const hy = .05;
  cap.grid(q(32), q(12), (u, v) => {
    const a = u * TAU, t = v * Math.PI / 2, r = Math.cos(t) ** .8, x = Math.sin(a) * r, z = Math.cos(a) * r;
    return new THREE.Vector3(x * .093, hy + Math.sin(t) * .083 + .007 * Math.exp(-((x / .16) ** 2)) * Math.min(1, v * 3) + .003 * Math.exp(-(((Math.abs(x) - .42) / .1) ** 2)) * Math.min(1, v * 3), z * .115 - .004);
  }, hat, (u, v) => .82 + noise(u * 12, v * 7, 12) * .28);
  cap.grid(q(32), 6, (u, v) => { // つば。前が長い
    const a = u * TAU, k = v < .5 ? 1 - v * 2 : v * 2 - 1, front = Math.max(0, Math.cos(a)) ** 2, out = .09 + k * (.011 + front * .016);
    return new THREE.Vector3(Math.sin(a) * out, hy + .004 - k * (.007 + front * .006) + (v < .5 ? -.003 : .002) * (1 - k * .6), Math.cos(a) * (out + .023) - .004);
  }, hat, () => .85);
  if (!low) {
    for (const m of [-1, 1]) strap.tube([[m * .083, .05, .012], [m * .0785, -.02, .016], [m * .061, -.072, .024], [m * .03, -.108, .038], [0, -.1195, .044]], .0026, 6, 16, '#2b2620', { wide: 2.2, ref: new THREE.Vector3(m, -.3, 0) });
    cap.box(.032, .036, .012, '#2a2a28', 0, .087, .11, -.25, 0, 0);
    strap.tube([[.01, .102, .11], [.026, .13, .06], [.024, .1385, 0], [.016, .115, -.08], [.012, .05, -.126], [.012, -.02, -.128], [.02, -.1, -.115]], .0032, 6, 26, '#171513', { ref: new THREE.Vector3(1, 0, 0) });
  }
  cap.cyl(.024, .03, '#3a3936', 0, .089, .124, Math.PI / 2 - .1, 0, 0, low ? 8 : 22).cyl(.0262, .007, '#a3946c', 0, .0875, .139, Math.PI / 2 - .1, 0, 0, low ? 8 : 22);
  if (low) cap.cyl(.021, .003, '#fff6cf', 0, .087, .1435, Math.PI / 2 - .1, 0, 0, 8);
  else { const lens = new THREE.Mesh(new THREE.CircleGeometry(.0215, 20), lensMat); lens.position.set(0, .0872, .1432); lens.rotation.x = -.1; cover.add(lens); }
  cover.add(cap.mesh(gloss)); const cord = low ? null : strap.mesh(gloss); if (cord) head.add(cord);
  // 帽子を脱いだ時の髪。生えぎわから後ろへ流す
  let hair = null;
  if (o.style) {
    const { line = .07, thick = .01, sweep = 0, thin = 0, bun, side = 0 } = o.style, sh = new Shape();
    sh.grid(72, 22, (u, v) => {
      const a = (u - .5) * TAU, k = Math.abs(a), low = line + (noise(u * 70, 3) - .5) * .009 * (k < 1.2 ? 1 : 0) + thin * .012 * Math.cos(a * 3) * (k < 1 ? 1 : 0) - ease(.75, 1.25, k) * (line - .018 + side) - ease(1.75, 2.4, k) * .085;
      const y = low + (.1179 - low) * (1 - (1 - v) ** 1.6), p = F(.5 + .5 * Math.sin(a / 2), Math.acos(-y / .118) / Math.PI);
      const lock = noise(u * 34 + v * 3 * sweep, v * 2.5, 1e6), d = thick * ease(0, .22, v) * (.72 + lock * .56) * (1 - thin * .5 * ease(.4, .9, v)) + .0012, q = Math.hypot(p.x / .0765, p.y / .118, p.z / .1) || 1;
      return new THREE.Vector3(p.x + p.x / .0765 / q * d + sweep * .006 * v, p.y + p.y / .118 / q * d, p.z + p.z / .1 / q * d);
    }, o.hair || '#1b1512', (u, v) => .55 + noise(u * 120 + v * 9 * sweep, v * 3, 1e6) * .95);
    if (bun) sh.blob(0, .108, -.082, .04, .036, .04, o.hair, { nu: 24, nv: 14, paint: (u, v) => .5 + noise(u * 50 + v * 8, v * 3, 50) });
    hair = sh.mesh(hairMat); hair.visible = false; head.add(hair);
  }
  head.add(bits.mesh(gloss));

  // 腕：ひじで曲がる。手は指まで作る
  const arm = (m, held) => {
    const up = new Shape(), f1 = wrinkle(.0075, 5, 7, 3), f2 = wrinkle(.0085, 5, 8, 3);
    up.loft([[-.315, .02, .02], [-.305, .043, .045], [-.27, .048, .05], [-.15, .052, .055], [-.05, .057, .065], [0, .052, .062], [.028, .036, .046], [.04, .014, .02], [.042, .002, .002]], q(16), q(18), coat, { fold: (u, v) => f1(u, v) * ease(0, .1, v) * (1 - ease(.85, .97, v)), flat: 1 });
    const A = up.mesh(cloth), fo = new Shape();
    fo.loft([[-.235, .03, .034], [-.232, .038, .041], [-.2, .037, .04], [-.1, .043, .046], [-.02, .047, .049], [.02, .042, .044], [.04, .015, .015]], q(16), q(16), coat, { fold: (u, v) => f2(u, v) * ease(0, .15, v) * (1 - ease(.9, 1, v)), flat: 1 });
    const palm = (u, v, p) => .92 + noise(u * 8, v * 8, 8) * .14;
    fo.skin().loft([[-.325, .008, .026], [-.318, .0135, .037], [-.285, .0165, .041], [-.25, .0175, .034], [-.225, .021, .026]], q(12), q(8), skin, { paint: palm, flat: .9 });
    if (low) fo.loft([[-.395, .008, .018], [-.37, .012, .032], [-.32, .012, .036]], 6, 3, skin);
    else {
      const curl = held ? 1.6 : .8;
      for (let i = 0; i < 4; i++) { const z = .0275 - i * .0183, L = [.95, 1.05, 1, .8][i]; fo.tube([[0, -.315, z], [-m * .004 * curl, -.315 - .03 * L, z * 1.03], [-m * .013 * curl, -.315 - .054 * L, z], [-m * .025 * curl, -.315 - .07 * L, z * .96]], v => v > .93 ? .004 : .0092 - v * .0022, 8, 10, skin, { ref: new THREE.Vector3(1, 0, 0), paint: (u, v) => .93 - .12 * Math.exp(-(((v - .42) / .04) ** 2)) }); }
      fo.tube([[-m * .002, -.25, .028], [-m * .008, -.275, .05], [-m * .015, -.305, .056], [-m * .018, -.325, .05]], v => v > .93 ? .005 : .0125 - v * .0035, 8, 10, skin, { ref: new THREE.Vector3(1, 0, 0) });
    }
    if (held === 'lunch') fo.blob(0, -.475, 0, .062, .062, .095, '#6d3a5f', { nu: 20, nv: 14, flat: .7, paint: (u, v) => .75 + noise(u * 10, v * 6, 10) * .45 }).tube([[0, -.425, -.05], [0, -.385, -.02], [0, -.385, .02], [0, -.425, .05]], .011, 8, 12, '#8a4c79', { ref: new THREE.Vector3(1, 0, 0) });
    if (held === 'lamp') fo.cyl(.042, .055, '#8d7238', 0, -.545, 0).cyl(.038, .06, '#fff0b8', 0, -.488, 0).cyl(.044, .022, '#8d7238', 0, -.447, 0).tube([[0, -.44, -.04], [0, -.39, -.028], [0, -.385, .028], [0, -.44, .04]], .003, 6, 12, '#4a4030', { ref: new THREE.Vector3(1, 0, 0) });
    const fore = fo.mesh(cloth); fore.position.y = -.285; fore.rotation.x = -.28; A.add(fore); A.fore = fore; A.rotation.z = m * .06; A.position.set(m * .178 * (1 + (wide - 1) * .3), 1.342, -.004); g.add(A); return A;
  };
  const armL = arm(-1, o.held), armR = arm(1);

  // 脚：ズボン、脚絆、編み上げ靴
  const legs = [-1, 1].map(m => {
    const f1 = wrinkle(.008, 6, 8, 2), t = new Shape().loft([[-.455, .02, .02], [-.44, .056, .06], [-.4, .062, .067], [-.25, .069, .077], [-.08, .077 * wide, .086 * wide], [-.01, .062, .072], [.03, .03, .04], [.035, .01, .02]], q(18), q(18), pants, { fold: (u, v) => f1(u, v) * ease(0, .12, v), flat: 1 });
    const th = t.mesh(cloth), k = new Shape(), wrap = v => ((v * 7) % 1);
    k.loft([[-.345, .044, .05, -.004], [-.27, .043, .05, -.006], [-.16, .053, .062, -.008], [-.06, .055, .06], [-.02, .056, .06], [.03, .05, .055], [.05, .01, .01]], q(16), q(28), '#7d7560', { flat: 1, fold: (u, v) => v < .8 ? .0035 * (wrap(v + Math.sin(u * TAU) * .02) - .5) : 0, paint: (u, v) => v > .8 ? new THREE.Color(pants) : .72 + wrap(v + Math.sin(u * TAU) * .02) * .4 });
    k.skin().loft([[-.4, .046, .06, -.012], [-.34, .046, .055, -.008], [-.3, .049, .055, -.006], [-.29, .044, .05, -.006]], q(14), 5, '#1d1916', { flat: .9 });
    k.blob(0, -.382, .045, .049, .046, .128, '#1d1916', { nu: q(18), nv: q(12), flat: .8, floor: -.406, paint: (u, v) => .9 + noise(u * 9, v * 6, 9) * .7 }).blob(0, -.408, .043, .053, .012, .133, '#0f0d0c', { nu: q(16), nv: 6, flat: .6 });
    if (!low) for (let i = 0; i < 4; i++) k.box(.045 - i * .003, .004, .006, '#8a7d66', 0, -.343 + i * .014, .072 - i * .009, -.6, 0, i % 2 ? .12 : -.12);
    const sh = k.mesh(cloth); sh.position.y = -.42; th.add(sh); th.position.set(m * .092 * (1 + (wide - 1) * .4), .84, 0); g.add(th);
    return { th, sh };
  });
  // 足もとの影
  if (!low) { const s = new THREE.Mesh(blotGeo, blotMat); s.position.y = .006; s.rotation.x = -Math.PI / 2; g.add(s); g.shadow = s; }
  const h = o.tall || 1; g.scale.setScalar(h);
  return { g, head, cover, cord, hair, armL, armR, legs, who: o.who || '', height: h };
}
const blotGeo = new THREE.PlaneGeometry(.72, .72), blotMat = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  r.addColorStop(0, '#000000b0'); r.addColorStop(.45, '#00000060'); r.addColorStop(1, '#00000000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
})();

const S = '#d6a888', S2 = '#c4926f';
export function familiarFaces() {
  const list = [
    buildPerson('#54636f', '#343c44', S2, '#e4dccb', { who: 'gen', moustache: '#a8a296', brow: '#8e887c', hair: '#8b867c', towel: true, age: 1, beard: .6, jaw: 1.2, nose: 1.25, droop: .1, smile: .5, head: [1.03, 1.03, 1.02], style: { line: .088, thick: .006, thin: 1 }, seed: 2 }), // 先に降りて手を貸す
    buildPerson('#8c5a4e', '#463f3c', S, '#dcc692', { who: 'hana', hair: '#2a1d16', hairUp: true, age: .1, beard: 0, jaw: .95, cheek: .7, nose: .82, lip: '#a85648', soot: .2, smile: 1, droop: .06, head: [.93, .94, .95], style: { line: .068, thick: .016, sweep: .6, bun: true, side: .03 }, tall: .95, wide: .92, seed: 3 }),    // 手を振る
    buildPerson('#777059', '#453e31', S2, '#5f7a5e', { who: 'goro', wide: 1.2, age: .5, beard: 1, jaw: 1.8, nose: 1.3, cheek: 2, droop: .16, smile: .3, head: [1.12, .97, 1.05], seed: 5 }),                                             // あくびと伸び
    buildPerson('#58685a', '#363c37', S, '#c2ad78', { who: 'tsune', tall: 1.07, wide: .96, age: .25, beard: .35, jaw: .85, nose: 1.2, cheek: .6, droop: .08, smile: .8, head: [.94, 1.07, .98], seed: 7 }),                                           // 頭を下げてくぐる
    buildPerson('#9a8156', '#4a443c', S, '#e4dccb', { who: 'masa', held: 'lunch', tall: .95, age: .1, beard: .1, jaw: .95, nose: .85, soot: .4, droop: .02, smile: .4, head: [.98, .95, .97], style: { line: .052, thick: .017, sweep: 1 }, seed: 11 }),                                // 早足
    buildPerson('#635b68', '#38343b', S2, '#c5cdbd', { who: 'shige', held: 'lamp', glasses: true, hair: '#5d5750', brow: '#4e4842', age: .75, beard: .4, jaw: .8, nose: 1.1, cheek: .5, droop: .2, head: [.95, 1.03, .98], seed: 13 }),    // 足もとを確かめる
  ];
  list.forEach(p => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    p.tex = new THREE.CanvasTexture(cv); p.tex.colorSpace = THREE.SRGBColorSpace;
    p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: p.tex, transparent: true, depthWrite: false }));
    p.tag.scale.set(.62 / p.g.scale.x, .155 / p.height, 1); p.tag.position.y = 1.82; p.g.add(p.tag);
  });
  return list;
}
export function nameTags(list, names) {
  list.forEach((p, i) => {
    const cv = p.tex.image, g = cv.getContext('2d'); g.clearRect(0, 0, 256, 64);
    g.font = '700 40px system-ui,"Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(names[i]).width + 32;
    g.fillStyle = '#241811d8'; g.fillRect(128 - w / 2, 4, w, 56); g.fillStyle = '#f3e6c8'; g.fillText(names[i], 128, 34); p.tex.needsUpdate = true;
  });
}
