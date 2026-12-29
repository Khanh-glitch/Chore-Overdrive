import * as THREE from 'three';
import { DEG, ease, inv, lerp, TAU, type Ease } from '../core/math';
import { ball, box, build, cyl, lathe, Part, prism, sheet, tube, type V3 } from '../gfx/geo';
import { atlas, CELL, faceTexture, type FaceOpt } from '../gfx/textures';
import { caster, charMat, G, LAYER_DYN, lineMat, NOISE, toonMesh } from '../gfx/toon';
import { band, buildBody, buildHead, lock, scalp, type BodyStyle } from './body';
import { Strip } from './cloth';
import { mix, pose, Rig, sample, type Dims, type Key, type Pose } from './rig';

const D: Dims = { hip: 0.86, spine: 0.95, chest: 1.1, neck: 1.322, head: 1.388, shX: 0.158, shY: 1.262, ua: 0.235, fa: 0.215, thX: 0.078, th: 0.38, sh: 0.37, ank: 0.085 };

const STYLE: BodyStyle = {
  skin: 0xffd6ae, skinS: 0xe58f7d,
  top: 0xfffaf0, topS: 0xb4abd2,
  bottom: 0x2f45b0, bottomS: 0x1d2468,
  glove: 0xffd426, gloveS: 0xe58a14,
  torsoY: [0.8, 0.86, 0.94, 1.02, 1.1, 1.18, 1.24, 1.285, 1.315, 1.336],
  torsoX: [0.15, 0.144, 0.133, 0.139, 0.153, 0.166, 0.169, 0.148, 0.097, 0.058],
  torsoZ: [0.112, 0.106, 0.097, 0.101, 0.109, 0.114, 0.106, 0.087, 0.066, 0.051],
  fat: 1, sleeve: 0.14, longPants: false, sandal: 0xf6e7ba, sandalS: 0xc39a70,
};

const HEAD_AT: V3 = [0, D.head, 0.004], HEAD_K = 1.2;
const HAIR = 0x2e2438, HAIR_S = 0x18111f;

const sph = (az: number, el: number): V3 => [Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.cos(az * DEG)];

function hairParts() {
  const C: V3 = [0, 0.118, -0.008], R: V3 = [0.079, 0.104, 0.099];
  const on = (n: V3): V3 => [C[0] + R[0] * n[0], C[1] + R[1] * n[1], C[2] + R[2] * n[2]];
  const out: Part[] = [];
  // hairline: high over the forehead, sideburn in front of the ear, low nape
  out.push(scalp((a) => { const f = Math.cos(a); return f > 0.25 ? lerp(0.105, 0.15, ss(0.25, 0.75, f)) : lerp(0.015, 0.105, ss(-0.75, 0.25, f)); }, 1.05));
  /** row of locks: elevation, azimuth list, normal weight, flow, length, width */
  const row = (el: number, az: number[], nk: number, fl: V3, len: number, w: number, bend: V3 = [0, 0, 0]) => az.forEach((a, i) => {
    const j = Math.sin(a * 12.9 + el * 3.3), n = sph(a + j * 3, el + j * 2.5), side = Math.sin(a * DEG);
    const d: V3 = [n[0] * nk + fl[0] + side * 0.12, n[1] * nk + fl[1], n[2] * nk + fl[2]];
    const L = len * (1 + 0.2 * Math.sin(i * 2.3 + el)), W = w * (1 + 0.16 * j);
    out.push(lock(C, on(n), d, L, W, W * 0.55, bend));
  });
  row(33, [-68, -46, -24, -3, 18, 40, 64], 0.95, [0.2, 0.62, -0.1], 0.1, 0.029, [0.014, 0.0, -0.026]);
  row(50, [-82, -58, -36, -13, 10, 32, 55, 80], 0.8, [0.3, 0.46, -0.42], 0.122, 0.033, [0.018, -0.004, -0.032]);
  row(68, [-110, -66, -24, 18, 62, 106], 0.6, [0.32, 0.36, -0.66], 0.13, 0.036, [0.02, -0.012, -0.03]);
  row(86, [40], 0.3, [0.24, 0.42, -0.8], 0.13, 0.037, [0.01, -0.012, -0.03]);
  row(48, [-168, -138, -112, 112, 140, 170], 0.95, [0.1, 0.04, -0.26], 0.142, 0.036, [0.006, -0.02, -0.01]);
  row(24, [-160, -134, -108, 108, 134, 160, 180], 0.95, [0.02, -0.22, -0.16], 0.118, 0.034, [0, -0.016, 0]);
  row(0, [-156, -128, -104, 104, 128, 156, 180], 0.75, [0, -0.62, -0.06], 0.098, 0.029, [0, -0.012, 0.004]);
  row(-24, [-150, -124, 124, 150, 180], 0.45, [0, -0.85, 0.02], 0.08, 0.026, [0, -0.008, 0.01]);
  // sideburns
  for (const s of [1, -1]) {
    out.push(lock(C, [s * 0.0815, 0.118, 0.032], [s * 0.05, -1, 0.1], 0.085, 0.0175, 0.008, [s * -0.004, 0, 0.012]));
    out.push(lock(C, [s * 0.083, 0.12, 0.008], [s * 0.16, -1, 0.02], 0.066, 0.016, 0.008, [s * 0.004, 0, 0.006]));
  }
  // bangs spill over the headband, heavier on one side
  const B: [number, number, number, number, V3][] = [
    [-50, 34, 0.1, 0.018, [-0.012, -0.075, 0.006]], [-31, 40, 0.128, 0.024, [-0.012, -0.1, 0.012]], [-10, 43, 0.142, 0.027, [0.004, -0.118, 0.016]],
    [9, 42, 0.12, 0.022, [0.014, -0.092, 0.014]], [30, 38, 0.112, 0.02, [0.018, -0.082, 0.01]], [-20, 48, 0.1, 0.012, [0.0, -0.05, 0.016]],
  ];
  for (const [az, el, len, w, bend] of B) { const n = sph(az, el); out.push(lock(C, on(n), [n[0] * 0.75, 0.28, n[2] * 0.85], len, w, w * 0.5, bend)); }
  // hair normals come from one big ellipsoid so the terminator runs across locks as a single drawn shape
  return out.map((p) => p.paint(HAIR, HAIR_S, { spec: 1 }).proxy([0, 0.1, -0.012], [0.15, 0.17, 0.16], 0.62));
}

