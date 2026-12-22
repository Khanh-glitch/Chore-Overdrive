import * as THREE from 'three';
import { addInk, ink, LAYER, shared, SUN_GLSL, toon } from '../render/toon';
import { clamp, ease, pick, rand, shuffle } from '../core/math';
import { BIN, BOXES, ROOM, SINK } from './Apartment';

export const ZONES = ['GÓC SOFA', 'GÓC CỬA', 'GÓC BẾP'] as const;
const ZX = [[-6.7, -2.4], [-2.1, 2.2], [2.5, 6.7]] as const;
export const zoneOf = (x: number) => (x < -2.25 ? 0 : x < 2.35 ? 1 : 2);

const TRASH = ['t_can', 't_pizza', 't_cup', 't_boba', 't_paper', 't_chips', 't_sock', 't_banana'] as const;
type TrashKind = (typeof TRASH)[number];
const SCALE: Record<TrashKind, number> = { t_can: 2, t_pizza: 1.3, t_cup: 2, t_boba: 1.8, t_paper: 1.8, t_chips: 1.4, t_sock: 1.35, t_banana: 1.35 };
const REST: Record<TrashKind, number> = { t_can: 0.066, t_pizza: 0.02, t_cup: 0.0, t_boba: 0.05, t_paper: 0.09, t_chips: 0.06, t_sock: 0.06, t_banana: 0.03 };
const DISH = ['d_plate', 'd_bowl', 'd_glass', 'd_pot'] as const;

export interface Trash { kind: TrashKind; zone: number; p: THREE.Vector3; q: THREE.Quaternion; s: number; st: 'idle' | 'fly' | 'orbit' | 'gone'; t: number; d: number; from: THREE.Vector3; ax: THREE.Vector3; h: number; orb: { r: number; a: number; y: number; w: number; k: number }; gather?: { x: number; z: number; bend: number; h: number; t: number }; roll?: { x: number; z: number; t: number } }
export interface Bunny { p: THREE.Vector3; v: THREE.Vector3; yaw: number; t: number; zone: number; hop: number; s: number; st: 'idle' | 'orbit' | 'gone'; orb: Trash['orb'] }
export interface Stain { p: THREE.Vector3; r: number; hp: number; amt: number; goal: number; zone: number; i: number }
interface Piece { type: number; i: number; a: THREE.Matrix4; b: THREE.Matrix4; cur: THREE.Matrix4; k: number; delay: number }
export interface Pile { p: THREE.Vector3; zone: number; hp: number; max: number; floor: boolean; pcs: Piece[]; st: 'dirty' | 'clean' | 'broken'; big: boolean; wob: number }
export type Hit = { type: 'trash' | 'dust' | 'stain' | 'dish'; at: THREE.Vector3; done: boolean; kind?: string };

const STAIN_FRAG = /* glsl */ `
varying vec2 vP; varying vec4 vA; varying vec3 vA1, vB1, vW; uniform vec4 uMood;
${SUN_GLSL}
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
void main(){
  float s = vA.x * 60., a = atan(vP.y, vP.x), r = length(vP);
  float e = .62 + .20 * sin(a * 3. + s) + .11 * sin(a * 7. + s * 2.) + .16 * (n2(vP * 5. + s) - .5);
  float d = e - r;
  for (int i = 0; i < 4; i++) { float f = float(i), aa = s * 3. + f * 1.9; d = max(d, .09 + .03 * sin(f * 5. + s) - length(vP - vec2(cos(aa), sin(aa)) * (.80 + .05 * sin(f + s)))); }
  d -= (1. - vA.y) * (.9 + n2(vP * 9. + s) * .5);
  if (d < 0.) discard;
  float w = fwidth(d) + .004;
  vec3 c = mix(vB1, vA1, smoothstep(.035, .035 + w, d));
  c = mix(c, vA1 * 1.18 + .05, smoothstep(.28, .28 + w, d + .10 * n2(vP * 4. - s)));
  float gl = length((vP - vec2(-.16, .20)) * vec2(1., 2.2));
  c = mix(c, vec3(1., .97, .9), 1. - smoothstep(.085, .085 + fwidth(gl), gl));
  c = mix(c, c * vec3(1.25, 1.1, .85), sunPatch(vW) * .8);
  c = mix(c, c * uMood.rgb, uMood.a);
  gl_FragColor = vec4(c, 0.);
}`;
const STAIN_COLS: [string, string][] = [['#7a3d24', '#3f1a14'], ['#d9472b', '#7c1a1c'], ['#6f8f3a', '#374d1c'], ['#4a2f4f', '#241428'], ['#c98a1e', '#7a4710']];

