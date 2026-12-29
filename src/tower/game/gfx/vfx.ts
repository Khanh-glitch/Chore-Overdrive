import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ease, lerp, rand, TAU } from '../core/math';
import type { V3 } from './geo';
import { sfxTexture, type SfxStyle } from './textures';
import { G, NOISE, NOISE_V } from './toon';

type P3 = { x: number; y: number; z: number };

/* ------------------------------------------------------------------ chunky anime smoke */

export const PAL: Record<string, [V3, V3]> = {
  dust: [[1.0, 0.95, 0.86], [0.83, 0.67, 0.62]],
  soot: [[0.56, 0.5, 0.6], [0.3, 0.24, 0.38]],
  foam: [[1.02, 1.03, 1.05], [0.66, 0.83, 0.98]],
  gold: [[1.1, 0.9, 0.42], [0.96, 0.5, 0.18]],
  dark: [[0.3, 0.24, 0.38], [0.12, 0.09, 0.18]],
  rage: [[1.05, 0.42, 0.3], [0.52, 0.1, 0.2]],
  stink: [[0.8, 0.94, 0.42], [0.42, 0.58, 0.24]],
  pink: [[1.05, 0.78, 0.9], [0.86, 0.5, 0.74]],
};

const PUFF_V = (line: boolean) => /* glsl */ `
${NOISE_V}
attribute vec4 aP; attribute vec4 aL; attribute vec3 aA; attribute vec3 aB;
uniform vec2 uRes; varying vec3 vO; varying vec3 vN; varying vec3 vA; varying vec3 vB; varying float vL; varying float vS;
float bil(vec3 p){ return 1.-abs(vn3(p)*2.-1.); }
float dsp(vec3 p,float s){ return .74+.36*bil(p*1.5+s*11.)+.15*bil(p*3.3+s*7.); }
void main(){
  vec3 p=normalize(position); float s=aL.y; vec3 q=p*dsp(p,s);
  vec3 t=normalize(abs(p.y)<.9?cross(p,vec3(0.,1.,0.)):cross(p,vec3(1.,0.,0.))), b=cross(p,t), p1=normalize(p+t*.1), p2=normalize(p+b*.1);
  vec3 n=normalize(cross(p1*dsp(p1,s)-q,p2*dsp(p2,s)-q)); n*=sign(dot(n,p)+1e-4);
  float c=cos(aL.w), d=sin(aL.w); mat2 R=mat2(c,-d,d,c); q.xz=R*q.xz; n.xz=R*n.xz;
  vO=p; vN=n; vA=aA; vB=aB; vL=aL.x; vS=s;
  vec4 mv=viewMatrix*vec4(aP.xyz+q*aP.w,1.);
  ${line ? `vec3 nv=normalize(mat3(viewMatrix)*n); float ds=max(.05,-mv.z); mv.xyz+=nv*2.5*clamp(6./ds,.62,1.9)*(uRes.y/1080.)*2.*ds/(projectionMatrix[1][1]*uRes.y);` : ''}
  gl_Position=projectionMatrix*mv;
}`;
const PUFF_F = (line: boolean) => /* glsl */ `
${NOISE}
uniform float uInk,uDark; uniform vec3 uL; varying vec3 vO; varying vec3 vN; varying vec3 vA; varying vec3 vB; varying float vL; varying float vS;
void main(){
  float e=vn3(vO*1.7+vS*5.)*.66+vn3(vO*3.9+vS*9.)*.34, cut=smoothstep(.38,1.,vL)*.98;
  if(e<cut) discard;
  ${line ? 'gl_FragColor=vec4(vec3(.051,.039,.078)*(1.-step(.5,uInk)),1.);' : `
  float nl=dot(normalize(vN),uL), a=step(.12,nl), b=step(-.42,nl);
  vec3 c=mix(mix(vB*vec3(.76,.70,.84),vB,b),vA,a);
  if(cut>.02&&e<cut+.045) c=vec3(.051,.039,.078);
  if(uInk>.5) c=vec3(a);
  gl_FragColor=vec4(c*(1.-uDark*.55),1.);`}
}`;