const px = (y: number) => { const Y = STYLE.torsoY; let i = 0; while (i < Y.length - 2 && y > Y[i + 1]) i++; const k = inv(Y[i], Y[i + 1], y); return [lerp(STYLE.torsoX[i], STYLE.torsoX[i + 1], k), lerp(STYLE.torsoZ[i], STYLE.torsoZ[i + 1], k)]; };
const ss = (a: number, b: number, x: number) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };

function apron(rig: Rig) {
  const ix = (n: string) => rig.ix(n), TEAL = 0x14837b, TS = 0x0d4d5c, out: Part[] = [];
  const surf = (u: number, y: number, k = 0): V3 => {
    const v = inv(1.235, 0.56, y), bib = ss(0.4, 0.26, v), ang = (u * 2 - 1) * lerp(1.24, 0.6, bib), fl = inv(0.4, 1, v), [rx, rz] = px(Math.max(0.82, y));
    return [Math.sin(ang) * (rx + 0.013 + 0.03 * fl + k), y, 0.004 + Math.cos(ang) * (rz + 0.014 + 0.06 * fl + k)];
  };
  const wt = ([, y]: V3): [number, number][] => {
    const c = ss(1.03, 1.12, y), s = ss(0.88, 0.97, y), a = ss(0.68, 0.82, y);
    return [[ix('chest'), c], [ix('spine'), (1 - c) * s], [ix('ap1'), (1 - s) * a], [ix('ap2'), (1 - s) * (1 - a)]];
  };
  out.push(sheet(26, 30, (u, v) => surf(u, lerp(0.56, 1.235, v)), 0.006).paint(0xffffff, [0.6, 0.58, 0.78]).cell(CELL.daisy, 0.62, 1).folds(0.1, [16, 14, 8], 3).bind(wt));
  out.push(sheet(96, 3, (u, v) => surf(u, lerp(0.522, 0.572, v), 0.006 + Math.sin(u * TAU * 12) * 0.0085 * (1 - v * 0.8)), 0.004).paint(0xfffaf0, 0xb4abd2).bind(wt));
  out.push(sheet(10, 8, (u, v) => surf(lerp(0.52, 0.73, u), lerp(0.665, 0.775, v), 0.007), 0.005).paint(0xfff1d2, 0xd1a58f).bind(wt));
  out.push(sheet(8, 2, (u, v) => surf(lerp(0.515, 0.735, u), lerp(0.765, 0.785, v), 0.01), 0.006).paint(TEAL, TS).bind(wt));
  const strap = tube([[0.086, 1.228, 0.116], [0.088, 1.29, 0.09], [0.068, 1.338, 0.012], [0.03, 1.352, -0.045], [-0.002, 1.35, -0.06]], [[0.009, 0.0042], [0.009, 0.0042], [0.009, 0.0042], [0.009, 0.0042], [0.009, 0.0042]], { seg: 8, rings: 18, ref: [0.3, 0.6, 0.6] }).paint(TEAL, TS).bind(ix('chest'));
  out.push(strap, strap.mirror());
  out.push(band([0, 0.985, 0.004], 0.143, 0.115, 0.03, 0.004, { rzb: 0.106 }).paint(TEAL, TS).bind(ix('spine')));
  const loop = tube([[0.004, 0.987, -0.112], [0.05, 1.022, -0.142], [0.096, 1.01, -0.142], [0.078, 0.966, -0.132], [0.008, 0.978, -0.114]], [[0.012, 0.005], [0.021, 0.005], [0.024, 0.006], [0.018, 0.005], [0.01, 0.005]], { seg: 10, rings: 20, ref: [0, 0, 1] }).paint(TEAL, TS).bind(ix('spine'));
  out.push(loop, loop.mirror(), ball(0.017, 0.016, 0.012, 12, 8).at(0, 0.984, -0.118).paint(TEAL, TS).bind(ix('spine')));
  return out;
}

/* ------------------------------------------------------------------ props */

const RED = 0xe0263a;

function broomParts() {
  const p: Part[] = [];
  p.push(tube([[0, -0.6, 0], [0, 0, 0], [0, 0.44, 0]], [0.0125, 0.0135, 0.015], { seg: 10 }).paint(0xc98a3c, 0x8b5530));
  p.push(tube([[0, -0.61, 0], [0, -0.52, 0]], [0.0165, 0.0165], { seg: 10 }).paint(RED, 0x8f1530));
  p.push(tube([[0, 0.36, 0], [0, 0.44, 0], [0, 0.5, 0]], [[0.026, 0.024], [0.036, 0.028], [0.046, 0.029]], { seg: 14 }).paint(RED, 0x8f1530));
  p.push(tube([[0, 0.48, 0], [0, 0.62, 0], [0, 0.78, 0]], [[0.045, 0.026], [0.1, 0.028], [0.15, 0.018]], { seg: 18, a: 'flat', b: 'flat' }).paint(0xe6bb5a, 0xa9702f));
  for (let i = 0; i < 17; i++) {
    const s = i / 8 - 1, z = (i % 2 ? 1 : -1) * 0.014;
    p.push(tube([[s * 0.036, 0.47, z], [s * 0.1, 0.63, z * 1.5], [s * 0.172, 0.86 - Math.abs(s) * 0.075 + (i % 3) * 0.022, z * 1.2]], [[0.011, 0.011], [0.0165, 0.012], [0.0025, 0.003]], { seg: 6, rings: 6 }).paint(i % 2 ? 0xf3d27a : 0xe2b04c, i % 2 ? 0xb9803a : 0x9a622a));
  }
  p.push(tube([[-0.052, 0.545, 0], [0.052, 0.545, 0]], [[0.008, 0.034], [0.008, 0.034]], { seg: 10, ref: [0, 0, 1] }).paint(0x2f62d6, 0x1d3486));
  return p;
}

