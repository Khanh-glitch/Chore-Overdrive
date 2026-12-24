import * as THREE from 'three';
import { clamp, damp, ease, lerp, noise1, type Ease } from './math';

/**
 * Sequencer: one clock for pose keys, camera shots, impact frames and foley.
 * Hitstop simply feeds dt = 0, so every track freezes on the same frame.
 */
export class Seq {
  t = 0;
  done = false;
  private ev: { t: number; f: () => void }[] = [];
  private sp: { a: number; b: number; f: (k: number, t: number) => void; e: Ease; end: boolean }[] = [];
  constructor(public dur: number, public onEnd: () => void) {}

  at(t: number, f: () => void) { this.ev.push({ t, f }); return this; }
  span(a: number, b: number, f: (k: number, t: number) => void, e: Ease = ease.lin) { this.sp.push({ a, b, f, e, end: false }); return this; }

  update(dt: number) {
    if (this.done) return;
    this.t += dt;
    if (this.ev.length) {
      this.ev.sort((x, y) => x.t - y.t);
      while (this.ev.length && this.ev[0].t <= this.t) this.ev.shift()!.f();
    }
    for (const s of this.sp) {
      if (s.end || this.t < s.a) continue;
      const k = clamp((this.t - s.a) / Math.max(1e-4, s.b - s.a));
      s.f(s.e(k), this.t);
      if (this.t >= s.b) s.end = true;
    }
    if (this.t >= this.dur) { this.done = true; this.onEnd(); }
  }
}

export interface Shot { p: [number, number, number]; l: [number, number, number]; f?: number; r?: number }

const a = new THREE.Vector3(), b = new THREE.Vector3();

/** Gameplay follow camera + cinematic shots + trauma shake. */
export class CamRig {
  cam = new THREE.PerspectiveCamera(33, 16 / 9, 0.05, 90);
  cine = false;
  /** handheld amplitude for cinematics */
  hand = 0.35;
  private pos = new THREE.Vector3(0, 5, 9);
  private look = new THREE.Vector3(0, 1, 0);
  private fov = 33;
  private roll = 0;
  private trauma = 0;
  private kick = 0;
  private clock = 0;
  private bl = 1;
  private bp = new THREE.Vector3();
  private bq = new THREE.Quaternion();
  private bf = 33;
  private focus = new THREE.Vector3(0, 0.9, 0);
  private gp = new THREE.Vector3();
  /** drifts for title screen etc. */
  zoom = 1;
  shakeScale = 1;

  shake(k: number) { this.trauma = Math.min(1.4, Math.max(this.trauma, k)); }
  punch(k: number) { this.kick = k; }

  shot(s: Shot) { this.cine = true; this.pos.set(...s.p); this.look.set(...s.l); this.fov = s.f ?? 35; this.roll = s.r ?? 0; }
  /** Track two shots over a span. */
  move(q: Seq, t0: number, t1: number, from: Shot, to: Shot = from, e: Ease = ease.io2) {
    q.span(t0, t1, (k) => {
      const m = (x: number[], y: number[]) => [0, 1, 2].map((i) => lerp(x[i], y[i], k)) as [number, number, number];
      this.shot({ p: m(from.p, to.p), l: m(from.l, to.l), f: lerp(from.f ?? 35, to.f ?? from.f ?? 35, k), r: lerp(from.r ?? 0, to.r ?? from.r ?? 0, k) });
    }, e);
    return q;
  }
  /** Hand control back to gameplay without a pop. */
  resume(d = 0.55) { this.cine = false; this.bl = 0; this.bd = d; this.bp.copy(this.cam.position); this.bq.copy(this.cam.quaternion); this.bf = this.cam.fov; }
  private bd = 0.55;
  snap(p: THREE.Vector3) { this.focus.set(p.x, 0.9, p.z); this.bl = 1; }

  update(dt: number, hero: THREE.Vector3, vx: number, vz: number, speed: number) {
    this.clock += dt;
    const c = this.cam, asp = c.aspect, t = this.clock;
    // follow with look-ahead, clamped so the set always fills the frame
    this.focus.x = damp(this.focus.x, clamp(hero.x + vx * 0.2, -3.7, 4.1), 5.5, dt);
    this.focus.z = damp(this.focus.z, clamp(hero.z + vz * 0.16, -2.3, 1.9), 5.5, dt);
    this.focus.y = 0.9;
    const wide = asp < 1.2 ? lerp(1.55, 1, clamp((asp - 0.45) / 0.75)) : 1, z = this.zoom * wide;
    this.gp.set(this.focus.x * 0.9, this.focus.y + 3.55 * z, this.focus.z + 7.25 * z);
    let f: number;
    if (this.cine) {
      c.position.copy(this.pos);
      c.up.set(0, 1, 0); c.lookAt(this.look); c.rotateZ(this.roll);
      f = asp < 1 ? Math.min(100, this.fov * lerp(1.75, 1, clamp((asp - 0.45) / 0.55))) : this.fov;
      if (this.hand) { const h = this.hand * 0.012; c.rotateX(noise1(t * 1.3) * h); c.rotateY(noise1(t * 1.1 + 50) * h); c.rotateZ(noise1(t * 0.9 + 90) * h * 0.8); }
    } else {
      c.position.copy(this.gp); c.up.set(0, 1, 0); a.copy(this.focus); a.y -= 0.1; c.lookAt(a);
      f = 33 + clamp(speed - 4, 0, 8) * 0.55;
      if (this.bl < 1) {
        this.bl = Math.min(1, this.bl + dt / this.bd);
        const k = ease.io3(this.bl), q = c.quaternion.clone();
        b.copy(c.position); c.position.lerpVectors(this.bp, b, k); c.quaternion.slerpQuaternions(this.bq, q, k); f = lerp(this.bf, f, k);
      }
    }
    this.kick *= Math.exp(-9 * dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma * this.trauma * this.shakeScale;
    if (s > 0.0005) {
      const w = t * 34;
      c.rotateX(noise1(w) * s * 0.03); c.rotateY(noise1(w + 40) * s * 0.03); c.rotateZ(noise1(w + 80) * s * 0.045);
      a.set(noise1(w + 10), noise1(w + 20), noise1(w + 30)).multiplyScalar(s * 0.07); c.position.add(a);
    }
    c.fov = clamp(f + this.kick, 6, 110);
    c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}
