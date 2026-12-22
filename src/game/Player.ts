import { foley } from './audio/Foley';
import { mix, POSES, type KeyPose } from './actors/poses';
import { input } from './core/input';
import { clamp, damp, dampAngle, ease, lerp, rand, v3 } from './core/math';
import type { Game } from './Game';
import { BOXES, ROOM } from './world/Apartment';

const R2D = 180 / Math.PI;
const cloneP = (p: KeyPose) => structuredClone(p);

/** Broom swing solved from the bristles: phi = where the head is (0 front, + left), R reach, h height. */
function swing(phi: number, h: number, R: number, low: number, out: KeyPose) {
  const s = Math.sin(phi), c = Math.cos(phi);
  mix(POSES.stance, POSES.stance, 1, out);
  const head = v3(s * R, h, c * R), top = v3(s * 0.10 - c * 0.08, 1.14 - low * 0.3, 0.12 + c * 0.18);
  const a = top.clone().sub(head).normalize(), g = head.clone().addScaledVector(a, 0.88);
  const tw = clamp(phi * R2D * 0.92, -95, 95);
  out.tG = g.toArray(); out.tA = a.toArray(); out.tF = [c, 0.2, -s];
  out.gR = [0.40, 1]; out.gL = [0.0, 1];
  out.pL = [-0.3 + s * 0.4, -0.3, -1]; out.pR = [0.3 + s * 0.4, -0.2, 1];
  out.eL = [1, -0.2, -0.4]; out.eR = [-1, 0.1, -0.5];
  out.hips = [16 + low * 14, tw * 0.34, 0]; out.spine = [10, tw * 0.22, 0]; out.chest = [6, tw * 0.34, -s * 6];
  out.neck = [-8, -tw * 0.28, 0]; out.head = [-14, -tw * 0.30, 0];
  const k = clamp(s, -1, 1);
  out.thighL = [-58 - low * 24 + k * 8, 0, 16]; out.shinL = [54 + low * 24, 0, 0]; out.footL = [-8, 8, 0];
  out.thighR = [16 - k * 8, -18, -20]; out.shinR = [34 + low * 20, 0, 0]; out.footR = [-20, 0, 0];
  return out;
}

const ATK = [
  { dur: 0.36, act: 0.085, a: -2.25, b: 1.5, dir: 1 },
  { dur: 0.36, act: 0.085, a: 2.1, b: -1.7, dir: -1 },
  { dur: 0.56, act: 0.15, a: 1.25, b: 1.25, dir: 1 },
];

export class Player {
  pos = v3(-0.6, 0, 1.2);
  yaw = 0;
  vel = v3();
  st: 'move' | 'atk' | 'dash' = 'move';
  n = 0;
  private t = 0;
  private acted = false;
  private queued = false;
  private chain = 0;
  private cool = 0;
  private ph = 0;
  private run = 0;
  private spin = 0;
  private ax = { x: 0, y: 0 };
  private P = cloneP(POSES.stance);
  private A = cloneP(POSES.stance);
  private from = cloneP(POSES.stance);
  private bl = 1;
  private bd = 0.08;
  private ghostT = 0;
  private idle = 0;
  private dashDir = v3();

  constructor(private g: Game) {}

  reset(x: number, z: number, yaw: number) { this.pos.set(x, 0, z); this.yaw = yaw; this.vel.set(0, 0, 0); this.st = 'move'; this.spin = 0; this.run = 0; this.bl = 1; }

  private blendIn(d: number) { this.from = cloneP(this.g.hero.pose); this.bl = 0; this.bd = d; }

  private collide() {
    const p = this.pos, r = 0.27;
    p.x = clamp(p.x, ROOM.x0 + r + 0.08, ROOM.x1 - r); p.z = clamp(p.z, ROOM.z0 + r, ROOM.z1 - r);
    for (const b of BOXES) {
      const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; } else {
        const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], i = o.indexOf(Math.min(...o));
        if (i === 0) p.x = b.x0 - r; else if (i === 1) p.x = b.x1 + r; else if (i === 2) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
  }