/** All the filth in the flat: instanced, individually simulated, and queryable by the broom. */
export class Mess {
  group = new THREE.Group();
  trash: Trash[] = [];
  bunnies: Bunny[] = [];
  stains: Stain[] = [];
  piles: Pile[] = [];
  total = [1, 1, 1];
  /** plates must stay lit when the room is blacked out */
  dishMood = { value: new THREE.Vector4(1, 1, 1, 0) };
  onBin?: (p: THREE.Vector3) => void;
  onSpawn?: (p: THREE.Vector3) => void;
  binKick = 0;
  /** centre + pull used while items orbit the gravity core */
  core = new THREE.Vector3(0, 2, 0);
  private im: Record<string, THREE.InstancedMesh> = {};
  private stainMesh: THREE.InstancedMesh;
  private sA: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4();
  private S = new THREE.Vector3();
  private e = new THREE.Euler();
  private q = new THREE.Quaternion();

  constructor(geo: Record<string, THREE.BufferGeometry>) {
    const add = (k: string, cap: number, dish = false) => {
      const mat = toon({ vcol: true, env: true, spec: dish ? 1 : 0, specCol: '#ffffff' });
      if (dish) mat.uniforms.uMood = this.dishMood;
      const m = new THREE.InstancedMesh(geo[k], mat, cap);
      if (dish) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); }
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.count = 0; m.layers.enable(LAYER.SHADOW);
      this.group.add(m);
      const im = ink({ width: dish ? 1.8 : 2.5, id: 0 });
      if (dish) im.uniforms.uMood = this.dishMood;
      addInk(m, im);
      this.im[k] = m;
    };
    for (const k of TRASH) add(k, 30);
    add('t_dust', 26);
    add('d_plate', 170, true); add('d_bowl', 130, true); add('d_glass', 40, true); add('d_pot', 16, true);
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.sA = new THREE.InstancedBufferAttribute(new Float32Array(40 * 2), 2);
    g.setAttribute('iS', this.sA);
    const cA = new Float32Array(40 * 3), cB = new Float32Array(40 * 3);
    for (let i = 0; i < 40; i++) { const [a, b] = STAIN_COLS[i % STAIN_COLS.length]; new THREE.Color(a).toArray(cA, i * 3); new THREE.Color(b).toArray(cB, i * 3); }
    g.setAttribute('iCA', new THREE.InstancedBufferAttribute(cA, 3)); g.setAttribute('iCB', new THREE.InstancedBufferAttribute(cB, 3));
    this.stainMesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: { ...shared }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'attribute vec2 iS; attribute vec3 iCA, iCB; varying vec2 vP; varying vec4 vA; varying vec3 vA1, vB1, vW; void main(){ vP = position.xz; vA = vec4(iS, 0., 0.); vA1 = iCA; vB1 = iCB; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: STAIN_FRAG,
    }), 40);
    this.stainMesh.frustumCulled = false;
    this.group.add(this.stainMesh);
  }

  free(x: number, z: number, r: number) {
    if (x < ROOM.x0 + r || x > ROOM.x1 - r || z < ROOM.z0 + r || z > ROOM.z1 - r) return false;
    return !BOXES.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  }

  private spot(zone: number, r: number, used: THREE.Vector3[], gap: number, zMin = -3.6, zMax = 3.7) {
    for (let i = 0; i < 90; i++) {
      const x = rand(ZX[zone][0], ZX[zone][1]), z = rand(zMin, zMax);
      if (!this.free(x, z, r)) continue;
      if (used.some((u) => Math.hypot(u.x - x, u.z - z) < gap * (i < 50 ? 1 : 0.6))) continue;
      const p = new THREE.Vector3(x, 0, z);
      used.push(p);
      return p;
    }
    return new THREE.Vector3(rand(ZX[zone][0], ZX[zone][1]), 0, 0.2);
  }

  /** Clutter has recognizable sources: sofa snacks, the entry drop-zone, dinner at the table.
      Keep lanes open without lowering the same number of cleanup targets. */
  private clutter(zone: number, i: number, used: THREE.Vector3[], gap = .44) {
    const pockets = [[[-4.0, -2.64], [-5.4, .1], [-3.05, 2.1]], [[-1.16, 2.07], [.82, .45], [1.44, -2.73]], [[3.25, -.65], [5.58, .55], [3.36, 2.93]]];
    if (i % 5 === 4) return this.spot(zone, .26, used, gap);
    const [cx, cz] = pockets[zone][Math.floor(i / 4) % 3];
    for (let j = 0; j < 28; j++) {
      const a = rand(0, Math.PI * 2), r = rand(.12, .78 + j * .005), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (zoneOf(x) !== zone || !this.free(x, z, .23) || used.some((p) => Math.hypot(p.x - x, p.z - z) < gap)) continue;
      const p = new THREE.Vector3(x, 0, z); used.push(p); return p;
    }
    return this.spot(zone, .26, used, gap);
  }

  /** Procedural mess, different every run. */
  reset() {
    this.trash = []; this.bunnies = []; this.stains = []; this.piles = [];
    const used: THREE.Vector3[] = [new THREE.Vector3(-0.6, 0, 1.2)];
    const orb = () => ({ r: rand(0.9, 3.2), a: rand(0, 6.28), y: rand(-0.4, 0.4), w: rand(2.4, 5), k: 0 });
    const put = (kind: TrashKind, p: THREE.Vector3, zone: number) => {
      const lay = kind === 't_can' || kind === 't_cup' || kind === 't_boba' ? pick([0, 1.57, 1.57]) : kind === 't_chips' || kind === 't_sock' ? 1.4 : 0;
      const q = new THREE.Quaternion().setFromEuler(this.e.set(lay, rand(0, 6.28), 0, 'YXZ'));
      this.trash.push({ kind, zone, p: p.clone().setY(p.y + REST[kind] * SCALE[kind] * (lay ? 0.75 : 1)), q, s: SCALE[kind], st: 'idle', t: 0, d: 0, from: p.clone(), ax: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), h: 1, orb: orb() });
    };
    for (let z = 0; z < 3; z++) {
      // floor dish towers sit in walkways on purpose: dashing blind has a price
      const fp = this.spot(z, 0.45, used, 1.1, -2.2, 3.2);
      this.addPile(fp, z, 9, true, 3);
      for (let i = 0; i < 5; i++) { const p = this.spot(z, 0.42, used, 0.85); this.stains.push({ p, r: rand(0.42, 0.66), hp: 3, amt: 1, goal: 1, zone: z, i: this.stains.length }); }
      const kinds = shuffle([...TRASH, ...TRASH]).slice(0, z === 1 ? 13 : 11);
      kinds.forEach((k, i) => put(k, this.clutter(z, i, used), z));
      for (let i = 0; i < 4; i++) this.addBunny(this.spot(z, 0.3, used, 0.5), z);
    }
    const on = (k: TrashKind, x: number, y: number, zz: number, z: number) => put(k, new THREE.Vector3(x, y, zz), z);
    on('t_sock', -5.3, 0.56, -3.55, 0); on('t_chips', -4.4, 0.55, -3.5, 0); on('t_boba', -5.0, 0.415, -1.65, 0); on('t_can', -4.35, 0.415, -1.9, 0);
    on('t_cup', 3.6, 0.765, 1.75, 2); on('t_boba', 4.6, 0.765, 1.35, 2);
    this.addPile(new THREE.Vector3(-4.7, 0.415, -1.82), 0, 8, false, 3);
    this.addPile(new THREE.Vector3(4.15, 0.76, 1.6), 2, 10, false, 3);
    this.addPile(SINK.clone().setY(0.80), 2, 54, false, 7, true);
    this.total = [0, 1, 2].map((z) => this.load(z));
    this.sync();
  }

  private addPile(p: THREE.Vector3, zone: number, n: number, floor: boolean, hp: number, big = false) {
    const pcs: Piece[] = [];
    const s = big ? 1.25 : 1.45;
    const towers = big ? 5 : 1;
    for (let w = 0; w < towers; w++) {
      const cx = big ? (w - 2) * 0.24 + rand(-0.03, 0.03) : 0, cz = big ? (w % 2 ? 0.10 : -0.08) : 0;
      let y = 0, ox = 0, oz = 0, neat = 0;
      const m = Math.round(n / towers) + (big ? [0, 3, 4, 1, -2][w] : 0);
      const lean = rand(0, 6.28);
      const N = Array.from({ length: m }, (_, i) => (i === 0 && !big && Math.random() < 0.6 ? 3 : i === m - 1 ? 2 : i > m * 0.62 ? 1 : 0));
      const NX = big ? p.x + (w - 2) * 0.42 : p.x, NZ = big ? p.z - 0.02 : p.z;
      N.forEach((type) => {
        const th = [0.022, 0.044, 0.10, 0.135][type] * s, nh = [0.0125, 0.024, 0.10, 0.02][type] * s;
        ox += Math.cos(lean) * 0.011 + rand(-0.013, 0.013); oz += Math.sin(lean) * 0.011 + rand(-0.013, 0.013);
        const a = new THREE.Matrix4().compose(new THREE.Vector3(p.x + cx + ox, p.y + y, p.z + cz + oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-0.16, 0.16), rand(0, 6), rand(-0.16, 0.16))), new THREE.Vector3(s, s, s));
        const b = new THREE.Matrix4().compose(new THREE.Vector3(NX, (big ? 0.915 : p.y) + neat, NZ), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
        y += th * 0.86; neat += nh;
        pcs.push({ type, i: 0, a, b, cur: a.clone(), k: 0, delay: 0 });
      });
    }
    this.piles.push({ p: p.clone(), zone, hp, max: hp, floor, pcs, st: 'dirty', big, wob: 0 });
  }

  addBunny(p: THREE.Vector3, zone = zoneOf(p.x)) {
    if (this.bunnies.filter((b) => b.st !== 'gone').length >= 24) return;
    this.bunnies.push({ p: p.clone(), v: new THREE.Vector3(), yaw: rand(0, 6), t: rand(0, 1), zone, hop: rand(0.5, 1.6), s: rand(1.25, 1.75), st: 'idle', orb: { r: rand(0.9, 3), a: rand(0, 6.28), y: rand(-0.4, 0.4), w: rand(2.4, 5), k: 0 } });
  }

  /** New dust crawls out from under the furniture. */
  spawnBunny() {
    const src = pick(BOXES.filter((b) => ['sofa', 'tv', 'shelf', 'fridge', 'counter', 'shoes'].includes(b.tag)));
    const x = rand(Math.max(src.x0, -6.5) + 0.2, Math.min(src.x1, 6.4) - 0.1), z = src.tag === 'tv' ? rand(src.z0, src.z1) : src.z1 + 0.3;
    const p = new THREE.Vector3(src.tag === 'tv' ? src.x1 + 0.3 : x, 0, z);
    if (!this.free(p.x, p.z, 0.15)) return;
    this.addBunny(p);
    this.onSpawn?.(p);
  }

  // ------------------------------------------------------------------ queries
  load(z: number) {
    return this.trash.filter((t) => t.zone === z && t.st !== 'gone').length + this.bunnies.filter((b) => b.zone === z && b.st !== 'gone').length
      + this.stains.filter((s) => s.zone === z && s.hp > 0).length * 2 + this.piles.filter((p) => p.zone === z && p.st === 'dirty').length * 4;
  }
  counts(): [number, number, number] {
    return [this.trash.filter((t) => t.st !== 'gone').length + this.bunnies.filter((b) => b.st !== 'gone').length, this.stains.filter((s) => s.hp > 0).length, this.piles.filter((p) => p.st === 'dirty').length];
  }
  clean() { const a = this.total.reduce((x, y) => x + y, 0), b = [0, 1, 2].reduce((x, z) => x + this.load(z), 0); return clamp(1 - b / a); }

  nearest(p: THREE.Vector3, r: number): THREE.Vector3 | null {
    let best: THREE.Vector3 | null = null, bd = r;
    const t = (q: THREE.Vector3, off = 0) => { const d = Math.hypot(q.x - p.x, q.z - p.z) - off; if (d < bd) { bd = d; best = q; } };
    for (const x of this.trash) if (x.st === 'idle') t(x.p);
    for (const x of this.bunnies) if (x.st === 'idle') t(x.p, 0.2);
    for (const x of this.stains) if (x.hp > 0) t(x.p);
    for (const x of this.piles) if (x.st === 'dirty') t(x.p, 0.35);
    return best;
  }

  /** something dirty to show Mom */
  evidence(): THREE.Vector3 | null {
    return this.piles.find((x) => x.st === 'dirty')?.p ?? this.stains.find((x) => x.hp > 0)?.p ?? this.trash.find((x) => x.st === 'idle')?.p ?? this.bunnies.find((x) => x.st === 'idle')?.p ?? null;
  }

  sweep(p: THREE.Vector3, yaw: number, range: number, half: number, power: number): Hit[] {
    const out: Hit[] = [];
    const inside = (q: THREE.Vector3, pad: number) => {
      const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d > range + pad) return false;
      if (d < 0.55) return true;
      const a = Math.atan2(dx, dz) - yaw;
      return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < half;
    };
    for (const t of this.trash) if (t.st === 'idle' && inside(t.p, 0.15)) { this.toss(t, p, yaw, power); out.push({ type: 'trash', at: t.p.clone(), done: true, kind: t.kind }); }
    for (const b of this.bunnies) if (b.st === 'idle' && inside(b.p, 0.25)) { b.st = 'gone'; out.push({ type: 'dust', at: b.p.clone().setY(0.2), done: true }); }
    for (const s of this.stains) if (s.hp > 0 && inside(s.p, s.r * 0.6)) { s.hp -= power; s.goal = Math.max(0, s.hp / 3) * 0.75 + (s.hp > 0 ? 0.2 : 0); out.push({ type: 'stain', at: s.p.clone(), done: s.hp <= 0 }); }
    for (const d of this.piles) if (d.st === 'dirty' && inside(d.p, d.big ? 0.75 : 0.4)) { d.hp -= power; d.wob = 1; const done = d.hp <= 0; if (done) this.tidy(d); out.push({ type: 'dish', at: d.p.clone().setY(d.p.y + 0.25), done }); }
    return out;
  }

  /** First an actual shove, then a short collection path. Scoring counts the item only after landing. */
  toss(t: Trash, p: THREE.Vector3, yaw: number, power: number) {
    const soft = t.kind === 't_sock' || t.kind === 't_paper' || t.kind === 't_chips';
    const x = t.p.x - p.x, z = t.p.z - p.z, a = Math.atan2(x, z), len = Math.hypot(x, z);
    const ax = Math.sin(yaw) * .58 + (len > .08 ? Math.sin(a) : Math.sin(yaw)) * .42;
    const az = Math.cos(yaw) * .58 + (len > .08 ? Math.cos(a) : Math.cos(yaw)) * .42;
    const d = (soft ? .62 : .94) + clamp(power - 1, 0, 1) * .23;
    let gx = t.p.x, gz = t.p.z;
    // Walk the floor impulse in small increments so loose props don't shoot through furniture.
    for (let i = 1; i <= 8; i++) {
      const nx = t.p.x + ax * d * i / 8, nz = t.p.z + az * d * i / 8;
      if (!this.free(nx, nz, .13) && t.p.y < .22) break;
      gx = nx; gz = nz;
    }
    t.st = 'fly'; t.t = 0; t.from.copy(t.p);
    t.gather = { x: gx, z: gz, bend: Math.sin(a * 2.7) * .33, h: soft ? .11 : .23, t: soft ? .24 : .19 };
    t.roll = undefined; t.d = clamp(t.p.distanceTo(BIN) * .064 + .43, .48, .96);
    t.h = clamp(t.p.distanceTo(BIN) * .13 + .62, .75, 1.48);
  }

  /** A dash puffs lightweight clutter aside, without removing it or granting phantom progress. */
  jostle(px: number, pz: number, dx: number, dz: number) {
    for (const t of this.trash) {
      if (t.st !== 'idle' || t.roll || t.p.y > .20 || Math.hypot(t.p.x - px, t.p.z - pz) > .66) continue;
      const side = (t.p.x - px) * dz - (t.p.z - pz) * dx < 0 ? -1 : 1;
      t.roll = { x: dx * 1.2 + dz * side * 1.6, z: dz * 1.2 - dx * side * 1.6, t: .32 };
    }
  }

  tidy(d: Pile, stagger = 0.02) { d.st = 'clean'; d.pcs.forEach((q, i) => { q.a.copy(q.cur); q.k = 0.0001; q.delay = i * stagger; }); }

  /** Every dish in the flat is done. The sink mountain is posed by the cinematic, the rest tidies itself. */
  washed() { for (const d of this.piles) if (d.st === 'dirty') { d.hp = 0; if (d.big) { d.st = 'clean'; for (const q of d.pcs) q.k = 1; } else this.tidy(d); } }

  /** Dash collision with floor towers. */
  bump(p: THREE.Vector3, r: number): Pile | null {
    for (const d of this.piles) if (d.floor && d.st === 'dirty' && Math.hypot(d.p.x - p.x, d.p.z - p.z) < r) { d.st = 'broken'; return d; }
    return null;
  }

  // ------------------------------------------------------------------ simulation
  /** orbit > 0: everything loose is owned by the gravity core. */
  update(dt: number, player: THREE.Vector3, live: boolean, radius = 0) {
    this.binKick = Math.max(0, this.binKick - dt * 5);
    for (const t of this.trash) {
      if (t.st === 'fly') {
        t.t += dt;
        if (t.t < 0) continue;
        const g = t.gather;
        if (g && t.t < g.t) {
          const k = clamp(t.t / g.t), move = 1 - (1 - k) * (1 - k), hop = Math.sin(Math.PI * k);
          t.p.set(THREE.MathUtils.lerp(t.from.x, g.x, move), t.from.y + hop * g.h, THREE.MathUtils.lerp(t.from.z, g.z, move));
          t.q.premultiply(this.q.setFromAxisAngle(t.ax, dt * (t.kind === 't_sock' ? 6 : 12)));
          continue;
        }
        const k = clamp((t.t - (g?.t ?? 0)) / t.d);
        const fx = g?.x ?? t.from.x, fz = g?.z ?? t.from.z, arc = 4 * k * (1 - k);
        t.p.set(THREE.MathUtils.lerp(fx, BIN.x, k) + arc * (g?.bend ?? 0), THREE.MathUtils.lerp(t.from.y, BIN.y, k) + t.h * arc, THREE.MathUtils.lerp(fz, BIN.z, k));
        t.q.premultiply(this.q.setFromAxisAngle(t.ax, dt * (8 - 4 * k)));
        if (k >= 1) { t.st = 'gone'; t.gather = undefined; this.binKick = 1; this.onBin?.(t.p); }
      } else if (t.st === 'orbit') this.orbit(t.p, t.orb, dt, radius, t.q, t.ax);
      else if (t.st === 'idle' && t.roll) {
        const r = t.roll, dx = t.p.x + dt * r.x, dz = t.p.z + dt * r.z;
        if (this.free(dx, t.p.z, .12)) t.p.x = dx; else r.x *= -.25;
        if (this.free(t.p.x, dz, .12)) t.p.z = dz; else r.z *= -.25;
        r.x *= Math.exp(-7 * dt); r.z *= Math.exp(-7 * dt); r.t -= dt;
        t.q.premultiply(this.q.setFromAxisAngle(t.ax, dt * 5));
        if (r.t <= 0) t.roll = undefined;
      }
    }
    for (const b of this.bunnies) {
      if (b.st === 'orbit') { this.orbit(b.p, b.orb, dt, radius); b.yaw += dt * 9; continue; }
      if (b.st !== 'idle') continue;
      const dx = b.p.x - player.x, dz = b.p.z - player.z, d = Math.hypot(dx, dz);
      b.t += dt / (d < 2 ? 0.34 : 0.62);
      if (b.t >= 1) {
        b.t = 0;
        if (d < 2 && live) { const a = Math.atan2(dx, dz) + rand(-0.7, 0.7); b.v.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(2.1); } else if (Math.random() < 0.45 && live) { const a = rand(0, 6.28); b.v.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.7); } else b.v.set(0, 0, 0);
        if (b.v.lengthSq() > 0.01) b.yaw = Math.atan2(b.v.x, b.v.z);
      }
      const nx = b.p.x + b.v.x * dt, nz = b.p.z + b.v.z * dt;
      if (this.free(nx, nz, 0.16)) { b.p.x = nx; b.p.z = nz; } else { b.v.negate(); b.yaw += Math.PI; }
    }
    for (const s of this.stains) s.amt += (s.goal - s.amt) * (1 - Math.exp(-14 * dt));
    for (const d of this.piles) {
      d.wob = Math.max(0, d.wob - dt * 3);
      if (d.st === 'clean') for (const q of d.pcs) if (q.k < 1) { q.delay -= dt; if (q.delay <= 0) { q.k = Math.min(1, q.k + dt / 0.26); lerpM(q.a, q.b, ease.back(q.k), q.cur); } }
    }
    this.sync();
  }

  private orbit(p: THREE.Vector3, o: Trash['orb'], dt: number, radius: number, q?: THREE.Quaternion, ax?: THREE.Vector3) {
    // Keep an item's own starting angle and radius; near items move first, distant ones spiral in.
    if (o.k < 0) { o.k = Math.min(0, o.k + dt * 1.7); return; }
    o.k = Math.min(1, o.k + dt * .62);
    const e = clamp(o.k) ** 1.32, r = Math.max(radius * .94, o.r * (1 - e) + radius * .94 * e);
    o.a += dt * o.w * (0.4 + e * 1.7) * (2.2 / (1.1 + r));
    const lat = o.y * 2.6 * e, ty = this.core.y + Math.sin(lat) * r * e;
    const tx = this.core.x + Math.cos(o.a) * r * (1 - e * 0.35 * Math.abs(Math.sin(lat))), tz = this.core.z + Math.sin(o.a) * r * (1 - e * 0.35 * Math.abs(Math.sin(lat)));
    const c = 1 - Math.exp(-(2.5 + e * 15) * dt);
    p.x += (tx - p.x) * c; p.z += (tz - p.z) * c; p.y += (ty - p.y) * c * (.18 + e * .86);
    if (q && ax) q.premultiply(this.q.setFromAxisAngle(ax, dt * (3 + e * 6)));
  }

  /** Hand every loose item to the core. */
  lift() {
    const take = (p: THREE.Vector3, o: Trash['orb']) => {
      const x = p.x - this.core.x, z = p.z - this.core.z;
      o.a = Math.atan2(z, x); o.r = Math.max(.44, Math.hypot(x, z));
      o.k = -(Math.min(o.r, 7) * .034 + rand(0, .08));
    };
    for (const t of this.trash) if (t.st === 'idle' || t.st === 'fly') { t.st = 'orbit'; t.gather = undefined; t.roll = undefined; take(t.p, t.orb); }
    for (const b of this.bunnies) if (b.st === 'idle') { b.st = 'orbit'; take(b.p, b.orb); }
  }
  crush() { for (const t of this.trash) if (t.st === 'orbit') t.st = 'gone'; for (const b of this.bunnies) if (b.st === 'orbit') b.st = 'gone'; }
  /** flood front moving along +x */
  flood(front: (z: number) => number, on?: (s: Stain) => void) {
    for (const s of this.stains) if (s.hp > 0 && s.p.x < front(s.p.z)) { s.hp = 0; s.goal = 0; on?.(s); }
  }

  sync() {
    const n: Record<string, number> = {};
    for (const k in this.im) n[k] = 0;
    const put = (k: string, m: THREE.Matrix4) => { const im = this.im[k]; if (n[k] < im.instanceMatrix.count) im.setMatrixAt(n[k]++, m); };
    for (const t of this.trash) if (t.st !== 'gone') put(t.kind, this.m.compose(t.p, t.q, this.S.setScalar(t.s * (t.st === 'fly' ? 1 - 0.30 * clamp((t.t - (t.gather?.t ?? 0)) / t.d) : 1))));
    for (const b of this.bunnies) if (b.st !== 'gone') {
      const h = Math.sin(clamp(b.t) * Math.PI), mv = b.v.lengthSq() > 0.01 ? 1 : 0.35, sq = 1 + (h - 0.35) * 0.32 * mv;
      this.m.compose(new THREE.Vector3(b.p.x, b.p.y + (b.st === 'idle' ? 0.13 * b.s * sq * 0.9 + h * 0.2 * mv : 0), b.p.z), this.q.setFromEuler(this.e.set(0, b.yaw, 0)), this.S.set(b.s / Math.sqrt(sq), b.s * sq, b.s / Math.sqrt(sq)));
      put('t_dust', this.m);
    }
    const cc = new THREE.Color();
    for (const d of this.piles) if (d.st !== 'broken') d.pcs.forEach((q, i) => {
      const k = DISH[q.type], im = this.im[k];
      if (n[k] >= im.instanceMatrix.count) return;
      q.i = n[k];
      if (d.wob > 0 && d.st === 'dirty') { this.m.makeTranslation(Math.sin(d.wob * 30 + i) * 0.012 * d.wob * (i / 4), 0, Math.cos(d.wob * 27 + i) * 0.012 * d.wob * (i / 4)).multiply(q.cur); put(k, this.m); } else put(k, q.cur);
      const dirt = d.st === 'clean' ? 1 - q.k : 0.35 + 0.65 * clamp(d.hp / d.max);
      const v = (i * 37) % 3;
      cc.setRGB(1, 1, 1).lerp(DIRTY[v], dirt);
      im.instanceColor!.setXYZ(q.i, cc.r, cc.g, cc.b);
    });
    for (const k in this.im) { const im = this.im[k]; im.count = n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    this.stains.forEach((s, i) => { this.stainMesh.setMatrixAt(i, this.m.compose(new THREE.Vector3(s.p.x, 0.006 + i * 0.0002, s.p.z), this.q.identity(), this.S.setScalar(s.r))); this.sA.setXY(i, ((s.i * 0.37) % 1) + 0.05, s.amt); });
    this.stainMesh.count = this.stains.length;
    this.stainMesh.instanceMatrix.needsUpdate = true; this.sA.needsUpdate = true;
  }
}

const DIRTY = [new THREE.Color(0.80, 0.66, 0.42), new THREE.Color(0.86, 0.58, 0.44), new THREE.Color(0.70, 0.70, 0.48)];
const pa = new THREE.Vector3(), pb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), sa = new THREE.Vector3(), sb = new THREE.Vector3();
export function lerpM(a: THREE.Matrix4, b: THREE.Matrix4, k: number, out: THREE.Matrix4) {
  a.decompose(pa, qa, sa); b.decompose(pb, qb, sb);
  return out.compose(pa.lerp(pb, k), qa.slerp(qb, clamp(k)), sa.lerp(sb, k));
}
