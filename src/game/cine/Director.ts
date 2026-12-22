import * as THREE from 'three';
import type { Stage } from '../render/Stage';
import { clamp, ease, lerp, v3, type Ease } from '../core/math';

export interface CamState { p: THREE.Vector3; t: THREE.Vector3; fov: number; roll: number }

/** One anime frame. Impact frames are counted in these, never in arbitrary milliseconds. */
export const KOMA = 1 / 24;

/**
 * Owns everything that sells a hit: hitstop, impact frames, shake, FOV punch, flashes, camera cuts and blends.
 * Always updated with real time, so the camera keeps shaking while the world is frozen.
 */
export class Director {
  cam: CamState = { p: v3(0, 5, 6), t: v3(), fov: 42, roll: 0 };
  /** accessibility: no strobing, softer shake */
  calm = false;
  private stop = 0;
  private slowK = 1; private slowT = 0;
  private seq: { mode: number; th: number }[] = [];
  private seqT = 0;
  private trauma = 0; private shakeT = 0;
  private kick = 0; private flashK = 8;
  private speedT = 0; private speedV = 0;
  private rad = 0; private ab = 0;
  private from: CamState | null = null; private blendT = 0; private blendD = 1;
  private vp = new THREE.Vector3();

  constructor(private stage: Stage) {}

  // -------------------------------------------------- time
  hitstop(sec: number) { this.stop = Math.max(this.stop, sec); }
  slow(k: number, sec: number) { this.slowK = k; this.slowT = sec; }
  get frozen() { return this.stop > 0; }

  /** returns the world's delta for this frame */
  tick(rdt: number) {
    let k = 1;
    if (this.stop > 0) { this.stop -= rdt; k = 0; }
    else if (this.slowT > 0) { this.slowT -= rdt; k = this.slowK; }
    return rdt * k;
  }

  // -------------------------------------------------- hits
  /**
   * modes: 1 ink-on-white, 2 inverted, 3 photocopied scene, 4 photocopied + inverted. Each lasts exactly one koma.
   */
  impact(modes: number[], at?: THREE.Vector3 | null, th = 0.5) {
    this.aim(at);
    if (this.calm) { this.flash(0.35, '#fffdf6', 6); return; }
    this.seq = modes.map((mode) => ({ mode, th }));
    this.seqT = 0;
  }

  /** Focal point for impact strokes / speed lines / radial blur. */
  aim(at?: THREE.Vector3 | null) {
    if (!at) { this.stage.post.center.set(0.5, 0.52); return; }
    this.vp.copy(at).project(this.stage.cam);
    this.stage.post.center.set(clamp(this.vp.x * 0.5 + 0.5, 0.08, 0.92), clamp(this.vp.y * 0.5 + 0.5, 0.08, 0.92));
  }

  shake(v: number) { this.trauma = Math.min(1.25, Math.max(this.trauma, v * (this.calm ? 0.45 : 1))); }
  punch(fov: number) { this.kick = fov; }
  flash(a: number, col = '#fffdf6', decay = 8) { this.stage.post.flash = this.calm ? Math.min(a, 0.4) : a; this.stage.post.flashCol.set(col); this.flashK = decay; }
  lines(v: number, sec: number, col = '#ffffff') { this.speedV = v; this.speedT = sec; this.stage.post.speedCol.set(col); }
  blur(radial: number, aberr = 0) { this.rad = radial; this.ab = aberr; }

  // -------------------------------------------------- camera
  shot(p: THREE.Vector3, t: THREE.Vector3, fov = 40, roll = 0) { this.cam.p.copy(p); this.cam.t.copy(t); this.cam.fov = fov; this.cam.roll = roll; }

  /** Ease from whatever is on screen right now into whatever the camera is set to from the next frame on. */
  blend(sec: number) { this.from = { p: this.cam.p.clone(), t: this.cam.t.clone(), fov: this.cam.fov, roll: this.cam.roll }; this.blendT = 0; this.blendD = sec; }
  cut() { this.from = null; }