interface Puff { p: THREE.Vector3; v: THREE.Vector3; s0: number; s1: number; t: number; life: number; seed: number; r: number; vr: number; drag: number; g: number; a: V3; b: V3 }
export interface PuffOpt { n?: number; size?: number; spread?: number; vel?: number; up?: number; life?: number; pal?: [V3, V3]; drag?: number; g?: number; dir?: P3; grow?: number }

class Puffs {
  list: Puff[] = [];
  attract: { c: THREE.Vector3; k: number } | null = null;
  private N = 230;
  /** play keeps smoke small enough to see through */
  scale = 1;
  private g: THREE.InstancedBufferGeometry;
  private A: Record<string, THREE.InstancedBufferAttribute> = {};

  constructor(scene: THREE.Object3D) {
    const ico = new THREE.IcosahedronGeometry(1, 4);
    ico.deleteAttribute('normal'); ico.deleteAttribute('uv');
    const m = mergeVertices(ico, 1e-4);
    this.g = new THREE.InstancedBufferGeometry();
    this.g.index = m.index; this.g.setAttribute('position', m.getAttribute('position'));
    for (const [n, k] of [['aP', 4], ['aL', 4], ['aA', 3], ['aB', 3]] as const) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * k), k);
      a.setUsage(THREE.DynamicDrawUsage); this.A[n] = a; this.g.setAttribute(n, a);
    }
    this.g.instanceCount = 0;
    const u = { uRes: G.uRes, uInk: G.uInk, uDark: G.uDark, uL: { value: new THREE.Vector3(-0.5, 0.62, 0.6).normalize() } };
    for (const line of [false, true]) {
      const q = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ vertexShader: PUFF_V(line), fragmentShader: PUFF_F(line), uniforms: u, side: line ? THREE.BackSide : THREE.FrontSide }));
      q.frustumCulled = false;
      scene.add(q);
    }
  }
  emit(at: P3, o: PuffOpt = {}) {
    const { n = 6, size = 0.3, spread = 0.2, vel = 1.6, up = 0.7, life = 0.7, pal = PAL.dust, drag = 3.2, g = 0.4, dir, grow = 1.7 } = o;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.N) this.list.shift();
      const a = (i / n) * TAU + rand(-0.4, 0.4), s = size * rand(0.65, 1.25) * this.scale, v = vel * rand(0.5, 1.1);
      this.list.push({
        p: new THREE.Vector3(at.x + Math.cos(a) * spread * rand(0.3, 1), at.y + rand(0, spread * 0.6), at.z + Math.sin(a) * spread * rand(0.3, 1)),
        v: new THREE.Vector3(Math.cos(a) * v + (dir?.x ?? 0), up * rand(0.5, 1.4) + (dir?.y ?? 0), Math.sin(a) * v + (dir?.z ?? 0)),
        s0: s * 0.35, s1: s * grow, t: 0, life: life * rand(0.75, 1.25) * (this.scale < 1 ? 0.78 : 1), seed: Math.random() * 9, r: rand(0, TAU), vr: rand(-1.4, 1.4), drag, g, a: pal[0], b: pal[1],
      });
    }
  }
  update(dt: number) {
    const L = this.list, A = this.A;
    let k = 0;
    for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t >= L[i].life) L.splice(i, 1); }
    for (const q of L) {
      const d = Math.exp(-q.drag * dt);
      q.v.multiplyScalar(d); q.v.y += q.g * dt;
      if (this.attract) {
        const { c, k: f } = this.attract, dx = c.x - q.p.x, dy = c.y - q.p.y, dz = c.z - q.p.z, l = Math.hypot(dx, dy, dz) + 0.2;
        q.v.x += ((dx - dz * 0.8) / l) * f * dt; q.v.y += (dy / l) * f * dt; q.v.z += ((dz + dx * 0.8) / l) * f * dt;
        if (l < 0.6) q.t = q.life;
      }
      q.p.addScaledVector(q.v, dt); q.r += q.vr * dt;
      const u = q.t / q.life, s = lerp(q.s0, q.s1, ease.out3(Math.min(1, u * 1.7)));
      A.aP.setXYZW(k, q.p.x, q.p.y, q.p.z, s); A.aL.setXYZW(k, u, q.seed, 0, q.r); A.aA.setXYZ(k, ...q.a); A.aB.setXYZ(k, ...q.b);
      k++;
    }
    this.g.instanceCount = k;
    if (k) for (const n in A) A[n].needsUpdate = true;
  }
}

