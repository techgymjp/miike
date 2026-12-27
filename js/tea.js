// 交代の時間：上がってきた6人が、ランプの下で、思い思いの姿勢でお茶を飲む
import * as THREE from '../vendor/three.module.min.js';
import { Kit, canvasTexture } from './kit.js';
import { noise, ease, Shape, cloth } from './body.js';
import { hand, foot } from './limb.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// 古い板：木目、節、継ぎ目のすき間
const planks = (tones, rows, ry) => canvasTexture(256, 256, (g, w, h) => {
  const d = g.createImageData(w, h), c = tones.map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = x / w * rows, k = Math.floor(p), f = p - k, wob = noise(y / 45, k * 7) * 5, grain = noise(f * 13 + wob + k * 31, y / 75 + k * 9), fine = noise(x * 1.4, y / 19 + k * 5);
    const edge = Math.min(f, 1 - f) * w / rows, l = (.72 + grain * .34 + fine * .2) * (edge < .8 ? .25 : edge < 2 ? .8 : 1) * (.9 + noise(x / 35, y / 35) * .2), t = c[k % c.length], i = (y * w + x) * 4;
    for (let n = 0; n < 3; n++) d.data[i + n] = t[n] * l; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
}, ry);
// 位置は [横, 座る高さ, 前後]。向き turn、前かがみ lean、かしげ roll、足の開き apart と前後 step。
// cup: 湯呑みの場所、left: 左手の場所（腰から見て）。both: 両手で持つ。look: 顔の [上下, 左右, かしげ]
const FLOOR = 0, STEP = .355;
const SEATS = [
  { at: [.7, .47, .5], turn: -.42, lean: .5, apart: .17, step: .4, cup: [.0, .2, .5], both: true, look: [-.34, .3, .05], sip: .1 },                       // ゲン：ひざにひじを置き、身を乗り出す
  { at: [1.0, .82, -.45], turn: -.75, lean: .06, roll: -.04, apart: .06, step: .36, cup: [.1, .17, .31], left: [-.2, .4, .34], wave: 1, look: [.02, -.12, -.1], sip: .55 }, // ハナ：となりのツネに身ぶりで話す
  { at: [-.1, .47, .46], turn: .1, lean: -.13, roll: .03, apart: .25, step: .5, cup: [.2, .16, .27], left: [-.2, .125, .27], flat: true, look: [.12, .1, .06], sip: .8 },   // ゴロー：足を投げ出し、ふんぞり返る
  { at: [.3, .82, -.45], turn: .5, lean: .27, apart: .13, step: .4, cup: [.05, .22, .4], both: true, look: [-.12, .35, .1], sip: .3 },                     // ツネ：背を丸め、ハナの話を聞く
  { at: [-.84, .47, .5], turn: .42, lean: .1, roll: -.03, apart: .12, step: .36, cup: [.1, .3, .36], left: [-.27, .2, .1], look: [.0, .1, 0], sip: 0, thirsty: 1 },       // マサ：弁当の包みを脇に、ぐいと飲む
  { at: [-.5, .82, -.45], turn: .12, lean: .2, apart: .1, step: .38, cup: [.05, .3, .33], left: [-.27, -.04, .05], hang: true, look: [.42, -.05, 0], blow: 1, sip: .45 }, // シゲ：湯呑みをのぞき、冷ます
];
const HATS = { 0: [1.04, .47, .6, .5], 1: [1.36, .82, -.42, -.4], 4: [-.5, .47, .62, -.5] }; // 脱いで置いた帽子

