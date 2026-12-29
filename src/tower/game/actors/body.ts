import * as THREE from 'three';
import { DEG, inv, lerp, TAU } from '../core/math';
import { ball, box, cr, type Mask, Part, prism, sheet, tube, type V3 } from '../gfx/geo';
import { CELL, FACE } from '../gfx/textures';
import type { Rig } from './rig';

/** Shared anatomy + costume builders for the son and the mother. */

const ss = (a: number, b: number, x: number) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
type W = [number, number][];
export const blendY = (hi: number, lo: number, y: number, r: number) => (p: V3): W => {
  const k = ss(y - r, y + r, p[1]);
  return [[hi, k], [lo, 1 - k]];
};

/** Closed band around an ellipse: headband, cuffs, waistbands. */
export function band(c: V3, rx: number, rz: number, h: number, th: number, o: { tilt?: number; seg?: number; rzb?: number; round?: number } = {}) {
  const { tilt = 0, seg = 40, rzb = rz, round = 0 } = o;
  const sec: [number, number][] = [[0, -0.5], [1, -0.42], [1 + round, 0], [1, 0.42], [0, 0.5], [-0.4, 0]];
  const r: V3[][] = [];
  for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * TAU, x = Math.sin(a), z = Math.cos(a), R = z > 0 ? rz : rzb;
    r.push(sec.map(([o1, y]) => [c[0] + x * (rx + o1 * th), c[1] + y * h - z * tilt, c[2] + z * (R + o1 * th)]));
  }
  const p = Part.rings(r);
  return p.uv((_, [u, v]) => [v, u]);
}

export interface BodyStyle {
  skin: number; skinS: number;
  top: number; topS: number; topCell?: number;
  bottom: number; bottomS: number; bottomCell?: number;
  glove?: number; gloveS?: number;
  torsoX: number[]; torsoZ: number[]; torsoY: number[];
  fat: number; sleeve: number; longPants: boolean; sandal: number; sandalS: number;
}

