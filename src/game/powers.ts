/** Everything that acts on its own: auto-weapons, pickups, enemy hazards and the black cat. */
import * as THREE from 'three';
import type { Game } from './game';
import { FX } from './render/vfx';
import { bigSlipperMesh, bladeMesh, catMesh, pickupMesh, robotMesh, shardPlate, type PickupKind } from './world/extra';
import { BOUNDS } from './world/apartment';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V();

interface Boom { m: THREE.Mesh; t: number; dur: number; from: THREE.Vector3; dir: THREE.Vector3; range: number; side: number; cd: Map<object, number> }
interface Plate { m: THREE.Mesh; t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3; back: boolean }
interface Cloud { p: THREE.Vector3; t: number; puff: number }
interface Pick { m: THREE.Mesh; kind: PickupKind; p: THREE.Vector3; t: number; vy: number; val: number }
interface Twister { p: THREE.Vector3; v: THREE.Vector3; t: number; tick: number }
interface Bot { m: THREE.Mesh; p: THREE.Vector3; yaw: number; tick: number }

export class Powers {
  group = new THREE.Group();
  private booms: Boom[] = []; private plates: Plate[] = []; private clouds: Cloud[] = []; picks: Pick[] = [];
  private twisters: Twister[] = []; private bots: Bot[] = []; private blades: THREE.Mesh[] = []; private trail: { p: THREE.Vector3; t: number }[] = [];
  private cd = { boom: 1.5, xit: 3, wave: 4, storm: 3, shield: 0, heal: 45, blade: 0 };
  private bladeA = 0;
  shield = false;
  cat: THREE.Group; catP = V(-3.5, 0, 2.6); private catTo = V(-3.5, 0, 2.6); private catT = 2; catSt: 'walk' | 'sit' = 'sit'; petCd = 0; private knockCd = 30;

  constructor(private g: Game) {
    this.cat = catMesh(); this.cat.position.copy(this.catP); this.group.add(this.cat);
  }

  reset() {
    for (const x of this.booms) this.group.remove(x.m); for (const x of this.plates) this.group.remove(x.m); for (const x of this.picks) this.group.remove(x.m); for (const x of this.bots) this.group.remove(x.m); for (const x of this.blades) this.group.remove(x);
    this.booms = []; this.plates = []; this.clouds = []; this.picks = []; this.twisters = []; this.bots = []; this.blades = []; this.trail = [];
    this.cd = { boom: 1.5, xit: 3, wave: 4, storm: 3, shield: 0, heal: 45, blade: 0 }; this.shield = false; this.petCd = 0; this.knockCd = 25 + Math.random() * 20;
    this.catP.set(-3.5, 0, 2.6); this.catTo.copy(this.catP); this.catSt = 'sit'; this.catT = 3;
  }

  private lv(id: Parameters<Game['has']>[0]) { return this.g.has(id); }

  /* ---------------- slipper boomerang ---------------- */
  throwSlipper(angle: number, range: number, gold = false) {
    const m = bigSlipperMesh(gold ? '#ffc928' : '#f4e7bb', gold ? 1.9 : 1.5); this.group.add(m);
    this.booms.push({ m, t: 0, dur: 0.95, from: this.g.hero.p.clone().setY(0.75), dir: V(Math.sin(angle), 0, Math.cos(angle)), range, side: Math.random() < 0.5 ? 1 : -1, cd: new Map() });
  }

  /* ---------------- hazards ---------------- */
  plate(from: THREE.Vector3, to: THREE.Vector3) {
    const m = shardPlate(); this.group.add(m); to.x = THREE.MathUtils.clamp(to.x, BOUNDS.x0, BOUNDS.x1); to.z = THREE.MathUtils.clamp(to.z, BOUNDS.z0, BOUNDS.z1);
    this.plates.push({ m, t: 0, dur: 1.05, from: from.clone(), to: to.clone(), back: false });
    this.g.vfx.ground(to, 0.9, '#ff5a3c', 1.05);
  }
  stink(p: THREE.Vector3) { this.clouds.push({ p: p.clone(), t: 0, puff: 0 }); this.g.sfx.fart(); }
  /** attacks near a flying plate smack it back at the thrower */
  deflect(c: THREE.Vector3, r: number) {
    for (const p of this.plates) {
      if (p.back || p.m.position.y > 2.2 || Math.hypot(p.m.position.x - c.x, p.m.position.z - c.z) > r) continue;
      const boss = this.g.enemies.boss;
      p.back = true; p.t = 0; p.dur = 0.45; p.from.copy(p.m.position); p.to.copy(boss ? boss.p : p.from).setY(0.8);
      this.g.sfx.clink(3); this.g.sfx.ding(); this.g.typo.say(this.g.tr('ĐỠ!', 'PARRY!'), p.from.clone().setY(1.7), { size: 0.42, fill: '#fff6c9', fill2: '#ffc928' });
      this.g.addScore(150); this.g.addFlow(8);
    }
  }

