import * as THREE from 'three';
import { slipperParts } from '../actors/mom';
import type { Enemy } from '../actors/enemyPort';
import { rand, TAU } from '../core/math';
import type { Game } from '../game';
import { ball, box, build, lathe, tube, type Part } from '../gfx/geo';
import { atlas } from '../gfx/textures';
import { caster, charMat, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';
import { PAL, SP } from '../gfx/vfx';
import type { Stats } from '../rogue/stats';
import { blocked, collide } from '../world/room';

function robotParts(): Part[] {
  const p: Part[] = [
    lathe([[0, 0.02], [0.22, 0.02], [0.26, 0.045], [0.26, 0.11], [0.22, 0.135], [0, 0.14]], 32).paint(0x3b3f4a, 0x1f2129),
    lathe([[0, 0], [0.09, 0], [0.085, 0.02], [0, 0.022]], 24).at(0, 0.138, -0.04).paint(0xd9dde8, 0x8a90a8),
    ball(0.022, 0.012, 0.022, 10, 6).at(0, 0.162, -0.04).paint(0xe0263a, 0x8f1530),
  ];
  for (const s of [-1, 1]) {
    p.push(ball(0.045, 0.045, 0.02, 12, 8).at(s * 0.07, 0.15, 0.13).paint(0xffffff, 0xd8d0ea, { line: 0.6 }), ball(0.018, 0.022, 0.012, 8, 6).at(s * 0.064, 0.152, 0.148).paint(0x160d1b, 0x160d1b, { line: 0 }));
    for (let i = 0; i < 3; i++) p.push(tube([[s * 0.17, 0.03, 0.17], [s * (0.27 + i * 0.02), 0.015, 0.15 + i * 0.05]], [0.008, 0.003], { seg: 5 }).paint(0xffd426, 0xc4901a));
  }
  p.push(box(0.2, 0.04, 0.02, 0.008).at(0, 0.07, 0.262).paint(0x8fd0ff, 0x3b7ab0));
  return p;
}

interface Robot { mesh: THREE.Object3D; p: THREE.Vector3; yaw: number; target: THREE.Vector3 | null; think: number; detour: number }
interface Trail { p: THREE.Vector3; t: number; life: number; kind: 'fire' | 'water'; tick: number }

/** Everything that cleans and fights on its own: robots, orbiting slippers, trails, timers. */
export class Companions {
  private robots: Robot[] = [];
  private slippers: THREE.Object3D[] = [];
  private trails: Trail[] = [];
  private robotGeo = build(robotParts());
  private angle = 0;
  private fanT = 3; private rainT = 3; private zapT = 2; private shoutT = 5; private magT = 0; private trailT = 0; private shieldT = 0; private pressureN = 0;
  private hitCd = new WeakMap<Enemy, number>();
  shieldReady = false;
  private bubble: THREE.Mesh;

  constructor(private g: Game) {
    for (let i = 0; i < 2; i++) {
      const mesh = caster(toonMesh(this.robotGeo, charMat(), lineMat({ px: 2.3 })), LAYER_DYN);
      mesh.visible = false; g.scene.add(mesh);
      this.robots.push({ mesh, p: mesh.position, yaw: 0, target: null, think: 0, detour: 0 });
    }
    const sg = build(slipperParts()), sm = charMat({ map: atlas() }), sl = lineMat({ px: 2.2 });
    for (let i = 0; i < 4; i++) { const m = caster(toonMesh(sg, sm, sl), LAYER_DYN); m.visible = false; m.scale.setScalar(1.7); g.scene.add(m); this.slippers.push(m); }
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 16), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.18, depthWrite: false }));
    this.bubble.visible = false; g.scene.add(this.bubble);
  }

  reset() {
    this.robots.forEach((r) => { r.mesh.visible = false; r.target = null; });
    this.slippers.forEach((s) => (s.visible = false));
    this.trails = []; this.fanT = 3; this.rainT = 3; this.zapT = 2; this.shoutT = 5; this.magT = 0; this.pressureN = 0; this.shieldT = 0; this.shieldReady = false;
    this.bubble.visible = false;
  }

  /** Called at the start of each day. */
  start(s: Stats) {
    this.reset();
    this.shieldReady = s.shield > 0 || s.startShield;
    const h = this.g.hero.pos;
    this.robots.forEach((r, i) => { r.p.set(h.x + (i ? -0.9 : 0.9), 0, h.z + 0.4); collide(r.p, 0.3); });
  }

  /** One hit soaked by the bubble. */
  absorb() {
    if (!this.shieldReady) return false;
    this.shieldReady = false; this.shieldT = this.g.stats.shield || 1e9;
    const h = this.g.hero.pos;
    this.g.vfx.words.emit('BỤP!', { x: h.x, y: 1.7, z: h.z }, { h: 0.45, fill: '#c9f0ff' });
    this.g.vfx.bubbles({ x: h.x, y: 0.8, z: h.z }, 14, 0.6, 0.09);
    this.g.snd.poof(1);
    return true;
  }

  onClean() {
    const s = this.g.stats;
    if (!s.pressure) return;
    if (++this.pressureN < s.pressure) return;
    this.pressureN = 0;
    const h = this.g.hero.pos.clone();
    this.g.vfx.words.emit('XÌ… BÙM!', { x: h.x, y: 1.9, z: h.z }, { h: 0.5, fill: '#ff8a5a' });
    this.g.vfx.rings.emit(h, 2.4, [1, 0.5, 0.3]);
    this.g.vfx.puffs.emit(h, { n: 14, size: 0.3, spread: 0.6, vel: 3.4, life: 0.6, pal: PAL.gold });
    this.g.snd.poof(1.4); this.g.rig.shake(0.45);
    this.g.passive(() => { this.g.mess.magnet(h, 2.1, 12); this.g.mess.wipeNear(h, 1.5, 4); });
    this.blast(h, 2.3, 3);
  }

  private blast(p: THREE.Vector3, r: number, dmg: number) {
    for (const e of this.g.enemyPort.active) if (Math.hypot(e.p.x - p.x, e.p.z - p.z) < r + e.r) this.g.enemyPort.hit(e, dmg * this.g.stats.damage, e.p.clone().sub(p).setY(0).normalize());
  }

  private lightning(a: THREE.Vector3, b: THREE.Vector3) {
    const fx = this.g.vfx, n = 6;
    for (let i = 0; i <= n; i++) {
      const k = i / n, p = a.clone().lerp(b, k);
      if (i && i < n) p.add(new THREE.Vector3(rand(-0.18, 0.18), rand(-0.18, 0.18), rand(-0.18, 0.18)));
      fx.sparks.emit(p, { n: 1, k: SP.dot, size: 0.07, vel: 0, up: 0, life: 0.18, spread: 0, c: [1.1, 1.2, 1.6] });
      fx.sparks.emit(p, { n: 1, k: SP.streak, size: 0.04, vel: 1.4, up: 0.8, life: 0.14, c: [1.4, 1.3, 0.6] });
    }
    fx.sparks.emit(b, { n: 1, k: SP.burst, size: 0.2, vel: 0, up: 0, life: 0.16, spread: 0, c: [1.2, 1.3, 1.6] });
  }

  /** Chain lightning from a point across nearby monsters (and litter if monsters run out). */
  chainFrom(p: THREE.Vector3, jumps: number, skip?: Enemy) {
    let from = p.clone().setY(0.4), left = jumps;
    const done = new Set<Enemy>(skip ? [skip] : []);
    while (left > 0) {
      const e = this.g.enemyPort.active.filter((x) => !done.has(x) && Math.hypot(x.p.x - from.x, x.p.z - from.z) < 2.4).sort((a, b) => a.p.distanceToSquared(from) - b.p.distanceToSquared(from))[0];
      if (!e) break;
      done.add(e);
      const to = e.p.clone().setY(e.p.y + 0.3);
      this.lightning(from, to);
      this.g.enemyPort.hit(e, this.g.stats.damage, new THREE.Vector3(0, 0, -1));
      from = to; left--;
    }
    if (left > 0) {
      const t = this.g.mess.nearestLitter(from);
      if (t && t.distanceTo(from) < 1.8) { this.lightning(from, t.clone().setY(0.15)); this.g.passive(() => this.g.mess.magnet(t, 0.3, left)); }
    }
  }

  update(dt: number, dashing: boolean) {
    if (dt <= 0) return;
    const g = this.g, s = g.stats, h = g.hero.pos, fx = g.vfx, duos = g.duoSet;

    /* magnet (wifi, vacuum) */
    if (s.magnet > 0) { this.magT -= dt; if (this.magT <= 0) { this.magT = 0.22; const n = g.passive(() => g.mess.magnet(h, s.magnet, 2)); if (n && duos.has('vechai') && Math.random() < 0.18) g.addCoins(1, h); } }

    /* shield */
    if (!this.shieldReady && s.shield > 0) { this.shieldT -= dt; if (this.shieldT <= 0) { this.shieldReady = true; fx.rings.emit(h, 1.2, [0.6, 0.9, 1]); g.snd.drop(); } }
    this.bubble.visible = this.shieldReady;
    if (this.shieldReady) { this.bubble.position.set(h.x, 0.75, h.z); this.bubble.scale.setScalar(1 + Math.sin(performance.now() * 0.006) * 0.035); }

    /* orbiting slippers */
    this.angle += dt * (duos.has('daquang') ? 4.6 : 3.3);
    this.slippers.forEach((m, i) => {
      m.visible = i < s.orbit;
      if (!m.visible) return;
      const a = this.angle + (i / s.orbit) * TAU, R = 1.08;
      m.position.set(h.x + Math.cos(a) * R, 0.62 + Math.sin(a * 2 + i) * 0.07, h.z + Math.sin(a) * R);
      m.rotation.set(0.5, -a, a * 3);
      if (g.passive(() => g.mess.magnet(m.position, 0.3, 1))) fx.glints(m.position, 1, 0.1, 0.1);
      for (const e of g.enemyPort.active) {
        if (Math.hypot(e.p.x - m.position.x, e.p.z - m.position.z) > e.r + 0.22 || e.p.y > 1.8) continue;
        const cd = this.hitCd.get(e) ?? 0, now = performance.now();
        if (now < cd) continue;
        this.hitCd.set(e, now + 450);
        g.enemyPort.hit(e, (duos.has('daquang') ? 2 : 1) * s.damage, e.p.clone().sub(h).setY(0).normalize());
        fx.hitFx(e.p.clone().setY(0.4), 0.6); g.snd.hit(0.4);
      }
    });

    /* robots */
    const count = s.robot >= 3 ? 2 : s.robot ? 1 : 0;
    const speed = (s.robot >= 2 ? 1.9 : 1.3) * (duos.has('meorobot') ? 1.5 : 1);
    this.robots.forEach((r, i) => {
      r.mesh.visible = i < count;
      if (!r.mesh.visible) return;
      r.think -= dt; r.detour -= dt;
      if (r.think <= 0) {
        r.think = 0.6;
        const t = g.mess.nearestLitter(i ? r.p.clone().add(new THREE.Vector3(-1.6, 0, 0)) : r.p, s.robot >= 2);
        r.target = t ? t.clone() : new THREE.Vector3(rand(-4, 5), 0, rand(-2.6, 2.6));
      }
      if (r.target) {
        if (r.detour <= 0) r.yaw = Math.atan2(r.target.x - r.p.x, r.target.z - r.p.z);
        const nx = r.p.x + Math.sin(r.yaw) * speed * dt, nz = r.p.z + Math.cos(r.yaw) * speed * dt;
        if (blocked(nx, nz, 0.24)) { r.yaw += (Math.random() < 0.5 ? 1 : -1) * rand(1, 2.2); r.detour = 0.55; if (Math.random() < 0.12) fx.words.emit('LỖI E04', { x: r.p.x, y: 0.7, z: r.p.z }, { h: 0.22, fill: '#ff8a8a', life: 0.7 }); }
        else { r.p.x = nx; r.p.z = nz; }
        if (Math.hypot(r.target.x - r.p.x, r.target.z - r.p.z) < 0.2) r.think = 0;
      }
      g.passive(() => { g.mess.magnet(r.p, 0.34, 1); if (s.robot >= 2) g.mess.wipeNear(r.p, 0.16, 1); });
      r.mesh.rotation.y = r.yaw;
      r.mesh.position.y = Math.abs(Math.sin(performance.now() * 0.02 + i)) * 0.012;
    });
    if (count && duos.has('meorobot')) { const r = this.robots[0]; g.cat.running = false; g.cat.pos.set(r.p.x, 0.14, r.p.z); g.cat.root.rotation.y = r.yaw; }

    /* fire & water trails */
    if (dashing && (s.fireTrail || s.waterTrail)) {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.05;
        if (s.fireTrail) this.trails.push({ p: h.clone().setY(0), t: 0, life: [1.2, 1.8, 2.6][s.fireTrail - 1], kind: 'fire', tick: 0 });
        if (s.waterTrail) this.trails.push({ p: h.clone().setY(0), t: 0, life: 0.5, kind: 'water', tick: 0 });
      }
    }
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      t.t += dt; t.tick -= dt;
      if (t.t > t.life) { this.trails.splice(i, 1); continue; }
      if (t.tick > 0) continue;
      t.tick = 0.16;
      if (t.kind === 'fire') {
        if (Math.random() < 0.6) fx.puffs.emit({ x: t.p.x, y: 0.08, z: t.p.z }, { n: 1, size: 0.11, spread: 0.12, vel: 0.2, up: 1.4, life: 0.34, pal: Math.random() < 0.5 ? PAL.gold : PAL.rage });
        g.passive(() => { g.mess.magnet(t.p, 0.36, 1); if (duos.has('lauthai')) g.mess.wipeNear(t.p, 0.25, 1); });
        for (const e of g.enemyPort.active) {
          if (Math.hypot(e.p.x - t.p.x, e.p.z - t.p.z) > e.r + 0.25 || e.p.y > 1.2) continue;
          const cd = this.hitCd.get(e) ?? 0, now = performance.now();
          if (now < cd) continue;
          this.hitCd.set(e, now + 500); g.enemyPort.hit(e, s.damage, new THREE.Vector3(0, 0, -0.3));
        }
      } else {
        if (Math.random() < 0.5) fx.bubbles({ x: t.p.x, y: 0.1, z: t.p.z }, 2, 0.25, 0.06);
        g.passive(() => g.mess.wipeNear(t.p, s.waterTrail >= 2 ? 0.62 : 0.42, 2));
      }
    }

    /* fan */
    if (s.fan) {
      this.fanT -= dt;
      if (this.fanT <= 0) {
        this.fanT = [6, 4.5, 3][s.fan - 1];
        const got = g.passive(() => g.mess.collectRandom([2, 3, 5][s.fan - 1]));
        if (got.length) {
          const p = got[0];
          fx.words.emit('VÙÙ!', { x: p.x, y: 0.9, z: p.z }, { h: 0.36, fill: '#d9f3ff', life: 0.6 });
          got.forEach((q) => fx.sparks.emit({ x: q.x, y: 0.2, z: q.z }, { n: 5, k: SP.streak, size: 0.04, vel: 1.8, up: 1.4, life: 0.3, c: [0.9, 1.2, 1.3] }));
          g.snd.gust();
        }
      }
    }
    /* leaky roof */
    if (s.rain) {
      this.rainT -= dt;
      if (this.rainT <= 0) {
        this.rainT = [5, 3.5, 2.4][s.rain - 1];
        const st = g.mess.randomStain();
        if (st) {
          fx.sparks.emit({ x: st.x, y: 2.4, z: st.z }, { n: 1, k: SP.streak, size: 0.12, st: 7, vel: 0, up: 0, life: 0.22, spread: 0, c: [0.7, 1, 1.4], dir: { x: 0, y: -10, z: 0 } });
          g.passive(() => g.mess.wipe(st));
          fx.words.emit('TÁCH!', { x: st.x, y: 0.6, z: st.z }, { h: 0.24, fill: '#c9f0ff', life: 0.5 });
          g.snd.drop();
        }
      }
    }
    /* electric swatter */
    if (s.zap) {
      this.zapT -= dt;
      if (this.zapT <= 0) {
        this.zapT = [3.6, 2.6, 1.8][s.zap - 1];
        const from = h.clone().setY(1.2);
        const e = g.enemyPort.active.filter((x) => Math.hypot(x.p.x - h.x, x.p.z - h.z) < 5.5).sort((a, b) => a.p.distanceToSquared(h) - b.p.distanceToSquared(h))[0];
        if (e) {
          this.lightning(from, e.p.clone().setY(e.p.y + 0.3));
          g.enemyPort.hit(e, s.damage * 1.5, new THREE.Vector3(0, 0, -1));
          fx.words.emit('XẸT!', { x: e.p.x, y: e.p.y + 1, z: e.p.z }, { h: 0.32, fill: '#fff27a', life: 0.4 });
          this.chainFrom(e.p, s.chain, e);
          g.snd.click();
        } else {
          const t = g.mess.nearestLitter(h);
          if (t) { this.lightning(from, t.clone().setY(0.15)); g.passive(() => g.mess.magnet(t, 0.25, 1)); g.snd.click(); }
        }
      }
    }
    /* mum's voice */
    if (s.shout) {
      this.shoutT -= dt;
      if (this.shoutT <= 0) {
        this.shoutT = s.shout >= 2 ? 7.5 : 11;
        fx.words.emit('DỌN ĐI!!!', { x: h.x, y: 2.3, z: h.z }, { h: 0.72, fill: '#ff5a5f', life: 0.9 });
        fx.rings.emit(h, 3, [1, 0.45, 0.45]);
        g.rig.shake(0.55); g.snd.momStep(1); g.snd.alarm();
        g.passive(() => { g.mess.wipeNear(h, 2.5, 6); g.mess.magnet(h, 1.8, 6); });
        this.blast(h, 2.6, 1);
      }
    }
  }

  dispose() {
    this.robots.forEach((r) => r.mesh.removeFromParent());
    this.slippers.forEach((s) => s.removeFromParent());
    this.bubble.removeFromParent();
  }
}
