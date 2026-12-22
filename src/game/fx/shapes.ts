import * as THREE from 'three';
import { LAYER, shared } from '../render/toon';
import { clamp, ease, rand } from '../core/math';

const NOISE = /* glsl */ `
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`;

// ------------------------------------------------------------------------------------------------ slash arcs
const ARC_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uT, uSeed; uniform vec3 uCore, uEdge, uInkC;
${NOISE}
void main(){
  float u = vUv.x, v = vUv.y;
  float head = smoothstep(0., .42, uT) * 1.12, tail = smoothstep(.16, 1., uT) * 1.15;
  if (u > head || u < tail - .12) discard;
  float k = clamp((u - tail) / max(head - tail, .05), 0., 1.);           // 0 tail .. 1 head
  float w = pow(k, .6) * (1. - smoothstep(.90, 1., k) * .85);             // crescent thickness
  float n = n2(vec2(u * 16. + uSeed * 9., v * 5.)) * .34 + n2(vec2(u * 60., v * 14. + uSeed)) * .12;
  float d = v - (1. - w);
  float e = d - n * (1. - k) * .8 - .05 * n;
  if (e < 0.) discard;
  float top = 1. - v;
  vec3 c = mix(uEdge, uCore, smoothstep(.10, .13, e) );
  c = mix(c, uEdge, step(.86, v) );
  if (top < .035 || e < .035) c = uInkC;
  gl_FragColor = vec4(c, 0.);
}`;

interface Arc { m: THREE.Mesh; mat: THREE.ShaderMaterial; t: number; life: number; grow: number; base: number }

export class Shapes {
  group = new THREE.Group();
  private arcs: Arc[] = [];
  private rings: Arc[] = [];
  private bolts: Bolts;

  constructor() {
    // annulus sector lying in XZ, opening towards +Z
    const seg = 56, g = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [], I: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, a = (u - 0.5) * Math.PI * 1.5;
      for (const v of [0, 1]) { const r = v ? 1 : 0.42; P.push(Math.sin(a) * r, v ? 0 : 0.05, Math.cos(a) * r); U.push(u, v); }
      if (i < seg) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: ARC_FRAG, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uSeed: { value: 0 }, uCore: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() }, uInkC: { value: new THREE.Color('#0D0A14') } } });
      const m = new THREE.Mesh(g, mat);
      m.visible = false; m.frustumCulled = false; m.layers.set(LAYER.FX);
      this.group.add(m);
      this.arcs.push({ m, mat, t: 1, life: 0.2, grow: 0, base: 1 });
    }
    const rg = new THREE.RingGeometry(0.62, 1, 72, 1);
    rg.rotateX(-Math.PI / 2);
    const rf = `varying vec3 vP; uniform float uT, uSeed; uniform vec3 uCore, uInkC; ${NOISE}
      void main(){ float r = length(vP.xz), a = atan(vP.z, vP.x);
        float w = .36 * (1. - uT), n = n2(vec2(a * 6. + uSeed, 3.)) * .5 + n2(vec2(a * 19. + uSeed, 9.)) * .3;
        float e = r - (1. - w * (.55 + n)); if (e < 0. || w < .02) discard;
        gl_FragColor = vec4(e < .016 || r > .988 ? uInkC : uCore, 0.); }`;
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: rf, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uSeed: { value: 0 }, uCore: { value: new THREE.Color() }, uInkC: { value: new THREE.Color('#0D0A14') } } });
      const m = new THREE.Mesh(rg, mat);
      m.visible = false; m.frustumCulled = false; m.layers.set(LAYER.FX);
      this.group.add(m);
      this.rings.push({ m, mat, t: 1, life: 0.4, grow: 0, base: 1 });
    }
    this.bolts = new Bolts();
    this.group.add(this.bolts.mesh);
  }

  /** yaw: facing, roll: blade tilt, dir: 1 = left to right */
  arc(at: THREE.Vector3, yaw: number, o: { r?: number; roll?: number; pitch?: number; dir?: number; life?: number; core?: string; edge?: string; glow?: number } = {}) {
    const a = this.arcs.reduce((b, c) => (c.t > b.t ? c : b));
    a.t = 0; a.life = o.life ?? 0.24; a.base = o.r ?? 1.5; a.grow = 0.16;
    a.m.visible = true;
    a.m.position.copy(at);
    a.m.rotation.set(0, 0, 0);
    a.m.rotateY(yaw); a.m.rotateZ(o.roll ?? 0); a.m.rotateX(o.pitch ?? 0);
    a.m.scale.set((o.dir ?? 1) * a.base, a.base, a.base);
    a.m.userData.dir = o.dir ?? 1;
    a.mat.uniforms.uSeed.value = Math.random();
    a.mat.uniforms.uCore.value.set(o.core ?? '#ffffff').multiplyScalar(o.glow ?? 1.12);
    a.mat.uniforms.uEdge.value.set(o.edge ?? '#5fe3d2');
  }

  ring(at: THREE.Vector3, r: number, o: { life?: number; col?: string; glow?: number; tilt?: THREE.Euler } = {}) {
    const a = this.rings.reduce((b, c) => (c.t > b.t ? c : b));
    a.t = 0; a.life = o.life ?? 0.45; a.base = r; a.m.visible = true;
    a.m.position.copy(at);
    a.m.rotation.copy(o.tilt ?? new THREE.Euler());
    a.mat.uniforms.uSeed.value = Math.random() * 9;
    a.mat.uniforms.uCore.value.set(o.col ?? '#ffffff').multiplyScalar(o.glow ?? 1);
  }

  bolt(a: THREE.Vector3, b: THREE.Vector3, o: { life?: number; width?: number; jag?: number; col?: string } = {}) { this.bolts.add(a, b, o); }

  update(dt: number, cam: THREE.Camera) {
    for (const a of this.arcs) {
      if (a.t >= 1) { a.m.visible = false; continue; }
      a.t += dt / a.life;
      a.mat.uniforms.uT.value = clamp(a.t);
      const s = a.base * (1 + a.grow * ease.out(clamp(a.t)));
      a.m.scale.set(s * a.m.userData.dir, s, s);
    }
    for (const a of this.rings) {
      if (a.t >= 1) { a.m.visible = false; continue; }
      a.t += dt / a.life;
      a.mat.uniforms.uT.value = clamp(a.t);
      a.m.scale.setScalar(a.base * ease.outQ(clamp(a.t)));
    }
    this.bolts.update(dt, cam);
  }

  clear() { for (const a of [...this.arcs, ...this.rings]) { a.t = 1; a.m.visible = false; } this.bolts.clear(); }
}

// ------------------------------------------------------------------------------------------------ lightning
interface Bolt { a: THREE.Vector3; b: THREE.Vector3; t: number; life: number; w: number; jag: number; c: THREE.Color; pts: THREE.Vector3[]; tick: number }

/** Hand-drawn lightning: jagged ribbons redrawn on twos. */
class Bolts {
  mesh: THREE.Mesh;
  private list: Bolt[] = [];
  private pos: THREE.BufferAttribute;
  private col: THREE.BufferAttribute;
  private N = 11;
  private cap = 26;

  constructor() {
    const g = new THREE.BufferGeometry(), n = this.cap * this.N * 4;
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    this.col = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    const I: number[] = [];
    for (let b = 0; b < this.cap; b++) for (let l = 0; l < 2; l++) for (let i = 0; i < this.N - 1; i++) { const k = (b * 2 + l) * this.N * 2 + i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 c; void main(){ c = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4(c, 0.); }' }));
    this.mesh.frustumCulled = false;
    this.mesh.layers.set(LAYER.FX);
  }

  add(a: THREE.Vector3, b: THREE.Vector3, o: { life?: number; width?: number; jag?: number; col?: string }) {
    if (this.list.length >= this.cap) this.list.shift();
    this.list.push({ a: a.clone(), b: b.clone(), t: 0, life: o.life ?? 0.16, w: o.width ?? 0.04, jag: o.jag ?? 0.22, c: new THREE.Color(o.col ?? '#b98cff'), pts: [], tick: 0 });
  }

  update(dt: number, cam: THREE.Camera) {
    this.list = this.list.filter((b) => (b.t += dt / b.life) < 1);
    const P = this.pos.array as Float32Array, C = this.col.array as Float32Array;
    P.fill(0);
    const eye = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    this.list.forEach((b, bi) => {
      b.tick -= dt;
      if (b.tick <= 0) {
        b.tick = 0.05;
        const L = b.a.distanceTo(b.b);
        b.pts = Array.from({ length: this.N }, (_, i) => {
          const k = i / (this.N - 1), e = Math.sin(k * Math.PI) ** 0.5 * b.jag * L;
          return b.a.clone().lerp(b.b, k).add(new THREE.Vector3(rand(-e, e), rand(-e, e), rand(-e, e)));
        });
      }
      const fade = 1 - clamp(b.t) ** 2;
      for (let l = 0; l < 2; l++) for (let i = 0; i < this.N; i++) {
        const p = b.pts[i], q = b.pts[Math.min(i + 1, this.N - 1)], o = b.pts[Math.max(i - 1, 0)];
        const side = q.clone().sub(o).cross(eye.clone().sub(p)).normalize().multiplyScalar(b.w * fade * (l ? 0.42 : 1) * (0.35 + Math.sin((i / (this.N - 1)) * Math.PI)));
        const to = eye.clone().sub(p).normalize().multiplyScalar(l * 0.02);
        const k = ((bi * 2 + l) * this.N + i) * 2 * 3;
        P[k] = p.x + side.x + to.x; P[k + 1] = p.y + side.y + to.y; P[k + 2] = p.z + side.z + to.z;
        P[k + 3] = p.x - side.x + to.x; P[k + 4] = p.y - side.y + to.y; P[k + 5] = p.z - side.z + to.z;
        const c = l ? [1.5, 1.5, 1.6] : [b.c.r * 1.2, b.c.g * 1.2, b.c.b * 1.2];
        for (const j of [0, 3]) { C[k + j] = c[0]; C[k + j + 1] = c[1]; C[k + j + 2] = c[2]; }
      }
    });
    this.pos.needsUpdate = true;
    this.col.needsUpdate = true;
  }

  clear() { this.list.length = 0; }
}

// ------------------------------------------------------------------------------------------------ gravity core
const SWIRL_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime, uPow, uSpin, uCut; uniform vec3 uA, uB;
${NOISE}
void main(){
  float a = vUv.x * 6.2831853, r = vUv.y;
  float s = a * 1. + r * uSpin - uTime * 9. * (.4 + uPow);
  vec2 q = vec2(cos(s), sin(s)) * (1.8 + r * 2.4);
  float n = n2(q * 1.4 + r * 7.) * .6 + n2(vec2(s * 3.1, r * 26.)) * .4;
  float edge = smoothstep(0., .16, r) * (1. - smoothstep(.62, 1., r));
  float k = n * (.55 + edge * .65);
  if (k < uCut + (1. - uPow) * .5) discard;
  gl_FragColor = vec4(k > uCut + .16 ? uA : uB, 0.);
}`;

