import * as THREE from 'three';
import { DEG, TAU } from '../core/math';

/**
 * Procedural modelling kit. Plays the role of the DCC tool: lofts, custom shading normals
 * (proxy transfer), painted vertex masks and welded hull normals for the inverted-hull outline.
 */
export type V3 = [number, number, number];
export type Col = number | V3;

export const rgb = (h: Col): V3 =>
  Array.isArray(h) ? h : [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

/** Default shade tint: multiply + plum shift, so shadows never go grey. */
export const shadeOf = (h: Col, k: V3 = [0.72, 0.58, 0.74]): V3 => {
  const c = rgb(h);
  return [c[0] * k[0], c[1] * k[1], c[2] * k[2]];
};

export const cr = (a: number[], t: number) => {
  const n = a.length - 1;
  const x = Math.min(Math.max(t, 0) * n, n - 1e-6);
  const i = Math.floor(x);
  const f = x - i;
  const p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(n, i + 2)];
  return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3);
};

export interface Mask {
  /** 0.5 neutral, lower = falls into shade sooner, higher = stays lit. */
  bias?: number;
  /** Outline width multiplier. 0 erases the line (nose bridge, eyelids). */
  line?: number;
  /** Pushes the hull away from camera to hide interior lines. */
  push?: number;
  /** Special channel: hair highlight or face projection weight. */
  spec?: number;
}

const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _c = V(), _e1 = V(), _e2 = V(), _fn = V();

export const ATLAS = 4;

export class Part {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  i: number[] = [];
  c: number[] = [];
  s: number[] = [];
  m: number[] = [];
  bi: number[] = [];
  bw: number[] = [];
  textured = false;

  get count() {
    return this.p.length / 3;
  }

