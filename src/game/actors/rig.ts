/**
 * Character rig: loads the Blender-built GLB (custom normals, AO thresholds, outline masks),
 * dresses it with toon materials + inverted hulls and drives it with FK torso + IK limbs.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { LAYER, makeHairShadow, makeOutline, makeToon, sunAt, type ToonOpts } from '../render/toon';
import { Animator, O, type Pose } from './pose';

const NAMES = {
  hips: 'J_Bip_C_Hips', spine: 'J_Bip_C_Spine', chest: 'J_Bip_C_Chest', uchest: 'J_Bip_C_UpperChest', neck: 'J_Bip_C_Neck', head: 'J_Bip_C_Head',
  shL: 'J_Bip_L_Shoulder', uaL: 'J_Bip_L_UpperArm', laL: 'J_Bip_L_LowerArm', haL: 'J_Bip_L_Hand',
  shR: 'J_Bip_R_Shoulder', uaR: 'J_Bip_R_UpperArm', laR: 'J_Bip_R_LowerArm', haR: 'J_Bip_R_Hand',
  ulL: 'J_Bip_L_UpperLeg', llL: 'J_Bip_L_LowerLeg', ftL: 'J_Bip_L_Foot', ulR: 'J_Bip_R_UpperLeg', llR: 'J_Bip_R_LowerLeg', ftR: 'J_Bip_R_Foot',
} as const;
type BN = keyof typeof NAMES;
const PARENT: Partial<Record<BN, BN>> = { spine: 'hips', chest: 'spine', uchest: 'chest', neck: 'uchest', head: 'neck', shL: 'uchest', uaL: 'shL', laL: 'uaL', haL: 'laL', shR: 'uchest', uaR: 'shR', laR: 'uaR', haR: 'laR', ulL: 'hips', llL: 'ulL', ftL: 'llL', ulR: 'hips', llR: 'ulR', ftR: 'llR' };

const RAD = Math.PI / 180;
const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();
const _e = new THREE.Euler(), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _a = V(), _b = V(), _c = V(), _d = V(), _q = Q(), _q2 = Q();

function basis(primary: THREE.Vector3, secondary: THREE.Vector3, out: THREE.Quaternion) {
  _x.copy(primary).normalize();
  _z.crossVectors(_x, secondary);
  if (_z.lengthSq() < 1e-8) _z.set(0, 0, 1).cross(_x);
  _z.normalize();
  _y.crossVectors(_z, _x);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

async function toBuffer(url: string): Promise<ArrayBuffer> {
  if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer();
  const s = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
}

export type PartLook = ToonOpts & { outline?: number };

interface Spring { bone: THREE.Object3D; axis: THREE.Vector3; len: number; cur: THREE.Vector3; prev: THREE.Vector3; stiff: number; drag: number; grav: number; rest: THREE.Quaternion }
interface Limb { l1: number; l2: number; d1: THREE.Vector3; d2: THREE.Vector3; pr: THREE.Vector3; r1: THREE.Quaternion; r2: THREE.Quaternion }

export class Rig {
  root = new THREE.Group();
  private flip = new THREE.Group();
  bones = {} as Record<BN, THREE.Object3D>;
  private rest = {} as Record<BN, THREE.Vector3>;
  private off = {} as Record<BN, THREE.Vector3>;
  /** parent's rest rotation in model space + local rest rotation: poses stay axis-aligned whatever the exporter did */
  private pr = new Map<THREE.Object3D, { p: THREE.Quaternion; pi: THREE.Quaternion; r: THREE.Quaternion }>();
  private pos = {} as Record<BN, THREE.Vector3>;
  private rot = {} as Record<BN, THREE.Quaternion>;
  private limbs = {} as Record<'aL' | 'aR' | 'lL' | 'lR', Limb>;
  private fingers: { b: THREE.Object3D; side: number; thumb: number; i: number }[] = [];
  parts: Record<string, THREE.SkinnedMesh> = {};
  mats: THREE.ShaderMaterial[] = [];
  private faces: THREE.SkinnedMesh[] = [];
  private springs: Spring[] = [];
  anim = new Animator();
  weapon = new THREE.Group();
  /** world-space hand positions after the last apply (root space) */
  palmL = V(); palmR = V();
  height = 1.62;
  private face: Record<string, number> = {};
  private faceT: Record<string, number> = {};
  private blinkT = 2; autoBlink = true;
  /** limited animation: 0 = full rate, otherwise poses are held on this many drawings per second */
  drawings = 0; private hold = 0;
  scaleY = 1;

  static async load(url: string, looks: Record<string, PartLook>): Promise<Rig> {
    const loader = new GLTFLoader();
    await MeshoptDecoder.ready;
    loader.setMeshoptDecoder(MeshoptDecoder);
    const g = await loader.parseAsync(await toBuffer(url), '');
    return new Rig(g.scene, looks);
  }

  constructor(scene: THREE.Group, looks: Record<string, PartLook>) {
    // rest data is measured in raw model space, so the 180° turn (VRM faces -Z) is applied last
    this.flip.add(scene);
    this.root.add(this.flip, this.weapon);
    scene.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.flip.matrixWorld).invert();
    const all: Record<string, THREE.Object3D> = {};
    scene.traverse((o) => { all[o.name] = o; });
    for (const k of Object.keys(NAMES) as BN[]) {
      const b = all[NAMES[k]];
      this.bones[k] = b;
      const w = b.getWorldPosition(V()).applyMatrix4(inv);
      this.rest[k] = V().set(-w.x, w.y, -w.z);
      this.pos[k] = this.rest[k].clone(); this.rot[k] = Q();
    }
    for (const k of Object.keys(NAMES) as BN[]) { const p = PARENT[k]; this.off[k] = p ? this.rest[k].clone().sub(this.rest[p]) : V(); }
    this.height = this.rest.head.y + 0.08;
    const limb = (a: BN, b: BN, pr: THREE.Vector3): Limb => { const d1 = this.off[a].clone(), d2 = this.off[b].clone(); const l1 = d1.length(), l2 = d2.length(); d1.normalize(); d2.normalize(); return { l1, l2, d1, d2, pr, r1: basis(d1, pr, Q()).invert(), r2: basis(d2, pr, Q()).invert() }; };
    this.limbs = { aL: limb('laL', 'haL', V().set(0, 0, -1)), aR: limb('laR', 'haR', V().set(0, 0, -1)), lL: limb('llL', 'ftL', V().set(0, 0, 1)), lR: limb('llR', 'ftR', V().set(0, 0, 1)) };
    for (const s of ['L', 'R']) for (const [f, th] of [['Thumb', 1], ['Index', 0], ['Middle', 0], ['Ring', 0], ['Little', 0]] as const) for (let i = 1; i <= 3; i++) { const b = all[`J_Bip_${s}_${f}${i}`]; if (b) this.fingers.push({ b, side: s === 'L' ? 1 : -1, thumb: th, i }); }

    const norm = (b: THREE.Object3D) => { const q = b.parent!.getWorldQuaternion(new THREE.Quaternion()); this.pr.set(b, { p: q, pi: q.clone().invert(), r: b.quaternion.clone() }); };
    (Object.keys(NAMES) as BN[]).forEach((k) => norm(this.bones[k])); this.fingers.forEach((f) => norm(f.b));
    this.flip.rotation.y = Math.PI;
    const meshes: THREE.SkinnedMesh[] = [];
    scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
    for (const m of meshes) {
      const name = m.name.replace(/_\d+$/, '');
      const look = looks[name];
      if (!look) { m.visible = false; continue; }
      const mat = makeToon({ char: true, mask: true, ...look });
      m.material = mat; m.frustumCulled = false; m.layers.enable(LAYER.DYNAMIC);
      this.parts[name] = m; this.mats.push(mat);
      if (m.morphTargetInfluences) this.faces.push(m);
      if (look.outline) {
        const h = new THREE.SkinnedMesh(m.geometry, makeOutline(look.outline, true));
        h.bind(m.skeleton, m.bindMatrix); h.frustumCulled = false; h.userData.hull = true;
        if (m.morphTargetInfluences) { h.morphTargetInfluences = m.morphTargetInfluences; h.morphTargetDictionary = m.morphTargetDictionary; }
        m.parent!.add(h);
        m.userData.hullMesh = h;
      }
      if (name === 'face') Object.assign(mat, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
      if (name === 'hair') {
        Object.assign(mat, { stencilWrite: true, stencilRef: 0, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
        const s = new THREE.SkinnedMesh(m.geometry, makeHairShadow()); s.bind(m.skeleton, m.bindMatrix); s.frustumCulled = false; s.renderOrder = 1; m.parent!.add(s);
      }
    }
    // spring bones (hair locks, hood, drawstrings)
    scene.traverse((o) => {
      if (!/^(HairJoint|J_Sec_(L|R)_HoodString2|J_Sec_C_Hood$)/.test(o.name)) return;
      const ch = o.children.find((c) => !(c as THREE.Mesh).isMesh);
      if (!ch || ch.position.length() < 0.004) return;
      const str = o.name.includes('String');
      this.springs.push({ bone: o, axis: ch.position.clone().normalize(), len: ch.position.length(), cur: V(), prev: V(), stiff: str ? 0.35 : 1.5, drag: str ? 0.08 : 0.3, grav: str ? 1.4 : 0.05, rest: o.quaternion.clone() });
    });
  }

  attach(b: BN, o: THREE.Object3D) {
    // parent in rest-aligned space so authored offsets read as model axes (-Z = toes)
    const n = this.pr.get(this.bones[b])!, g = new THREE.Group();
    g.quaternion.copy(n.p).multiply(n.r).invert(); g.add(o); this.bones[b].add(g);
  }
  private write(b: THREE.Object3D, q: THREE.Quaternion) {
    const n = this.pr.get(b)!;
    b.quaternion.set(-q.x, q.y, -q.z, q.w).multiply(n.p).premultiply(n.pi).multiply(n.r);
  }
  bonePos(b: BN, out: THREE.Vector3) { return this.bones[b].getWorldPosition(out); }

  private set(k: BN, world: THREE.Quaternion) {
    const p = PARENT[k];
    this.rot[k].copy(world);
    if (p) _q.copy(this.rot[p]).invert().multiply(world); else _q.copy(world);
    this.write(this.bones[k], _q);
  }
  private fk(k: BN, local: THREE.Quaternion) {
    const p = PARENT[k]!;
    this.pos[k].copy(this.off[k]).applyQuaternion(this.rot[p]).add(this.pos[p]);
    this.set(k, _q2.copy(this.rot[p]).multiply(local));
  }
  private place(k: BN) { const p = PARENT[k]!; this.pos[k].copy(this.off[k]).applyQuaternion(this.rot[p]).add(this.pos[p]); }
  private eul(x: number, y: number, z: number, out: THREE.Quaternion) { return out.setFromEuler(_e.set(x * RAD, y * RAD, z * RAD, 'YXZ')); }

  private solve(L: Limb, a: BN, b: BN, target: THREE.Vector3, pole: THREE.Vector3) {
    const S = this.pos[a], dir = _a.copy(target).sub(S);
    let d = dir.length(); const mx = (L.l1 + L.l2) * 0.9992;
    dir.divideScalar(d || 1);
    if (d > mx) { d = mx; target.copy(S).addScaledVector(dir, d); }
    d = Math.max(d, Math.abs(L.l1 - L.l2) + 0.02);
    const k = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.l1 * L.l1 - k * k));
    const p = _b.copy(pole).addScaledVector(dir, -pole.dot(dir));
    if (p.lengthSq() < 1e-6) p.set(0, 0, 1);
    p.normalize();
    const E = _c.copy(S).addScaledVector(dir, k).addScaledVector(p, h);
    const q1 = basis(_d.copy(E).sub(S), p, new THREE.Quaternion()).multiply(L.r1);
    this.set(a, q1);
    const q2 = basis(_d.copy(target).sub(E), p, new THREE.Quaternion()).multiply(L.r2);
    this.place(b); this.set(b, q2);
  }

  apply(p: Pose) {
    const e = this.eul.bind(this), q = Q(), v = V(), T1 = V(), pole = V();
    this.eul(p[O.hr], p[O.hr + 1], p[O.hr + 2], q);
    this.pos.hips.set(this.rest.hips.x + p[O.hp], this.rest.hips.y + p[O.hp + 1], this.rest.hips.z + p[O.hp + 2]);
    this.set('hips', q);
    const hb = this.bones.hips;
    if (!hb.userData.rest) hb.userData.rest = hb.position.clone();
    const r = hb.userData.rest as THREE.Vector3;
    hb.position.copy(_x.set(-p[O.hp], p[O.hp + 1], -p[O.hp + 2]).applyQuaternion(this.pr.get(hb)!.pi)).add(r);
    const s = O.sp; this.fk('spine', e(p[s] * 0.25, p[s + 1] * 0.25, p[s + 2] * 0.25, q)); this.fk('chest', e(p[s] * 0.35, p[s + 1] * 0.35, p[s + 2] * 0.35, q)); this.fk('uchest', e(p[s] * 0.4, p[s + 1] * 0.4, p[s + 2] * 0.4, q));
    const h = O.hd; this.fk('neck', e(p[h] * 0.4, p[h + 1] * 0.4, p[h + 2] * 0.4, q)); this.fk('head', e(p[h] * 0.6, p[h + 1] * 0.6, p[h + 2] * 0.6, q));
    // legs
    for (const [u, l, f, L, o] of [['ulL', 'llL', 'ftL', this.limbs.lL, O.fl], ['ulR', 'llR', 'ftR', this.limbs.lR, O.fr]] as const) {
      this.place(u);
      T1.set(this.rest[f].x + p[o], this.rest[f].y + p[o + 1], this.rest[f].z + p[o + 2]);
      const yaw = p[o + 4] * RAD + p[O.hr + 1] * RAD * 0.35;
      pole.set(Math.sin(yaw), 0.05, Math.cos(yaw));
      this.solve(L, u, l, T1, pole);
      this.place(f); this.set(f, e(p[o + 3], p[o + 4], 0, q));
    }
    // weapon axis
    const A = V().set(p[O.w + 3], p[O.w + 4], p[O.w + 5]).normalize();
    const grip = V().set(p[O.w], p[O.w + 1], p[O.w + 2]);
    let handed = false;
    for (const [sh, u, l, hn, L, o, pl, sd] of [['shL', 'uaL', 'laL', 'haL', this.limbs.aL, O.lh, O.le, 1], ['shR', 'uaR', 'laR', 'haR', this.limbs.aR, O.rh, O.re, -1]] as const) {
      this.fk(sh, q.identity()); this.place(u);
      const g = p[o + 3], free = v.set(p[o], p[o + 1], p[o + 2]).applyQuaternion(this.rot.uchest).add(this.pos.uchest);
      const F = V(), Pn = V(), qh = Q();
      if (g > 0.001) {
        const gp = V().copy(grip).addScaledVector(A, p[o + 4]);
        F.copy(gp).sub(this.pos[u]);
        for (let it = 0; it < 2; it++) { F.addScaledVector(A, -F.dot(A)); if (F.lengthSq() < 1e-5) F.set(sd, 0, 0.2); F.normalize(); Pn.crossVectors(F, A).multiplyScalar(sd); T1.copy(gp).addScaledVector(F, -0.078).addScaledVector(Pn, -0.03); F.copy(T1).sub(this.pos[u]); }
        F.addScaledVector(A, -F.dot(A)).normalize();
        // rest frame of the hand: fingers = ±X, thumb = +Z
        _x.copy(F); _z.copy(A); _y.crossVectors(_z, _x); qh.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
        const rf = Q().setFromRotationMatrix(_m.makeBasis(_x.set(sd, 0, 0), _y.set(0, sd, 0), _z.set(0, 0, 1)));
        qh.multiply(rf.invert());
        T1.lerp(free, 1 - g);
      } else T1.copy(free);
      pole.set(p[pl], p[pl + 1], p[pl + 2]).applyQuaternion(this.rot.uchest);
      this.solve(L, u, l, T1, pole);
      this.place(hn);
      const nat = Q().copy(this.rot[l]).multiply(this.eul(0, 0, -8 * sd, _q2));
      this.set(hn, g > 0.001 ? nat.slerp(qh, g) : nat);
      const palm = sd > 0 ? this.palmL : this.palmR;
      palm.set(sd * 0.078, -0.03, 0).applyQuaternion(this.rot[hn]).add(this.pos[hn]);
      if (g > 0.5 && (!handed || sd < 0)) { handed = true; this.weapon.position.copy(palm).addScaledVector(A, -p[o + 4]); }
    }
    if (!handed) this.weapon.position.copy(grip);
    this.weapon.quaternion.setFromUnitVectors(_x.set(0, 1, 0), A).multiply(_q.setFromAxisAngle(_y.set(0, 1, 0), p[O.w + 6] * RAD));
    for (const f of this.fingers) {
      const c = f.side > 0 ? p[O.cu] : p[O.cu + 1];
      if (f.thumb) { this.eul(0, f.side * c * (f.i === 1 ? 38 : 22), -f.side * c * (f.i === 1 ? 28 : 34), _q); }
      else this.eul(0, 0, -f.side * c * (f.i === 1 ? 62 : f.i === 2 ? 92 : 58), _q);
      this.write(f.b, _q);
    }
  }

  /** target expression; blended over a few drawings */
  setFace(f: Record<string, number>, instant = false) { this.faceT = f; if (instant) this.face = { ...f }; }

  update(dt: number, sunOverride?: number) {
    this.anim.update(dt);
    let draw = true;
    if (this.drawings > 0) { this.hold += dt; if (this.hold < 1 / this.drawings) draw = false; else this.hold %= 1 / this.drawings; }
    if (draw) this.apply(this.anim.cur);
    // face
    this.blinkT -= dt; if (this.blinkT < -0.12) this.blinkT = 1.6 + Math.random() * 3;
    const keys = new Set([...Object.keys(this.face), ...Object.keys(this.faceT)]);
    const k = 1 - Math.exp(-dt * 22);
    for (const n of keys) { this.face[n] = (this.face[n] ?? 0) + ((this.faceT[n] ?? 0) - (this.face[n] ?? 0)) * k; }
    const blink = this.autoBlink && this.blinkT < 0 && !(this.faceT.EYE_Joy || this.faceT.EYE_Close) ? 1 : 0;
    for (const m of this.faces) { const d = m.morphTargetDictionary!, inf = m.morphTargetInfluences!; for (const n in d) inf[d[n]] = n === 'EYE_Close' ? Math.max(blink, this.face[n] ?? 0) : (this.face[n] ?? 0) * (n.startsWith('EYE_') && blink ? 0 : 1); }
    this.root.updateMatrixWorld(true);
    this.simulate(dt);
    const sun = sunOverride ?? sunAt(this.root.position);
    for (const m of this.mats) { const u = m.uniforms; u.uSunAmt.value += (sun - u.uSunAmt.value) * Math.min(1, dt * 14); (u.uPivot.value as THREE.Vector3).copy(this.root.position).setY(this.root.position.y + 1); }
  }

  private simulate(dt: number) {
    if (dt <= 0) return;
    const h = Math.min(dt, 1 / 30);
    for (const s of this.springs) {
      const par = s.bone.parent!; par.updateWorldMatrix(false, false);
      const pq = par.getWorldQuaternion(_q), p = s.bone.getWorldPosition(_a);
      const restDir = _b.copy(s.axis).applyQuaternion(s.rest).applyQuaternion(pq);
      if (s.cur.lengthSq() === 0 || s.cur.distanceToSquared(p) > 1) { s.cur.copy(p).addScaledVector(restDir, s.len); s.prev.copy(s.cur); }
      const nx = _c.copy(s.cur).sub(s.prev).multiplyScalar(1 - s.drag).add(s.cur).addScaledVector(restDir, s.stiff * h).addScaledVector(_d.set(0, -1, 0), s.grav * h);
      nx.sub(p).normalize();
      // keep locks from folding inside out
      const dot = nx.dot(restDir); if (dot < 0.72) nx.lerp(restDir, 0.55).normalize();
      s.prev.copy(s.cur); s.cur.copy(p).addScaledVector(nx, s.len);
      const local = nx.applyQuaternion(_q2.copy(pq).invert()).applyQuaternion(_q2.copy(s.rest).invert());
      s.bone.quaternion.copy(s.rest).multiply(_q2.setFromUnitVectors(s.axis, local));
      s.bone.updateMatrixWorld(true);
    }
  }

  flash(color: THREE.ColorRepresentation, a: number) { const c = new THREE.Color(color); for (const m of this.mats) (m.uniforms.uFlash.value as THREE.Vector4).set(c.r, c.g, c.b, a); }
  silhouette(a: number, rim?: THREE.ColorRepresentation) { for (const m of this.mats) { m.uniforms.uSil.value = a; if (rim) (m.uniforms.uRimCol.value as THREE.Color).set(rim); } }
  uniform(name: string, v: number) { for (const m of this.mats) if (m.uniforms[name]) m.uniforms[name].value = v; }
}

