/** House monsters. Bụi Tinh shed mess, roaches fly at your face, mosquitoes dive, socks stink – and four bosses. */
import * as THREE from 'three';
import { toonMesh } from '../render/builder';
import { LAYER } from '../render/toon';
import { dustBunny } from '../world/props';
import { golemGeo, mosquitoGeo, roachGeo, sockGeo, washerGeo, wingGeo } from '../world/extra';
import type { Field } from '../world/field';

export type Kind = 'bunny' | 'king' | 'roach' | 'mosquito' | 'sock' | 'golem' | 'washer' | 'queen';
export const BOSSES: Kind[] = ['king', 'golem', 'washer', 'queen'];
export type ESt = 'wait' | 'hop' | 'run' | 'hit' | 'tell' | 'leap' | 'fly' | 'charge' | 'suck' | 'stun' | 'dead';

export interface Enemy {
  kind: Kind; g: THREE.Group; m: THREE.Object3D; wings: THREE.Object3D[]; p: THREE.Vector3; v: THREE.Vector3; hp: number; max: number;
  king: boolean; st: ESt; t: number; shed: number; yaw: number; flash: number; aim: THREE.Vector3; r: number; base: number; seed: number; n: number;
}
export interface EnemyEvents {
  shed(e: Enemy): void; touch(e: Enemy): void; slam(e: Enemy): void; tell(e: Enemy): void; die(e: Enemy): void;
  plate(from: THREE.Vector3, to: THREE.Vector3): void; stink(p: THREE.Vector3): void; brood(e: Enemy): void; suck(e: Enemy, dt: number): void; crash(e: Enemy): void;
}

const STATS: Record<Kind, { r: number; base: number; outline: number }> = {
  bunny: { r: 0.27, base: 1.15, outline: 2.5 }, king: { r: 0.72, base: 3.1, outline: 3 }, roach: { r: 0.26, base: 1.2, outline: 2.2 },
  mosquito: { r: 0.22, base: 1.15, outline: 2 }, sock: { r: 0.3, base: 1.05, outline: 2.4 }, golem: { r: 0.62, base: 1.25, outline: 2.8 },
  washer: { r: 0.72, base: 1.15, outline: 2.8 }, queen: { r: 0.6, base: 3.0, outline: 2.8 },
};

export class Enemies {
  group = new THREE.Group(); list: Enemy[] = [];
  private geo: Partial<Record<Kind | 'wing', THREE.BufferGeometry>> = {};
  private pool: Partial<Record<Kind, { g: THREE.Group; m: THREE.Object3D; wings: THREE.Object3D[] }[]>> = {};
  constructor(private field: Field) {}

  get boss() { return this.list.find((b) => b.king && b.st !== 'dead'); }
  clear() { this.list.forEach((b) => this.release(b)); this.list = []; }

  private geometry(k: Kind | 'wing') {
    return (this.geo[k] ??= k === 'bunny' ? dustBunny(false) : k === 'king' ? dustBunny(true) : k === 'roach' || k === 'queen' ? roachGeo() : k === 'mosquito' ? mosquitoGeo() : k === 'sock' ? sockGeo() : k === 'golem' ? golemGeo() : k === 'washer' ? washerGeo() : wingGeo());
  }
  private acquire(kind: Kind) {
    const hit = this.pool[kind]?.pop();
    if (hit) return hit;
    const s = STATS[kind], g = new THREE.Group(), m = toonMesh(this.geometry(kind), { layer: LAYER.DYNAMIC, outline: s.outline, spec: kind === 'washer' || kind === 'golem' ? 0.8 : 0 });
    g.add(m);
    const wings: THREE.Object3D[] = [];
    if (kind === 'roach' || kind === 'queen' || kind === 'mosquito') for (const side of [-1, 1]) {
      const w = new THREE.Group(), mesh = toonMesh(this.geometry('wing'), { layer: LAYER.DYNAMIC, outline: 1.4 });
      mesh.scale.x = side; w.add(mesh); w.position.set(side * 0.03, kind === 'mosquito' ? 0.07 : 0.17, -0.02); m.add(w); wings.push(w);
    }
    if (kind === 'queen') { const c = toonMesh(this.geometry('king'), { layer: LAYER.DYNAMIC, outline: 1 }); c.scale.setScalar(0.34); c.position.set(0, 0.13, 0.16); m.add(c); }
    return { g, m, wings };
  }
  private release(b: Enemy) { this.group.remove(b.g); (this.pool[b.kind] ??= []).push({ g: b.g, m: b.m, wings: b.wings }); }

