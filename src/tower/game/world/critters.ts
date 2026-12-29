import * as THREE from 'three';
import type { Foley } from '../core/audio';
import { clamp, damp, dampAng, lerp, rand, Rng, TAU } from '../core/math';
import { ball, box, cyl, lathe, type Part, tube, type V3 } from '../gfx/geo';
import { CELL } from '../gfx/textures';
import { PAL, SP, type Vfx } from '../gfx/vfx';
import { collide, RX0, RX1, RZ0, RZ1 } from './room';
import type { Kind } from './mess';

/** Things that live in a Vietnamese flat without paying rent. */
export type CKind = 'bunny' | 'roach' | 'sock' | 'mosq' | 'robo' | 'queen' | 'pile';

export interface Critter {
  kind: CKind; i: number; p: THREE.Vector3; v: THREE.Vector3; yaw: number; hop: number; hp: number; max: number; big: boolean; boss: boolean; mad: boolean;
  st: 'live' | 'orbit'; t: number; a: THREE.Vector3; dir: THREE.Vector3; off: number; flash: number; zone: number;
  /** brain: state, state timer, progress, duration, target, counter */
  mode: number; mt: number; k: number; T: number; tx: number; tz: number; n: number;
  sq: number; pitch: number;
}
interface Spec { w: number; hp: number; s: number; r: number; hit: number; reach: number; sec: number; boss: boolean; cap: number; px: number }
export const CK: Record<CKind, Spec> = {
  bunny: { w: 1.3, hp: 1, s: 1, r: 0.16, hit: 0.18, reach: 0.4, sec: 3, boss: false, cap: 26, px: 2.4 },
  roach: { w: 1.1, hp: 1, s: 1.05, r: 0.14, hit: 0.26, reach: 0.42, sec: 4, boss: false, cap: 22, px: 2.2 },
  sock: { w: 1.3, hp: 2, s: 1.3, r: 0.14, hit: 0.2, reach: 0.42, sec: 3, boss: false, cap: 10, px: 2.2 },
  mosq: { w: 0.8, hp: 1, s: 1.5, r: 0.1, hit: 0.4, reach: 0.36, sec: 2, boss: false, cap: 14, px: 2 },
  robo: { w: 6, hp: 20, s: 1.45, r: 0.38, hit: 0.42, reach: 0.7, sec: 6, boss: true, cap: 2, px: 2.6 },
  queen: { w: 8, hp: 26, s: 2.7, r: 0.42, hit: 0.55, reach: 0.72, sec: 6, boss: true, cap: 2, px: 2.8 },
  pile: { w: 7, hp: 27, s: 1.45, r: 0.5, hit: 0.55, reach: 0.78, sec: 5, boss: true, cap: 2, px: 2.8 },
};
export const weigh = (b: Critter) => (b.kind === 'bunny' && b.big ? 4 : CK[b.kind].w);
/** Callouts when the family finds out what it was. */
export const SPLAT: Record<CKind, [string, string]> = {
  bunny: ['PHỤT!', '#c9b8ff'], roach: ['BẸP!', '#b6ff7a'], sock: ['HẾT THỐI!', '#d8ff9a'], mosq: ['BÉP!', '#ff9aa5'], robo: ['TẮT NGUỒN!', '#7fe0ff'], queen: ['BĂNG HÀ!', '#ffd426'], pile: ['GẤP XONG!', '#ffb3d0'],
};

/* ------------------------------------------------------------------ models */

const INK = 0x160d1b, flat = { line: 0 };
const eyes = (x: number, y: number, z: number, k = 1, tilt = 22) => [1, -1].flatMap((s) => [
  ball(0.042 * k, 0.052 * k, 0.02 * k, 14, 10).at(s * x, y, z).paint(0xffffff, 0xd8d0ea, { line: 0.6 }),
  ball(0.017 * k, 0.024 * k, 0.01 * k, 10, 8).at(s * (x - 0.01 * k), y - 0.006 * k, z + 0.018 * k).paint(INK, INK, flat),
  box(0.085 * k, 0.02 * k, 0.016 * k, 0.006 * k, 1).rot(0, 0, s * tilt).at(s * x, y + 0.054 * k, z + 0.01 * k).paint(INK, INK, flat),
]);