/* ------------------------------------------------------------------ sparks, glints, bubbles, debris */

export const SP = { star: 0, burst: 1, bubble: 2, streak: 3, dot: 4, chip: 5, ring: 6 } as const;
interface Spark { p: THREE.Vector3; v: THREE.Vector3; s: number; t: number; life: number; k: number; r: number; vr: number; c: V3; g: number; drag: number; st: number }
export interface SparkOpt { n?: number; k?: number; size?: number; vel?: number; up?: number; life?: number; c?: V3 | V3[]; g?: number; drag?: number; spread?: number; st?: number; dir?: P3; spin?: number; flat?: number }

class Sparks {
  list: Spark[] = [];
  private N = 620;
  private g = new THREE.InstancedBufferGeometry();
  private A: Record<string, THREE.InstancedBufferAttribute> = {};
  constructor(scene: THREE.Object3D) {
    const q = new THREE.PlaneGeometry(2, 2);
    this.g.index = q.index; this.g.setAttribute('position', q.getAttribute('position'));
    for (const [n, k] of [['aP', 4], ['aV', 4], ['aR', 4], ['aC', 3]] as const) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * k), k); a.setUsage(THREE.DynamicDrawUsage); this.A[n] = a; this.g.setAttribute(n, a); }
    this.g.instanceCount = 0;
    const m = new THREE.Mesh(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uInk: G.uInk },
      vertexShader: `attribute vec4 aP; attribute vec4 aV; attribute vec4 aR; attribute vec3 aC; varying vec2 vU; varying vec3 vC; varying vec4 vR;
      void main(){ vU=position.xy; vC=aC; vR=aR; vec4 c=viewMatrix*vec4(aP.xyz,1.); vec2 q=position.xy; float a=aR.x;
        if(aR.z>2.5&&aR.z<3.5){ vec3 v=mat3(viewMatrix)*aV.xyz; a=atan(v.y,v.x); q.x*=aV.w; }
        float s=sin(a),k=cos(a); c.xy+=mat2(k,s,-s,k)*q*aP.w; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `${NOISE} varying vec2 vU; varying vec3 vC; varying vec4 vR; uniform float uInk;
      void main(){ vec2 u=vU; float r=length(u), k=vR.z, L=vR.y; vec3 c=vC; float a=0.;
        if(k<.5){ a=step(pow(abs(u.x),.52)+pow(abs(u.y),.52),.98*(1.-L*L*.4)); c=mix(c,vec3(1.35),step(pow(abs(u.x),.52)+pow(abs(u.y),.52),.62)); }
        else if(k<1.5){ float an=atan(u.y,u.x)/6.2832+.5, i=floor(an*13.), f=abs(fract(an*13.)-.5)*2., q=mix(.30,.62+.38*h11(i+vR.w*17.),1.-f); q*=1.-L*.25; a=step(r,q)*step(L*.72,r+.06); c=mix(c,vec3(1.4),step(r,q*.66)); if(r>q-.055) c=vec3(.05,.04,.08); }
        else if(k<2.5){ float e=step(r,.92); a=e*max(step(.80,r),.16); c=mix(vec3(.75,.93,1.),vec3(.16,.30,.52),step(.80,r)); if(length(u-vec2(-.36,.38))<.2){a=e; c=vec3(1.2);} a*=step(L,.96); }
        else if(k<3.5){ float w=(1.-abs(u.x))*.9; a=step(abs(u.y),w*(1.-L)); }
        else if(k<4.5){ a=step(r,1.-L*.7); if(r>.78-L*.6) c*=.35; }
        else if(k<5.5){ vec2 q=abs(u); a=step(max(q.x*1.2,q.y*(1.1+.9*vR.w)),.8); if(max(q.x*1.2,q.y*(1.1+.9*vR.w))>.58) c=vec3(.05,.04,.08); }
        else { a=step(r,1.)*step(.86-L*.0+L*.12,r); }
        if(a<.02) discard; if(uInk>.5) c=vec3(1.);
        gl_FragColor=vec4(c,a); }`,
    }));
    m.frustumCulled = false; m.renderOrder = 20;
    scene.add(m);
  }
  emit(at: P3, o: SparkOpt = {}) {
    const { n = 8, k = SP.star, size = 0.1, vel = 2.4, up = 1.4, life = 0.5, c = [1.3, 1.15, 0.7], g = 0, drag = 2.5, spread = 0.15, st = 5, dir, spin = 3, flat = 1 } = o;
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.N) this.list.shift();
      const a = rand(0, TAU), e = rand(-0.4, 1), v = vel * rand(0.35, 1.15), col = Array.isArray(c[0]) ? (c as V3[])[i % c.length] : (c as V3);
      this.list.push({ p: new THREE.Vector3(at.x + rand(-1, 1) * spread, at.y + rand(-1, 1) * spread * flat, at.z + rand(-1, 1) * spread), v: new THREE.Vector3(Math.cos(a) * v + (dir?.x ?? 0), e * up + (dir?.y ?? 0), Math.sin(a) * v + (dir?.z ?? 0)), s: size * rand(0.6, 1.3), t: 0, life: life * rand(0.6, 1.25), k, r: k === SP.star ? rand(-0.2, 0.2) : rand(0, TAU), vr: k === SP.star ? 0 : rand(-spin, spin), c: col, g, drag, st });
    }
  }
  update(dt: number) {
    const L = this.list, A = this.A;
    for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t >= L[i].life) L.splice(i, 1); }
    let k = 0;
    for (const q of L) {
      const u = q.t / q.life;
      q.v.multiplyScalar(Math.exp(-q.drag * dt)); q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); q.r += q.vr * dt;
      if (q.p.y < 0.03 && q.g > 0) { q.p.y = 0.03; q.v.y *= -0.35; q.v.x *= 0.6; q.v.z *= 0.6; }
      const s = q.k === SP.star ? q.s * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) : q.k === SP.ring || q.k === SP.burst ? q.s * (0.35 + 0.65 * ease.out3(Math.min(1, u * 2.4))) : q.s * (u > 0.7 && q.k !== SP.bubble ? 1 - (u - 0.7) / 0.3 : 1);
      A.aP.setXYZW(k, q.p.x, q.p.y, q.p.z, s); A.aV.setXYZW(k, q.v.x, q.v.y, q.v.z, q.st); A.aR.setXYZW(k, q.r, u, q.k, (q.s * 91.7) % 1); A.aC.setXYZ(k, ...q.c);
      k++;
    }
    this.g.instanceCount = k;
    if (k) for (const n in A) A[n].needsUpdate = true;
  }
}

/* ------------------------------------------------------------------ brush-stroke slash arcs */

interface Arc { m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; t: number; d: number }
const arcGeo = () => {
  const g = new THREE.PlaneGeometry(1, 1, 48, 3);
  const p = g.getAttribute('position'), u = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, u.getX(i), u.getY(i), 0);
  return g;
};
class Arcs {
  pool: Arc[] = [];
  private i = 0;
  constructor(scene: THREE.Object3D) {
    const g = arcGeo();
    for (let k = 0; k < 8; k++) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uA: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2(0.7, 1.6) }, uS: { value: 0 }, uC: { value: new THREE.Vector3(1, 0.85, 0.4) }, uW: { value: 0 }, uInk: G.uInk },
        vertexShader: `uniform vec2 uA,uR; uniform float uW,uT; varying vec2 vU; void main(){ vU=position.xy; float a=mix(uA.x,uA.y,vU.x), r=mix(uR.x,uR.y,vU.y)*(1.+uT*.08);
          vec3 p=vec3(sin(a)*r,uW*(1.-vU.y)*.35,cos(a)*r); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: `${NOISE} uniform float uT,uS,uInk; uniform vec3 uC; varying vec2 vU;
        void main(){ float h=clamp(uT/.30,0.,1.)*1.12, tl=smoothstep(.12,1.,uT)*1.1, x=(vU.x-tl)/max(.001,h-tl); if(x<0.||x>1.) discard;
          float th=pow(sin(3.1416*pow(x,1.7)),.75), v=vU.y, n=vn2(vec2(vU.x*5.+uS*3.,v*16.+uS*7.)), n2=vn2(vec2(vU.x*13.+uS,v*34.));
          float inner=1.-th*(.86+.14*n)-.02; if(v<inner) discard;
          if(n*.65+n2*.35<.18+uT*.62*(1.-v*.45)) discard;
          float e=(v-inner)/max(.001,1.-inner); vec3 c=mix(uC*.62,uC,step(.30,e+n2*.12)); c=mix(c,vec3(1.35,1.32,1.22),step(.60,e+n*.16)); if(v>.965) c=vec3(.05,.04,.08);
          if(uInk>.5) c=vec3(1.);
          gl_FragColor=vec4(c,1.); }`,
      }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 15;
      scene.add(m);
      this.pool.push({ m, t: 0, d: 1 });
    }
  }
  emit(at: P3, q: THREE.Quaternion, a0: number, a1: number, r0: number, r1: number, c: V3, d = 0.3, w = 1) {
    const a = this.pool[this.i++ % this.pool.length], u = a.m.material.uniforms;
    a.t = 0; a.d = d; a.m.visible = true; a.m.position.set(at.x, at.y, at.z); a.m.quaternion.copy(q);
    u.uA.value.set(a0, a1); u.uR.value.set(r0, r1); u.uS.value = Math.random() * 9; u.uC.value.set(...c); u.uW.value = w; u.uT.value = 0;
  }
  update(dt: number) { for (const a of this.pool) if (a.m.visible) { a.t += dt; a.m.material.uniforms.uT.value = Math.min(1, a.t / a.d); if (a.t >= a.d) a.m.visible = false; } }
}