  spawn(kind: Kind, hero: THREE.Vector3, hp: number, at?: THREE.Vector3) {
    const boss = BOSSES.includes(kind), s = STATS[kind];
    let x = 0, z = 0;
    if (at) { x = at.x; z = at.z; }
    else for (let i = 0; i < 20; i++) { [x, z] = this.field.spot(boss ? 0.9 : 0.35); if (Math.hypot(x - hero.x, z - hero.z) > 2.8) break; }
    const { g, m, wings } = this.acquire(kind);
    m.scale.setScalar(s.base); m.rotation.set(0, 0, 0); m.position.set(0, 0, 0);
    g.position.set(x, boss ? 5.5 : kind === 'mosquito' ? 2.6 : 0, z); g.rotation.set(0, 0, 0); g.visible = true;
    this.group.add(g);
    const b: Enemy = { kind, g, m, wings, p: g.position, v: new THREE.Vector3(), hp, max: hp, king: boss, st: boss ? 'leap' : kind === 'mosquito' ? 'fly' : 'wait', t: Math.random() * 0.4, shed: 3 + Math.random() * 4, yaw: 0, flash: 0, aim: new THREE.Vector3(x, 0, z), r: s.r, base: s.base, seed: Math.random(), n: 0 };
    this.list.push(b);
    return b;
  }

  hit(b: Enemy, dir: THREE.Vector3, dmg: number, ev: EnemyEvents): boolean {
    if (b.st === 'dead') return false;
    b.hp -= dmg; b.flash = 1;
    if (b.hp <= 0) { b.st = 'dead'; b.t = 0; b.v.set(dir.x * 9, 6, dir.z * 9); ev.die(b); return true; }
    if (!b.king) { b.st = 'hit'; b.t = 0; b.v.set(dir.x * 6.5, 3.4, dir.z * 6.5); }
    else b.m.scale.set(b.base * 1.14, b.base * 0.84, b.base * 1.14);
    return true;
  }

  private flashMat(o: THREE.Object3D, k: number) {
    const mat = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
    if (mat?.uniforms?.uFlash) (mat.uniforms.uFlash.value as THREE.Vector4).set(1, 1, 1, k);
  }

