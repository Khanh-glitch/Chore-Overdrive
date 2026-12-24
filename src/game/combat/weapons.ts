import * as THREE from 'three';
import type { Hero } from '../actors/hero';
import type { Foley } from '../core/audio';
import { TAU } from '../core/math';
import { ball, box, build, lathe, tube, type Part, type V3 } from '../gfx/geo';
import { caster, charMat, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';
import type { Vfx } from '../gfx/vfx';
import type { Mess } from '../world/mess';
import { collide } from '../world/room';

const handle = (top = 0.45, col = 0xc98a3c, grip = 0xe0263a): Part[] => [
  tube([[0, -0.6, 0], [0, (top - 0.6) / 2, 0], [0, top, 0]], [0.0125, 0.0135, 0.015], { seg: 10 }).paint(col, 0x8b5530),
  tube([[0, -0.61, 0], [0, -0.52, 0]], [0.0165, 0.0165], { seg: 10 }).paint(grip, 0x8f1530),
];

function panParts(): Part[] {
  return [
    tube([[0, -0.22, 0], [0, 0.18, 0], [0, 0.36, 0]], [0.026, 0.025, 0.035], { seg: 10 }).paint(0x40343d, 0x1d1928),
    tube([[0, 0.14, 0], [0, 0.23, 0]], [0.035, 0.032], { seg: 12 }).paint(0xc2c3c5, 0x86868a),
    lathe([[0, 0], [0.115, 0], [0.205, 0.015], [0.254, 0.063], [0.265, 0.11], [0.255, 0.12], [0.24, 0.095], [0.208, 0.049], [0.1, 0.026], [0, 0.026]], 32, 32).rot(90, 0, 0).at(0, 0.55, 0).paint(0x373641, 0x1b1827),
    lathe([[0.257, 0.096], [0.27, 0.099], [0.273, 0.111], [0.263, 0.126], [0.25, 0.117]], 32, 0).rot(90, 0, 0).at(0, 0.55, 0).paint(0xc6baba, 0x777380),
    ball(0.025, 0.022, 0.018, 12, 8).at(0, 0.35, 0.038).paint(0xb7b8c3, 0x6a6978),
  ];
}
function mopParts(): Part[] {
  const out = handle(0.56, 0x9fb7c9, 0x2f62d6);
  out.push(box(0.36, 0.06, 0.1, 0.02, 2).at(0, 0.58, 0).paint(0x2f62d6, 0x1d3486));
  for (let i = 0; i < 26; i++) {
    const x = -0.17 + (i / 25) * 0.34, z = (i % 2 ? 1 : -1) * 0.028;
    out.push(tube([[x, 0.6, z * 0.4], [x * 1.15, 0.72, z], [x * 1.3 + Math.sin(i * 7) * 0.02, 0.84 + (i % 3) * 0.015, z * 1.3]], [0.014, 0.013, 0.008], { seg: 6, rings: 5 }).paint(i % 3 ? 0xf4f7ff : 0x8fd0ff, i % 3 ? 0xaab4d8 : 0x4a8ac0));
  }
  return out;
}
function dusterParts(): Part[] {
  const out = handle(0.4, 0xd6a367, 0x8a3fbf);
  const cols = [0xb4582c, 0xf3d9a6, 0x7a2f1e, 0xe8843a, 0x3b2a26];
  for (let i = 0; i < 44; i++) {
    const h = 0.38 + (i / 44) * 0.26, a = i * 2.399, r = 0.11 + Math.sin(i * 3.1) * 0.025;
    const d: V3 = [Math.cos(a), 0, Math.sin(a)];
    out.push(tube([[d[0] * 0.015, h, d[2] * 0.015], [d[0] * r * 0.7, h + 0.1, d[2] * r * 0.7], [d[0] * r * 1.15, h + 0.13 - (i % 3) * 0.03, d[2] * r * 1.15]], [[0.008, 0.008], [0.028, 0.008], [0.003, 0.002]], { seg: 6, rings: 5 }).paint(cols[i % cols.length], 0x5a2a1c));
  }
  return out;
}
function racketParts(): Part[] {
  const out = handle(0.3, 0x2b2632, 0x39c46a);
  const ring: V3[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU - Math.PI / 2; ring.push([Math.cos(a) * 0.17, 0.55 + Math.sin(a) * 0.22, 0]); }
  out.push(tube(ring, ring.map(() => 0.018), { seg: 8, rings: 48 }).paint(0xffd426, 0xc4901a));
  for (let i = -3; i <= 3; i++) { const x = i * 0.043, h = Math.sqrt(Math.max(0, 1 - (x / 0.17) ** 2)) * 0.22; out.push(tube([[x, 0.55 - h, 0], [x, 0.55 + h, 0]], [0.0035, 0.0035], { seg: 4 }).paint(0xd9e4ff, 0x8892b8, { line: 0 })); }
  for (let j = -4; j <= 4; j++) { const y = j * 0.045, w = Math.sqrt(Math.max(0, 1 - (y / 0.22) ** 2)) * 0.17; out.push(tube([[-w, 0.55 + y, 0.004], [w, 0.55 + y, 0.004]], [0.0035, 0.0035], { seg: 4 }).paint(0xd9e4ff, 0x8892b8, { line: 0 })); }
  out.push(box(0.05, 0.07, 0.05, 0.012).at(0, 0.3, 0).paint(0x39c46a, 0x1f7a40));
  return out;
}
function vacParts(): Part[] {
  const out = handle(0.34, 0x8d8a99, 0x2a2433);
  out.push(lathe([[0, 0], [0.07, 0], [0.085, 0.04], [0.085, 0.22], [0.06, 0.26], [0, 0.26]], 20).at(0, 0.3, 0).paint(0xe0263a, 0x8f1530));
  out.push(ball(0.05, 0.05, 0.05, 12, 8).at(0, 0.44, 0.06).paint(0xbfe9ff, 0x5a9ac0));
  out.push(tube([[0, 0.54, 0], [0, 0.7, 0]], [0.026, 0.034], { seg: 12 }).paint(0x2a2433, 0x15101c));
  out.push(box(0.4, 0.075, 0.11, 0.025, 3).at(0, 0.75, 0).paint(0x3b3f4a, 0x1f2129));
  out.push(box(0.36, 0.025, 0.08, 0.008).at(0, 0.795, 0).paint(0x0d0a14, 0x0d0a14));
  return out;
}
function durianParts(): Part[] {
  const out: Part[] = [ball(0.27, 0.33, 0.27, 24, 16).paint(0x9fa944, 0x616b27), tube([[0, 0.28, 0], [0.02, 0.42, 0.01]], [0.054, 0.028], { seg: 8 }).paint(0x785334, 0x4c3325)];
  for (let i = 0; i < 62; i++) { const y = 1 - (2 * (i + 0.5)) / 62, a = i * 2.399963229728653, r = Math.sqrt(1 - y * y), n: V3 = [Math.cos(a) * r, y, Math.sin(a) * r], p: V3 = [n[0] * 0.26, n[1] * 0.32, n[2] * 0.26], q: V3 = [p[0] + n[0] * 0.092, p[1] + n[1] * 0.092, p[2] + n[2] * 0.092]; out.push(tube([p, q], [0.047, 0.0025], { seg: 7 }).paint(i % 3 === 0 ? 0xd2bd64 : 0xb0a44e, 0x72763b)); }
  return out;
}

/** Hand-held tools swapped onto the hero's broom bone, plus the flying durian. */
export class Weapons {
  weapon = 'broom';
  private broom: THREE.Group;
  private normal: THREE.Object3D[];
  private models: Record<string, THREE.Object3D> = {};
  private durian: THREE.Object3D;
  private fruit: 'idle' | 'fall' | 'rest' | 'fly' = 'idle';
  private v = new THREE.Vector3();
  private t = 0;
  private progress = 0;
  private level = 0;

  constructor(scene: THREE.Scene, private hero: Hero, private mess: Mess, private vfx: Vfx, private snd: Foley) {
    this.broom = (hero as unknown as { props: Record<string, THREE.Group> }).props.broom;
    this.normal = [...this.broom.children];
    for (const [k, parts] of Object.entries({ pan: panParts, mop: mopParts, duster: dusterParts, racket: racketParts, vac: vacParts })) {
      const m = toonMesh(build(parts()), charMat({ light: hero.light }), lineMat({ px: 2.3 }));
      m.visible = false;
      this.models[k] = caster(m, LAYER_DYN);
      this.broom.add(this.models[k]);
    }
    this.durian = toonMesh(build(durianParts()), charMat({ light: hero.light }), lineMat({ px: 2.3 }));
    this.durian.visible = false;
    scene.add(caster(this.durian, LAYER_DYN));
  }

  equip(w: string) {
    this.weapon = w;
    this.normal.forEach((o) => (o.visible = w === 'broom' || !this.models[w]));
    for (const [k, m] of Object.entries(this.models)) m.visible = k === w;
  }
  setDurian(level: number) { this.level = Math.max(0, Math.min(3, Math.floor(level))); if (!this.level) this.clearFruit(); }
  private clearFruit() { this.durian.visible = false; this.fruit = 'idle'; this.t = 0; this.progress = 0; this.v.set(0, 0, 0); }
  reset() { this.clearFruit(); this.level = 0; this.equip('broom'); }

  clean(n = 1) {
    if (!this.level || n <= 0) return;
    this.progress += n;
    const need = [0, 34, 24, 16][this.level];
    if (this.fruit !== 'idle' || this.progress < need) return;
    this.progress %= need;
    const a = this.hero.yaw + 1.6, p = this.hero.pos.clone().add(new THREE.Vector3(Math.sin(a) * 2.1, 0, Math.cos(a) * 2.1));
    collide(p, 0.4); p.y = 5;
    this.durian.position.copy(p); this.durian.rotation.set(0, 0, 0); this.v.set(0, 0, 0); this.durian.visible = true; this.fruit = 'fall'; this.t = 0;
  }

  /** Weapon flavour on every swing; returns true if the durian was launched. */
  strike(p: THREE.Vector3, yaw: number, range: number, half: number) {
    const at = { x: p.x + Math.sin(yaw) * 0.9, y: 0.85, z: p.z + Math.cos(yaw) * 0.9 };
    if (this.weapon === 'pan') this.vfx.words.emit('BENG!', at, { h: 0.4, fill: '#fff1c2', life: 0.4 });
    if (this.weapon === 'duster') this.vfx.sparks.emit(at, { n: 5, k: 5, size: 0.04, vel: 2, up: 1.6, g: 3, life: 0.8, c: [[0.7, 0.35, 0.18], [0.95, 0.85, 0.65]] });
    if (this.fruit !== 'rest') return false;
    const dx = this.durian.position.x - p.x, dz = this.durian.position.z - p.z, a = Math.atan2(dx, dz), dif = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw));
    if (Math.hypot(dx, dz) > range + 0.35 || Math.abs(dif) > half) return false;
    this.fruit = 'fly'; this.t = 0; this.v.set(Math.sin(yaw) * 8, 3.6, Math.cos(yaw) * 8); this.snd.smash();
    return true;
  }

  update(dt: number, active: boolean, onBoom?: (p: THREE.Vector3) => void) {
    if (!active || dt <= 0 || this.fruit === 'idle') return;
    this.t += dt;
    const d = this.durian;
    if (this.fruit === 'rest') { d.rotation.z = Math.sin(this.t * 5) * 0.05; if (this.t > 22) { this.fruit = 'idle'; d.visible = false; } return; }
    this.v.y -= 17 * dt; d.position.addScaledVector(this.v, dt); d.rotation.x += dt * (this.fruit === 'fly' ? 13 : 1.2);
    if (this.fruit === 'fall' && d.position.y <= 0.33) { d.position.y = 0.33; d.rotation.x = 0; this.fruit = 'rest'; this.t = 0; this.snd.poof(0.7); this.vfx.puffs.emit(d.position, { n: 5, size: 0.22, spread: 0.25, life: 0.45 }); this.vfx.words.emit('SẦU RIÊNG!', { x: d.position.x, y: 1.1, z: d.position.z }, { h: 0.3, fill: '#e7f39b', life: 0.8 }); return; }
    if (this.fruit === 'fly' && (this.t > 0.55 || collide(d.position, 0.12) || (this.t > 0.08 && this.mess.bunnies.some((b) => Math.hypot(b.p.x - d.position.x, b.p.z - d.position.z) < 0.5)))) {
      const p = d.position.clone().setY(0.15);
      this.fruit = 'idle'; d.visible = false; this.snd.boom();
      this.vfx.rings.emit(p, 3.2, [0.85, 1, 0.35]); this.vfx.puffs.emit(p, { n: 18, size: 0.34, spread: 1.1, vel: 3, life: 0.7 }); this.vfx.words.emit('THÚÚÚI!', { x: p.x, y: 1.3, z: p.z }, { h: 0.77, fill: '#e7f39b', life: 1 });
      this.mess.strike(p, 0, 2.7, 4, 3, 99);
      onBoom?.(p);
    }
  }
}