  static grid(nu: number, nv: number, f: (u: number, v: number) => V3) {
    const o = new Part();
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        o.p.push(...f(i / nu, j / nv));
        o.t.push(i / nu, j / nv);
      }
    o.quads(nu + 1, nv + 1);
    return o.smooth();
  }

  static rings(r: V3[][]) {
    const o = new Part();
    const S = r[0].length, R = r.length;
    for (let j = 0; j < R; j++)
      for (let i = 0; i <= S; i++) {
        o.p.push(...r[j][i % S]);
        o.t.push(i / S, j / (R - 1));
      }
    o.quads(S + 1, R);
    return o.outward().smooth();
  }

  private quads(w: number, h: number) {
    for (let j = 0; j < h - 1; j++)
      for (let i = 0; i < w - 1; i++) {
        const a = j * w + i, b = a + 1, c = b + w, d = a + w;
        this.i.push(a, b, c, a, c, d);
      }
  }

  static from(g: THREE.BufferGeometry) {
    const o = new Part();
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), T = g.getAttribute('uv');
    for (let k = 0; k < P.count; k++) {
      o.p.push(P.getX(k), P.getY(k), P.getZ(k));
      if (N) o.n.push(N.getX(k), N.getY(k), N.getZ(k));
      o.t.push(T ? T.getX(k) : 0, T ? T.getY(k) : 0);
    }
    if (g.index) o.i = Array.from(g.index.array);
    else for (let k = 0; k < P.count; k++) o.i.push(k);
    return N ? o : o.smooth();
  }

  /** Flip winding when the closed volume is inside-out. */
  outward() {
    let vol = 0;
    const cx = V();
    for (let k = 0; k < this.p.length; k += 3) cx.add(_a.set(this.p[k], this.p[k + 1], this.p[k + 2]));
    cx.divideScalar(this.count);
    for (let k = 0; k < this.i.length; k += 3) {
      this.tri(k);
      _a.sub(cx); _b.sub(cx); _c.sub(cx);
      vol += _a.dot(_e1.crossVectors(_b, _c));
    }
    if (vol < 0) this.flip();
    return this;
  }

  flip() {
    for (let k = 0; k < this.i.length; k += 3) {
      const x = this.i[k + 1];
      this.i[k + 1] = this.i[k + 2];
      this.i[k + 2] = x;
    }
    return this;
  }

  private tri(k: number) {
    const [x, y, z] = [this.i[k] * 3, this.i[k + 1] * 3, this.i[k + 2] * 3];
    _a.set(this.p[x], this.p[x + 1], this.p[x + 2]);
    _b.set(this.p[y], this.p[y + 1], this.p[y + 2]);
    _c.set(this.p[z], this.p[z + 1], this.p[z + 2]);
  }

  private key(k: number) {
    const q = 20000;
    return `${Math.round(this.p[k * 3] * q)},${Math.round(this.p[k * 3 + 1] * q)},${Math.round(this.p[k * 3 + 2] * q)}`;
  }

  /** Angle-weighted normals welded by position. */
  welded(): number[] {
    const acc = new Map<string, V3>();
    const keys = Array.from({ length: this.count }, (_, k) => this.key(k));
    for (let k = 0; k < this.i.length; k += 3) {
      this.tri(k);
      _fn.crossVectors(_e1.subVectors(_b, _a), _e2.subVectors(_c, _a));
      const L = _fn.length();
      if (L < 1e-12) continue;
      _fn.divideScalar(L);
      const P = [_a, _b, _c];
      for (let q = 0; q < 3; q++) {
        _e1.subVectors(P[(q + 1) % 3], P[q]).normalize();
        _e2.subVectors(P[(q + 2) % 3], P[q]).normalize();
        const w = Math.acos(Math.min(1, Math.max(-1, _e1.dot(_e2))));
        const id = keys[this.i[k + q]];
        const v = acc.get(id) ?? [0, 0, 0];
        v[0] += _fn.x * w; v[1] += _fn.y * w; v[2] += _fn.z * w;
        acc.set(id, v);
      }
    }
    const out: number[] = [];
    for (const id of keys) {
      const v = acc.get(id) ?? [0, 1, 0];
      const l = Math.hypot(...v) || 1;
      out.push(v[0] / l, v[1] / l, v[2] / l);
    }
    return out;
  }

  smooth() {
    this.n = this.welded();
    return this;
  }

  /** Smoothing groups by angle. Call before paint/bind. */
  crease(deg = 38) {
    const cos = Math.cos(deg * DEG);
    const faces = new Map<string, V3[]>();
    const fn: (V3 | null)[] = [];
    for (let k = 0; k < this.i.length; k += 3) {
      this.tri(k);
      _fn.crossVectors(_e1.subVectors(_b, _a), _e2.subVectors(_c, _a));
      const L = _fn.length();
      if (L < 1e-12) { fn.push(null); continue; }
      const f: V3 = [_fn.x / L, _fn.y / L, _fn.z / L];
      fn.push(f);
      const seen = new Set<string>();
      for (let q = 0; q < 3; q++) {
        const id = this.key(this.i[k + q]);
        if (seen.has(id)) continue;
        seen.add(id);
        const l = faces.get(id);
        if (l) l.push([f[0] * L, f[1] * L, f[2] * L]);
        else faces.set(id, [[f[0] * L, f[1] * L, f[2] * L]]);
      }
    }
    const np: number[] = [], nn: number[] = [], nt: number[] = [];
    for (let k = 0; k < this.i.length; k += 3) {
      const f = fn[k / 3];
      if (!f) continue;
      for (let q = 0; q < 3; q++) {
        const id = this.i[k + q];
        const v: V3 = [0, 0, 0];
        for (const g of faces.get(this.key(id))!) {
          const l = Math.hypot(...g);
          if ((g[0] * f[0] + g[1] * f[1] + g[2] * f[2]) / l >= cos) { v[0] += g[0]; v[1] += g[1]; v[2] += g[2]; }
        }
        const l = Math.hypot(...v) || 1;
        np.push(this.p[id * 3], this.p[id * 3 + 1], this.p[id * 3 + 2]);
        nn.push(v[0] / l, v[1] / l, v[2] / l);
        nt.push(this.t[id * 2], this.t[id * 2 + 1]);
      }
    }
    this.p = np; this.n = nn; this.t = nt;
    this.i = Array.from({ length: np.length / 3 }, (_, k) => k);
    return this;
  }

  xf(M: THREE.Matrix4) {
    const N = new THREE.Matrix3().getNormalMatrix(M);
    for (let k = 0; k < this.p.length; k += 3) {
      _a.set(this.p[k], this.p[k + 1], this.p[k + 2]).applyMatrix4(M);
      this.p[k] = _a.x; this.p[k + 1] = _a.y; this.p[k + 2] = _a.z;
      _a.set(this.n[k], this.n[k + 1], this.n[k + 2]).applyMatrix3(N).normalize();
      this.n[k] = _a.x; this.n[k + 1] = _a.y; this.n[k + 2] = _a.z;
    }
    if (M.determinant() < 0) this.flip();
    return this;
  }
  at(x: number, y: number, z: number) { return this.xf(new THREE.Matrix4().makeTranslation(x, y, z)); }
  sc(x: number, y = x, z = x) { return this.xf(new THREE.Matrix4().makeScale(x, y, z)); }
  rot(x: number, y = 0, z = 0, o: THREE.EulerOrder = 'YXZ') {
    return this.xf(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x * DEG, y * DEG, z * DEG, o)));
  }

  clone() {
    const o = new Part();
    o.p = [...this.p]; o.n = [...this.n]; o.t = [...this.t]; o.i = [...this.i];
    o.c = [...this.c]; o.s = [...this.s]; o.m = [...this.m];
    o.bi = [...this.bi]; o.bw = [...this.bw]; o.textured = this.textured;
    return o;
  }

  mirror(swap?: (b: number) => number) {
    const o = this.clone();
    for (let k = 0; k < o.p.length; k += 3) { o.p[k] *= -1; o.n[k] *= -1; }
    o.flip();
    if (swap) o.bi = o.bi.map((b, k) => (o.bw[k] > 0 ? swap(b) : b));
    return o;
  }

  paint(c: Col, s?: Col | null, m: Mask = {}) {
    const C = rgb(c), S = s == null ? shadeOf(C) : rgb(s);
    this.c = []; this.s = []; this.m = [];
    for (let k = 0; k < this.count; k++) {
      this.c.push(...C);
      this.s.push(...S);
      this.m.push(m.bias ?? 0.5, m.line ?? 1, m.push ?? 0, m.spec ?? 0);
    }
    return this;
  }

  /** Per-vertex edit after paint(): the "hand painting" pass. */
  touch(f: (p: V3, n: V3, k: number, uv: [number, number]) => { c?: Col; s?: Col; bias?: number; line?: number; push?: number; spec?: number; n?: V3 } | void) {
    for (let k = 0; k < this.count; k++) {
      const r = f(
        [this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]],
        [this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2]],
        k,
        [this.t[k * 2], this.t[k * 2 + 1]],
      );
      if (!r) continue;
      if (r.c != null) {
        const C = rgb(r.c), S = r.s != null ? rgb(r.s) : shadeOf(C);
        for (let q = 0; q < 3; q++) { this.c[k * 3 + q] = C[q]; this.s[k * 3 + q] = S[q]; }
      }
      if (r.bias != null) this.m[k * 4] = r.bias;
      if (r.line != null) this.m[k * 4 + 1] = r.line;
      if (r.push != null) this.m[k * 4 + 2] = r.push;
      if (r.spec != null) this.m[k * 4 + 3] = r.spec;
      if (r.n) {
        const l = Math.hypot(...r.n) || 1;
        for (let q = 0; q < 3; q++) this.n[k * 3 + q] = r.n[q] / l;
      }
    }
    return this;
  }

  /** Custom normals: transfer from an ellipsoid proxy, blended by k. */
  proxy(c: V3, r: V3, k = 1) {
    return this.touch(([x, y, z], n) => {
      const q: V3 = [(x - c[0]) / r[0] ** 2, (y - c[1]) / r[1] ** 2, (z - c[2]) / r[2] ** 2];
      const l = Math.hypot(...q) || 1;
      return { n: [n[0] * (1 - k) + (q[0] / l) * k, n[1] * (1 - k) + (q[1] / l) * k, n[2] * (1 - k) + (q[2] / l) * k] };
    });
  }

  /** Low frequency normal bends so cloth terminators read like drawn folds. */
  folds(amp: number, f: V3, ph = 0) {
    return this.touch(([x, y, z], n) => {
      const a = Math.sin(y * f[1] + Math.sin(x * f[0] + ph) * 1.7 + z * f[2] * 0.6 + ph);
      const b = Math.sin(x * f[0] * 1.3 - y * f[1] * 0.7 + z * f[2] + ph * 2.1);
      return { n: [n[0] + a * amp, n[1] + b * amp * 0.6, n[2] + a * b * amp] };
    });
  }

  /** Map current 0..1 uv into an atlas cell. */
  cell(id: number, su = 1, sv = 1, ou = 0, ov = 0) {
    this.textured = true;
    const cx = id % ATLAS, cy = Math.floor(id / ATLAS), pad = 0.02;
    for (let k = 0; k < this.count; k++) {
      const u = pad + (1 - 2 * pad) * Math.min(1, Math.max(0, this.t[k * 2] * su + ou));
      const v = pad + (1 - 2 * pad) * Math.min(1, Math.max(0, this.t[k * 2 + 1] * sv + ov));
      this.t[k * 2] = (cx + u) / ATLAS;
      this.t[k * 2 + 1] = 1 - (cy + 1 - v) / ATLAS;
    }
    return this;
  }

  uv(f: (p: V3, uv: [number, number]) => [number, number]) {
    for (let k = 0; k < this.count; k++) {
      const r = f([this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]], [this.t[k * 2], this.t[k * 2 + 1]]);
      this.t[k * 2] = r[0];
      this.t[k * 2 + 1] = r[1];
    }
    return this;
  }

  bind(f: number | ((p: V3) => [number, number][])) {
    this.bi = []; this.bw = [];
    for (let k = 0; k < this.count; k++) {
      const w = typeof f === 'number' ? [[f, 1] as [number, number]] : f([this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]]);
      const sum = w.reduce((s, q) => s + q[1], 0) || 1;
      for (let q = 0; q < 4; q++) {
        this.bi.push(w[q]?.[0] ?? 0);
        this.bw.push((w[q]?.[1] ?? 0) / sum);
      }
    }
    return this;
  }
}

