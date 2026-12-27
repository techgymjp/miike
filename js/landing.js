// 乗り場（坑底と坑口）：扉・段差・歩いて出る人
import * as THREE from '../vendor/three.module.min.js';
import { Kit, brick, lambert } from './kit.js';
import { buildPerson } from './people.js';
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
  const sun = new THREE.DirectionalLight('#ffe2b0', 1); sun.position.set(3, 5, 6); scene.add(sun);
  const headlamp = new THREE.PointLight('#ffdf9a', 10, 8, 1.6); scene.add(headlamp);

  const W = 1.12, H = 2.25;
  const wallMat = new THREE.MeshLambertMaterial({ map: brick({ mortar: '#4b443e', tones: ['#7b6f64', '#6d6258', '#857a6d', '#63594f'] }) });
  const wall = (w, h, x, y) => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.6, uv.getY(i) * h / 1.6);
    const m = new THREE.Mesh(g, wallMat); m.position.set(x, y, 0); scene.add(m);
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
  scene.add(k.mesh());

  const cage = new THREE.Group(), c = new Kit(), D = 2.1, F = -.05;
  c.box(W * 2 - .08, .1, D, '#7c6143', 0, -.05, F - D / 2);
  for (let i = 1; i < 8; i++) c.box(.012, .004, D, '#3f3122', -W + i * .28, .001, F - D / 2);
  c.box(W * 2 - .08, .104, .05, '#f0c34a', 0, -.05, F - .02);
  for (const s of [-1, 1]) for (const z of [F - .05, F - D]) c.box(.07, 2.1, .07, '#5b6a62', s * (W - .09), 1.05, z);
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) c.box(.03, .05, D, '#5b6a62', s * (W - .09), i * .36, F - D / 2);
  for (let i = 1; i < 6; i++) c.box(W * 2 - .2, .05, .03, '#5b6a62', 0, i * .36, F - D);
  c.box(W * 2 - .08, .07, D, '#46534c', 0, 2.12, F - D / 2);
  cage.add(c.mesh()); scene.add(cage);

  const door = [-1, 1].map(s => {
    const d = new Kit().box(W - .01, H - .1, .05, '#56645d', 0, 0, 0);
    for (let i = 0; i < 5; i++) d.box(.035, H - .1, .03, '#6f7f76', -.44 + i * .22, 0, .035);
    d.box(W - .01, .09, .035, '#3b463f', 0, .55, .04).box(W - .01, .09, .035, '#3b463f', 0, -.55, .04).box(W - .01, .14, .035, '#d0a137', 0, -H / 2 + .13, .04);
    d.box(.05, .3, .07, '#c9973f', -s * .46, 0, .07);
    const m = d.mesh(); m.position.set(s * W / 2, H / 2 - .04, .15); scene.add(m); return m;
  });

  const S = '#d6a888', S2 = '#c4926f', M = { seed: 21, age: .5, beard: .8, jaw: 1.2 };
  const others = [['#56636b', '#3d4348', S, '#dfd7c5', M], ['#74664c', '#4a4132', S2, '#94463a', { seed: 23, age: .8, beard: .5, nose: 1.15 }], ['#4e5d4e', '#38403a', S, '#dfd7c5', { seed: 27, age: .2, beard: .3, jaw: .95, tall: 1.03 }], ['#61525a', '#40383f', S2, '#c7a659', { seed: 29, age: .4, beard: .9, jaw: 1.4, wide: 1.08, tall: .98 }]].map(a => buildPerson(...a));
  others.forEach(p => scene.add(p.g));
  let people = others.slice();
  const START = [[-.42, -.42], [.38, -.5], [0, -.62], [.75, -.72]];
  const crowd = new THREE.InstancedMesh(standing(), lambert, 21); crowd.frustumCulled = false; cage.add(crowd);
  const tint = new THREE.Color(); // 服の色と背丈を少しずつ変える
  for (let i = 0; i < 21; i++) crowd.setColorAt(i, tint.set(['#b7c2cc', '#d8c8a4', '#b4c4b2', '#ccb8c0', '#ffffff'][(i * 3) % 5]));
  const at = new THREE.Matrix4(), spot = i => [-.76 + (i % 5) * .38 + (Math.floor(i / 5) % 2) * .03, -1.02 - Math.floor(i / 5) * .27];
  const size = new THREE.Vector3();
  let rest = 0, total = 0; // 手前の人ほど後ろの番号にして、手前から順に出す

  const camera = new THREE.PerspectiveCamera(50, .5, .05, 40);
  const near = [new THREE.Vector3(1.15, .62, 1.7), new THREE.Vector3(.08, .3, -.1)];
  const far = [new THREE.Vector3(1.45, 1.5, 3.7), new THREE.Vector3(-.1, .86, -.2)];
  const look = new THREE.Vector3();
  let lampZ = -.42, gap = 0, band = 1, st = [], aspect = .5, onStep = () => {};

  function pose(p, s, dt) {
    const near = Math.abs(s.z - .02);
    const legBase = Math.sin(s.ph), amp = s.move * .5;
    const lift = band === 1 ? 0 : Math.max(0, 1 - near / .3) * s.move * (band === 2 ? .7 : 1);
    p.legs.forEach((l, i) => {
      const a = i ? -legBase : legBase, up = i === s.lead ? lift : 0;
      l.th.rotation.x = -a * amp - up * .95;
      l.sh.rotation.x = Math.max(0, Math.cos(s.ph) * (i ? -1 : 1)) * s.move * .75 + up * 1.15;
    });
    p.armL.rotation.set(legBase * amp * .8, 0, -.06); p.armR.rotation.set(-legBase * amp * .8, 0, .06);
    if (s.reach > 0) { const A = s.reachR ? p.armR : p.armL; A.rotation.x = -1.25 * s.reach; A.rotation.z *= 1 - s.reach; }
    const bend = -.22 - s.move * .3; p.armL.fore.rotation.x = p.armR.fore.rotation.x = bend;
    if (s.reach > 0) (s.reachR ? p.armR : p.armL).fore.rotation.x = bend * (1 - s.reach * .7);
    p.head.rotation.set(s.move * .04, Math.sin(s.t * .9 + s.ph * .12) * .1, 0); // 顔を少し動かす
    // 顔なじみの癖
    let bow = band === 3 ? lift * .1 : 0;
    const stretch = p.who === 'goro' && s.t < s.wait ? smooth(0, .4, s.t) * (1 - smooth(s.wait - .3, s.wait, s.t)) : 0;
    if (stretch) { p.armL.rotation.set(-2.9 * stretch, 0, -.35 * stretch); p.armR.rotation.set(-2.9 * stretch, 0, .35 * stretch); p.armL.fore.rotation.x = p.armR.fore.rotation.x = -.5 * stretch; p.head.rotation.x = -.25 * stretch; bow = -.1 * stretch; }
    const wave = p.who === 'hana' && s.move > 0 ? smooth(.25, .5, s.z) : 0;
    if (wave) p.armR.rotation.set(-2.7 * wave, 0, (.25 + Math.sin(s.t * 11) * .3) * wave);
    if (p.who === 'tsune') bow += .42 * Math.max(0, 1 - Math.abs(s.z + .05) / .45);
    if (p.who === 'shige') { bow += .22 * Math.max(0, 1 - Math.abs(s.z + .25) / .35); p.armL.rotation.x = -.45; p.armL.fore.rotation.x = -.75; p.head.rotation.x = .22; }
    // 床が変わる所で体の高さも変わる
    const y = gap * (1 - smooth(-.16, .2, s.z));
    p.g.position.set(s.x, y + Math.abs(Math.cos(s.ph)) * .025 * s.move + lift * .05, s.z);
    p.g.rotation.y += (s.face - p.g.rotation.y) * Math.min(1, dt * 7);
    p.g.rotation.x = bow;
  }

  return {
    scene, camera,
    set stepSound(f) { onStep = f; },
    resize(a) { aspect = a; camera.aspect = a; camera.fov = a < .85 ? Math.min(70, 50 * .85 / a) : 50; camera.updateProjectionMatrix(); },
    // n: このカゴの人数。手前の4人が歩き、出るたびに奥の人が続く
    // cast: 顔なじみ（最大3人）。手前に立ち、先に出る
    prepare(n, g, b, cast = []) {
      gap = g; band = b; cage.position.y = g;
      scene.background = new THREE.Color(pit ? '#0a0807' : '#8fb0bd');
      hemi.color.set(pit ? '#b9a48a' : '#fff4dd'); hemi.groundColor.set(pit ? '#1c1512' : '#8a7a68');
      hemi.intensity = pit ? .75 : 2; sun.intensity = pit ? .45 : 2.2; headlamp.intensity = pit ? 11 : 1.5;
      st = START.map(([x, z], i) => ({ x: b === 3 && i ? [0, .42, .12, .45][i] : x, z, ph: i * 1.3, t: 0, move: 0, face: 0, lead: i % 2, reach: 0, reachR: i % 2 === 0, wait: i * (b === 3 ? .85 : .5), pause: b === 3 ? .4 : 0, done: false }));
      others.forEach(p => { p.g.visible = false; });
      people = others.map((o, i) => cast[i] || o);
      people.forEach((p, i) => {
        scene.add(p.g); p.g.rotation.y = 0; p.g.visible = true;
        if (p.who === 'goro') st[i].wait += .7;
        if (p.who === 'shige') st[i].pause = Math.max(.45, st[i].pause);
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
      camera.position.lerpVectors(near[0], far[0], pull);
      look.lerpVectors(near[1], far[1], pull); camera.lookAt(look);
      st.forEach((s, i) => {
        let p = people[i];
        if (s.out) return;
        s.t = walk;
        if (walk > 0) {
          let v = walk > s.wait ? (p.who === 'masa' ? 1.6 : 1.15) : 0;
          const helper = band === 3 && i === 0;
          if (band === 2 && Math.abs(s.z) < .3) v *= .75;
          if (band === 3 && Math.abs(s.z) < .35) v *= .6;
          if (s.pause > 0 && s.z > -.28) { s.pause -= dt; v = 0; }      // 「おっと」と立ち止まる
          if (helper && s.z > .5 && !s.done) {                         // 先に出た人が手を貸す
            v = 0; s.face = 2.3; s.reachR = false; s.reach = Math.min(1, s.reach + dt * 3);
            if (!rest && st.every((o, j) => !j || o.out || o.z > .45)) { s.done = true; s.reach = 0; }
          }
          if (band === 3 && !helper) { const c = s.z > -.3 && s.z < .4; s.reachR = true; s.reach = clamp(s.reach + (c ? dt * 5 : -dt * 4)); }
          const turn = smooth(.55, 1.1, s.z);
          if (!(helper && !s.done && s.z > .5)) s.face = -turn * 1.0;
          s.move += ((v > 0 ? 1 : 0) - s.move) * Math.min(1, dt * 9);
          s.z += v * dt * (1 - turn * .45); s.x -= v * dt * turn * .85;
          if (helper && !s.done && s.z > .1 && s.z < .5) s.x -= v * dt * .9; // 脇へよけて待つ
          const before = Math.floor(s.ph / Math.PI); s.ph += v * dt * 5.6;
          if (Math.floor(s.ph / Math.PI) !== before && s.z < 2.6) onStep();
          if (s.x < -2.6) {
            if (!rest) { s.out = true; p.g.visible = false; return; }
            if (p !== others[i]) { p.g.visible = false; p = people[i] = others[i]; p.g.visible = true; }
            rest--; crowd.count = rest;                                  // 奥の人が続いて出る
            const [x, z] = spot(total - 1 - rest);
            Object.assign(s, { x, z, face: 0, move: 0, reach: 0, wait: 0, pause: band === 3 ? .4 : 0 }); p.g.rotation.y = 0;
          }
        }
        pose(p, s, dt);
      });
      const h = st.find(s => !s.out) || st[0]; if (walk > 0) lampZ += (Math.max(h.z, -.5) - lampZ) * Math.min(1, dt * 3); else lampZ = -.42;
      headlamp.position.set(-.2 + Math.sin(h.ph) * .1, gap + 1.75 + Math.cos(h.ph * 2) * .05, lampZ + .75);
    },
  };
}
