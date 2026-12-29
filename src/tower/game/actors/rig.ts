import * as THREE from 'three';
import { clamp, DEG, lerp } from '../core/math';

/** Rest-pose measurements, metres. */
export interface Dims {
  hip: number; spine: number; chest: number; neck: number; head: number;
  shX: number; shY: number; ua: number; fa: number;
  thX: number; th: number; sh: number; ank: number;
}

/* Pose = flat float array so blending is one loop. Angles in degrees, positions in root space. */
export const F = {
  hip: 0, hipR: 3, spine: 6, chest: 9, neck: 12, head: 15,
  fl: 18, fr: 23, // x y z pitch yaw
  hl: 28, hr: 31, el: 34, er: 37, hlR: 40, hrR: 43, cl: 46, cr: 47,
  w: 48, // x y z azimuth elevation roll
  gl: 54, gr: 55, gp: 56, // grip weights + grip offsets (left, right) along the shaft
  kl: 58, kr: 61, sq: 64, cu: 65, // knee poles, squash, cuff stretch
} as const;
export const POSE_LEN = 66;
export type Pose = Float32Array;
export type PoseSpec = { [K in keyof typeof F]?: number | number[] };

const REST_SPEC: PoseSpec = {
  fl: [0.1, 0, 0.02, 0, 10], fr: [-0.1, 0, 0.02, 0, -10],
  hl: [0.25, 0.82, 0.05], hr: [-0.25, 0.82, 0.05], el: [0.5, 0, -1], er: [-0.5, 0, -1],
  cl: 0.35, cr: 0.35, w: [0, 1, 0.3, 0, 0, 0], gp: [0.08, -0.3], kl: [0.18, 0, 1], kr: [-0.18, 0, 1],
};

export function pose(s: PoseSpec, base?: Pose): Pose {
  const o = base ? new Float32Array(base) : new Float32Array(POSE_LEN);
  const put = (q: PoseSpec) => {
    for (const k in q) {
      const v = q[k as keyof PoseSpec]!, at = F[k as keyof typeof F];
      if (typeof v === 'number') o[at] = v;
      else for (let i = 0; i < v.length; i++) o[at + i] = v[i];
    }
  };
  if (!base) put(REST_SPEC);
  put(s);
  return o;
}
export const mix = (out: Pose, a: Pose, b: Pose, t: number) => {
  for (let i = 0; i < POSE_LEN; i++) out[i] = lerp(a[i], b[i], t);
  return out;
};

export interface Key { t: number; p: Pose; e?: (t: number) => number }
export function sample(out: Pose, k: Key[], t: number) {
  if (t <= k[0].t) return out.set(k[0].p), out;
  for (let i = 1; i < k.length; i++)
    if (t <= k[i].t) {
      const u = (t - k[i - 1].t) / (k[i].t - k[i - 1].t);
      return mix(out, k[i - 1].p, k[i].p, k[i].e ? k[i].e!(u) : u);
    }
  out.set(k[k.length - 1].p);
  return out;
}

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const eul = new THREE.Euler(0, 0, 0, 'YXZ');
const X = V(), Z = V(), M = new THREE.Matrix4();
const d = V(), pl = V(), ud = V(), ld = V(), el = V(), y = V(), t1 = V(), t2 = V(), ax = V();
const q1 = Q(), q2 = Q(), uq = Q(), lq = Q(), hq = Q();

const basis = (out: THREE.Quaternion, yy: THREE.Vector3, hint: THREE.Vector3) => {
  X.crossVectors(yy, hint);
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0);
  X.normalize(); Z.crossVectors(X, yy).normalize();
  return out.setFromRotationMatrix(M.makeBasis(X, yy, Z));
};

export type BoneName = string;

export class Rig {
  root = new THREE.Group();
  weapon = new THREE.Group();
  bones: THREE.Bone[] = [];
  b: Record<BoneName, THREE.Bone> = {};
  rest: Record<BoneName, THREE.Vector3> = {};
  skeleton!: THREE.Skeleton;
  /** whole-body scale: milk or hot laundry */
  size = 1;