  /* ---------------- pickups ---------------- */
  drop(kind: PickupKind, at: THREE.Vector3, val = 1) {
    if (this.picks.length > 28) return;
    const m = pickupMesh(kind); this.group.add(m);
    const a = Math.random() * 6.28;
    this.picks.push({ m, kind, p: V(THREE.MathUtils.clamp(at.x + Math.cos(a) * 0.4, BOUNDS.x0, BOUNDS.x1), 0.5, THREE.MathUtils.clamp(at.z + Math.sin(a) * 0.4, BOUNDS.z0, BOUNDS.z1)), t: 0, vy: 3.5, val });
  }
  vacuumPickups() { for (const p of this.picks) p.t = Math.max(p.t, 90); }

  spawnTwister() {
    const h = this.g.hero, a = h.yaw;
    this.twisters.push({ p: h.p.clone(), v: V(Math.sin(a) * 2.4, 0, Math.cos(a) * 2.4), t: 0, tick: 0 });
    this.g.sfx.rise(0.4);
  }
  dashTrail() { if (this.lv('bua')) this.trail.push({ p: this.g.hero.p.clone(), t: 0 }); }

  /** returns true if the hit was swallowed by the rice-cooker helmet */
  blockHit() {
    if (!this.shield) return false;
    this.shield = false; this.cd.shield = this.lv('noicom') > 1 ? 9 : 14;
    const p = this.g.hero.p; this.g.sfx.ding(); this.g.sfx.clink(8);
    this.g.typo.say(this.g.tr('BOONG!', 'BONK!'), _a.copy(p).setY(1.9).clone(), { size: 0.5, fill: '#eafcff', fill2: '#8d97a5' });
    this.g.vfx.ground(p, 1.4, '#d4d9e2', 0.4); this.g.vfx.glints(_a.copy(p).setY(1.5), 8, 0.5, 0.18, '#ffffff');
    return true;
  }

