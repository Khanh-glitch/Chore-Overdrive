import * as THREE from 'three';
import { slipperParts } from '../actors/mom';
import { clamp, damp, dampAng, lerp, rand, TAU } from '../core/math';
import type { Game } from '../game';
import { ball, box, build, cyl, lathe, type Part } from '../gfx/geo';
import { atlas, CELL } from '../gfx/textures';
import { caster, charMat, G, glowMat, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';
import { PAL, SP } from '../gfx/vfx';
import { roboParts } from './critters';
import { Inst, type Item } from './mess';
import { collide } from './room';

/** Loot, slippers, pets, mines, lightning and every red shape on the floor that means "do not stand here". */
const V = () => new THREE.Vector3();
const v = V(), q = new THREE.Quaternion(), e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), S = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const flat = (x: number, z: number, p: THREE.Vector3) => Math.hypot(x - p.x, z - p.z);

export type DropK = 'coin' | 'bill' | 'lixi' | 'clock' | 'tea';
const MODEL: Record<DropK, () => Part[]> = {
  coin: () => [lathe([[0, -0.014], [0.07, -0.014], [0.078, -0.007], [0.078, 0.007], [0.07, 0.014], [0, 0.014]], 20, 40).rot(90, 0, 0).paint(0xffd426, 0xd0801a), box(0.036, 0.036, 0.034, 0.003, 1).paint(0xc97a1a, 0x8f4a14, { line: 0 })],
  bill: () => [box(0.2, 0.11, 0.012, 0.004, 1).paint(0x6fc27c, 0x3a7f58), box(0.17, 0.08, 0.016, 0.002, 1).paint(0xd6f0c8, 0x8fc49a, { line: 0 }), ball(0.026, 0.026, 0.011, 12, 8).paint(0x3a8f5a, 0x2a6a44, { line: 0 })],
  lixi: () => [box(0.16, 0.24, 0.022, 0.006, 1).paint(0xe8263a, 0x8f1230), cyl(0.045, 0.008, 18).rot(90, 0, 0).at(0, 0.02, 0.01).paint(0xffd426, 0xd0801a), box(0.162, 0.012, 0.026, 0.002, 1).at(0, 0.078, 0).paint(0xffd426, 0xd0801a, { line: 0 })],
  clock: () => [lathe([[0, -0.03], [0.09, -0.03], [0.1, 0], [0.09, 0.03], [0, 0.03]], 22, 40).rot(90, 0, 0).paint(0x3fc6b8, 0x1c7f7c), cyl(0.074, 0.01, 22).rot(90, 0, 0).at(0, 0, 0.026).paint(0xfffdf5, 0xd8d0ea), box(0.012, 0.05, 0.008, 0.002, 1).at(0, 0.022, 0.04).paint(0x160d1b, 0x160d1b, { line: 0 }), box(0.036, 0.012, 0.008, 0.002, 1).at(0.016, 0, 0.04).paint(0xe0263a, 0xe0263a, { line: 0 }), ...[1, -1].map((s) => ball(0.036, 0.028, 0.036, 12, 8).at(s * 0.062, 0.094, 0).paint(0xffd426, 0xd0801a))],
  tea: () => [lathe([[0, -0.08], [0.045, -0.08], [0.06, 0.08], [0.054, 0.08], [0.05, 0.05], [0, 0.05]], 18, 34).paint(0xc9762e, 0x8a4420), ...[0, 1, 2].map((i) => box(0.034, 0.034, 0.034, 0.008, 1).rot(i * 30, i * 50, 0).at(Math.cos(i * 2.1) * 0.022, 0.06, Math.sin(i * 2.1) * 0.022).paint(0xf2fbff, 0xaed4ec))],
};
const CAP: Record<DropK, number> = { coin: 90, bill: 40, lixi: 12, clock: 8, tea: 8 };
interface Drop { k: DropK; i: number; p: THREE.Vector3; v: THREE.Vector3; t: number; pull: number; val: number; off: number }
interface Slip { i: number; m: 'fall' | 'snipe' | 'boom' | 'back' | 'rest'; p: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3; t: number; T: number; s: number; w: number; hit: number; spin: number }
interface Pet { i: number; p: THREE.Vector3; yaw: number; t: number; job: Item | null; off: number }
interface Mine { i: number; p: THREE.Vector3; t: number; r: number }
interface Mark { m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; t: number; T: number }