function vacParts() {
  const p: Part[] = [], M = 0xd8dbe6, MS = 0x8d86ab;
  p.push(tube([[0, -0.42, 0], [0, 0.62, 0]], [0.0165, 0.0165], { seg: 12 }).paint(M, MS));
  p.push(tube([[0, -0.46, 0], [0, -0.2, 0]], [0.026, 0.024], { seg: 12 }).paint(0x2a2433, 0x15101c));
  p.push(box(0.035, 0.05, 0.03, 0.008).at(0, -0.27, 0.03).paint(RED, 0x8f1530));
  p.push(tube([[0, 0.58, 0], [0, 0.68, 0]], [0.024, 0.036], { seg: 12 }).paint(0x2a2433, 0x15101c));
  p.push(box(0.36, 0.055, 0.12, 0.022, 3).at(0, 0.71, 0.012).paint(RED, 0x8f1530));
  p.push(box(0.33, 0.02, 0.085, 0.006).at(0, 0.742, 0.012).paint(0x120d18, 0x0a0710));
  return p;
}

/** The canister: half household appliance, half jet engine. */
function canisterParts() {
  const p: Part[] = [], K = 0x2a2433, KS = 0x15101c;
  p.push(tube([[0, 0.2, -0.3], [0, 0.22, -0.12], [0, 0.22, 0.12], [0, 0.2, 0.28]], [[0.13, 0.12], [0.18, 0.165], [0.18, 0.165], [0.13, 0.12]], { seg: 26, e: 2.5, ref: [0, 1, 0] }).paint(RED, 0x8f1530));
  p.push(band([0, 0, 0], 0.185, 0.17, 0.05, 0.01).rot(90, 0, 0).at(0, 0.22, 0.02).paint(0xffd426, 0xd0801a));
  p.push(tube([[0, 0.2, -0.3], [0, 0.2, -0.4]], [0.105, 0.125], { seg: 22, a: 'flat', b: 'open' }).paint(0xb9bdcc, 0x6d678c));
  p.push(tube([[0, 0.2, -0.39], [0, 0.2, -0.36]], [0.1, 0.02], { seg: 22, a: 'open', b: 'flat' }).paint(0xffa52e, 0xff7a1c));
  for (const s of [1, -1]) {
    p.push(tube([[s * 0.15, 0.12, -0.12], [s * 0.2, 0.12, -0.12]], [0.12, 0.12], { seg: 24, ref: [0, 1, 0], a: 0.2, b: 0.2 }).paint(K, KS));
    p.push(tube([[s * 0.2, 0.12, -0.12], [s * 0.212, 0.12, -0.12]], [0.05, 0.05], { seg: 16, ref: [0, 1, 0], a: 0.2, b: 0.2 }).paint(0xffd426, 0xd0801a));
  }
  p.push(ball(0.05, 0.045, 0.05, 14, 10).at(0, 0.06, 0.24).paint(K, KS));
  p.push(tube([[0, 0.38, -0.1], [0, 0.45, -0.02], [0, 0.45, 0.08], [0, 0.37, 0.14]], [0.016, 0.018, 0.018, 0.016], { seg: 10, ref: [1, 0, 0] }).paint(K, KS));
  return p;
}

function mopParts() {
  const p: Part[] = [];
  p.push(tube([[0, -0.6, 0], [0, 0.55, 0]], [0.0135, 0.0135], { seg: 10 }).paint(0x3fa9f0, 0x2660a8));
  p.push(tube([[0, 0.53, 0], [0, 0.6, 0]], [0.03, 0.085], { seg: 18, a: 'flat', b: 'flat' }).paint(0xfaf5ff, 0xaaa2cc));
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU, r = i % 2 ? 0.155 : 0.12;
    p.push(tube([[Math.cos(a) * 0.05, 0.59, Math.sin(a) * 0.05], [Math.cos(a) * r * 0.8, 0.63, Math.sin(a) * r * 0.8], [Math.cos(a) * r, 0.72 + (i % 3) * 0.018, Math.sin(a) * r]], [0.013, 0.0165, 0.009], { seg: 7, rings: 7 }).paint(i % 2 ? 0xfaf5ff : 0xd9ecff, i % 2 ? 0xaaa2cc : 0x8fa8d6));
  }
  return p;
}

function spongeParts() {
  return [
    box(0.1, 0.045, 0.07, 0.012, 3).at(0, 0.03, 0.035).paint(0xffd94a, 0xd88a24),
    box(0.1, 0.018, 0.07, 0.006, 2).at(0, 0.03, 0.066).paint(0x35b06a, 0x1b6a58),
  ];
}

function boardParts() {
  const p: Part[] = [], N = 26, pts: [number, number][] = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a); pts.push([s * (0.19 - Math.max(0, c) * 0.1), c * 0.72 * (c > 0 ? 1.05 : 0.9)]); }
  p.push(prism(pts, 0, 0.045, 0.012).paint(0xffffff, [0.62, 0.5, 0.76]).uv(([x, , z]) => [x / 0.42 + 0.5, z / 1.5 + 0.5]).cell(CELL.floral, 0.5, 1));
  p.push(prism(pts.map(([x, z]) => [x * 0.9, z * 0.94]), -0.02, 0.004, 0.004).paint(0xd8dbe6, 0x8d86ab));
  return p;
}

/* ------------------------------------------------------------------ poses */

export const P = {
  stand: pose({ hip: [0, -0.022, 0], hipR: [0, -14, 0], spine: [2, 4, 0], chest: [-3, 8, 0], neck: [4, 0, 0], head: [-3, 5, 0], fl: [0.125, 0, 0.07, 0, 14], fr: [-0.135, 0, -0.07, 0, -26], w: [-0.175, 1.34, 0.02, 186, 24, 90], gr: 1, gp: [0.08, -0.32], hl: [0.225, 0.95, 0.05], el: [1, 0.1, -0.7], cl: 0.95, hlR: [0, 0, 28] }),
  guard: pose({ hip: [0, -0.11, 0], hipR: [4, -28, 0], spine: [6, 0, 0], chest: [6, -6, 0], head: [-10, 30, 0], fl: [0.17, 0, 0.2, 0, 16], fr: [-0.2, 0, -0.22, 0, -48], w: [0.0, 0.93, 0.3, 24, -34, 0], gl: 1, gr: 1, gp: [0.1, -0.28] }),
};