/* ---------- primitives ---------- */

interface TubeOpt {
  seg?: number;
  rings?: number;
  /** Approximate direction of the ry axis. */
  ref?: V3;
  /** Superellipse exponent. 2 = ellipse, >2 boxier, <2 diamond. */
  e?: number;
  /** Cap style: 'open', 'flat' or roundness factor. */
  a?: 'open' | 'flat' | number;
  b?: 'open' | 'flat' | number;
}

const se = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** (2 / e);

export function tube(pts: V3[], rad: (number | [number, number])[], o: TubeOpt = {}) {
  const { seg = 14, rings = (pts.length - 1) * 4, ref = [0, 0, 1], e = 2, a = 1, b = 1 } = o;
  const col = (q: number) => pts.map((p) => p[q]);
  const X = col(0), Y = col(1), Z = col(2);
  const RX = rad.map((r) => (Array.isArray(r) ? r[0] : r)), RY = rad.map((r) => (Array.isArray(r) ? r[1] : r));
  const P = (t: number) => new THREE.Vector3(cr(X, t), cr(Y, t), cr(Z, t));
  const R = new THREE.Vector3(...ref);
  const out: V3[][] = [];
  const ring = (c: THREE.Vector3, T: THREE.Vector3, rx: number, ry: number) => {
    const A = V().crossVectors(R, T);
    if (A.lengthSq() < 1e-6) A.set(1, 0, 0);
    A.normalize();
    const B = V().crossVectors(T, A).normalize();
    const l: V3[] = [];
    for (let i = 0; i < seg; i++) {
      const g = (i / seg) * TAU, x = se(Math.cos(g), e) * rx, y = se(Math.sin(g), e) * ry;
      l.push([c.x + A.x * x + B.x * y, c.y + A.y * x + B.y * y, c.z + A.z * x + B.z * y]);
    }
    return l;
  };
  const tan = (t: number) => P(Math.min(1, t + 0.02)).sub(P(Math.max(0, t - 0.02))).normalize();
  const cap = (t: number, dir: number, k: number) => {
    const c = P(t), T = tan(t), rx = Math.max(1e-4, cr(RX, t)), ry = Math.max(1e-4, cr(RY, t)), m = Math.min(rx, ry);
    const l: V3[][] = [];
    for (let q = 1; q <= 4; q++) {
      const ph = (q / 4) * Math.PI * 0.5;
      const s = Math.max(1e-4, Math.cos(ph));
      l.push(ring(c.clone().addScaledVector(T, dir * Math.sin(ph) * m * k), T, rx * s, ry * s));
    }
    return l;
  };
  if (a === 'flat') out.push(ring(P(0), tan(0), 1e-5, 1e-5));
  else if (typeof a === 'number') out.push(...cap(0, -1, a).reverse());
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    out.push(ring(P(t), tan(t), Math.max(1e-5, cr(RX, t)), Math.max(1e-5, cr(RY, t))));
  }
  if (b === 'flat') out.push(ring(P(1), tan(1), 1e-5, 1e-5));
  else if (typeof b === 'number') out.push(...cap(1, 1, b));
  return Part.rings(out);
}

