import * as THREE from 'three';
import { noise1 } from '../core/math';
import { ATLAS, rgb, shadeOf, type Col } from '../gfx/geo';

/** Active camera, so ink edges on ribbons match the hull outline in pixels. */
export const VIEW = { cam: null as THREE.PerspectiveCamera | null, h: 1080 };

const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3();

/** Verlet ribbon with ink edges baked into the strip (headband tails, apron ties). */
export class Strip {
  mesh: THREE.Mesh;
  private p: THREE.Vector3[] = [];
  private o: THREE.Vector3[] = [];
  private pa: THREE.BufferAttribute;
  private na: THREE.BufferAttribute;
  private seed = Math.random() * 99;

  constructor(private N: number, private len: number, private w: number, mat: THREE.Material, o: { col?: Col; cell?: number; taper?: number } = {}) {
    const g = new THREE.BufferGeometry(), V = (N + 1) * 8;
    this.pa = new THREE.BufferAttribute(new Float32Array(V * 3), 3);
    this.na = new THREE.BufferAttribute(new Float32Array(V * 3), 3);
    this.pa.setUsage(THREE.DynamicDrawUsage);
    const uv: number[] = [], c: number[] = [], sh: number[] = [], m: number[] = [], ix: number[] = [];
    const ink = rgb(0x0d0a14), col = rgb(o.col ?? 0xffffff), cs = o.cell != null ? ([0.7, 0.55, 0.72] as const) : shadeOf(col);
    for (let j = 0; j <= N; j++)
      for (let i = 0; i < 8; i++) {
        const mid = i >= 2 && i <= 5;
        const v = j / N, u = i <= 3 ? 0 : 1;
        if (mid && o.cell != null) uv.push(((o.cell % ATLAS) + 0.02 + v * 0.62) / ATLAS, 1 - (Math.floor(o.cell / ATLAS) + 0.04 + u * 0.085) / ATLAS);
        else uv.push(0.5 / ATLAS, 1 - 0.5 / ATLAS);
        c.push(...(mid ? col : ink)); sh.push(...(mid ? cs : ink)); m.push(0.5, 1, 0, 0);
      }
    for (let j = 0; j < N; j++)
      for (const i of [0, 2, 4, 6]) {
        const q = j * 8 + i, r = q + 8;
        ix.push(q, q + 1, r + 1, q, r + 1, r);
      }
    g.setAttribute('position', this.pa); g.setAttribute('normal', this.na); g.setAttribute('aHull', this.na);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('aShd', new THREE.Float32BufferAttribute(sh, 3));
    g.setAttribute('aMsk', new THREE.Float32BufferAttribute(m, 4));
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    for (let j = 0; j <= N; j++) { this.p.push(new THREE.Vector3()); this.o.push(new THREE.Vector3()); }
    this.taper = o.taper ?? 0.25;
  }
  private taper: number;

  reset(at: THREE.Vector3, dir: THREE.Vector3) {
    this.p.forEach((q, j) => { q.copy(at).addScaledVector(dir, (j / this.N) * this.len); this.o[j].copy(q); });
  }

  update(dt: number, t: number, at: THREE.Vector3, dir: THREE.Vector3, side: THREE.Vector3, wind: THREE.Vector3) {
    const { p, o, N } = this, L = this.len / N;
    if (p[0].distanceToSquared(at) > 4) this.reset(at, dir);
    const steps = dt > 0 ? 2 : 0, h = Math.min(dt, 0.033) / 2;
    for (let k = 0; k < steps; k++) {
      for (let j = 1; j <= N; j++) {
        a.copy(p[j]).sub(o[j]).multiplyScalar(0.93);
        o[j].copy(p[j]);
        const f = noise1(t * 3.1 + this.seed + j * 0.55), u = noise1(t * 2.3 + this.seed * 2 + j * 0.4);
        p[j].add(a);
        p[j].x += (wind.x * (1 + f * 0.6) + f * 0.8) * h * h * 8;
        p[j].y += (wind.y - 5.2 + u * 2.6) * h * h * 8;
        p[j].z += (wind.z * (1 + u * 0.6) + u * 0.8) * h * h * 8;
      }
      p[0].copy(at);
      p[1].lerp(b.copy(at).addScaledVector(dir, L), 0.55);
      for (let it = 0; it < 4; it++)
        for (let j = 0; j < N; j++) {
          a.subVectors(p[j + 1], p[j]);
          const d = a.length() || 1e-5, e = (d - L) / d;
          if (j === 0) p[1].addScaledVector(a, -e);
          else { p[j].addScaledVector(a, e * 0.5); p[j + 1].addScaledVector(a, -e * 0.5); }
        }
      for (let j = 1; j <= N; j++) if (p[j].y < 0.02) p[j].y = 0.02;
    }
    const cam = VIEW.cam, dist = cam ? cam.position.distanceTo(at) : 6;
    const unit = cam ? (2 * dist * Math.tan((cam.fov * Math.PI) / 360)) / 1080 : 0.004;
    const e = unit * 2.4 * Math.min(1.9, Math.max(0.62, 6 / dist));
    for (let j = 0; j <= N; j++) {
      a.subVectors(p[Math.min(N, j + 1)], p[Math.max(0, j - 1)]).normalize();
      s.copy(side).addScaledVector(a, -side.dot(a)).normalize();
      n.crossVectors(s, a).normalize();
      const w = this.w * 0.5 * (1 - this.taper + this.taper * Math.sin(Math.min(1, (j / N) * 1.6) * 1.57)) * (j === N ? 0.86 : 1);
      const x = [-w - e, -w, -w, -w * 0.33, w * 0.33, w, w, w + e];
      const end = j === N ? e : 0;
      for (let i = 0; i < 8; i++) {
        const k = j * 8 + i, curl = (Math.abs(x[i]) / this.w) ** 2 * this.w * 0.5;
        const edge = i < 2 || i > 5 ? end : 0;
        this.pa.setXYZ(k, p[j].x + s.x * x[i] + n.x * curl + a.x * edge, p[j].y + s.y * x[i] + n.y * curl + a.y * edge, p[j].z + s.z * x[i] + n.z * curl + a.z * edge);
        this.na.setXYZ(k, n.x, n.y, n.z);
      }
    }
    this.pa.needsUpdate = true;
    this.na.needsUpdate = true;
  }
}