/** Sunglasses are load-bearing. */
export const roachParts = (crown = false) => {
  const C = 0xa04a22, S = 0x5a1f18, D = 0x43140f, o: Part[] = [];
  o.push(ball(0.1, 0.05, 0.17, 20, 12).at(0, 0.075, -0.03).paint(C, S, { spec: 1 }));
  for (const s of [1, -1]) {
    o.push(ball(0.055, 0.022, 0.165, 14, 8).rot(0, s * 5, s * -10).at(s * 0.042, 0.112, -0.05).paint(0x7a2f16, D, { spec: 1 }));
    o.push(tube([[s * 0.02, 0.12, 0.15], [s * 0.07, 0.24, 0.24], [s * 0.15, 0.25, 0.36]], [0.007, 0.006, 0.003], { seg: 6, rings: 10 }).paint(D, 0x2a0d0b));
    for (let i = 0; i < 3; i++) o.push(tube([[s * 0.07, 0.06, 0.06 - i * 0.08], [s * 0.15, 0.1, 0.1 - i * 0.11], [s * 0.21, 0.005, 0.13 - i * 0.14]], [0.013, 0.011, 0.005], { seg: 6, rings: 6 }).paint(S, 0x2a0d0b));
  }
  o.push(ball(0.072, 0.058, 0.056, 16, 10).at(0, 0.097, 0.14).paint(0xc0632f, S));
  o.push(box(0.15, 0.042, 0.02, 0.008, 1).at(0, 0.118, 0.192).paint(INK, INK, flat), box(0.034, 0.008, 0.004, 0.001, 1).rot(0, 0, 32).at(-0.036, 0.124, 0.204).paint(0xffffff, 0xffffff, flat), box(0.034, 0.008, 0.004, 0.001, 1).rot(0, 0, 32).at(0.036, 0.124, 0.204).paint(0xffffff, 0xffffff, flat));
  if (crown) {
    o.push(lathe([[0.05, 0], [0.056, 0.03], [0.048, 0.03], [0.044, 0]], 18, 0).at(0, 0.146, 0.13).paint(0xffd426, 0xd0801a));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; o.push(tube([[Math.cos(a) * 0.05, 0.17, 0.13 + Math.sin(a) * 0.05], [Math.cos(a) * 0.056, 0.215, 0.13 + Math.sin(a) * 0.056]], [0.017, 0.003], { seg: 6, rings: 2 }).paint(0xffd426, 0xd0801a), ball(0.009, 0.009, 0.009, 8, 6).at(Math.cos(a) * 0.056, 0.22, 0.13 + Math.sin(a) * 0.056).paint(0xe0263a, 0x8f1530)); }
  }
  return o;
};

/** One sock. Its twin was never found. */
const sockParts = () => [
  tube([[0, 0.052, 0.14], [0, 0.055, 0.04], [0, 0.085, -0.03], [0, 0.2, -0.045], [0, 0.34, -0.035]], [[0.05, 0.046], [0.06, 0.05], [0.064, 0.062], [0.058, 0.058], [0.068, 0.068]], { seg: 14, rings: 20, ref: [1, 0, 0], b: 'flat' }).paint(0xffffff, [0.66, 0.7, 0.55]).cell(CELL.sock),
  ...eyes(0.034, 0.245, 0.02, 0.68), box(0.06, 0.02, 0.012, 0.004, 1).at(0, 0.178, 0.022).paint(INK, INK, flat), box(0.012, 0.014, 0.006, 0.002, 1).at(-0.014, 0.182, 0.03).paint(0xfffdf5, 0xd8d0ea, flat), box(0.012, 0.014, 0.006, 0.002, 1).at(0.016, 0.182, 0.03).paint(0xfffdf5, 0xd8d0ea, flat),
];