export function buildBody(rig: Rig, S: BodyStyle) {
  const D = rig.D, ix = (n: string) => rig.ix(n), out: Part[] = [];
  const both = (p: Part) => { out.push(p, p.mirror(rig.swap)); };
  const cloth = (p: Part, c: number, s: number, cell?: number, su = 1, sv = 1, m?: Mask) => {
    p.paint(cell != null ? 0xffffff : c, cell != null ? [0.66, 0.54, 0.74] : s, m);
    if (cell != null) p.cell(cell, su, sv);
    return p;
  };

  /* torso */
  const n = S.torsoY.length;
  const torso = tube(S.torsoY.map((y, i) => [0, y, 0.004 * Math.sin((i / n) * 3)] as V3), S.torsoY.map((_, i) => [S.torsoX[i], S.torsoZ[i]] as [number, number]), { seg: 30, rings: 30, e: 2.25, a: 'flat', b: 0.2 });
  cloth(torso, S.top, S.topS, S.topCell, 1, 1).folds(0.17, [13, 25, 9]);
  const [hy, sy, cy] = [D.hip + 0.03, (D.spine + D.chest) / 2, D.chest];
  torso.bind(([, y]) => {
    const a = ss(hy, sy, y), b = ss(sy, cy, y);
    return [[ix('hips'), 1 - a], [ix('spine'), a * (1 - b)], [ix('chest'), b]];
  });
  out.push(torso);

  /* neck */
  const nk = tube([[0, D.neck - 0.035, -0.012], [0, D.neck + 0.03, -0.009], [0, D.head + 0.03, 0]], [0.046 * S.fat, 0.041 * S.fat, 0.043 * S.fat], { seg: 18, a: 'open', b: 'open' })
    .paint(S.skin, S.skinS).touch(([, y, z]) => (y > D.neck + 0.012 && z > -0.02 ? { bias: 0.1 } : undefined))
    .bind(blendY(ix('head'), ix('neck'), D.head - 0.01, 0.02));
  out.push(nk);

  /* arms */
  const x = D.shX, y0 = D.shY, e = y0 - D.ua, w = e - D.fa, f = S.fat, z0 = -0.006;
  both(tube([[x - 0.004, y0, z0], [x + 0.004, y0 - 0.07, z0], [x, y0 - 0.15, z0], [x, e, z0 - 0.004], [x, e - 0.05, z0], [x, e - 0.12, z0], [x, w - 0.01, z0]],
    [0.045 * f, 0.047 * f, 0.042 * f, 0.035 * f, 0.0395 * f, 0.034 * f, 0.026], { seg: 16, rings: 24 })
    .paint(S.skin, S.skinS).bind(blendY(ix('uaL'), ix('faL'), e, 0.04)));
  const sl = S.sleeve;
  both(cloth(tube([[x - 0.066, y0 + 0.012, 0], [x - 0.008, y0 + 0.004, 0], [x + 0.012, y0 - sl * 0.45, 0], [x + 0.014, y0 - sl, 0]],
    [0.054 * f, 0.062 * f, 0.062 * f, 0.07 * f], { seg: 20, rings: 12, b: 'open' }), S.top, S.topS, S.topCell, 0.6, 0.35).folds(0.16, [20, 30, 12], 1)
    .bind(([px, py]) => { const k = ss(x - 0.075, x - 0.01, px) * 0.75 + 0.25 * ss(y0, y0 - 0.06, py); return [[ix('uaL'), k], [ix('chest'), 1 - k]]; }));

  /* hands: gloved for the son, bare for mum */
  const hc = S.glove ?? S.skin, hs = S.gloveS ?? S.skinS, g = S.glove ? 1.16 : 1;
  const palm = tube([[x, w + 0.005, z0], [x, w - 0.03, z0], [x, w - 0.07, z0], [x, w - 0.094, z0]], [[0.021 * g, 0.026 * g], [0.0195 * g, 0.037 * g], [0.018 * g, 0.041 * g], [0.0155 * g, 0.039 * g]], { seg: 16, rings: 10, e: 2.6 });
  both(palm.paint(hc, hs).bind(ix('haL')));
  const fy = w - 0.092;
  for (const [fz, len] of [[0.03, 0.07], [0.0105, 0.079], [-0.0095, 0.074], [-0.0285, 0.059]]) {
    const z = z0 + fz * g, L = len * (S.glove ? 1.08 : 1);
    both(tube([[x, fy + 0.014, z], [x, fy - L * 0.3, z], [x, fy - L * 0.65, z], [x, fy - L, z]], [0.0112 * g, 0.0112 * g, 0.0105 * g, 0.0092 * g], { seg: 10, rings: 9 })
      .paint(hc, hs, { line: 0.72 }).bind(([, py]) => {
        const a = ss(fy + 0.01, fy - 0.008, py), b = ss(fy - 0.032, fy - 0.048, py);
        return [[ix('haL'), 1 - a], [ix('f1L'), a * (1 - b)], [ix('f2L'), b]];
      }));
  }
  both(tube([[x - 0.004, w - 0.024, z0 + 0.024 * g], [x - 0.007, w - 0.046, z0 + 0.047 * g], [x - 0.009, w - 0.077, z0 + 0.058 * g]], [0.0135 * g, 0.0128 * g, 0.0105 * g], { seg: 10, rings: 7 }).paint(hc, hs, { line: 0.75 }).bind(ix('tbL')));
  if (S.glove) {
    const ry = w + 0.12;
    const cuff = tube([[x, ry, z0], [x, ry - 0.04, z0], [x, w + 0.03, z0], [x, w - 0.004, z0]], [0.05, 0.0445, 0.034, 0.0305], { seg: 22, rings: 12, a: 'open', b: 'open' })
      .paint(hc, hs).folds(0.12, [30, 60, 20]).bind(([, py]) => { const k = ss(ry - 0.06, ry - 0.005, py); return [[ix('cuL'), k], [ix('faL'), 1 - k]]; });
    both(cuff);
    both(band([x, ry, z0], 0.049, 0.049, 0.016, 0.0055, { seg: 24, round: 0.5 }).paint(hc, hs).bind(ix('cuL')));
  }

  /* legs */
  const tx = D.thX, hj = D.hip - 0.025, kn = hj - D.th, an = kn - D.sh;
  if (S.longPants) {
    both(cloth(tube([[tx - 0.008, hj + 0.05, 0], [tx + 0.002, hj - 0.1, 0], [tx + 0.006, kn, 0.004], [tx + 0.006, kn - 0.16, -0.004], [tx + 0.006, an + 0.05, 0]],
      [[0.086 * f, 0.105 * f], [0.09 * f, 0.1 * f], [0.074 * f, 0.078 * f], [0.074 * f, 0.078 * f], [0.082 * f, 0.086 * f]], { seg: 22, rings: 24, b: 'open' }), S.bottom, S.bottomS, S.bottomCell, 1, 1).folds(0.18, [12, 20, 9], 2)
      .bind(([, y]) => { const a = ss(hj - 0.06, hj + 0.03, y), b = ss(kn - 0.05, kn + 0.05, y); return [[ix('hips'), a * 0.7], [ix('thL'), (1 - a * 0.7) * b], [ix('shL'), (1 - a * 0.7) * (1 - b)]]; }));
  } else {
    const hem = kn + 0.05;
    both(cloth(tube([[tx - 0.008, hj + 0.03, 0], [tx + 0.002, hj - 0.08, 0], [tx + 0.008, hj - 0.2, 0], [tx + 0.012, hem, 0.004]],
      [[0.08, 0.1], [0.086, 0.099], [0.09, 0.098], [0.101, 0.108]], { seg: 22, rings: 14, b: 'open' }), S.bottom, S.bottomS).folds(0.16, [16, 22, 10], 2)
      .bind(([, y]) => { const a = ss(hj - 0.07, hj + 0.03, y); return [[ix('hips'), a * 0.72], [ix('thL'), 1 - a * 0.72]]; }));
    both(sheet(2, 12, (u, v) => {
      const y = lerp(hem + 0.004, hj - 0.05, v), k = inv(hem, hj, y);
      return [tx + lerp(0.012, 0, k) + lerp(0.1035, 0.087, k), y, (u - 0.5) * -0.034];
    }, 0.004).paint(0xfff7ea, 0xb7accf, { line: 0 }).bind(ix('thL')));
  }
  const pelvis = tube([[0, D.hip + 0.075, 0], [0, D.hip + 0.02, 0], [0, D.hip - 0.05, 0], [0, D.hip - 0.085, 0]], [[S.torsoX[1] * 0.96, S.torsoZ[1] * 0.96], [S.torsoX[0] * 0.98, S.torsoZ[0] * 0.98], [S.torsoX[0] * 0.93, S.torsoZ[0] * 0.95], [0.08 * f, 0.075 * f]], { seg: 26, a: 'flat', b: 0.6 });
  out.push(cloth(pelvis, S.bottom, S.bottomS, S.bottomCell).bind(ix('hips')));
  both(tube([[tx + 0.004, kn + 0.14, 0], [tx + 0.002, kn + 0.05, 0.002], [tx, kn, 0.004], [tx, kn - 0.09, -0.01], [tx, kn - 0.16, -0.009], [tx, an + 0.08, -0.002], [tx, an - 0.02, 0]],
    [0.073 * f, 0.064 * f, 0.056 * f, 0.063 * f, 0.057 * f, 0.039 * f, 0.036], { seg: 16, rings: 22 })
    .paint(S.skin, S.skinS).bind(blendY(ix('thL'), ix('shL'), kn, 0.045)));

  /* feet + honeycomb sandals */
  const ft = ix('ftL');
  both(tube([[tx, an - 0.03, -0.05], [tx, an - 0.03, -0.01], [tx + 0.002, an - 0.04, 0.06], [tx + 0.004, 0.044, 0.125], [tx + 0.004, 0.04, 0.152]],
    [[0.03, 0.034], [0.036, 0.042], [0.041, 0.031], [0.044, 0.018], [0.04, 0.0125]], { seg: 16, rings: 14, ref: [0, 1, 0] }).paint(S.skin, S.skinS).bind(ft));
  [-0.027, -0.0085, 0.0075, 0.0215, 0.034].forEach((o, i) => both(
    ball([0.0165, 0.0118, 0.0112, 0.0105, 0.0098][i], 0.0115, 0.017, 10, 7).at(tx + o + 0.002, 0.042, 0.163 - [0, 0.001, 0.005, 0.012, 0.022][i]).paint(S.skin, S.skinS, { line: 0.6 }).bind(ft)));
  const foot: [number, number][] = [[0, -0.088], [0.028, -0.078], [0.041, -0.045], [0.041, 0], [0.047, 0.05], [0.055, 0.1], [0.053, 0.145], [0.037, 0.18], [0.006, 0.193], [-0.028, 0.186], [-0.047, 0.154], [-0.051, 0.1], [-0.043, 0.05], [-0.039, 0], [-0.039, -0.045], [-0.028, -0.078]];
  both(prism(foot.map(([a, b]) => [a + tx, b]), 0, 0.03, 0.006).paint(S.sandal, S.sandalS).bind(ft));
  both(sheet(14, 5, (u, v) => {
    const a = lerp(-6, 186, u) * DEG, k = 1 - v * 0.24;
    return [tx + 0.002 + Math.cos(a) * 0.0565, 0.026 + Math.sin(a) * 0.056 * k, lerp(0.022, 0.118, v)];
  }, 0.007).paint(0xffffff, [0.78, 0.64, 0.66]).cell(CELL.comb, 1, 0.62).bind(ft));
  return out;
}