  constructor(public D: Dims) {
    const { D: d0 } = this;
    const add = (n: string, parent: string | null, p: [number, number, number]) => {
      const b = new THREE.Bone();
      b.name = n;
      this.rest[n] = new THREE.Vector3(...p);
      this.b[n] = b;
      this.bones.push(b);
      if (parent) { this.b[parent].add(b); b.position.copy(this.rest[n]).sub(this.rest[parent]); }
      else { this.root.add(b); b.position.copy(this.rest[n]); }
    };
    add('hips', null, [0, d0.hip, 0]);
    add('spine', 'hips', [0, d0.spine, 0]);
    add('chest', 'spine', [0, d0.chest, 0]);
    add('neck', 'chest', [0, d0.neck, -0.01]);
    add('head', 'neck', [0, d0.head, 0]);
    add('hair', 'head', [0, d0.head + 0.12, -0.02]);
    for (const [s, n] of [[1, 'L'], [-1, 'R']] as const) {
      const x = d0.shX * s, e = d0.shY - d0.ua, w = e - d0.fa;
      add(`ua${n}`, 'chest', [x, d0.shY, -0.006]);
      add(`fa${n}`, `ua${n}`, [x, e, -0.006]);
      add(`cu${n}`, `fa${n}`, [x, w + 0.11, -0.006]);
      add(`ha${n}`, `fa${n}`, [x, w, -0.006]);
      add(`f1${n}`, `ha${n}`, [x, w - 0.092, -0.006]);
      add(`f2${n}`, `f1${n}`, [x, w - 0.132, -0.006]);
      add(`tb${n}`, `ha${n}`, [x - s * 0.006, w - 0.03, 0.026]);
      const tx = d0.thX * s, hy = d0.hip - 0.025;
      add(`th${n}`, 'hips', [tx, hy, 0]);
      add(`sh${n}`, `th${n}`, [tx, hy - d0.th, 0]);
      add(`ft${n}`, `sh${n}`, [tx, hy - d0.th - d0.sh, 0]);
    }
    add('ap1', 'hips', [0, d0.hip + 0.08, 0.09]);
    add('ap2', 'ap1', [0, d0.hip - 0.12, 0.12]);
    this.root.add(this.weapon);
    this.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
  }

  ix(n: string) { return this.bones.indexOf(this.b[n]); }
  /** Swap L/R indices when mirroring geometry. */
  swap = (i: number) => {
    const n = this.bones[i].name, e = n.slice(-1);
    return e === 'L' ? this.ix(`${n.slice(0, -1)}R`) : e === 'R' ? this.ix(`${n.slice(0, -1)}L`) : i;
  };

  skin(geo: THREE.BufferGeometry, mats: THREE.Material[]) {
    for (const m of mats) {
      const s = new THREE.SkinnedMesh(geo, m);
      s.bind(this.skeleton, new THREE.Matrix4());
      s.frustumCulled = false;
      this.root.add(s);
    }
  }

  private pos: Record<string, THREE.Vector3> = { hips: V(), spine: V(), chest: V() };
  private quat: Record<string, THREE.Quaternion> = { hips: Q(), spine: Q(), chest: Q() };
  private joint(out: THREE.Vector3, parent: 'hips' | 'chest', n: string) {
    return out.copy(this.rest[n]).sub(this.rest[parent]).applyQuaternion(this.quat[parent]).add(this.pos[parent]);
  }

