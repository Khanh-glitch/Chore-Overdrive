import * as THREE from 'three';
import type { Foley } from '../core/audio';
import { clamp, damp, DEG, ease, inv, lerp, Rng, rand, TAU, wrapAng } from '../core/math';
import { ball, box, build, lathe, Part, tube, type V3 } from '../gfx/geo';
import { atlas, CELL } from '../gfx/textures';
import { caster, charMat, G, LAYER_DYN, lineMat, NOISE } from '../gfx/toon';
import { PAL, SP, type Vfx } from '../gfx/vfx';
import { type Brain, CK, type CKind, type Critter, MODEL, SPLAT, think, weigh } from './critters';
import { BIN, blocked, collide, type Room, SINK } from './room';

export type Cat3 = 'litter' | 'stain' | 'dish';
export const ZONES = ['GÓC SOFA', 'GÓC GAME', 'GÓC BẾP', 'GÓC CỬA'] as const;
const RECT: [number, number, number, number][] = [[-4.85, -2.35, -2.9, 3.1], [-2.2, 1.55, -3.1, 3.1], [1.7, 6.0, -2.95, -0.55], [1.7, 6.0, -0.45, 3.1]];
export const zoneOf = (x: number, z: number) => (x < -2.28 ? 0 : x < 1.62 ? 1 : z < -0.5 ? 2 : 3);

const V = () => new THREE.Vector3();
const M = new THREE.Matrix4(), S = V(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0), q0 = new THREE.Quaternion(), t0 = V(), e0 = new THREE.Euler();

/** Toon InstancedMesh with its outline twin. */
export class Inst {
  m: THREE.InstancedMesh;
  l: THREE.InstancedMesh;
  free: number[] = [];
  private on: Uint8Array;
  constructor(parent: THREE.Object3D, parts: Part[], public n: number, px = 2.2, tint = false) {
    const g = build(parts);
    this.m = new THREE.InstancedMesh(g, charMat({ map: atlas(), rim: 0.9 }), n);
    this.l = new THREE.InstancedMesh(g, lineMat({ px }), n);
    this.l.instanceMatrix = this.m.instanceMatrix;
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (tint) for (let i = 0; i < n; i++) this.m.setColorAt(i, new THREE.Color(1, 1, 1));
    this.m.frustumCulled = this.l.frustumCulled = false;
    for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, Z0); this.free.push(n - 1 - i); }
    this.on = new Uint8Array(n); this.m.count = this.l.count = 0;
    parent.add(this.m, this.l);
    caster(this.m, LAYER_DYN);
  }
  /** The draw range follows the highest living instance. */
  private live(i: number, v: 0 | 1) { this.on[i] = v; let c = this.m.count; if (v) c = Math.max(c, i + 1); else while (c > 0 && !this.on[c - 1]) c--; this.m.count = this.l.count = c; }
  set(i: number, p: THREE.Vector3, q: THREE.Quaternion, s: number, sy = s) { if (!this.on[i]) this.live(i, 1); this.m.setMatrixAt(i, M.compose(p, q, S.set(s, sy, s))); this.m.instanceMatrix.needsUpdate = true; }
  hide(i: number) { if (this.on[i]) this.live(i, 0); this.m.setMatrixAt(i, Z0); this.m.instanceMatrix.needsUpdate = true; }
  tint(i: number, r: number, g: number, b: number) { this.m.setColorAt(i, new THREE.Color().setRGB(r, g, b)); this.m.instanceColor!.needsUpdate = true; }
}

const KINDS = ['paper', 'can', 'snack', 'noodle', 'sock', 'shirt', 'pizza', 'tea', 'shard'] as const;
export type Kind = (typeof KINDS)[number];

const MODELS: Record<Kind, () => Part[]> = {
  paper: () => { const g = Part.from(new THREE.IcosahedronGeometry(0.1, 1)); const r = new Rng(3), m = new Map<string, number>(); for (let i = 0; i < g.p.length; i += 3) { const k = [0, 1, 2].map((q) => g.p[i + q].toFixed(3)).join(); if (!m.has(k)) m.set(k, r.range(0.72, 1.2)); const s = m.get(k)!; for (let q = 0; q < 3; q++) g.p[i + q] *= s; } return [g.smooth().crease(12).at(0, 0.085, 0).paint(0xfffaf0, 0xb9b0d2)]; },
  can: () => [lathe([[0, 0], [0.05, 0], [0.062, 0.014], [0.062, 0.168], [0.05, 0.186], [0.044, 0.18], [0, 0.18]], 18, 30).paint(0xffffff).cell(CELL.can)],
  snack: () => { const p = Part.grid(14, 16, (u, v) => { const x = (u - 0.5) * 0.27, z = (v - 0.5) * 0.36, e = Math.max(0, Math.sin(Math.PI * u) * Math.sin(Math.PI * v)) ** 0.45; return [x * (1 - 0.06 * Math.sin(v * 9)), 0.012 + e * 0.085, -z]; }), b = p.clone(); for (let i = 1; i < b.p.length; i += 3) b.p[i] = 0.008; b.flip().smooth(); return [p.paint(0xffffff).cell(CELL.snack).folds(0.22, [26, 10, 22]), b.paint(0xe0a92a)]; },
  noodle: () => [lathe([[0, 0], [0.062, 0], [0.088, 0.148], [0.096, 0.152], [0.092, 0.162], [0.08, 0.15], [0, 0.128]], 20, 34).paint(0xffffff).cell(CELL.noodle), ball(0.074, 0.022, 0.074, 14, 6).at(0, 0.14, 0).paint(0xffd56b, 0xd8903a), tube([[0.02, 0.15, 0.03], [0.07, 0.19, 0.06], [0.11, 0.1, 0.08], [0.115, 0.02, 0.1]], [0.008, 0.008, 0.008, 0.007], { seg: 6 }).paint(0xffe08a, 0xd8903a)],
  sock: () => [tube([[0, 0.045, -0.16], [0, 0.046, -0.05], [0, 0.046, 0.05], [0.06, 0.044, 0.1], [0.13, 0.04, 0.1]], [[0.048, 0.034], [0.046, 0.036], [0.05, 0.04], [0.048, 0.038], [0.04, 0.03]], { seg: 12, rings: 18, ref: [0, 1, 0] }).paint(0xffffff).cell(CELL.sock)],
  shirt: () => { const g = ball(0.21, 0.085, 0.17, 26, 14); for (let i = 0; i < g.p.length; i += 3) { const [x, y, z] = [g.p[i], g.p[i + 1], g.p[i + 2]], k = 1 + 0.2 * Math.sin(x * 31 + z * 11) + 0.14 * Math.sin(z * 37 - x * 9); g.p[i] = x * k; g.p[i + 1] = Math.max(0, (y + 0.05) * (1 + 0.5 * Math.sin(x * 21) * Math.sin(z * 24))); g.p[i + 2] = z * k; } return [g.smooth().folds(0.3, [26, 20, 28]).paint(0xffffff, [0.62, 0.52, 0.7]), tube([[0.12, 0.04, 0.06], [0.24, 0.05, 0.12], [0.3, 0.03, 0.16]], [[0.05, 0.024], [0.055, 0.022], [0.06, 0.014]], { seg: 10, ref: [0, 1, 0] }).paint(0xffffff, [0.62, 0.52, 0.7])]; },
  pizza: () => [box(0.48, 0.05, 0.48, 0.008, 1).at(0, 0.03, 0).paint(0xe9d9b8), box(0.48, 0.022, 0.48, 0.006, 1).at(0, 0.011, 0.24).rot(-16, 0, 0).at(0, 0.055, -0.24).paint(0xffffff).cell(CELL.pizza), tube([[0.12, 0.066, 0.12], [0.24, 0.066, 0.29]], [[0.012, 0.008], [0.09, 0.01]], { seg: 6, ref: [0, 1, 0], a: 'flat', b: 'flat' }).paint(0xffc542, 0xd8802a)],
  tea: () => [lathe([[0, 0], [0.05, 0], [0.07, 0.17], [0.078, 0.172], [0.078, 0.18], [0.07, 0.186]], 18, 34).paint(0xffffff).cell(CELL.tea), ball(0.07, 0.05, 0.07, 14, 8).at(0, 0.184, 0).paint(0xf5ead8, 0xc4a5a0), tube([[0.0, 0.1, 0], [0.03, 0.34, 0.012]], [0.0105, 0.0105], { seg: 8 }).paint(0xe0263a)],
  shard: () => [tube([[-0.06, 0.012, 0], [0.0, 0.02, 0.02], [0.07, 0.012, -0.01]], [[0.012, 0.005], [0.05, 0.007], [0.01, 0.005]], { seg: 5, rings: 4, ref: [0, 1, 0], e: 1.3 }).crease(20).paint(0xf4f7ff, 0x9fb0d6), tube([[0.07, 0.012, 0.07], [0.11, 0.02, 0.1], [0.16, 0.012, 0.09]], [[0.008, 0.005], [0.03, 0.007], [0.008, 0.005]], { seg: 5, rings: 4, ref: [0, 1, 0], e: 1.3 }).crease(20).paint(0x4b74cf, 0x2a3f8c)],
};
const CAP: Record<Kind, number> = { paper: 72, can: 60, snack: 44, noodle: 38, sock: 44, shirt: 42, pizza: 18, tea: 28, shard: 24 };
const BAG: Kind[] = ['paper', 'paper', 'paper', 'can', 'can', 'snack', 'snack', 'noodle', 'noodle', 'sock', 'shirt', 'tea', 'tea', 'pizza'];
const SHIRTS: V3[] = [[0.36, 0.62, 0.95], [1, 0.56, 0.62], [0.62, 0.84, 0.5], [1, 0.82, 0.4], [0.8, 0.66, 0.95]];

