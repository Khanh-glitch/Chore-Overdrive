import * as THREE from 'three';

/**
 * Character-space posing. Rotations are written in the character's own axes
 * (X = left, Y = up, Z = forward), independent from whatever roll Blender gave the bones:
 *   -X swings a limb forward, left arm Z = -45 drops it from the A-pose to the hip.
 */
export type E3 = [number, number, number];
export type Pose = Record<string, E3>;

interface Info { bone: THREE.Object3D; parent: string | null; lq: THREE.Quaternion; lp: THREE.Vector3; wq: THREE.Quaternion; wqi: THREE.Quaternion; wp: THREE.Vector3; cq: THREE.Quaternion; cp: THREE.Vector3 }

const D2R = Math.PI / 180;
const e = new THREE.Euler();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3();
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();

/** Rotation taking the frame (a0,b0) onto (a1,b1). First axis is exact, second is orthogonalised. */
export function frameQ(a0: THREE.Vector3, b0: THREE.Vector3, a1: THREE.Vector3, b1: THREE.Vector3, out = new THREE.Quaternion()) {
  const basis = (a: THREE.Vector3, b: THREE.Vector3, m: THREE.Matrix4) => {
    const x = v4.copy(a).normalize();
    const y = v5.copy(b).addScaledVector(x, -b.dot(x)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    return m.makeBasis(x, y, z);
  };
  basis(a0, b0, m1);
  basis(a1, b1, m2);
  m2.multiply(m1.transpose());
  return out.setFromRotationMatrix(m2);
}

const S45 = Math.SQRT1_2;
const HAND = {
  L: { d: new THREE.Vector3(S45, -S45, 0), n: new THREE.Vector3(-S45, -S45, 0), w: new THREE.Vector3(0, 0, 1) },
  R: { d: new THREE.Vector3(-S45, -S45, 0), n: new THREE.Vector3(S45, -S45, 0), w: new THREE.Vector3(0, 0, 1) },
};
const BACK = new THREE.Vector3(0, 0, -1);
const FINGERS = ['idx', 'mid', 'rng', 'pky'];

export class Rig {
  info: Record<string, Info> = {};
  order: string[] = [];
  private rootQ = new THREE.Quaternion();
  private rootP = new THREE.Vector3();
  handScale: number;

  constructor(public root: THREE.Object3D, handScale = 1.22) {
    this.handScale = handScale;
    root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const s = new THREE.Vector3();
    root.traverse((o) => {
      if (!(o as THREE.Bone).isBone) return;
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const wq = new THREE.Quaternion(), wp = new THREE.Vector3();
      m.decompose(wp, wq, s);
      const p = o.parent as THREE.Bone;
      this.info[o.name] = {
        bone: o, parent: p?.isBone ? p.name : null, lq: o.quaternion.clone(), lp: o.position.clone(),
        wq, wqi: wq.clone().invert(), wp, cq: wq.clone(), cp: wp.clone(),
      };
      if (!p?.isBone) {
        new THREE.Matrix4().multiplyMatrices(inv, o.parent!.matrixWorld).decompose(this.rootP, this.rootQ, s);
      }
      this.order.push(o.name);
    });
  }

  has(n: string) { return !!this.info[n]; }

  reset() {
    for (const n of this.order) {
      const i = this.info[n];
      i.bone.quaternion.copy(i.lq);
      i.bone.position.copy(i.lp);
      i.bone.scale.setScalar(1);
    }
  }

  /** Delta rotation (degrees, character axes) on top of the rest pose. */
  rot(n: string, x: number, y: number, z: number) {
    const i = this.info[n];
    if (!i) return;
    q1.setFromEuler(e.set(x * D2R, y * D2R, z * D2R, 'XYZ'));
    i.bone.quaternion.copy(i.lq).multiply(q2.copy(i.wqi).multiply(q1).multiply(i.wq));
  }

  /** Offset of a bone in character axes (metres), relative to rest. */
  offset(n: string, x: number, y: number, z: number) {
    const i = this.info[n];
    if (!i) return;
    const pq = i.parent ? this.info[i.parent].wq : this.rootQ;
    i.bone.position.copy(i.lp).add(v1.set(x, y, z).applyQuaternion(q1.copy(pq).invert()));
  }

  apply(p: Pose) {
    for (const k in p) {
      const v = p[k];
      if (k === 'pos') this.offset('hips', v[0], v[1], v[2]);
      else if (k === 'curlL') this.curl('L', v[0], v[1]);
      else if (k === 'curlR') this.curl('R', v[0], v[1]);
      else this.rot(k, v[0], v[1], v[2]);
    }
  }

  /** c: finger curl 0..1, t: thumb curl 0..1 */
  curl(side: 'L' | 'R', c: number, t = c, spread = 0) {
    const s = side === 'L' ? -1 : 1;
    FINGERS.forEach((f, k) => {
      const sp = (1.5 - k) * spread * 9;
      this.rot(f + '1' + side, 0, sp * -s, s * c * (74 + k * 3));
      this.rot(f + '2' + side, 0, 0, s * c * 98);
    });
    const d = HAND[side].d;
    const tw = side === 'L' ? 1 : -1;
    for (const [b, a] of [['thb1', 42], ['thb2', 46]] as const) {
      const i = this.info[b + side];
      if (!i) continue;
      q1.setFromAxisAngle(d, tw * t * a * D2R);
      i.bone.quaternion.copy(i.lq).multiply(q2.copy(i.wqi).multiply(q1).multiply(i.wq));
    }
  }

  /** Forward kinematics in character space (parents first). */
  fk(from?: string) {
    let on = !from;
    for (const n of this.order) {
      if (n === from) on = true;
      if (!on) continue;
      const i = this.info[n];
      const pq = i.parent ? this.info[i.parent].cq : this.rootQ;
      const pp = i.parent ? this.info[i.parent].cp : this.rootP;
      i.cq.copy(pq).multiply(i.bone.quaternion);
      i.cp.copy(i.bone.position).applyQuaternion(pq).add(pp);
    }
  }

  private setWorld(n: string, delta: THREE.Quaternion) {
    const i = this.info[n];
    const pq = i.parent ? this.info[i.parent].cq : this.rootQ;
    i.cq.copy(delta).multiply(i.wq);
    i.bone.quaternion.copy(q3.copy(pq).invert()).multiply(i.cq);
  }

  /** Aim a bone chain element so that rest direction -> dir (used by ribbons). */
  aim(n: string, child: THREE.Vector3, dir: THREE.Vector3) {
    const i = this.info[n];
    const pq = i.parent ? this.info[i.parent].cq : this.rootQ;
    const pr = i.parent ? this.info[i.parent].wqi : q3.copy(this.rootQ).invert();
    // inherited delta from the parent keeps the ribbon's face orientation
    const inh = q1.copy(pq).multiply(pr);
    const cur = v1.copy(child).applyQuaternion(inh).normalize();
    q2.setFromUnitVectors(cur, v2.copy(dir).normalize()).multiply(inh);
    i.cq.copy(q2).multiply(i.wq);
    i.bone.quaternion.copy(new THREE.Quaternion().copy(pq).invert()).multiply(i.cq);
  }

  /** Two-bone IK. All vectors in character space; handQ = delta rotation for the hand (see grip). */
  ikArm(side: 'L' | 'R', wrist: THREE.Vector3, elbow: THREE.Vector3, handQ?: THREE.Quaternion) {
    const A = this.info['arm' + side], F = this.info['fore' + side], H = this.info['hand' + side];
    const S = A.cp.clone();
    const a = F.wp.distanceTo(A.wp), b = H.wp.distanceTo(F.wp);
    const to = wrist.clone().sub(S);
    const d = THREE.MathUtils.clamp(to.length(), Math.abs(a - b) + 0.01, a + b - 0.002);
    to.normalize();
    const pole = elbow.clone().addScaledVector(to, -elbow.dot(to)).normalize();
    const ca = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    const E = S.clone().addScaledVector(to, a * ca).addScaledVector(pole, a * Math.sqrt(1 - ca * ca));
    const T = S.clone().addScaledVector(to, d);
    const d0 = F.wp.clone().sub(A.wp), f0 = H.wp.clone().sub(F.wp);
    const d1 = E.clone().sub(S), f1 = T.clone().sub(E);
    this.setWorld('arm' + side, frameQ(d0, BACK, d1, pole));
    F.cp.copy(E);
    const fq = frameQ(f0, BACK, f1, pole);
    if (handQ) {
      // share half of the wrist twist with the forearm to avoid candy-wrapping
      const ax = f1.clone().normalize();
      const w = HAND[side].w;
      const wa = w.clone().applyQuaternion(fq).projectOnPlane(ax).normalize();
      const wb = w.clone().applyQuaternion(handQ).projectOnPlane(ax);
      if (wb.lengthSq() > 0.02) {
        wb.normalize();
        const ang = Math.atan2(wa.clone().cross(wb).dot(ax), wa.dot(wb));
        fq.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, ang * 0.5));
      }
    }
    this.setWorld('fore' + side, fq);
    H.cp.copy(T);
    if (handQ) this.setWorld('hand' + side, handQ);
    this.fk('hand' + side);
  }

  /** Wrap a hand around a stick. thumb = direction the thumb side points along the stick, palm = where the palm faces. */
  grab(side: 'L' | 'R', point: THREE.Vector3, thumb: THREE.Vector3, palm: THREE.Vector3, elbow: THREE.Vector3) {
    const h = HAND[side];
    const q = frameQ(h.w, h.n, thumb, palm);
    const k = this.handScale;
    const off = h.d.clone().multiplyScalar(0.060 * k).addScaledVector(h.n, 0.026 * k).applyQuaternion(q);
    this.ikArm(side, point.clone().sub(off), elbow, q);
  }
}

