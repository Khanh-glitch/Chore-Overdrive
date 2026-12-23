/** The mess: instanced trash with arcade physics, floor stains and the leaning tower of dishes. */
import * as THREE from 'three';
import { BOUNDS, SINK, type Rect } from './apartment';
import { dishGeos, trashTypes, type TrashType } from './props';
import { applyBlend, GLSL_LIB, LAYER, makeOutline, makeToon, U } from '../render/toon';

export interface Item { ty: number; p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; ax: THREE.Vector3; w: number; s: number; st: 'rest' | 'fly' | 'rain' | 'pull' | 'gone'; t: number; life: number; chain: number; hot: number; k: number }
export interface Stain { p: THREE.Vector2; r: number; seed: number; hue: number; clean: number; dead: boolean }
interface Dish { g: number; p: THREE.Vector3; q: THREE.Quaternion; to: THREE.Vector3; st: 'dirty' | 'fly' | 'clean'; t: number; from: THREE.Vector3; delay: number; hi: number }
export interface FieldEvents { pop(it: Item): void; chain(it: Item): void; land(it: Item): void; dishLand(i: number, p: THREE.Vector3): void }

const CAP = 64, _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const TY_SCALE = 1.28;

export class Field {
  group = new THREE.Group(); types: TrashType[] = trashTypes(); items: Item[] = [];
  private inst: { m: THREE.InstancedMesh; h: THREE.InstancedMesh }[] = [];
  stains: Stain[] = []; private stainMesh: THREE.InstancedMesh; private stA: THREE.InstancedBufferAttribute;
  dishes: Dish[] = []; private dinst: { m: THREE.InstancedMesh; h: THREE.InstancedMesh }[] = [];
  private tidy = [0, 0, 0, 0, 0];

