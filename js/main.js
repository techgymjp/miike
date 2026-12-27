import * as THREE from '../vendor/three.module.min.js';
import { TUNING as T } from './tuning.js';
import { Sim, band } from './sim.js';
import { audio } from './audio.js';
import { buildRoom } from './room.js';
import { buildLanding } from './landing.js';
import { LANGS, dict, detect, URL_GAME } from './i18n.js';

const $ = id => document.getElementById(id), body = document.body;
const store = { get(k) { try { return localStorage.getItem('makiage.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('makiage.' + k, v); } catch {} } };
const params = new URLSearchParams(location.search);

// ---- 言語 ----
let t, lang;
function setLang(code) {
  lang = code; t = dict(code);
  document.documentElement.lang = code; document.documentElement.dir = code === 'ar' || code === 'ur' ? 'rtl' : 'ltr';
  document.title = code === 'ja' ? '炭鉱ゲーム：見えないカゴを地下264mで止める' : t.title;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-aria]').forEach(e => e.setAttribute('aria-label', t[e.dataset.aria]));
  if (ready) $('start').lastElementChild.textContent = t.start;
}
let ready = false;
$('lang').innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
const asked = [params.get('lang'), store.get('lang')].find(c => c && LANGS[c]);
setLang(asked || detect(navigator.languages || [navigator.language]));
$('lang').value = lang;
$('lang').onchange = e => { setLang(e.target.value); store.set('lang', lang); };

// ---- 描画。スマホは解像度を抑え、重ければさらに下げる ----
const phone = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
// 坑口（上）と坑底（下）。2台は同時に止まるので、同時に見せる
const room = buildRoom(), top = buildLanding(false), pit = buildLanding(true);
top.stepSound = pit.stepSound = () => audio.play('step', .2 + Math.random() * .12, .9 + Math.random() * .25);
renderer.autoClear = false;
let laid = -1, panel = 0; // panel: 結果の札が占める高さ（0〜1で動く）
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  room.resize(w / h); laid = -1;
}
addEventListener('resize', resize); resize();
// 縦長なら上下、横長なら左右に2つの場面を並べる
function drawLandings() {
  const w = innerWidth, h = innerHeight, wide = w > h;
  const H = wide ? h : Math.round(h - $('result').offsetHeight * panel * panel * (3 - 2 * panel));
  const vw = wide ? w / 2 - 2 : w, vh = wide ? h : H / 2 - 2;
  if (laid !== H) {
    laid = H; top.resize(vw / vh); pit.resize(vw / vh);
    $('pUp').style.cssText = `top:calc(10px + var(--st));left:${wide ? 25 : 50}%`;
    $('pDown').style.cssText = wide ? 'top:10px;left:75%' : `top:${H / 2 + 10}px;left:50%`;
  }
  renderer.setScissorTest(false); renderer.setClearColor(0); renderer.clear();
  renderer.setScissorTest(true);
  for (const [s, x, y] of wide ? [[top, 0, 0], [pit, w / 2 + 2, 0]] : [[top, 0, h - vh], [pit, 0, h - H]]) {
    renderer.setViewport(x, y, vw, vh); renderer.setScissor(x, y, vw, vh); renderer.render(s.scene, s.camera);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
}
const both = (...a) => { top.update(...a); pit.update(...a); };

// ---- レバー ----
const sim = new Sim();
let lever = 0, dragging = null, key = 0, allow = false;
const L = $('lever'), knob = $('knob'), arm = $('arm'), slot = $('slot');
function leverFrom(e) { const r = slot.getBoundingClientRect(); lever = Math.max(-1, Math.min(1, -(e.clientY - r.top - r.height / 2) / (r.height / 2 - 26))); }
L.addEventListener('pointerdown', e => { if (dragging !== null) return; e.preventDefault(); dragging = e.pointerId; L.setPointerCapture(e.pointerId); leverFrom(e); });
L.addEventListener('pointermove', e => { if (e.pointerId === dragging) leverFrom(e); });
const drop = e => { if (e.pointerId === dragging) { dragging = null; lever = 0; } };
L.addEventListener('pointerup', drop); L.addEventListener('pointercancel', drop); L.addEventListener('lostpointercapture', drop);
addEventListener('contextmenu', e => { if (e.target.closest('#lever,#view')) e.preventDefault(); });
const KEY = { ArrowUp: 1, KeyW: 1, ArrowDown: -1, KeyS: -1 };
addEventListener('keydown', e => {
  if (body.dataset.view !== 'play') return;
  if (KEY[e.code]) { key = KEY[e.code]; e.preventDefault(); }
  if (e.code === 'Enter' && !e.repeat && mode === 'result' && document.activeElement?.tagName !== 'BUTTON') next();
});
addEventListener('keyup', e => { if (KEY[e.code] === key) key = 0; });
let slotH = 0, drawn = 9;
function drawLever(dt) {
  if (dragging === null) lever += Math.max(-dt * 5, Math.min(dt * 5, key - lever));
  if (lever === drawn && slotH) return;
  if (!slotH) slotH = slot.clientHeight / 2 - 26;
  drawn = lever;
  knob.style.transform = `translateY(${-lever * slotH}px)`; arm.style.transform = `scaleY(${-lever * slotH})`;
  L.setAttribute('aria-valuenow', Math.round(lever * 100));
}
addEventListener('resize', () => { slotH = 0; });

// ---- 1回の流れ ----
let mode = 'title', clock = 0, way = 1, fixed = false, gap = 0, grade = 1, clean = 0, braking = false, runs = 0;
let best = parseFloat(store.get('best')); if (!(best >= 0)) best = Infinity;
const go = m => { mode = m; clock = 0; };
const say = (text = '', warn = false) => { $('msg').textContent = text; $('msg').classList.toggle('warn', warn); };
const cm = m => `${(Math.abs(m) * 100).toFixed(1)} ${t.cm}`;
const allowLever = on => { allow = on; L.classList.toggle('off', !on); };

// 人数の決め方。はじめの4回で、重さとつり合いの違いを順に見せる
const LOADS = [[12, 12], [25, 24], [22, 3], [3, 22]], rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const kinds = [() => [rnd(2, 5), rnd(2, 5)], () => [rnd(22, 25), rnd(22, 25)], () => [rnd(19, 25), rnd(2, 6)], () => [rnd(2, 6), rnd(19, 25)], () => [rnd(8, 17), rnd(8, 17)]];
let load = LOADS[0], kind = -1;
function newLoad() {
  if (runs < LOADS.length) { load = LOADS[runs]; return; }
  let k; do k = rnd(0, kinds.length - 1); while (k === kind);
  kind = k; load = kinds[k]();
}
function unsplit() { body.classList.remove('split'); $('pUp').style.cssText = $('pDown').style.cssText = ''; panel = 0; laid = -1; }

function begin(w) {
  way = w; fixed = false; braking = false; sim.reset(way, ...load);
  unsplit(); $('result').hidden = true; $('cut').style.opacity = 0;
  for (const [id, n, on] of [['pDown', load[0], way > 0], ['pUp', load[1], way < 0]]) { $(id).querySelector('i').textContent = n; $(id).classList.toggle('on', on); }
  say(); allowLever(false); audio.pit(false); slotH = 0; go('bell');
}
function next() { if (mode !== 'result') return; runs++; newLoad(); begin(-way); }
function toTitle() {
  audio.machine(0, 0, 0, false); audio.pit(false); allowLever(false);
  unsplit(); $('result').hidden = true; $('cut').style.opacity = 0;
  body.dataset.view = 'title'; $('title').hidden = false; sim.reset(1); go('title');
}
function showResult() {
  $('gap').textContent = cm(gap); $('say').textContent = t['r' + grade];
  $('best').textContent = cm(best); $('clean').textContent = clean;
  $('result').hidden = false; go('result');
}

function update(dt) {
  clock += dt;
  if (mode === 'title') { room.show(clock * 1.2); return; }
  if (mode === 'bell') {
    if (clock - dt < .5 && clock >= .5) audio.bell(way > 0 ? 2 : 3);
    if (clock > 1.35) { allowLever(true); if (runs < 2) say(t.hint); go('run'); }
  } else if (mode === 'run') {
    sim.lever = allow ? lever : 0; sim.update(dt);
    if (sim.moved && sim.v > .5 && !sim.safety) say();
    const pull = lever < -T.deadZone && sim.v > .3;
    if (pull && !braking) audio.play('psh', .55);
    braking = pull;
    if (sim.safety && allow) { allowLever(false); audio.play('clunk', .9); }
    audio.machine(sim.v / T.maxSpeed, Math.max(0, lever), sim.air, sim.v > 0);
    if (sim.v === 0 && sim.moved && !sim.rang) { // 止まった瞬間の1回だけ
      sim.rang = true; audio.play('psh', .35, .8); try { navigator.vibrate?.(35); } catch {}
    }
    if (sim.v > 0) sim.rang = false;
    if (sim.stopped) {
      allowLever(false); say(); audio.machine(0, 0, 0, false);
      if (sim.safety) { say(t.safety, true); go('safety'); } else { gap = sim.gap; grade = band(gap); go('quiet'); }
    }
  } else if (mode === 'safety') {
    if (clock > 2.4) begin(way);
  } else if (mode === 'quiet') {
    if (clock > T.silence) {
      if (!grade) { fixed = true; audio.bell(1); sim.beginFix(); say(`${sim.dir * way > 0 ? '↓' : '↑'} ${t.fix}`, true); allowLever(true); go('run'); }
      else { $('cut').style.opacity = Math.min(1, (clock - T.silence) / .2); if (clock > T.silence + .25) { body.classList.add('split'); const g = T.depth - sim.s; pit.prepare(load[0], g, grade); top.prepare(load[1], -g, grade); go('door'); } }
    }
  } else if (mode === 'door') {
    $('cut').style.opacity = Math.max(0, 1 - clock / .25);
    if (clock - dt <= .1 && clock > .1) audio.pit(true);
    const o = Math.max(0, clock - T.doorWait), open = Math.min(1, o / T.doorOpen);
    if (o > 0 && o - dt <= 0) { audio.play('clunk', .55); audio.play('gate', .6, 1.3 / T.doorOpen, .05); }
    both(dt, open * open * (3 - 2 * open), 0, 0);
    if (open >= 1) {
      if (!fixed) clean++;
      if (Math.abs(gap) < best) { best = Math.abs(gap); store.set('best', best); }
      go('walk');
    }
  }
  if (mode === 'walk' || mode === 'result') {
    walk = mode === 'walk' ? clock : walk + dt;
    const p = Math.min(1, Math.max(0, walk - .5) / 1.6);
    if (mode === 'result') panel = Math.min(1, panel + dt * 2.5);
    both(dt, 1, p * p * (3 - 2 * p), Math.max(.001, walk - .15));
    if (mode === 'walk' && clock > T.resultWait) showResult();
  }
  if (mode === 'bell' || mode === 'run' || mode === 'quiet' || mode === 'safety')
    room.show(sim.depth, sim.v > 0 ? Math.sin(performance.now() * .09) * .004 * sim.v / T.maxSpeed : 0);
}
let walk = 0;
const inLanding = () => mode === 'door' || mode === 'walk' || mode === 'result';

let last = 0, slow = 0, frames = 0, spent = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (body.dataset.view === 'help') { last = now; return; }
  const raw = (now - last) / 1000;
  if (mode === 'title' && raw < .03) return;      // タイトルでは描く回数を抑える
  last = now;
  const dt = Math.min(.05, raw);
  drawLever(dt); update(dt);
  if (inLanding()) drawLandings(); else { renderer.clear(); renderer.render(room.scene, room.camera); }
  // 重い端末では解像度を1段ずつ下げる
  if (mode === 'run' && raw < .2) {
    spent += raw; if (++frames === 45) {
      slow = spent / frames > 1 / 45 ? slow + 1 : 0; frames = spent = 0;
      if (slow >= 2 && ratio > .8) { ratio = Math.max(.75, ratio * .8); slow = 0; resize(); }
    }
  }
}

// ---- 画面の部品 ----
function play() {
  audio.start(); $('title').hidden = true; body.dataset.view = 'play'; clean = 0; runs = 0; newLoad(); begin(1);
}
$('start').onclick = () => { if (ready) play(); };
$('howto').onclick = () => { $('title').hidden = true; $('help').hidden = false; $('help').scrollTop = 0; body.dataset.view = 'help'; };
$('back').onclick = () => { $('help').hidden = true; $('title').hidden = false; body.dataset.view = 'title'; };
$('home').onclick = toTitle; $('next').onclick = next;
$('snd').checked = store.get('sound') !== '0'; audio.mute(!$('snd').checked);
$('snd').onchange = e => { audio.mute(!e.target.checked); store.set('sound', e.target.checked ? 1 : 0); };
const lefty = on => body.classList.toggle('lefty', on);
$('lefty').checked = store.get('lefty') === '1'; lefty($('lefty').checked);
$('lefty').onchange = e => { lefty(e.target.checked); store.set('lefty', e.target.checked ? 1 : 0); };
const shareText = () => `${t.post.replace('{g}', cm(gap))}\n${t.title} #techgym\n${URL_GAME}`;
$('share').onclick = async () => {
  const text = shareText();
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); }
  catch { const a = document.createElement('textarea'); a.value = text; body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  $('toast').textContent = t.copied; $('toast').hidden = false; setTimeout(() => { $('toast').hidden = true; }, 1600);
};
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); lever = key = 0; dragging = null; });

// ---- 準備：音を作り終え、両方の場面を1度描いてから始められるようにする ----
if (params.has('test')) window.__game = { sim, get mode() { return mode; }, get ratio() { return ratio; }, get gap() { return gap; }, renderer, T, get load() { return load; }, set load(v) { load = v; }, begin, shareText };
top.prepare(25, 0, 1); pit.prepare(25, 0, 1); room.show(0);
drawLandings(); unsplit(); renderer.render(room.scene, room.camera);
requestAnimationFrame(frame);
audio.load(p => { $('bar').style.transform = `scaleX(${p})`; }).then(() => {
  ready = true; $('start').disabled = false; $('start').lastElementChild.dataset.t = 'start'; $('start').lastElementChild.textContent = t.start;
});
