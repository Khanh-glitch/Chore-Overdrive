/** Gameplay follow-cam plus a tiny shot list player for cutscenes. */
import * as THREE from 'three';
import { EASE, type Ease, type V3 } from './actors/pose';

export interface Shot { t: number; d: number; p: [V3, V3]; l: [V3, V3]; f: [number, number]; r?: [number, number]; e?: Ease; shake?: number }

export class CamRig {
  private pos = new THREE.Vector3(0, 4.2, 7.5); private look = new THREE.Vector3(0, 0.8, 0); private fov = 40;
  private trauma = 0; private kick = 0; private roll = 0; private push = 0; private yaw = 0; private blend = 1;
  private bp = new THREE.Vector3(); private bl = new THREE.Vector3(); private bf = 40;
  shakeOn = true; baseFov = 40;
  constructor(public cam: THREE.PerspectiveCamera) {}

  shake(a: number) { this.trauma = Math.min(1, Math.max(this.trauma, a)); }
  /** FOV punch + dolly + dutch tilt on heavy contact */
  punch(fov: number, roll = 0, push = 0) { this.kick = fov; this.roll = roll; this.push = push; }
  snap(h: THREE.Vector3) { this.target(h, this.pos, this.look, 0); this.blend = 1; }
  leaveCut() { this.bp.copy(this.cam.position); this.cam.getWorldDirection(this.bl).multiplyScalar(5).add(this.cam.position); this.bf = this.cam.fov; this.blend = 0; }

  private target(h: THREE.Vector3, p: THREE.Vector3, l: THREE.Vector3, vx: number) {
    const asp = this.cam.aspect, far = asp < 1.2 ? 1.45 : 1; // pull back on tall screens
    l.set(THREE.MathUtils.clamp(h.x + vx * 0.12, -6.1, 6.1), 0.85, h.z * 0.86 - 0.85);
    p.set(l.x * 0.93 + this.yaw, 3.75 * far, l.z + 6.35 * far);
  }
  follow(h: THREE.Vector3, v: THREE.Vector3, dt: number) {
    const p = _p, l = _l; this.yaw = THREE.MathUtils.damp(this.yaw, -h.x * 0.05, 2, dt); this.target(h, p, l, v.x);
    const k = 1 - Math.exp(-dt * 5.5); this.pos.lerp(p, k); this.look.lerp(l, 1 - Math.exp(-dt * 7)); this.fov = this.baseFov;
    if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / 0.45); const e = EASE.io(this.blend); this.apply(_a.lerpVectors(this.bp, this.pos, e), _b.lerpVectors(this.bl, this.look, e), this.bf + (this.fov - this.bf) * e, 0, dt); }
    else this.apply(this.pos, this.look, this.fov, 0, dt);
  }
  shot(shots: Shot[], t: number, dt: number) {
    let s = shots[0]; for (const x of shots) if (x.t <= t) s = x;
    const u = EASE[s.e ?? 'io'](Math.min(1, Math.max(0, (t - s.t) / s.d)));
    _a.fromArray(s.p[0]).lerp(_p.fromArray(s.p[1]), u); _b.fromArray(s.l[0]).lerp(_l.fromArray(s.l[1]), u);
    if (s.shake) this.trauma = Math.max(this.trauma, s.shake);
    // tall screens: widen so the staging still fits
    const f = s.f[0] + (s.f[1] - s.f[0]) * u, wide = this.cam.aspect < 1.3 ? Math.min(1.7, 1.3 / this.cam.aspect) : 1;
    this.apply(_a, _b, Math.min(100, f * wide), s.r ? s.r[0] + (s.r[1] - s.r[0]) * u : 0, dt); this.pos.copy(_a); this.look.copy(_b);
  }
  private apply(p: THREE.Vector3, l: THREE.Vector3, fov: number, roll: number, dt: number) {
    const c = this.cam, n = performance.now() * 0.001;
    this.trauma = Math.max(0, this.trauma - dt * 2.1); this.kick *= Math.exp(-dt * 11); this.roll *= Math.exp(-dt * 9); this.push *= Math.exp(-dt * 7);
    const s = this.shakeOn ? this.trauma * this.trauma : 0; // squared fade: hard kick, quick settle
    c.position.copy(p); if (this.push > 0.001) c.position.lerp(l, this.push);
    const j = (a: number, b: number) => Math.sin(n * a) * 0.6 + Math.sin(n * b + 1.3) * 0.4;
    c.position.x += j(61, 97) * s * 0.17; c.position.y += j(73, 109) * s * 0.15; c.up.set(0, 1, 0); c.lookAt(l); c.rotateZ(roll + this.roll + j(53, 83) * s * 0.035);
    c.fov = Math.max(12, fov - this.kick); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
