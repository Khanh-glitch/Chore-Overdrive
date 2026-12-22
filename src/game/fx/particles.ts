import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LAYER, shared } from '../render/toon';
import { clamp, ease, lerp, rand } from '../core/math';

/** Puff palettes: lit, shade, ink */
export const PUFF = { dust: 0, white: 1, dark: 2, foam: 3, fire: 4 } as const;
export type PuffKind = keyof typeof PUFF;
const COLS: [string, string, string][] = [
  ['#fff3dc', '#cda68f', '#5b3b45'], ['#ffffff', '#b7b3e4', '#2f2857'], ['#6a479c', '#25143f', '#0D0A14'],
  ['#ffffff', '#8bd6ff', '#1f66bd'], ['#fff2a8', '#ff9250', '#8d2347'],
];

const PUFF_VERT = /* glsl */ `
attribute vec4 iA;
uniform vec2 uRes; uniform float uHull;
varying vec3 vN, vL; varying float vAge, vKind, vSeed;
void main(){
  float s = iA.x * 43.;
  vec3 f = vec3(3.1, 2.7, 3.4), a = position * f + vec3(s, s * 1.7, s * 2.3);
  float d = .15 * (sin(a.x) + sin(a.y) + sin(a.z)) + .055 * (sin(a.x * 2.3) + sin(a.y * 2.1 + 1.));
  vec3 g = .15 * f * cos(a);
  vec3 n = normalize(position - (g - dot(g, position) * position) * .85);
  vec4 wp = modelMatrix * instanceMatrix * vec4(position * (1. + d), 1.);
  vN = normalize(mat3(instanceMatrix) * n); vL = position; vAge = iA.y; vKind = iA.z; vSeed = s;
  vec4 c = projectionMatrix * viewMatrix * wp;
  if (uHull > .5) {
    vec3 vn = normalize(mat3(viewMatrix) * vN);
    float dist = max(c.w * 2.414 / projectionMatrix[1][1], .05);
    float px = 2.5 * clamp(pow(3. / dist, .5), .5, 1.4) * uRes.y / 1080. * (1. - smoothstep(.55, .75, iA.y));
    c.xy += normalize(vn.xy + 1e-5) * smoothstep(0., .25, length(vn.xy)) * px * 2. / uRes * c.w;
    c.z += .0004 * c.w;
  }
  gl_Position = c;
}`;

const PUFF_FRAG = /* glsl */ `
uniform vec3 uLit[5], uShd[5], uInk[5]; uniform float uHull; uniform vec3 uEnvKey;
varying vec3 vN, vL; varying float vAge, vKind, vSeed;
float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  int k = int(vKind + .5);
  if (uHull > .5) { if (vAge > .72) discard; gl_FragColor = vec4(uInk[k], 0.); return; }
  float n = n3(vL * 2.1 + vSeed);
  float er = smoothstep(.52, 1., vAge);
  if (n < er * 1.02) discard;                                  // break up in chunks instead of fading
  float l = dot(normalize(gl_FrontFacing ? vN : -vN), uEnvKey) * .5 + .5 + (n - .5) * .34;
  if (!gl_FrontFacing) l = 0.;
  float aa = fwidth(l) + .004;
  vec3 c = mix(uShd[k], uLit[k], smoothstep(.47 - aa, .47 + aa, l));
  c = mix(uShd[k] * .82, c, smoothstep(.22 - aa, .22 + aa, l));
  gl_FragColor = vec4(c, 0.);
}`;

interface Puff { p: THREE.Vector3; v: THREE.Vector3; size: number; t: number; life: number; seed: number; kind: number; drag: number; rise: number; spin: number; rot: THREE.Euler }
export interface BurstOpt { n?: number; spread?: number; speed?: number; size?: number; life?: number; kind?: PuffKind; up?: number; ring?: boolean; dir?: THREE.Vector3; rise?: number; drag?: number }

/** Chunky anime smoke: solid cel-shaded lumps with their own ink line that crack apart instead of alpha-fading. */
export class Smoke {
  mesh: THREE.InstancedMesh;
  hull: THREE.InstancedMesh;
  private a: THREE.InstancedBufferAttribute;
  private list: Puff[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();

  constructor(private cap = 260) {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal'));
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', this.a);
    const cs = (i: number) => COLS.map((c) => new THREE.Color(c[i]));
    const mk = (hull: number) => new THREE.ShaderMaterial({
      vertexShader: PUFF_VERT, fragmentShader: PUFF_FRAG, side: hull ? THREE.BackSide : THREE.DoubleSide,
      uniforms: { uHull: { value: hull }, uRes: shared.uRes, uEnvKey: shared.uEnvKey, uLit: { value: cs(0) }, uShd: { value: cs(1) }, uInk: { value: cs(2) } },
    });
    this.mesh = new THREE.InstancedMesh(g, mk(0), cap);
    this.hull = new THREE.InstancedMesh(g, mk(1), cap);
    this.hull.instanceMatrix = this.mesh.instanceMatrix;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const m of [this.mesh, this.hull]) { m.frustumCulled = false; m.count = 0; m.layers.set(LAYER.FX); }
  }

