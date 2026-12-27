// 働く人。顔なじみの6人（名前と癖）と、そのほかの人
import * as THREE from '../vendor/three.module.min.js';
import { Kit } from './kit.js';

export function buildPerson(coat, pants, skin, scarf, o = {}) {
  const g = new THREE.Group(), body = new Kit();
  body.box(.36, .5, .22, coat, 0, 1.1, 0).box(.38, .1, .24, '#3a2c20', 0, .86, 0).box(.2, .08, .2, scarf, 0, 1.37, .01);
  body.box(.03, .4, .01, '#2a211a', 0, 1.12, .115);
  body.ball(.115, skin, 0, 1.49, 0, .92, 1.1, .98).ball(.022, skin, 0, 1.47, .115);
  body.ball(.014, '#1a1410', -.042, 1.505, .105).ball(.014, '#1a1410', .042, 1.505, .105);
  if (o.moustache) body.box(.09, .022, .02, '#e9e4d8', 0, 1.44, .108).box(.07, .02, .02, '#e9e4d8', -.045, 1.532, .103).box(.07, .02, .02, '#e9e4d8', .045, 1.532, .103);
  if (o.hair) body.ball(.075, '#1d1613', 0, 1.42, -.1, 1.1, 1.3, .7).ball(.045, '#1d1613', 0, 1.33, -.13);
  if (o.glasses) body.add(new THREE.TorusGeometry(.027, .006, 4, 12), '#1a1410', -.042, 1.505, .118).add(new THREE.TorusGeometry(.027, .006, 4, 12), '#1a1410', .042, 1.505, .118);
  const hat = o.hat || '#4b4a42';
  body.add(new THREE.SphereGeometry(.14, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.53, 0).cyl(.165, .02, hat, 0, 1.535, .015);
  body.cyl(.036, .05, '#c9973f', 0, 1.6, .135, Math.PI / 2, 0, 0, 10);
  if (o.towel) body.box(.4, .05, .06, '#f2ede0', 0, 1.33, .1).box(.07, .26, .03, '#f2ede0', .12, 1.2, .125);
  g.add(body.mesh());
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(.032, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); lamp.position.set(0, 1.6, .162); g.add(lamp);
  const limb = (kit, x, y, z = 0) => { const m = kit.mesh(); m.position.set(x, y, z); return m; };
  const arm = held => { const k = new Kit().box(.1, .5, .11, coat, 0, -.24, 0).ball(.05, skin, 0, -.53, 0);
    if (held === 'lunch') k.box(.2, .13, .15, '#7b3f6b', 0, -.66, 0).box(.05, .06, .05, '#a35d91', 0, -.57, 0);
    if (held === 'lamp') k.cyl(.05, .13, '#c9973f', 0, -.67, 0).cyl(.042, .06, '#fff3c4', 0, -.76, 0);
    return k; };
  const armL = limb(arm(o.held), -.235, 1.32), armR = limb(arm(), .235, 1.32); g.add(armL, armR);
  const legs = [-.095, .095].map(x => {
    const th = limb(new Kit().box(.145, .44, .16, pants, 0, -.2, 0), x, .84);
    const sh = limb(new Kit().box(.12, .34, .13, '#8a7c62', 0, -.18, 0).box(.125, .1, .25, '#1f1914', 0, -.37, .05), 0, -.42); th.add(sh); g.add(th);
    return { th, sh };
  });
  const [w, h] = o.size || [1, 1]; g.scale.set(w, h, w);
  return { g, armL, armR, legs, who: o.who || '', height: h };
}

const S = '#d9a27c', S2 = '#c98f68';
export function familiarFaces() {
  const list = [
    buildPerson('#3f5870', '#2f3a45', S2, '#e7dfcd', { who: 'gen', moustache: true, towel: true }),        // 先に降りて手を貸す
    buildPerson('#a8432f', '#4a3b38', S, '#f0d9a0', { who: 'hana', hair: true, size: [.95, .96] }),          // 手を振る
    buildPerson('#7a6a4c', '#4a4132', S2, '#5c7a5a', { who: 'goro', size: [1.22, 1] }),                      // あくびと伸び
    buildPerson('#4e6b52', '#38403a', S, '#d8b45a', { who: 'tsune', size: [.95, 1.12] }),                    // 頭を下げてくぐる
    buildPerson('#c08a3a', '#4b4238', S, '#e7dfcd', { who: 'masa', held: 'lunch', size: [1, .9] }),          // 早足
    buildPerson('#6b5570', '#3c3740', S2, '#cfd8c6', { who: 'shige', held: 'lamp', glasses: true }),         // 足もとを確かめる
  ];
  list.forEach(p => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    p.tex = new THREE.CanvasTexture(cv); p.tex.colorSpace = THREE.SRGBColorSpace;
    p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: p.tex, transparent: true, depthWrite: false }));
    p.tag.scale.set(.62 / p.g.scale.x, .155 / p.height, 1); p.tag.position.y = 1.8; p.g.add(p.tag);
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