const mosqParts = () => {
  const B = 0x4a4460, S = 0x241f34, o: Part[] = [ball(0.036, 0.036, 0.11, 12, 10).rot(18, 0, 0).at(0, -0.02, -0.09).paint(B, S), ball(0.048, 0.05, 0.05, 14, 10).at(0, 0.02, 0.02).paint(B, S), ball(0.042, 0.04, 0.038, 14, 10).at(0, 0.01, 0.08).paint(0x5d5678, S), tube([[0, 0, 0.11], [0, -0.05, 0.26]], [0.009, 0.002], { seg: 6, rings: 3 }).paint(0xe0263a, 0x8f1530)];
  for (const z of [-0.05, -0.1, -0.15]) o.push(ball(0.0385, 0.0385, 0.012, 12, 6).rot(18, 0, 0).at(0, -0.02 + (z + 0.09) * 0.33, z).paint(0xf4f1ff, 0xb0a8cc, flat));
  for (const s of [1, -1]) {
    o.push(ball(0.15, 0.006, 0.052, 14, 6).rot(0, s * 24, s * 20).at(s * 0.14, 0.1, -0.03).paint(0xe6f6ff, 0x9fc3e2), ball(0.026, 0.03, 0.018, 12, 8).at(s * 0.026, 0.026, 0.104).paint(0xff4a55, 0x9c1c34, { line: 0.6 }), ball(0.008, 0.012, 0.005, 8, 6).at(s * 0.022, 0.024, 0.122).paint(0xffffff, 0xffffff, flat));
    for (let i = 0; i < 2; i++) o.push(tube([[s * 0.03, -0.01, 0.02 - i * 0.05], [s * 0.1, 0.03, 0.03 - i * 0.09], [s * 0.12, -0.13, 0.04 - i * 0.12]], [0.007, 0.006, 0.003], { seg: 5, rings: 6 }).paint(S, 0x120d1a));
  }
  return o;
};

/** Knives by nobody. Tape by dad. */
export const roboParts = (baby = false) => {
  const K = baby ? 0xf6f3ff : 0x322c40, KS = baby ? 0xa9a4cf : 0x17121f, A = baby ? 0xff8fb0 : 0xe0263a, AS = baby ? 0xc4587e : 0x8f1530, o: Part[] = [];
  o.push(lathe([[0, 0.02], [0.25, 0.02], [0.272, 0.045], [0.272, 0.1], [0.246, 0.128], [0, 0.136]], 32, 30).paint(K, KS), lathe([[0.274, 0.054], [0.281, 0.06], [0.281, 0.086], [0.274, 0.092]], 32, 0).paint(A, AS), lathe([[0, 0.13], [0.085, 0.13], [0.078, 0.166], [0, 0.172]], 22).at(0, 0, -0.05).paint(A, AS));
  for (const s of [1, -1]) o.push(cyl(0.05, 0.03, 14).rot(0, 0, 90).at(s * 0.17 + 0.015, 0.045, 0).paint(0x17121f, 0x0a0710));
  if (baby) {
    for (const s of [1, -1]) o.push(ball(0.036, 0.046, 0.016, 12, 10).at(s * 0.07, 0.09, 0.262).paint(INK, INK, flat), ball(0.012, 0.014, 0.006, 8, 6).at(s * 0.07 - 0.012, 0.106, 0.276).paint(0xffffff, 0xffffff, flat), ball(0.024, 0.012, 0.006, 8, 6).at(s * 0.125, 0.064, 0.244).paint(0xff9ab8, 0xff9ab8, flat));
    o.push(tube([[-0.024, 0.066, 0.274], [0, 0.054, 0.28], [0.024, 0.066, 0.274]], [0.005, 0.006, 0.005], { seg: 6, rings: 8 }).paint(INK, INK, flat), tube([[0, 0.17, -0.05], [0, 0.26, -0.06]], [0.007, 0.006], { seg: 6, rings: 2 }).paint(KS, KS), ball(0.024, 0.024, 0.024, 10, 8).at(0, 0.28, -0.06).paint(0xffd426, 0xd0801a));
  } else {
    for (const s of [1, -1]) {
      o.push(box(0.1, 0.036, 0.014, 0.005, 1).rot(0, 0, s * 26).at(s * 0.08, 0.086, 0.262).paint([1.5, 0.42, 0.24], [1.5, 0.42, 0.24], { line: 0.5 }));
      o.push(box(0.012, 0.05, 0.28, 0.003, 1).at(s * 0.2, 0.125, 0.36).paint(0xeef3fb, 0x9aa6c0), box(0.034, 0.046, 0.13, 0.008, 1).at(s * 0.2, 0.122, 0.16).paint(0x7c4627, 0x4a2618), box(0.052, 0.07, 0.045, 0.004, 1).at(s * 0.2, 0.12, 0.17).paint(0xc9c4b0, 0x8f8a84));
    }
    for (let i = 0; i < 6; i++) o.push(box(0.026, 0.026, 0.008, 0.002, 1).at(-0.05 + i * 0.02, 0.056, 0.27).paint(0xfffdf5, 0xb0a8cc, { line: 0.4 }));
  }
  return o;
};