const bunnyParts = () => {
  const g = ball(0.155, 0.145, 0.155, 28, 20), r = new Rng(9), m = new Map<string, number>();
  for (let i = 0; i < g.p.length; i += 3) { const k = [0, 1, 2].map((q) => g.p[i + q].toFixed(4)).join(); if (!m.has(k)) m.set(k, r.range(0.93, 1.2)); const s = g.p[i + 2] > 0.1 ? 1 : m.get(k)!; for (let q = 0; q < 3; q++) g.p[i + q] *= s; }
  const C = 0x8d7f92, CS = 0x54486a, o: Part[] = [g.smooth().paint(C, CS).proxy([0, 0, 0], [0.16, 0.16, 0.16], 0.72)];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, d: V3 = [Math.sin(a) * 0.8, 0.75 + 0.3 * Math.cos(i * 3), Math.cos(a) * 0.5 - 0.35]; o.push(tube([[d[0] * 0.1, d[1] * 0.1, d[2] * 0.1], [d[0] * 0.17, d[1] * 0.17, d[2] * 0.17], [d[0] * 0.23, d[1] * 0.22, d[2] * 0.24]], [0.032, 0.024, 0.002], { seg: 6 }).paint(C, CS).proxy([0, 0, 0], [0.2, 0.2, 0.2], 0.7)); }
  for (const s of [1, -1]) {
    o.push(ball(0.042, 0.052, 0.02, 14, 10).at(s * 0.056, 0.028, 0.14).paint(0xffffff, 0xd8d0ea, { line: 0.6 }), ball(0.017, 0.024, 0.01, 10, 8).at(s * 0.046, 0.022, 0.158).paint(0x160d1b, 0x160d1b, { line: 0 }));
    o.push(box(0.085, 0.02, 0.016, 0.006, 1).rot(0, 0, s * 22).at(s * 0.058, 0.082, 0.15).paint(0x160d1b, 0x160d1b, { line: 0 }));
  }
  o.push(box(0.06, 0.014, 0.01, 0.004, 1).at(0, -0.045, 0.15).paint(0x160d1b, 0x160d1b, { line: 0 }));
  return o.map((p) => p.at(0, 0.145, 0));
};

export interface Item { k: Kind; i: number; p: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; v: THREE.Vector3; s: number; st: 'idle' | 'fly' | 'orbit' | 'drop' | 'kick'; t: number; T: number; a: THREE.Vector3; dir: THREE.Vector3; off: number }
export interface Stain { i: number; x: number; z: number; r: number; k: number; hp: number; clean: number; seed: number; done: boolean }
interface Dish { inst: Inst; i: number; dirty: THREE.Vector3; dq: THREE.Quaternion; clean: THREE.Vector3; cq: THREE.Quaternion; p: THREE.Vector3; q: THREE.Quaternion; st: 0 | 1 | 2; t: number }
interface Bowl { i: number; p: THREE.Vector3; alive: boolean; wob: number }

export interface Cleaned { cat: Cat3; w: number; p: THREE.Vector3; big?: boolean; kind?: Kind; foe?: CKind; stole?: boolean }
export const WEIGHT = { litter: 1, stain: 1.7, dish: 0.62 };
const sw = (s: { k: number }) => (s.k === 4 ? 0.45 : WEIGHT.stain);
export interface MessMod { litter: number; stain: number; bunny: number; dish: number; big?: number; roach?: number; sock?: number; mosq?: number; boss?: CKind | null; hp?: number; tough?: number; bag?: Kind[]; grav?: number }