  update(dt: number, hero: THREE.Vector3, ev: EnemyEvents, speed = 1) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      b.flash = Math.max(0, b.flash - dt * 7);
      this.flashMat(b.m, b.flash > 0.35 ? 0.9 : b.st === 'tell' && Math.floor(b.t * 12) % 2 ? 0.45 : 0);
      const dx = hero.x - b.p.x, dz = hero.z - b.p.z, d = Math.hypot(dx, dz) || 1, base = b.base;
      const face = (k = 8, y = Math.atan2(dx, dz)) => { let e = y - b.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); b.yaw += e * Math.min(1, dt * k); };
      if (b.st === 'dead') {
        b.p.addScaledVector(b.v, dt); b.v.y -= 16 * dt; b.m.rotation.x += dt * 14; b.m.scale.multiplyScalar(Math.exp(-dt * 3.2));
        b.t += dt;
        if (b.t > (b.king ? 0.7 : 0.32)) { this.release(b); this.list.splice(i, 1); }
        continue;
      }
      const sdt = dt * speed;
      b.t += sdt;
      if (b.wings.length) {
        const air = b.p.y > 0.3 || b.kind === 'mosquito';
        const a = air ? Math.sin(performance.now() * 0.08 + b.seed * 9) * 0.8 : 0;
        b.wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (air ? 0.35 + a : 0.05); w.rotation.y = air ? 0 : (k ? -1 : 1) * 0.1; });
      }

      /* --- grounded hop / flight / boss state machines --- */
      if (b.st === 'hit') {
        b.v.y -= 15 * sdt; this.move(b, sdt); b.p.y += b.v.y * sdt; b.m.rotation.x += sdt * 18;
        const floor = b.kind === 'mosquito' ? 1.3 : 0;
        if (b.p.y <= floor && b.v.y < 0) { b.p.y = floor; b.m.rotation.x = 0; b.st = b.kind === 'mosquito' ? 'fly' : 'wait'; b.t = 0; }
      } else if (b.kind === 'bunny') {
        if (b.st === 'wait') {
          face(); const s = 1 + Math.sin(b.t * 9) * 0.05; b.m.scale.set(base * (2 - s), base * s, base * (2 - s));
          if (b.t > 0.3 + (i % 3) * 0.15) { b.t = 0; b.st = 'hop'; const flee = d < 1.7 && i % 2 === 0; const a = flee ? Math.atan2(-dx, -dz) + (Math.random() - 0.5) : (d < 4.5 ? Math.atan2(dx, dz) : Math.random() * 6.283) + (Math.random() - 0.5) * 0.9; b.v.set(Math.sin(a) * 2.5, 3.1, Math.cos(a) * 2.5); }
        } else this.ballistic(b, sdt, 15);
      } else if (b.kind === 'king') {
        if (b.st === 'wait') {
          face(); const s = 1 + Math.sin(b.t * 9) * 0.05; b.m.scale.set(base * (2 - s), base * s, base * (2 - s));
          if (b.t > 0.85) { b.t = 0; b.st = 'tell'; b.aim.set(hero.x, 0, hero.z); ev.tell(b); }
        } else if (b.st === 'tell') this.windup(b, 0.62, 0.72);
        else if (this.ballistic(b, sdt, 20)) ev.slam(b);
      } else if (b.kind === 'roach') {
        if (b.st === 'wait') {
          face(5); b.m.rotation.z = Math.sin(b.t * 30) * 0.05;
          if (b.t > 0.35 + b.seed * 0.4) {
            b.t = 0; b.m.rotation.z = 0;
            if (Math.random() < 0.18 && d < 5) { b.st = 'tell'; ev.tell(b); }
            else { b.st = 'run'; const a = Math.atan2(dx, dz) + (Math.random() < 0.55 ? (Math.random() < 0.5 ? 1 : -1) * (0.9 + Math.random()) : 0); b.v.set(Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6); }
          }
        } else if (b.st === 'run') {
          face(18, Math.atan2(b.v.x, b.v.z) + Math.sin(b.t * 26) * 0.35); this.move(b, sdt); b.m.position.y = Math.abs(Math.sin(b.t * 34)) * 0.025;
          if (b.t > 0.45) { b.st = 'wait'; b.t = 0; b.m.position.y = 0; }
        } else if (b.st === 'tell') {
          face(20); b.m.position.y = Math.abs(Math.sin(b.t * 40)) * 0.06;
          if (b.t > 0.55) { b.st = 'fly'; b.t = 0; b.m.position.y = 0; b.aim.set(hero.x, 0, hero.z); const T = Math.max(0.55, Math.hypot(b.aim.x - b.p.x, b.aim.z - b.p.z) / 5); b.v.set((b.aim.x - b.p.x) / T, 0.5 * 7 * T + 1 / T, (b.aim.z - b.p.z) / T); }
        } else {
          b.v.y -= 7 * sdt; b.p.x += b.v.x * sdt; b.p.z += b.v.z * sdt; b.p.y += b.v.y * sdt; face(20, Math.atan2(b.v.x, b.v.z)); this.clampRoom(b);
          if (b.p.y <= 0) { b.p.y = 0; b.st = 'wait'; b.t = 0; }
        }
      } else if (b.kind === 'mosquito') {
        if (b.st === 'fly') {
          const a = b.t * 1.7 + b.seed * 6.28, tx = hero.x + Math.cos(a) * 2.1, tz = hero.z + Math.sin(a) * 1.6;
          b.p.x += (tx - b.p.x) * Math.min(1, sdt * 1.6); b.p.z += (tz - b.p.z) * Math.min(1, sdt * 1.6); b.p.y += (1.42 + Math.sin(b.t * 6) * 0.16 - b.p.y) * Math.min(1, sdt * 3); face(8);
          if (b.t > 2.6 + b.seed * 1.8) { b.st = 'tell'; b.t = 0; ev.tell(b); }
        } else if (b.st === 'tell') { face(20); b.p.y += sdt * 0.5; if (b.t > 0.55) { b.st = 'leap'; b.t = 0; b.v.set(hero.x - b.p.x, 0.9 - b.p.y, hero.z - b.p.z).normalize().multiplyScalar(6.5); } }
        else { b.p.addScaledVector(b.v, sdt); if (b.t > 0.55 || b.p.y < 0.6) { b.st = 'fly'; b.t = 0; } }
        b.m.rotation.z = Math.sin(b.t * 17) * 0.12;
      } else if (b.kind === 'sock') {
        if (b.st !== 'wait') { b.st = 'wait'; b.t = 0; }
        face(3); const s = Math.sin(b.t * 6); b.m.rotation.z = s * 0.16; b.m.position.y = Math.abs(s) * 0.05;
        if (d > 0.7) { b.v.set((dx / d) * 0.95, 0, (dz / d) * 0.95); this.move(b, sdt); }
        b.shed -= sdt; if (b.shed <= 0) { b.shed = 4.2 + Math.random() * 2; ev.stink(b.p); }
      } else if (b.kind === 'golem') {
        if (b.st === 'wait') {
          face(3); b.m.rotation.z = Math.sin(b.t * 4) * 0.06;
          if (d > 2.6) { b.v.set((dx / d) * 0.8, 0, (dz / d) * 0.8); this.move(b, sdt); }
          if (b.t > 1.9) {
            b.t = 0; b.n++;
            if (b.n % 3 === 0) { b.st = 'tell'; b.aim.set(hero.x, 0, hero.z); ev.tell(b); }
            else { const from = new THREE.Vector3(b.p.x, 1.6, b.p.z); const cnt = b.hp < b.max * 0.5 ? 5 : 3; for (let k = 0; k < cnt; k++) { const a = (k / cnt) * 6.28 + Math.random(); ev.plate(from, new THREE.Vector3(hero.x + (k ? Math.cos(a) * 1.5 : 0), 0, hero.z + (k ? Math.sin(a) * 1.2 : 0))); } b.m.scale.set(base * 0.86, base * 1.18, base * 0.86); }
          }
        } else if (b.st === 'tell') this.windup(b, 0.75, 0.75);
        else if (this.ballistic(b, sdt, 20)) ev.slam(b);
        if (b.st === 'wait') { const k = Math.min(1, sdt * 7); b.m.scale.x += (base - b.m.scale.x) * k; b.m.scale.y += (base - b.m.scale.y) * k; b.m.scale.z += (base - b.m.scale.z) * k; }
      } else if (b.kind === 'washer') {
        if (b.st === 'wait') {
          face(5); b.m.position.x = Math.sin(b.t * 34) * 0.02;
          if (b.t > 1.3) { b.t = 0; b.n++; if (b.n % 3 === 0) { b.st = 'suck'; ev.tell(b); } else { b.st = 'tell'; b.aim.set(hero.x, 0, hero.z); ev.tell(b); } }
        } else if (b.st === 'tell') {
          face(12); b.m.position.x = Math.sin(b.t * 70) * 0.05;
          if (b.t > 0.75) { b.st = 'charge'; b.t = 0; b.m.position.x = 0; const l = Math.hypot(b.aim.x - b.p.x, b.aim.z - b.p.z) || 1; b.v.set(((b.aim.x - b.p.x) / l) * 8.6, 0, ((b.aim.z - b.p.z) / l) * 8.6); }
        } else if (b.st === 'charge') {
          b.p.x += b.v.x * sdt; b.p.z += b.v.z * sdt; b.m.rotation.z = Math.sin(b.t * 40) * 0.08;
          if (d < 0.9) ev.touch(b);
          const hitWall = this.clampRoom(b, 0.6);
          if (hitWall || b.t > 1.4) { b.st = 'stun'; b.t = 0; b.m.rotation.z = 0; if (hitWall) ev.crash(b); }
        } else if (b.st === 'suck') { face(6); ev.suck(b, sdt); b.m.rotation.y += 0; b.m.scale.setScalar(base * (1 + Math.sin(b.t * 20) * 0.04)); if (b.t > 2.2) { b.st = 'stun'; b.t = 0; b.m.scale.setScalar(base); } }
        else if (b.st === 'stun') { b.m.rotation.z = Math.sin(b.t * 8) * 0.1; if (b.t > 1.6) { b.st = 'wait'; b.t = 0; b.m.rotation.z = 0; } }
        else if (this.ballistic(b, sdt, 20)) ev.slam(b);
      } else if (b.kind === 'queen') {
        if (b.st === 'fly' || b.st === 'wait') {
          b.st = 'fly'; const a = b.t * 0.9 + b.seed * 6, tx = Math.cos(a) * 4.5, tz = Math.sin(a * 1.6) * 1.8;
          b.p.x += (tx - b.p.x) * Math.min(1, sdt * 1.4); b.p.z += (tz - b.p.z) * Math.min(1, sdt * 1.4); b.p.y += (1.1 + Math.sin(b.t * 5) * 0.2 - b.p.y) * Math.min(1, sdt * 3); face(6);
          if (b.t > 2.6) { b.t = 0; b.n++; if (b.n % 2 === 0) ev.brood(b); else { b.st = 'tell'; b.aim.set(hero.x, 0, hero.z); ev.tell(b); } }
        } else if (b.st === 'tell') { face(12); if (b.t > 0.7) { b.st = 'leap'; b.t = 0; const T = 0.65; b.v.set((b.aim.x - b.p.x) / T, (0 - b.p.y) / T + 0.5 * 20 * T, (b.aim.z - b.p.z) / T); } }
        else if (this.ballistic(b, sdt, 20)) { ev.slam(b); b.st = 'stun'; }
        else if (b.st === 'stun') { if (b.t > 1.2) { b.st = 'fly'; b.t = 0; } }
      }

      b.g.rotation.y = b.yaw;
      if (b.kind === 'bunny' || b.kind === 'roach') { b.shed -= sdt; if (b.shed <= 0) { b.shed = (b.kind === 'roach' ? 9 : 6.5) + Math.random() * 4; ev.shed(b); } }
      const touching = d < b.r + 0.24 && b.p.y < (b.kind === 'mosquito' ? 1.5 : 0.8);
      if (touching && (b.kind === 'bunny' || b.kind === 'sock' || (b.kind === 'roach' && (b.st === 'run' || b.st === 'fly')) || (b.kind === 'mosquito' && b.st === 'leap'))) ev.touch(b);
    }
  }

  private windup(b: Enemy, wind: number, T: number) {
    const k = Math.min(1, b.t / (wind * 0.9)), base = b.base;
    b.m.scale.set(base * (1 + k * 0.22), base * (1 - k * 0.34), base * (1 + k * 0.22));
    if (b.t > wind) { b.st = 'leap'; b.t = 0; b.v.set((b.aim.x - b.p.x) / T, 0.5 * 20 * T, (b.aim.z - b.p.z) / T); }
  }
  /** returns true on landing */
  private ballistic(b: Enemy, dt: number, g: number) {
    if (b.st !== 'hop' && b.st !== 'leap') return false;
    b.v.y -= g * dt; this.move(b, dt); b.p.y += b.v.y * dt;
    const st = 1 + THREE.MathUtils.clamp(b.v.y * 0.05, -0.18, 0.25); b.m.scale.set(b.base / Math.sqrt(st), b.base * st, b.base / Math.sqrt(st));
    if (b.p.y <= 0 && b.v.y <= 0) {
      b.p.y = 0; b.st = 'wait'; b.t = 0;
      if (b.king) { this.clampRoom(b, 0.8); b.m.scale.set(b.base * 1.35, b.base * 0.6, b.base * 1.35); }
      return true;
    }
    return false;
  }
  private move(b: Enemy, dt: number) {
    const nx = b.p.x + b.v.x * dt, nz = b.p.z + b.v.z * dt;
    if (b.king || b.p.y > 1 || !this.field.blocked(nx, nz, 0.2)) { b.p.x = nx; b.p.z = nz; }
    else { b.v.x *= -0.6; b.v.z *= -0.6; }
  }
  private clampRoom(b: Enemy, m = 0.3) {
    const x = THREE.MathUtils.clamp(b.p.x, -7.9 + m, 7.9 - m), z = THREE.MathUtils.clamp(b.p.z, -4.1 + m, 4.2 - m), hit = x !== b.p.x || z !== b.p.z;
    b.p.x = x; b.p.z = z; return hit;
  }
}