  update(dt: number) {
    if (dt <= 0) return;
    const g = this.g, h = g.hero.p;
    // shield + regen
    if (this.lv('noicom') && !this.shield) { this.cd.shield -= dt; if (this.cd.shield <= 0) { this.shield = true; g.vfx.glints(_a.copy(h).setY(1.7), 4, 0.25, 0.16, '#eafcff'); } }
    if (this.lv('hoiphuc')) { this.cd.heal -= dt; if (this.cd.heal <= 0) { this.cd.heal = this.lv('hoiphuc') > 1 ? 30 : 45; g.heal(1); } }
    // boomerang
    const bl = this.lv('boomerang');
    if (bl || this.lv('vandep')) {
      this.cd.boom -= dt;
      if (this.cd.boom <= 0) {
        this.cd.boom = this.lv('vandep') ? 2.4 : 3.2 - bl * 0.55;
        const target = this.nearest(h, 7), a = target ? Math.atan2(target.x - h.x, target.z - h.z) : g.hero.yaw;
        if (this.lv('vandep')) { for (let i = 0; i < 7; i++) this.throwSlipper(a + (i / 7) * 6.283, 3.6, true); g.typo.say(g.tr('VẠN DÉP!', 'SLIPPERS!'), _a.copy(h).setY(2).clone(), { size: 0.5, fill: '#ffe08a', fill2: '#ff9a3c' }); }
        else for (let i = 0; i < (bl >= 3 ? 2 : 1); i++) this.throwSlipper(a + i * Math.PI, 3.2 + bl * 0.4);
        g.sfx.swish(0, 0.4); g.sfx.slap(0, 0.6);
      }
    }
    for (let i = this.booms.length - 1; i >= 0; i--) {
      const b = this.booms[i]; b.t += dt; const k = b.t / b.dur;
      if (k >= 1) { this.group.remove(b.m); this.booms.splice(i, 1); continue; }
      const out = Math.sin(k * Math.PI), side = Math.sin(k * Math.PI * 2) * 0.9 * b.side;
      const base = _a.copy(b.from).lerp(_b.copy(h).setY(0.75), k * k);
      b.m.position.set(base.x + b.dir.x * out * b.range + b.dir.z * side, 0.75 + out * 0.2, base.z + b.dir.z * out * b.range - b.dir.x * side);
      b.m.rotation.set(0.3, b.t * 26, 0);
      g.vfx.add({ t: FX.STREAK, p: b.m.position, v: _b.set(-b.dir.x, 0, -b.dir.z), s: 0.09, life: 0.14, c: '#fff1cc' });
      g.blast(b.m.position, 0.55, this.lv('vandep') ? 2 : 1, { cd: b.cd, color: '#f4e7bb', quiet: true });
    }
    // orbiting fan blades
    const fan = this.lv('quat'), big = this.lv('bao');
    const want = big ? 8 : fan ? 1 + fan : 0;
    while (this.blades.length < want) { const m = bladeMesh(); this.group.add(m); this.blades.push(m); }
    if (want) {
      this.bladeA += dt * (big ? 5.2 : 4.2);
      const R = big ? 2.2 : 1.25 + fan * 0.12;
      this.blades.forEach((m, i) => { const a = this.bladeA + (i / this.blades.length) * 6.283; m.position.set(h.x + Math.sin(a) * R, 0.6, h.z + Math.cos(a) * R); m.rotation.set(0.15, a + Math.PI / 2, 0.25); });
      this.cd.blade -= dt;
      if (this.cd.blade <= 0) { this.cd.blade = 0.16; let n = 0; for (const m of this.blades) n += g.blast(m.position, big ? 0.55 : 0.42, 1, { color: '#8fe9ff', quiet: true, enemyCd: 0.5 }); if (n) g.sfx.swish(0, 0); }
    }
    // robots
    const nb = this.lv('robotmk2') ? 3 : this.lv('robot') ? 1 : 0;
    while (this.bots.length < nb) { const m = robotMesh(); this.group.add(m); this.bots.push({ m, p: h.clone().setY(0), yaw: 0, tick: 0 }); }
    for (const [i, r] of this.bots.entries()) {
      let best = 99, tx = h.x + Math.cos(i * 2.1) * 1.4, tz = h.z + Math.sin(i * 2.1) * 1.4;
      let k = 0; for (const it of g.field.items) { if (it.st !== 'rest') continue; if (nb > 1 && k++ % nb !== i) continue; const d = Math.hypot(it.p.x - r.p.x, it.p.z - r.p.z); if (d < best) { best = d; tx = it.p.x; tz = it.p.z; } }
      const dx = tx - r.p.x, dz = tz - r.p.z, d = Math.hypot(dx, dz), sp = 1.5 + this.lv('robot') * 0.55 + (nb > 1 ? 0.8 : 0);
      if (d > 0.1) { r.p.x += (dx / d) * sp * dt; r.p.z += (dz / d) * sp * dt; r.yaw = Math.atan2(dx, dz); }
      r.m.position.copy(r.p); r.m.rotation.y = r.yaw;
      r.tick -= dt;
      if (r.tick <= 0) { r.tick = 0.25; g.blast(r.p, 0.34, 0, { color: '#d9c8ff', quiet: true, wipe: this.lv('robotmk2') > 0 }); if (Math.random() < 0.2) g.sfx.beep(); }
    }
    // bug spray
    if (this.lv('xit')) {
      this.cd.xit -= dt;
      if (this.cd.xit <= 0) {
        this.cd.xit = 5.5 - this.lv('xit') * 0.9;
        const R = 1.7 + this.lv('xit') * 0.3;
        for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.vfx.add({ t: FX.PUFF, p: _a.set(h.x + Math.cos(a) * 0.5, 0.4, h.z + Math.sin(a) * 0.5), v: _b.set(Math.cos(a) * R * 2.6, 0.3, Math.sin(a) * R * 2.6), s: 0.26, grow: 0.6, life: 0.55, c: '#c9f29a', drag: 3 }); }
        for (const e of [...g.enemies.list]) if (Math.hypot(e.p.x - h.x, e.p.z - h.z) < R + e.r) g.hurtEnemy(e, _a.set(e.p.x - h.x, 0, e.p.z - h.z).normalize(), 1);
        g.sfx.spray();
      }
    }
    // soap tsunami
    if (this.lv('songthan')) {
      this.cd.wave -= dt;
      if (this.cd.wave <= 0) { this.cd.wave = 6; g.vfx.ground(h, 4.2, '#bff6ff', 0.7); g.vfx.bubbles(_a.copy(h).setY(0.2), 30, 3.4, 0.14); g.sfx.splash(1); g.blast(h, 3.8, 1, { color: '#8fe9ff', wipe: true, quiet: true }); }
    }
    // laundry storm
    if (this.lv('baoquanao')) {
      this.cd.storm -= dt;
      if (this.cd.storm <= 0) { this.cd.storm = 5; for (let i = 0; i < 4; i++) g.fold(_a.copy(h).add(_b.set(Math.cos(i * 1.57), 0, Math.sin(i * 1.57)))); g.sfx.swish(1); }
    }
    // tornadoes
    for (let i = this.twisters.length - 1; i >= 0; i--) {
      const t = this.twisters[i]; t.t += dt; t.tick -= dt;
      t.v.x += (Math.random() - 0.5) * dt * 8; t.v.z += (Math.random() - 0.5) * dt * 8;
      t.p.addScaledVector(t.v, dt); if (t.p.x < BOUNDS.x0 || t.p.x > BOUNDS.x1) t.v.x *= -1; if (t.p.z < BOUNDS.z0 || t.p.z > BOUNDS.z1) t.v.z *= -1;
      for (let k = 0; k < 3; k++) { const y = Math.random() * 1.6, a = t.t * 14 + k * 2.1 + y * 4, r = 0.2 + y * 0.35; g.vfx.add({ t: k ? FX.STREAK : FX.PUFF, p: _a.set(t.p.x + Math.cos(a) * r, y, t.p.z + Math.sin(a) * r), v: _b.set(-Math.sin(a) * 4, 1.2, Math.cos(a) * 4), s: k ? 0.14 : 0.11, life: 0.22, c: k === 1 ? '#f0b43c' : '#fff6e3' }); }
      if (t.tick <= 0) { t.tick = 0.3; g.blast(t.p, 0.9, 1, { color: '#f0b43c', quiet: true }); }
      if (t.t > 3.2) this.twisters.splice(i, 1);
    }
    // soap trail
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = this.trail[i]; t.t += dt;
      if (Math.random() < dt * 8) g.vfx.bubbles(_a.copy(t.p).setY(0.05), 1, 0.3, 0.07);
      const k = g.field.wipe(t.p.x, t.p.z, this.lv('bua') > 1 ? 0.8 : 0.5); if (k) { g.gain(k, 2.4); g.sfx.squeak(); }
      if (t.t > (this.lv('bua') > 1 ? 3 : 1.6)) this.trail.splice(i, 1);
    }
    // plates
    for (let i = this.plates.length - 1; i >= 0; i--) {
      const p = this.plates[i]; p.t += dt; const k = Math.min(1, p.t / p.dur);
      p.m.position.lerpVectors(p.from, p.to, k); p.m.position.y += Math.sin(k * Math.PI) * (p.back ? 0.3 : 1.6); p.m.rotation.set(p.t * 9, p.t * 13, 0);
      if (k >= 1) {
        if (p.back) { const b = g.enemies.boss; if (b) g.hurtEnemy(b, _a.set(0, 0, -1), 3); }
        else if (Math.hypot(h.x - p.to.x, h.z - p.to.z) < 0.62) g.damageHero(p.from, 1);
        g.vfx.impact(_a.copy(p.m.position).setY(0.2), _b.set(0, 1, 0), 0.6, '#eafcff'); g.vfx.scraps(p.m.position, 6, ['#fbf8f0', '#d8433a'], 3); g.sfx.smash();
        this.group.remove(p.m); this.plates.splice(i, 1);
      }
    }
    // stink clouds
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i]; c.t += dt; c.puff -= dt;
      if (c.puff <= 0) { c.puff = 0.16; const a = Math.random() * 6.28, r = Math.random() * 0.75; g.vfx.add({ t: FX.PUFF, p: _a.set(c.p.x + Math.cos(a) * r, 0.1 + Math.random() * 0.4, c.p.z + Math.sin(a) * r), v: _b.set(0, 0.45, 0), s: 0.22, grow: 0.25, life: 0.8, c: '#b9d07a' }); }
      if (c.t > 0.9 && Math.hypot(h.x - c.p.x, h.z - c.p.z) < 0.75) g.damageHero(c.p, 1);
      if (c.t > 3.6) this.clouds.splice(i, 1);
    }
    this.pickups(dt);
    this.tickCat(dt);
  }

  private nearest(h: THREE.Vector3, max: number) {
    let best = max, out: THREE.Vector3 | null = null;
    for (const e of this.g.enemies.list) { if (e.st === 'dead') continue; const d = e.p.distanceTo(h); if (d < best) { best = d; out = e.p; } }
    if (!out) for (const it of this.g.field.items) { if (it.st !== 'rest') continue; const d = it.p.distanceTo(h); if (d < best) { best = d; out = it.p; } }
    return out;
  }

  private pickups(dt: number) {
    const g = this.g, h = g.hero.p, mag = 1.05 + this.lv('namcham') * 1.2;
    for (let i = this.picks.length - 1; i >= 0; i--) {
      const p = this.picks[i]; p.t += dt;
      p.vy -= 12 * dt; p.p.y += p.vy * dt; if (p.p.y < 0.28) { p.p.y = 0.28; p.vy = 0; }
      const dx = h.x - p.p.x, dz = h.z - p.p.z, d = Math.hypot(dx, dz);
      if (p.t > 0.45 && (d < mag || p.t > 90)) { const sp = p.t > 90 ? 14 : 7; p.p.x += (dx / (d || 1)) * Math.min(d, dt * sp); p.p.z += (dz / (d || 1)) * Math.min(d, dt * sp); }
      p.m.position.set(p.p.x, p.p.y + Math.sin(p.t * 4) * 0.05, p.p.z); p.m.rotation.y = p.t * 2.6;
      if (p.kind !== 'xu' && Math.random() < dt * 3) g.vfx.glints(p.m.position, 1, 0.25, 0.12, '#fff3c4');
      if (d < 0.5 && p.t > 0.45) { this.group.remove(p.m); this.picks.splice(i, 1); g.collect(p.kind, p.val, p.p); }
      else if (p.t > 16 && p.t < 90 && p.kind !== 'xu') { this.group.remove(p.m); this.picks.splice(i, 1); }
    }
  }

  private tickCat(dt: number) {
    const g = this.g, h = g.hero.p;
    this.petCd = Math.max(0, this.petCd - dt); this.catT -= dt; this.knockCd -= dt;
    if (this.catT <= 0) {
      if (this.catSt === 'sit') { const [x, z] = g.field.spot(0.3); this.catTo.set(x, 0, z); this.catSt = 'walk'; this.catT = 6; }
      else { this.catSt = 'sit'; this.catT = 2.5 + Math.random() * 3; }
    }
    if (this.catSt === 'walk') {
      const dx = this.catTo.x - this.catP.x, dz = this.catTo.z - this.catP.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { this.catSt = 'sit'; this.catT = 2 + Math.random() * 3; }
      else { this.catP.x += (dx / d) * dt * 1.15; this.catP.z += (dz / d) * dt * 1.15; this.cat.rotation.y = Math.atan2(dx, dz); }
    } else this.cat.rotation.y += Math.atan2(Math.sin(Math.atan2(h.x - this.catP.x, h.z - this.catP.z) - this.cat.rotation.y), Math.cos(Math.atan2(h.x - this.catP.x, h.z - this.catP.z) - this.cat.rotation.y)) * Math.min(1, dt * 2);
    this.cat.position.set(this.catP.x, this.catSt === 'walk' ? Math.abs(Math.sin(performance.now() * 0.012)) * 0.04 : 0, this.catP.z);
    this.cat.scale.y = this.catSt === 'sit' ? 1 + Math.sin(performance.now() * 0.003) * 0.03 : 1;
    if (this.knockCd <= 0 && g.phase === 'play' && !g.enemies.boss) { this.knockCd = 45 + Math.random() * 30; g.catKnock(this.catP); }
  }

  get nearCat() { return this.petCd <= 0 && Math.hypot(this.g.hero.p.x - this.catP.x, this.g.hero.p.z - this.catP.z) < 0.95; }
  pet() {
    this.petCd = 14; this.catSt = 'sit'; this.catT = 3;
    const g = this.g;
    g.sfx.meow(); g.typo.say('MEOOO~', _a.copy(this.catP).setY(1.05).clone(), { size: 0.34, fill: '#ffd1e6', fill2: '#ff6fae', life: 1 });
    for (let i = 0; i < 10; i++) g.vfx.add({ t: FX.GLINT, p: _a.set(this.catP.x + (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.7, this.catP.z + (Math.random() - 0.5) * 0.6), s: 0.14, life: 0.5 + Math.random() * 0.4, c: '#ff9ac8', delay: i * 0.03 });
  }
}