export class Mess {
  group = new THREE.Group();
  items: Item[] = [];
  /** every living pest, bosses included */
  bunnies: Critter[] = [];
  stains: Stain[] = [];
  dishes: Dish[] = [];
  bowls: Bowl[] = [];
  /** vacuum ultimate drives this */
  orbit: { c: THREE.Vector3; k: number; r: number; spin: number; s: number } | null = null;
  total = 1;
  zoneTotal = [1, 1, 1, 1];
  onClean: (c: Cleaned) => void = () => {};
  onBump: (b: Critter) => void = () => {};
  onSlam: (x: number, z: number, r: number, b: Critter) => void = () => {};
  onMark: Brain['mark'] = () => {};
  onSteal: (b: Critter) => void = () => {};
  onStink: () => void = () => {};
  onWipe: (s: Stain) => void = () => {};
  grav = 1;
  /** weight removed off-screen by an ultimate, waiting to be paid out */
  bulk = 0;
  private hpK = 1;
  private tough = 0;
  private C = {} as Record<CKind, Inst>;
  private brain: Brain;
  private I = {} as Record<Kind, Inst>;
  private R: Inst;
  private stainMesh: THREE.InstancedMesh;
  private sa: THREE.InstancedBufferAttribute;
  private plates: Inst;
  private bowlsD: Inst;
  private cups: Inst;
  private rng = new Rng();