  add(p: THREE.Vector3, v: THREE.Vector3, size: number, life: number, kind: PuffKind, rise = 0.5, drag = 3.2) {
    if (this.list.length >= this.cap) this.list.shift();
    this.list.push({ p: p.clone(), v: v.clone(), size, t: 0, life, seed: Math.random(), kind: PUFF[kind], drag, rise, spin: rand(-1.4, 1.4), rot: new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6)) });
  }

  burst(at: THREE.Vector3, o: BurstOpt = {}) {
    const n = o.n ?? 8;
    for (let i = 0; i < n; i++) {
      const a = o.ring ? (i / n) * Math.PI * 2 + rand(-0.15, 0.15) : rand(0, Math.PI * 2);
      const e = o.ring ? rand(0, 0.25) : Math.asin(rand(-0.2, 1));
      const d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) * (o.up ?? 1), Math.sin(a) * Math.cos(e));
      if (o.dir) d.multiplyScalar(0.55).add(o.dir);
      const sp = (o.speed ?? 3) * rand(0.45, 1.15);
      this.add(at.clone().addScaledVector(d, (o.spread ?? 0.15) * rand(0.3, 1)), d.multiplyScalar(sp), (o.size ?? 0.3) * rand(0.6, 1.25), (o.life ?? 0.7) * rand(0.75, 1.2), o.kind ?? 'dust', o.rise ?? 0.5, o.drag ?? 3.2);
    }
  }

  update(dt: number) {
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.t += dt / p.life; if (p.t >= 1) this.list.splice(i, 1); }
    for (const p of this.list) {
      p.v.multiplyScalar(Math.exp(-p.drag * dt));
      p.v.y += p.rise * dt;
      p.p.addScaledVector(p.v, dt);
      p.rot.y += p.spin * dt;
      if (p.p.y < p.size * 0.25) p.p.y = p.size * 0.25;
      const g = ease.outQ(clamp(p.t * 2.6)) * lerp(1, 0.72, clamp((p.t - 0.6) / 0.4));
      this.m.compose(p.p, this.q.setFromEuler(p.rot), this.s.setScalar(p.size * (0.22 + 0.78 * g)));
      this.mesh.setMatrixAt(n, this.m);
      this.a.setXYZW(n, p.seed, p.t, p.kind, 0);
      n++;
    }
    this.mesh.count = this.hull.count = n;
    if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true; }
  }

  clear() { this.list.length = 0; }
}

// ------------------------------------------------------------------------------------------------------------------------
export const SPR = { star: 0, dot: 1, streak: 2, drop: 3, shard: 4, bubble: 5, glint: 6 } as const;
export type SprKind = keyof typeof SPR;

const SPR_VERT = /* glsl */ `
attribute vec3 iPos, iVel; attribute vec4 iA, iC;
varying vec2 vP; varying vec4 vC; varying float vK, vSt;
void main(){
  vec4 vp = viewMatrix * vec4(iPos, 1.);
  float st = iA.y, r = iA.z;
  if (st > 1.) { vec3 vv = mat3(viewMatrix) * iVel; r = atan(vv.y, vv.x); st = 1. + (st - 1.) * clamp(length(vv.xy) / (length(vv) + .001), .15, 1.); }
  vec2 q = position.xy * 2.; vP = q; vC = iC; vK = iA.w; vSt = st;
  vec2 o = q * iA.x * vec2(st, 1.);
  float c = cos(r), s = sin(r);
  vp.xy += mat2(c, s, -s, c) * o;
  gl_Position = projectionMatrix * vp;
}`;

const SPR_FRAG = /* glsl */ `
varying vec2 vP; varying vec4 vC; varying float vK, vSt;
void main(){
  vec2 p = vP; float d; float ink = .0; vec3 c = vC.rgb;
  if (vK < .5) { vec2 q = abs(p); d = pow(q.x, .52) + pow(q.y, .52) - 1.; }
  else if (vK < 1.5) { d = length(p) - .86; ink = .2; }
  else if (vK < 2.5) { d = abs(p.y) - (1. - abs(p.x)) * .62; }
  else if (vK < 3.5) { float w = mix(.72, .02, smoothstep(-.2, 1., -p.x)); d = p.x > .15 ? length(vec2((p.x - .15) * vSt * .82, p.y)) - .72 : abs(p.y) - w; ink = .2; }
  else if (vK < 4.5) { d = max(max(-p.y - .62, p.y * .62 + p.x * .92 - .46), p.y * .5 - p.x * .8 - .52); ink = .2; }
  else if (vK < 5.5) { float l = length(p); d = l - .9; if (l < .76 && length(p - vec2(-.34, .36)) > .17) discard; }
  else { vec2 q = abs(p); d = min(max(q.x - .98, q.y - .055 * (1. - q.x)), max(q.y - .98, q.x - .055 * (1. - q.y))); d = min(d, pow(q.x, .5) + pow(q.y, .5) - .72); }
  if (d > 0.) discard;
  if (ink > 0. && d > -ink) c = vec3(.05, .04, .08);
  gl_FragColor = vec4(c, 0.);
}`;