/** Flowing headband tail: a verlet strip that always shows its face to the camera, like a drawn ribbon. */
export class Ribbon {
  readonly n = 9;
  private p: THREE.Vector3[] = []; private o: THREE.Vector3[] = [];
  mesh: THREE.Mesh; private ink: THREE.Mesh;
  private geo = new THREE.BufferGeometry(); private geoInk = new THREE.BufferGeometry();
  constructor(private len: number, private width: number, color: string, private phase: number) {
    for (let i = 0; i < this.n; i++) { this.p.push(V()); this.o.push(V()); }
    const ix: number[] = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (const g of [this.geo, this.geoInk]) { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n * 6), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.n * 4), 2)); g.setIndex(ix); }
    this.mesh = new THREE.Mesh(this.geo, makeToon({ char: true, color, shade: '#8f5a86', side: THREE.DoubleSide, hatch: 0.6, rim: 0.5 }));
    this.ink = new THREE.Mesh(this.geoInk, makeToon({ color: '#0D0A14', unlit: true, side: THREE.DoubleSide, zBias: -0.012 }));
    this.mesh.frustumCulled = this.ink.frustumCulled = false; this.mesh.layers.enable(LAYER.DYNAMIC); this.mesh.add(this.ink);
  }
  reset(a: THREE.Vector3) { this.p.forEach((v, i) => { v.copy(a).y -= (i * this.len) / this.n; this.o[i].copy(v); }); }
  update(anchor: THREE.Vector3, back: THREE.Vector3, dt: number, time: number, cam: THREE.Vector3, floor = 0.02) {
    if (this.p[0].distanceToSquared(anchor) > 4) this.reset(anchor);
    const h = Math.min(dt, 1 / 30), seg = this.len / (this.n - 1);
    if (dt > 0) {
      for (let i = 1; i < this.n; i++) {
        const v = this.p[i], ov = this.o[i], k = i / this.n;
        _a.copy(v).sub(ov).multiplyScalar(0.93); ov.copy(v); v.add(_a);
        v.y -= 5.2 * h * h;
        const f = Math.sin(time * 6.5 + this.phase - i * 0.75) * 1.9 * k + Math.sin(time * 2.3 + this.phase) * 0.8;
        v.addScaledVector(back, h * h * (4.2 * (1 - k * 0.3))); v.x += f * h * h * 1.5; v.y += Math.cos(time * 5.1 + this.phase - i * 0.6) * 1.6 * k * h * h;
      }
      for (let it = 0; it < 5; it++) { this.p[0].copy(anchor); for (let i = 1; i < this.n; i++) { _a.copy(this.p[i]).sub(this.p[i - 1]); const l = _a.length() || 1e-4; const c = (l - seg) / l; if (i === 1) this.p[i].addScaledVector(_a, -c); else { this.p[i].addScaledVector(_a, -c * 0.5); this.p[i - 1].addScaledVector(_a, c * 0.5); } if (this.p[i].y < floor) this.p[i].y = floor; } }
    }
    this.p[0].copy(anchor);
    const px = this.geo.attributes.position as THREE.BufferAttribute, pi = this.geoInk.attributes.position as THREE.BufferAttribute, nn = this.geo.attributes.normal as THREE.BufferAttribute;
    const dist = cam.distanceTo(anchor), extra = 0.0016 * Math.min(dist, 9);
    for (let i = 0; i < this.n; i++) {
      const a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(this.n - 1, i + 1)], t = i / (this.n - 1);
      const dir = _a.copy(b).sub(a).normalize(), view = _b.copy(cam).sub(this.p[i]).normalize();
      const side = _c.crossVectors(dir, view).normalize(); const w = this.width * (0.62 + 0.5 * t) * (0.86 + 0.14 * Math.sin(time * 4 + i));
      const nrm = _d.crossVectors(side, dir).normalize(); const sway = Math.sin(time * 5 + this.phase - i * 0.9) * 0.55; nrm.addScaledVector(side, sway).normalize();
      const tip = i === this.n - 1 ? 0.35 * this.width : 0;
      px.setXYZ(i * 2, this.p[i].x + side.x * w + dir.x * tip, this.p[i].y + side.y * w + dir.y * tip, this.p[i].z + side.z * w + dir.z * tip); px.setXYZ(i * 2 + 1, this.p[i].x - side.x * w, this.p[i].y - side.y * w, this.p[i].z - side.z * w);
      const wi = w + extra, te = i === this.n - 1 ? extra : 0;
      pi.setXYZ(i * 2, this.p[i].x + side.x * wi + dir.x * (tip + te), this.p[i].y + side.y * wi + dir.y * (tip + te), this.p[i].z + side.z * wi + dir.z * (tip + te)); pi.setXYZ(i * 2 + 1, this.p[i].x - side.x * wi + dir.x * te, this.p[i].y - side.y * wi + dir.y * te, this.p[i].z - side.z * wi + dir.z * te);
      nn.setXYZ(i * 2, nrm.x, nrm.y, nrm.z); nn.setXYZ(i * 2 + 1, nrm.x, nrm.y, nrm.z);
    }
    px.needsUpdate = pi.needsUpdate = nn.needsUpdate = true;
  }
}
