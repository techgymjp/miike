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
// 5. 人数の重さ：全力→全制動で0に合わせるための制動開始位置が、はっきり変わる
const need = (d, u) => { let lo = 60, hi = 262; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, s = new Sim(); s.reset(1, d, u); let t = 0; while (t++ < 20000 && !s.stopped) { s.lever = s.s < m ? 1 : -1; s.update(1 / 240); } (s.s < T.depth && !s.safety) ? lo = m : hi = m; } return T.depth - lo; };
const table = Object.fromEntries([[12, 12], [3, 3], [25, 25], [25, 3], [3, 25]].map(([d, u]) => [`下り${d} 上り${u}`, +need(d, u).toFixed(1)]));
console.log('終点の何m手前でブレーキか', table);
assert(table['下り25 上り25'] > table['下り3 上り3'] + 8); assert(table['下り25 上り3'] > table['下り3 上り25'] + 8);
for (const [d, u] of [[25, 2], [2, 25], [25, 25], [2, 2]]) {
  for (const f of [() => 1, s => s.s < 200 ? 1 : 0, s => s.s < 262 ? .5 : 0]) { const s = new Sim(); s.reset(1, d, u); run(s, f, 200); assert(s.stopped && s.s <= T.depth + T.overrun + 1e-6, `${d}/${u} ${s.s} ${s.v}`); }
  for (const off of [-.6, 1.5, -20]) { const s = new Sim(); s.reset(1, d, u); s.s = T.depth + off; s.beginFix(); const a = s.s; run(s, k => Math.abs(k.s - a) < .2 ? 1 : -1); assert(Math.abs(s.s - T.depth) < Math.abs(off), `fix ${d}/${u} ${off} ${s.s}`); }
}
console.log('OK 段階2');
// 6. 今日の一往復：同じ日は同じ、日が変われば変わる。日付は日本時間
import { today, dailyRide } from '../js/daily.js';
const ARCHIVE = await import('../js/archive.js').then(m => m.ARCHIVE, () => null); // 資料室を隠している間は無い
assert.equal(today(Date.UTC(2027, 0, 1, 14, 59)), '2027-01-01'); assert.equal(today(Date.UTC(2027, 0, 1, 15, 0)), '2027-01-02');
const seen = new Set();
for (let i = 0; i < 400; i++) { const d = today(Date.UTC(2027, 0, 1 + i)), r = dailyRide(d); assert.deepEqual(r, dailyRide(d)); assert(r.goal >= 130 && r.goal <= 254 && r.load.every(n => n >= 2 && n <= 25)); seen.add(JSON.stringify(r));
  const s = new Sim(); s.reset(1, ...r.load, r.goal); run(s, () => 1); assert(s.safety && s.s <= r.goal + T.overrun + 1e-6); }
assert(seen.size > 390);
for (const k in LANGS) { if (ARCHIVE) assert.equal(ARCHIVE[k]?.length, 9, k); assert(dict(k).post2.includes('{d}') && dict(k).post2.includes('{m}') && dict(k).post2.includes('{g}') && dict(k).stopAt.includes('{m}'), k); }
console.log('OK 段階4', today(), dailyRide(today()));
// 7. ブレーキの帯：入ったのを見て0.35秒後に倒せば、どの人数でも行きすぎない。帯の終わりまでには、軽い組み合わせも届く
import { brakeBand } from '../js/sim.js';
for (const goal of [130, 159, 200, 254, 264]) for (let d = 2; d <= 25; d++) for (let u = 2; u <= 25; u++) {
  const [far, near] = brakeBand.seen?.[goal] ?? ((brakeBand.seen ??= {})[goal] = brakeBand(goal)); assert(far > near && near > 0);
  const s = new Sim(); s.reset(1, d, u, goal); let t = 0;
  while (!s.stopped) { if (s.s >= goal - far) t += 1 / 60; s.lever = t > .35 ? -1 : 1; s.update(1 / 60); }
  assert(!s.safety && s.s <= goal + T.gapMax, `${goal} ${d} ${u} ${s.s}`);
}
console.log('OK ブレーキの帯', brakeBand(264).map(x => x.toFixed(0)));
