/**
 * Tiny modelling kit. Every primitive ships with
 *  - vertex colours (flat paint, optional bottom gradient)
 *  - `_onrm`: normals welded across hard edges, so the inverted hull never tears at a corner
 *  - `_mask`: r = shadow threshold, g = outline width
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';


export interface Part {
  x?: number; y?: number; z?: number;
  rx?: number; ry?: number; rz?: number;
  sx?: number; sy?: number; sz?: number;
  /** outline weight 0..1 */
  line?: number;
  /** darken towards the bottom, like a painted gradient */
  grad?: number;
  r?: number;
}

export function weld(g: THREE.BufferGeometry, line = 1) {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  const p = g.attributes.position as THREE.BufferAttribute;
  const ix = g.index!;
  const key: string[] = [];
  for (let i = 0; i < p.count; i++) key.push(`${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`);
  const acc = new Map<string, THREE.Vector3>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let i = 0; i < ix.count; i += 3) {
    const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    a.fromBufferAttribute(p, t[0]); b.fromBufferAttribute(p, t[1]); c.fromBufferAttribute(p, t[2]);
    n.subVectors(b, a).cross(e1.subVectors(c, a));
    if (n.lengthSq() < 1e-14) continue;
    n.normalize();
    const v = [a, b, c];
    for (let k = 0; k < 3; k++) {
      e1.subVectors(v[(k + 1) % 3], v[k]).normalize();
      e2.subVectors(v[(k + 2) % 3], v[k]).normalize();
      const w = Math.acos(THREE.MathUtils.clamp(e1.dot(e2), -1, 1));
      const kk = key[t[k]];
      let s = acc.get(kk);
      if (!s) acc.set(kk, (s = new THREE.Vector3()));
      s.addScaledVector(n, w);
    }
  }
  const o = new Float32Array(p.count * 3), m = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const s = acc.get(key[i]);
    const l = s ? s.length() || 1 : 1;
    o[i * 3] = s ? s.x / l : 0; o[i * 3 + 1] = s ? s.y / l : 1; o[i * 3 + 2] = s ? s.z / l : 0;
    m[i * 3] = 0.5; m[i * 3 + 1] = line; m[i * 3 + 2] = 0;
  }
  g.setAttribute('_onrm', new THREE.BufferAttribute(o, 3));
  g.setAttribute('_mask', new THREE.BufferAttribute(m, 3));
  return g;
}