const legCycle = (o: Pose, at: number, x: number, ph: number, stride: number, lift: number) => {
  ph -= Math.floor(ph);
  const st = 0.4;
  let z: number, y = 0, pitch: number;
  if (ph < st) { const k = ph / st; z = lerp(stride, -stride * 1.15, k); pitch = lerp(-14, 40, k * k); y = 0.05 * ss(0.6, 1, k); }
  else { const k = (ph - st) / (1 - st); z = lerp(-stride * 1.15, stride, ease.io2(k)); y = Math.sin(Math.PI * k ** 0.8) * lift + 0.05 * (1 - k); pitch = lerp(62, -14, ease.io2(Math.min(1, k * 1.25))); }
  o[at] = x; o[at + 1] = y; o[at + 2] = z + 0.03; o[at + 3] = pitch; o[at + 4] = 0;
};

const RUN = pose({ hipR: [24, 0, 0], spine: [12, 0, 0], chest: [8, 0, 0], neck: [-10, 0, 0], head: [-24, 0, 0], gr: 1, gl: 0, gp: [0.08, -0.12], er: [-0.6, 1, 0], el: [0.6, 1, 0], cl: 0.1, hlR: [0, 0, 0], w: [-0.24, 1.12, -0.3, 176, 9, 90], hl: [0.25, 1.13, -0.2] });
/** Ninja run. The arms trail because of course they do. */
export function runPose(o: Pose, ph: number, k: number) {
  o.set(RUN);
  const s = Math.sin(ph * TAU * 2), w = Math.sin(ph * TAU);
  o[1] = -0.1 + Math.abs(Math.sin(ph * TAU + 0.5)) * 0.05; o[2] = 0.02;
  o[4] = w * 9; o[10] = -w * 13; o[13] = w * 4; o[16] = w * 2;
  o[29] += s * 0.014; o[49] += s * 0.012; o[51] += w * 4;
  legCycle(o, 18, 0.075, ph, 0.3 + 0.12 * k, 0.24 + 0.08 * k);
  legCycle(o, 23, -0.075, ph + 0.5, 0.3 + 0.12 * k, 0.24 + 0.08 * k);
  return o;
}

const DASH = pose({ hip: [0, -0.36, -0.1], hipR: [78, 0, 0], spine: [16, 0, 0], chest: [12, 0, 0], neck: [-38, 0, 0], head: [-44, 0, 0], hl: [0.1, 0.075, 0.5], hr: [-0.1, 0.075, 0.5], el: [1, 0.3, -0.4], er: [-1, 0.3, -0.4], hlR: [0, -90, 62], hrR: [0, 90, -62], cl: 0.04, cr: 0.04, w: [0, 0.03, 0.58, 0, 0, 0] });
/** School-corridor floor wipe at mach speed. */
export function dashPose(o: Pose, ph: number) {
  o.set(DASH);
  const w = Math.sin(ph * TAU);
  o[1] += Math.abs(w) * 0.04; o[4] = w * 5; o[6] += w * 2;
  legCycle(o, 18, 0.1, ph, 0.18, 0.1); legCycle(o, 23, -0.1, ph + 0.5, 0.18, 0.1);
  o[20] -= 0.42; o[25] -= 0.42; o[21] = 48; o[26] = 48;
  return o;
}

const A = (s: Parameters<typeof pose>[0]) => pose(s, pose({ gl: 1, gr: 1, gp: [0.1, -0.26], el: [0.7, -0.4, -0.6], er: [-0.7, -0.4, -0.6] }));
const A1a = A({ hip: [0, -0.1, -0.06], hipR: [4, -34, 0], spine: [4, -16, 0], chest: [4, -26, 0], head: [-6, 62, 0], fl: [0.13, 0, 0.16, 0, 10], fr: [-0.2, 0, -0.26, 10, -50], w: [-0.16, 1.02, 0.12, -142, 6, 60] });
const A1b = A({ hip: [0, -0.17, 0.12], hipR: [8, 18, 0], spine: [8, 14, 0], chest: [6, 24, 0], head: [-6, -40, 0], fl: [0.17, 0, 0.36, 0, 12], fr: [-0.2, 0, -0.36, 34, -40], w: [0.12, 0.9, 0.3, 112, -14, 60] });
const A2b = A({ hip: [0, -0.06, 0.14], hipR: [2, -26, 0], spine: [-2, -16, 0], chest: [-6, -28, 0], head: [-2, 52, 0], fl: [0.15, 0, 0.36, 0, 10], fr: [-0.17, 0, -0.32, 40, -34], w: [-0.12, 1.12, 0.3, -116, 30, 60] });
const A3a = A({ hip: [0, 0.3, 0], hipR: [-16, 0, 0], spine: [-12, 0, 0], chest: [-14, 0, 0], head: [14, 0, 0], fl: [0.12, 0.42, -0.2, 46, 10], fr: [-0.12, 0.5, 0.02, 30, -10], w: [0, 1.62, 0.08, 0, 146, 0], gp: [0.05, -0.2] });
const A3b = A({ hip: [0, -0.34, 0.08], hipR: [34, 0, 0], spine: [18, 0, 0], chest: [12, 0, 0], head: [-40, 0, 0], fl: [0.24, 0, 0.32, 0, 24], fr: [-0.24, 0, -0.26, 36, -30], w: [0, 0.6, 0.5, 0, -26, 0] });

