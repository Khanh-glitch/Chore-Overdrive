import * as THREE from 'three';
import { MP, slipperParts } from '../actors/mom';
import { clamp, dampAng, rand, TAU, wrapAng } from '../core/math';
import { MOM_SHOUTS, NAMES } from '../data/lines';
import type { Game } from '../game';
import { build } from '../gfx/geo';
import { atlas } from '../gfx/textures';
import { caster, charMat, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';
import { PAL, SP } from '../gfx/vfx';
import type { Cleaned, Kind } from '../world/mess';
import { blocked, collide } from '../world/room';

interface Shot { mesh: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t: number; T: number; back: boolean; arc: number; delay: number }
interface Ring { mesh: THREE.Mesh; c: THREE.Vector3; r: number; hit: boolean }
interface Sweeper { mesh: THREE.Object3D; x: number; z: number; v: number }

const SPOTS: [number, number][] = [[5.3, 0.63], [2.6, -2.2], [-3.3, 2.2], [0.4, -2.3], [-4.3, -2.3], [4.6, 2.6]];

/** Sunday. She is home. The kitchen slippers are out. */
export class MomBoss {
  active = false;
  anger = 100;
  max = 100;
  phase = 1;
  private atkT = 3;
  private wind: { kind: string; t: number; T: number } | null = null;
  private pose = 0;
  private moveT = 7;
  private move: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
  private shots: Shot[] = [];
  private rings: Ring[] = [];
  private sweepers: Sweeper[] = [];
  private pool: THREE.Object3D[] = [];
  private ringGeo = new THREE.RingGeometry(0.9, 1, 72);
  private resupply = 8;
  private rude = 0;
  private combo = 0;
  private hitTaken = 0;
  private spot = 0;

  constructor(private g: Game) {
    const geo = build(slipperParts()), mat = charMat({ map: atlas() }), line = lineMat({ px: 2.4 });
    for (let i = 0; i < 26; i++) { const m = caster(toonMesh(geo, mat, line), LAYER_DYN); m.visible = false; m.scale.setScalar(2.3); g.scene.add(m); this.pool.push(m); }
  }

  get untouched() { return this.hitTaken === 0; }
  noteHit() { if (this.active) this.hitTaken++; }

  start(mult: number) {
    this.clear();
    this.active = true;
    this.max = this.anger = Math.round(100 * mult);
    this.phase = 1; this.atkT = 2.4; this.moveT = 6; this.resupply = 9; this.hitTaken = 0; this.combo = 0; this.spot = 0;
    const m = this.g.mom;
    m.root.visible = true; m.shadow.visible = false; m.slipper.visible = true; m.basket.visible = false;
    m.pos.set(SPOTS[0][0], 0, SPOTS[0][1]); m.yaw = -Math.PI / 2; m.backlit(0); m.light.set(-0.5, 0.55, 0.68).normalize(); m.setFace('cold'); m.key(MP.stand, 0.2);
  }

  clear() {
    this.active = false; this.wind = null; this.move = null;
    this.shots.forEach((s) => (s.mesh.visible = false)); this.shots = [];
    this.sweepers.forEach((s) => (s.mesh.visible = false)); this.sweepers = [];
    this.rings.forEach((r) => { r.mesh.removeFromParent(); (r.mesh.material as THREE.Material).dispose(); }); this.rings = [];
  }

  private free() { return this.pool.find((m) => !m.visible); }

  /** An ultimate knocks her off balance: every pending attack is cancelled. */
  interrupt() {
    if (!this.active) return;
    this.wind = null; this.atkT = Math.max(this.atkT, 2.2); this.pose = 0;
    this.shots.forEach((s) => (s.mesh.visible = false)); this.shots = [];
    this.sweepers.forEach((s) => (s.mesh.visible = false)); this.sweepers = [];
    this.rings.forEach((r) => { r.mesh.removeFromParent(); (r.mesh.material as THREE.Material).dispose(); }); this.rings = [];
    this.g.set({ cap: null });
  }

  damage(n: number, word?: string, at?: THREE.Vector3) {
    if (!this.active || n <= 0) return;
    this.anger = Math.max(0, this.anger - n);
    if (word) { const p = at ?? this.g.mom.pos; this.g.vfx.words.emit(word, { x: p.x, y: 1.9, z: p.z }, { h: 0.34, fill: '#9df06a', life: 0.7 }); }
    const ph = this.anger > this.max * 0.66 ? 1 : this.anger > this.max * 0.33 ? 2 : 3;
    if (ph > this.phase && this.anger > 0) {
      this.phase = ph;
      this.g.mom.setFace('rage');
      this.g.card(ph === 2 ? 'Giai đoạn 2' : 'Giai đoạn cuối', ph === 2 ? 'Mưa Dép Đầy Trời' : 'Thương Cho Roi Cho Vọt');
      this.g.snd.alarm(); this.g.rig.shake(0.8); this.g.flash(0.5, 7, [1, 0.4, 0.3]);
      this.atkT = 2.2;
    }
    // the win itself is picked up by the game loop once it is safe to cut to the cinematic
  }

  onClean(c: Cleaned) { this.damage(c.cat === 'dish' ? 0.3 : c.cat === 'stain' ? 1.1 : c.big ? 6 : 0.6); }
  onKill(boss: boolean) { this.damage(boss ? 10 : 2.2); }

  /** A swing at the right moment bats the slipper straight back. */
  parry(origin: THREE.Vector3, yaw: number, range: number) {
    if (!this.active) return 0;
    let n = 0;
    for (const s of this.shots) {
      if (s.back || s.delay > 0) continue;
      const p = s.mesh.position, d = Math.hypot(p.x - origin.x, p.z - origin.z);
      if (d > range + 0.35 || p.y > 2.3 || s.T - s.t > 0.45) continue;
      if (d > 0.6 && Math.abs(wrapAng(Math.atan2(p.x - origin.x, p.z - origin.z) - yaw)) > 2.2) continue;
      s.back = true; s.from.copy(p); s.to.copy(this.g.mom.pos).setY(1.25); s.t = 0; s.T = 0.38; s.arc = 0.25; n++;
    }
    if (n) {
      this.g.vfx.words.emit('PHẢN DÉP!', { x: origin.x, y: 1.9, z: origin.z }, { h: 0.46, fill: '#ffd426', life: 0.7 });
      this.g.snd.smash(); this.g.hitstop(0.09); this.g.rig.shake(0.4);
      this.g.onParry(n);
    }
    return n;
  }

  /** Swinging at your own mother. Absolutely not. */
  disrespect(origin: THREE.Vector3, yaw: number) {
    if (!this.active || this.rude > 0) return;
    const m = this.g.mom.pos, d = Math.hypot(m.x - origin.x, m.z - origin.z);
    if (d > 0.95 || Math.abs(wrapAng(Math.atan2(m.x - origin.x, m.z - origin.z) - yaw)) > 0.8) return;
    this.rude = 4;
    this.g.mom.setFace('rage');
    this.g.vfx.words.emit('HỖN!!!', { x: m.x, y: 2.2, z: m.z }, { h: 0.8, fill: '#ff2e3c', life: 1 });
    this.g.snd.slap(); this.g.rig.shake(1);
    this.anger = Math.min(this.max, this.anger + 6);
    this.g.hurt(m, 1, true, true);
  }

  private throwAt(to: THREE.Vector3, T: number, delay = 0, fromSky = false) {
    const mesh = this.free();
    if (!mesh) return;
    const m = this.g.mom.pos;
    const from = fromSky ? new THREE.Vector3(to.x + rand(-0.4, 0.4), 4.2, to.z - 0.6) : new THREE.Vector3(m.x, 1.55, m.z);
    mesh.visible = !delay; mesh.position.copy(from);
    this.shots.push({ mesh, from, to: to.clone(), t: 0, T, back: false, arc: fromSky ? 0 : 0.9, delay });
    if (!delay) this.g.hazards.tell(to.clone().setY(0), 0.55, T);
    if (delay) mesh.visible = true, mesh.position.set(0, -10, 0);
  }

  private aim(spread = 0) {
    const h = this.g.hero.pos;
    const p = new THREE.Vector3(h.x + this.g.vel.x * 0.28 + rand(-spread, spread), 0, h.z + this.g.vel.z * 0.28 + rand(-spread, spread));
    collide(p, 0.1);
    return p;
  }

  private attack() {
    const ph = this.phase;
    const bag = ph === 1 ? ['throw', 'throw', 'shout', 'kids'] : ph === 2 ? ['throw', 'fan', 'shout', 'rain', 'kids'] : ['fan', 'shout', 'rain', 'wall', 'wall', 'throw'];
    let kind = this.g.rng.pick(bag);
    if (this.combo % 5 === 0) kind = 'throw';
    this.combo++;
    const T = kind === 'shout' ? 1.05 : kind === 'wall' ? 0.9 : ph === 3 ? 0.45 : 0.62;
    this.wind = { kind, t: 0, T };
    const m = this.g.mom;
    if (kind === 'shout') { m.key(MP.proud, 0.2); m.setFace('rage'); this.g.set({ cap: { who: 'Mẹ', text: `${NAMES[this.g.heroId] ?? 'CON'}!!!` } }); this.g.snd.hush(0.3); this.g.snd.momStep(1); }
    else { m.key(MP.charge, 0.18); m.setFace('rage'); if (kind === 'wall') { this.g.toast('MẸ QUÉT NGANG!', 'Lướt xuyên qua!'); this.g.snd.charge(0.9); } else this.g.snd.sweep(1); }
  }

  private release(kind: string) {
    const m = this.g.mom;
    this.pose = 0.55;
    if (kind !== 'shout') m.key(MP.throw, 0.07);
    this.g.snd.throwIt();
    const T = this.phase === 3 ? 0.55 : this.phase === 2 ? 0.66 : 0.8;
    if (kind === 'throw') { this.throwAt(this.aim(), T); if (this.phase >= 2) this.throwAt(this.aim(1.1), T + 0.15); }
    else if (kind === 'fan') { const c = this.aim(); for (let i = -2; i <= 2; i++) { const p = c.clone().add(new THREE.Vector3(i * 0.95, 0, Math.abs(i) * 0.25)); collide(p, 0.1); this.throwAt(p, T + Math.abs(i) * 0.05); } }
    else if (kind === 'rain') {
      const n = this.phase === 3 ? 11 : 8;
      for (let i = 0; i < n; i++) { const p = i % 3 === 0 ? this.aim(0.4) : new THREE.Vector3(rand(-4.8, 5.4), 0, rand(-2.8, 3)); if (!blocked(p.x, p.z, 0.1) || i % 3 === 0) this.throwAt(p, 0.9, 0.001 + i * 0.16, true); }
      this.g.vfx.words.emit('MƯA DÉP!', { x: m.pos.x, y: 2.4, z: m.pos.z }, { h: 0.55, fill: '#ff6848' });
    } else if (kind === 'shout') {
      const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3b46, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(m.pos.x, 0.06, m.pos.z); this.g.scene.add(ring);
      this.rings.push({ mesh: ring, c: m.pos.clone(), r: 0.3, hit: false });
      const line = this.g.rng.pick(MOM_SHOUTS);
      this.g.vfx.words.emit(line, { x: m.pos.x, y: 2.3, z: m.pos.z }, { h: 0.5, fill: '#ff5a5f', life: 1.1 });
      this.g.voice.say(line, 1.45, 1.2);
      this.g.snd.boom(); this.g.rig.shake(0.7); this.g.set({ cap: null });
    } else if (kind === 'kids') {
      this.g.vfx.words.emit('CON NHÀ NGƯỜI TA!', { x: m.pos.x, y: 2.3, z: m.pos.z }, { h: 0.4, fill: '#c9b8ff', life: 1 });
      const kinds = ['bunny', 'roach', 'sock'] as const;
      for (let i = 0; i < (this.phase >= 2 ? 3 : 2); i++) if (this.g.enemyPort.active.length < 7) this.g.enemyPort.spawn(this.g.rng.pick(kinds), this.g.hero.pos, 2);
    } else if (kind === 'wall') {
      const dir = this.g.hero.pos.x > 0 ? 1 : -1, gap = this.g.rng.int(1, 5);
      for (let i = 0; i < 8; i++) {
        if (i === gap) continue;
        const mesh = this.free();
        if (!mesh) break;
        const z = -3.2 + i * 0.92;
        mesh.visible = true; mesh.position.set(-6 * dir, 0.45, z);
        this.sweepers.push({ mesh, x: -6 * dir, z, v: dir * (this.phase === 3 ? 5.6 : 4.6) });
      }
    }
  }

  private hop() {
    const h = this.g.hero.pos;
    let n = this.spot;
    for (let i = 0; i < 12 && (n === this.spot || Math.hypot(SPOTS[n][0] - h.x, SPOTS[n][1] - h.z) < 2.4); i++) n = this.g.rng.int(0, SPOTS.length - 1);
    this.spot = n;
    const m = this.g.mom;
    this.move = { from: m.pos.clone(), to: new THREE.Vector3(SPOTS[n][0], 0, SPOTS[n][1]), t: 0 };
    this.g.vfx.puffs.emit(m.pos, { n: 8, size: 0.26, spread: 0.4, vel: 2, life: 0.5 });
    this.g.vfx.words.emit('VỤT!', { x: m.pos.x, y: 2, z: m.pos.z }, { h: 0.36, fill: '#ffffff', life: 0.45 });
    this.g.snd.dash();
  }

  update(dt: number) {
    if (!this.active || dt <= 0) return;
    const g = this.g, m = g.mom, h = g.hero.pos;
    this.rude -= dt;
    const dx = h.x - m.pos.x, dz = h.z - m.pos.z, d = Math.hypot(dx, dz);
    m.yaw = dampAng(m.yaw, Math.atan2(dx, dz), 6, dt);
    if (this.move) {
      this.move.t += dt / 0.55;
      const k = clamp(this.move.t);
      m.pos.lerpVectors(this.move.from, this.move.to, k); m.pos.y = Math.sin(k * Math.PI) * 1.4;
      if (k >= 1) { m.pos.y = 0; this.move = null; g.vfx.puffs.emit(m.pos, { n: 8, size: 0.24, spread: 0.4, vel: 2.2, life: 0.45 }); g.snd.momStep(0.8); g.rig.shake(0.3); }
    } else if (d < 0.55 && d > 0.001) { h.x = m.pos.x + (dx / d) * 0.55; h.z = m.pos.z + (dz / d) * 0.55; collide(h, 0.27); }

    if (this.pose > 0) { this.pose -= dt; if (this.pose <= 0) { m.key(MP.stand, 0.2); if (this.phase < 2) m.setFace(g.rng.next() < 0.3 ? 'sly' : 'cold'); } }
    if (this.wind) {
      this.wind.t += dt;
      if (this.wind.t >= this.wind.T) { const k = this.wind.kind; this.wind = null; this.release(k); }
    } else {
      this.atkT -= dt;
      if (this.atkT <= 0 && !this.move) { this.atkT = [3.0, 2.45, 1.9][this.phase - 1] * (g.run && g.run.heat >= 8 ? 0.8 : 1); this.attack(); }
    }
    this.moveT -= dt;
    if (this.moveT <= 0 && !this.wind && this.pose <= 0) { this.moveT = [7.5, 6, 4.5][this.phase - 1]; this.hop(); }

    /* slippers in flight */
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (s.delay > 0) { s.delay -= dt; if (s.delay <= 0) { s.delay = 0; g.hazards.tell(s.to.clone().setY(0), 0.55, s.T); s.mesh.position.copy(s.from); } continue; }
      s.t += dt;
      const k = clamp(s.t / s.T);
      s.mesh.position.lerpVectors(s.from, s.to, s.from.y > 3 ? k * k : k);
      s.mesh.position.y += Math.sin(k * Math.PI) * s.arc;
      s.mesh.rotation.set(s.t * 14, s.t * 5, 1.2);
      if (k < 1) continue;
      s.mesh.visible = false; this.shots.splice(i, 1);
      if (s.back) {
        this.damage(8 * g.stats.bossDmg, 'ÚI DA!');
        m.setFace('sly'); g.vfx.hitFx(s.to, 1.4); g.snd.slap(); g.rig.shake(0.5);
      } else {
        g.vfx.puffs.emit(s.to, { n: 6, size: 0.18, spread: 0.2, vel: 2, up: 0.3, life: 0.4 });
        g.vfx.sparks.emit(s.to, { n: 4, k: SP.star, size: 0.12, vel: 1.4, life: 0.3 });
        g.snd.slap();
        if (Math.hypot(h.x - s.to.x, h.z - s.to.z) < 0.58) g.hurt(s.to, 1, true, true);
      }
    }
    /* full-name shockwaves */
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.r += dt * (this.phase === 3 ? 8 : 6.2);
      r.mesh.scale.setScalar(r.r);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - r.r / 13);
      const dist = Math.hypot(h.x - r.c.x, h.z - r.c.z);
      if (!r.hit && Math.abs(dist - r.r * 0.95) < 0.3) { r.hit = true; if (g.hero.act !== 'dash') g.hurt(r.c, 1, true, true); else g.vfx.words.emit('NÉ ĐẸP!', { x: h.x, y: 1.8, z: h.z }, { h: 0.32, fill: '#9df06a' }); }
      if (r.r > 13) { r.mesh.removeFromParent(); (r.mesh.material as THREE.Material).dispose(); this.rings.splice(i, 1); }
    }
    /* sweeping wall */
    for (let i = this.sweepers.length - 1; i >= 0; i--) {
      const s = this.sweepers[i];
      s.x += s.v * dt;
      s.mesh.position.set(s.x, 0.45 + Math.abs(Math.sin(s.x * 3)) * 0.2, s.z);
      s.mesh.rotation.set(0.4, s.v > 0 ? Math.PI / 2 : -Math.PI / 2, s.x * 6);
      if (Math.random() < dt * 8) g.vfx.puffs.emit({ x: s.x, y: 0.1, z: s.z }, { n: 1, size: 0.14, vel: 0.4, life: 0.4, pal: PAL.rage });
      if (Math.abs(h.x - s.x) < 0.36 && Math.abs(h.z - s.z) < 0.42) g.hurt(new THREE.Vector3(s.x, 0, s.z), 1, true, true);
      if (Math.abs(s.x) > 6.8) { s.mesh.visible = false; this.sweepers.splice(i, 1); }
    }
    /* she keeps finding things on the floor */
    this.resupply -= dt;
    if (this.resupply <= 0) {
      this.resupply = 9;
      if (g.mess.litterCount < 26) {
        const kinds: Kind[] = ['paper', 'can', 'sock', 'shirt', 'snack', 'tea'];
        g.vfx.words.emit('ĐỒ CỦA AI ĐÂY?!', { x: m.pos.x, y: 2.35, z: m.pos.z }, { h: 0.36, fill: '#ffd426', life: 1 });
        for (let i = 0; i < 9; i++) { const a = rand(0, TAU); const it = g.mess.litter(g.rng.pick(kinds), m.pos.x + Math.cos(a) * 0.3, m.pos.z + Math.sin(a) * 0.3, 1.2); if (it) { it.st = 'kick'; it.v.set(Math.cos(a) * rand(1, 4), rand(2, 4), Math.sin(a) * rand(1, 4)); } }
        if (g.rng.next() < 0.6) { const x = rand(-3, 3.5), z = rand(-1.8, 2.2); if (!blocked(x, z, 0.3)) g.mess.stain(x, z, 0.42, g.rng.int(0, 2)); }
      }
    }
  }
}