  apply(rdt: number) {
    const post = this.stage.post, c = this.stage.cam;
    if (this.seq.length) {
      this.seqT -= rdt;
      if (this.seqT <= 0) { const n = this.seq.shift()!; post.impact = n.mode; post.th = n.th; post.seed = Math.random() * 40; this.seqT = KOMA; }
    } else if (post.impact) { this.seqT -= rdt; if (this.seqT <= 0) post.impact = 0; }
    post.flash *= Math.exp(-this.flashK * rdt);
    if (post.flash < 0.01) post.flash = 0;
    this.speedT -= rdt;
    post.speed = lerp(post.speed, this.speedT > 0 ? this.speedV : 0, 1 - Math.exp(-26 * rdt));
    this.rad *= Math.exp(-7 * rdt); this.ab *= Math.exp(-9 * rdt);
    post.radial = this.rad; post.aberr = this.ab;
    this.kick *= Math.exp(-8 * rdt);
    this.trauma = Math.max(0, this.trauma - rdt * 1.7);
    this.shakeT += rdt;

    let { fov, roll } = this.cam;
    const p = this.cam.p.clone(), t = this.cam.t.clone();
    if (this.from) {
      this.blendT += rdt / this.blendD;
      const k = ease.io(clamp(this.blendT));
      p.lerpVectors(this.from.p, this.cam.p, k); t.lerpVectors(this.from.t, this.cam.t, k);
      fov = lerp(this.from.fov, fov, k); roll = lerp(this.from.roll, roll, k);
      if (this.blendT >= 1) this.from = null;
    }
    const s = this.trauma ** 2, T = Math.floor(this.shakeT * 30);          // stepped shake reads as drawn, not as noise
    const n = (i: number) => { const x = Math.sin(T * 12.9898 + i * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
    const d = p.distanceTo(t);
    c.position.copy(p);
    c.up.set(0, 1, 0);
    c.lookAt(t.x + n(1) * s * d * 0.045, t.y + n(2) * s * d * 0.045, t.z + n(3) * s * d * 0.045);
    c.rotateZ((roll * Math.PI) / 180 + n(4) * s * 0.05);
    c.fov = clamp(fov + this.kick, 8, 100);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  resetPost() {
    const p = this.stage.post;
    p.cut = 0; p.panels = 0; p.bars = 0; p.fade = 0; p.impact = 0; p.flash = 0; p.sat = 1; p.speed = 0;
    this.seq.length = 0; this.speedT = 0; this.rad = this.ab = 0; this.kick = 0; this.trauma = 0;
  }
}

type Span = { a: number; b: number; fn: (u: number, dt: number, raw: number) => void; e: Ease; on: boolean; done: boolean };

/** Minimal Sequencer/Timeline: cues and spans on one clock that hitstop can freeze, so picture and foley stay locked. */
export class Sequence {
  t = 0;
  private cues: { t: number; fn: () => void }[] = [];
  private spans: Span[] = [];
  private always: ((t: number, dt: number) => void)[] = [];
  end = 0;
  onEnd: (() => void) | null = null;
  finished = false;

  at(t: number, fn: () => void) { this.cues.push({ t, fn }); this.end = Math.max(this.end, t); return this; }
  span(a: number, b: number, fn: Span['fn'], e: Ease = ease.lin) { this.spans.push({ a, b, fn, e, on: false, done: false }); this.end = Math.max(this.end, b); return this; }
  every(fn: (t: number, dt: number) => void) { this.always.push(fn); return this; }
  /** repeat fn every step seconds inside [a, b) */
  beat(a: number, b: number, step: number | ((i: number) => number), fn: (i: number) => void) {
    let t = a, i = 0;
    while (t < b - 1e-6) { const k = i; this.at(t, () => fn(k)); t += typeof step === 'number' ? step : step(i); i++; }
    return this;
  }
  finish(t: number, fn: () => void) { this.end = Math.max(this.end, t); this.onEnd = fn; this.cues.sort((x, y) => x.t - y.t); return this; }

  update(dt: number) {
    if (this.finished) return;
    this.t += dt;
    while (this.cues.length && this.cues[0].t <= this.t) this.cues.shift()!.fn();
    for (const s of this.spans) {
      if (s.done || this.t < s.a) continue;
      const u = clamp((this.t - s.a) / Math.max(1e-6, s.b - s.a));
      s.fn(s.e(u), dt, u);
      if (u >= 1) s.done = true;
    }
    for (const f of this.always) f(this.t, dt);
    if (this.t >= this.end) { this.finished = true; this.onEnd?.(); }
  }
}