export function buildTea() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#120a06'); scene.fog = new THREE.Fog('#120a06', 4.2, 9);
  scene.add(new THREE.HemisphereLight('#e8c9a0', '#3a2416', .62));
  // 天井から下げたランプ。影はこの明かりだけで作る
  const key = new THREE.SpotLight('#ffd29a', 46, 9, .72, .55, 1.7); key.position.set(-1.35, 2.75, 2.7); key.target.position.set(.05, .8, -.1); scene.add(key, key.target);
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 1; key.shadow.camera.far = 6; key.shadow.normalBias = .018; key.shadow.bias = -.0012; key.shadow.radius = 3;
  const glow = new THREE.PointLight('#ff9c4a', 3.4, 4, 1.7); glow.position.set(-.12, 2.02, -.55); scene.add(glow);
  const dusk = new THREE.DirectionalLight('#7f9cc4', .5); dusk.position.set(4, 2.5, 1.5); scene.add(dusk);

  const board = planks(['#6f5843', '#625040', '#786049', '#594738', '#6b5747'], 6, [5, 1.6]), under = board.clone(); under.repeat.set(4.4, 2);
  const plane = (w, h, map, color, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, color })); m.position.set(x, y, z); m.rotation.x = rx; m.receiveShadow = true; scene.add(m); };
  plane(9, 4.5, board, '#ffffff', 0, 2.25, -1.25);
  plane(9, 6, under, '#c4b0a0', 0, 0, 1.75, -Math.PI / 2);
  const k = new Kit(), wood = '#8d6440', dark = '#5a3d27';
  k.box(9, .15, .1, dark, 0, 2.5, -1.18).box(9, .1, .06, dark, 0, 1.02, -1.21);
  k.box(3.5, .06, .4, wood, .1, .44, .5).box(3.5, .012, .41, '#a77c50', .1, .468, .5);
  k.box(2.42, .06, .4, wood, .58, .79, -.45).box(2.42, .012, .41, '#a77c50', .58, .818, -.45).box(3.4, .045, .34, dark, .1, .3325, -.06);
  for (const x of [-1.45, 1.6]) k.box(.09, .42, .34, dark, x, .21, .5);
  for (const x of [-.5, 1.6]) k.box(.09, .78, .34, dark, x, .39, -.45);
  // 掛けくぎの手ぬぐいと上着
  const hung = new Shape();
  for (const [x, c, w, h] of [[-1.42, '#cfc6b0', .11, .5], [-1.05, '#56636b', .17, .7], [1.42, '#7a6a4e', .17, .66]]) {
    k.box(.03, .03, .1, '#2a211a', x, 1.99, -1.17);
    hung.grid(40, 16, (u, v) => { const a = u * Math.PI * 2, y = 1 - v, f = ease(0, .3, y), d = Math.sin(a * 5 + y * 2 + x * 9) * .014 * f; return V(x + Math.sin(a) * (w * (.22 + .78 * f ** .6) + d), 2 - y * h * (1 + Math.sin(a * 3) * .02), -1.17 + Math.cos(a) * (.035 + .03 * f + d)); }, c, (u, v) => .72 + .3 * Math.sin(u * Math.PI * 10 + (1 - v) * 2 + x * 9) * ease(0, .3, 1 - v) + noise(u * 9, v * 6, 9) * .2);
  }
  const wear = hung.mesh(cloth); wear.receiveShadow = true; scene.add(wear);
  // ランプのかさと、やかんの置かれた木箱
  k.cyl(.006, 1, '#15110e', -.12, 2.7, -.55).cyl(.15, .1, '#39443d', -.12, 2.2, -.55, 0, 0, 0, 20, .035).cyl(.035, .06, '#2a2a28', -.12, 2.27, -.55);
  k.box(.4, .3, .3, '#6d4d32', -1.5, .15, 1.0).ball(.12, '#4b5049', -1.42, .4, 1.0, 1.1, .85, 1.1).cyl(.045, .03, '#2f3531', -1.42, .505, 1.0).cyl(.02, .15, '#4b5049', -1.28, .43, 1.02, 0, 0, -.9, 8, .015);
  const set = k.mesh(); set.castShadow = set.receiveShadow = true; scene.add(set);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff0c0', fog: false })); bulb.position.set(-.12, 2.14, -.55); scene.add(bulb);
  const soft = (stops, w = 64) => canvasTexture(w, w, g => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([a, c]) => r.addColorStop(a, c)); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft([[0, '#ffcf82b0'], [.25, '#ffb05a48'], [1, '#ff903000']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(1.5); halo.position.copy(bulb.position); scene.add(halo);

  // 湯呑みと湯気
  const pts = [[.0, -.043], [.03, -.043], [.034, -.036], [.038, 0], [.04, .043], [.0365, .043], [.034, .03], [0, .03]].map(p => new THREE.Vector2(...p));
  const cg = new THREE.LatheGeometry(pts, 24), cc = [], q = cg.attributes.position, tint = new THREE.Color();
  for (let i = 0; i < q.count; i++) { const y = q.getY(i), r = Math.hypot(q.getX(i), q.getZ(i)); tint.set(y > .02 && r < .035 ? '#7d8a35' : y > .012 && y < .05 && r > .039 ? '#46657c' : '#d9d0ba'); cc.push(tint.r, tint.g, tint.b); }
  cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const cm = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#777', shininess: 60 });
  const cups = SEATS.map(() => { const m = new THREE.Mesh(cg, cm); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const puff = canvasTexture(64, 128, g => { const d = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const c = 32 + Math.sin(y / 17) * 9, s = 5 + (128 - y) * .09, i = (y * 64 + x) * 4; d.data.fill(255, i, i + 3); d.data[i + 3] = 235 * Math.exp(-(((x - c) / s) ** 2)) * ease(0, 45, y) * ease(128, 96, y) * (.45 + noise(x / 9, y / 13) * .75); } g.putImageData(d, 0, 0); });
  const steam = SEATS.flatMap((_, i) => [0, 1].map(j => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#ffe9cf', transparent: true, depthWrite: false })); s.of = i; s.k = j / 2; scene.add(s); return s; }));

  const camera = new THREE.PerspectiveCamera(36, 1, .1, 40);
  let cast = [], speaker = 0;
  const turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), e = new THREE.Euler(), hip = V(), tmp = V(), cup = V(), mouth = V(), right = V();
  return {
    scene, camera,
    set shadows(on) { key.castShadow = on; },
    resize(a) {
      const d = Math.max(3.5, 1.3 / a / Math.tan(18 * Math.PI / 180) + .3);
      camera.aspect = a; camera.position.set(.1, 1.52, d); camera.lookAt(.05, 1.14, 0); camera.updateProjectionMatrix();
    },
    seat(people, who) {
      cast = people; speaker = who;
      people.forEach((p, i) => {
        scene.add(p.g); p.g.visible = true; p.g.shadow.visible = false; p.tag.visible = true; const n = SEATS[i].at[2] > 0 ? .46 : .58; p.tag.scale.set(n / p.g.scale.x, n / 4 / p.height, 1); p.tag.position.y = HATS[i] ? 1.745 : 1.8;
        p.g.traverse(m => { if (m.isMesh && m !== p.g.shadow) m.castShadow = m.receiveShadow = true; });
        const h = HATS[i]; if (h) { scene.add(p.cover); p.cover.position.set(h[0], h[1] - .044, h[2]); p.cover.rotation.set(0, h[3], 0); p.cord.visible = false; p.hair.visible = true; }
      });
      this.update(0);
    },
    update(t) {
      cast.forEach((p, i) => {
        const s = SEATS[i], H = p.height, talk = i === speaker, [x, seat, z] = s.at, own = (a, out) => out.set(a[0], a[1], a[2]).applyQuaternion(turn).add(hip);
        const c = (t / (s.thirsty ? 6.5 : 9) + s.sip) % 1, up = talk ? 0 : ease(.42, .56, c) * (1 - ease(.74, .88, c)), breath = Math.sin(t * 1.5 + i * 1.7);
        turn.setFromEuler(e.set(0, s.turn, 0)); hip.set(x, seat + .035 * H, z);
        tilt.setFromEuler(e.set(s.lean * (1 - up * .35) + breath * .008 + (talk ? Math.sin(t * 1.9) * .018 : 0), 0, (s.roll || 0) + Math.sin(t * .37 + i) * .012));
        p.g.quaternion.copy(turn).multiply(tilt); p.g.position.copy(hip).sub(tmp.set(0, .8 * H, 0).applyQuaternion(p.g.quaternion));
        // 顔：話す人は手前を向いてうなずき、飲む人は少しあおる
        const [lx, ly, lz] = s.look, nod = talk ? Math.max(0, Math.sin(t * 2.6)) * .07 : 0;
        p.head.rotation.set(talk ? -s.lean * .95 - (s.at[2] > 0 ? .16 : 0) + nod : lx * (1 - up) - up * (.16 + s.lean * .5) + Math.sin(t * .8 + i) * .02, talk ? -s.turn * .8 + Math.sin(t * .9) * .08 : ly + Math.sin(t * .45 + i * 2) * .07 * (1 - up), lz + (talk ? Math.sin(t * 1.3) * .03 : 0));
        p.g.updateMatrixWorld(true);
        const base = seat > .6 ? STEP : FLOOR;
        p.legs.forEach((l, j) => { const m = j ? 1 : -1; tmp.set(m * s.apart, 0, s.step + (j ? .05 : -.02)).applyQuaternion(turn); foot(l, tmp.set(tmp.x + x, base + .004, tmp.z + z), 1, [m * (.12 + s.apart), .5, 1]); });
        // 湯呑み：ひざの上から口もとへ
        own(s.cup, cup); if (s.blow) cup.y += Math.sin(t * .7) * .008;
        mouth.set(0, -.088, .158).applyMatrix4(p.head.matrixWorld); cup.lerp(mouth, up);
        cups[i].position.copy(cup); cups[i].rotation.set(-up * .75, s.turn, 0, 'YXZ');
        right.set(1, 0, 0).applyQuaternion(turn); if (up) right.lerp(tmp.set(1, 0, 0).transformDirection(p.head.matrixWorld), up).normalize();
        hand(p.armR, tmp.copy(cup).addScaledVector(right, .052), 1, [.55, -1, -.35], [0, 1, .2]);
        if (s.both) hand(p.armL, tmp.copy(cup).addScaledVector(right, -.052), 1, [-.55, -1, -.35], [0, 1, .2]);
        else {
          own(s.left, tmp); if (s.wave) { tmp.y += Math.sin(t * 2.3) * .045 * (1 - up); tmp.addScaledVector(right, Math.sin(t * 1.6) * .05); }
          hand(p.armL, tmp, 1, s.hang ? [-.3, 0, -1] : [-.8, -.4, -.6], s.flat ? [1, .1, 0] : s.wave ? [-.5, 1, 0] : [.2, .3, 1]);
        }
      });
      steam.forEach(s => {
        const c = cups[s.of], k = (t * .28 + s.k + s.of * .31) % 1; s.position.set(c.position.x + Math.sin(t * .6 + s.of) * .012 * k, c.position.y + .06 + k * .11, c.position.z);
        s.scale.set(.07 + k * .07, .15 + k * .12, 1); s.material.opacity = .5 * Math.sin(k * Math.PI);
      });
      halo.material.opacity = .92 + Math.sin(t * 7.3) * .02 + Math.sin(t * 2.1) * .03;
    },
    // 次の日のために、姿勢と帽子を戻す
    leave() {
      cast.forEach(p => {
        p.g.shadow.visible = true; p.cord.visible = true; p.tag.scale.set(.62 / p.g.scale.x, .155 / p.height, 1); p.tag.position.y = 1.82; if (p.hair) p.hair.visible = false; p.head.add(p.cover); p.cover.position.set(0, 0, 0); p.cover.rotation.set(0, 0, 0);
        for (const m of [p.g, p.head, p.armL, p.armR, p.armL.fore, p.armR.fore, ...p.legs.flatMap(l => [l.th, l.sh])]) m.rotation.set(0, 0, 0);
      });
    },
  };
}