export interface Attack { dur: number; hit: number; cancel: number; keys: Key[]; lunge: number }
export const ATTACKS: Attack[] = [
  { dur: 0.36, hit: 0.1, cancel: 0.2, lunge: 0.62, keys: [{ t: 0, p: A1a }, { t: 0.045, p: A1a }, { t: 0.13, p: A1b, e: ease.out3 }, { t: 0.24, p: A1b }, { t: 0.36, p: P.guard, e: ease.io2 }] },
  { dur: 0.36, hit: 0.09, cancel: 0.2, lunge: 0.62, keys: [{ t: 0, p: A1b }, { t: 0.035, p: A1b }, { t: 0.13, p: A2b, e: ease.out3 }, { t: 0.24, p: A2b }, { t: 0.36, p: P.guard, e: ease.io2 }] },
  { dur: 0.56, hit: 0.21, cancel: 0.4, lunge: 1.05, keys: [{ t: 0, p: A2b }, { t: 0.13, p: A3a, e: ease.out3 }, { t: 0.17, p: A3a }, { t: 0.225, p: A3b, e: ease.in2 }, { t: 0.42, p: A3b }, { t: 0.56, p: P.guard, e: ease.io2 }] },
];
const HURT = pose({ hip: [0, -0.12, -0.1], hipR: [-18, 20, 0], spine: [-10, 0, 0], chest: [-12, 0, 0], head: [22, -10, 6], fl: [0.16, 0.06, 0.24, -20, 10], fr: [-0.14, 0, -0.18, 0, -20], hl: [0.42, 1.22, 0.24], hr: [-0.42, 1.2, 0.2], el: [1, -0.4, -0.5], er: [-1, -0.4, -0.5], w: [-0.42, 1.24, 0.24, -80, 30, 0], gr: 1, cl: 0 });
const WASH = pose({ hip: [0, -0.03, 0.02], hipR: [8, 0, 0], spine: [8, 0, 0], chest: [8, 0, 0], head: [8, 0, 0], hl: [0.09, 1.04, 0.36], hr: [-0.09, 1.02, 0.36], el: [1, -0.5, -0.3], er: [-1, -0.5, -0.3], cl: 0.6, cr: 0.6, hlR: [-40, 0, 0], hrR: [-40, 0, 0], w: [-0.09, 0.98, 0.42, 0, 0, 0] });

const AIR_UP = pose({ hip: [0, 0.04, 0], hipR: [-4, -14, 0], spine: [-4, 0, 0], chest: [-10, 0, 0], head: [-14, 8, 0], fl: [0.13, 0.44, 0.2, 6, 8], fr: [-0.13, 0.2, -0.24, 58, -8], w: [-0.26, 1.5, 0.06, 150, 58, 90], gr: 1, gp: [0.08, -0.3], hl: [0.44, 1.5, 0.12], el: [1, -0.3, -0.4], cl: 0.1 });
const AIR_DN = pose({ hip: [0, 0, 0], hipR: [10, -10, 0], spine: [6, 0, 0], chest: [2, 0, 0], head: [2, 6, 0], fl: [0.2, 0.24, 0.2, -12, 16], fr: [-0.2, 0.34, -0.16, 40, -18], w: [-0.3, 1.46, -0.04, 200, 34, 90], gr: 1, gp: [0.08, -0.3], hl: [0.5, 1.46, 0], el: [1, -0.4, -0.3], cl: 0 });
const SURF = pose({ hip: [0.02, -0.25, 0], hipR: [6, 40, 0], spine: [8, 8, 0], chest: [4, 8, 0], head: [-10, -34, 0], fl: [0.2, 0, 0.12, 0, 52], fr: [-0.2, 0, -0.12, 0, 34], kl: [0.7, 0, 0.9], kr: [-0.5, 0, 1], hl: [0.6, 1.16, 0.22], el: [0, -1, -0.4], cl: 0.05, w: [-0.44, 1.02, -0.1, 256, 30, 0], gr: 1, gp: [0.1, -0.1], er: [-0.4, -1, -0.4] });
const HANG = pose({ hip: [0, 0.02, -0.04], hipR: [28, 0, 0], spine: [-8, 0, 0], chest: [-16, 0, 0], head: [-18, 0, 0], fl: [0.16, 0.34, -0.52, 64, 10], fr: [-0.16, 0.46, -0.42, 78, -10], hl: [0.13, 1.7, 0.05], hr: [-0.13, 1.7, 0.05], el: [1, 0, -0.5], er: [-1, 0, -0.5], cl: 1, cr: 1 });

export const FACES: Record<string, FaceOpt> = {
  calm: { by: -1, open: 0.92 },
  fight: { bi: -5, bo: 3, by: -3, open: 0.86, mouth: 'smirk' },
  rage: { bi: -8, bo: 4, by: -3, open: 0.92, pupil: 0.86, mouth: 'grit' },
  shout: { bi: -8, bo: 5, by: -2, open: 1.06, pupil: 0.84, mouth: 'shout' },
  panic: { bi: 5, bo: -1, by: 5, open: 1.22, pupil: 0.34, mouth: 'shout', sweat: true, gloom: true },
  sweat: { bi: 5, bo: -4, by: 2, open: 1.05, pupil: 0.7, mouth: 'wavy', sweat: true },
  shut: { bi: -4, bo: 1, by: -4, eyes: 'closed', mouth: 'flat' },
  glow: { bi: -8, bo: 4, by: -2, eyes: 'glow', mouth: 'grit' },
  happy: { by: 2, eyes: 'happy', mouth: 'smile', blush: true },
  dead: { bi: 4, bo: -3, by: 3, open: 1.15, eyes: 'white', mouth: 'o', gloom: true, sweat: true },
};

export type Act = 'idle' | 'run' | 'atk' | 'dash' | 'hurt' | 'wash' | 'cine';
export type PropName = 'broom' | 'vac' | 'mop' | 'sponge' | 'rag' | null;

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), qd = new THREE.Quaternion();