/** Laundry with opinions. */
const pileParts = () => {
  const C = [0x5c9ef2, 0xff8f9e, 0x9ed680, 0xffd166, 0xcca8f2, 0xfff4e6, 0xe8574b], o: Part[] = [], r = new Rng(77), S: V3 = [0.62, 0.52, 0.72];
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, h = i / 15, R = 0.36 * (1 - h * 0.86), c = C[i % C.length], rgb: V3 = [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    o.push(ball(r.range(0.2, 0.27), r.range(0.1, 0.15), r.range(0.18, 0.25), 18, 10).rot(r.range(-14, 14), r.range(0, 360), r.range(-14, 14)).at(Math.cos(a) * R, 0.1 + h * 0.56, Math.sin(a) * R).folds(0.34, [26, 20, 28]).paint(rgb, [rgb[0] * S[0], rgb[1] * S[1], rgb[2] * S[2]]));
  }
  for (const s of [1, -1]) o.push(tube([[s * 0.3, 0.4, 0.12], [s * 0.5, 0.52, 0.24], [s * 0.56, 0.3, 0.38]], [[0.07, 0.05], [0.075, 0.045], [0.09, 0.03]], { seg: 10, rings: 12 }).folds(0.2, [30, 26, 30]).paint(s > 0 ? 0x5c9ef2 : 0xffd166));
  o.push(ball(0.17, 0.1, 0.15, 18, 10).at(0, 0.78, 0).paint(0xfffaf2, 0xb9b0d2), box(0.3, 0.035, 0.26, 0.014, 2).at(0, 0.73, 0).paint(0x3a63c9, 0x22387c));
  o.push(...eyes(0.105, 0.5, 0.33, 1.9, 26), box(0.2, 0.05, 0.03, 0.012, 1).at(0, 0.32, 0.4).paint(INK, INK, flat));
  for (const x of [-0.06, -0.02, 0.02, 0.06]) o.push(box(0.03, 0.026, 0.01, 0.003, 1).at(x, 0.332, 0.418).paint(0xfffdf5, 0xd8d0ea, flat));
  return o;
};
export const MODEL: Record<Exclude<CKind, 'bunny'>, () => Part[]> = { roach: () => roachParts(), sock: sockParts, mosq: mosqParts, robo: () => roboParts(), queen: () => roachParts(true), pile: pileParts };

/* ------------------------------------------------------------------ brains */

export interface Brain {
  hero: THREE.Vector3; danger: number; grav: number; live: boolean; fx: Vfx; snd: Foley;
  bump(b: Critter): void;
  slam(x: number, z: number, r: number, b: Critter): void;
  mark(o: { x: number; z: number; r?: number; yaw?: number; len?: number; t: number }): void;
  spawn(k: CKind, x: number, z: number): void;
  toss(k: Kind, x: number, y: number, z: number, vx: number, vy: number, vz: number): void;
  steal(b: Critter): void;
  stink(): void;
  count(k: CKind): number;
}
const q = new THREE.Vector3();
const land = (x: number, z: number, r: number) => { q.set(x, 0, z); collide(q, r); return q; };