export const ball = (rx: number, ry = rx, rz = rx, seg = 16, r = 10) =>
  Part.grid(seg, r, (u, v) => {
    const a = u * TAU, b = (v - 0.5) * Math.PI;
    return [Math.cos(a) * Math.cos(b) * rx, Math.sin(b) * ry, Math.sin(a) * Math.cos(b) * rz];
  }).outward().smooth();

export function box(w: number, h: number, d: number, r = 0.02, s = 2) {
  const o = new Part();
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...H);
  const line = (k: number) => {
    if (r <= 0) return [-H[k], H[k]];
    const l: number[] = [];
    for (let i = 0; i <= s; i++) l.push(-H[k] + r * (1 - Math.cos((i / s) * Math.PI * 0.5)));
    for (let i = 0; i <= s; i++) l.push(H[k] - r + r * Math.sin((i / s) * Math.PI * 0.5));
    return l;
  };
  for (let k = 0; k < 3; k++)
    for (const sg of [1, -1]) {
      const U = (k + 1) % 3, W = (k + 2) % 3, lu = line(U), lw = line(W), base = o.count;
      for (const b of lw)
        for (const a of lu) {
          const p = [0, 0, 0], q = [0, 0, 0];
          p[k] = H[k] * sg; p[U] = a; p[W] = b;
          for (let z = 0; z < 3; z++) q[z] = Math.min(H[z] - r, Math.max(-(H[z] - r), p[z]));
          let n = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
          const l = Math.hypot(...n);
          if (l < 1e-9) { n = [0, 0, 0]; n[k] = sg; } else n = n.map((x) => x / l);
          o.p.push(q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r);
          if (r <= 0) o.p.splice(-3, 3, p[0], p[1], p[2]);
          o.n.push(n[0], n[1], n[2]);
          const uu = (a + H[U]) / (2 * H[U]), vv = (b + H[W]) / (2 * H[W]);
          // orient so textures stand upright on side faces
          if (k === 2) o.t.push(sg > 0 ? uu : 1 - uu, vv);
          else if (k === 0) o.t.push(sg > 0 ? 1 - vv : vv, uu);
          else o.t.push(vv, sg > 0 ? 1 - uu : uu);
        }
      const w2 = lu.length;
      for (let j = 0; j < lw.length - 1; j++)
        for (let i = 0; i < w2 - 1; i++) {
          const a = base + j * w2 + i, b = a + 1, c = b + w2, e = a + w2;
          if (sg > 0) o.i.push(a, b, c, a, c, e);
          else o.i.push(a, c, b, a, e, c);
        }
    }
  return o;
}