const HATS: Record<string, () => Part[]> = {
  nonla: () => [
    lathe([[0, 0.27], [0.035, 0.236], [0.34, 0], [0.332, -0.014], [0.03, 0.214], [0, 0.224]], 40, 50).paint(0xf6e6b4, 0xc99f6a),
    ...([[0.28, 0.049], [0.205, 0.107], [0.128, 0.166]] as const).map(([r, y]) => lathe([[r, y], [r + 0.005, y + 0.005], [r - 0.003, y + 0.01]], 40, 0).paint(0xc9a05c, 0x96693a, { line: 0 })),
  ].map((q) => q.rot(-7, 0, 0).at(0, 0.186, -0.014)),
  thau: () => [lathe([[0, 0.14], [0.13, 0.14], [0.155, 0.128], [0.21, 0], [0.245, -0.004], [0.245, -0.018], [0.2, -0.016], [0.145, 0.11], [0, 0.12]], 36, 40).paint(0xe8303a, 0x941a34), lathe([[0.183, 0.06], [0.188, 0.062], [0.184, 0.072], [0.179, 0.07]], 36, 0).paint(0xffd426, 0xd0801a, { line: 0 })].map((q) => q.sc(1.16, 1.66, 1.16).rot(-10, 0, 7).at(0.005, 0.2, -0.02)),
  noi: () => [
    lathe([[0, 0.2], [0.125, 0.2], [0.162, 0.17], [0.176, 0.02], [0.184, 0], [0.172, -0.012], [0.16, 0], [0, 0.02]], 34, 40).paint(0xfff8f0, 0xb9a9c4), lathe([[0.176, 0.03], [0.18, 0.034], [0.177, 0.078], [0.172, 0.082]], 34, 0).paint(0xff8f3a, 0xc05a2a, { line: 0.4 }),
    box(0.08, 0.056, 0.02, 0.008).at(0, 0.052, 0.176).paint(0x2a2433, 0x15101c), ball(0.011, 0.011, 0.006, 10, 8).at(0.02, 0.054, 0.189).paint(0xff4a3c, 0xff4a3c, { line: 0 }), ball(0.011, 0.011, 0.006, 10, 8).at(-0.02, 0.054, 0.189).paint(0xffd426, 0xffd426, { line: 0 }),
    ...[0, 1, 2].map((i) => ball(0.018, 0.014, 0.018, 10, 6).at(Math.cos(i * 2.1) * 0.09, 0.21, Math.sin(i * 2.1) * 0.09).paint(0x2a2433, 0x15101c)), tube([[0.17, 0.12, 0], [0.24, 0.1, 0.01], [0.27, -0.04, 0.03], [0.2, -0.13, 0.08]], [0.008, 0.008, 0.008, 0.008], { seg: 6, rings: 16 }).paint(0x2a2433, 0x15101c),
  ].map((q) => q.sc(1.3, 1.24, 1.3).rot(-7, 0, 3).at(0, 0.18, -0.02)),
  ga: () => [
    ball(0.17, 0.14, 0.175, 26, 16).at(0, 0.05, 0).paint(0xfffaf0, 0xc4b4d2), ...[0.07, 0, -0.07].map((z, i) => ball(0.022, 0.05 - i * 0.006, 0.04, 12, 10).at(0, 0.2 - i * 0.012, z).paint(0xe8303a, 0x941a34)),
    tube([[0, 0.05, 0.15], [0, 0.045, 0.21], [0, 0.02, 0.27]], [[0.044, 0.03], [0.034, 0.022], [0.004, 0.004]], { seg: 10, rings: 8, ref: [0, 1, 0] }).paint(0xffa52e, 0xd0681a),
    ...[1, -1].flatMap((s) => [ball(0.032, 0.036, 0.016, 14, 10).at(s * 0.085, 0.085, 0.138).paint(0xffffff, 0xd8d0ea, { line: 0.6 }), ball(0.012, 0.015, 0.008, 10, 8).at(s * 0.08, 0.082, 0.153).paint(0x160d1b, 0x160d1b, { line: 0 }), ball(0.018, 0.034, 0.012, 10, 8).at(s * 0.018, -0.012, 0.19).paint(0xe8303a, 0x941a34)]),
  ].map((q) => q.sc(1.3).rot(-8, 0, 0).at(0, 0.215, -0.02)),
  vuong: () => [
    lathe([[0.112, -0.012], [0.166, -0.012], [0.168, 0.024], [0.112, 0.026]], 34, 0).paint(0xffd426, 0xd0801a),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU, h = i % 2 ? 0.1 : 0.135; return [cyl(0.035, h, 14).at(Math.cos(a) * 0.138, 0.014, Math.sin(a) * 0.138).paint(0xffffff).cell(CELL.can), ball(0.013, 0.013, 0.013, 10, 8).at(Math.cos(a) * 0.138, 0.03 + h, Math.sin(a) * 0.138).paint(0xe0263a, 0x8f1530)]; }).flat(),
  ].map((q) => q.sc(1.16).rot(-7, 0, 4).at(0, 0.215, -0.018)),
};
export class Hero {
  private hats: Record<string, THREE.Group> = {};private crush:[number,number]=[1,1];
  rig = new Rig(D);
  root = this.rig.root;
  pos = this.rig.root.position;
  yaw = 0;
  act: Act = 'idle';
  t = 0;
  phase = 0;
  combo = 0;
  speed = 0;
  wind = new THREE.Vector3();
  light = new THREE.Vector3(-0.5, 0.55, 0.68).normalize();
  body: THREE.ShaderMaterial;
  head: THREE.ShaderMaterial;
  aura: THREE.ShaderMaterial;
  board: THREE.Group;
  canister: THREE.Group;
  /** cinematic pose stepping (frames per second), 0 = continuous */
  step = 0;
  faceName = '';
  cur = pose({});
  private tgt = pose({});
  private airPose=pose({});
  motionPose: "ground"|"air"|"surf"|"hang"|"land"="ground"; motionV=0; private motionBlend=0;
  private from = pose({});
  private blend = 1;
  private blendDur = 0.12;
  private faces: Record<string, THREE.Texture> = {};
  private props: Record<string, THREE.Group> = {};
  private tails: Strip[] = [];
  private group: THREE.Group;
  private ck: { a: Pose; b: Pose; t: number; d: number; e: Ease } | null = null;
  private clip: { k: Key[]; t: number } | null = null;
  private clock = 0;
  private outA: THREE.SkinnedMesh;