/* ------------------------------------------------------------------ ground shock rings */

class Rings {
  pool: Arc[] = [];
  private i = 0;
  constructor(scene: THREE.Object3D) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3(1, 1, 1) }, uS: { value: 0 } },
        vertexShader: `varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `${NOISE} uniform float uT,uS; uniform vec3 uC; varying vec2 vU; void main(){ float r=length(vU), a=atan(vU.y,vU.x), n=vn2(vec2(a*7.+uS*9.,uS*3.)), k=1.-pow(1.-uT,3.);
          float R=k*(.80+.18*n), w=.24*(1.-uT)*(.5+n); if(r>R||r<R-w) discard; vec3 c=r>R-w*.18?vec3(.05,.04,.08):r>R-w*.55?vec3(1.3):uC; gl_FragColor=vec4(c,1.); }`,
      }));
      m.visible = false; m.renderOrder = 5; scene.add(m); this.pool.push({ m, t: 0, d: 1 });
    }
  }
  emit(at: P3, r: number, c: V3 = [1, 0.86, 0.5], d = 0.45) {
    const a = this.pool[this.i++ % this.pool.length], u = a.m.material.uniforms;
    a.t = 0; a.d = d; a.m.visible = true; a.m.position.set(at.x, at.y + 0.03, at.z); a.m.quaternion.identity(); a.m.scale.setScalar(r); u.uS.value = Math.random() * 9; u.uC.value.set(...c); u.uT.value = 0;
    return a.m;
  }
  update(dt: number) { for (const a of this.pool) if (a.m.visible) { a.t += dt; a.m.material.uniforms.uT.value = Math.min(1, a.t / a.d); if (a.t >= a.d) a.m.visible = false; } }
}

/* ------------------------------------------------------------------ manga lettering in world space */

export interface WordOpt extends SfxStyle { h?: number; life?: number; roll?: number; vy?: number; over?: boolean; pop?: number }
interface Word { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; t: number; life: number; h: number; asp: number; roll: number; vy: number; pop: number }
class Words {
  pool: Word[] = [];
  private i = 0;
  constructor(scene: THREE.Object3D) {
    const g = new THREE.PlaneGeometry(1, 1);
    for (let k = 0; k < 14; k++) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, uniforms: { map: { value: null }, uO: { value: 1 } },
        vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform sampler2D map; uniform float uO; varying vec2 vU; void main(){ vec4 t=texture2D(map,vU); if(t.a*uO<.02) discard; gl_FragColor=vec4(t.rgb,t.a*uO); }`,
      }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 60; scene.add(m);
      this.pool.push({ m, t: 0, life: 1, h: 1, asp: 1, roll: 0, vy: 0, pop: 1 });
    }
  }
  emit(s: string, at: P3, o: WordOpt = {}) {
    const w = this.pool[this.i++ % this.pool.length], e = sfxTexture(s, { fill: o.fill, edge: o.edge, ink: o.ink, skew: o.skew, jitter: o.jitter });
    w.m.material.uniforms.map.value = e.tex; w.m.material.depthTest = o.over === false;
    w.m.position.set(at.x, at.y, at.z); w.m.visible = true;
    w.t = 0; w.life = o.life ?? 0.7; w.h = o.h ?? 0.6; w.asp = e.aspect; w.roll = o.roll ?? rand(-0.14, 0.14); w.vy = o.vy ?? 0.35; w.pop = o.pop ?? 1;
    w.m.scale.set(w.h * w.asp, w.h, 1);
    return w;
  }
  clear() { for (const w of this.pool) w.m.visible = false; }
  update(dt: number, cam: THREE.Camera) {
    for (const w of this.pool) {
      if (!w.m.visible) continue;
      w.t += dt;
      const u = w.t / w.life;
      if (u >= 1) { w.m.visible = false; continue; }
      const k = u < 0.16 ? lerp(1 + 0.75 * w.pop, 0.94, ease.out3(u / 0.16)) : u < 0.28 ? lerp(0.94, 1, (u - 0.16) / 0.12) : 1 + (u - 0.28) * 0.06;
      const st = u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1;
      w.m.scale.set(w.h * w.asp * k, w.h * k * st, 1);
      w.m.position.y += w.vy * dt;
      w.m.quaternion.copy(cam.quaternion); w.m.rotateZ(w.roll);
    }
  }
}