  private limb(parent: 'hips' | 'chest', up: string, lo: string, L1: number, L2: number, target: THREE.Vector3, pole: THREE.Vector3, sgn: number) {
    const a = this.joint(t1, parent, up);
    d.subVectors(target, a);
    const dist = clamp(d.length(), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002);
    d.normalize();
    pl.copy(pole).addScaledVector(d, -pole.dot(d));
    if (pl.lengthSq() < 1e-6) pl.set(0, 0, 1);
    pl.normalize();
    const c = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), s = Math.sqrt(1 - c * c);
    ud.copy(d).multiplyScalar(c).addScaledVector(pl, s);
    el.copy(a).addScaledVector(ud, L1);
    ld.copy(a).addScaledVector(d, dist).sub(el).normalize();
    pl.multiplyScalar(sgn);
    basis(uq, y.copy(ud).negate(), pl);
    // hinge axis is shared, so the lower segment reuses the same X
    X.set(1, 0, 0).applyQuaternion(uq);
    Z.crossVectors(X, y.copy(ld).negate()).normalize();
    lq.setFromRotationMatrix(M.makeBasis(X, y, Z));
    this.b[up].quaternion.copy(q1.copy(this.quat[parent]).invert().multiply(uq));
    this.b[lo].quaternion.copy(q1.copy(uq).invert().multiply(lq));
  }

  apply(p: Pose) {
    const { b, D } = this;
    const E = (o: number) => eul.set(p[o] * DEG, p[o + 1] * DEG, p[o + 2] * DEG);
    b.hips.position.set(p[0], D.hip + p[1], p[2]);
    b.hips.quaternion.setFromEuler(E(F.hipR));
    b.spine.quaternion.setFromEuler(E(F.spine));
    b.chest.quaternion.setFromEuler(E(F.chest));
    b.neck.quaternion.setFromEuler(E(F.neck));
    b.head.quaternion.setFromEuler(E(F.head));
    this.pos.hips.copy(b.hips.position);
    this.quat.hips.copy(b.hips.quaternion);
    this.pos.spine.copy(b.spine.position).applyQuaternion(this.quat.hips).add(this.pos.hips);
    this.quat.spine.copy(this.quat.hips).multiply(b.spine.quaternion);
    this.pos.chest.copy(b.chest.position).applyQuaternion(this.quat.spine).add(this.pos.spine);
    this.quat.chest.copy(this.quat.spine).multiply(b.chest.quaternion);

    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R', o = s > 0 ? F.fl : F.fr, k = s > 0 ? F.kl : F.kr;
      hq.setFromEuler(eul.set(p[o + 3] * DEG, p[o + 4] * DEG, 0));
      t2.set(0, D.ank, 0).applyQuaternion(hq).add(el.set(p[o], p[o + 1], p[o + 2]));
      ax.set(p[k], p[k + 1], p[k + 2]).normalize();
      this.limb('hips', `th${n}`, `sh${n}`, D.th, D.sh, t2, ax, 1);
      b[`ft${n}`].quaternion.copy(q1.copy(lq).invert().multiply(hq));
    }

    // weapon shaft: local +Y points along azimuth/elevation
    const w = F.w, az = p[w + 3] * DEG, ev = p[w + 4] * DEG;
    this.weapon.position.set(p[w], p[w + 1], p[w + 2]);
    this.weapon.quaternion.setFromEuler(eul.set(Math.PI / 2 - ev, az, 0)).multiply(q1.setFromAxisAngle(y.set(0, 1, 0), p[w + 5] * DEG));
    const axis = V().set(0, 1, 0).applyQuaternion(this.weapon.quaternion);

    for (const s of [1, -1]) {
      const L = s > 0, n = L ? 'L' : 'R', h = L ? F.hl : F.hr, e = L ? F.el : F.er, r = L ? F.hlR : F.hrR;
      const g = clamp(p[L ? F.gl : F.gr]), pole = ax.set(p[e], p[e + 1], p[e + 2]).normalize();
      const free = V().set(p[h], p[h + 1], p[h + 2]);
      const grip = V().copy(this.weapon.position).addScaledVector(axis, p[F.gp + (L ? 0 : 1)]);
      const target = V().lerpVectors(free, grip, g);
      this.limb('chest', `ua${n}`, `fa${n}`, D.ua, D.fa, target, pole, -1);
      hq.copy(lq).multiply(q2.setFromEuler(E(r)));
      if (g > 0) {
        // refine: seat the palm on the shaft, fingers continue the forearm direction
        for (let it = 0; it < 2; it++) {
          const fd = V().copy(ld).addScaledVector(axis, -ld.dot(axis)).normalize();
          y.copy(fd).negate();
          X.crossVectors(y, axis).normalize();
          q2.setFromRotationMatrix(M.makeBasis(X, y, axis));
          const off = V().set(-0.026 * s, -0.082, 0).applyQuaternion(q2);
          target.lerpVectors(free, grip.clone().sub(off), g);
          this.limb('chest', `ua${n}`, `fa${n}`, D.ua, D.fa, target, pole, -1);
        }
        hq.copy(lq).multiply(q1.setFromEuler(E(r))).slerp(q2, g);
      }
      b[`ha${n}`].quaternion.copy(q1.copy(lq).invert().multiply(hq));
      const c = Math.max(p[L ? F.cl : F.cr], g * 1.0);
      b[`f1${n}`].quaternion.setFromEuler(eul.set(0, 0, -s * c * 78 * DEG));
      b[`f2${n}`].quaternion.setFromEuler(eul.set(0, 0, -s * c * 92 * DEG));
      b[`tb${n}`].quaternion.setFromEuler(eul.set(c * 34 * DEG, 0, -s * c * 46 * DEG));
    }
    const cu = p[F.cu], cb = b.cuL;
    cb.position.copy(this.rest.cuL).sub(this.rest.faL);
    cb.position.y += cu * 0.05; cb.position.x -= cu * 0.1; cb.position.z += cu * 0.055;
    cb.scale.setScalar(1 + cu * 0.45);
    const q = p[F.sq];
    this.root.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5).multiplyScalar(this.size);
  }
}