  constructor(private col: Rect[]) {
    const mk = (g: THREE.BufferGeometry, cap: number, spec: number, w: number) => {
      const m = new THREE.InstancedMesh(g, makeToon({ vertexColors: true, mask: true, spec }), cap), h = new THREE.InstancedMesh(g, makeOutline(w, true), cap);
      for (let i = 0; i < cap; i++) m.setColorAt(i, _c.setRGB(1, 1, 1)); h.instanceMatrix = m.instanceMatrix; m.count = h.count = 0; m.frustumCulled = h.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.layers.enable(LAYER.DYNAMIC); this.group.add(m, h); return { m, h };
    };
    for (const t of this.types) this.inst.push(mk(t.geo, CAP, t.sfx === 'metal' || t.sfx === 'plastic' ? 0.8 : 0, 2.5));
    for (const g of dishGeos()) this.dinst.push(mk(g, 40, 0.9, 1.9));
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.stA = new THREE.InstancedBufferAttribute(new Float32Array(80 * 4), 4); g.setAttribute('aS', this.stA);
    const sm = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: { uShS: U.uShS, uShSM: U.uShSM, uTime: U.uTime },
      vertexShader: `attribute vec4 aS; varying vec2 vQ; varying vec4 vS; varying vec3 vW; void main(){ vQ=uv*2.-1.; vS=aS; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z-=.0006*gl_Position.w; }`,
      fragmentShader: /* glsl */ `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vQ; varying vec4 vS; varying vec3 vW; uniform highp sampler2DShadow uShS; uniform mat4 uShSM; uniform float uTime; ${GLSL_LIB}
      void main(){ vec2 q=vQ; float a=atan(q.y,q.x),r=length(q); float R=.56+.16*vno(vec2(cos(a),sin(a))*1.7+vS.x*9.)+.10*vno(vec2(cos(a),sin(a))*4.3+vS.x*31.); float d=r-R;
        for(int i=0;i<5;i++){ float f=float(i); float an=f*1.31+vS.x*17.; vec2 c=vec2(cos(an),sin(an))*(.72+.16*h21(vec2(f,vS.x))); d=min(d,length(q-c)-(.045+.07*h21(vec2(vS.x*3.,f)))); }
        float n=fbm(q*4.+vS.x*20.); float er=vS.z; if(er>0.) d=max(d,(er*1.25-.12)-n); float w=fwidth(d)*1.3; float al=smoothstep(w,-w,d); if(al<.02) discard;
        vec3 b=vS.y<.5?vec3(.50,.29,.20):(vS.y<1.5?vec3(.52,.22,.42):(vS.y<2.5?vec3(.38,.44,.20):vec3(.70,.20,.13)));
        vec3 c=mix(b,b*1.32+.03,smoothstep(.52,.58,fbm(q*2.6+vS.x*7.))); float hl=smoothstep(.055,.04,abs(length(q-vec2(-.10,.12))-R*.62))*step(.35,dot(normalize(q+1e-4),normalize(vec2(-.6,.8)))); c=mix(c,vec3(1.,.93,.82),hl*.85); c=mix(c,vec3(.10,.05,.08),smoothstep(-.075,-.045,d));
        vec4 s=uShSM*vec4(vW,1.); vec3 p=s.xyz*.5+.5; float l=texture(uShS,vec3(p.xy,p.z-.001)); c*=mix(vec3(.86,.72,.78),vec3(1.22,1.05,.80),l); oC=vec4(c,al*.95); oI=vec4(0.); }`,
    });
    applyBlend(sm); this.stainMesh = new THREE.InstancedMesh(g, sm, 80); this.stainMesh.count = 0; this.stainMesh.frustumCulled = false; this.stainMesh.renderOrder = 2; this.stainMesh.userData.floor = true; this.group.add(this.stainMesh);
  }

  get trashLeft() { let n = 0; for (const i of this.items) if (i.st === 'rest' || i.st === 'rain') n++; return n; }
  get stainLeft() { let n = 0; for (const s of this.stains) if (!s.dead) n++; return n; }
  get dishLeft() { let n = 0; for (const d of this.dishes) if (d.st === 'dirty') n++; return n; }

  clear() { this.items = []; this.stains = []; this.dishes = []; this.tidy = [0, 0, 0, 0, 0]; }
  blocked(x: number, z: number, m: number) { if (x < BOUNDS.x0 + m || x > BOUNDS.x1 - m || z < BOUNDS.z0 + m || z > BOUNDS.z1 - m) return true; return this.col.some((c) => x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m); }
  spot(m = 0.22, near?: THREE.Vector3, rad = 1): [number, number] { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * rad; const x = near ? near.x + Math.cos(a) * r : BOUNDS.x0 + Math.random() * (BOUNDS.x1 - BOUNDS.x0), z = near ? near.z + Math.sin(a) * r : BOUNDS.z0 + Math.random() * (BOUNDS.z1 - BOUNDS.z0); if (!this.blocked(x, z, m)) return [x, z]; } return [-1 + Math.random() * 2, 1 + Math.random()]; }

  private room(ty: number) { let n = 0; for (const i of this.items) if (i.ty === ty) n++; return n < CAP - 2; }
  addTrash(x: number, z: number, rain = false, delay = 0) {
    let ty = Math.floor(Math.random() * this.types.length); for (let k = 0; k < 12 && !this.room(ty); k++) ty = (ty + 1) % this.types.length;
    this.items.push({ ty, p: new THREE.Vector3(x, rain ? 4 + Math.random() * 2.5 + delay * 5 : 0, z), v: new THREE.Vector3(0, rain ? -2 : 0, 0), q: new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * 6.283), ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), w: 5 + Math.random() * 6, s: TY_SCALE * (0.92 + Math.random() * 0.22), st: rain ? 'rain' : 'rest', t: 0, life: 0.5, chain: 0, hot: 0, k: Math.random() });
  }
  /** clustered on purpose: one good swing should always reward several hits */
  scatter(n: number, rain = false, near?: THREE.Vector3) {
    let left = n; while (left > 0) { const c = Math.min(left, 5 + Math.floor(Math.random() * 4)); const [cx, cz] = near ? this.spot(0.3, near, 1.8) : this.spot(0.4); const o = new THREE.Vector3(cx, 0, cz); for (let i = 0; i < c; i++) { const [x, z] = this.spot(0.16, o, 0.95); this.addTrash(x, z, rain, Math.random() * 0.25 + (n - left) * 0.02); } left -= c; }
  }
  addStain(x?: number, z?: number) { if (this.stains.length > 76) return; if (x === undefined || z === undefined) [x, z] = this.spot(0.42); this.stains.push({ p: new THREE.Vector2(x, z), r: 0.85 + Math.random() * 0.5, seed: Math.random(), hue: Math.floor(Math.random() * 4), clean: 0, dead: false }); }

  addDishes(n: number) {
    const H = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const pile = i % 3, g = Math.floor(Math.random() * 5), th = [0.02, 0.02, 0.036, 0.036, 0.07][g], b = [[SINK.x, 0.69, -4.27, 0.2], [4.62, 0.89, -4.2, 0.1], [5.98, 0.89, -4.14, 0.08]][pile];
      const lean = H[pile] * 0.32; const p = new THREE.Vector3(b[0] + (Math.random() - 0.5) * b[3] + Math.sin(pile * 2 + 1) * lean * 0.5, b[1] + H[pile], b[2] + (Math.random() - 0.5) * b[3] * 0.7 + lean * 0.25); H[pile] += th * (0.9 + Math.random() * 0.5);
      const k = this.tidy[g]++; const col = Math.floor(k / 9), T = [[6.38, -4.14], [6.38, -4.38], [6.62, -4.12], [6.62, -4.34], [6.83, -4.4]][g];
      this.dishes.push({ g, p, q: new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.42, Math.random() * 6, (Math.random() - 0.5) * 0.42)), to: new THREE.Vector3(T[0] + (g === 4 ? 0 : 0) - col * 0.02, 0.89 + (k % 9) * [0.013, 0.013, 0.02, 0.02, 0.086][g] * (g === 4 ? 0.98 : 1), T[1] + (g === 4 ? col * 0.1 : col * 0.05)), st: 'dirty', t: 0, from: p.clone(), delay: 0, hi: 0.5 + Math.random() * 0.4 });
    }
  }
  /** wash n dishes; returns how many */
  washDish(n: number, delay = 0, step = 0.02): number { let c = 0; for (let i = this.dishes.length - 1; i >= 0 && c < n; i--) { const d = this.dishes[i]; if (d.st !== 'dirty') continue; d.st = 'fly'; d.t = 0; d.from.copy(d.p); d.delay = delay + c * step; c++; } return c; }

  hitItem(it: Item, dir: THREE.Vector3, pow: number, chain = 0) {
    it.st = 'fly'; it.t = 0; it.life = 0.34 + Math.random() * 0.3; it.chain = chain; it.hot = 1;
    it.v.set(dir.x * pow * (0.8 + Math.random() * 0.5) + (Math.random() - 0.5) * 2, 3.2 + Math.random() * 3.4 + pow * 0.16, dir.z * pow * (0.8 + Math.random() * 0.5) + (Math.random() - 0.5) * 2); it.w = 14 + Math.random() * 14;
  }
  /** all resting trash inside a sector */
  query(c: THREE.Vector3, r: number, dir?: THREE.Vector3, cos = -1): Item[] { const o: Item[] = []; for (const it of this.items) { if (it.st !== 'rest') continue; const dx = it.p.x - c.x, dz = it.p.z - c.z, d = Math.hypot(dx, dz); if (d > r + 0.12) continue; if (dir && d > 0.35 && (dx * dir.x + dz * dir.z) / d < cos) continue; o.push(it); } return o; }
  wipe(x: number, z: number, r: number): number { let n = 0; for (const s of this.stains) if (!s.dead && Math.hypot(s.p.x - x, s.p.y - z) < r + s.r * 0.42) { s.dead = true; n++; } return n; }

  update(dt: number, ev: FieldEvents) {
    const cnt = this.inst.map(() => 0);
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (dt > 0) {
        it.hot = Math.max(0, it.hot - dt * 9);
        if (it.st === 'fly') {
          it.t += dt; it.v.y -= 15 * dt; it.p.addScaledVector(it.v, dt); it.q.premultiply(_q.setFromAxisAngle(it.ax, it.w * dt));
          if (it.p.y < 0.03) { it.p.y = 0.03; it.v.y = Math.abs(it.v.y) * 0.4; it.v.x *= 0.7; it.v.z *= 0.7; }
          if (it.p.x < BOUNDS.x0 || it.p.x > BOUNDS.x1) { it.v.x *= -0.6; it.p.x = THREE.MathUtils.clamp(it.p.x, BOUNDS.x0, BOUNDS.x1); } if (it.p.z < BOUNDS.z0 || it.p.z > BOUNDS.z1) { it.v.z *= -0.6; it.p.z = THREE.MathUtils.clamp(it.p.z, BOUNDS.z0, BOUNDS.z1); }
          if (it.chain < 3 && it.p.y < 0.75) for (const o of this.items) if (o.st === 'rest' && Math.abs(o.p.x - it.p.x) < 0.34 && Math.abs(o.p.z - it.p.z) < 0.34) { this.hitItem(o, _s.set(it.v.x, 0, it.v.z).normalize().clone(), Math.hypot(it.v.x, it.v.z) * 0.8, it.chain + 1); ev.chain(o); }
          if (it.t > it.life) { it.st = 'gone'; ev.pop(it); }
        } else if (it.st === 'rain') {
          it.v.y -= 13 * dt; it.p.y += it.v.y * dt; it.q.premultiply(_q.setFromAxisAngle(it.ax, it.w * 0.6 * dt));
          if (it.p.y <= 0) { it.p.y = 0; if (it.t === 0 && it.v.y < -3) { it.t = 1; it.v.y *= -0.22; ev.land(it); } else { it.st = 'rest'; it.q.setFromAxisAngle(UP, it.k * 6.283); } }
        }
        if (it.st === 'gone') { this.items.splice(i, 1); continue; }
      }
      const T = this.inst[it.ty], n = cnt[it.ty]++; if (n >= CAP) continue;
      const sq = it.st === 'fly' ? 1 + it.hot * 0.35 : 1; T.m.setMatrixAt(n, _m.compose(it.p, it.q, _s.set(it.s * sq, it.s * (2 - sq), it.s * sq))); const h = 1 + it.hot * 2.4; T.m.setColorAt(n, _c.setRGB(h, h, h));
    }
    this.inst.forEach((T, i) => { T.m.count = T.h.count = cnt[i]; T.m.instanceMatrix.needsUpdate = true; T.m.instanceColor!.needsUpdate = true; });
    // stains
    let n = 0; for (let i = this.stains.length - 1; i >= 0; i--) { const s = this.stains[i]; if (s.dead) { s.clean += dt * 3.4; if (s.clean >= 1.1) { this.stains.splice(i, 1); continue; } } }
    for (const s of this.stains) { this.stainMesh.setMatrixAt(n, _m.compose(_s.set(s.p.x, 0.017 + n * 0.00004, s.p.y).clone(), _q.setFromAxisAngle(UP, s.seed * 6), _s.set(s.r, 1, s.r))); this.stA.setXYZW(n, s.seed, s.hue, s.clean, 0); n++; }
    this.stainMesh.count = n; this.stainMesh.instanceMatrix.needsUpdate = true; this.stA.needsUpdate = true;
    // dishes
    const dc = [0, 0, 0, 0, 0]; let li = 0;
    for (const d of this.dishes) {
      if (d.st === 'fly' && dt > 0) { if (d.delay > 0) d.delay -= dt; else { d.t += dt / 0.34; const k = Math.min(1, d.t), e = k * k * (3 - 2 * k); d.p.lerpVectors(d.from, d.to, e); d.p.y += Math.sin(k * Math.PI) * d.hi; d.q.setFromAxisAngle(UP, k * 14); if (k >= 1) { d.st = 'clean'; d.p.copy(d.to); d.q.identity(); ev.dishLand(li, d.p); } } }
      li++; const D = this.dinst[d.g], k = dc[d.g]++; if (k >= 40) continue; D.m.setMatrixAt(k, _m.compose(d.p, d.q, _s.set(1, 1, 1))); if (d.st === 'dirty') _c.setRGB(0.80, 0.70, 0.55); else _c.setRGB(1.08, 1.08, 1.06); D.m.setColorAt(k, _c);
    }
    this.dinst.forEach((D, i) => { D.m.count = D.h.count = Math.min(40, dc[i]); D.m.instanceMatrix.needsUpdate = true; D.m.instanceColor!.needsUpdate = true; });
  }
}
