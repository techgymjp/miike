// 音はすべてこのファイルの計算で作る（外部の音素材は使わない）。
// load() で波形を作り終えてから、遊びを始められるようにする。
import { composeMusic, MUSIC_SR } from './music.js';
const SR = 32000;
const wave = {};
let ctx, master, motor, motorGain, motorLP, hiss, hissGain, bufs = {}, muted = false, tune, tuneGain, level = 0, musicOn = true;

const make = (sec, f) => {
  const a = new Float32Array(Math.floor(sec * SR));
  for (let i = 0; i < a.length; i++) a[i] = f(i / SR, i);
  return a;
};
const noise = () => Math.random() * 2 - 1;
const lowpass = (a, k) => { let y = 0; for (let i = 0; i < a.length; i++) a[i] = y += (a[i] - y) * k; return a; };
const TAU = Math.PI * 2;
const ring = (t, list, d) => list.reduce((s, [f, g, q]) => s + Math.sin(TAU * f * t) * g * Math.exp(-t * d * q), 0);
// 継ぎ目が鳴らないよう、終わりを始まりへ重ねる
const loopable = (a, n) => {
  const m = a.length - n, o = a.slice(0, m);
  for (let i = 0; i < n; i++) { const w = i / n; o[i] = a[i] * Math.sqrt(w) + a[m + i] * Math.sqrt(1 - w); }
  return o;
};

const recipes = {
  bell: () => make(1.5, t => 0.42 * Math.min(1, t * 900) *
    ring(t, [[1480, 1, 1], [1487, .5, 1.1], [2960, .45, 1.9], [4210, .3, 2.8], [6120, .18, 4.5]], 3.2)),
  motor: () => make(2, t => {
    const b = [[50, .5], [100, .42], [150, .2], [200, .16], [300, .1], [400, .06]];
    return b.reduce((s, [f, g]) => s + Math.sin(TAU * f * t) * g, 0) * (0.8 + 0.2 * Math.sin(TAU * 4 * t)) * 0.5;
  }),
  hiss: () => { const a = make(1.7, noise), l = lowpass(a.slice(), .12); return loopable(a.map((x, i) => (x - l[i]) * .4), SR * .3); },
  psh: () => { const a = make(.75, noise), l = lowpass(a.slice(), .15);
    return a.map((x, i) => { const t = i / SR; return (x - l[i]) * .6 * Math.min(1, t * 60) * Math.exp(-t * 7); }); },
  clunk: () => { const n = lowpass(make(.5, noise), .2);
    return n.map((x, i) => { const t = i / SR; return Math.sin(TAU * 74 * t) * .8 * Math.exp(-t * 16) + x * 1.1 * Math.exp(-t * 32) + ring(t, [[410, .2, 1], [933, .12, 1.4]], 14); }); },
  gate: () => { const n = lowpass(make(1.3, noise), .3);
    return n.map((x, i) => { const t = i / SR, r = Math.pow(Math.max(0, Math.sin(TAU * 9 * t)), 8);
      return (x * (.18 + .5 * r) + ring(t % (1 / 9), [[720, .10, 1], [1310, .07, 1]], 40)) * Math.min(1, t * 12) * Math.min(1, (1.3 - t) * 5); }); },
  step: () => { const n = lowpass(make(.16, noise), .22);
    return n.map((x, i) => { const t = i / SR; return x * 1.1 * Math.exp(-t * 38) + Math.sin(TAU * 95 * t) * .35 * Math.exp(-t * 40); }); },
  pit: () => { // 坑底の静けさ：かすかな風と水のしずく
    const n = loopable(lowpass(lowpass(make(4.3, noise), .02), .05), SR * .3).map(x => x * 1.6);
    for (const at of [.9, 2.6]) for (let i = 0; i < SR * .12; i++) {
      const t = i / SR; n[Math.floor(at * SR) + i] += Math.sin(TAU * (1500 + 5200 * t) * t) * .05 * Math.exp(-t * 38);
    }
    return n; },
};

export const audio = {
  get musicNow() { return tuneGain ? tuneGain.gain.value : 0; },
  async load(progress) {
    const names = Object.keys(recipes);
    for (let i = 0; i < names.length; i++) {
      wave[names[i]] = recipes[names[i]]();
      progress((i + 1) / (names.length + 3));
      await new Promise(r => setTimeout(r));
    }
    tune = await composeMusic();
    progress(1);
  },
  // 最初に指が触れた時に呼ぶ（ブラウザの決まり）
  start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    for (const k in wave) { const b = ctx.createBuffer(1, wave[k].length, SR); b.getChannelData(0).set(wave[k]); bufs[k] = b; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : .9; master.connect(ctx.destination);
    const loop = (name, g) => { const s = ctx.createBufferSource(); s.buffer = bufs[name]; s.loop = true; s.connect(g); s.start(); return s; };
    motorLP = ctx.createBiquadFilter(); motorLP.type = 'lowpass'; motorLP.frequency.value = 300;
    motorGain = ctx.createGain(); motorGain.gain.value = 0; motorLP.connect(motorGain).connect(master);
    motor = loop('motor', motorLP);
    hissGain = ctx.createGain(); hissGain.gain.value = 0; hissGain.connect(master); hiss = loop('hiss', hissGain);
    this.pitGain = ctx.createGain(); this.pitGain.gain.value = 0; this.pitGain.connect(master); loop('pit', this.pitGain);
    bufs.music = ctx.createBuffer(1, tune.length, MUSIC_SR); bufs.music.getChannelData(0).set(tune); tune = null;
    tuneGain = ctx.createGain(); tuneGain.gain.value = 0; tuneGain.connect(master); loop('music', tuneGain);
    this.music(level, .8);
    ctx.resume();
  },
  play(name, vol = 1, rate = 1, delay = 0) {
    if (!ctx) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = bufs[name]; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(master); s.start(ctx.currentTime + delay);
  },
  bell(n) { for (let i = 0; i < n; i++) this.play('bell', .8, 1, i * .34); },
  // 速さ（0〜1）、加速の強さ、ブレーキの空気を音へ
  machine(speed, push, air, moving) {
    if (!ctx) return;
    const t = ctx.currentTime;
    motor.playbackRate.setTargetAtTime(.45 + speed * 1.5, t, .04);
    motorLP.frequency.setTargetAtTime(220 + speed * 1500 + push * 500, t, .05);
    motorGain.gain.setTargetAtTime(moving ? .16 + speed * .42 + push * .16 : 0, t, .035);
    hissGain.gain.setTargetAtTime(moving ? air * .16 : 0, t, .035);
  },
  pit(on) { if (ctx) this.pitGain.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, .25); },
  // BGMの大きさ。sec: 変わる速さ
  music(v, sec = .6) { level = v; if (ctx) tuneGain.gain.setTargetAtTime(musicOn ? v : 0, ctx.currentTime, sec); },
  musicSwitch(on) { musicOn = on; this.music(level, .05); },
  mute(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : .9, ctx.currentTime, .02); },
  sleep(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); },
};