  constructor(scene: THREE.Scene, private room: Room, private fx: Vfx, private snd: Foley) {
    scene.add(this.group);
    for (const k of KINDS) this.I[k] = new Inst(this.group, MODELS[k](), CAP[k], 2.2, k === 'shirt');
    this.C.bunny = new Inst(this.group, bunnyParts(), CK.bunny.cap, CK.bunny.px, true);
    for (const k in MODEL) { const q = k as Exclude<CKind, 'bunny'>; this.C[q] = new Inst(this.group, MODEL[q](), CK[q].cap, CK[q].px, true); }
    this.brain = {
      hero: V(), danger: 0, grav: 1, live: false, fx, snd, bump: (b) => this.onBump(b), slam: (x, z, r, b) => this.onSlam(x, z, r, b), mark: (o) => this.onMark(o), steal: (b) => this.onSteal(b), stink: () => this.onStink(),
      spawn: (k, x, z) => { this.spawn(k, x, z); }, toss: (k, ...a) => this.toss(k, ...a), count: (k) => this.bunnies.reduce((n, b) => n + (b.kind === k ? 1 : 0), 0),
    };
    this.R = new Inst(this.group, [lathe([[0, 0], [0.05, 0], [0.052, 0.014], [0.09, 0.05], [0.112, 0.1], [0.105, 0.1], [0.08, 0.05], [0, 0.03]], 24, 40).paint(0xffffff).cell(CELL.rooster)], 8, 2.1);
    this.plates = new Inst(this.group, [lathe([[0, 0], [0.075, 0], [0.08, 0.008], [0.155, 0.028], [0.155, 0.035], [0.082, 0.016], [0, 0.014]], 28, 28).paint(0xffffff, [0.66, 0.68, 0.9]), lathe([[0.112, 0.0265], [0.124, 0.0305], [0.124, 0.0325], [0.112, 0.0285]], 28, 0).paint(0x3f6fd0, 0x2a3f8c, { line: 0 })], 20, 1.9, true);
    this.bowlsD = new Inst(this.group, [lathe([[0, 0], [0.045, 0], [0.047, 0.012], [0.086, 0.045], [0.104, 0.088], [0.098, 0.088], [0.076, 0.045], [0, 0.028]], 22, 40).paint(0xffffff, [0.66, 0.68, 0.9]), lathe([[0.0985, 0.066], [0.1025, 0.077], [0.1045, 0.077], [0.1, 0.066]], 22, 0).paint(0xe0483a, 0x8f1530, { line: 0 })], 18, 1.9, true);
    this.cups = new Inst(this.group, [lathe([[0, 0], [0.042, 0], [0.052, 0.09], [0.046, 0.09], [0.038, 0.012], [0, 0.012]], 18, 40).paint(0xffffff, [0.66, 0.68, 0.9]), tube([[0.05, 0.07, 0], [0.085, 0.06, 0], [0.08, 0.03, 0], [0.046, 0.022, 0]], [0.0085, 0.0085, 0.0085, 0.0085], { seg: 8, rings: 10 }).paint(0x2fa35b)], 12, 1.9, true);

    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), N = 48;
    this.sa = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    pg.setAttribute('aI', this.sa);
    this.stainMesh = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uInk: G.uInk, uMono: G.uMono, uDark: G.uDark },
      vertexShader: `attribute vec4 aI; varying vec2 vU; varying vec4 vI; void main(){ vU=position.xz; vI=aI; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `${NOISE} varying vec2 vU; varying vec4 vI; uniform float uInk,uMono,uDark;
      void main(){ float s=vI.x, k=vI.y, cl=vI.z; vec2 u=vU; float a=atan(u.y,u.x), r=length(u), d;
        vec3 c1,c2,c3;
        if(k<.5){c1=vec3(.45,.24,.12);c2=vec3(.29,.13,.09);c3=vec3(.86,.60,.38);} else if(k<1.5){c1=vec3(.55,.70,.20);c2=vec3(.29,.43,.16);c3=vec3(.86,.96,.52);} else if(k<2.5){c1=vec3(.80,.20,.13);c2=vec3(.50,.08,.13);c3=vec3(1.,.56,.42);} else if(k<3.5){c1=vec3(.40,.70,.92);c2=vec3(.18,.42,.70);c3=vec3(.90,.98,1.);} else {c1=vec3(.36,.29,.27);c2=vec3(.23,.17,.19);c3=vec3(.55,.46,.42);}
        if(k<3.5){ float n=vn2(vec2(cos(a),sin(a))*1.7+s*13.)*.34+vn2(vec2(cos(a),sin(a))*4.2+s*31.)*.17; d=.42+n-r;
          for(int i=0;i<5;i++){ float q=float(i)+s*7.; vec2 o=vec2(cos(q*2.4),sin(q*2.4))*(.70+.18*h11(q)); d=max(d,.05+.075*h11(q+3.)-length(u-o)); } }
        else { d=.30-length((u-vec2(0.,.18))*vec2(.9,1.15)); for(int i=0;i<4;i++){ float x=(float(i)-1.5)*.32; d=max(d,.135-length(u-vec2(x,-.36-.16*cos(x*2.4)))); } }
        float e=vn2(u*4.+s*9.)*.7+vn2(u*11.+s)*.3; d-=cl*.55; if(d<0.||e<cl*1.1-.08) discard;
        vec3 c=d<.045?c2:c1; float g=vn2(u*2.6+s*5.); if(k<3.5&&d>.10&&g>.60) c=mix(c1,c2,.5); if(k<3.5&&length((u-vec2(-.13,-.15))*vec2(1.,2.2))<.10*(1.-cl)) c=c3;
        if(uInk>.5) c=vec3(0.); else if(uMono>.5) c=vec3(dot(c,vec3(.3,.59,.11)));
        gl_FragColor=vec4(c*(1.-uDark*.85),1.); }`,
    }), N);
    for (let i = 0; i < N; i++) this.stainMesh.setMatrixAt(i, Z0);
    this.stainMesh.frustumCulled = false; this.stainMesh.renderOrder = 1;
    this.group.add(this.stainMesh);
    this.buildDishes();
  }

  /* ---------------------------------------------------------------- setup */

  private buildDishes() {
    const r = new Rng(17);
    const seq: [Inst, number][] = [];
    for (let i = 0; i < 18; i++) seq.push([this.plates, i]);
    for (let i = 0; i < 16; i++) seq.push([this.bowlsD, i]);
    for (let i = 0; i < 8; i++) seq.push([this.cups, i]);
    r.shuffle(seq);
    const N = seq.length;
    seq.forEach(([inst, i], n) => {
      // leaning tower over the sink
      const h = n / N, rad = lerp(0.5, 0.1, h ** 1.2), a = n * 2.399;
      const dirty = V().set(SINK.x + Math.cos(a) * rad * 1.15 + Math.sin(h * 5) * 0.07, 0.9 + h * 0.98 + (inst === this.cups ? 0.02 : 0), SINK.z + 0.02 + Math.sin(a) * rad * 0.42);
      const dq = new THREE.Quaternion().setFromEuler(e0.set(r.range(-0.42, 0.42), r.range(0, TAU), r.range(-0.42, 0.42)));
      const clean = V(), cq = new THREE.Quaternion();
      if (inst === this.plates) clean.set(2.68 + Math.floor(i / 9) * 0.35, 0.895 + (i % 9) * 0.0205, -3.66);
      else if (inst === this.bowlsD) { clean.set(3.35 + (i >= 8 ? 1.16 : 0), 0.895 + (i % 8) * 0.036, -3.62); }
      else { clean.set(4.42 + (i % 4) * 0.0 + (i % 2) * 0.12 - 0.02, 0.985 + Math.floor(i / 4) * 0.098, -3.86 + (Math.floor(i / 2) % 2) * 0.13 + 0.42); cq.setFromEuler(e0.set(Math.PI, i * 0.5, 0)); clean.x = 4.76 - (i % 2) * 0.125; }
      this.dishes.push({ inst, i, dirty, dq, clean, cq, p: V(), q: new THREE.Quaternion(), st: 0, t: 0 });
    });
  }

  reset(seed: number, m: MessMod, bowls: V3[]) {
    const r = (this.rng = new Rng(seed));
    for (const it of this.items) this.I[it.k].hide(it.i);
    this.items = []; for (const k of KINDS) this.I[k].free = Array.from({ length: CAP[k] }, (_, i) => CAP[k] - 1 - i);
    for (const b of this.bunnies) this.C[b.kind].hide(b.i);
    this.bunnies = []; for (const k in this.C) { const q = this.C[k as CKind]; q.free = Array.from({ length: q.n }, (_, i) => q.n - 1 - i); }
    for (const s of this.stains) this.stainMesh.setMatrixAt(s.i, Z0);
    this.stainMesh.instanceMatrix.needsUpdate = true;
    this.stains = []; this.orbit = null; this.bulk = 0; this.grav = m.grav ?? 1; this.hpK = m.hp ?? 1; this.tough = m.tough ?? 0;

    const bag = m.bag ?? BAG;
    for (let z = 0; z < 4; z++) {
      const L = Math.round([15, 17, 11, 13][z] * m.litter), T = Math.round([4, 5, 4, 4][z] * m.stain), B = Math.round([3, 3, 2, 2][z] * m.bunny);
      for (let i = 0; i < L; i++) { const [x, zz] = this.spot(z, 0.16); this.litter(r.pick(bag), x, zz); }
      for (let i = 0; i < T; i++) { const [x, zz] = this.spot(z, 0.25); this.stain(x, zz, r.range(0.3, 0.52), r.int(0, 2)); }
      for (let i = 0; i < B; i++) { const [x, zz] = this.spot(z, 0.3); this.spawn('bunny', x, zz); }
    }
    for (let i = 0; i < (m.big ?? 1); i++) { const [x, z] = this.spot(1 + (i % 3), 0.6); this.spawn('bunny', x, z, true); }
    for (const [k, n] of [['roach', m.roach], ['sock', m.sock], ['mosq', m.mosq]] as const) for (let i = 0; i < (n ?? 0); i++) { const [x, z] = this.spot(r.int(0, 3), 0.3); this.spawn(k, x, z); }
    if (m.boss) this.spawn(m.boss, 0.6, -1.6);
    const N = Math.min(this.dishes.length, Math.round(m.dish));
    this.dishes.forEach((d, n) => { const dirty = n < N; d.st = dirty ? 0 : 2; d.t = 0; d.p.copy(dirty ? d.dirty : d.clean); d.q.copy(dirty ? d.dq : d.cq); d.inst.set(d.i, d.p, d.q, 1); if (dirty) d.inst.tint(d.i, 0.8, 0.68, 0.5); else d.inst.tint(d.i, 1, 1, 1); });
    for (let i = 0; i < this.R.n; i++) this.R.hide(i);
    this.bowls = bowls.slice(0, this.R.n).map((p, i) => ({ i, p: V().set(...p), alive: true, wob: 0 }));
    this.R.free = []; for (const b of this.bowls) this.R.set(b.i, b.p, q0.identity(), 1);
    const t = this.tally(); this.total = t.all; this.zoneTotal = t.zones.map((q) => Math.max(1, q));
  }

  /** Another helping, delivered through the ceiling. Returns how much weight arrived. */
  rainDown(m: MessMod, k: number) {
    const r = this.rng, bag = m.bag ?? BAG, was = this.tally().all;
    for (let z = 0; z < 4; z++) {
      const L = Math.round([15, 17, 11, 13][z] * m.litter * k), T = Math.round([4, 5, 4, 4][z] * m.stain * k * 0.7), B = Math.round([3, 3, 2, 2][z] * m.bunny * k);
      for (let i = 0; i < L; i++) { const [x, zz] = this.spot(z, 0.16); this.litter(r.pick(bag), x, zz, r.range(2.4, 10)); }
      for (let i = 0; i < T; i++) { const [x, zz] = this.spot(z, 0.25); this.stain(x, zz, r.range(0.3, 0.5), r.int(0, 2)); }
      for (let i = 0; i < B; i++) { const [x, zz] = this.spot(z, 0.3), b = this.spawn('bunny', x, zz); if (b) b.p.y = r.range(3, 8); }
    }
    for (const [q, n] of [['roach', m.roach], ['sock', m.sock], ['mosq', m.mosq]] as const) for (let i = 0; i < Math.round((n ?? 0) * k); i++) { const [x, z] = this.spot(r.int(0, 3), 0.3); this.spawn(q, x, z); }
    return this.tally().all - was;
  }

  private spot(z: number, rad: number): [number, number] {
    const [x0, x1, z0, z1] = RECT[z], r = this.rng;
    for (let i = 0; i < 40; i++) { const x = r.range(x0, x1), y = r.range(z0, z1); if (!blocked(x, y, rad)) return [x, y]; }
    return [(x0 + x1) / 2, z1 - 0.4];
  }

  litter(k: Kind, x: number, z: number, drop = 0) {
    const I = this.I[k], i = I.free.pop();
    if (i == null) return null;
    const r = this.rng, q = new THREE.Quaternion().setFromEuler(e0.set(k === 'can' && r.next() > 0.35 ? Math.PI / 2 : k === 'tea' && r.next() > 0.4 ? 1.45 : k === 'noodle' && r.next() > 0.6 ? 1.5 : 0, r.range(0, TAU), 0, 'YXZ'));
    const lay = Math.abs(e0.x) > 1, s = r.range(1.05, 1.3) * (k === 'pizza' ? 0.95 : 1.05);
    const it: Item = { k, i, p: V().set(x, (lay ? 0.075 : 0.004) * s + drop, z), q, w: V().set(r.range(-6, 6), r.range(-5, 5), r.range(-6, 6)), v: V(), s, st: drop ? 'drop' : 'idle', t: 0, T: 1, a: V(), dir: V(), off: r.next() };
    if (k === 'shirt') I.tint(i, ...r.pick(SHIRTS));
    I.set(i, it.p, q, s);
    this.items.push(it);
    return it;
  }
  stain(x: number, z: number, r: number, k: number) {
    const used = new Set(this.stains.map((s) => s.i)); let i = 0; while (used.has(i)) i++;
    if (i >= 48) return;
    const s: Stain = { i, x, z, r, k, hp: 1, clean: 0, seed: this.rng.next() * 10, done: false };
    this.stains.push(s);
    this.stainMesh.setMatrixAt(i, M.compose(t0.set(x, 0.021 + i * 0.0002, z), q0.setFromEuler(e0.set(0, k === 4 ? this.rng.range(-0.4, 0.4) - Math.PI / 2 : this.rng.range(0, TAU), 0)), S.set(r, 1, r)));
    this.stainMesh.instanceMatrix.needsUpdate = true;
    this.sa.setXYZW(i, s.seed, k, 0, 0); this.sa.needsUpdate = true;
  }
  spawn(kind: CKind, x: number, z: number, big = false) {
    const I = this.C[kind], i = I.free.pop();
    if (i == null) return null;
    const c = CK[kind], r = this.rng, hp = c.boss ? Math.round(c.hp * this.hpK) : big ? Math.round(5 * this.hpK) : c.hp + this.tough, mad = big || c.boss || r.next() > 0.62;
    const b: Critter = { kind, i, p: V().set(x, kind === 'mosq' ? 1.2 : 0, z), v: V(), yaw: r.range(0, TAU), hop: r.range(0, 1), hp, max: hp, big: big || c.boss, boss: c.boss, mad, st: 'live', t: r.range(0, 4), a: V(), dir: V(), off: r.next(), flash: 0, zone: zoneOf(x, z), mode: 0, mt: c.boss ? 1.6 : r.range(0.5, 1.8), k: 0, T: 1, tx: 0, tz: 0, n: 0, sq: 1, pitch: 0 };
    this.bunnies.push(b);
    if (kind === 'bunny') { if (big) I.tint(i, 0.92, 0.62, 0.86); else if (mad) I.tint(i, 1.12, 0.86, 0.86); else I.tint(i, 1, 1, 1); } else I.tint(i, 1, 1, 1);
    return b;
  }
  toss(k: Kind, x: number, y: number, z: number, vx: number, vy: number, vz: number) { const it = this.litter(k, x, z, y); if (it) { it.st = 'kick'; it.v.set(vx, vy, vz); } }
  boss() { return this.bunnies.find((b) => b.boss) ?? null; }
  /** Clear pests out of a close-up. */
  shoo(x: number, z: number, r: number) { for (const b of [...this.bunnies]) if (Math.hypot(b.p.x - x, b.p.z - z) < r) { this.bunnies.splice(this.bunnies.indexOf(b), 1); this.C[b.kind].hide(b.i); this.C[b.kind].free.push(b.i); } }
  tintFoe(b: Critter, r: number, g: number, l: number) { this.C[b.kind].tint(b.i, r, g, l); }

  /* ---------------------------------------------------------------- queries */

  tally() {
    const z = [0, 0, 0, 0]; let litter = 0, stain = 0, dish = 0, nL = 0, nS = 0, nD = 0;
    for (const i of this.items) if (i.st !== 'fly') { litter += WEIGHT.litter; nL++; z[zoneOf(i.p.x, i.p.z)] += WEIGHT.litter; }
    for (const b of this.bunnies) { const w = weigh(b); litter += w; nL++; z[b.zone] += w; }
    for (const s of this.stains) if (!s.done) { const w = sw(s); stain += w; nS++; z[zoneOf(s.x, s.z)] += w; }
    for (const d of this.dishes) if (d.st === 0) { dish += WEIGHT.dish; nD++; z[2] += WEIGHT.dish; }
    return { litter, stain, dish, nL, nS, nD, all: litter + stain + dish, zones: z };
  }
  /** Nearest thing worth hitting, for the attack magnetism. */
  target(p: THREE.Vector3, yaw: number, r: number) {
    let best: THREE.Vector3 | null = null, bs = 1e9;
    const test = (x: number, z: number, w: number) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > r) return; const a = Math.abs(wrapAng(Math.atan2(dx, dz) - yaw)); if (a > 1.9) return; const s = d * w + a * 0.7; if (s < bs) { bs = s; best = V().set(x, 0, z); } };
    for (const i of this.items) if (i.st === 'idle') test(i.p.x, i.p.z, 1);
    for (const b of this.bunnies) test(b.p.x, b.p.z, 0.72);
    for (const s of this.stains) if (!s.done) test(s.x, s.z, 1.25);
    return best as THREE.Vector3 | null;
  }

  /* ---------------------------------------------------------------- actions */

  private toBin(it: Item) {
    it.st = 'fly'; it.t = 0; it.a.copy(it.p); const d = it.p.distanceTo(BIN);
    it.T = 0.42 + d * 0.055; it.dir.set(0, 0.95 + d * 0.2, 0);
    this.onClean({ cat: 'litter', w: WEIGHT.litter, p: it.p.clone(), kind: it.k });
  }
  /** Broom arc. Returns what got hit so the game can scale hitstop. */
  strike(p: THREE.Vector3, yaw: number, r: number, half: number, dmg: number, scrub: number, kick = 1) {
    const out: THREE.Vector3[] = []; let boss: THREE.Vector3 | null = null, foes = 0;
    const inA = (x: number, z: number, pad: number) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < r + pad && (d < 0.5 || Math.abs(wrapAng(Math.atan2(dx, dz) - yaw)) < half); };
    for (const it of this.items) if ((it.st === 'idle' || it.st === 'kick' || it.st === 'drop') && inA(it.p.x, it.p.z, 0.12)) { out.push(it.p.clone()); this.toBin(it); }
    for (const b of [...this.bunnies]) if (inA(b.p.x, b.p.z, b.kind === 'bunny' && b.big ? 0.4 : CK[b.kind].hit)) { out.push(b.p.clone()); foes++; if (this.hurtBunny(b, dmg, p, kick)) boss = b.p.clone(); }
    for (const s of this.stains) if (!s.done && inA(s.x, s.z, 0.1)) { s.hp -= scrub; out.push(V().set(s.x, 0, s.z)); if (s.hp <= 0) this.wipe(s); }
    return { hits: out, boss, foes };
  }
  /** Lightning: jump from target to target, nearest pest first. */
  zap(from: THREE.Vector3, n: number, r: number) {
    const out: THREE.Vector3[] = [], used = new Set<object>(); let p = from;
    for (let i = 0; i < n; i++) {
      let best: { d: number; p: THREE.Vector3; f: () => void; k: object } | null = null;
      const see = (k: object, x: number, y: number, z: number, w: number, f: () => void) => { if (used.has(k)) return; const d = Math.hypot(x - p.x, z - p.z); if (d < r && (!best || d * w < best.d)) best = { d: d * w, p: V().set(x, y, z), f, k }; };
      for (const b of this.bunnies) see(b, b.p.x, b.p.y + 0.25, b.p.z, 0.5, () => { this.hurtBunny(b, 1, p, 0.3); });
      for (const it of this.items) if (it.st === 'idle') see(it, it.p.x, 0.1, it.p.z, 1, () => this.toBin(it));
      for (const s of this.stains) if (!s.done) see(s, s.x, 0.05, s.z, 1.3, () => { s.hp -= 0.6; if (s.hp <= 0) this.wipe(s); });
      const hit = best as { d: number; p: THREE.Vector3; f: () => void; k: object } | null;
      if (!hit) break;
      used.add(hit.k); out.push(hit.p); hit.f(); p = hit.p;
    }
    return out;
  }
  hurtBunny(b: Critter, dmg: number, from: THREE.Vector3, kick = 1) {
    const stunned = b.boss && b.mode === 3; b.hp -= dmg * (stunned ? 1.6 : 1); b.flash = 1;
    const a = Math.atan2(b.p.x - from.x, b.p.z - from.z), f = (b.boss ? 0 : b.big ? 2.2 : 5) * kick;
    if (b.kind === 'bunny' || b.kind === 'sock') b.v.set(Math.sin(a) * f, 2.4, Math.cos(a) * f); else if (!b.boss) { b.p.x += Math.sin(a) * 0.25 * kick; b.p.z += Math.cos(a) * 0.25 * kick; if (b.kind !== 'mosq') collide(b.p, 0.14); }
    if (b.kind === 'pile' && b.hp > 0) this.toss(this.rng.next() > 0.5 ? 'shirt' : 'sock', b.p.x, 0.7, b.p.z, Math.sin(a + rand(-1.4, 1.4)) * 2.4, 3.2, Math.cos(a + rand(-1.4, 1.4)) * 2.4);
    if (b.hp > 0) return false;
    this.kill(b);
    return b.big;
  }
  kill(b: Critter, quiet = false) {
    const k = this.bunnies.indexOf(b); if (k < 0) return;
    this.bunnies.splice(k, 1); this.C[b.kind].hide(b.i); this.C[b.kind].free.push(b.i);
    if (!quiet) {
      t0.set(b.p.x, b.p.y + (b.big ? 0.4 : 0.16), b.p.z); const pal = b.kind === 'sock' ? PAL.stink : b.kind === 'robo' ? PAL.dark : b.kind === 'pile' ? PAL.pink : PAL.soot;
      this.fx.puffs.emit(t0, { n: b.big ? 16 : 5, size: b.big ? 0.42 : 0.2, spread: b.big ? 0.5 : 0.12, vel: b.big ? 3.4 : 1.7, life: b.big ? 0.95 : 0.6, pal });
      if (b.kind === 'roach' || b.kind === 'mosq' || b.kind === 'queen') this.snd.squish(b.boss ? 1.5 : 1); else this.snd.poof(b.big ? 1.4 : 0.8);
      if (b.kind !== 'bunny') { const [s, fill] = SPLAT[b.kind]; this.fx.words.emit(s, { x: b.p.x, y: b.p.y + (b.boss ? 1.3 : 0.55), z: b.p.z }, { h: b.boss ? 0.6 : 0.3, fill, life: b.boss ? 1 : 0.5 }); }
      if (b.kind === 'roach' || b.kind === 'queen') this.fx.sparks.emit(t0, { n: b.boss ? 20 : 6, k: SP.chip, size: 0.04, vel: 2.6, up: 3, g: 10, life: 0.6, c: [[0.6, 0.26, 0.12], [0.75, 0.9, 0.35], [0.4, 0.15, 0.1]] });
      if (b.kind === 'robo') this.fx.sparks.emit(t0, { n: 26, k: SP.streak, size: 0.06, vel: 7, up: 6, life: 0.6, c: [[1.4, 1.2, 0.5], [0.6, 1.2, 1.5]] });
    }
    this.onClean({ cat: 'litter', w: weigh(b), p: b.p.clone(), big: b.big, foe: b.kind, stole: b.kind === 'mosq' && b.n > 0 });
  }
  wipe(s: Stain) {
    if (s.done) return;
    s.done = true; this.snd.squeak(); t0.set(s.x, 0.12, s.z);
    this.fx.glints(t0, 4, 0.3, 0.14); this.fx.bubbles(t0, 5, 0.25);
    this.onClean({ cat: 'stain', w: sw(s), p: V().set(s.x, 0, s.z) }); this.onWipe(s);
  }
  /** Floor-wipe dash contact. */
  slide(p: THREE.Vector3, r: number, scoop: boolean) {
    let n = 0;
    for (const s of this.stains) if (!s.done && Math.hypot(s.x - p.x, s.z - p.z) < r + s.r * 0.7) { this.wipe(s); n++; }
    for (const b of [...this.bunnies]) if (Math.hypot(b.p.x - p.x, b.p.z - p.z) < r + (b.big ? 0.35 : 0.12) && b.p.y < 0.9 && b.flash < 0.2) { this.hurtBunny(b, 1, p); n++; }
    for (const it of this.items) if ((it.st === 'idle' || (scoop && it.st === 'kick')) && Math.hypot(it.p.x - p.x, it.p.z - p.z) < r) {
      if (scoop) { this.toBin(it); n++; } else { const a = Math.atan2(it.p.x - p.x, it.p.z - p.z); it.st = 'kick'; it.v.set(Math.sin(a) * 2.6, 2.4, Math.cos(a) * 2.6); it.t = 0; }
    }
    return n;
  }
  wash(n: number) {
    let k = 0;
    for (let i = this.dishes.length - 1; i >= 0 && k < n; i--) { const d = this.dishes[i]; if (d.st === 0) { this.launch(d); this.onClean({ cat: 'dish', w: WEIGHT.dish, p: d.p.clone() }); k++; } }
    return k;
  }
  private launch(d: Dish) { d.st = 1; d.t = 0; d.inst.tint(d.i, 1, 1, 1); this.fx.bubbles(d.p, 3, 0.1); }
  /** Rooster bowls: the one thing in this flat you must not hit. */
  threaten(p: THREE.Vector3, yaw: number, r: number, half: number) {
    const o: Bowl[] = [];
    for (const b of this.bowls) { if (!b.alive) continue; const dx = b.p.x - p.x, dz = b.p.z - p.z, d = Math.hypot(dx, dz); if (d < r && (half > 3 || Math.abs(wrapAng(Math.atan2(dx, dz) - yaw)) < half)) o.push(b); }
    return o;
  }
  smashBowl(b: Bowl) {
    b.alive = false; this.R.hide(b.i); this.snd.shatter();
    this.fx.sparks.emit(b.p, { n: 14, k: SP.chip, size: 0.05, vel: 3, up: 3.4, g: 11, life: 0.9, c: [[1, 1, 1], [0.35, 0.5, 0.9], [1, 0.4, 0.3]], drag: 0.6 });
    this.fx.words.emit('XOẢNG!', { x: b.p.x, y: b.p.y + 0.6, z: b.p.z }, { h: 0.55, fill: '#ff3b46' });
    for (let i = 0; i < 3; i++) { const a = rand(0, TAU), x = b.p.x + Math.cos(a) * 0.45, z = b.p.z + Math.sin(a) * 0.45; if (!blocked(x, z, 0.1)) this.litter('shard', x, z, 0.3); }
  }

  /* ultimate hooks */
  beginOrbit() {
    for (const i of this.items) { i.st = 'orbit'; i.a.copy(i.p); i.dir.randomDirection(); }
    for (const b of this.bunnies) { if (b.boss) continue; b.st = 'orbit'; b.a.copy(b.p); b.dir.randomDirection(); if (b.dir.z < 0) b.dir.z *= -1; }
  }
  endOrbit() {
    this.orbit = null;
    for (const i of this.items) { this.I[i.k].hide(i.i); this.I[i.k].free.push(i.i); this.bulk += WEIGHT.litter; }
    this.items = [];
    for (const b of [...this.bunnies]) if (!b.boss) this.drown(b);
  }
  /** Removed by a cinematic: no fanfare here, paid out later. */
  private drown(b: Critter) { this.bulk += weigh(b); this.bunnies.splice(this.bunnies.indexOf(b), 1); this.C[b.kind].hide(b.i); this.C[b.kind].free.push(b.i); }
  floodTo(x: number) { let n = 0; for (const s of this.stains) if (!s.done && s.x < x) { s.done = true; n++; this.bulk += sw(s); this.fx.glints(t0.set(s.x, 0.15, s.z), 3, 0.3, 0.16); } for (const b of [...this.bunnies]) if (!b.boss && b.p.x < x) this.drown(b); return n; }
  shakeDishes(k: number) { for (const d of this.dishes) if (d.st === 0) d.inst.set(d.i, t0.copy(d.p).add(S.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(k)), d.q, 1); }
  /** 0 pile, 1 suspended constellation, 2 perfect stacks */
  poseDishes(k: number) {
    this.dishes.forEach((d, n) => {
      const a = n * 2.399, h = n / this.dishes.length, fx = SINK.x + Math.cos(a) * lerp(0.6, 1.9, h), fy = 0.75 + h * 1.75, fz = SINK.z + 0.55 + Math.sin(a) * 0.45;
      if (k <= 1) { d.p.lerpVectors(d.dirty, t0.set(fx, fy, fz), ease.out3(k)); d.q.copy(d.dq).multiply(q0.setFromEuler(e0.set(k * 2.2 * Math.sin(n), k * n, k * 1.4 * Math.cos(n)))); }
      else { const u = clamp((k - 1) * 1.35 - h * 0.35); d.p.lerpVectors(t0.set(fx, fy, fz), d.clean, ease.in3(u)); d.q.slerpQuaternions(q0.copy(d.dq), d.cq, ease.out2(u)); }
      d.inst.set(d.i, d.p, d.q, 1);
    });
  }
  scrubDish(i: number) { const d = this.dishes[i % this.dishes.length]; d.inst.tint(d.i, 1, 1, 1); return d.p; }
  finishDishes() { let n = 0; for (const d of this.dishes) { if (d.st === 0) { n++; this.bulk += WEIGHT.dish; } d.st = 2; d.p.copy(d.clean); d.q.copy(d.cq); d.inst.set(d.i, d.p, d.q, 1); d.inst.tint(d.i, 1, 1, 1); } return n; }

  /* ---------------------------------------------------------------- simulation */

  update(dt: number, hero: THREE.Vector3, active: boolean, danger: number) {
    const O = this.orbit;
    for (let n = this.items.length - 1; n >= 0; n--) {
      const it = this.items[n], I = this.I[it.k];
      if (it.st === 'idle') continue;
      it.t += dt;
      if (it.st === 'fly') {
        const k = Math.min(1, it.t / it.T);
        it.p.lerpVectors(it.a, t0.set(BIN.x, 0.72, BIN.z + 0.05), k); it.p.y += it.dir.y * 4 * k * (1 - k);
        it.q.premultiply(q0.setFromAxisAngle(t0.copy(it.w).normalize(), 15 * dt));
        I.set(it.i, it.p, it.q, it.s * (k > 0.86 ? 1 - (k - 0.86) * 3.5 : 1 + 0.25 * Math.sin(k * Math.PI)));
        if (k >= 1) { this.room.thunk(); this.snd.clank(); this.fx.sparks.emit(it.p, { n: 3, k: SP.streak, size: 0.03, vel: 1.6, up: 2.2, life: 0.2, c: [1.3, 1.2, 0.8] }); I.hide(it.i); I.free.push(it.i); this.items.splice(n, 1); }
      } else if (it.st === 'orbit' && O) {
        const u = clamp((O.k - it.off * 0.55) / 0.45), e = ease.in2(u);
        const dx = it.a.x - O.c.x, dz = it.a.z - O.c.z, R0 = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + e * 5.2 + O.spin * 0.35;
        t0.copy(it.dir).applyAxisAngle(S.set(0.25, 1, 0.1).normalize(), O.spin).multiplyScalar(O.r).add(O.c);
        const y = lerp(it.a.y + Math.sin(O.k * 20 + it.off * 30) * 0.05 * O.k, O.c.y, ease.io2(u)), R = lerp(R0, O.r, e);
        it.p.set(O.c.x + Math.cos(a) * R, y, O.c.z + Math.sin(a) * R); if (u > 0.72) it.p.lerp(t0, (u - 0.72) / 0.28);
        if (dt > 0) it.q.premultiply(q0.setFromAxisAngle(t0.copy(it.w).normalize(), (1 - u) * 9 * dt * O.k + 0.6 * dt));
        I.set(it.i, it.p, it.q, it.s * O.s * lerp(1, 1.25, u));
      } else {
        it.v.y -= 13 * this.grav * dt; it.p.addScaledVector(it.v, dt); collide(it.p, 0.12);
        it.q.premultiply(q0.setFromAxisAngle(t0.copy(it.w).normalize(), 6 * dt));
        if (it.p.y <= 0.02) { it.p.y = 0.02; if (it.v.y < -1.6) { it.v.y *= -0.34; it.v.x *= 0.5; it.v.z *= 0.5; } else { it.st = 'idle'; e0.setFromQuaternion(it.q, 'YXZ'); it.q.setFromEuler(e0.set(it.k === 'can' || it.k === 'tea' ? Math.PI / 2 : 0, e0.y, 0, 'YXZ')); it.p.y = it.k === 'can' || it.k === 'tea' ? 0.075 : 0.004; } }
        I.set(it.i, it.p, it.q, it.s);
      }
    }

    const B = this.brain; B.hero = hero; B.danger = danger; B.grav = this.grav; B.live = active;
    for (const b of [...this.bunnies]) {
      const I = this.C[b.kind], s = CK[b.kind].s * (b.kind === 'bunny' && b.big ? 2.5 : 1); b.flash = Math.max(0, b.flash - dt * 5);
      if (b.st === 'orbit' && O) {
        const u = clamp((O.k - b.off * 0.55) / 0.45), e = ease.in2(u), dx = b.a.x - O.c.x, dz = b.a.z - O.c.z, a = Math.atan2(dz, dx) + e * 5.6 + O.spin * 0.35, R = lerp(Math.hypot(dx, dz), O.r, e);
        t0.copy(b.dir).applyAxisAngle(S.set(0.25, 1, 0.1).normalize(), O.spin).multiplyScalar(O.r).add(O.c);
        b.p.set(O.c.x + Math.cos(a) * R, lerp(b.a.y + O.k * 0.2, O.c.y, ease.io2(u)), O.c.z + Math.sin(a) * R); if (u > 0.72) b.p.lerp(t0, (u - 0.72) / 0.28);
        I.set(b.i, b.p, q0.setFromEuler(e0.set(b.off * 6 + O.k * 5, b.off * 9 + O.k * 7, 0)), s * O.s * 0.95);
        continue;
      }
      if (b.kind !== 'bunny') {
        think(b, dt, B); b.zone = zoneOf(b.p.x, b.p.z);
        I.set(b.i, b.p, q0.setFromEuler(e0.set(b.pitch, b.yaw, 0, 'YXZ')), (s / Math.sqrt(b.sq)) * (1 + b.flash * 0.18), s * b.sq * (1 + b.flash * 0.1));
        continue;
      }
      if (active) {
        const dx = hero.x - b.p.x, dz = hero.z - b.p.z, d = Math.hypot(dx, dz);
        b.hop -= dt;
        if (b.p.y <= 0.001 && b.hop <= 0) {
          const near = d < (b.big ? 6 : 2.7), a = near ? Math.atan2(dx, dz) + (b.mad ? 0 : Math.PI) + rand(-0.4, 0.4) : rand(0, TAU), v = near ? (b.mad ? 2.5 + danger : 2.7) : 1;
          b.v.set(Math.sin(a) * v, b.big ? 2.9 : 2.2, Math.cos(a) * v); b.hop = near ? rand(0.42, 0.7) : rand(0.9, 2.1); b.yaw = a;
        }
        if (d < (b.big ? 0.62 : 0.4) && b.mad && b.p.y < 0.7) this.onBump(b);
      }
      b.v.y -= 11 * this.grav * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y <= 0) { if (b.v.y < -2 && b.big && active) this.fx.puffs.emit(b.p, { n: 4, size: 0.16, spread: 0.3, vel: 1.4, up: 0.2, life: 0.4, pal: PAL.soot }); b.p.y = 0; b.v.set(b.v.x * Math.exp(-14 * dt), 0, b.v.z * Math.exp(-14 * dt)); }
      collide(b.p, b.big ? 0.36 : 0.16); b.zone = zoneOf(b.p.x, b.p.z);
      const sq = b.p.y > 0.01 ? 1 + clamp(Math.abs(b.v.y) * 0.05, 0, 0.18) : 1 + Math.sin(performance.now() * 0.009 + b.off * 9) * 0.045 - (b.hop < 0.12 ? 0.12 : 0);
      I.set(b.i, b.p, q0.setFromEuler(e0.set(0, b.yaw, 0)), s * (1 / Math.sqrt(sq)) * (1 + b.flash * 0.18), s * sq);
    }

    let dirty = false;
    for (let n = this.stains.length - 1; n >= 0; n--) {
      const s = this.stains[n], tgt = s.done ? 1 : (1 - s.hp) * 0.5;
      if (Math.abs(s.clean - tgt) > 0.002) { s.clean = s.done ? Math.min(1, s.clean + dt * 4.5) : damp(s.clean, tgt, 12, dt); this.sa.setZ(s.i, s.clean); dirty = true; }
      if (s.done && s.clean >= 1) { this.stainMesh.setMatrixAt(s.i, Z0); this.stainMesh.instanceMatrix.needsUpdate = true; this.stains.splice(n, 1); }
    }
    if (dirty) this.sa.needsUpdate = true;

    for (const d of this.dishes) if (d.st === 1) {
      d.t += dt; const k = Math.min(1, d.t / 0.42);
      d.p.lerpVectors(d.dirty, d.clean, ease.io2(k)); d.p.y += Math.sin(k * Math.PI) * 0.55; d.p.z += Math.sin(k * Math.PI) * 0.3;
      d.q.slerpQuaternions(d.dq, d.cq, k); d.q.multiply(q0.setFromEuler(e0.set(0, k * TAU * 2, 0)));
      d.inst.set(d.i, d.p, d.q, 1);
      if (k >= 1) { d.st = 2; d.p.copy(d.clean); d.inst.set(d.i, d.clean, d.cq, 1); this.snd.plate(d.i, 0.16); this.fx.glints(d.p, 1, 0.08, 0.11); }
    }
    for (const b of this.bowls) {
      if (!b.alive) continue;
      const d = Math.hypot(b.p.x - hero.x, b.p.z - hero.z); b.wob = damp(b.wob, d < 1.5 && active ? 1 : 0, 6, dt);
      const w = Math.sin(performance.now() * 0.02) * 0.09 * b.wob * inv(1.6, 0.6, d);
      this.R.set(b.i, b.p, q0.setFromEuler(e0.set(w, 25 * DEG, w * 0.6)), 1);
    }
  }
}