export function think(b: Critter, dt: number, B: Brain) {
  const dx = B.hero.x - b.p.x, dz = B.hero.z - b.p.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), spec = CK[b.kind];
  b.t += dt; b.mt -= dt; b.sq = 1; b.pitch = 0;
  const go = (yaw: number, sp: number) => { b.p.x += Math.sin(yaw) * sp * dt; b.p.z += Math.cos(yaw) * sp * dt; };
  const touch = (h = 0.8) => { if (B.live && d < spec.reach && b.p.y < h) B.bump(b); };
  if (!B.live) { b.p.y = b.kind === 'mosq' ? damp(b.p.y, 1.1, 4, dt) : Math.max(0, b.p.y - 5 * dt); return; }

  switch (b.kind) {
    /* skitters in bursts, then remembers it has wings */
    case 'roach': {
      if (b.mode === 2) {
        b.k = Math.min(1, b.k + dt / b.T); b.p.x += b.v.x * dt; b.p.z += b.v.z * dt; b.p.y = Math.sin(b.k * Math.PI) * 1.2; b.pitch = lerp(-0.7, 0.6, b.k); b.sq = 1 + Math.sin(b.t * 70) * 0.14;
        touch(1.5); if (b.k >= 1) { b.mode = 0; b.hop = 0; b.mt = rand(0.2, 0.5); b.p.y = 0; }
        break;
      }
      if (b.mode === 1) {
        b.yaw = dampAng(b.yaw, to, 12, dt); b.p.y = rand(0.02, 0.09); b.sq = rand(1, 1.3); b.pitch = -0.3;
        if (b.mt <= 0) { const D = Math.min(d + 1, 4.8); b.mode = 2; b.k = 0; b.T = 0.62; b.v.set((Math.sin(to) * D) / b.T, 0, (Math.cos(to) * D) / b.T); B.snd.wings(0.6); }
        break;
      }
      if (b.mt <= 0) {
        if (b.hop > 0) { b.hop = 0; b.mt = rand(0.12, 0.55); }
        else if (d < 3.6 && Math.random() < 0.2 + B.danger * 0.25) { b.mode = 1; b.mt = 0.55; B.snd.wings(0.4); B.fx.words.emit('!', { x: b.p.x, y: 0.7, z: b.p.z }, { h: 0.34, fill: '#ff3b46', life: 0.5, vy: 0.1, roll: 0 }); }
        else { b.hop = 1; b.yaw = d < 2.2 ? to + Math.PI + rand(-1, 1) : rand(0, TAU); b.mt = rand(0.22, 0.6); }
      }
      if (b.hop > 0) { go(b.yaw, 3.2 + B.danger); b.p.y = 0; b.sq = 1 + Math.sin(b.t * 60) * 0.08; if (collide(b.p, 0.14)) b.yaw += 2.2; }
      touch(0.4);
      break;
    }
    /* hops at you, stops to smell */
    case 'sock': {
      b.v.y -= 11 * B.grav * dt; b.hop -= dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y <= 0) {
        b.p.y = 0; b.v.set(b.v.x * Math.exp(-14 * dt), 0, b.v.z * Math.exp(-14 * dt));
        if (b.hop <= 0) { const a = d < 4 ? to + rand(-0.5, 0.5) : rand(0, TAU); b.yaw = a; b.v.set(Math.sin(a) * 2, 2.5, Math.cos(a) * 2); b.hop = rand(0.5, 1); }
      }
      if (b.mt <= 0) { b.mt = rand(2, 3.2); B.fx.puffs.emit({ x: b.p.x, y: 0.35, z: b.p.z }, { n: 6, size: 0.24, spread: 0.3, vel: 0.9, up: 0.5, life: 1.3, pal: PAL.stink }); if (d < 1.5) B.stink(); }
      b.sq = b.p.y > 0.01 ? 1.14 : 1 + Math.sin(b.t * 9) * 0.06; collide(b.p, 0.14); touch(0.6);
      break;
    }
    /* the only enemy that steals time literally */
    case 'mosq': {
      if (b.mode === 2) {
        b.p.addScaledVector(b.v, dt); b.p.y = damp(b.p.y, 1.05, 6, dt);
        if (d < 0.4 && !b.n) { b.n = 1; b.mode = 3; b.mt = 3; B.steal(b); } else if (b.mt <= 0) { b.mode = 0; b.mt = rand(1.2, 2.6); }
      } else if (b.mode === 1) {
        b.yaw = dampAng(b.yaw, to, 14, dt); b.p.x += rand(-0.02, 0.02); b.p.y += rand(-0.02, 0.02);
        if (b.mt <= 0) { b.mode = 2; b.mt = 0.62; b.v.set(Math.sin(to) * 5.4, 0, Math.cos(to) * 5.4); }
      } else {
        const R = b.mode === 3 ? 3.8 : 1.6, a = b.t * 1.2 + b.off * TAU, tx = clamp(B.hero.x + Math.cos(a) * R, RX0 + 0.3, RX1 - 0.3), tz = clamp(B.hero.z + Math.sin(a) * R, RZ0 + 0.7, RZ1 - 0.3);
        b.v.x = damp(b.v.x, clamp((tx - b.p.x) * 2.4, -3, 3), 4, dt); b.v.z = damp(b.v.z, clamp((tz - b.p.z) * 2.4, -3, 3), 4, dt); b.v.y = 0; b.p.addScaledVector(b.v, dt);
        b.p.y = damp(b.p.y, 1.2 + Math.sin(b.t * 5 + b.off * 9) * 0.2, 5, dt); b.yaw = dampAng(b.yaw, to, 6, dt);
        if (b.mt <= 0) { if (b.mode === 3) { b.mode = 0; b.mt = 2; } else if (d < 3.4 && !b.n) { b.mode = 1; b.mt = 0.45; B.snd.whine(); } else b.mt = 0.6; }
      }
      b.pitch = 0.2; b.sq = 1 + Math.sin(b.t * 80) * 0.1;
      break;
    }
    /* aim, charge, meet wall, reconsider */
    case 'robo': {
      if (b.mode === 0) {
        b.yaw = dampAng(b.yaw, to, 6, dt); b.sq = 1 + Math.sin(b.t * 34) * 0.03; touch();
        if (b.mt <= 0) { b.yaw = to; b.mode = 1; b.mt = lerp(0.82, 0.56, B.danger); B.mark({ x: b.p.x, z: b.p.z, yaw: to, len: 7.5, r: 0.46, t: b.mt }); B.snd.charge(b.mt); B.fx.words.emit('BÍP BÍP!', { x: b.p.x, y: 1, z: b.p.z }, { h: 0.3, fill: '#ff5a3c', life: 0.6 }); }
      } else if (b.mode === 1) {
        b.p.x += rand(-1, 1) * 0.014; b.pitch = -0.12; if (b.mt <= 0) { b.mode = 2; b.mt = 1.5; b.tx = b.yaw; B.snd.dash(); }
      } else if (b.mode === 2) {
        go(b.tx, 8.6); b.pitch = 0.1; if (Math.random() < dt * 26) B.fx.puffs.emit(b.p, { n: 1, size: 0.2, spread: 0.2, vel: 0.6, up: 0.6, life: 0.5 });
        touch();
        if ((collide(b.p, spec.r) && b.mt < 1.36) || b.mt <= 0) {
          b.mode = 3; b.mt = 1.5; b.n++; B.snd.smash(); B.slam(b.p.x, b.p.z, 0, b); B.fx.words.emit('CỐP!', { x: b.p.x, y: 0.9, z: b.p.z }, { h: 0.5, fill: '#ffd426' }); B.fx.sparks.emit({ x: b.p.x, y: 0.7, z: b.p.z }, { n: 6, k: SP.star, size: 0.13, vel: 1, up: 1, life: 1.2, spread: 0.3, c: [1.3, 1.1, 0.4] });
          for (let i = 0; i < 2; i++) B.toss('paper', b.p.x, 0.3, b.p.z, rand(-2.4, 2.4), rand(2.5, 4), rand(-2.4, 2.4));
        }
      } else { b.yaw += dt * 10 * Math.max(0, b.mt - 0.5); b.sq = 1 + Math.sin(b.t * 18) * 0.06; if (b.mt <= 0) { b.mode = 0; b.mt = rand(0.45, 0.9); } }
      break;
    }
    /* walks, crouches, becomes everyone's problem */
    case 'queen': {
      if (b.mode === 0) {
        b.yaw = dampAng(b.yaw, to, 4, dt); go(b.yaw, 1.5 + B.danger); collide(b.p, spec.r); b.p.y = 0; b.sq = 1 + Math.sin(b.t * 18) * 0.04; touch();
        if (b.mt <= 0) { b.mode = 1; b.mt = 0.4; B.snd.wings(0.5); }
      } else if (b.mode === 1) {
        b.sq = 0.78; b.yaw = dampAng(b.yaw, to, 10, dt);
        if (b.mt <= 0) { const T = land(B.hero.x, B.hero.z, 0.45); b.mode = 2; b.T = b.mt = lerp(1.05, 0.8, B.danger); b.a.copy(b.p); b.tx = T.x; b.tz = T.z; B.mark({ x: b.tx, z: b.tz, r: 1.5, t: b.T }); B.snd.wings(1.1); }
      } else if (b.mode === 2) {
        const k = 1 - clamp(b.mt / b.T); b.p.set(lerp(b.a.x, b.tx, k), Math.sin(k * Math.PI) * 2.2, lerp(b.a.z, b.tz, k)); b.pitch = lerp(-0.6, 0.6, k); b.sq = 1 + Math.sin(b.t * 70) * 0.05;
        if (b.mt <= 0) { b.p.y = 0; b.mode = 3; b.mt = 1.25; b.n++; B.slam(b.p.x, b.p.z, 1.5, b); if (B.count('roach') < 8) for (const s of [1, -1]) B.spawn('roach', b.p.x + s * 0.6, b.p.z + 0.3); }
      } else { b.sq = 0.9 + Math.sin(b.t * 11) * 0.05; touch(); if (b.mt <= 0) { b.mode = 0; b.mt = rand(1.1, 2); } }
      break;
    }
    /* heavy hops, throws last season at you */
    case 'pile': {
      b.v.y -= 10 * B.grav * dt; b.hop -= dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y <= 0) {
        b.p.y = 0; if (b.mode === 1) { b.mode = 0; b.v.set(0, 0, 0); B.slam(b.p.x, b.p.z, 1.15, b); }
        if (b.hop <= 0) { b.yaw = to; b.v.set(Math.sin(to) * 2, 3.7, Math.cos(to) * 2); b.hop = rand(1.1, 1.7); b.mode = 1; const air = 0.74 / Math.max(0.5, B.grav), L = land(b.p.x + b.v.x * air, b.p.z + b.v.z * air, 0.5); B.mark({ x: L.x, z: L.z, r: 1.15, t: air }); }
      }
      if (b.mt <= 0) { b.mt = rand(2.6, 3.6); for (let i = 0; i < 3; i++) { const a = to + rand(-0.9, 0.9), v = rand(2, 4.4); B.toss(i ? 'shirt' : 'sock', b.p.x, 0.9, b.p.z, Math.sin(a) * v, rand(3, 4.6), Math.cos(a) * v); } B.snd.poof(1); }
      b.yaw = dampAng(b.yaw, to, 4, dt); b.sq = b.p.y > 0.02 ? 1 + clamp(Math.abs(b.v.y) * 0.05, 0, 0.2) : 0.94 + Math.sin(b.t * 7) * 0.04; collide(b.p, spec.r); touch(0.7);
      break;
    }
    default: break;
  }
}
