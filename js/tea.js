// 交代の時間：上がってきた6人が、湯呑みでお茶を飲む
import * as THREE from '../vendor/three.module.min.js';
import { Kit } from './kit.js';

export function buildTea() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1a12');
  scene.add(new THREE.HemisphereLight('#ffe6bd', '#5a3c2a', 1.7));
  const sun = new THREE.DirectionalLight('#ffbf78', 2.1); sun.position.set(-3, 4, 5); scene.add(sun);
  const k = new Kit();
  k.box(16, .1, 8, '#6b4a30', 0, -.05, 1);
  for (let i = 0; i < 40; i++) k.box(.385, 5, .06, i % 3 ? '#8a5f3b' : '#7d5433', -7.8 + i * .4, 2.5, -1.3);
  k.box(16, .16, .1, '#5a3b24', 0, 2.75, -1.22);
  k.box(3.2, .07, .42, '#a97a4a', 0, .43, .55).box(3.2, .07, .42, '#a97a4a', 0, .78, -.42);
  for (const x of [-1.4, 1.4]) k.box(.08, .4, .36, '#7d5433', x, .2, .55).box(.08, .75, .36, '#7d5433', x, .38, -.42);
  k.box(3.2, .05, .3, '#7d5433', 0, .33, -.1);
  // 夕方の窓
  for (const x of [-2.9, 2.9]) k.box(1.5, 1.3, .06, '#f0a860', x, 1.75, -1.25).box(1.6, .08, .1, '#e6d8ba', x, 1.08, -1.2).box(1.6, .08, .1, '#e6d8ba', x, 2.42, -1.2).box(.05, 1.3, .1, '#e6d8ba', x, 1.75, -1.2);
  // 土瓶
  k.ball(.13, '#4d5a4a', 1.36, .6, .5, 1.1, .85, 1.1).cyl(.05, .04, '#39443a', 1.36, .72, .5).cyl(.025, .14, '#4d5a4a', 1.2, .63, .5, 0, 0, .9, 8, .018);
  scene.add(k.mesh());
  const cg = new Kit().cyl(.036, .085, '#e4ddc8', 0, 0, 0, 0, 0, 0, 12, .042).cyl(.0425, .02, '#3d5f7a', 0, .012, 0).cyl(.036, .004, '#7f8a3c', 0, .042, 0).geometry();
  const cups = Array.from({ length: 6 }, () => new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ vertexColors: true })));
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 40);
  let cast = [], speaker = 0;
  return {
    scene, camera,
    resize(a) {
      const d = Math.max(3.6, 1.12 / a / Math.tan(20 * Math.PI / 180) + .5);
      camera.aspect = a; camera.position.set(0, 1.55, d); camera.lookAt(0, 1.12, 0); camera.updateProjectionMatrix();
    },
    seat(people, who) {
      cast = people; speaker = who;
      people.forEach((p, i) => { scene.add(p.g, cups[i]); p.g.visible = true; });
      this.update(0);
    },
    update(t) {
      cast.forEach((p, i) => {
        const front = i % 2 === 0, col = Math.floor(i / 2), talk = i === speaker;
        const seat = front ? .47 : .82;
        p.g.position.set((col - 1) * .72 + (front ? -.13 : .2), seat - .77 * p.height, front ? .5 : -.45);
        p.g.rotation.set(talk ? .06 * Math.sin(t * 3.2) : 0, (1 - col) * .22, 0);
        p.legs.forEach(l => { l.th.rotation.x = -1.42; l.sh.rotation.x = 1.42; });
        // ときどき湯呑みを口もとへ
        const c = (t * .24 + i * .37) % 1, up = talk ? 0 : Math.max(0, Math.sin(Math.min(1, c * 2.2) * Math.PI));
        p.armR.rotation.set(-.42 - up * .5, 0, -.1); p.armR.fore.rotation.set(-1.15 - up * .95, 0, -.5);
        p.armL.rotation.set(-.3, 0, .02); p.armL.fore.rotation.set(-.85, 0, .25);
        p.head.rotation.set(up * -.08 + (talk ? Math.sin(t * 5) * .03 : 0), Math.sin(t * .5 + i * 2) * .14, 0); p.g.shadow.visible = false;
        p.g.updateMatrixWorld(true);
        cups[i].position.set(-.035, -.34, .02).applyMatrix4(p.armR.fore.matrixWorld); cups[i].position.y += .02; cups[i].rotation.x = -up * .5;
      });
    },
    // 次の日のために、姿勢を戻す
    leave() { cast.forEach(p => { p.g.shadow.visible = true; p.armL.fore.rotation.set(0, 0, 0); p.armR.fore.rotation.set(0, 0, 0); p.head.rotation.set(0, 0, 0); p.g.rotation.set(0, 0, 0); }); },
  };
}
