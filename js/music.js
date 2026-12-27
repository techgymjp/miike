// BGM。このゲームのために作った曲を、計算で音にする（外部の曲や音素材は使わない）。
// ニ短調・三拍子・16小節。終わりの響きは頭へ回りこみ、継ぎ目なく繰り返す。
export const MUSIC_SR = 22050;
const BEAT = 60 / 80, BARS = 16;
const hz = m => 440 * 2 ** ((m - 69) / 12);
// 小節ごとの [低音, 分散和音4つ]
const D = [38, 57, 62, 65, 69], Bb = [34, 58, 62, 65, 70], F = [41, 57, 60, 65, 69], G = [43, 58, 62, 67, 70], A = [33, 57, 61, 64, 67], C = [36, 55, 60, 64, 67];
const CHORDS = [D, D, Bb, F, G, D, A, A, D, C, Bb, F, G, A, D, D];
// 旋律 [小節, 拍, 長さ, 音]。15〜16小節は休み、機械室の静けさを残す
const TUNE = [
  [0, 0, 2, 69], [0, 2, 1, 74], [1, 0, 3, 72], [2, 0, 1.5, 70], [2, 1.5, .5, 69], [2, 2, 1, 65], [3, 0, 3, 67],
  [4, 0, 1, 70], [4, 1, 1, 69], [4, 2, 1, 67], [5, 0, 2, 65], [5, 2, 1, 62], [6, 0, 3, 64], [7, 0, 2, 61],
  [8, 0, 2, 65], [8, 2, 1, 69], [9, 0, 2, 67], [9, 2, 1, 64], [10, 0, 1.5, 65], [10, 1.5, .5, 67], [10, 2, 1, 70], [11, 0, 3, 69],
  [12, 0, 1, 67], [12, 1, 1, 70], [12, 2, 1, 67], [13, 0, 2, 64], [13, 2, 1, 61], [14, 0, 4, 62],
];

export async function composeMusic() {
  const N = Math.round(BARS * 3 * BEAT * MUSIC_SR), out = new Float32Array(N), rest = () => new Promise(r => setTimeout(r));
  // はじいた弦（遅れのある輪をくり返し通す）
  const pluck = (at, midi, vol, sec) => {
    const n = Math.round(MUSIC_SR / hz(midi)), loop = new Float32Array(n), len = Math.floor(sec * MUSIC_SR), s0 = Math.round(at * MUSIC_SR);
    let y = 0; for (let i = 0; i < n; i++) loop[i] = y += (Math.random() * 2 - 1 - y) * .28;
    for (let i = 0, j = 0; i < len; i++) {
      const k = (j + 1) % n, v = loop[j]; loop[j] = (v + loop[k]) * .4982; j = k;
      out[(s0 + i) % N] += v * vol * 1.5 * Math.min(1, i / 60, (len - i) / 1500);
    }
  };
  // 手風琴ふうの、やわらかい音
  const reed = (at, midi, vol, sec) => {
    const w = 2 * Math.PI * hz(midi) / MUSIC_SR, len = Math.floor((sec + .25) * MUSIC_SR), s0 = Math.round(at * MUSIC_SR);
    for (let i = 0; i < len; i++) {
      const t = i / MUSIC_SR, e = Math.min(1, t / .12) * Math.min(1, (len - i) / MUSIC_SR / .3), a = w * i + .35 * Math.sin(t * 30) * Math.min(1, t);
      out[(s0 + i) % N] += (Math.sin(a) + .38 * Math.sin(2 * a) + .2 * Math.sin(3 * a) + .07 * Math.sin(5 * a) + .4 * Math.sin(a * 1.0035)) * e * vol;
    }
  };
  for (let b = 0; b < BARS; b++) {
    const t = b * 3 * BEAT, c = CHORDS[b];
    pluck(t, c[0], .5, 2.6); pluck(t, c[0] + 12, .22, 2);
    [1, 2, 3, 4, 3].forEach((n, i) => pluck(t + (i + 1) * BEAT / 2, c[n], .23, 1.9));
    if (b % 4 === 3) await rest();
  }
  for (const [b, beat, len, note] of TUNE) reed((b * 3 + beat) * BEAT, note, .085, len * BEAT);
  await rest();
  // 部屋の響き
  const dry = out.slice();
  for (const [d, g] of [[.113, .2], [.197, .15], [.311, .1], [.467, .06]]) { const n = Math.round(d * MUSIC_SR); for (let i = 0; i < N; i++) out[(i + n) % N] += dry[i] * g; }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < N; i++) out[i] *= .8 / peak;
  return out;
}