export class Extras {
  group = new THREE.Group();
  drops: Drop[] = [];
  slips: Slip[] = [];
  /** seconds of courier patience left */
  parcelT = 0;
  exit = false;
  private D = {} as Record<DropK, Inst>;
  private slip: Inst;
  private bot: Inst;
  private bub: Inst;
  private pets: Pet[] = [];
  private mines: Mine[] = [];
  private ring: number[] = [];
  private ringA = 0;
  private ringT = 0;
  private marks: Mark[] = [];
  private mi = 0;
  private bolts: THREE.InstancedMesh;
  private bolt0: { t: number; m: THREE.Matrix4 }[] = [];
  private bi = 0;
  private arrow: THREE.InstancedMesh;
  private beacon = new THREE.Group();
  private lamp: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private parcel: THREE.Group;
  private dishT = 0;

  constructor(private g: Game) {
    const o = this.group; g.scene.add(o);
    for (const k in MODEL) this.D[k as DropK] = new Inst(o, MODEL[k as DropK](), CAP[k as DropK], 2);
    this.slip = new Inst(o, slipperParts(), 30, 2.5); this.bot = new Inst(o, roboParts(true), 6, 2.1); this.bub = new Inst(o, [ball(0.2, 0.2, 0.2, 20, 14).paint(0xffb8dc, 0xc478c8), ball(0.045, 0.06, 0.02, 10, 8).rot(0, 0, 30).at(-0.08, 0.09, 0.15).paint(0xffffff, 0xffffff, { line: 0 })], 18, 2.2);
    const mg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(mg, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { uK: { value: 0 }, uL: { value: 0 }, uT: G.uTime, uInk: G.uInk, uC: { value: new THREE.Vector3(1.2, 0.2, 0.24) } },
        vertexShader: 'varying vec2 vU; void main(){ vU=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vU; uniform float uK,uL,uT,uInk; uniform vec3 uC; void main(){ float a;
          if(uL<.5){ float r=length(vU); if(r>1.) discard; float h=step(.5,fract((vU.x-vU.y)*4.5+uT*1.6)); a=max(step(.92,r),step(r,uK)*(.36+.26*h)); a=max(a,.2*h); if(abs(r-uK)<.03) a=1.; }
          else { float y=vU.y*.5+.5, h=step(.5,fract(y*uL*1.6-uT*2.6+abs(vU.x)*.5)); a=max(step(.86,abs(vU.x)),step(y,uK)*(.32+.3*h)); a=max(a,.18*h); }
          gl_FragColor=vec4(uInk>.5?vec3(1.):uC,a*.92); }`,
      }));
      m.visible = false; m.renderOrder = 6; m.position.y = 0.028; o.add(m); this.marks.push({ m, t: 0, T: 1 });
    }
    this.bolts = new THREE.InstancedMesh(build([box(1, 1, 1, 0).paint([1.15, 1.5, 1.8])]), glowMat(1.1), 120); this.bolts.frustumCulled = false; this.bolts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 120; i++) { this.bolts.setMatrixAt(i, HIDE); this.bolt0.push({ t: 0, m: new THREE.Matrix4() }); }
    this.arrow = new THREE.InstancedMesh(build([lathe([[0, -0.17], [0.13, 0.03], [0.055, 0.03], [0.055, 0.18], [0, 0.18]], 4, 30).paint([1.5, 1.15, 0.25])]), glowMat(), 12); this.arrow.frustumCulled = false; for (let i = 0; i < 12; i++) this.arrow.setMatrixAt(i, HIDE);
    o.add(this.bolts, this.arrow);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 2.6, 28, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: G.uTime, uInk: G.uInk }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uT,uInk; void main(){ if(uInk>.5) discard; float a=pow(1.-vU.y,1.6)*(.5+.18*step(.5,fract(vU.x*9.+uT*.6))); gl_FragColor=vec4(vec3(1.,.78,.26)*a,1.); }' }));
    shaft.position.y = 1.3; this.beacon.add(shaft, new THREE.Mesh(build([lathe([[0, -0.34], [0.26, 0.05], [0.11, 0.05], [0.11, 0.34], [0, 0.34]], 4, 30).paint([1.6, 1.2, 0.25])]), glowMat())); this.beacon.position.set(5.62, 0, 0.63); this.beacon.visible = false; o.add(this.beacon);
    this.lamp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Vector3(1, 0.8, 0.45) }, uInk: G.uInk }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uK,uInk; uniform vec3 uC; void main(){ if(uInk>.5) discard; float r=length(vU), a=step(r,.98)*.35+step(r,.72)*.3+step(r,.4)*.25; gl_FragColor=vec4(uC*a*uK,1.); }' }));
    this.lamp.position.y = 0.02; this.lamp.visible = false; o.add(this.lamp);
    this.parcel = toonMesh(build([box(0.56, 0.4, 0.46, 0.012, 1).at(0, 0.2, 0).paint(0xffffff).cell(CELL.parcel), box(0.58, 0.06, 0.1, 0.004, 1).at(0, 0.39, 0).paint(0xe9cf9c)]), charMat({ map: atlas() }), lineMat({ px: 2.4 }));
    this.parcel.visible = false; caster(this.parcel, LAYER_DYN); o.add(this.parcel);
  }

  reset() {
    for (const d of this.drops) this.D[d.k].hide(d.i); for (const k in this.D) this.D[k as DropK].free = Array.from({ length: CAP[k as DropK] }, (_, i) => CAP[k as DropK] - 1 - i);
    for (let i = 0; i < 30; i++) this.slip.hide(i); this.slip.free = Array.from({ length: 30 }, (_, i) => 29 - i);
    for (let i = 0; i < 6; i++) this.bot.hide(i); this.bot.free = [5, 4, 3, 2, 1, 0]; for (let i = 0; i < 18; i++) this.bub.hide(i); this.bub.free = Array.from({ length: 18 }, (_, i) => 17 - i);
    this.drops = []; this.slips = []; this.pets = []; this.mines = []; this.ring = []; this.exit = false; this.parcelT = 0; this.parcel.visible = this.beacon.visible = this.lamp.visible = false;
    for (const m of this.marks) m.m.visible = false; for (let i = 0; i < 12; i++) this.arrow.setMatrixAt(i, HIDE); this.arrow.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 120; i++) { this.bolt0[i].t = 0; this.bolts.setMatrixAt(i, HIDE); } this.bolts.instanceMatrix.needsUpdate = true;
  }
  /** Compile everything once before the first floor. */
  warm(on: boolean) { this.beacon.visible = this.lamp.visible = this.parcel.visible = on; this.marks[0].m.visible = on; }

  /* ---------------------------------------------------------------- spawners */
  drop(k: DropK, x: number, y: number, z: number, n = 1, val = 1) {
    for (let c = 0; c < n; c++) {
      const i = this.D[k].free.pop(); if (i == null) { this.g.loot(k, val); continue; }
      const a = rand(0, TAU), s = rand(0.6, 2.1); this.drops.push({ k, i, p: V().set(x, y + 0.15, z), v: V().set(Math.cos(a) * s, rand(2.6, 4.4), Math.sin(a) * s), t: 0, pull: 0, val, off: rand(0, TAU) });
    }
  }
  /** Leaving the floor: nothing earned is ever left behind. */
  cashIn() { for (const d of this.drops) { this.D[d.k].hide(d.i); this.D[d.k].free.push(d.i); if (d.k !== 'clock' && d.k !== 'tea') this.g.loot(d.k, d.val, true); } this.drops = []; }

  mark(o: { x: number; z: number; r?: number; yaw?: number; len?: number; t: number }) {
    const k = this.marks[this.mi++ % this.marks.length], m = k.m, u = m.material.uniforms; k.t = 0; k.T = o.t; m.visible = true; u.uK.value = 0; u.uL.value = o.len ?? 0;
    if (o.len) { const y = o.yaw ?? 0; m.position.set(o.x + Math.sin(y) * o.len * 0.5, 0.028, o.z + Math.cos(y) * o.len * 0.5); m.rotation.y = y; m.scale.set(o.r ?? 0.4, 1, o.len / 2); } else { m.position.set(o.x, 0.028, o.z); m.rotation.y = 0; m.scale.set(o.r ?? 1, 1, o.r ?? 1); }
  }
  bolt(a: THREE.Vector3, b: THREE.Vector3, w = 0.024) {
    const N = 6, p = a.clone(), n = V();
    for (let i = 1; i <= N; i++) {
      n.lerpVectors(a, b, i / N); if (i < N) n.add(S.set(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).multiplyScalar(0.16));
      const L = p.distanceTo(n), k = this.bi++ % 120; q.setFromUnitVectors(UP, v.subVectors(n, p).normalize()); this.bolt0[k].t = 0.17; this.bolt0[k].m.compose(v.addVectors(p, n).multiplyScalar(0.5), q, S.set(w, L * 1.08, w)); p.copy(n);
    }
  }
  /** Orbital footwear. */
  rain(x: number, z: number, delay = 0) { const i = this.slip.free.pop(); if (i == null) return; this.slips.push({ i, m: 'fall', p: V().set(x, 9, z), a: V(), b: V().set(x, 0, z), t: -delay, T: 1.05, s: 3.4, w: 0, hit: 0, spin: rand(0, TAU) }); }
  snipe() {
    const i = this.slip.free.pop(); if (i == null) return;
    const h = this.g.hero.pos, a = Math.random() < 0.6 ? V().set(6.2, 1.1, 0.63) : V().set(-2.7, 1.2, -3.8), yaw = Math.atan2(h.x - a.x, h.z - a.z), L = flat(h.x, h.z, a) + 2.4;
    this.slips.push({ i, m: 'snipe', p: a.clone(), a, b: V().set(a.x + Math.sin(yaw) * L, 0.8, a.z + Math.cos(yaw) * L), t: -0.85, T: L / 11.5, s: 2.3, w: 0, hit: 0, spin: 0 });
    this.mark({ x: a.x, z: a.z, yaw, len: L, r: 0.3, t: 0.85 }); this.g.snd.charge(0.8);
  }
  /** The heirloom weapon: leaves, hits, comes home. */
  hurl(p: THREE.Vector3, yaw: number, reach: number) { const i = this.slip.free.pop(); if (i == null) return; this.slips.push({ i, m: 'boom', p: V().set(p.x, 0.6, p.z), a: V().set(p.x, 0.6, p.z), b: V().set(p.x + Math.sin(yaw) * reach, 0.5, p.z + Math.cos(yaw) * reach), t: 0, T: 0.24, s: 1.9, w: 0, hit: 0, spin: 0 }); }
  mine(x: number, z: number, r: number) { const i = this.bub.free.pop(); if (i != null) this.mines.push({ i, p: V().set(x, 0.22, z), t: 0, r }); }
  courier() { this.parcelT = 9; this.parcel.position.set(5.1, 4, 1.35); this.parcel.rotation.set(0, rand(-0.4, 0.4), 0); this.parcel.visible = true; }

  /* ---------------------------------------------------------------- frame */
  update(dt: number) {
    const g = this.g, live = g.hud.s.phase === 'play', h = g.hero.pos;
    this.loot(dt, live, h); this.shoes(dt, live, h); g.passive = true; this.orbit(dt, live, h); this.bots(dt, live, h); g.passive = false;
    for (let n = this.mines.length - 1; n >= 0; n--) {
      const m = this.mines[n]; m.t += dt; const k = clamp(m.t / 0.6), s = lerp(0.3, 1, k) * (1 + Math.sin(m.t * 24) * 0.1 * k); this.bub.set(m.i, m.p, q.identity(), s);
      if (m.t > 0.62 && live) { this.bub.hide(m.i); this.bub.free.push(m.i); this.mines.splice(n, 1); const r = g.mess.strike(m.p, 0, m.r, 4, m.r > 2 ? 3 : 1, 1.2); g.vfx.rings.emit(m.p, m.r * 1.25, [1.1, 0.7, 0.95]); g.vfx.bubbles({ x: m.p.x, y: 0.3, z: m.p.z }, 10, m.r * 0.5, 0.07); g.vfx.puffs.emit(m.p, { n: 5, size: 0.26, spread: m.r * 0.4, vel: 2, life: 0.5, pal: PAL.pink }); r.hits.slice(0, 4).forEach((p) => g.vfx.hitFx(p.setY(0.25), 0.7)); g.snd.poof(1); g.snd.drop(); if (m.r > 2) g.rig.shake(0.4); }
    }
    for (const m of this.marks) if (m.m.visible) { m.t += dt; m.m.material.uniforms.uK.value = Math.min(1, m.t / m.T); if (m.t >= m.T + 0.05) m.m.visible = false; }
    let any = false; for (let i = 0; i < 120; i++) { const b = this.bolt0[i]; if (b.t <= 0) continue; any = true; b.t -= dt; if (b.t <= 0) this.bolts.setMatrixAt(i, HIDE); else this.bolts.setMatrixAt(i, M.copy(b.m).scale(S.set(b.t * 8 * rand(0.6, 1.3), 1, b.t * 8 * rand(0.6, 1.3)))); } if (any) this.bolts.instanceMatrix.needsUpdate = true;
    this.hints(live);

    const t = G.uTime.value; this.beacon.visible = this.exit; this.beacon.children[1].position.y = 1.5 + Math.abs(Math.sin(t * 5)) * 0.25; this.beacon.children[1].rotation.y = t * 2.4;
    const L = this.lamp.material.uniforms, want = g.fever ? 0.42 : g.dark > 0 || g.door.mut === 'toi' ? 1 : 0; L.uK.value = damp(L.uK.value, live ? want : 0, 6, dt); this.lamp.visible = L.uK.value > 0.01;
    if (this.lamp.visible) { const s = g.fever ? 1.7 + Math.sin(t * 14) * 0.08 : 2.5; this.lamp.position.set(h.x, 0.02, h.z); this.lamp.scale.set(s, 1, s); }
    if (this.parcel.visible) {
      const p = this.parcel.position; if (p.y > 0) { p.y = Math.max(0, p.y - 11 * dt); if (p.y === 0) { g.snd.thud(1); g.vfx.puffs.emit(p, { n: 8, size: 0.2, spread: 0.4, vel: 2 }); } }
      if (live) { this.parcelT -= dt; this.parcel.scale.setScalar(1 + Math.sin(t * 9) * 0.04); if (flat(h.x, h.z, p) < 0.85 && p.y === 0) { this.parcel.visible = false; g.unbox(p); } else if (this.parcelT <= 0) { this.parcel.visible = false; g.vfx.puffs.emit(p, { n: 8, size: 0.22, spread: 0.3 }); g.toast('Shipper bỏ đi', 'Hẹn giao lại ngày mai (mười lần rồi)'); } }
    }
  }

  private loot(dt: number, live: boolean, h: THREE.Vector3) {
    const g = this.g, R = 1.45 * g.stats.magnet;
    for (let n = this.drops.length - 1; n >= 0; n--) {
      const d = this.drops[n]; d.t += dt; const D = flat(h.x, h.z, d.p);
      if (live && d.t > 0.38 && (d.pull > 0 || D < R || this.exit)) {
        d.pull += dt; const k = 1 - Math.exp(-(4 + d.pull * 16) * dt); d.p.x += (h.x - d.p.x) * k; d.p.z += (h.z - d.p.z) * k; d.p.y = lerp(d.p.y, 0.85, k);
        if (D < 0.36) { this.D[d.k].hide(d.i); this.D[d.k].free.push(d.i); this.drops.splice(n, 1); g.loot(d.k, d.val); continue; }
      } else if (d.p.y > 0.13 || d.v.y > 0) { d.v.y -= 12 * dt; d.p.addScaledVector(d.v, dt); collide(d.p, 0.1); if (d.p.y < 0.13) { d.p.y = 0.13; d.v.y = d.v.y < -1.4 ? d.v.y * -0.4 : 0; d.v.x *= 0.55; d.v.z *= 0.55; } }
      this.D[d.k].set(d.i, d.p, q.setFromEuler(e.set(0, d.t * 3.4 + d.off, 0)), (d.k === 'coin' ? 1.15 : 1.35) * (1 + Math.max(0, 0.3 - d.t) * 1.4));
    }
  }

  private shoes(dt: number, live: boolean, h: THREE.Vector3) {
    const g = this.g;
    for (let n = this.slips.length - 1; n >= 0; n--) {
      const s = this.slips[n], gone = () => { this.slip.hide(s.i); this.slip.free.push(s.i); this.slips.splice(n, 1); };
      if (!live && s.m !== 'rest') { if (g.hud.s.phase !== 'pick') gone(); continue; }
      s.t += dt;
      if (s.m === 'fall') {
        if (s.t < 0) continue;
        if (!s.w) { s.w = 1; this.mark({ x: s.b.x, z: s.b.z, r: 1, t: s.T }); }
        const k = Math.min(1, s.t / s.T); s.p.y = lerp(9, 0.14, k ** 2.4); s.spin += dt * 13;
        if (k > 0.62 && g.parry > 0 && flat(h.x, h.z, s.b) < 1.9 * g.size) { this.reflect(s); continue; }
        this.slip.set(s.i, s.p, q.setFromEuler(e.set(-0.5 + Math.sin(s.spin) * 0.7, s.spin * 0.6, 0.4)), s.s);
        if (k >= 1) { s.m = 'rest'; s.t = 0; s.T = 1; g.snd.slap(); g.stomp(s.b.x, s.b.z, 1, 4, 'DÉP!'); this.slip.set(s.i, s.p.setY(0.02), q.setFromEuler(e.set(0, s.spin, 0)), s.s); }
      } else if (s.m === 'snipe') {
        s.spin += dt * (s.t < 0 ? 20 : 34); if (s.t >= 0 && !s.w) { s.w = 1; g.snd.throwIt(); }
        s.p.lerpVectors(s.a, s.b, clamp(s.t / s.T)); this.slip.set(s.i, s.p, q.setFromEuler(e.set(s.spin, 0.4, 1.2)), s.s);
        if (s.t >= 0) {
          if (Math.random() < dt * 40) g.vfx.puffs.emit(s.p, { n: 1, size: 0.12, spread: 0.04, vel: 0.3, up: 0.1, life: 0.35, pal: PAL.gold });
          const d = flat(h.x, h.z, s.p); if (g.parry > 0 && d < 2.1 * g.size && !s.hit) { this.reflect(s); continue; }
          if (d < 0.46 && !s.hit) { s.hit = 1; if (g.hero.act === 'dash') g.perfect(); else { g.snd.slap(); g.hurt(s.p, 5, true, 'BỐP!'); } }
          if (s.t >= s.T) { g.vfx.puffs.emit(s.p, { n: 6, size: 0.2 }); gone(); }
        }
      } else if (s.m === 'boom') {
        const out = s.t < s.T; if (!out) { s.a.set(h.x, 0.7, h.z); }
        s.p.lerpVectors(out ? s.a : s.b, out ? s.b : s.a, out ? 1 - (1 - s.t / s.T) ** 2 : clamp((s.t - s.T) / (s.T * 1.1)) ** 1.6); s.spin += dt * 36; this.slip.set(s.i, s.p, q.setFromEuler(e.set(0.2, s.spin, 0.1)), s.s);
        s.hit -= dt; if (s.hit <= 0) { s.hit = 0.05; const r = g.mess.strike(s.p, 0, 0.5, 4, 1 + g.stats.dmg, 0.35); r.hits.slice(0, 2).forEach((p) => g.vfx.hitFx(p.setY(0.3), 0.6)); if (r.hits.length) g.snd.hit(0.6); }
        if (s.t >= s.T * 2.1) gone();
      } else if (s.m === 'back') {
        const k = Math.min(1, s.t / s.T); s.p.lerpVectors(s.a, s.b, k); s.spin += dt * 50; this.slip.set(s.i, s.p, q.setFromEuler(e.set(s.spin, s.spin * 0.5, 0)), s.s);
        if (k >= 1) { const r = g.mess.strike(s.b, 0, 2.2, 4, 7, 2); g.vfx.rings.emit({ x: s.b.x, y: 0, z: s.b.z }, 3, [1.2, 0.8, 0.3]); g.vfx.puffs.emit(s.b, { n: 14, size: 0.36, spread: 0.5, vel: 4, life: 0.8, pal: PAL.gold }); r.hits.slice(0, 6).forEach((p) => g.vfx.hitFx(p.setY(0.3), 1)); g.snd.boom(); g.rig.shake(0.9); gone(); }
      } else { const k = s.t / s.T; if (k > 0.75) this.slip.set(s.i, s.p, q.setFromEuler(e.set(0, s.spin, 0)), s.s * (1 - (k - 0.75) * 4)); if (k >= 1) gone(); }
    }
  }
  private reflect(s: Slip) {
    const g = this.g, h = g.hero.pos; let to = g.mess.boss()?.p ?? null;
    if (!to) { let d = 99; for (const b of g.mess.bunnies) { const x = flat(h.x, h.z, b.p); if (x < d) { d = x; to = b.p; } } }
    to ??= g.mess.items.find((i) => i.st === 'idle' && flat(h.x, h.z, i.p) > 1.5)?.p ?? v.set(h.x + Math.sin(g.hero.yaw) * 3, 0, h.z + Math.cos(g.hero.yaw) * 3);
    s.m = 'back'; s.a.copy(s.p.y > 2 ? s.p.setY(1.6) : s.p); s.b.set(to.x, 0.4, to.z); s.t = 0; s.T = 0.24; s.s = 2.6; g.parried(s.a);
  }

  /** Slippers in orbit. Physics works for the family. */
  private orbit(dt: number, live: boolean, h: THREE.Vector3) {
    const g = this.g, n = g.hud.s.phase === 'play' || g.hud.s.phase === 'pick' ? g.stats.dep : 0, big = n >= 8, R = (big ? 1.75 : 1.2) * g.size;
    while (this.ring.length < n) { const i = this.slip.free.pop(); if (i == null) break; this.ring.push(i); }
    while (this.ring.length > n) { const i = this.ring.pop()!; this.slip.hide(i); this.slip.free.push(i); }
    if (!this.ring.length) return;
    this.ringA += dt * (big ? 3.7 : 3.1); this.ringT -= dt; const hit = live && this.ringT <= 0; if (hit) this.ringT = 0.1; let c = 0;
    this.ring.forEach((i, k) => {
      const a = this.ringA + (k / this.ring.length) * TAU; v.set(h.x + Math.cos(a) * R, 0.5 + Math.sin(a * 2 + k) * 0.07, h.z + Math.sin(a) * R); this.slip.set(i, v, q.setFromEuler(e.set(0.35, -a + this.ringA * 2, 0.2)), (big ? 2.2 : 1.6) * g.size);
      if (hit) { const r = g.mess.strike(v, 0, big ? 0.52 : 0.38, 4, big ? 2 : 1, 0.24, 0.6); if (r.hits.length) { c += r.hits.length; r.hits.slice(0, 1).forEach((p) => g.vfx.hitFx(p.setY(0.3), 0.5)); } }
    });
    if (c) g.snd.hit(0.4);
  }

  private bots(dt: number, live: boolean, h: THREE.Vector3) {
    const g = this.g, n = g.hud.s.phase === 'stairs' || g.hud.s.phase === 'title' ? 0 : g.stats.robo;
    while (this.pets.length < n) { const i = this.bot.free.pop(); if (i == null) break; this.pets.push({ i, p: V().set(h.x + rand(-0.6, 0.6), 0, h.z + rand(-0.6, 0.6)), yaw: rand(0, TAU), t: 0, job: null, off: rand(0, 9) }); }
    while (this.pets.length > n) { const p = this.pets.pop()!; this.bot.hide(p.i); this.bot.free.push(p.i); }
    const sp = n >= 6 ? 3.6 : 2.5;
    for (const p of this.pets) {
      p.t -= dt;
      if (live) {
        if (p.job && p.job.st !== 'idle') p.job = null;
        if (!p.job && p.t <= 0) { p.t = 0.22; let d = 99; for (const it of g.mess.items) if (it.st === 'idle' && !this.pets.some((o) => o.job === it)) { const x = flat(p.p.x, p.p.z, it.p); if (x < d) { d = x; p.job = it; } } }
        let tx = h.x + Math.cos(p.off + G.uTime.value) * 1.1, tz = h.z + Math.sin(p.off + G.uTime.value) * 1.1, st = null as { x: number; z: number; hp: number } | null;
        if (p.job) { tx = p.job.p.x; tz = p.job.p.z; } else { let d = 99; for (const s of g.mess.stains) if (!s.done) { const x = flat(p.p.x, p.p.z, v.set(s.x, 0, s.z)); if (x < d) { d = x; st = s; } } if (st) { tx = st.x; tz = st.z; } }
        const D = Math.hypot(tx - p.p.x, tz - p.p.z), a = Math.atan2(tx - p.p.x, tz - p.p.z); p.yaw = dampAng(p.yaw, a, 9, dt); if (D > 0.12) { p.p.x += Math.sin(p.yaw) * Math.min(sp, D * 6) * dt; p.p.z += Math.cos(p.yaw) * Math.min(sp, D * 6) * dt; } collide(p.p, 0.12);
        if (D < 0.36 && (p.job || st)) { g.mess.strike(p.p, 0, 0.42, 4, 1, dt * 1.6, 0.4); if (p.job) p.t = 0; }
      }
      this.bot.set(p.i, p.p, q.setFromEuler(e.set(0, p.yaw, 0)), 0.86 + Math.sin(G.uTime.value * 11 + p.off) * 0.02);
    }
    if (live && g.have.e_robo) { this.dishT -= dt; if (this.dishT <= 0) { this.dishT = 0.8; if (g.mess.wash(1)) g.snd.scrub(); } }
  }

  /** Nobody should lose a floor to one sock behind the fan. */
  private hints(live: boolean) {
    const m = this.g.mess, P: [number, number, number][] = [];
    if (live && !this.exit) {
      const it = m.items.filter((i) => i.st === 'idle'), st = m.stains.filter((s) => !s.done);
      if (it.length + st.length + m.bunnies.length <= 11) { for (const i of it) P.push([i.p.x, 0.62, i.p.z]); for (const s of st) P.push([s.x, 0.5, s.z]); for (const b of m.bunnies) P.push([b.p.x, b.p.y + (b.boss ? 1.6 : 0.85), b.p.z]); }
      const d = m.dishes.reduce((n, x) => n + (x.st === 0 ? 1 : 0), 0); if (d && P.length < 11 && it.length + st.length < 14) P.push([3.9, 2.15, -3.3]);
    }
    const t = G.uTime.value; for (let i = 0; i < 12; i++) { const p = P[i]; this.arrow.setMatrixAt(i, p ? M.compose(v.set(p[0], p[1] + Math.abs(Math.sin(t * 5 + i)) * 0.16, p[2]), q.setFromEuler(e.set(0, t * 3 + i, 0)), S.setScalar(0.85)) : HIDE); }
    this.arrow.instanceMatrix.needsUpdate = true;
  }
  spark(p: THREE.Vector3) { this.g.vfx.sparks.emit(p, { n: 5, k: SP.streak, size: 0.04, vel: 3, up: 2, life: 0.2, c: [0.8, 1.4, 1.7] }); }
}
