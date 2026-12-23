/** Player controller: buffered 4-hit combo, mop slide, dash cancels, sink scrubbing. */
import * as THREE from 'three';
import * as C from './actors/clips';
import type { Clip } from './actors/pose';
import type { Game } from './game';
import { BOUNDS, SINK } from './world/apartment';
import { FX } from './render/vfx';

export interface Atk { c: Clip; hit: number; cancel: number; dur: number; r: number; cos: number; lunge: number; spin?: boolean }
export const ATK: Atk[] = [
  { c: C.sweep1, hit: 0.115, cancel: 0.2, dur: 0.36, r: 1.95, cos: -0.15, lunge: 5.6 },
  { c: C.sweep2, hit: 0.105, cancel: 0.19, dur: 0.34, r: 1.95, cos: -0.15, lunge: 5.6 },
  { c: C.spin, hit: 0.15, cancel: 0.3, dur: 0.48, r: 2.1, cos: -1, lunge: 4.2, spin: true },
  { c: C.slam, hit: 0.245, cancel: 0.46, dur: 0.68, r: 2.35, cos: -1, lunge: 5.0 },
];
type St = 'free' | 'atk' | 'slide' | 'dash' | 'hurt' | 'wash' | 'lock';

export class HeroCtl {
  p = new THREE.Vector3(-1.4, 0, 1.7); v = new THREE.Vector3(); yaw = 0.3; st: St = 'free'; t = 0; idx = 0; inv = 0;
  dashes = 2; maxDashes = 2; private dashCd = 0; perfectUsed = false; private soap = 0;
  private hitDone = false; private spin = 0; private stepT = 0; private tgt = new THREE.Vector3(); private f = new THREE.Vector3(); private slideN = 0; private washT = 0; private lastAtk = -9; private trail = 0;
  constructor(private g: Game) {}