export class Vfx {
  puffs: Puffs;
  sparks: Sparks;
  arcs: Arcs;
  rings: Rings;
  words: Words;
  constructor(public scene: THREE.Scene) {
    this.puffs = new Puffs(scene); this.sparks = new Sparks(scene); this.arcs = new Arcs(scene); this.rings = new Rings(scene); this.words = new Words(scene);
  }
  update(dt: number, cam: THREE.Camera) { this.puffs.update(dt); this.sparks.update(dt); this.arcs.update(dt); this.rings.update(dt); this.words.update(dt, cam); }
  clear() { this.puffs.list.length = 0; this.sparks.list.length = 0; this.puffs.attract = null; this.words.clear(); for (const a of [...this.arcs.pool, ...this.rings.pool]) a.m.visible = false; }

  hitFx(p: P3, k = 1) {
    this.sparks.emit(p, { n: 1, k: SP.burst, size: 0.42 * k, vel: 0, up: 0, life: 0.17, c: [1.25, 1, 0.45], spread: 0 });
    this.sparks.emit(p, { n: 7, k: SP.streak, size: 0.045, st: 6, vel: 5.5 * k, up: 3.4, life: 0.24, c: [1.3, 1.2, 0.8], drag: 5 });
  }
  glints(p: P3, n = 5, spread = 0.35, size = 0.13) { this.sparks.emit(p, { n, k: SP.star, size, vel: 0.2, up: 0.4, life: 0.55, spread, c: [1.35, 1.25, 0.85] }); }
  bubbles(p: P3, n = 6, spread = 0.25, size = 0.05) { this.sparks.emit(p, { n, k: SP.bubble, size, vel: 0.9, up: 1.5, life: 0.9, spread, g: -0.5, drag: 1.6 }); }
}
