import * as THREE from 'three';
import { clamp, dampAng, ease, lerp } from '../core/math';
import { ball, build, type Part, tube } from '../gfx/geo';
import { atlas } from '../gfx/textures';
import { caster, charMat, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';

const O = 0xf2a23c, OS = 0xb85a30, W = 0xfff3df, WS = 0xcfae9f;
/** Places the cat considers its property. x, y, z, yaw */
export const PERCH: [number, number, number, number][] = [[-5.3, 0.54, 0.55, 1.1], [1.5, 0.475, -3.68, 0.2], [4.05, 0.765, 0.82, 0.3], [5.95, 1.755, -3.55, -0.3], [-5.78, 1.36, 2.1, 1.3]];

/** Agent of chaos. Sprints between perches, leaves paw prints and knocks things over. */
export class Cat {
  root = new THREE.Group();
  pos = this.root.position;
  at = 0;
  running = false;
  onPaw: (x: number, z: number, yaw: number) => void = () => {};
  onArrive: () => void = () => {};
  private body = new THREE.Group();
  private legs: THREE.Group[] = [];
  private tail: THREE.Group[] = [];
  private head = new THREE.Group();
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private via: THREE.Vector3[] = [];
  private t = 0;
  private T = 1;
  private paw = 0;
  private yaw = 0;
  private clock = 0;

  constructor(scene: THREE.Scene) {
    const mk = (p: Part[]) => toonMesh(build(p), charMat({ map: atlas(), rim: 1 }), lineMat({ px: 2.2 }));
    this.body.add(mk([
      tube([[0, 0.2, -0.17], [0, 0.215, -0.04], [0, 0.21, 0.1], [0, 0.24, 0.18]], [[0.07, 0.078], [0.083, 0.088], [0.078, 0.086], [0.056, 0.064]], { seg: 16, ref: [0, 1, 0] }).paint(O, OS).touch(([, y], n) => (n[1] < -0.45 || y < 0.15 ? { c: W, s: WS } : undefined)),
      ...[-0.1, -0.03, 0.04].map((z) => tube([[-0.07, 0.25, z], [0, 0.303, z], [0.07, 0.25, z]], [[0.004, 0.011], [0.005, 0.014], [0.004, 0.011]], { seg: 6, rings: 8, ref: [0, 0, 1] }).paint(0xc4692a, 0x8a3f22, { line: 0 })),
    ]));
    const ears = [1, -1].map((s) => tube([[s * 0.05, 0.05, 0], [s * 0.066, 0.1, 0.0], [s * 0.074, 0.142, 0]], [[0.034, 0.02], [0.021, 0.014], [0.002, 0.002]], { seg: 8 }).paint(O, OS));
    this.head.add(mk([
      ball(0.097, 0.082, 0.082, 20, 14).paint(O, OS).proxy([0, 0, 0], [0.1, 0.09, 0.09], 0.7), ...ears,
      ball(0.045, 0.032, 0.03, 14, 8).at(0, -0.024, 0.064).paint(W, WS, { line: 0.3 }), ball(0.01, 0.007, 0.006, 8, 6).at(0, -0.008, 0.094).paint(0xe86f6a, 0xa03c4c, { line: 0 }),
      ...[1, -1].flatMap((s) => [ball(0.019, 0.022, 0.01, 12, 8).at(s * 0.039, 0.013, 0.071).paint(0xfff07a, 0xd8b84a, { line: 0.4 }), ball(0.006, 0.017, 0.006, 8, 6).at(s * 0.039, 0.013, 0.08).paint(0x160d1b, 0x160d1b, { line: 0 })]),
    ]));
    this.head.position.set(0, 0.315, 0.235);
    this.body.add(this.head);
    for (const [x, z] of [[0.045, 0.12], [-0.045, 0.12], [0.048, -0.12], [-0.048, -0.12]]) {
      const g = new THREE.Group();
      g.add(mk([tube([[0, 0.02, 0], [0, -0.08, z > 0 ? 0.008 : -0.014], [0, -0.165, 0.004]], [0.033, 0.024, 0.022], { seg: 10 }).paint(O, OS).touch(([, y]) => (y < -0.13 ? { c: W, s: WS } : undefined))]));
      g.position.set(x, 0.185, z); this.legs.push(g); this.body.add(g);
    }
    let parent: THREE.Object3D = this.body;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : 0.235, i ? -0.082 : -0.175); g.add(mk([tube([[0, 0, 0], [0, 0, -0.085]], [0.022 - i * 0.003, 0.02 - i * 0.003], { seg: 9 }).paint(i === 3 ? 0xc4692a : O, i === 3 ? 0x8a3f22 : OS)])); parent.add(g); this.tail.push(g); parent = g; }
    this.root.add(this.body);
    this.root.scale.setScalar(1.22);
    caster(this.root, LAYER_DYN);
    scene.add(this.root);
    this.sit(0);
  }
  sit(i: number) { const p = PERCH[i]; this.at = i; this.running = false; this.pos.set(p[0], p[1], p[2]); this.yaw = p[3]; }
  runTo(i: number, via: [number, number][] = []) {
    this.from.copy(this.pos); this.to.set(PERCH[i][0], PERCH[i][1], PERCH[i][2]); this.at = i;
    this.via = [this.from.clone(), ...via.map(([x, z]) => new THREE.Vector3(x, 0, z)), this.to.clone()];
    let L = 0; for (let k = 1; k < this.via.length; k++) L += this.via[k].distanceTo(this.via[k - 1]);
    this.T = L / 5.4; this.t = 0; this.paw = 0; this.running = true;
  }
  update(dt: number) {
    this.clock += dt;
    const c = this.clock;
    if (this.running) {
      this.t += dt;
      const u = clamp(this.t / this.T), n = this.via.length - 1, x = Math.min(n - 1e-4, u * n), k = Math.floor(x), f = x - k, a = this.via[k], b = this.via[k + 1];
      const hop = k === 0 || k === n - 1;
      const px = this.pos.x, pz = this.pos.z;
      this.pos.set(lerp(a.x, b.x, f), hop ? (a.y > b.y ? lerp(a.y, b.y, ease.in2(f)) + Math.sin(f * Math.PI) * 0.25 : lerp(a.y, b.y, ease.out2(f)) + Math.sin(f * Math.PI) * 0.35) : 0, lerp(a.z, b.z, f));
      const dx = this.pos.x - px, dz = this.pos.z - pz, d = Math.hypot(dx, dz);
      if (d > 1e-4) this.yaw = dampAng(this.yaw, Math.atan2(dx, dz), 14, dt);
      this.paw += d; if (this.paw > 0.62 && this.pos.y < 0.05) { this.paw = 0; this.onPaw(this.pos.x, this.pos.z, this.yaw); }
      const g = c * 19;
      this.legs[0].rotation.x = Math.sin(g) * 1.05; this.legs[1].rotation.x = Math.sin(g + 0.5) * 1.05; this.legs[2].rotation.x = Math.sin(g + Math.PI) * 1.05; this.legs[3].rotation.x = Math.sin(g + Math.PI + 0.5) * 1.05;
      this.body.rotation.x = Math.sin(g + 0.8) * 0.13; this.body.position.y = Math.abs(Math.sin(g * 0.5)) * 0.045; this.body.scale.z = 1 + Math.sin(g) * 0.07;
      this.tail.forEach((q, i) => { q.rotation.x = 0.12 - i * 0.04 + Math.sin(g * 0.5 + i) * 0.1; q.rotation.y = 0; });
      this.head.rotation.set(0.05, 0, 0);
      if (u >= 1) { this.running = false; this.yaw = PERCH[this.at][3]; this.pos.copy(this.to); this.onArrive(); }
    } else {
      // loaf: tucked legs, judging
      this.body.rotation.x = -0.3; this.body.position.y = -0.045 + Math.sin(c * 1.7) * 0.004; this.body.scale.z = 0.9;
      this.legs[0].rotation.x = this.legs[1].rotation.x = 0.3; this.legs[2].rotation.x = this.legs[3].rotation.x = -1.15;
      this.tail.forEach((q, i) => { q.rotation.x = 0.35 - i * 0.05; q.rotation.y = Math.sin(c * 1.6 + i * 0.6) * 0.42; });
      this.head.rotation.set(0.24, Math.sin(c * 0.4) * 0.45, Math.sin(c * 0.7) * 0.06);
    }
    this.root.rotation.y = this.yaw;
  }
}
