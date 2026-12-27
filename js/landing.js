// 乗り場（坑底と坑口）：扉・段差・歩いて出る人
import * as THREE from '../vendor/three.module.min.js';
import { Kit, brick, lambert } from './kit.js';
import { buildPerson } from './people.js';
import { hand, foot } from './limb.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// 奥に立つ人たち。1つの形にまとめ、何人いても1回で描く
let stand;
function standing() {
  if (stand) return stand;
  const { g } = buildPerson('#8d8f86', '#403f3a', '#cc9c7c', '#d8ccb0', { low: true }), out = { position: [], normal: [], color: [] };
  g.updateMatrixWorld(true);
  g.traverse(m => {
    if (!m.geometry?.attributes.color) return;
    const q = m.geometry.clone().applyMatrix4(m.matrixWorld);
    for (const k in out) for (const v of q.attributes[k].array) out[k].push(v);
  });
  const geo = new THREE.BufferGeometry();
  for (const k in out) geo.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3));
  return stand = geo;
}

export function buildLanding(pit) {
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#fff', '#443', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe2b0', 1); sun.position.set(-2.6, 4.6, 5); sun.target.position.set(0, .6, .2); scene.add(sun, sun.target);
  Object.assign(sun.shadow.camera, { left: -3, right: 2.6, top: 2.6, bottom: -2, near: 1, far: 12 }); sun.shadow.mapSize.set(768, 768); sun.shadow.normalBias = .02; sun.shadow.bias = -.001; sun.shadow.radius = 3;
  const headlamp = new THREE.PointLight('#ffdf9a', 10, 8, 1.6); scene.add(headlamp);

  const W = 1.12, H = 2.25;
  const wallMat = new THREE.MeshLambertMaterial({ map: brick({ mortar: '#4b443e', tones: ['#7b6f64', '#6d6258', '#857a6d', '#63594f'] }) });
  const wall = (w, h, x, y) => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.6, uv.getY(i) * h / 1.6);
    const m = new THREE.Mesh(g, wallMat); m.position.set(x, y, 0); m.receiveShadow = true; scene.add(m);
  };
  wall(9, 6, -4.5 - W, 3); wall(9, 6, 4.5 + W, 3); wall(W * 2, 6 - H, 0, H + (6 - H) / 2);
  const k = new Kit();
  k.box(20, 1, 9, '#4d463f', 0, -.5, 4.5);
  k.box(W * 2, .012, .09, '#e2b23c', 0, .001, .045); // 床の縁
  for (let i = 0; i < 9; i++) k.box(.1, .014, .09, '#231d17', -W + .14 + i * .25, .001, .045);
  for (const s of [-1, 1]) k.box(.2, H + .15, .2, '#5a4632', s * (W + .1), H / 2, .03);
  k.box(W * 2 + .75, .26, .26, '#5a4632', 0, H + .12, .05);
  k.box(W * 2 + 2.4, .06, .08, '#2a2a2e', 0, H - .04, .14);
  k.box(.07, .3, .3, '#2a2a2e', W + .42, 2.55, .2).ball(.17, '#d6a53f', W + .42, 2.4, .36, 1, 1, .7);
  // 奥の竪坑の壁
  k.box(3.4, 9, .1, '#17130f', 0, 1.5, -2.7).box(.1, 9, 2.7, '#17130f', -1.5, 1.5, -1.4).box(.1, 9, 2.7, '#17130f', 1.5, 1.5, -1.4);
  const still = k.mesh(); still.receiveShadow = still.castShadow = true; scene.add(still);

  const cage = new THREE.Group(), c = new Kit(), D = 2.1, F = -.05;
  c.box(W * 2 - .08, .1, D, '#7c6143', 0, -.05, F - D / 2);
  for (let i = 1; i < 8; i++) c.box(.012, .004, D, '#3f3122', -W + i * .28, .001, F - D / 2);
  c.box(W * 2 - .08, .104, .05, '#f0c34a', 0, -.05, F - .02);
  for (const s of [-1, 1]) for (const z of [F - .05, F - D]) c.box(.07, 2.1, .07, '#5b6a62', s * (W - .09), 1.05, z);
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) c.box(.03, .05, D, '#5b6a62', s * (W - .09), i * .36, F - D / 2);
  for (let i = 1; i < 6; i++) c.box(W * 2 - .2, .05, .03, '#5b6a62', 0, i * .36, F - D);
  c.box(W * 2 - .08, .07, D, '#46534c', 0, 2.12, F - D / 2);
  const box = c.mesh(); box.receiveShadow = box.castShadow = true; cage.add(box); scene.add(cage);

  const door = [-1, 1].map(s => {
    const d = new Kit().box(W - .01, H - .1, .05, '#56645d', 0, 0, 0);
    for (let i = 0; i < 5; i++) d.box(.035, H - .1, .03, '#6f7f76', -.44 + i * .22, 0, .035);
    d.box(W - .01, .09, .035, '#3b463f', 0, .55, .04).box(W - .01, .09, .035, '#3b463f', 0, -.55, .04).box(W - .01, .14, .035, '#d0a137', 0, -H / 2 + .13, .04);
    d.box(.05, .3, .07, '#c9973f', -s * .46, 0, .07);
    const m = d.mesh(); m.position.set(s * W / 2, H / 2 - .04, .15); m.receiveShadow = m.castShadow = true; scene.add(m); return m;
  });

  const S = '#d6a888', S2 = '#c4926f', M = { seed: 21, age: .5, beard: .8, jaw: 1.2 };
  const others = [['#56636b', '#3d4348', S, '#dfd7c5', M], ['#74664c', '#4a4132', S2, '#94463a', { seed: 23, age: .8, beard: .5, nose: 1.15 }], ['#4e5d4e', '#38403a', S, '#dfd7c5', { seed: 27, age: .2, beard: .3, jaw: .95, tall: 1.03 }], ['#61525a', '#40383f', S2, '#c7a659', { seed: 29, age: .4, beard: .9, jaw: 1.4, wide: 1.08, tall: .98 }]].map(a => buildPerson(...a));
  others.forEach(p => scene.add(p.g));
  let people = others.slice();
  const START = [[-.42, -.42], [.38, -.5], [0, -.62], [.75, -.72]];
  const crowd = new THREE.InstancedMesh(standing(), lambert, 21); crowd.frustumCulled = false; crowd.receiveShadow = true; cage.add(crowd);
  const tint = new THREE.Color(); // 服の色と背丈を少しずつ変える
  for (let i = 0; i < 21; i++) crowd.setColorAt(i, tint.set(['#8f989f', '#a99c80', '#8c998b', '#a09096', '#c4c4c4'][(i * 3) % 5]));
  const at = new THREE.Matrix4(), spot = i => [-.76 + (i % 5) * .38 + (Math.floor(i / 5) % 2) * .03, -1.02 - Math.floor(i / 5) * .27];
  const size = new THREE.Vector3();
  let rest = 0, total = 0; // 手前の人ほど後ろの番号にして、手前から順に出す

  const camera = new THREE.PerspectiveCamera(50, .5, .05, 40);
  const near = [new THREE.Vector3(1.15, .62, 1.7), new THREE.Vector3(.08, .3, -.1)];
  const far = [new THREE.Vector3(1.45, 1.5, 3.7), new THREE.Vector3(-.1, .86, -.2)];
  const look = new THREE.Vector3();
  // 手を貸す場面は、つないだ手がよく見える側から、近くで見る
  const nearHelp = [new THREE.Vector3(-.95, .7, 1.75), new THREE.Vector3(.12, .42, -.05)], farHelp = [new THREE.Vector3(-1.1, 1.5, 2.95), new THREE.Vector3(.02, 1.14, .12)];
  const HELP = [.64, .56], EDGE = -.17, DOWN = .44, tmp = new THREE.Vector3(), a = new THREE.Vector3(), b2 = new THREE.Vector3(), grip = new THREE.Vector3(), seen = [];
  let queue = [];
  let lampZ = -.42, gap = 0, band = 1, st = [], aspect = .5, onStep = () => {};

  function pose(p, s, dt) {
    const near = Math.abs(s.z - .02);
    const legBase = Math.sin(s.ph), amp = s.move * .5;
    const lift = band === 1 || s.q != null && band === 3 ? 0 : Math.max(0, 1 - near / .3) * s.move * (band === 2 ? .7 : 1);
    p.legs.forEach((l, i) => {
      const a = i ? -legBase : legBase, up = i === s.lead ? lift : 0;
      l.th.rotation.x = -a * amp - up * .95;
      l.sh.rotation.x = Math.max(0, Math.cos(s.ph) * (i ? -1 : 1)) * s.move * .75 + up * 1.15;
    });
    p.armL.rotation.set(legBase * amp * .8, 0, -.06); p.armR.rotation.set(-legBase * amp * .8, 0, .06);
    const bend = -.22 - s.move * .3; p.armL.fore.rotation.set(bend, 0, 0); p.armR.fore.rotation.set(bend, 0, 0);
    p.head.rotation.set(s.move * .04, Math.sin(s.t * .9 + s.ph * .12) * .1, 0); // 顔を少し動かす
    // 顔なじみの癖
    let bow = 0;
    const stretch = p.who === 'goro' && s.t < s.wait ? smooth(0, .4, s.t) * (1 - smooth(s.wait - .3, s.wait, s.t)) : 0;
    if (stretch) { p.armL.rotation.set(-2.9 * stretch, 0, -.35 * stretch); p.armR.rotation.set(-2.9 * stretch, 0, .35 * stretch); p.armL.fore.rotation.x = p.armR.fore.rotation.x = -.5 * stretch; p.head.rotation.x = -.25 * stretch; bow = -.1 * stretch; }
    const wave = p.who === 'hana' && s.move > 0 ? smooth(.25, .5, s.z) * (band === 3 ? smooth(.55, 1.1, -s.x) : 1) : 0; // 手を貸す場面では、離れてから振る
    if (wave) p.armR.rotation.set(-2.7 * wave, 0, (.25 + Math.sin(s.t * 11) * .3) * wave);
    if (p.who === 'tsune') bow += .42 * Math.max(0, 1 - Math.abs(s.z + .05) / .45);
    if (p.who === 'shige') { bow += .22 * Math.max(0, 1 - Math.abs(s.z + .25) / .35); p.armL.rotation.x = -.45; p.armL.fore.rotation.x = -.75; p.head.rotation.x = .22; }
    // 床が変わる所で体の高さも変わる
    const y = gap * (1 - smooth(-.16, .2, s.z));
    p.g.position.set(s.x, y + Math.abs(Math.cos(s.ph)) * .025 * s.move + lift * .05, s.z);
    p.g.rotation.y += (s.face - p.g.rotation.y) * Math.min(1, dt * 7);
    p.g.rotation.x = bow; p.g.rotation.z = 0;
    if (band === 3) help(p, s, dt);
  }
  // 段差で体を支える動き。足は床に着けたまま、片足ずつ運び、重みを移す
  const planted = (p, l, x, y, z, w) => foot(l, tmp.set(x, y + .003, z), w, [0, .1, 1]);
  function help(p, s, dt) {
    const h = p.height;
    if (s.helper) { // 手を貸す人：足を開いて腰を落とし、相手の重みを受けて後ろへ引く
      const w = s.reach; if (w <= 0) return;
      const load = s.load || 0, f = s.face, cx = Math.cos(f), sx = Math.sin(f);
      p.g.position.y -= (.035 + load * .035) * w; p.g.rotation.order = 'YXZ'; p.g.rotation.x = (.1 - load * .2) * w;
      p.head.rotation.set(-.02 + load * .16, .1, 0); p.g.updateMatrixWorld(true);
      p.legs.forEach((l, i) => { const m = i ? 1 : -1, d = i ? .17 : -.15; planted(p, l, s.x + cx * m * .13 + sx * d, 0, s.z - sx * m * .13 + cx * d, w); });
      return;
    }
    p.g.rotation.order = 'XYZ';
    if (s.q == null || s.q >= 1 && s.ease <= 0) return;
    const q = Math.min(1, s.q), w = Math.min(s.hold, 1) * (s.q >= 1 ? s.ease : 1), drop = gap > 0;
    // 先の足 → 重みを移す → 残りの足
    const one = smooth(.1, .46, q), two = smooth(.58, .95, q), arc = t => Math.sin(Math.min(1, t) * Math.PI);
    const sink = drop ? smooth(.16, .5, q) : smooth(.5, .82, q), jolt = arc(Math.max(0, q - .42) / .3) * (q > .42 && q < .72 ? 1 : 0);
    p.g.position.y = gap * (1 - sink) - .03 * w - jolt * .035 * w + (q <= 0 ? 0 : 0);
    p.g.rotation.x = (.07 + .13 * arc(q * 1.25) * (q < .8 ? 1 : 0)) * w; p.g.rotation.z = -.075 * arc(q) * w; // 支えてくれる手の方へ体をあずける
    p.head.rotation.set((q < .55 ? .34 : .34 * (1 - smooth(.55, .75, q))) * w, .45 * smooth(.6, .85, q) * w, 0);          // 足もとを見て、降りたら顔を上げる
    p.armL.rotation.set(-.15 * w, 0, -.06 - .5 * arc(q) * w); p.armL.fore.rotation.set(-.5, 0, 0);                         // 空いた手でつり合いをとる
    p.g.updateMatrixWorld(true);
    const spotOf = (t, to, side) => { const up = arc(t) * (.07 + (drop ? 0 : -gap * .35)); return [s.x0 + side * .1 * h, gap * (1 - (drop ? smooth(.45, 1, t) : smooth(0, .55, t))) + up, EDGE + (side > 0 ? .02 : -.03) + t * (to - EDGE)]; };
    planted(p, p.legs[1], ...spotOf(one, .24, 1), w); planted(p, p.legs[0], ...spotOf(two, .52, -1), w);
  }
  // 手と手をにぎる。2人の肩の間で会い、親指を上にして組む
  function clasp() {
    const H = people[0], s = st[0]; if (band !== 3 || !s.helper || s.out || s.reach <= 0) return;
    const j = queue[0], o = st[j], p = people[j], g = o && !o.out ? smooth(0, 1, o.hold || 0) : 0;
    H.g.updateMatrixWorld(true); H.armR.getWorldPosition(a);
    const wait = tmp.set(-.12, 1.1 + Math.max(0, gap) * .5, .22).clone(); // 差し出して待つ所
    if (g > 0) {
      p.g.updateMatrixWorld(true); p.armR.getWorldPosition(b2); grip.addVectors(a, b2).multiplyScalar(.5); grip.y -= .17; grip.z += .06;
      const far = Math.max(a.distanceTo(grip), b2.distanceTo(grip)); if (far > .57) grip.y += (far - .57);
      wait.lerp(grip, g);
      const n = b2.clone().sub(a).setY(0).normalize(), side = new THREE.Vector3(n.z, 0, -n.x);
      hand(p.armR, grip.copy(wait).addScaledVector(side, .014).addScaledVector(n, -.012), g, [.5, -1, -.4], [0, 1, .15]);
      wait.addScaledVector(side, -.014).addScaledVector(n, .012);
    }
    hand(H.armR, wait, s.reach, [.5, -1, -.4], [0, 1, .15]);
    if (g > 0) { b2.set(-.02, 1.05, .1).applyMatrix4(H.g.matrixWorld); } else b2.set(-.2, .92, .16).applyMatrix4(H.g.matrixWorld);
    hand(H.armL, b2, s.reach * .8, [-1, -.6, -.6], [.4, .6, 0]);
  }
  // 名札は、人数の札や、ほかの名札に重なるものを隠す
  function tags() {
    seen.length = 0; camera.updateMatrixWorld();
    const order = band === 3 && queue.length ? [0, queue[0], 1, 2, 3] : [0, 1, 2, 3];
    people.forEach(p => { if (p.tag) p.tag.visible = false; });
    for (const i of new Set(order)) {
      const p = people[i], s = st[i]; if (!p.tag || s.out || !p.g.visible) continue;
      p.g.updateMatrixWorld(true); p.tag.getWorldPosition(tmp); const dist = tmp.distanceTo(camera.position), k = dist * .118 * Math.tan(camera.fov * Math.PI / 360) / .4663;
      p.tag.scale.set(k * 2 / p.g.scale.x, k * .5 / p.height, 1); tmp.project(camera);
      const w = .3 / Math.max(.8, aspect) , hit = tmp.y > .56 && Math.abs(tmp.x) < (aspect > 1.2 ? .56 : .62) || tmp.y > .95 || Math.abs(tmp.x) > .97 || seen.some(([x, y]) => Math.abs(x - tmp.x) < w * 1.15 && Math.abs(y - tmp.y) < .26);
      if (!hit) { p.tag.visible = true; seen.push([tmp.x, tmp.y]); }
    }
  }

  return {
    scene, camera,
    set stepSound(f) { onStep = f; },
    set shadows(on) { sun.castShadow = on; },
    resize(a) { aspect = a; camera.aspect = a; camera.fov = a < .85 ? Math.min(70, 50 * .85 / a) : 50; camera.updateProjectionMatrix(); },
    // n: このカゴの人数。手前の4人が歩き、出るたびに奥の人が続く
    // cast: 顔なじみ（最大3人）。手前に立ち、先に出る
    prepare(n, g, b, cast = []) {
      gap = g; band = b; cage.position.y = g;
      scene.background = new THREE.Color(pit ? '#0a0807' : '#8fb0bd');
      hemi.color.set(pit ? '#b9a48a' : '#fff4dd'); hemi.groundColor.set(pit ? '#1c1512' : '#8a7a68');
      hemi.intensity = pit ? .7 : 1.9; sun.intensity = pit ? 1.15 : 2.7; headlamp.intensity = pit ? 11 : 1.5;
      st = START.map(([x, z], i) => ({ x: b === 3 ? [.25, -.12, -.6, .62][i] : x, z, ph: i * 1.3, t: 0, move: 0, face: 0, lead: i % 2, reach: 0, wait: b === 3 ? 0 : i * .5, pause: 0, done: false, helper: b === 3 && !i, q: null, hold: 0, ease: 0, load: 0 }));
      queue = b === 3 ? [1, 2, 3].filter(i => i < n) : [];
      others.forEach(p => { p.g.visible = false; });
      people = others.map((o, i) => cast[i] || o);
      people.forEach((p, i) => {
        scene.add(p.g); p.g.rotation.set(0, 0, 0, 'XYZ'); p.g.visible = true; p.g.traverse(m => { if (m.isMesh && m !== p.g.shadow) m.castShadow = m.receiveShadow = true; });
        if (p.who === 'goro' && b < 3) st[i].wait += .7;
        if (p.who === 'shige' && b < 3) st[i].pause = Math.max(.45, st[i].pause);
        pose(p, st[i], 0);
      });
      people.forEach((p, i) => { if (i >= n) { p.g.visible = false; st[i].out = true; } });
      rest = total = crowd.count = Math.max(0, n - 4);
      for (let i = 0; i < rest; i++) { const [x, z] = spot(total - 1 - i); crowd.setMatrixAt(i, at.makeRotationY(((i * 7) % 5 - 2) * .07).scale(size.setScalar(.95 + (i * 5 % 7) * .015)).setPosition(x, 0, z)); }
      crowd.instanceMatrix.needsUpdate = true;
      this.update(0, 0, 0, 0);
    },
    // open: 扉の開き 0〜1, pull: カメラを引く 0〜1, walk: 歩き始めてからの秒（0なら立っている）
    update(dt, open, pull, walk) {
      door.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (W / 2 + open * (W - .03)); });
      const [from, to] = band === 3 ? [nearHelp, farHelp] : [near, far];
      camera.position.lerpVectors(from[0], to[0], pull);
      look.lerpVectors(from[1], to[1], pull); camera.lookAt(look);
      st.forEach((s, i) => {
        let p = people[i];
        if (s.out) return;
        s.t = walk;
        if (walk > 0) {
          let v = walk > s.wait ? (p.who === 'masa' ? 1.6 : 1.15) : 0;
          const helper = s.helper;
          if (band === 2 && Math.abs(s.z) < .3) v *= .75;
          if (s.pause > 0 && s.z > -.28) { s.pause -= dt; v = 0; }      // 「おっと」と立ち止まる
          const near3 = band === 3 && !helper, turn = near3 ? smooth(.42, .8, s.z) : smooth(.55, 1.1, s.z); // 手を貸す場面では、カメラの前をふさがないよう早めに曲がる
          if (helper && !s.done) {                                     // 先に出た人が、脇によけて手を貸す
            if (s.z > .1) s.x += (HELP[0] - s.x) * Math.min(1, dt * 4.5);
            if (s.z > HELP[1]) { v = 0; s.face = -1.95; s.reach = Math.min(1, s.reach + dt * 2.6); }
            else s.face = .5 * smooth(.1, .3, s.z);
            const o = st[queue[0]]; s.load += ((o && o.q > .12 && o.q < .85 ? 1 : 0) - s.load) * Math.min(1, dt * 6);
            if (!queue.length) { s.reach -= dt * 6; if (s.reach <= 0) { s.reach = 0; s.done = true; } }
          } else if (band === 3 && !helper && (s.q == null || s.q < 1)) { // 1人ずつ、手を取って降りる
            const mine = queue[0] === i && st[0].reach > .5;
            if (s.q == null) {
              if (!mine) v = 0; else { v *= .8; s.x += (-.06 - s.x) * Math.min(1, dt * 3.2); }
              if (mine && s.z >= EDGE) { s.q = 0; s.x0 = s.x; }
            } else {
              v = 0; s.z = EDGE + (DOWN - EDGE) * (smooth(.12, .56, s.q) * .56 + smooth(.5, 1, s.q) * .44); s.hold = Math.min(1, s.hold + dt * 2.8);
              if (s.hold >= 1) { const was = s.q; s.q += dt / 1.35; if (was < .46 && s.q >= .46 || was < .94 && s.q >= .94) onStep(); }
              if (s.q >= 1) { s.q = 1; s.ease = 1; s.ph = 0; }
            }
          } else {
            if (s.q >= 1) { s.ease = Math.max(0, s.ease - dt * 3.5); s.hold = Math.max(0, s.hold - dt * 3); if (!s.hold && queue[0] === i) queue.shift(); }
            s.face = -turn * (near3 ? 1.42 : 1);
          }
          s.move += ((v > 0 ? 1 : 0) - s.move) * Math.min(1, dt * 9);
          s.z += v * dt * (1 - turn * (near3 ? .93 : .45)); s.x -= v * dt * turn * (near3 ? 1 : .85);
          const before = Math.floor(s.ph / Math.PI); s.ph += v * dt * 5.6;
          if (Math.floor(s.ph / Math.PI) !== before && s.z < 2.6) onStep();
          if (s.x < -2.6) {
            if (!rest) { s.out = true; p.g.visible = false; return; }
            if (p !== others[i]) { p.g.visible = false; p = people[i] = others[i]; p.g.visible = true; }
            rest--; crowd.count = rest;                                  // 奥の人が続いて出る
            const [x, z] = spot(total - 1 - rest);
            Object.assign(s, { x, z, face: 0, move: 0, reach: 0, wait: 0, pause: 0, q: null, hold: 0, ease: 0 }); p.g.rotation.set(0, 0, 0); if (band === 3) queue.push(i);
          }
        }
        pose(p, s, dt);
      });
      clasp(); tags();
      const h = st.find(s => !s.out) || st[0]; if (walk > 0) lampZ += (Math.max(h.z, -.5) - lampZ) * Math.min(1, dt * 3); else lampZ = -.42;
      headlamp.position.set(-.2 + Math.sin(h.ph) * .1, gap + 1.75 + Math.cos(h.ph * 2) * .05, lampZ + .75);
    },
  };
}