  private startAtk(m: number) {
    const g = this.g;
    this.n = this.chain > 0 ? (this.n + 1) % 3 : 0;
    this.st = 'atk'; this.t = 0; this.acted = false; this.queued = false;
    if (m > 0.2) this.yaw = Math.atan2(this.ax.x, this.ax.y);
    // soft aim: snap to filth inside a generous cone so swings always feel connected
    const probe = this.pos.clone().add(v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(m > 0.2 ? 0.9 : 0.35));
    const near = g.mess.nearest(probe, 1.9 * g.stats.range);
    if (near) { const a = Math.atan2(near.x - this.pos.x, near.z - this.pos.z), d = Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)); if (m < 0.2 || Math.abs(d) < 1.1) this.yaw = a; }
    const d = near ? Math.hypot(near.x - this.pos.x, near.z - this.pos.z) : 9;
    const lunge = this.n === 2 ? 3.4 : 4.4;
    this.vel.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(d < 0.9 ? 0.6 : lunge);
    this.blendIn(0.045);
    g.hero.ch.setFace(this.n === 2 ? 'shout' : 'fierce');
  }

  private startDash(m: number) {
    this.st = 'dash'; this.t = 0; this.cool = 0.42; this.chain = 0; this.spin = 0;
    if (m > 0.2) this.yaw = Math.atan2(this.ax.x, this.ax.y);
    this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.blendIn(0.03);
    const g = this.g;
    g.hero.ch.setFace('focus');
    foley.dash(g.pan(this.pos));
    g.smoke.burst(this.pos.clone().setY(0.12), { n: 7, size: 0.26, speed: 2.4, life: 0.5, spread: 0.2, dir: this.dashDir.clone().multiplyScalar(-0.8), kind: 'dust' });
    g.shapes.ring(this.pos.clone().setY(0.05), 0.9, { life: 0.3, col: '#fff6e0' });
    g.dir.punch(4);
  }

  update(dt: number) {
    if (dt <= 0) return;
    const g = this.g, m = input.axis(this.ax), hero = g.hero;
    this.t += dt; this.cool -= dt; this.chain -= dt; this.idle += dt;
    const sp = 4.7 * g.stats.speed;

    if (this.st !== 'dash' && this.cool <= 0 && input.take('dash')) this.startDash(m);
    if (this.st === 'move' && input.take('atk')) this.startAtk(m);
    else if (this.st === 'atk' && this.t > 0.05 && input.take('atk', 260)) this.queued = true;

    // -------------------------------------------------------------- states
    if (this.st === 'move') {
      this.vel.x = damp(this.vel.x, this.ax.x * sp, 15, dt); this.vel.z = damp(this.vel.z, this.ax.y * sp, 15, dt);
      if (m > 0.12) { this.yaw = dampAngle(this.yaw, Math.atan2(this.ax.x, this.ax.y), 17, dt); this.idle = 0; }
      const v = Math.hypot(this.vel.x, this.vel.z);
      this.run = damp(this.run, clamp(v / 3.2), 14, dt);
      const pp = this.ph;
      this.ph += dt * (2.2 + v * 1.62) * (v > 0.3 ? 1 : 0.4);
      if (v > 1.2 && Math.floor(pp / Math.PI) !== Math.floor(this.ph / Math.PI)) {
        foley.step(g.pan(this.pos));
        if (v > 5.5 || Math.random() < 0.3) g.smoke.burst(this.pos.clone().setY(0.06), { n: 1, size: 0.15, speed: 0.6, life: 0.36, kind: 'dust' });
      }
      this.locomotion();
      g.rage(g.apt.dirt.wipe(this.pos.x, this.pos.z, 0.2, 26) * 0.05);
      if (hero.ch.face !== 'focus' && this.chain < -0.25) hero.ch.setFace('focus');
    } else if (this.st === 'atk') {
      const A = ATK[this.n], k = this.t * g.stats.atk;
      this.vel.multiplyScalar(Math.exp(-(k > A.act ? 13 : 3.5) * dt));
      if (this.n < 2) {
        const w = clamp(k / 0.06), s = ease.outQ(clamp((k - 0.055) / 0.15)), r = ease.io(clamp((k - 0.25) / 0.13));
        const phi = lerp(A.a - A.dir * 0.28 * w, A.b, s);
        swing(phi, 0.13 + (1 - s) * 0.22, 1.12, 0.55 * (1 - r), this.A);
        mix(this.A, POSES.stance, r * 0.5, this.P);
      } else {
        const u = ease.out(clamp((k - 0.07) / 0.34));
        this.spin = u * Math.PI * 2;
        swing(1.35, 0.14 + 0.2 * (1 - u), 1.28, 0.9 * (1 - ease.io(clamp((k - 0.4) / 0.16))), this.P);
      }
      if (!this.acted && k >= A.act) { this.acted = true; this.strike(); }
      const chainAt = this.n === 2 ? 0.46 : 0.205;
      if (k > chainAt && (this.queued || input.take('atk'))) { this.chain = 0.4; this.spin = 0; this.startAtk(m); } else if (k > (this.n === 2 ? 0.44 : 0.25) && m > 0.4) this.leave(this.n === 2 ? 0 : 0.4);
      else if (k >= A.dur) this.leave(this.n === 2 ? 0 : 0.42);
    } else {
      const D = 0.2, k = clamp(this.t / D);
      const v = lerp(15.5, 5.5, k * k) * (0.72 + 0.28 * g.stats.speed);
      this.vel.copy(this.dashDir).multiplyScalar(v);
      mix(POSES.dash, POSES.dash, 1, this.P);
      this.ghostT -= dt;
      if (this.ghostT <= 0) { this.ghostT = 0.042; g.ghosts.snap(g.stats.fragile ? '#ff5f7e' : '#14c7b4', 0.26); }
      g.rage(g.apt.dirt.wipe(this.pos.x, this.pos.z, 0.42) * 0.05);
      g.mess.jostle(this.pos.x, this.pos.z, this.dashDir.x, this.dashDir.z);
      const hit = g.mess.bump(this.pos, 0.44);
      if (hit) g.smash(hit);
      if (g.stats.wind) {
        const hs = g.mess.sweep(this.pos, this.yaw, 1.15 * g.stats.wind, Math.PI, 1);
        if (hs.length) g.onHits(hs, this.pos, false, true);
        g.spr.burst(this.pos.clone().setY(rand(0.2, 1.3)), { n: 2, kind: 'streak', size: 0.05, stretch: 7, speed: 5, dir: this.dashDir, color: ['#ffffff', '#7ff0df'], life: 0.25 });
      }
      if (this.t >= D) { this.st = 'move'; this.blendIn(0.12); this.run = 1; }
    }

    this.pos.addScaledVector(this.vel, dt);
    this.collide();
    if (this.bl < 1) { this.bl = Math.min(1, this.bl + dt / this.bd); mix(this.from, this.P, ease.out(this.bl), hero.pose); } else mix(this.P, this.P, 1, hero.pose);
    hero.root.position.copy(this.pos);
    hero.root.rotation.y = this.yaw + this.spin;
  }

  private leave(chain: number) { this.st = 'move'; this.chain = chain; this.spin = 0; this.blendIn(0.13); }

  private locomotion() {
    const r = this.A, ph = this.ph, s = Math.sin(ph), P = POSES;
    // idle: breathe, sway, broom ready
    const br = Math.sin(this.idle * 3.1);
    mix(P.stance, P.stance, 1, this.P);
    this.P.chest = [4 + br * 1.8, 10, 0]; this.P.hips = [10 + br * 0.8, -26, 0]; this.P.tG = [0, 0.88 + br * 0.008, 0.30]; this.P.pos = [0, -0.012 * (br + 1), 0];
    if (this.run < 0.02) return;
    mix(P.runA, P.runA, 1, r);
    const leg = (a: number): [number[], number[], number[]] => {
      const q = Math.sin(a), c = Math.cos(a + 0.35);
      return [[-54 - 50 * q, 0, 0], [16 + 82 * Math.max(0, c), 0, 0], [6 - 18 * q, 0, 0]];
    };
    [r.thighL, r.shinL, r.footL] = leg(ph); [r.thighR, r.shinR, r.footR] = leg(ph + Math.PI);
    r.hips = [28, 9 * s, 3 * Math.cos(ph)]; r.chest = [8, -14 * s, 0]; r.head = [-22, 5 * s, 0];
    r.pos = [0, 0.055 * Math.abs(Math.cos(ph)), 0];
    r.tG = [-0.35, 0.99 + 0.02 * s, -0.38 + 0.03 * s];
    mix(this.P, r, this.run, this.P);
  }

  private strike() {
    const g = this.g, st = g.stats, fin = this.n === 2;
    const range = 1.72 * st.range * (fin ? (st.fold ? 1.62 : 1.2) : 1), half = fin ? (st.fold ? Math.PI : 2.1) : 1.32;
    const f = v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), at = this.pos.clone().addScaledVector(f, 0.12).setY(0.34);
    const pan = g.pan(this.pos);
    foley.swish(fin ? 1 : 0.2, pan);
    if (fin) {
      g.shapes.arc(at.clone().setY(0.3), this.yaw, { r: range * 0.98, life: 0.3, edge: '#ffd426', roll: 0.05 });
      g.shapes.arc(at.clone().setY(0.42), this.yaw + Math.PI, { r: range * 0.92, life: 0.32, edge: '#ff5f7e', roll: -0.05 });
      g.shapes.ring(at.clone().setY(0.05), range * 1.05, { life: 0.34, col: '#fff6e0' });
    } else g.shapes.arc(at, this.yaw, { r: range, dir: ATK[this.n].dir, roll: ATK[this.n].dir * 0.10, pitch: 0.05, edge: '#5fe3d2' });
    for (let i = -4; i <= 4; i++) {
      const a = this.yaw + (i / 4) * half * 0.92;
      for (const r of [0.55, 1.0, range * 0.92]) g.rage(g.apt.dirt.wipe(this.pos.x + Math.sin(a) * r, this.pos.z + Math.cos(a) * r, 0.32) * 0.03);
    }
    g.smoke.burst(this.pos.clone().addScaledVector(f, 1.0).setY(0.12), { n: fin ? 8 : 3, size: fin ? 0.28 : 0.2, speed: fin ? 3.4 : 2, spread: fin ? 0.7 : 0.4, life: 0.45, dir: f.clone().multiplyScalar(0.4), kind: st.foam ? 'foam' : 'dust' });
    const hits = g.mess.sweep(this.pos, this.yaw, range, half, (fin ? 2 : 1) * 1);
    if (fin && st.foam > 1) {
      g.smoke.burst(this.pos.clone().setY(0.2), { n: 16, ring: true, size: 0.36, speed: 6, life: 0.6, kind: 'foam' });
      hits.push(...g.mess.sweep(this.pos, this.yaw, 3, Math.PI, 2));
    }
    g.onHits(hits, at, fin, false);
  }
}