/* ------------------------------------------------------------------ head */

const profile = (r: number) => {
  const T = [ // y, half width, front z, back z
    [-0.022, 0.004, 0.07, 0.06], [-0.019, 0.017 + r * 0.012, 0.0825, 0.045], [-0.008, 0.0345 + r * 0.012, 0.0895, 0.018], [0.008, 0.0485 + r * 0.012, 0.0925, -0.014],
    [0.026, 0.0605 + r * 0.011, 0.094, -0.045], [0.046, 0.0695 + r * 0.008, 0.0945, -0.07], [0.068, 0.0755 + r * 0.004, 0.0945, -0.088], [0.092, 0.079, 0.095, -0.1],
    [0.118, 0.0805, 0.0965, -0.107], [0.145, 0.0795, 0.096, -0.108], [0.17, 0.0745, 0.09, -0.102], [0.192, 0.064, 0.077, -0.088], [0.21, 0.048, 0.057, -0.066], [0.221, 0.028, 0.033, -0.04], [0.226, 0.003, 0.005, -0.01],
  ];
  return [0, 1, 2, 3].map((k) => T.map((q) => q[k]));
};

/** Hair base that hugs the skull: offsets the head loft above a hairline that drops towards the nape. */
export function scalp(line: (a: number) => number, k = 1.05, r = 0) {
  const c = profile(r), NY = 60;
  const at = (y: number) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (cr(c[0], m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  return Part.grid(48, NY, (u, v) => {
    const a = u * TAU, sn = Math.cos(a), cs = Math.sin(a), y = lerp(line(a), 0.2262, v), t = at(y);
    const w = Math.max(0.0005, cr(c[1], t)), zf = cr(c[2], t), zb = cr(c[3], t), zc = lerp(zb, zf, 0.46), e = sn > 0 ? 2.35 : 2.05;
    const x = Math.sign(cs) * Math.abs(cs) ** (2 / e) * w, z = zc + Math.sign(sn) * Math.abs(sn) ** (2 / e) * (sn > 0 ? zf - zc : zc - zb);
    return [x * k, y + (y - 0.1) * (k - 1) * 0.6, (z + 0.008) * k - 0.008];
  });
}

/** Anime head: lofted profile, sculpted nose, shading normals transferred from an ellipsoid. */
export function buildHead(skin: number, skinS: number, o: { round?: number; scale: number; at: V3 }) {
  const c = profile(o.round ?? 0), R = 46, N = 56, rings: V3[][] = [];
  for (let j = 0; j <= R; j++) {
    const t = j / R, y = cr(c[0], t), w = Math.max(0.0005, cr(c[1], t)), zf = cr(c[2], t), zb = cr(c[3], t), zc = lerp(zb, zf, 0.46);
    const l: V3[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, cs = Math.cos(a), sn = Math.sin(a), fr = sn > 0, e = fr ? 2.35 : 2.05;
      const x = Math.sign(cs) * Math.abs(cs) ** (2 / e) * w;
      let z = zc + Math.sign(sn) * Math.abs(sn) ** (2 / e) * (fr ? zf - zc : zc - zb);
      if (fr) {
        const ax = Math.abs(x);
        const nose = y > 0.052 ? inv(0.092, 0.054, y) ** 1.5 : inv(0.043, 0.052, y);
        z += 0.0135 * Math.exp(-((x / 0.0075) ** 2)) * nose;
        z -= 0.0042 * Math.exp(-(((ax - 0.034) / 0.019) ** 2) - ((y - 0.08) / 0.015) ** 2);
        z += 0.0018 * Math.exp(-((x / 0.017) ** 2) - ((y - 0.029) / 0.012) ** 2);
      }
      l.push([x, y, z]);
    }
    rings.push(l);
  }
  const head = Part.rings(rings).paint(skin, skinS).proxy([0, 0.088, -0.012], [0.09, 0.14, 0.108], 0.86);
  head.touch(([x, y, z]) => {
    const front = z > 0.035;
    return {
      spec: front ? 1 : 0,
      // erase the hull over nose, eyes and mouth; keep it on jaw and skull
      line: front && Math.abs(x) < 0.05 && y > 0.004 ? 0 : 1,
      push: front && y > 0 ? 0.01 : 0,
      // under-jaw always falls in shade, cheeks stay clean
      bias: y < -0.012 ? 0.2 : front ? 0.56 : 0.5,
    };
  });
  head.uv(([x, y]) => [(x - FACE.x0) / FACE.w, (y - FACE.y0) / FACE.h]);
  const parts = [head];
  for (const s of [1, -1]) {
    const ear = ball(0.011, 0.03, 0.019, 14, 10).rot(-8, 0, s * -10).at(s * 0.082, 0.072, -0.008).paint(skin, skinS);
    ear.touch(([, , z], n) => (n[0] * s > 0.55 && z > -0.018 ? { bias: 0.16 } : undefined)).uv(() => [-1, -1]);
    parts.push(ear);
  }
  const M = new THREE.Matrix4().makeTranslation(...o.at).scale(new THREE.Vector3(o.scale, o.scale, o.scale));
  return parts.map((p) => p.xf(M));
}

/** One spiky hair lock with a lens cross-section. */
export function lock(C: V3, b: V3, d: V3, len: number, w: number, th: number, bend: V3 = [0, 0, 0]) {
  const L = Math.hypot(...d) || 1, q = d.map((x) => x / L) as V3;
  const at = (s: number, k: number): V3 => [b[0] + q[0] * len * s + bend[0] * k, b[1] + q[1] * len * s + bend[1] * k, b[2] + q[2] * len * s + bend[2] * k];
  const ref: V3 = [b[0] - C[0], b[1] - C[1], b[2] - C[2]];
  return tube([at(-0.12, 0), at(0.22, 0.05), at(0.52, 0.3), at(0.8, 0.66), at(1, 1)], [[w * 0.72, th * 0.9], [w, th], [w * 0.8, th * 0.82], [w * 0.4, th * 0.45], [0.0008, 0.0008]], { seg: 10, rings: 12, ref, e: 1.6, a: 'flat', b: 'open' });
}

export const roundBox = box;
