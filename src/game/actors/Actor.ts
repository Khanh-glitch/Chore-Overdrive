import * as THREE from 'three';
import { clamp, damp } from '../core/math';
import type { Character } from './character';
import { mix, V, type KeyPose } from './poses';
import { frameQ, Ribbon } from './Rig';

const ROT = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** Turns key poses into a finished skeleton: grounding, tool placement, hand IK, ribbons, apron and hair follow-through. */
export class Actor<F extends string> {
  pose: KeyPose;
  private prev: KeyPose;
  private to: KeyPose;
  private bt = 1; private bd = 0.1;
  tool: THREE.Object3D | null = null;
  tools: Record<string, THREE.Group> = {};
  ribbons: Ribbon[] = [];
  /** extra wind (world space, m/s^2) for ribbons, apron and hair */
  wind = new THREE.Vector3();
  /** glove cuff pulled away from the forearm, metres */
  cuffL = new THREE.Vector3();
  scale = 1;
  shiver = 0;
  private hair = { x: 0, z: 0, vx: 0, vz: 0 };
  private apr = { x: 0, v: 0 };
  private last = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private soles: Record<string, number> = {};
  private T = 0;

  constructor(public ch: Character<F>, start: KeyPose) {
    this.pose = structuredClone(start);
    this.prev = structuredClone(start);
    this.to = start;
    for (const b of ['footL', 'footR', 'toeL', 'toeR']) if (ch.rig.has(b)) this.soles[b] = ch.rig.info[b].wp.y;
  }

  get root() { return this.ch.root; }

  addTool(name: string, g: THREE.Group) { g.visible = false; this.ch.root.add(g); this.tools[name] = g; }
  equip(name: string | null) { for (const k in this.tools) this.tools[k].visible = k === name; this.tool = name ? this.tools[name] : null; }

  /** Blend towards a pose; dur 0 = snap (anime cut). */
  go(p: KeyPose, dur = 0.1) {
    this.prev = structuredClone(this.pose);
    this.to = p; this.bt = dur <= 0 ? 1 : 0; this.bd = Math.max(dur, 1e-3);
    if (dur <= 0) mix(p, p, 1, this.pose);
  }

  /** Write the pose directly (locomotion / attacks are procedural). */
  direct(p: KeyPose) { mix(p, p, 1, this.pose); this.bt = 1; this.to = p; }

  world(v: THREE.Vector3) { return this.ch.root.localToWorld(v); }
  bone(n: string, out = new THREE.Vector3()) { return this.ch.root.localToWorld(out.copy(this.ch.rig.info[n].cp)); }
  /** Rest-pose point (character space) carried by the head bone, in world space. */
  headPoint(x: number, y: number, z: number) {
    const i = this.ch.rig.info.head, q = i.cq.clone().multiply(i.wqi);
    return this.ch.root.localToWorld(new THREE.Vector3(x, y, z).sub(i.wp).applyQuaternion(q).add(i.cp));
  }
  headDir() { const i = this.ch.rig.info.head; return new THREE.Vector3(0, 0, 1).applyQuaternion(i.cq.clone().multiply(i.wqi)).applyQuaternion(this.ch.root.quaternion); }
  /** Point on the tool, y along the handle. */
  tip(y: number) { return this.tool ? this.tool.localToWorld(new THREE.Vector3(0, y, 0)) : this.bone('handR'); }

