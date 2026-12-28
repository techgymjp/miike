import * as THREE from '../vendor/three.module.min.js';
import { TUNING as T } from './tuning.js';
import { Sim, band, brakeBand } from './sim.js';
import { audio } from './audio.js';
import { buildRoom } from './room.js';
import { drawDemo, playDemo } from './demo.js';
import { buildLanding } from './landing.js';
import { LANGS, dict, detect, URL_GAME } from './i18n.js';
import { NAMES } from './day.js';
import { familiarFaces, nameTags } from './people.js';
import { buildTea } from './tea.js';
import { dayCard } from './card.js';
import { today, dailyRide } from './daily.js';
import { Ads } from './ads.js';

const $ = id => document.getElementById(id), body = document.body;
const store = { get(k) { try { return localStorage.getItem('makiage.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('makiage.' + k, v); } catch {} } };
const params = new URLSearchParams(location.search);

document.querySelector('#intro .film').innerHTML = drawDemo();
$('howHere').append(document.querySelector('#intro .how').cloneNode(true)); // 遊び方のはじめにも、同じ絵と手順を出す

// ---- 言語 ----
let t, lang;
function setLang(code) {
  lang = code; t = dict(code);
  document.documentElement.lang = code; document.documentElement.dir = code === 'ar' || code === 'ur' ? 'rtl' : 'ltr';
  document.title = code === 'ja' ? '炭鉱ゲーム：見えないカゴを地下264mで止める' : t.title;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  document.querySelectorAll('[data-aria]').forEach(e => e.setAttribute('aria-label', t[e.dataset.aria]));
  if (ready) $('start').lastElementChild.textContent = t.start;
  $('privacy').href = `https://techgym.jp/privacy-policy${code === 'ja' ? '' : '-en'}/`;
}
let ready = false;
const faces = familiarFaces(), names = () => lang === 'ja' ? NAMES.ja : NAMES.other;
$('lang').innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
const asked = [params.get('lang'), store.get('lang')].find(c => c && LANGS[c]);
setLang(asked || detect(navigator.languages || [navigator.language]));
$('lang').value = lang;
nameTags(faces, names());
$('lang').onchange = e => { setLang(e.target.value); nameTags(faces, names()); words(); store.set('lang', lang); };

// ---- 描画。スマホは解像度を抑え、重ければさらに下げる ----
const phone = matchMedia('(pointer:coarse)').matches;
// 軽い表示：なめらかな縁どりをやめ、細かさを下げ、1秒30回の描画にそろえる
let lite = store.get('lite') ? store.get('lite') === '1' : (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 2;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !lite, powerPreference: 'high-performance' }); }
catch (e) { $('start').lastElementChild.dataset.t = 'nogl'; $('start').lastElementChild.textContent = t.nogl; throw e; }
const fullRatio = () => lite ? Math.min(devicePixelRatio || 1, 1) : Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
let ratio = fullRatio();
// 坑口（上）と坑底（下）。2台は同時に止まるので、同時に見せる
const room = buildRoom(), top = buildLanding(false), pit = buildLanding(true), tea = buildTea();
const words = () => { document.querySelectorAll('.key [data-t=lBrake]').forEach(e => { e.textContent = t.lBrake.replace('\n', /^(ja|zh|th)/.test(lang) ? '' : ' '); }); room.words(t.lBrake, t.lStop, document.documentElement.dir === 'rtl'); }; words();
top.stepSound = pit.stepSound = () => audio.play('step', .2 + Math.random() * .12, .9 + Math.random() * .25);
renderer.autoClear = false;
// 影：軽くする設定では付けない。動きがゆっくりなお茶の場面は、影を3コマに1回だけ作り直す
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const shade = on => { for (const s of [top, pit, tea]) s.shadows = on; };
shade(!lite); let shadeN = 0;
let laid = -1, panel = 0; // panel: 結果の札が占める高さ（0〜1で動く）
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  room.resize(w / h); laid = -1;
}
addEventListener('resize', resize); resize();
// 縦長なら上下、横長なら左右に2つの場面を並べる
function drawTea() {
  const w = innerWidth, h = innerHeight, H = Math.max(120, h - $('shift').offsetHeight + 14);
  if (laid !== H) { laid = H; tea.resize(w / H); }
  renderer.shadowMap.autoUpdate = false; if (shadeN++ % 3 === 0 || clock < .1) renderer.shadowMap.needsUpdate = true;
  renderer.setClearColor(0); renderer.clear(); renderer.setViewport(0, h - H, w, H); renderer.render(tea.scene, tea.camera); renderer.shadowMap.autoUpdate = true; renderer.setViewport(0, 0, w, h);
}
// 坑底を歩く人の1枚。描いた直後に写し取る
function snapshot() {
  const w = innerWidth, h = innerHeight, wide = w > h, k = renderer.domElement.width / w;
  const [x, y, W, H] = solo ? [0, 0, w, h] : wide ? [w / 2 + 2, 0, w / 2 - 2, h] : [0, h / 2 + 2, w, h / 2 - 2];
  const c = document.createElement('canvas'); c.width = 1080; c.height = 900;
  const r = Math.min(W / 1080, H / 900), sw = 1080 * r, sh = 900 * r;
  c.getContext('2d').drawImage(renderer.domElement, (x + (W - sw) / 2) * k, (y + (H - sh) / 2) * k, sw * k, sh * k, 0, 0, 1080, 900);
  return c;
}
function drawLandings() {
  const w = innerWidth, h = innerHeight, wide = w > h;
  if (solo) { // 今日の一往復は、坑底だけを大きく映す
    const H = wide ? h : Math.round(h - $('solo').offsetHeight * panel * panel * (3 - 2 * panel));
    if (laid !== H) { laid = H; pit.resize(w / H); $('pDown').style.cssText = 'top:calc(10px + var(--st));left:50%'; }
    renderer.setClearColor(0); renderer.clear(); renderer.setViewport(0, h - H, w, H); renderer.render(pit.scene, pit.camera); renderer.setViewport(0, 0, w, h);
    return;
  }
  const H = wide ? h : Math.round(h - $('result').offsetHeight * panel * panel * (3 - 2 * panel));
  const vw = wide ? w / 2 - 2 : w, vh = wide ? h : H / 2 - 2;
  if (laid !== H) {
    laid = H; top.resize(vw / vh); pit.resize(vw / vh);
    $('pUp').style.cssText = `top:calc(10px + var(--st));left:${wide ? 25 : 50}%`;
    $('pDown').style.cssText = wide ? 'top:10px;left:75%' : `top:${H / 2 + 10}px;left:50%`;
  }
  renderer.setScissorTest(false); renderer.setClearColor(0); renderer.clear();
  renderer.setScissorTest(true);
  shadeN++; renderer.shadowMap.autoUpdate = false;
  for (const [s, x, y] of wide ? [[top, 0, 0], [pit, w / 2 + 2, 0]] : [[top, 0, h - vh], [pit, 0, h - H]]) {
    if ((shadeN + (s === pit)) % 2 === 0 || mode !== 'walk' && mode !== 'result') renderer.shadowMap.needsUpdate = true; // 影は、上と下を1コマおきに作り直す
    renderer.setViewport(x, y, vw, vh); renderer.setScissor(x, y, vw, vh); renderer.render(s.scene, s.camera);
  }
  renderer.shadowMap.autoUpdate = true; renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
}
const both = (...a) => { if (!solo) top.update(...a); pit.update(...a); };
let solo = null; // 今日の一往復をしている間だけ { date, goal, load, fixes }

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
  if (e.code === 'Enter' && !e.repeat && mode === 'failed' && document.activeElement?.tagName !== 'BUTTON') retry();
  if (e.code === 'Enter' && !e.repeat && !solo && mode === 'result' && document.activeElement?.tagName !== 'BUTTON') next();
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

// ---- 一時停止と広告（広告はアプリ版だけ。Web 版では何も出ない） ----
const cap = window.Capacitor, native = !!cap?.isNativePlatform?.(), plugin = n => native ? cap.Plugins?.[n] : null;
// 全画面広告を出す所。企画書の決まりで、1日（6回の運転）の区切りだけ。お茶の画面から出る時に、間引かず毎回出す
const AD_AT = { start: false, title: false, resume: false, again: true };
const RIDING = ['bowing', 'bell', 'run', 'quiet', 'door', 'walk', 'safety'];
let paused = false, adBusy = false;
const hush = () => audio.sleep(document.hidden || paused || Ads.showing);
Ads.hooks.sound = hush;
async function withAd(at, then) {
  if (adBusy) return;
  if (Ads.available && AD_AT[at]) {
    adBusy = true; body.classList.add('wait');
    try { await Ads.showInterstitial(3000); } catch {}
    adBusy = false; body.classList.remove('wait');
  }
  then();
}
function pause() {
  if (paused || adBusy) return;
  paused = true; lever = key = 0; dragging = null; $('pause').hidden = false; hush();
}
function unpause() { paused = false; $('pause').hidden = true; hush(); }
const resume = () => withAd('resume', unpause);
const goHome = () => withAd(mode === 'tea' ? 'again' : 'title', () => { unpause(); toTitle(); });

// ---- 広告を見て、うまくいかなかった運転をやり直す（1日5回まで） ----
const REDO_MAX = 5;
let redoUsed = 0, before = null;
const offer = { wait: 0, left: 0 };
function offerRedo(failed) { offer.left = 0; offer.wait = failed && Ads.canReward && redoUsed < REDO_MAX ? 2.5 : 0; }
function closeRedo() { offer.wait = offer.left = 0; $('redo').hidden = true; }
function updateRedo(dt) { // 結果を見届けてから出し、数秒で消える
  if (adBusy) return;
  if (offer.wait > 0 && (offer.wait -= dt) <= 0) {
    offer.left = 8; $('redoGo').textContent = t.redo; $('redoNote').textContent = t.redoNote.replace('{n}', REDO_MAX - redoUsed); $('redo').hidden = false;
  } else if (offer.left > 0) {
    if ((offer.left -= dt) <= 0) closeRedo(); else $('redoSkip').textContent = t.redoSkip.replace('{s}', Math.ceil(offer.left));
  }
}
$('redoSkip').onclick = closeRedo;
$('redoGo').onclick = async () => {
  if (adBusy || mode !== 'result') return;
  adBusy = true; body.classList.add('wait'); $('redoGo').textContent = t.redoWait;
  let r = 'unavailable'; try { r = await Ads.showRewarded(); } catch {}
  adBusy = false; body.classList.remove('wait');
  if (r === 'unavailable') { $('redoGo').textContent = t.redoFail; offer.left = 2; return; }
  closeRedo();
  if (r !== 'rewarded') return;
  redoUsed++; ({ clean, best, bestTook, photo } = before); snap = false; resetTime(); begin(way); // 成績を戻し、同じ人数と向きで
};

// ---- 1回の流れ ----
let mode = 'title', clock = 0, way = 1, fixed = false, gap = 0, grade = 1, clean = 0, braking = false, runs = 0, best = Infinity, photo = null, snap = false, card = null;
const RIDES = 6; // 1日の運転の回数
const go = m => { mode = m; clock = 0; };
let said = null;
const say = (text = '', warn = false) => { if (said === text + warn) return; said = text + warn; $('msg').textContent = text.replace(/。(?=.)/g, '。\n'); $('msg').classList.toggle('warn', warn); };
const cm = m => `${(Math.abs(m) * 100).toFixed(1)} ${t.cm}`;
// かかった秒数。動き出してから、最後に止まった時まで（位置直しと、やり直しの時間も入る）
let ticking = false, elapsed = 0, took = 0, bestTook = 0;
const resetTime = () => { ticking = false; elapsed = took = 0; firstStop = null; };
const secs = s => s > 0 ? `${s.toFixed(1)} ${t.sec}` : '';
function withTime(el, text, s) { // 段差の横に、少し小さく秒数を並べる
  el.textContent = text;
  if (s > 0) { const e = document.createElement('span'); e.className = 'secs'; e.textContent = secs(s); el.append(' ', e); }
  // 単位が長い言語でも1行に収める（見えている時だけ測れる）
  el.style.fontSize = ''; let px = parseFloat(getComputedStyle(el).fontSize);
  while (el.clientWidth && el.scrollWidth > el.clientWidth && px > 11) el.style.fontSize = `${px -= 1}px`;
}
const timeLine = s => s > 0 ? `⏱ ${secs(s)}\n` : '';
// ---- 分かるようにする：最初の1回の手ほどきと、結果のひとこと ----
let firstStop = null, brakeAt = null, called = false, tip = ''; // firstStop: 1回目に止まった所から終点まで（m、行きすぎは負）
const cue = way => { way ? L.dataset.cue = way : delete L.dataset.cue; };
const count = k => parseInt(store.get(k)) || 0;
const novice = () => count('taught') < 3;              // はじめの3回は、倒す瞬間も教える
const learning = () => novice() || count('opened') < 3; // 1回で扉が開くのを3度できるまで、やることを出し続ける
const learned = () => { store.set('taught', count('taught') + 1); if (!fixed) store.set('opened', count('opened') + 1); };
// 今すぐ下いっぱいに倒したら、どこで止まるか。手ほどきの合図にだけ使い、画面には出さない
function stopIfBraked() { const g = Object.assign(new Sim(), sim); g.lever = -1; for (let i = 0; i < 2400 && g.v > 0; i++) g.step(1 / 240); return g.s; }
function guide() {
  if (!novice()) { // 目安の帯だけを伝える
    if (!sim.moved) say(t.cUp); else if (lever < -T.deadZone) called = true;
    if (sim.moved) called ? say() : say(tip && sim.s < sim.goal * .3 ? tip : t.cHold);
    return;
  }
  if (!called && sim.moved && stopIfBraked() + sim.v * .4 >= sim.goal) { called = true; try { navigator.vibrate?.(60); } catch {} }
  if (called) { sim.v > 3 ? say(t.cNow, true) : say(); cue(sim.v > 3 && lever > -.5 ? 'dn' : ''); }
  else { const push = lever < .5; say(push ? t.cUp : tip && sim.s < sim.goal * .3 ? tip : t.cHold); cue(push ? 'up' : ''); }
}
function tipLine() {
  if (firstStop === null) return '';
  const a = Math.abs(firstStop), m = `\u2066${a < 1 ? cm(a) : a.toFixed(1) + ' m'}\u2069`;
  return firstStop === -Infinity ? t.late : a <= T.gapMax ? t.first : (firstStop > 0 ? t.short : t.over).replace('{m}', m);
}
function explain(box) { // 目盛りの針と、次はどうするか
  const g = Math.abs(gap), at = [0, T.gapPerfect, T.gapStep, T.gapMax], i = Math.max(1, Math.min(3, band(gap) || 3));
  box.querySelector('.meter i').style.left = `${Math.min(99, (i - 1 + (g - at[i - 1]) / (at[i] - at[i - 1])) * 100 / 3)}%`;
  box.querySelector('.tip').textContent = tipLine();
}
const allowLever = on => { if (!on) cue(''); allow = on; L.classList.toggle('off', !on); };

// 人数の決め方。はじめの4回で、重さとつり合いの違いを順に見せる
const LOADS = [[12, 12], [25, 24], [22, 3], [3, 22]], rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const kinds = [() => [rnd(2, 5), rnd(2, 5)], () => [rnd(22, 25), rnd(22, 25)], () => [rnd(19, 25), rnd(2, 6)], () => [rnd(2, 6), rnd(19, 25)], () => [rnd(8, 17), rnd(8, 17)]];
let load = LOADS[0], plan = [], under = new Set(), cast = [[], []];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function newDay() {
  runs = 0; clean = 0; redoUsed = 0; best = Infinity; bestTook = 0; photo = card = null; under.clear();
  const any = shuffle(kinds.map(f => f()));
  plan = store.get('days') ? [...any, kinds[rnd(1, 3)]()] : [...LOADS, ...any.slice(0, 2)];
}
// 顔なじみは、朝に下り、あとで上がってくる
function newLoad() {
  resetTime(); before = { clean, best, bestTook, photo };
  load = plan[runs];
  const up = shuffle([...under]).slice(0, Math.min(3, load[1]));
  const down = shuffle([0, 1, 2, 3, 4, 5].filter(i => !under.has(i))).slice(0, Math.min(3, load[0]));
  down.forEach(i => under.add(i)); up.forEach(i => under.delete(i));
  cast = [down, up].map(a => a.sort((x, y) => x - y).map(i => faces[i])); // ゲンがいれば先頭
}
function unsplit() { body.classList.remove('split'); $('pUp').style.cssText = $('pDown').style.cssText = ''; panel = 0; laid = -1; }

function begin(w) {
  way = w; fixed = false; braking = called = false; sim.reset(way, ...load, solo ? solo.goal : T.depth); room.target(way > 0 ? sim.goal : 0, way, ...brakeBand(sim.goal)); room.chalk(brakeAt === null ? null : way > 0 ? sim.goal - brakeAt : brakeAt); body.classList.toggle('solo', !!solo);
  unsplit(); $('result').hidden = $('failed').hidden = true; $('cut').style.opacity = 0;
  for (const [id, n, on] of [['pDown', load[0], way > 0], ['pUp', load[1], way < 0]]) { $(id).querySelector('i').textContent = n; $(id).classList.toggle('on', on); }
  $('count').textContent = solo ? `${solo.goal} m` : `${runs + 1}/${RIDES}`;
  tip = !solo && !store.get('days') && plan[runs] === LOADS[runs] ? ['', t.tHeavy, t.tFast, t.tSlow][runs] || '' : '';
  say(solo ? stopAt() : tip || (learning() ? t.cGoal : '')); allowLever(false); audio.pit(false); slotH = 0; go('bell');
}
// 同じ人数でもう一度。失敗した運転は「直さず開いた」に数えない
function retry() { if (mode !== 'failed' || adBusy || paused) return; if (solo) solo.fixes++; begin(way); fixed = true; }
function next() { if (mode !== 'result' || adBusy || paused) return; closeRedo(); if (++runs >= RIDES) { endDay(); return; } newLoad(); begin(-way); }

// ---- 今日の一往復 ----
const stopAt = () => t.stopAt.replace('{m}', solo.goal);
const past = () => { try { return JSON.parse(store.get('daily')) || {}; } catch { return {}; } };
const md = d => d.slice(5).replace('-', '/');
function startSolo() {
  const date = today(), done = past()[date], ride = dailyRide(date);
  solo = { date, ...ride, fixes: 0 }; card = photo = null;
  $('title').hidden = true; body.dataset.view = 'play'; allowLever(false);
  if (done) { // もう済んでいる日は、結果だけを見せる
    gap = done.mm / 1000; solo.fixes = done.fix; took = +done.sec || 0; body.classList.add('quietly'); $('count').textContent = '';
    room.target(solo.goal, 1); room.show(solo.goal - gap); showSolo(); go('soloDone'); return;
  }
  runs = 0; load = ride.load; resetTime();
  const who = shuffle([0, 1, 2, 3, 4, 5]).slice(0, Math.min(3, load[0])).sort((a, b) => a - b); cast = [who.map(i => faces[i]), []];
  begin(1);
}
function saveSolo() {
  learned();
  const p = past(); p[solo.date] = { mm: Math.round(sim.gap * 1000), fix: solo.fixes, sec: Math.round(took * 10) / 10 };
  for (const d of Object.keys(p).sort().slice(0, -7)) delete p[d];
  store.set('daily', JSON.stringify(p));
}
function showSolo() {
  const mm = Math.round(Math.abs(gap) * 1000);
  $('solo').hidden = false;
  $('sWhen').textContent = `${t.daily}  ${md(solo.date)}`; withTime($('sGap'), `${mm} mm`, took); $('sSay').textContent = t['r' + (band(gap) || 3)];
  explain($('solo'));
  $('sFix').textContent = `${solo.goal} m ・ ${t.fixes} ${solo.fixes}`;
  $('sPast').innerHTML = Object.entries(past()).filter(([d]) => d !== solo.date).sort().slice(-5).map(([d, r]) => `<span>${md(d)}<b>${Math.abs(+r.mm)} mm</b></span>`).join('');
  $('solo').hidden = false;
  if (photo) dayCard(photo, { big: `${mm} mm`, secs: secs(took), label: `${t.daily} ${md(solo.date)}`, title: t.title, rtl: document.documentElement.dir === 'rtl', url: URL_GAME }).then(b => { card = b; });
}
const soloText = () => `${t.post2.replace('{d}', md(solo.date)).replace('{m}', solo.goal).replace('{g}', Math.round(Math.abs(gap) * 1000))}\n${timeLine(took)}${t.title} #techgym\n${URL_GAME}`;
const markDone = () => { $('tick').hidden = !past()[today()]; };

function morning() {
  room.chalk(null); solo = null; body.classList.remove('solo'); room.target(T.depth, 1);
  audio.pit(false); newDay(); unsplit(); allowLever(false); say(); $('shift').hidden = true; $('result').hidden = true;
  if (!count('taught')) { newLoad(); begin(1); return; } // 初めての時は、一礼を飛ばしてすぐ運転
  $('count').textContent = ''; body.classList.add('quietly'); $('bow').hidden = false; room.show(0); go('bow');
}
// 交代の時間
function endDay() {
  const days = (parseInt(store.get('days')) || 0) + 1; store.set('days', days);
  unsplit(); audio.pit(false); $('result').hidden = true; body.classList.add('quietly'); $('count').textContent = '';
  const who = (days - 1) % 6, first = best <= T.gapPerfect ? t.t1 : clean >= 4 ? t.t2 : t.t3;
  $('talk').textContent = `${first}\n${t['p' + (who + 1)]}`;
  $('talker').textContent = names()[who]; $('dRedo').textContent = redoLine();
  $('shift').hidden = false; withTime($('dBest'), `${Math.round(best * 1000)} mm`, bestTook); $('dClean').textContent = `${clean}/${RIDES}`;
  $('shift').hidden = false; laid = -1; tea.seat(faces, who); audio.play('step', .4, 1.6); go('tea');
  // シェアは押した瞬間に開けるよう、画像を先に作っておく
  dayCard(photo, { big: `${Math.round(best * 1000)} mm`, secs: secs(bestTook), label: t.day, title: t.title, rtl: document.documentElement.dir === 'rtl', url: URL_GAME }).then(b => { card = b; });
}
function toTitle() {
  closeRedo();
  if (mode === 'tea') tea.leave();
  room.chalk(null); solo = null; body.classList.remove('quietly', 'solo'); $('solo').hidden = true; room.target(T.depth, 1); markDone(); $('shift').hidden = true; $('bow').hidden = true;
  audio.machine(0, 0, 0, false); audio.pit(false); allowLever(false);
  unsplit(); $('result').hidden = $('failed').hidden = true; $('cut').style.opacity = 0;
  body.dataset.view = 'title'; $('title').hidden = false; sim.reset(1); go('title');
}
function showResult() {
  $('result').hidden = false;
  withTime($('gap'), cm(gap), took); $('say').textContent = t['r' + grade];
  explain($('result')); learned();
  withTime($('best'), cm(best), bestTook); $('clean').textContent = clean;
  $('next').textContent = runs + 1 >= RIDES ? t.off : t.next;
  offerRedo(fixed || grade === 3);
  go('result');
}

function update(dt) {
  clock += dt;
  if (ticking && (mode === 'run' || mode === 'quiet' || mode === 'safety')) elapsed += dt;
  room.say((mode === 'bell' || mode === 'run') && !sim.fixing && !sim.safety && !braking, ['bell', 'run', 'quiet', 'safety', 'failed'].includes(mode));
  if (mode === 'title') { room.show(clock * 1.2); return; }
  if (mode === 'soloDone') return;
  if (mode === 'tea') { tea.update(clock); return; }
  if (mode === 'bow') { room.bow(0, 0); return; }
  if (mode === 'bowing') { // 頭を下げ、上げて、運転台へ向き直る
    const e = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    room.bow(e(clock / .6) - e((clock - 1) / .6), e((clock - 1.6) / .9));
    if (clock > 2.55) { body.classList.remove('quietly'); newLoad(); begin(1); }
    return;
  }
  if (mode === 'bell') {
    if (clock - dt < .5 && clock >= .5) audio.bell(way > 0 ? 2 : 3);
    if (clock > (novice() ? 3 : 1.35)) { allowLever(true); go('run'); }
  } else if (mode === 'run') {
    sim.lever = allow ? lever : 0; sim.update(dt);
    if (sim.v > 0) ticking = true;
    if (learning() && !sim.fixing && !sim.safety) guide();
    else if (learning() && sim.fixing) cue(lever < T.deadZone && sim.v < .1 ? 'up' : '');
    else if (sim.moved && sim.v > .5 && !sim.safety && !(sim.fixing && learning()) && (sim.fixing || !tip || sim.s > sim.goal * .4)) say();
    const pull = lever < -T.deadZone && sim.v > .3;
    if (pull && !braking) { audio.play('psh', .55); if (!sim.fixing && sim.v > 8) brakeAt = sim.goal - sim.s; }
    braking = pull;
    if (sim.safety && allow) { allowLever(false); audio.play('clunk', .9); }
    audio.machine(sim.v / T.maxSpeed, Math.max(0, lever), sim.air, sim.v > 0);
    if (sim.v === 0 && sim.moved && !sim.rang) { // 止まった瞬間の1回だけ
      sim.rang = true; took = elapsed; audio.play('psh', .35, .8); try { navigator.vibrate?.(35); } catch {}
    }
    if (sim.v > 0) sim.rang = false;
    if (sim.stopped) {
      allowLever(false); say(); audio.machine(0, 0, 0, false);
      if (firstStop === null) firstStop = sim.safety ? -Infinity : sim.goal - sim.s;
      if (sim.safety) { say(t.safety, true); go('safety'); } else { gap = sim.gap; grade = band(gap); go('quiet'); }
    }
  } else if (mode === 'safety') {
    if (clock > 1.2) { say(); $('failed').hidden = false; go('failed'); } // 失敗。もう一度か、やめるかは本人が選ぶ
  } else if (mode === 'quiet') {
    if (clock > T.silence) {
      if (!grade) { fixed = true; if (solo) solo.fixes++; audio.bell(1); sim.beginFix(); say(learning() ? t.cCreep : `${sim.dir * way > 0 ? '↓' : '↑'} ${t.fix}`, !learning()); allowLever(true); go('run'); }
      else { $('cut').style.opacity = Math.min(1, (clock - T.silence) / .2); if (clock > T.silence + .25) { body.classList.add('split'); if (solo) saveSolo(); const g = sim.goal - sim.s; pit.prepare(load[0], g, grade, cast[0]); if (!solo) top.prepare(load[1], -g, grade, cast[1]); go('door'); } }
    }
  } else if (mode === 'door') {
    $('cut').style.opacity = Math.max(0, 1 - clock / .25);
    if (clock - dt <= .1 && clock > .1) audio.pit(true);
    const o = Math.max(0, clock - T.doorWait), open = Math.min(1, o / T.doorOpen);
    if (o > 0 && o - dt <= 0) { audio.play('clunk', .55); audio.play('gate', .6, 1.3 / T.doorOpen, .05); }
    both(dt, open * open * (3 - 2 * open), 0, 0);
    if (open >= 1) {
      if (!fixed) clean++;
      if (solo || Math.abs(gap) < best) { best = Math.abs(gap); bestTook = took; snap = true; }
      go('walk');
    }
  }
  if (mode === 'walk' || mode === 'result') {
    walk = mode === 'walk' ? clock : walk + dt;
    const p = Math.min(1, Math.max(0, walk - .5) / 1.6);
    if (mode === 'result') panel = Math.min(1, panel + dt * 2.5);
    both(dt, 1, p * p * (3 - 2 * p), Math.max(.001, walk - .15));
    if (mode === 'walk' && clock > T.resultWait) { if (snap) { snap = false; drawLandings(); photo = snapshot(); } if (solo) { showSolo(); go('result'); } else showResult(); }
  }
  if (mode === 'bell' || mode === 'run' || mode === 'quiet' || mode === 'safety')
    room.show(sim.depth, sim.v > 0 ? Math.sin(performance.now() * .09) * .004 * sim.v / T.maxSpeed : 0);
}
let walk = 0;
const inLanding = () => mode === 'door' || mode === 'walk' || mode === 'result';

let demoFrom = 0, demoLast = 0; const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let last = 0, slow = 0, frames = 0, spent = 0;
let heard = '';
function playMusic() {
  const calm = ['quiet', 'door', 'walk', 'safety'].includes(mode) || (mode === 'run' && sim.moved && sim.v === 0);
  const now = calm ? 'off' : mode === 'run' || mode === 'bell' ? 'ride' : 'rest';
  if (now === heard) return;
  heard = now; now === 'off' ? audio.music(0, .06) : audio.music(now === 'ride' ? T.musicRide : T.musicRest, .7);
}
function frame(now) {
  requestAnimationFrame(frame);
  const menu = body.dataset.view !== 'play' || paused;
  Ads.setBanner(menu || ['result', 'tea', 'soloDone', 'failed'].includes(mode));
  if (body.dataset.view === 'help' && !document.hidden) { // 説明のアニメ。動きを減らす設定では、帯に入った所で止めておく
    demoFrom ||= now;
    if (now - demoLast > 30) { demoLast = now; const on = !$('intro').hidden ? '#intro .how' : !$('help').hidden ? '#howHere .how' : ''; if (on) playDemo(document.querySelector(on), still ? 4.4 : (now - demoFrom) / 1000); }
  } else demoFrom = 0;
  if (body.dataset.view === 'help' || paused) { last = now; return; }
  const raw = (now - last) / 1000;
  if ((mode === 'title' || mode === 'soloDone' || lite) && raw < .028) return;      // タイトルでは描く回数を抑える
  last = now;
  const dt = Math.min(.05, raw);
  drawLever(dt); update(dt);
  // 重い端末では解像度を1段ずつ下げる（描く前に変える。後だと画面が一瞬消える）
  if (mode !== 'title' && mode !== 'soloDone' && raw < .2) {
    spent += raw; if (++frames === 45) {
      slow = spent / frames > (lite ? 1 / 24 : 1 / 45) ? slow + 1 : 0; frames = spent = 0;
      if (slow >= 2 && ratio > .8) { ratio = Math.max(.75, ratio * .8); slow = 0; resize(); }
      else if (slow >= 2 && !lite && store.get('lite') === null) { lite = true; slow = 0; shade(false); $('lite').checked = true; } // まだ重ければ、コマ数もそろえる
    }
  }
  if (mode === 'result') updateRedo(dt); playMusic();
  if (mode === 'tea') drawTea(); else if (inLanding()) drawLandings(); else { renderer.clear(); renderer.render(room.scene, room.camera); }
}

// ---- 画面の部品 ----
// 初めての人には、何をするゲームかを絵で見せてから始める
function introduce(then) {
  if (store.get('intro2')) { then(); return; }
  $('title').hidden = true; $('intro').hidden = false; body.dataset.view = 'help';
  $('introGo').onclick = () => { store.set('intro2', 1); $('intro').hidden = true; then(); };
}
function play() {
  $('title').hidden = true; body.dataset.view = 'play'; morning();
}
$('start').onclick = () => { if (ready) { audio.start(); withAd('start', () => introduce(play)); } };
$('howto').onclick = () => { $('title').hidden = true; $('help').hidden = false; $('help').scrollTop = 0; body.dataset.view = 'help'; };
$('daily').onclick = () => { if (ready) { audio.start(); past()[today()] ? startSolo() : withAd('start', () => introduce(startSolo)); } };
$('soloHome').onclick = goHome;
// web-only:start
// 資料室は、文章の確認が済むまで隠している（戻し方は README）
$('lib').onclick = async () => {
  const { ARCHIVE } = await import('./archive.js'), [note, ...items] = ARCHIVE[lang];
  $('libNote').textContent = note;
  $('libBody').replaceChildren(...items.map(([h, p]) => { const a = document.createElement('article'), x = document.createElement('h3'), y = document.createElement('p'); x.textContent = h; y.textContent = p; a.append(x, y); return a; }));
  $('title').hidden = true; $('room').hidden = false; $('room').scrollTop = 0; body.dataset.view = 'help';
};
$('libBack').onclick = () => { $('room').hidden = true; $('title').hidden = false; body.dataset.view = 'title'; };
// web-only:end
$('lite').checked = lite;
$('lite').onchange = e => { lite = e.target.checked; shade(!lite); store.set('lite', lite ? 1 : 0); ratio = fullRatio(); resize(); };
markDone();
$('back').onclick = () => withAd('title', () => { $('help').hidden = true; $('title').hidden = false; body.dataset.view = 'title'; });
$('bow').onclick = () => { if (mode === 'bow') { $('bow').hidden = true; audio.play('bell', .3, .5); go('bowing'); } };
$('again').onclick = () => withAd('again', () => { if (mode === 'tea') { tea.leave(); morning(); } });
$('home').onclick = () => { if (Ads.available && RIDING.includes(mode)) pause(); else goHome(); }; // アプリでは、運転中は一時停止を挟む
$('resume').onclick = resume; $('pauseHome').onclick = goHome;
if (native) {
  body.classList.toggle('ad', Ads.hasBanner); $('legal').hidden = false;
  if (window.APP_VERSION !== 'dev') $('ver').textContent = window.APP_VERSION;
  Ads.initDone.then(() => { $('adSet').hidden = !Ads.privacyOptionsRequired; });
  $('adSet').onclick = () => Ads.showPrivacyOptions();
  // 端末の戻るボタン
  plugin('App')?.addListener('backButton', () => {
    if (adBusy || Ads.showing) return;
    if (!$('intro').hidden) { $('intro').hidden = true; toTitle(); }
    else if (!$('help').hidden) $('back').click();
    else if (!$('redo').hidden) closeRedo();
    else if (paused) resume();
    else if (mode === 'failed') goHome();
    else if (RIDING.includes(mode) || mode === 'bow' || (mode === 'result' && !solo)) pause();
    else plugin('App').exitApp();
  });
}
$('next').onclick = next; $('retry').onclick = retry; $('failHome').onclick = goHome;
$('snd').checked = store.get('sound') !== '0'; audio.mute(!$('snd').checked);
$('snd').onchange = e => { audio.mute(!e.target.checked); store.set('sound', e.target.checked ? 1 : 0); };
$('mus').checked = store.get('music') !== '0'; audio.musicSwitch($('mus').checked);
$('mus').onchange = e => { audio.musicSwitch(e.target.checked); store.set('music', e.target.checked ? 1 : 0); };
// タイトルのBGMは、最初に画面へ触れた時から流れる（ブラウザの決まり）
addEventListener('pointerup', () => { if (ready && !paused && !Ads.showing) audio.start(); });
const lefty = on => body.classList.toggle('lefty', on);
$('lefty').checked = store.get('lefty') === '1'; lefty($('lefty').checked);
$('lefty').onchange = e => { lefty(e.target.checked); store.set('lefty', e.target.checked ? 1 : 0); };
const redoLine = () => redoUsed ? t.redoN.replace('{n}', redoUsed) : '';
const shareText = () => `${t.post.replace('{g}', cm(gap))}\n${timeLine(took)}${t.title} #techgym\n${URL_GAME}`;
const dayText = () => `${t.postDay.replace('{g}', Math.round(best * 1000))}\n${timeLine(bestTook)}${redoUsed ? redoLine() + '\n' : ''}${t.title} #techgym\n${URL_GAME}`;
$('share').onclick = () => share(shareText());
$('shareSolo').onclick = () => share(soloText(), card);
$('shareDay').onclick = () => share(dayText(), card);
const base64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
async function shareApp(text, blob) { // アプリでは、Android の共有メニューを出す
  let files;
  try { if (blob) files = [(await plugin('Filesystem').writeFile({ path: 'coal-mine.png', data: await base64(blob), directory: 'CACHE' })).uri]; } catch {}
  try { await plugin('Share').share({ text, files }); } catch {} // 閉じただけでも例外になる
}
async function share(text, blob) {
  if (plugin('Share')) { shareApp(text, blob); return; }
  const files = blob ? [new File([blob], 'coal-mine.png', { type: 'image/png' })] : null;
  if (navigator.share) { try { await navigator.share(files && navigator.canShare?.({ files, text }) ? { files, text } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'coal-mine.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  try { await navigator.clipboard.writeText(text); }
  catch { const a = document.createElement('textarea'); a.value = text; body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  $('toast').textContent = t.copied; $('toast').hidden = false; setTimeout(() => { $('toast').hidden = true; }, 1600);
}
document.addEventListener('visibilitychange', () => { lever = key = 0; dragging = null; if (document.hidden && !Ads.showing && RIDING.includes(mode)) pause(); hush(); });

// ---- 準備：音を作り終え、両方の場面を1度描いてから始められるようにする ----
/* @web-only */ if (params.has('test')) window.__game = { sim, audio, get mode() { return mode; }, get ratio() { return ratio; }, set ratio(v) { ratio = v; resize(); }, get gap() { return gap; }, renderer, T, get load() { return load; }, set load(v) { load = v; }, begin, withTime, shareText, dayText, soloText, get solo() { return solo; }, get lite() { return lite; }, get card() { return card; }, get took() { return took; }, set elapsed(v) { elapsed = v; }, get runs() { return runs; }, get clean() { return clean; }, get redoUsed() { return redoUsed; }, set runs(v) { runs = v; }, get cast() { return cast; } };
room.target(T.depth, 1); top.prepare(25, 0, 1); pit.prepare(25, 0, 1); room.show(0);
drawLandings(); tea.seat(faces, 0); drawTea(); tea.leave(); unsplit(); renderer.render(room.scene, room.camera);
requestAnimationFrame(frame);
audio.load(p => { $('bar').style.transform = `scaleX(${p})`; }).then(() => {
  ready = true; $('start').disabled = false; $('start').lastElementChild.dataset.t = 'start'; $('start').lastElementChild.textContent = t.start;
});
