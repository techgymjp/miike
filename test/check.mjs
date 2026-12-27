// node test/check.mjs : 動きの計算と文言の点検
import assert from 'node:assert';
import { TUNING as T } from '../js/tuning.js';
import { Sim, band } from '../js/sim.js';
import { sizes, KEYS, LANGS, dict } from '../js/i18n.js';

const run = (sim, f, max = 90) => { let t = 0; while (t < max && !sim.stopped) { sim.lever = f(sim); sim.update(1 / 60); t += 1 / 60; } return t; };
// 1. 何をしても終点＋限度を越えない
for (const f of [() => 1, s => s.s < 200 ? 1 : 0, s => s.s < 255 ? 1 : -1, s => s.s < 262 ? .2 : 0]) {
  const s = new Sim(); run(s, f); assert(s.s <= T.depth + T.overrun + 1e-6, `overrun ${s.s}`); assert(s.stopped);
}
{ const s = new Sim(); run(s, () => 1); assert(s.safety); }
// 2. ブレーキの位置を変えると止まる所も変わる（自動で直さない）。針＝実際の深さ
const at = x => { const s = new Sim(); const t = run(s, k => k.s < x ? 1 : -1); return [s.s, t, s.safety]; };
let good = 0; for (let x = 180; x < 235; x += .05) { const [p, , safe] = at(x); if (!safe && band(T.depth - p)) good++; }
assert(good > 3); console.log('全力→全制動で扉が開く幅(m):', (good * .05).toFixed(2));
const [a] = at(200), [b] = at(202); assert(b > a);
{ const u = new Sim(); u.reset(-1); run(u, k => k.s < 200 ? 1 : -1); assert.equal(u.depth, T.depth - u.s); assert(u.gap < 0); }
const [p, sec] = at(205); console.log('205mで制動 → 停止', p.toFixed(2), 'm', sec.toFixed(1), '秒');
// 3. 位置直しは行き過ぎからも戻れる
{ const s = new Sim(); s.s = T.depth + 1.2; s.beginFix(); assert.equal(s.dir, -1); run(s, k => k.s > T.depth + .35 ? .6 : -1); assert(s.s < T.depth + 1.2); console.log('直した後の段差(cm)', (s.gap * 100).toFixed(1)); }
// 4. 20言語の数と抜け
assert.equal(Object.keys(LANGS).length, 20);
for (const [k, n] of sizes()) { assert.equal(n, KEYS.length, `${k}: ${n}`); const d = dict(k); for (const q of KEYS) assert(d[q], `${k}.${q}`); assert(d.post.includes('{g}'), k); }
console.log('OK');