  solve(dt: number) {
    this.T += dt;
    if (this.bt < 1) { this.bt = Math.min(1, this.bt + dt / this.bd); const k = 1 - Math.pow(1 - this.bt, 3); mix(this.prev, this.to, k, this.pose); }
    const P = this.pose, rig = this.ch.rig, root = this.ch.root;
    root.scale.setScalar(this.scale);
    root.updateMatrixWorld(true);
    rig.reset();
    for (const b of ROT) { const r = P[b]; if (r && (r[0] || r[1] || r[2])) rig.rot(b, r[0], r[1], r[2]); }
    if (this.shiver) { const s = this.shiver, j = () => (Math.random() - 0.5) * s; rig.rot('chest', P.chest[0] + j(), P.chest[1] + j(), P.chest[2] + j()); rig.rot('head', P.head[0] + j(), P.head[1] + j(), P.head[2] + j()); }

    // velocity driven follow-through
    const wp = root.getWorldPosition(new THREE.Vector3());
    if (dt > 0) { const v = wp.clone().sub(this.last).divideScalar(dt); if (v.length() > 40) v.set(0, 0, 0); this.vel.lerp(v, clamp(dt * 14)); this.last.copy(wp); }
    const inv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const lv = this.vel.clone().addScaledVector(this.wind, -0.16).applyQuaternion(inv);
    if (rig.has('hairT') && dt > 0) {
      const h = this.hair, tx = clamp(-lv.z * 3.2, -26, 26), tz = clamp(lv.x * 3.2, -22, 22);
      h.vx += ((tx - h.x) * 190 - h.vx * 13) * dt; h.vz += ((tz - h.z) * 190 - h.vz * 13) * dt;
      h.x = clamp(h.x + h.vx * dt, -40, 40); h.z = clamp(h.z + h.vz * dt, -40, 40);
      rig.rot('hairT', h.x, 0, h.z); rig.rot('hairF', h.x * 0.5, 0, h.z * 0.6); rig.rot('hairB', h.x * 0.8 - clamp(this.wind.y * 0.6, -8, 30), 0, h.z * 0.7);
    }
    if (rig.has('apr1')) {
      const lift = Math.min(0, P.thighL[0] + P.hips[0] * 0.0, P.thighR[0]) * 0.82, blow = clamp(-lv.z * 4.2 + this.wind.y * 1.1, -8, 70);
      const goal = Math.min(lift, -Math.max(0, blow * 0.6)) - 2 + Math.sin(this.T * 9) * clamp(this.vel.length() * 0.5 + this.wind.length() * 0.08, 0, 7);
      const a = this.apr;
      if (dt > 0) { a.v += ((goal - a.x) * 260 - a.v * 20) * dt; a.x = Math.min(a.x + a.v * dt, 6); if (a.x > lift + 1) a.x = damp(a.x, lift, 40, dt); }
      rig.rot('apr1', a.x, 0, 0); rig.rot('apr2', clamp(a.x * -0.32 + this.wind.y * -0.8, -40, 40), 0, 0);
    }
    if (this.cuffL.lengthSq() > 1e-7) rig.offset('cuffL', this.cuffL.x, this.cuffL.y, this.cuffL.z);

    // grounding: whatever part of the foot is lowest rests on y = 0
    let py = P.pos[1];
    rig.offset('hips', P.pos[0], 0, P.pos[2]);
    rig.fk();
    if (!P.air[0]) {
      let low = 9;
      for (const b in this.soles) low = Math.min(low, rig.info[b].cp.y - this.soles[b] * (b.startsWith('toe') ? 0.95 : 0.98));
      py -= low;
    }
    rig.offset('hips', P.pos[0], py, P.pos[2]);
    rig.fk();

    // tool, then hands
    const L = P.gL[1] > 0.5 && this.tool, R = P.gR[1] > 0.5 && this.tool;
    const lift = P.air[0] ? py : Math.max(-0.5, py * 0.75);
    if (this.tool) {
      const a = V(P.tA).normalize(), g = V(P.tG);
      g.x += P.pos[0]; g.z += P.pos[2]; g.y += lift;
      this.tool.position.copy(g);
      frameQ(Y, Z, a, V(P.tF), this.tool.quaternion);
      const grab = (s: 'L' | 'R', k: number) => rig.grab(s, g.clone().addScaledVector(a, k), a, V(s === 'L' ? P.pL : P.pR), V(s === 'L' ? P.eL : P.eR));
      if (R) grab('R', P.gR[0]);
      if (L) grab('L', P.gL[0]);
      this.tool.updateMatrixWorld(true);
    }
    for (const [s, on] of [['L', L], ['R', R]] as const) {
      const c = P['c' + s];
      rig.curl(s, c[0], c[1], c[2] ?? 0);
      if (on) continue;
      const h = V(P['h' + s]);
      h.x += P.pos[0]; h.z += P.pos[2]; h.y += lift;
      const q = frameQ(s === 'L' ? HANDW : HANDW, s === 'L' ? NL : NR, V(P['t' + s]), V(P['p' + s]));
      rig.ikArm(s, h, V(P['e' + s]), q);
    }
    rig.fk();
    for (const r of this.ribbons) r.update(dt || 1e-4, root, this.wind);
  }

  /** call after teleports */
  settle() { this.last.copy(this.ch.root.position); this.vel.set(0, 0, 0); for (const r of this.ribbons) r.snap(); }
}

const HANDW = new THREE.Vector3(0, 0, 1);
const NL = new THREE.Vector3(-Math.SQRT1_2, -Math.SQRT1_2, 0), NR = new THREE.Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0);