/** Verlet ribbon living in world space: headband tails, apron bow. */
export class Ribbon {
  private p: THREE.Vector3[] = [];
  private o: THREE.Vector3[] = [];
  private len: number[] = [];
  private dir0: THREE.Vector3[] = [];
  private live = false;

  constructor(private rig: Rig, private names: string[], tipLen: number, private stiff: number, private drag: number) {
    names.forEach((n, i) => {
      const a = rig.info[n].wp;
      const next = names[i + 1] ? rig.info[names[i + 1]].wp.clone() : a.clone().add(a.clone().sub(rig.info[names[i - 1]].wp).setLength(tipLen));
      this.dir0.push(next.clone().sub(a));
      this.len.push(next.distanceTo(a));
    });
  }

  update(dt: number, world: THREE.Object3D, wind: THREE.Vector3, body = 0.15) {
    const rig = this.rig;
    const n = this.names.length;
    const root = world.localToWorld(rig.info[this.names[0]].cp.clone());
    const pq = rig.info[rig.info[this.names[0]].parent!];
    const inh = pq.cq.clone().multiply(pq.wqi);
    const wq = world.getWorldQuaternion(new THREE.Quaternion());
    if (!this.live || root.distanceTo(this.p[0]) > 1.6) {
      this.p = [root.clone()];
      for (let i = 0; i < n; i++) this.p.push(this.p[i].clone().add(this.dir0[i].clone().applyQuaternion(inh).applyQuaternion(wq)));
      this.o = this.p.map((v) => v.clone());
      this.live = true;
    }
    const h = Math.min(dt, 1 / 30);
    this.p[0].copy(root);
    const centre = world.getWorldPosition(new THREE.Vector3());
    for (let i = 1; i <= n; i++) {
      const p = this.p[i], o = this.o[i];
      const vx = p.clone().sub(o).multiplyScalar(this.drag);
      o.copy(p);
      p.add(vx).addScaledVector(wind, h * h * (0.7 + i * 0.25)).add(new THREE.Vector3(0, -7.5 * h * h, 0));
      const rest = this.p[i - 1].clone().add(this.dir0[i - 1].clone().applyQuaternion(inh).applyQuaternion(wq));
      p.lerp(rest, this.stiff);
      const dx = p.x - centre.x, dz = p.z - centre.z, r = Math.hypot(dx, dz);
      if (r < body && p.y < centre.y + 1.5) { p.x = centre.x + (dx / (r || 1)) * body; p.z = centre.z + (dz / (r || 1)) * body; }
      if (p.y < centre.y + 0.03) p.y = centre.y + 0.03;
      const d = p.clone().sub(this.p[i - 1]);
      p.copy(this.p[i - 1]).add(d.setLength(this.len[i - 1]));
    }
    const wi = wq.invert();
    for (let i = 0; i < n; i++) {
      rig.aim(this.names[i], this.dir0[i], this.p[i + 1].clone().sub(this.p[i]).applyQuaternion(wi));
    }
  }

  snap() { this.live = false; }
}