interface Spr { p: THREE.Vector3; v: THREE.Vector3; size: number; st: number; rot: number; spin: number; t: number; life: number; kind: number; c: THREE.Color; g: number; drag: number; pop: boolean; delay: number }
export interface SprOpt { n?: number; kind?: SprKind; size?: number; speed?: number; life?: number; color?: string | string[]; gravity?: number; drag?: number; spread?: number; stretch?: number; up?: number; dir?: THREE.Vector3; pop?: boolean; glow?: number; delay?: number }

/** Flat 2D shapes in 3D space: four-point stars, droplets, streaks, shards. Hard alpha, optional ink rim. */
export class Sprites {
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  private at: Record<string, THREE.InstancedBufferAttribute> = {};
  private list: Spr[] = [];

  constructor(private cap = 520) {
    const b = new THREE.PlaneGeometry(1, 1);
    this.g.index = b.index;
    this.g.setAttribute('position', b.attributes.position);
    for (const [k, n] of [['iPos', 3], ['iVel', 3], ['iA', 4], ['iC', 4]] as const) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      this.at[k] = a;
      this.g.setAttribute(k, a);
    }
    this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ vertexShader: SPR_VERT, fragmentShader: SPR_FRAG, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.layers.set(LAYER.FX);
  }

  burst(at: THREE.Vector3, o: SprOpt = {}) {
    for (let i = 0; i < (o.n ?? 8); i++) {
      const a = rand(0, Math.PI * 2), e = Math.asin(rand(-0.3, 1));
      const d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) * (o.up ?? 1), Math.sin(a) * Math.cos(e));
      if (o.dir) d.multiplyScalar(0.6).add(o.dir);
      const col = Array.isArray(o.color) ? o.color[i % o.color.length] : o.color ?? '#ffffff';
      const c = new THREE.Color(col).multiplyScalar(o.glow ?? 1);
      if (this.list.length >= this.cap) this.list.shift();
      this.list.push({
        p: at.clone().addScaledVector(d, (o.spread ?? 0.1) * rand(0.2, 1)), v: d.multiplyScalar((o.speed ?? 3) * rand(0.35, 1.2)),
        size: (o.size ?? 0.08) * rand(0.6, 1.3), st: o.stretch ?? 1, rot: o.kind === 'star' || o.kind === 'glint' ? rand(-0.2, 0.2) : rand(0, 6), spin: o.kind === 'shard' ? rand(-9, 9) : 0,
        t: 0, life: (o.life ?? 0.5) * rand(0.7, 1.25), kind: SPR[o.kind ?? 'star'], c, g: o.gravity ?? 0, drag: o.drag ?? 2, pop: o.pop ?? true, delay: (o.delay ?? 0) * Math.random(),
      });
    }
  }

  update(dt: number) {
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; if (p.delay > 0) { p.delay -= dt; continue; } p.t += dt / p.life; if (p.t >= 1) this.list.splice(i, 1); }
    const { iPos, iVel, iA, iC } = this.at;
    for (const p of this.list) {
      if (p.delay > 0) continue;
      p.v.multiplyScalar(Math.exp(-p.drag * dt));
      p.v.y -= p.g * dt;
      p.p.addScaledVector(p.v, dt);
      p.rot += p.spin * dt;
      if (p.g > 0 && p.p.y < 0.03) { p.p.y = 0.03; p.v.y *= -0.35; }
      const s = p.pop ? Math.sin(Math.min(1, p.t * 1.15) * Math.PI) ** 0.7 : 1 - p.t ** 3;
      iPos.setXYZ(n, p.p.x, p.p.y, p.p.z); iVel.setXYZ(n, p.v.x, p.v.y, p.v.z);
      iA.setXYZW(n, p.size * s, p.st, p.rot, p.kind); iC.setXYZW(n, p.c.r, p.c.g, p.c.b, p.t);
      n++;
    }
    this.g.instanceCount = n;
    if (n) for (const k in this.at) this.at[k].needsUpdate = true;
  }

  clear() { this.list.length = 0; }
}
