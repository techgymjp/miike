// カゴの動きの計算。画面や音に依存しない。
import { TUNING as T } from './tuning.js';
const STEP = 1 / 240;

export class Sim {
  constructor() { this.reset(1); }

  // way: 針が示すカゴ。1 = 下り, -1 = 上り。down, up: それぞれのカゴの人数
  reset(way, down = T.baseCrew / 2, up = T.baseCrew / 2, goal = T.depth) {
    this.goal = goal;      // 止める所までの距離。264m以外は下りだけで使う
    this.way = way;
    const mass = n => 2 * T.cageMass + T.drumMass + n * T.personMass;
    this.ease = mass(T.baseCrew) / mass(down + up);   // 重いほど小さい：加速もブレーキも鈍る
    // 下りのカゴが重いと勢いがつき、上りのカゴが重いと勢いが落ちる
    this.pull = (down - up) * T.personMass * 9.8 / mass(down + up) * T.balance;
    this.fixing = false;
    this.s = 0;            // 出発点から進んだ距離
    this.v = 0;            // 速さ（進む向きが正）
    this.dir = 1;          // 位置直しで戻る時だけ -1
    this.lever = 0;        // -1（ブレーキ）〜 1（加速）
    this.p1 = this.air = 0;// ブレーキの空気
    this.vmax = T.maxSpeed;
    this.accel = T.accel;
    this.moved = false;
    this.safety = false;
    this.still = 0;
    this.acc = 0;
  }

  // 監視しているカゴの実際の深さ。針はこの値だけを示す
  get depth() { return this.way > 0 ? this.s : T.depth - this.s; }
  // 乗り場の床から見たカゴの床の高さ（上が正）
  get gap() { return (this.way > 0 ? this.goal : 0) - this.depth; }
  get stopped() { return this.moved && this.v === 0 && this.still >= T.settle; }

  // 位置直し。向きは終点の側へ自動で決まる
  beginFix() {
    const d = this.goal - this.s;
    this.fixing = true;
    this.dir = d >= 0 ? 1 : -1;
    this.vmax = Math.min(T.maxSpeed, Math.max(T.fixSpeedMin, T.fixSpeedK * Math.sqrt(Math.abs(d))));
    this.accel = Math.min(T.accel, this.vmax / 1.2);
    this.moved = false;
    this.still = 0;
  }

  update(dt) {
    this.acc += dt;
    while (this.acc >= STEP) { this.acc -= STEP; this.step(STEP); }
  }

  step(h) {
    const z = T.deadZone, L = this.lever;
    const push = L > z ? (L - z) / (1 - z) : 0;
    const pull = L < -z ? (-L - z) / (1 - z) : 0;
    const k = Math.min(1, h / (T.brakeLag / 2));
    this.p1 += (pull - this.p1) * k;
    this.air += (this.p1 - this.air) * k;

    // このまま進むと限度を越える時は、安全装置が必ず止める
    const room = this.goal + T.overrun - this.s;
    if (!this.safety && this.dir > 0 && this.v > 0 &&
        this.v * this.v / (2 * T.safetyBrake) >= room - this.v * h * 2) this.safety = true;

    let a;
    if (this.safety) a = -T.safetyBrake;
    else {
      const g = this.pull * this.dir;
      a = -this.air * T.brake * this.ease;
      if (push > 0) {
        a += push * this.accel * this.ease * (1 - 0.6 * this.v / this.vmax);
        a += this.fixing ? Math.max(0, g) : g;        // 位置直しでは、機械が重さに負けない
      } else a += g - T.coastDrag - T.coastDragSpeed * this.v;
      if (this.v === 0 && push === 0) a = 0;          // 止まったら歯止めがかかり、勝手に動かない
    }
    this.v = Math.min(this.vmax, Math.max(0, this.v + a * h));
    this.s += this.dir * this.v * h;
    if (this.v > 0) { this.moved = true; this.still = 0; }
    else if (push === 0 || this.safety) this.still += h;
    else this.still = 0;
  }
}

// ブレーキをかけ始める目安。全速力で来て下いっぱいに倒した時、いちばん重い組み合わせと、いちばん軽い組み合わせが止まるまでの距離
export function brakeBand(goal) {
  return [[T.capacity, 2, .4], [2, T.capacity, 0]].map(([down, up, late]) => { // late: 見てから倒すまでの秒数の分、帯を手前へ広げる
    let lo = 0, hi = goal; // どこで倒せば終点で止まるかを、半分ずつ絞る
    for (let i = 0; i < 12; i++) {
      const at = (lo + hi) / 2, s = new Sim(); s.reset(1, down, up, goal); s.goal = Infinity; s.lever = 1;
      while (s.s < at) s.step(1 / 60);
      for (let i = 0; i < late * 60; i++) s.step(1 / 60);
      s.lever = -1; while (s.v > 0) s.step(1 / 60);
      if (s.s < goal) lo = at; else hi = at;
    }
    return goal - lo;
  });
}

export function band(gap) {
  const g = Math.abs(gap);
  return g <= T.gapPerfect ? 1 : g <= T.gapStep ? 2 : g <= T.gapMax ? 3 : 0;
}