export const lathe = (prof: [number, number][], seg = 20, crease = 38) => {
  const p = Part.rings(
    prof.map(([r, y]) =>
      Array.from({ length: seg }, (_, i) => {
        const a = (i / seg) * TAU;
        return [Math.cos(a) * Math.max(r, 1e-5), y, Math.sin(a) * Math.max(r, 1e-5)] as V3;
      }),
    ),
  );
  return crease ? p.crease(crease) : p;
};

export const cyl = (r: number, h: number, seg = 16, r2 = r) => lathe([[0, 0], [r, 0], [r2, h], [0, h]], seg);

/** Extruded footprint in XZ with a small bevel. */
export function prism(pts: [number, number][], y0: number, y1: number, bev = 0.004) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const ring = (k: number, y: number): V3[] => pts.map(([x, z]) => {
    const l = Math.hypot(x - cx, z - cz) || 1, f = Math.max(0, 1 - k / l);
    return [cx + (x - cx) * f, y, cz + (z - cz) * f];
  });
  const dot: V3[] = pts.map(() => [cx, y0, cz]), top: V3[] = pts.map(() => [cx, y1, cz]);
  return Part.rings([dot, ring(bev, y0), ring(0, y0 + bev), ring(0, y1 - bev), ring(bev, y1), top]).crease(32);
}