/** 24-vertex chamfered box with face-weighted normals: flat faces, a catching highlight on the edges. */
export function chamferBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  r = Math.min(r, w * 0.49, h * 0.49, d * 0.49);
  const H = [w / 2, h / 2, d / 2];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const id = (sx: number, sy: number, sz: number, ax: number) => ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + ax;
  for (let k = 0; k < 8; k++) {
    const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1];
    for (let ax = 0; ax < 3; ax++) {
      const p = [0, 1, 2].map((i) => s[i] * (i === ax ? H[i] : H[i] - r));
      pos.push(...p);
      nor.push(...[0, 1, 2].map((i) => (i === ax ? s[i] : 0)));
      uv.push(ax === 0 ? p[2] / d + 0.5 : p[0] / w + 0.5, ax === 1 ? p[2] / d + 0.5 : p[1] / h + 0.5);
    }
  }
  const P = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a: number, b: number, c: number) => {
    const A = P(a), n = P(b).sub(A).cross(P(c).sub(A));
    const m = P(a).add(P(b)).add(P(c));
    if (n.dot(m) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const quad = (a: number, b: number, c: number, d2: number) => { tri(a, b, c); tri(a, c, d2); };
  for (const s of [-1, 1]) {
    quad(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0));
    quad(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1));
    quad(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      quad(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, 1, 1), id(s, t, -1, 1));
      quad(id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), id(s, -1, t, 2));
      quad(id(-1, s, t, 1), id(1, s, t, 1), id(1, s, t, 2), id(-1, s, t, 2));
      for (const u of [-1, 1]) tri(id(s, t, u, 0), id(s, t, u, 1), id(s, t, u, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Builder {
  private list: THREE.BufferGeometry[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];

  /** run `fn` inside a transformed group */
  at(o: Part, fn: () => void) {
    this.stack.push(this.top().clone().multiply(this.mat(o)));
    fn();
    this.stack.pop();
    return this;
  }
  private top() { return this.stack[this.stack.length - 1]; }
  private mat(o: Part) {
    _e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ');
    return _m.compose(_p.set(o.x ?? 0, o.y ?? 0, o.z ?? 0), _q.setFromEuler(_e), _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)).clone();
  }

  add(g: THREE.BufferGeometry, color: string, o: Part = {}) {
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    weld(g, o.line ?? 1);
    _c.set(color);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    g.computeBoundingBox();
    const y0 = g.boundingBox!.min.y, yh = Math.max(1e-5, g.boundingBox!.max.y - y0), gr = o.grad ?? 0;
    for (let i = 0; i < p.count; i++) {
      const k = 1 - gr * (1 - (p.getY(i) - y0) / yh);
      col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * Math.min(1, k * (1 + gr * 0.25));
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = this.top().clone().multiply(this.mat(o));
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    p.applyMatrix4(m);
    for (const k of ['normal', '_onrm']) {
      const a = g.attributes[k];
      for (let i = 0; i < a.count; i++) { _p.fromBufferAttribute(a, i).applyMatrix3(nm).normalize(); a.setXYZ(i, _p.x, _p.y, _p.z); }
    }
    if (m.determinant() < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } }
    this.list.push(g);
    return this;
  }

  box(w: number, h: number, d: number, color: string, o: Part = {}) { return this.add(chamferBox(w, h, d, o.r ?? 0.012), color, o); }
  cyl(rt: number, rb: number, h: number, color: string, o: Part & { seg?: number } = {}) {
    const c = Math.min(0.012, h * 0.2, Math.max(rt, rb) * 0.2);
    return this.lathe([[0, -h / 2], [Math.max(0, rb - c), -h / 2], [rb, -h / 2 + c], [rt, h / 2 - c], [Math.max(0, rt - c), h / 2], [0, h / 2]], color, o);
  }
  lathe(pts: [number, number][], color: string, o: Part & { seg?: number } = {}) {
    return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(p[0], 0.0001), p[1])), o.seg ?? 18), color, o);
  }
  ball(r: number, color: string, o: Part & { seg?: number } = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 16, Math.round((o.seg ?? 16) * 0.7)), color, o); }
  tube(pts: [number, number, number][], r: number, color: string, o: Part & { seg?: number; rad?: number } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(c, o.seg ?? pts.length * 5, r, o.rad ?? 7), color, o);
  }
  torus(r: number, t: number, color: string, o: Part & { arc?: number } = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, 24, o.arc ?? Math.PI * 2), color, o); }
  /** lumpy cloth / paper: a sphere pushed around by cheap noise */
  blob(r: number, color: string, amp: number, seed: number, o: Part & { det?: number } = {}) {
    const g = new THREE.IcosahedronGeometry(r, o.det ?? 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      _p.fromBufferAttribute(p, i).normalize();
      const n = Math.sin(_p.x * 5 + seed) * Math.sin(_p.y * 6 + seed * 1.7) * Math.sin(_p.z * 5.5 + seed * 2.3) + 0.5 * Math.sin(_p.x * 11 + seed * 3) * Math.sin(_p.z * 12 - seed);
      _p.multiplyScalar(r * (1 + n * amp)); p.setXYZ(i, _p.x, _p.y, _p.z);
    }
    g.computeVertexNormals();
    return this.add(g, color, o);
  }

  build(): THREE.BufferGeometry {
    const g = mergeGeometries(this.list, false)!;
    const col = g.getAttribute('color'), mask = g.getAttribute('_mask');
    const c = new Float32Array(col.count * 3), sh = new Float32Array(col.count * 3), sm = new Float32Array(col.count * 4);
    for (let i=0;i<col.count;i++) {
      const srgb = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)).convertLinearToSRGB();
      c.set([srgb.r,srgb.g,srgb.b],i*3); sh.set([srgb.r*.72,srgb.g*.58,srgb.b*.74],i*3);
      sm.set([mask.getX(i),mask.getY(i),0,0],i*4);
    }
    g.setAttribute('aCol',new THREE.BufferAttribute(c,3));
    g.setAttribute('aShd',new THREE.BufferAttribute(sh,3));
    g.setAttribute('aMsk',new THREE.BufferAttribute(sm,4));
    g.setAttribute('aHull',g.getAttribute('_onrm'));
    g.deleteAttribute('color'); g.deleteAttribute('_mask'); g.deleteAttribute('_onrm');
    for (const part of this.list) part.dispose();
    g.computeBoundingSphere();
    this.list = [];
    return g;
  }
}

