import * as THREE from 'three';
import { rand, TAU } from '../core/math';
import { ball, box, build, lathe, tube, type Part } from '../gfx/geo';
import { caster, charMat, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';
import { collide } from '../world/room';

export type PickupKind = 'coin' | 'heart' | 'lixi' | 'xp';

const coinParts = (): Part[] => [
  lathe([[0, -0.014], [0.085, -0.014], [0.1, 0], [0.085, 0.014], [0, 0.014]], 20).rot(90, 0, 0).paint(0xffd23a, 0xc4851a),
  box(0.035, 0.035, 0.034, 0.004).paint(0x8a5a12, 0x6a400c),
];
const breadParts = (): Part[] => [
  tube([[-0.19, 0, 0], [-0.07, 0.015, 0], [0.07, 0.015, 0], [0.19, 0, 0]], [0.035, 0.078, 0.078, 0.035], { seg: 12 }).paint(0xe9a949, 0xb06f2a),
  tube([[-0.13, 0.05, 0.045], [0.13, 0.05, 0.045]], [0.018, 0.018], { seg: 6 }).paint(0x4f9a4a, 0x2f6a2a),
  tube([[-0.1, 0.075, 0.02], [0.1, 0.075, 0.02]], [0.016, 0.016], { seg: 6 }).paint(0xe0483a, 0x8f1530),
];
const lixiParts = (): Part[] => [
  box(0.16, 0.24, 0.03, 0.01).paint(0xe0263a, 0x8f1530),
  lathe([[0, 0], [0.04, 0], [0.04, 0.008], [0, 0.008]], 16).rot(90, 0, 0).at(0, 0.02, 0.016).paint(0xffd23a, 0xc4851a),
];
const xpParts = (): Part[] => [ball(0.06, 0.06, 0.06, 10, 8).paint(0x8ff0ff, 0x3b9fd0)];

interface Drop { mesh: THREE.Object3D; kind: PickupKind; v: THREE.Vector3; t: number; on: boolean; value: number }

export class Pickups {
  private list: Drop[] = [];
  onCollect: (kind: PickupKind, value: number, p: THREE.Vector3) => void = () => {};

  constructor(scene: THREE.Scene) {
    const make = (kind: PickupKind, parts: Part[], n: number) => {
      const g = build(parts), m = charMat(), l = lineMat({ px: 2.2 });
      for (let i = 0; i < n; i++) {
        const mesh = caster(toonMesh(g, m, l), LAYER_DYN);
        mesh.visible = false; scene.add(mesh);
        this.list.push({ mesh, kind, v: new THREE.Vector3(), t: 0, on: false, value: 0 });
      }
    };
    make('coin', coinParts(), 36);
    make('heart', breadParts(), 6);
    make('lixi', lixiParts(), 8);
    make('xp', xpParts(), 24);
  }

  spawn(kind: PickupKind, at: THREE.Vector3, value = 1, spread = 1) {
    const d = this.list.find((x) => x.kind === kind && !x.on) ?? this.list.find((x) => x.kind === kind)!;
    const a = rand(0, TAU), sp = rand(0.6, 1.6) * spread;
    d.on = true; d.t = 0; d.value = value;
    d.mesh.visible = true;
    d.mesh.position.set(at.x, Math.max(0.2, at.y), at.z);
    d.v.set(Math.cos(a) * sp, rand(2.4, 3.6), Math.sin(a) * sp);
  }

  get count() { return this.list.filter((d) => d.on).length; }
  positions() { return this.list.filter((d) => d.on).map((d) => d.mesh.position); }

  update(dt: number, hero: THREE.Vector3, magnet: number) {
    if (dt <= 0) return;
    for (const d of this.list) {
      if (!d.on) continue;
      d.t += dt;
      const p = d.mesh.position, dist = Math.hypot(hero.x - p.x, hero.z - p.z);
      if (d.t > 0.35 && dist < 1.15 + magnet) {
        const k = Math.min(1, dt * (7 + d.t * 4));
        p.x += (hero.x - p.x) * k; p.z += (hero.z - p.z) * k; p.y += (0.6 - p.y) * k;
        if (dist < 0.32) { d.on = false; d.mesh.visible = false; this.onCollect(d.kind, d.value, p.clone()); continue; }
      } else {
        d.v.y -= 12 * dt; p.addScaledVector(d.v, dt);
        collide(p, 0.14);
        if (p.y < 0.14) { p.y = 0.14; d.v.y = d.v.y < -1.5 ? -d.v.y * 0.4 : 0; d.v.x *= Math.exp(-6 * dt); d.v.z *= Math.exp(-6 * dt); }
      }
      d.mesh.rotation.y += dt * (d.kind === 'heart' ? 1.8 : 4);
      if (d.kind !== 'heart') p.y += Math.sin(d.t * 5) * dt * 0.08;
      if (d.t > 14) { d.mesh.visible = Math.floor(d.t * 9) % 2 === 0; if (d.t > 17) { d.on = false; d.mesh.visible = false; } }
    }
  }

  /** Vacuum up whatever is still on the floor (end of day). */
  sweep() { for (const d of this.list) if (d.on) { d.on = false; d.mesh.visible = false; this.onCollect(d.kind, d.value, d.mesh.position.clone()); } }
  clear() { for (const d of this.list) { d.on = false; d.mesh.visible = false; } }
}
