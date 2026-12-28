// 最初の説明の短いアニメ：地下へ下りるカゴ、メーターの針、レバーを、同じ時間で動かす。動きは本物の運転と同じ計算
import { TUNING as T } from './tuning.js';
import { Sim, brakeBand } from './sim.js';

const SPEED = 2.2, SHORT = 6, HOLD = 2.2; // 何倍速か、何m手前で止まるか、終わりの間（秒）
let film = null;
function shoot() {
  const go = at => { const s = new Sim(), f = []; s.reset(1, 12, 12); while (f.length < 4000) { s.lever = s.s < at ? 1 : -1; s.step(1 / 60); f.push([s.s, s.lever]); if (s.v <= 0 && s.lever < 0) break; } return f; };
  let lo = 100, hi = T.depth; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, f = go(m); if (f[f.length - 1][0] < T.depth - SHORT) lo = m; else hi = m; }
  const f = go(lo), end = f[f.length - 1][0]; film = [];
  for (let i = 0; i < f.length; i += SPEED) film.push([...f[Math.floor(i)], f[Math.floor(i)][1] > 0 ? 0 : 1]);
  for (let i = 0; i < 40; i++) film.push([end, 0, 2]);
  for (let i = 1; i <= 90; i++) { const k = i / 90; film.push([end + (T.depth - end) * k * k * (3 - 2 * k), i < 80 ? .4 : 0, 2]); }
  for (let i = 0; i < HOLD * 60; i++) film.push([T.depth, 0, 3]);
}
const P = (cx, cy, r, a) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r].map(v => v.toFixed(1)).join(' ');
const small = d => (-140 + d / T.depth * 280) * Math.PI / 180, Y = d => 22 + d / T.depth * 106; // Y: 竪坑の絵の中の高さ（カゴの床）

export function drawDemo() {
  const [far, near] = brakeBand(T.depth), X = 176, C = 82, a = small(T.depth - far), b = small(T.depth - near), e = small(T.depth);
  let ticks = ''; for (let i = 0; i < 12; i++) ticks += `<path d="M${P(X, C, 62, i / 6 * Math.PI)}L${P(X, C, i % 3 ? 57 : 53, i / 6 * Math.PI)}" stroke="#201a14" stroke-width="${i % 3 ? 1.5 : 3}"/>`;
  return `<svg class="demo" viewBox="0 0 330 160" direction="ltr" aria-hidden="true">
<path d="M0 22H16M84 22H104" stroke="#8a7a62" stroke-width="5"/><path d="M16 22H84V160H16z" fill="#3a2c22"/>
<path d="M16 ${Y(T.depth - far)}H84V${Y(T.depth - near)}H16z" fill="#f08a1d"/><path d="M8 ${Y(T.depth)}H92" stroke="#b3261e" stroke-width="5"/>
<path class="rope" stroke="#cdbf9d" stroke-width="1.5"/><g class="twin" opacity=".75"><path d="M57-21H81V0H57z" fill="#5e7a66" stroke="#f3e6c8" stroke-width="1.500"/><path d="M60-17H78V-3H60z" fill="#241811"/></g><path class="rope2" stroke="#cdbf9d" stroke-width="1.500"/><g class="cage"><path d="M20-21H52V0H20z" fill="#5e7a66" stroke="#f3e6c8" stroke-width="1.5"/><path d="M24-17H48V-3H24z" fill="#241811"/><circle cx="36" cy="-11.500" r="3.500" fill="#e0a57c"/><path d="M31-3q0-5 5-5t5 5z" fill="#c9673a"/></g>
<circle cx="${X}" cy="${C}" r="69" fill="#c9973f"/><circle cx="${X}" cy="${C}" r="64" fill="#f7ecd0"/>${ticks}
<path d="M${P(X, C + 7, 37, a)}A37 37 0 0 1 ${P(X, C + 7, 37, b)}" fill="none" stroke="#f08a1d" stroke-width="9"/><path d="M${P(X, C + 7, 31, e)}L${P(X, C + 7, 42, e)}" stroke="#b3261e" stroke-width="4"/>
<path d="M${X} ${C - 50}l-7-13h14z" fill="#b3261e"/>
<path class="blue" d="M${X - 4} ${C + 13}h8l-2-26-2-13-2 13z" fill="#1f6fb5"/><path class="long" d="M${X - 2.5} ${C + 12}h5l-1-46-1.500-14-1.500 14z" fill="#16120e"/><circle cx="${X}" cy="${C}" r="4" fill="#c9973f"/>
<rect x="274" y="22" width="34" height="120" rx="9" fill="#c9973f"/><rect x="286" y="32" width="10" height="100" rx="5" fill="#241811"/><path d="M291 6l9 11h-18z" fill="#4d8a55" class="up"/><path d="M291 158l9-11h-18z" fill="#f08a1d" class="dn"/>
<g class="knob"><rect x="266" y="70" width="50" height="24" rx="12" fill="#2b2b30"/><rect x="274" y="75" width="20" height="5" rx="2.500" fill="#77777e"/></g>
<g class="done" opacity="0"><circle cx="50" cy="70" r="19" fill="#3f8049"/><path d="M41 70l7 7 12-14" fill="none" stroke="#fff" stroke-width="5"/></g></svg>`;
}
// root の中の絵を、t 秒目の姿にする
export function playDemo(root, t) {
  if (!film) shoot();
  const [d, lever, step] = film[Math.floor(t * 60) % film.length], $ = c => root.querySelector('.demo .' + c), X = 176, C = 82;
  $('cage').setAttribute('transform', `translate(0 ${Y(d).toFixed(2)})`); $('rope').setAttribute('d', `M36 0V${Math.max(0, Y(d) - 21).toFixed(2)}`);
  $('twin').setAttribute('transform', `translate(0 ${Y(T.depth - d).toFixed(2)})`); $('rope2').setAttribute('d', `M69 0V${Math.max(0, Y(T.depth - d) - 21).toFixed(2)}`);
  $('blue').setAttribute('transform', `rotate(${(-140 + d / T.depth * 280).toFixed(2)} ${X} ${C + 7})`); $('long').setAttribute('transform', `rotate(${(d / T.dialTurn * 360 % 360).toFixed(2)} ${X} ${C})`);
  $('knob').setAttribute('transform', `translate(0 ${-lever * 36})`); $('up').setAttribute('opacity', lever > 0 ? 1 : .25); $('dn').setAttribute('opacity', lever < 0 ? 1 : .25); $('done').setAttribute('opacity', step === 3 ? 1 : 0);
  root.querySelectorAll('li').forEach((l, i) => l.classList.toggle('now', i === step));
}