/** Thin solid sheet (cloth) built from a parametric surface. */
export function sheet(nu: number, nv: number, f: (u: number, v: number) => V3, th = 0.004) {
  const g = Part.grid(nu, nv, f), o = new Part(), N = g.count;
  for (const s of [1, -1])
    for (let k = 0; k < N; k++) {
      for (let q = 0; q < 3; q++) o.p.push(g.p[k * 3 + q] + g.n[k * 3 + q] * th * 0.5 * s);
      for (let q = 0; q < 3; q++) o.n.push(g.n[k * 3 + q] * s);
      o.t.push(g.t[k * 2], g.t[k * 2 + 1]);
    }
  for (let k = 0; k < g.i.length; k += 3) {
    o.i.push(g.i[k], g.i[k + 1], g.i[k + 2]);
    o.i.push(g.i[k] + N, g.i[k + 2] + N, g.i[k + 1] + N);
  }
  const w = nu + 1, edge = (a: number, b: number) => o.i.push(a, a + N, b, b, a + N, b + N);
  for (let i = 0; i < nu; i++) { edge(i, i + 1); edge(nv * w + i + 1, nv * w + i); }
  for (let j = 0; j < nv; j++) { edge((j + 1) * w, j * w); edge(j * w + nu, (j + 1) * w + nu); }
  return o;
}

/* ---------- assembly ---------- */

const WHITE_UV: [number, number] = [0.5 / ATLAS, 1 - 0.5 / ATLAS];

export function build(parts: Part[], skinned = false, keepUv = false) {
  const g = new THREE.BufferGeometry();
  const p: number[] = [], n: number[] = [], t: number[] = [], c: number[] = [], s: number[] = [], m: number[] = [], h: number[] = [], i: number[] = [], bi: number[] = [], bw: number[] = [];
  let off = 0;
  for (const q of parts) {
    if (!q.c.length) q.paint(0xffffff);
    const hull = q.welded();
    const push = (d: number[], x: number[]) => { for (let k = 0; k < x.length; k++) d.push(x[k]); };
    push(p, q.p); push(n, q.n); push(c, q.c); push(s, q.s); push(m, q.m); push(h, hull);
    if (q.textured || keepUv) push(t, q.t);
    else for (let k = 0; k < q.count; k++) t.push(...WHITE_UV);
    for (const x of q.i) i.push(x + off);
    if (skinned) {
      if (!q.bi.length) q.bind(0);
      push(bi, q.bi); push(bw, q.bw);
    }
    off += q.count;
  }
  const f = (a: number[], k: number) => new THREE.Float32BufferAttribute(a, k);
  g.setAttribute('position', f(p, 3));
  g.setAttribute('normal', f(n, 3));
  g.setAttribute('uv', f(t, 2));
  g.setAttribute('aCol', f(c, 3));
  g.setAttribute('aShd', f(s, 3));
  g.setAttribute('aMsk', f(m, 4));
  g.setAttribute('aHull', f(h, 3));
  if (skinned) {
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bi, 4));
    g.setAttribute('skinWeight', f(bw, 4));
  }
  g.setIndex(i);
  return g;
}