  fwd() { return this.f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  reset() { this.p.set(-1.4, 0, 1.7); this.v.set(0, 0, 0); this.yaw = 0.3; this.st = 'free'; this.t = 0; this.inv = 0; this.spin = 0; this.idx = 0; this.dashes = this.maxDashes; this.dashCd = 0; }
  get nearSink() { return this.p.z < -3.1 && Math.abs(this.p.x - SINK.x) < 1.2; }

  private turn(yaw: number, k: number, dt: number) { let e = yaw - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.yaw += e * Math.min(1, k * dt); }

  private aim(dir: { x: number; y: number }, reach: number) {
    // soft lock: prefer the direction the player holds, then the densest nearby mess
    const has = Math.hypot(dir.x, dir.y) > 0.25; const fx = has ? dir.x : Math.sin(this.yaw), fz = has ? dir.y : Math.cos(this.yaw); let best = -1e9, bx = fx, bz = fz, bd = 9;
    const cand: { x: number; z: number; w: number }[] = this.g.field.items.filter((i) => i.st === 'rest').map((i) => ({ x: i.p.x, z: i.p.z, w: 0 })); for (const b of this.g.enemies.list) if (b.st !== 'dead') cand.push({ x: b.p.x, z: b.p.z, w: 0.9 });
    for (const c of cand) { const dx = c.x - this.p.x, dz = c.z - this.p.z, d = Math.hypot(dx, dz); if (d > reach || d < 0.05) continue; const dot = (dx * fx + dz * fz) / d; if (dot < (has ? 0.35 : -0.2)) continue; const s = dot * 1.6 - d * 0.55 + c.w; if (s > best) { best = s; bx = dx / d; bz = dz / d; bd = d; } }
    this.yaw = Math.atan2(bx, bz); return bd;
  }

  startAtk(i: number, dir: { x: number; y: number }) {
    this.st = 'atk'; this.idx = i; this.t = 0; this.hitDone = false; const d = this.aim(dir, 3.1), a = ATK[i]; this.g.useTool('broom');
    this.v.copy(this.fwd()).multiplyScalar(a.lunge * THREE.MathUtils.clamp((d - 0.55) / 1.15, 0.12, 1.25)); this.g.stage.hero.anim.play(a.c, 0.045, this.g.stat.aspd); this.spin = 0; this.lastAtk = this.g.now;
    this.g.stage.hero.setFace(i === 3 ? { BRW_Angry: 1, EYE_Angry: 0.6, MTH_A: 0.9 } : { BRW_Angry: 0.9, MTH_E: 0.5 });
    this.g.sfx.swish(i >= 2 ? 1 : 0, i % 2 ? 0.3 : -0.3);
    const fx = this.g.vfx, R = a.r * this.g.stat.range + 0.25;
    if (i === 0) fx.slash({ p: this.p, yaw: this.yaw, from: -1.95, to: 1.65, r: R, dur: 0.19, roll: 0.10, y: 0.38 });
    if (i === 1) fx.slash({ p: this.p, yaw: this.yaw, from: 1.95, to: -1.75, r: R, dur: 0.18, roll: -0.08, y: 0.46 });
    if (i === 2) { fx.slash({ p: this.p, yaw: this.yaw, from: -0.9, to: 5.6, r: R + 0.1, dur: 0.33, y: 0.34, len: 0.7 }); fx.slash({ p: this.p, yaw: this.yaw, from: -1.6, to: 4.6, r: R * 0.72, dur: 0.36, y: 0.62, len: 0.6, c1: '#fff0cc', c2: '#ffb85c' }); }
  }
  private startSlide(dir: { x: number; y: number }) { if (Math.hypot(dir.x, dir.y) > 0.25) this.yaw = Math.atan2(dir.x, dir.y); else this.aimStain(); this.st = 'slide'; this.t = 0; this.slideN = 0; this.trail = 0; this.g.useTool('mop'); this.g.stage.hero.anim.play(C.slide, 0.05); this.g.stage.hero.setFace({ BRW_Angry: 0.8, MTH_I: 0.8 }); this.g.sfx.mop(); this.g.cam.punch(-3); }
  private aimStain() { let b = 9; for (const s of this.g.field.stains) { if (s.dead) continue; const dx = s.p.x - this.p.x, dz = s.p.y - this.p.z, d = Math.hypot(dx, dz); if (d < b && d > 0.1 && d < 4) { b = d; this.yaw = Math.atan2(dx, dz); } } }
  private startDash(dir: { x: number; y: number }) { if (this.dashes <= 0) { this.g.sfx.ui('no'); return; } this.dashes--; this.perfectUsed = false; if (Math.hypot(dir.x, dir.y) > 0.25) this.yaw = Math.atan2(dir.x, dir.y); this.st = 'dash'; this.t = 0; this.inv = 0.3; this.trail = 0; this.g.useTool('broom'); this.g.stage.hero.anim.play(C.dash, 0.04); this.g.sfx.dash(); this.g.vfx.puff(this.p, 5, 0.5, 0.2, '#f3e7d6', 0.5, 0.4); this.g.cam.punch(-4); this.g.onDash(); }
  hurt(from: THREE.Vector3, power = 1) { if (this.inv > 0 || this.st === 'lock') return false; this.st = 'hurt'; this.t = 0; this.inv = 1.3; this.yaw = Math.atan2(from.x - this.p.x, from.z - this.p.z); this.v.copy(this.fwd()).multiplyScalar(-4.5 * power); this.g.stage.hero.anim.play(C.hurt, 0.04); this.g.stage.hero.setFace({ EYE_Close: 1, MTH_O: 1, BRW_Sorrow: 1 }, true); return true; }

  update(dt: number) {
    const inp = this.g.input, ax = inp.axis(), mag = Math.hypot(ax.x, ax.y), g = this.g, rig = g.stage.hero; this.t += dt; this.inv = Math.max(0, this.inv - dt);
    if (this.dashes < this.maxDashes) { this.dashCd += dt; if (this.dashCd >= 0.85) { this.dashCd = 0; this.dashes++; } } else this.dashCd = 0;
    const wantA = () => inp.take('attack') || inp.held.has('attack'), wantM = () => inp.take('mop') || inp.held.has('mop');
    if (this.st === 'free') {
      const sp = g.stat.speed; const k = 1 - Math.exp(-dt * (mag > 0.1 ? 13 : 17)); this.v.x += (ax.x * sp - this.v.x) * k; this.v.z += (ax.y * sp - this.v.z) * k;
      if (mag > 0.15) { this.turn(Math.atan2(ax.x, ax.y), 17, dt); rig.anim.loop(C.run, 0.1); rig.anim.speed = 0.55 + 0.5 * (Math.hypot(this.v.x, this.v.z) / 5.4); this.stepT -= dt * (0.5 + mag * 0.5) * (sp / 5.4); if (this.stepT <= 0) { this.stepT = 0.2; g.sfx.step(Math.random()); g.vfx.add({ t: FX.PUFF, p: _a.copy(this.p).setY(0.06), v: _b.set(-ax.x * 0.8, 0.5, -ax.y * 0.8), s: 0.11, grow: 0.25, life: 0.3, c: '#efe0cb' }); } }
      else rig.anim.loop(C.idle, 0.16);
      if (g.now - this.lastAtk > 0.6) rig.setFace(g.time < 20 ? { BRW_Sorrow: 0.8, MTH_I: 0.7 } : mag > 0.15 ? { BRW_Angry: 0.7, MTH_Fun: 0.3 } : { BRW_Angry: 0.35 });
      if (inp.take('use')) g.useAction(); if (inp.take('dash')) this.startDash(ax); else if (this.nearSink && g.field.dishLeft > 0 && wantA()) { this.st = 'wash'; this.t = 0; this.washT = 0.05; rig.anim.play(C.wash, 0.08); rig.setFace({ BRW_Angry: 1, MTH_E: 0.8 }); } else if (wantA()) this.startAtk(0, ax); else if (wantM()) this.startSlide(ax);
    } else if (this.st === 'atk') {
      const a = ATK[this.idx], s = g.stat.aspd, t = this.t * s; this.v.multiplyScalar(Math.exp(-dt * (t < a.hit ? 3 : 12)));
      if (a.spin) this.spin = Math.PI * 2 * THREE.MathUtils.smoothstep(t, 0.06, 0.37);
      if (!this.hitDone && t >= a.hit) { this.hitDone = true; if (this.idx === 3) g.vfx.slash({ p: this.p, yaw: this.yaw, from: 2.3, to: -0.25, r: 2.3, dur: 0.13, tilt: 0, roll: Math.PI / 2, y: 0.55, c1: '#fff3c9', c2: '#ff8a2c' }); g.strike(this.idx); }
      if (this.hitDone && inp.take('dash')) { this.spin = 0; this.startDash(ax); }
      else if (t >= a.cancel) { if (inp.take('mop')) { this.spin = 0; this.startSlide(ax); } else if (this.nearSink && g.field.dishLeft > 0 && inp.held.has('attack')) { this.st = 'free'; this.spin = 0; } else if (wantA()) { this.spin = 0; this.startAtk((this.idx + 1) % 4, ax); } else if (t > a.dur || (mag > 0.3 && t > a.cancel + 0.05)) { this.st = 'free'; this.spin = 0; } }
    } else if (this.st === 'slide') {
      const D = 0.36, sp = 9.4 * (this.t < D ? 1 - 0.35 * (this.t / D) : Math.max(0, 1 - (this.t - D) / 0.12) * 0.5); this.v.copy(this.fwd()).multiplyScalar(sp); if (mag > 0.3) this.turn(Math.atan2(ax.x, ax.y), 2.2, dt);
      if (this.t < D + 0.05) { this.slideN += g.mopTick(this.p, this.fwd()); this.trail -= dt; if (this.trail <= 0) { this.trail = 0.028; const h = _a.copy(this.p).addScaledVector(this.fwd(), 1.05).setY(0.07); g.vfx.drops(h, 2, _b.copy(this.f).multiplyScalar(0.4), 3.2); g.vfx.bubbles(h, 1, 0.3, 0.06); g.vfx.add({ t: FX.PUFF, p: _c.copy(this.p).setY(0.05), v: _b.set(0, 0.4, 0), s: 0.17, grow: 0.3, life: 0.34, c: '#eafcff' }); } }
      if (this.t > D && this.slideN >= 1) { g.mopEnd(this.slideN); this.slideN = -99; }
      if (this.t > 0.2 && inp.take('dash')) this.startDash(ax); else if (this.t > D && inp.take('attack')) this.startAtk(2, ax); else if (this.t > D + 0.02 && wantM()) this.startSlide(ax); else if (this.t > D + 0.13) this.st = 'free';
    } else if (this.st === 'dash') {
      this.v.copy(this.fwd()).multiplyScalar(this.t < 0.17 ? 13.2 : 6.5); this.trail -= dt; if (this.trail <= 0) { this.trail = 0.016; for (let i = 0; i < 2; i++) g.vfx.add({ t: FX.STREAK, p: _a.set(this.p.x + (Math.random() - 0.5) * 0.7, 0.2 + Math.random() * 1.3, this.p.z + (Math.random() - 0.5) * 0.5), v: _b.copy(this.v).multiplyScalar(0.55), s: 0.2, life: 0.14, c: '#fff1cc' }); g.dashTick(this.p); }
      this.soap -= dt; if (this.soap <= 0) { this.soap = 0.045; g.powers.dashTrail(); }
      if (this.t > 0.09 && inp.take('attack')) this.startAtk(this.idx === 2 ? 3 : 2, ax); else if (this.t > 0.12 && inp.take('mop')) this.startSlide(ax); else if (this.t > 0.21) this.st = 'free';
    } else if (this.st === 'hurt') { this.v.multiplyScalar(Math.exp(-dt * 6)); if (this.t > 0.42) this.st = 'free'; }
    else if (this.st === 'wash') {
      this.v.set(0, 0, 0); this.turn(Math.PI, 20, dt); this.p.z += (-3.58 - this.p.z) * Math.min(1, dt * 14); this.p.x += (THREE.MathUtils.clamp(this.p.x, 4.7, 5.9) - this.p.x) * Math.min(1, dt * 14);
      this.washT -= dt * g.stat.aspd; if (this.washT <= 0) { this.washT = 0.135; g.washTick(); } if (inp.take('dash')) this.startDash(ax); else if (!g.field.dishLeft || (!inp.held.has('attack') && this.t > 0.3 && !inp.take('attack', 260))) this.st = 'free';
    }
    if (this.st !== 'lock' && dt > 0) { this.p.addScaledVector(this.v, dt); this.collide(); }
    this.sync();
  }
  private collide() {
    const R = 0.3, p = this.p; p.x = THREE.MathUtils.clamp(p.x, BOUNDS.x0, BOUNDS.x1); p.z = THREE.MathUtils.clamp(p.z, BOUNDS.z0, BOUNDS.z1);
    for (const c of this.g.stage.apt.colliders) { const x = THREE.MathUtils.clamp(p.x, c.x0, c.x1), z = THREE.MathUtils.clamp(p.z, c.z0, c.z1), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-4) { p.x = x + (dx / d) * R; p.z = z + (dz / d) * R; } else { const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = Math.min(...e); if (m === e[0]) p.x = c.x0 - R; else if (m === e[1]) p.x = c.x1 + R; else if (m === e[2]) p.z = c.z0 - R; else p.z = c.z1 + R; } }
  }
  sync() { const r = this.g.stage.hero.root; r.position.copy(this.p); r.rotation.set(0, this.yaw + this.spin, 0); void this.tgt; }
  /** blink while invulnerable after a hit */
  get blink() { return this.st !== 'dash' && this.inv > 0 && this.inv < 1.05 && Math.floor(this.inv * 14) % 2 === 0; }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