/** Chibaku-Tensei-of-dust: black core, white rim, spiral debris disc and floor funnel. */
export class GravityCore {
  group = new THREE.Group();
  private ball: THREE.Mesh;
  private rim: THREE.Mesh;
  private discs: THREE.Mesh[] = [];
  private funnel: THREE.Mesh;
  private u = { uTime: shared.uTime, uPow: { value: 0 } };
  radius = 0;

  constructor() {
    const g = new THREE.SphereGeometry(1, 40, 28);
    this.ball = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec3 vN, vP, vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = position; vec4 w = modelMatrix * vec4(position, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vN, vP, vV; uniform float uTime; ${NOISE}
        void main(){ float f = 1. - max(dot(normalize(vN), normalize(vV)), 0.);
          float a = atan(vP.z, vP.x) + uTime * 2.2;
          float n = n2(vec2(a * 2.4 + vP.y * 5., vP.y * 6. - uTime * 3.));
          vec3 c = vec3(.02, .012, .035);
          c = mix(c, vec3(.36, .13, .66), step(.66, n) * step(.25, f));
          c = mix(c, vec3(.80, .52, 1.25), step(.80, n) * step(.3, f));
          c = mix(c, vec3(1.7, 1.55, 1.9), step(.80 + .06 * sin(uTime * 24.), f));
          gl_FragColor = vec4(c, .0); }`,
    }));
    this.rim = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.075, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.6, 1.45, 1.9, 0.); }' }));
    this.group.add(this.ball, this.rim);
    const mk = (geo: THREE.BufferGeometry, spin: number, cut: number, A: string, B: string) => {
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: SWIRL_FRAG, uniforms: { ...this.u, uSpin: { value: spin }, uCut: { value: cut }, uA: { value: new THREE.Color(A) }, uB: { value: new THREE.Color(B) } } }));
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    const sheet = (r0: number, r1: number, y0: number, y1: number, pw = 1) => {
      const G = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [], I: number[] = [], A = 72, R = 14;
      for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const v = j / R, a = (i / A) * Math.PI * 2, r = r0 + (r1 - r0) * v; P.push(Math.cos(a) * r, y0 + (y1 - y0) * v ** pw, Math.sin(a) * r); U.push(i / A, v); if (i < A && j < R) { const k = j * (A + 1) + i; I.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } }
      G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I);
      return G;
    };
    this.discs.push(mk(sheet(1.1, 3.4, 0, 0.12), 9, 0.52, '#ffffff', '#8a55e0'), mk(sheet(1.15, 2.5, 0, -0.1), 7, 0.56, '#d9c2ff', '#3c1c70'), mk(sheet(1.2, 4.6, 0.05, 0.5), 6, 0.64, '#ffffff', '#5b33a0'));
    this.discs[1].rotation.set(0.5, 0, 0.35); this.discs[2].rotation.set(-0.16, 0, -0.1);
    this.funnel = mk(sheet(0.5, 4.2, 0, -1, 0.55), 7, 0.60, '#efe4ff', '#6f45bd');
    this.group.traverse((o) => o.layers.set(LAYER.FX));
    this.group.visible = false;
  }

  set(radius: number, power: number, funnelY = 1.8) {
    this.radius = radius;
    this.group.visible = radius > 0.004;
    this.ball.scale.setScalar(radius); this.rim.scale.setScalar(radius);
    const k = 0.4 + radius * 0.9;
    this.discs.forEach((d) => d.scale.setScalar(k));
    this.funnel.scale.set(k * 0.9, funnelY, k * 0.9);
    this.u.uPow.value = power;
  }
}

// ------------------------------------------------------------------------------------------------ afterimages
/** Frozen copies of a skinned actor: only the bone palette is snapshotted, geometry is shared. */
export class Ghosts {
  group = new THREE.Group();
  private sets: { sk: THREE.Skeleton; meshes: THREE.SkinnedMesh[]; mat: THREE.ShaderMaterial; t: number; life: number }[] = [];

  constructor(private src: THREE.SkinnedMesh[], n = 5) {
    for (let i = 0; i < n; i++) {
      const s0 = src[0].skeleton, sk = new THREE.Skeleton(s0.bones, s0.boneInverses);
      sk.computeBoneTexture();
      sk.update = () => {};
      const mat = new THREE.ShaderMaterial({
        uniforms: { uC: { value: new THREE.Color() }, uK: { value: 0 } },
        vertexShader: `#include <common>
          #include <skinning_pars_vertex>
          varying vec3 vN; varying vec3 vV; varying float vY;
          void main(){ vec3 transformed = position, objectNormal = normal;
            #include <skinbase_vertex>
            #include <skinnormal_vertex>
            #include <skinning_vertex>
            vec4 w = modelMatrix * vec4(transformed, 1.); vN = objectNormal; vV = cameraPosition - w.xyz; vY = w.y;
            gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 uC; uniform float uK; varying vec3 vN, vV; varying float vY;
          void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV)));
            vec2 g = mod(floor(gl_FragCoord.xy / 2.), 4.); float th = fract((g.x * 5. + g.y * 7.) / 16. + .03);
            if (th > uK * (.35 + f * .9)) discard;
            gl_FragColor = vec4(mix(uC, vec3(1.), step(.72, f)), 0.); }`,
      });
      const meshes = src.map((m) => { const c = new THREE.SkinnedMesh(m.geometry, mat); c.bind(sk, m.bindMatrix); c.frustumCulled = false; c.visible = false; c.layers.set(LAYER.FX); this.group.add(c); return c; });
      this.sets.push({ sk, meshes, mat, t: 1, life: 0.3 });
    }
  }

  snap(col: string, life = 0.3) {
    const s = this.sets.reduce((a, b) => (b.t > a.t ? b : a));
    s.t = 0; s.life = life;
    s.mat.uniforms.uC.value.set(col);
    s.sk.boneMatrices!.set(this.src[0].skeleton.boneMatrices!);
    s.sk.boneTexture!.needsUpdate = true;
    for (const m of s.meshes) m.visible = true;
  }

  update(dt: number) {
    for (const s of this.sets) {
      if (s.t >= 1) continue;
      s.t += dt / s.life;
      s.mat.uniforms.uK.value = 1 - s.t;
      if (s.t >= 1) for (const m of s.meshes) m.visible = false;
    }
  }
}

// ------------------------------------------------------------------------------------------------ hose
/** Ribbed vacuum hose hanging between two moving points. */
export class Hose {
  mesh: THREE.Mesh;
  private g = new THREE.BufferGeometry();
  private n = 34; private k = 9;
  constructor(mat: THREE.Material, hull: THREE.Material, private r = 0.036) {
    const V = (this.n + 1) * (this.k + 1), I: number[] = [], mask = new Float32Array(V * 4), col = new Float32Array(V * 3);
    for (let i = 0; i <= this.n; i++) for (let j = 0; j <= this.k; j++) {
      const q = i * (this.k + 1) + j;
      mask.set([0.5, 1, 0, 0], q * 4);
      const c = i % 2 ? 0.42 : 0.62; col.set([c, c * 1.04, c * 1.16], q * 3);
      if (i < this.n && j < this.k) I.push(q, q + 1, q + this.k + 1, q + 1, q + this.k + 2, q + this.k + 1);
    }
    for (const a of ['position', 'normal', '_hulln']) this.g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    this.g.setAttribute('_mask', new THREE.BufferAttribute(mask, 4)); this.g.setAttribute('_col', new THREE.BufferAttribute(col, 3)); this.g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V * 2), 2));
    this.g.setIndex(I);
    this.mesh = new THREE.Mesh(this.g, mat);
    const h = new THREE.Mesh(this.g, hull);
    this.mesh.add(h);
    for (const m of [this.mesh, h]) m.frustumCulled = false;
    this.mesh.visible = false;
  }
  get visible() { return this.mesh.visible; }
  set visible(v: boolean) { this.mesh.visible = v; }
  update(a: THREE.Vector3, da: THREE.Vector3, b: THREE.Vector3, db: THREE.Vector3) {
    const c = new THREE.CubicBezierCurve3(a, a.clone().add(da), b.clone().add(db), b), P = this.g.attributes.position, N = this.g.attributes.normal, H = this.g.attributes._hulln;
    const t = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), up = new THREE.Vector3(0.2, 1, 0.1), p = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= this.n; i++) {
      const u = i / this.n; c.getPoint(u, p); c.getTangent(u, t); x.crossVectors(up, t).normalize(); y.crossVectors(t, x);
      const r = this.r * (i % 2 ? 0.86 : 1.06);
      for (let j = 0; j <= this.k; j++) { const an = (j / this.k) * Math.PI * 2; q.copy(x).multiplyScalar(Math.cos(an)).addScaledVector(y, Math.sin(an)); const k = i * (this.k + 1) + j; N.setXYZ(k, q.x, q.y, q.z); H.setXYZ(k, q.x, q.y, q.z); P.setXYZ(k, p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); }
    }
    P.needsUpdate = N.needsUpdate = H.needsUpdate = true;
  }
}
