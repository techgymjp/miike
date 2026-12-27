// 手や足を、決めた場所へ届かせる。ひじとひざの曲がりは、長さから計算する
import * as THREE from '../vendor/three.module.min.js';
const V = () => new THREE.Vector3(), T = V(), n = V(), P = V(), E = V(), X = V(), Y = V(), Z = V(), S = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m = new THREE.Matrix4();
const basis = (q, y, z) => { Y.copy(y).normalize(); Z.copy(z).addScaledVector(Y, -z.dot(Y)).normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(m.makeBasis(X, Y, Z)); };
const a = V(), h = V();
// upper, lower: つながった2本。target: 届かせる場所（世界の座標）。pole: ひじ・ひざの向き、face: 先の部品の正面（どちらも体から見た向き）
function bend(upper, lower, l1, l2, target, w, pole, face, back) {
  if (w <= 0) return;
  T.copy(target); upper.parent.worldToLocal(T); S.copy(upper.position);
  n.subVectors(T, S); const d = Math.min(n.length(), l1 + l2 - .002); n.normalize();
  const c = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  P.set(...pole).addScaledVector(n, -(pole[0] * n.x + pole[1] * n.y + pole[2] * n.z)).normalize();
  E.copy(S).addScaledVector(n, c * l1).addScaledVector(P, Math.sqrt(1 - c * c) * l1);
  T.copy(S).addScaledVector(n, d);
  basis(qa, a.subVectors(S, E), h.copy(P).multiplyScalar(back)); basis(qb, a.subVectors(E, T), h.set(...face));
  qb.premultiply(qa.clone().invert());
  if (w >= 1) { upper.quaternion.copy(qa); lower.quaternion.copy(qb); } else { upper.quaternion.slerp(qa, w); lower.quaternion.slerp(qb, w); }
}
export const hand = (arm, target, w = 1, pole = [0, -1, -.5], face = [0, 1, 0]) => bend(arm, arm.fore, .285, .3, target, w, pole, face, -1);
export const foot = (leg, target, w = 1, pole = [0, .15, 1]) => bend(leg.th, leg.sh, .42, .418, target, w, pole, [0, .1, 1], 1);