  constructor(scene: THREE.Scene) {
    const rig = this.rig, at = atlas();
    for (const k in FACES) this.faces[k] = faceTexture(FACES[k]);
    this.body = charMat({ map: at, light: this.light });
    this.head = charMat({ face: this.faces.calm, light: this.light });
    const M = new THREE.Matrix4().makeTranslation(...HEAD_AT).scale(v1.setScalar(HEAD_K));
    const hd = rig.ix('head'), hr = rig.ix('hair');
    const wt = (p: V3): [number, number][] => { const k = ss(1.52, 1.72, p[1]) * 0.8; return [[hd, 1 - k], [hr, k]]; };
    const hair = hairParts().map((p) => p.xf(M).bind(wt));
    const wrap = band([0, 0.137, -0.006], 0.0842, 0.1035, 0.036, 0.006, { rzb: 0.106, tilt: -0.013 }).paint(0xffffff, [0.72, 0.56, 0.72]).cell(CELL.scarf, 1, 0.07).xf(M).bind(hd);
    const knot = ball(0.019, 0.017, 0.014, 14, 10).at(0, 0.122, -0.119).paint(0xffffff, [0.72, 0.56, 0.72]).cell(CELL.scarf, 0.12, 0.09).xf(M).bind(hd);
    const line = lineMat();
    const bodyGeo = build([...buildBody(rig, STYLE), ...hair, wrap, knot, ...apron(rig)], true);
    rig.skin(bodyGeo, [this.body, line]);
    rig.skin(build(buildHead(STYLE.skin, STYLE.skinS, { scale: HEAD_K, at: HEAD_AT }).map((p) => p.bind(hd)), true, true), [this.head, line]);

    this.aura = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      uniforms: { uTime: G.uTime, uK: { value: 0 }, uC: { value: new THREE.Vector3(1, 0.78, 0.2) }, uInk: G.uInk },
      vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      ${NOISE.split('float aastep')[0]}
      attribute vec3 aHull; uniform float uTime,uK; varying vec3 vP; varying float vN2;
      void main(){ vec3 transformed=position; vec3 objectNormal=aHull;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      vec3 n=normalize(objectNormal); float t=floor(uTime*14.)/14.;
      float q=vn3(transformed*7.-vec3(0.,t*7.,0.));
      transformed+=n*(.018+.05*q)*uK; transformed.y+=max(0.,n.y+.35)*q*q*.20*uK;
      vP=transformed; vN2=q;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.); }`,
      fragmentShader: `${NOISE}
      uniform float uTime,uK,uInk; uniform vec3 uC; varying vec3 vP; varying float vN2;
      void main(){ float t=floor(uTime*14.)/14.; float q=vn3(vP*vec3(11.,6.,11.)-vec3(0.,t*9.,0.));
      float a=step(.42,q+vN2*.25)*uK; if(a<.01) discard; vec3 c=mix(uC*.75,vec3(1.,.97,.8),step(.66,q)); gl_FragColor=vec4(uInk>.5?vec3(1.):c,a*.85); }`,
    });
    this.outA = new THREE.SkinnedMesh(bodyGeo, this.aura);
    this.outA.bind(rig.skeleton, new THREE.Matrix4());
    this.outA.frustumCulled = false; this.outA.visible = false;
    this.root.add(this.outA);

    const prop = (p: Part[]) => toonMesh(build(p), charMat({ map: at, light: this.light }), lineMat({ px: 2.3 }));
    this.props.broom = prop(broomParts());
    this.props.vac = prop(vacParts());
    this.props.mop = prop(mopParts());
    this.props.sponge = prop(spongeParts());
    this.props.rag = prop([box(0.34, 0.03, 0.2, 0.012, 3).rot(90, 0, 0).at(0, 0, 0.0).paint(0xdff2ff, 0x8ba4d2).folds(0.2, [40, 30, 30])]);
    for (const k in HATS) { this.hats[k] = prop(HATS[k]()); this.hats[k].visible = false; rig.b.head.add(this.hats[k]); }
    for (const k in this.props) { this.props[k].visible = false; rig.weapon.add(this.props[k]); }
    this.board = prop(boardParts());
    this.canister = prop(canisterParts());
    this.board.visible = this.canister.visible = false;

    const sm = charMat({ map: at, light: this.light });
    this.tails = [new Strip(8, 0.5, 0.05, sm, { cell: CELL.scarf }), new Strip(8, 0.42, 0.05, sm, { cell: CELL.scarf }), new Strip(5, 0.27, 0.026, sm, { col: 0x14837b }), new Strip(5, 0.24, 0.026, sm, { col: 0x14837b })];
    this.group = new THREE.Group();
    this.group.add(this.root, this.board, this.canister, ...this.tails.map((q) => q.mesh));
    scene.add(this.group);
    caster(this.group, LAYER_DYN);
    this.setFace('calm');
    this.prop('broom');
  }

  hat(id: string) { this.crush = ({ nonla: [0.94, 0.8], thau: [0.86, 0.66], noi: [0.78, 0.55], ga: [0.78, 0.55] } as Record<string, [number, number]>)[id] ?? [1, 1]; for (const k in this.hats) this.hats[k].visible = k === id; }
  prop(n: PropName) { for (const k in this.props) this.props[k].visible = k === n; this.props.broom.scale.setScalar(1); }
  /** Special cinematics may grow the actual rig-attached broom. Grip positions
   * remain on the same shaft axis, and any ordinary prop change resets it. */
  broomScale(scale: number) { const width=Math.sqrt(scale); this.props.broom.scale.set(width,scale,width); }
  cloneBroom() { const b = this.props.broom.clone(false); for (const o of this.props.broom.children.slice(0, 2)) { const c = o.clone(true); c.visible=true; b.add(c); } b.visible = true; b.scale.setScalar(1); return b; }
  setFace(n: string) { if (n !== this.faceName && this.faces[n]) { this.faceName = n; this.head.uniforms.uFace.value = this.faces[n]; } }
  show(v: boolean) { this.group.visible = v; }
  setAura(k: number, c?: [number, number, number]) { this.outA.visible = k > 0.01; this.aura.uniforms.uK.value = k; if (c) this.aura.uniforms.uC.value.set(...c); }
  each(f: (m: THREE.ShaderMaterial) => void) {
    f(this.body); f(this.head);
    this.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms?.uL && m !== this.body && m !== this.head) f(m); });
  }

  /** Gameplay state change with a short crossfade from whatever is on screen. */
  go(a: Act, dur = 0.09) {
    this.act = a; this.t = 0;
    this.from.set(this.cur); this.blend = 0; this.blendDur = dur;
    this.ck = null; this.clip = null;
  }
  /** Cinematic: ease from the current pose into p. */
  key(p: Pose, d = 0.12, e: Ease = ease.out3) {
    this.act = 'cine'; this.clip = null;
    this.ck = { a: new Float32Array(this.cur), b: p, t: 0, d: Math.max(d, 1e-3), e };
  }
  /** Cinematic keyed clip. */
  play(k: Key[]) { this.act = 'cine'; this.ck = null; this.clip = { k, t: 0 }; }

  update(dt: number) {
    this.t += dt; this.clock += dt;
    const T = this.tgt;
    switch (this.act) {
      case 'idle': {
        T.set(P.stand);
        const b = Math.sin(this.clock * 2.4);
        T[1] += b * 0.006; T[9] += b * 1.4; T[15] -= b * 1.2; T[29] += b * 0.005; T[49] += b * 0.006;
        break;
      }
      case 'run': this.phase += dt * lerp(1.7, 2.35, inv(3, 9, this.speed)); runPose(T, this.phase, inv(3, 9, this.speed)); break;
      case 'dash': this.phase += dt * 4.2; dashPose(T, this.phase); break;
      case 'atk': sample(T, ATTACKS[this.combo].keys, this.t); break;
      case 'hurt': T.set(HURT); break;
      case 'wash': { T.set(WASH); const s = Math.sin(this.t * 34), c = Math.cos(this.t * 34); T[28] += s * 0.05; T[30] += c * 0.035; T[31] -= s * 0.05; T[33] -= c * 0.035; T[10] = s * 5; T[15] += c * 2; break; }
      case 'cine':
        if (this.ck) {
          const k = this.ck; k.t += dt;
          let u = k.t; if (this.step) u = Math.floor(u * this.step + 1e-4) / this.step;
          mix(T, k.a, k.b, k.e(Math.min(1, u / k.d)));
        } else if (this.clip) {
          this.clip.t += dt;
          let u = this.clip.t; if (this.step) u = Math.floor(u * this.step + 1e-4) / this.step;
          sample(T, this.clip.k, u);
        }
        break;
    }
    if (this.blend < 1 && this.act !== 'cine') {
      this.blend = Math.min(1, this.blend + dt / this.blendDur);
      mix(this.cur, this.from, T, ease.out2(this.blend));
    } else this.cur.set(T);
    // B's authored off-ground silhouettes. Overlay pose only during free locomotion, never replace Main action timing.
    const movingToy=this.motionPose!=='ground'&&(this.act==='idle'||this.act==='run');
    this.motionBlend=lerp(this.motionBlend,movingToy?1:0,Math.min(1,dt*18));
    if(movingToy||this.motionBlend>.001){
      const A=this.airPose;
      if(this.motionPose==='surf'){A.set(SURF);A[1]+=Math.sin(this.clock*7)*.025;A[5]=Math.sin(this.clock*7)*4;}
      else if(this.motionPose==='hang'){A.set(HANG);A[19]+=Math.sin(this.clock*14)*.04;A[24]-=Math.sin(this.clock*14)*.04;}
      else if(this.motionPose==='land')A.set(A3b);
      else mix(A,AIR_UP,AIR_DN,inv(2.4,-3.2,this.motionV));
      if(this.act==='idle'||this.act==='run')mix(this.cur,this.cur,A,this.motionBlend);
    }
    this.root.rotation.y = this.yaw;
    this.rig.apply(this.cur);
    this.secondary(dt);
  }

  private apA = 0;
  private hairV = 0;
  private hairA = 0;
  private lastV = new THREE.Vector3();
  private secondary(dt: number) {
    const b = this.rig.b;
    // apron rides on the forward-most thigh and flares with speed
    v1.set(0, -1, 0).applyQuaternion(b.thL.quaternion); v2.set(0, -1, 0).applyQuaternion(b.thR.quaternion);
    const lift = Math.max(0, Math.atan2(v1.z, -v1.y), Math.atan2(v2.z, -v2.y));
    const k = dt > 0 ? 1 - Math.exp(-22 * dt) : 0;
    this.apA += (lift * 0.86 + Math.sin(this.clock * 9) * 0.02 - this.apA) * k;
    b.ap1.rotation.x = -this.apA * 0.8; b.ap2.rotation.x = -this.apA * 0.18 + Math.sin(this.clock * 7.3) * 0.03;
    this.root.updateMatrixWorld(true);
    // hair: one damped spring against head acceleration
    b.head.getWorldPosition(v1);
    if (dt > 0) {
      const vy = (v1.y - this.lastV.y) / dt;
      this.hairV += (-this.hairA * 190 - this.hairV * 15 + Math.max(-6, Math.min(6, vy)) * 7) * Math.min(dt, 0.03);
      this.hairA += this.hairV * Math.min(dt, 0.03);
      this.lastV.copy(v1);
    }
    const [hx,hy]=this.crush; b.hair.scale.set((1 + this.hairA * 0.05) * hx, (1 - Math.max(-1.6, Math.min(1.6, this.hairA)) * 0.09) * hy, (1 + this.hairA * 0.05) * hx);

    b.head.getWorldQuaternion(qd);
    const back = v2.set(0, -0.28, -1).normalize().applyQuaternion(qd), side = v3.set(1, 0, 0).applyQuaternion(qd);
    for (let i = 0; i < 2; i++) {
      v1.set(i ? -0.012 : 0.012, 0.134, -0.142).applyMatrix4(b.head.matrixWorld);
      this.tails[i].update(dt, this.clock, v1, back.clone().addScaledVector(side, i ? -0.3 : 0.3).normalize(), side, this.wind);
    }
    b.spine.getWorldQuaternion(qd);
    const down = v2.set(0, -1, -0.45).normalize().applyQuaternion(qd), sd = v3.set(1, 0, 0).applyQuaternion(qd);
    for (let i = 0; i < 2; i++) {
      v1.set(i ? -0.012 : 0.012, 0.025, -0.128).applyMatrix4(b.spine.matrixWorld);
      this.tails[2 + i].update(dt, this.clock, v1, down.clone().addScaledVector(sd, i ? -0.35 : 0.35).normalize(), sd, this.wind);
    }
  }
}
