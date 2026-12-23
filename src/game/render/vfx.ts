/**
 * Anime VFX. Everything is drawn, not simulated: hard-edged shapes, two tones, ink contour,
 * eroding with noise instead of fading – one instanced draw for sprites, a small pool for slashes.
 */
import * as THREE from 'three';
import { applyBlend, GLSL_LIB, U } from './toon';

export const FX = { PUFF: 0, STREAK: 1, STAR: 2, BUBBLE: 3, DROP: 4, GLINT: 5, RING: 6, SCRAP: 7, GROUND: 8, DUSTLINE: 9 } as const;
export interface Spawn { t: number; p: THREE.Vector3; v?: THREE.Vector3; s: number; grow?: number; life: number; c?: THREE.ColorRepresentation; g?: number; drag?: number; delay?: number }
interface Pt { t: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; grow: number; life: number; age: number; seed: number; r: number; gg: number; b: number; g: number; drag: number }

const VS = /* glsl */ `
attribute vec3 iP; attribute vec3 iV; attribute vec4 iA; attribute vec3 iC;
varying vec2 vQ; varying vec4 vA; varying vec3 vC;
void main(){
  vQ=position.xy*2.; vA=iA; vC=iC; float ty=iA.w; vec2 p=position.xy*2.;
  if(ty>.5&&ty<1.5||ty>3.5&&ty<4.5||ty>8.5){
    vec4 c=viewMatrix*vec4(iP,1.); vec2 d=(viewMatrix*vec4(iV,0.)).xy; float sp=length(d); d=sp>.001?d/sp:vec2(0.,1.);
    float L=iA.x*(ty>3.5&&ty<4.5?1.+min(sp*.10,1.8):1.1+min(sp*.20,5.)); float w=iA.x*(ty>3.5&&ty<4.5?.8:.20);
    c.xy+=d*p.x*L+vec2(-d.y,d.x)*p.y*w; gl_Position=projectionMatrix*c;
  } else if(ty>7.5){
    gl_Position=projectionMatrix*viewMatrix*vec4(iP+vec3(p.x,0.,p.y)*iA.x,1.);
  } else {
    float a=ty<.5?(iA.z-.5)*1.2:(ty>6.5?iA.y*9.*(iA.z-.5)+iA.z*6.:iA.z*6.28); if(ty>4.5&&ty<5.5) a=iA.y*.9; float cs=cos(a),sn=sin(a); vec2 q=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);
    vec4 c=viewMatrix*vec4(iP,1.); c.xy+=q*iA.x; c.z+=iA.x*.35; gl_Position=projectionMatrix*c;
  }
}`;
const FS = /* glsl */ `
layout(location=0) out vec4 oC; layout(location=1) out vec4 oI;
varying vec2 vQ; varying vec4 vA; varying vec3 vC; uniform float uBoil;
${GLSL_LIB}
const vec3 INK=vec3(.051,.039,.078);
void main(){
  vec2 q=vQ; float life=vA.y,sd=vA.z,ty=vA.w; vec3 col=vC; float a=0.;
  if(ty<.5){ /* chunky smoke */
    float d=9.; vec2 nc=vec2(0.); float nr=1.;
    for(int i=0;i<7;i++){ float f=float(i); float an=f*1.0472+sd*6.28; float r=.27+.13*h21(vec2(sd*7.,f)); vec2 c=vec2(cos(an),sin(an))*(.46+.10*h21(vec2(f,sd*3.))); if(i==6){c=vec2(0.);r=.52;} float s=length(q-c)-r; if(s<d){d=s;nc=c;nr=r;} }
    float n=fbm(q*2.1+sd*31.); float er=mix(-.35,1.05,smoothstep(.28,1.,life)); float b=min(-d*2.6,(n-er)*2.3); float w=fwidth(b)*1.2;
    a=smoothstep(0.,w,b); vec2 nn=(q-nc)/nr; float z=sqrt(max(0.,1.-dot(nn,nn))); float l=dot(normalize(vec3(nn,z)),normalize(vec3(-.5,.72,.42)));
    col=mix(vC*vec3(.66,.58,.76),vC,smoothstep(.30,.36,l)); col=mix(col,vC*1.10+.05,smoothstep(.80,.84,l)); col=mix(INK,col,smoothstep(.13-w,.13+w,b));
  } else if(ty<1.5||ty>8.5){ /* speed streak */
    float x=q.x*.5+.5; float w=pow(x,.8)*(1.-smoothstep(.86,1.,x))*(1.-life*life); float e=abs(q.y); float f=fwidth(e)+.01; a=smoothstep(w+f,w-f,e); col=mix(vC,vec3(1.25,1.2,1.1),smoothstep(w*.62,w*.35,e)); if(ty>8.5) col=mix(INK,vC,smoothstep(w,w*.5,e));
  } else if(ty<2.5){ /* impact star */
    float an=atan(q.y,q.x),r=length(q); float k=floor(7.+sd*5.); float sp=pow(abs(cos(an*k*.5+sd*9.)),16.)*(.55+.45*h21(vec2(floor(an*k/6.283+.5),sd))); float R=mix(.30,1.,sp)*mix(.62,1.,1.-pow(1.-life,5.)); float inr=R*smoothstep(.30,1.,life)*1.02; float w=fwidth(r)*1.3; a=smoothstep(R,R-w,r)*smoothstep(inr-w,inr,r);
    col=mix(vC,vec3(1.35,1.3,1.18),smoothstep(R*.80,R*.55,r)); col=mix(col,INK,smoothstep(R*.90,R*.94,r)*step(life,.7));
  } else if(ty<3.5){ /* soap bubble */
    float r=length(q); float w=fwidth(r)*1.4; float pop=step(life,.93); float ring=smoothstep(.95,.95-w,r)*smoothstep(.80,.80+w,r); float hl=smoothstep(.20,.17,length((q-vec2(-.38,.42))*vec2(1.,1.5)))+smoothstep(.09,.07,length(q-vec2(-.12,.62))); float arc=smoothstep(.72,.68,r)*smoothstep(.56,.60,r)*step(.25,dot(normalize(q),normalize(vec2(.6,-.7))));
    a=max(max(ring,hl),arc*.85); a=max(a,smoothstep(.9,.86,r)*.20)*pop; col=mix(mix(vec3(.62,.93,1.05),vec3(1.05,.80,1.0),q.x*.5+.5),vec3(1.3),clamp(hl+arc,0.,1.)); col=mix(col,INK,smoothstep(.885,.92,r));
    if(pop<.5){ float an=atan(q.y,q.x); a=step(.6,cos(an*8.))*step(.65,r)*step(r,.98); col=vec3(1.2); }
  } else if(ty<4.5){ /* drop */
    float x=q.x*.5+.5; vec2 c=q-vec2(.45,0.); float d=length(c)-.46; float tail=abs(q.y)-.44*smoothstep(-1.,.45,q.x); float s=q.x<.45?tail:d; float w=fwidth(s)+.01; a=smoothstep(w,-w,s)*step(-.98,q.x)*step(life,.96); col=mix(vC,vec3(1.25),smoothstep(.02,-.06,length(c-vec2(-.05,.16))-.12)); col=mix(col,INK,smoothstep(-.17,-.12,s));
  } else if(ty<5.5){ /* glint */
    float k=sin(3.1416*min(life*1.05,1.)); float s=pow(abs(q.x),.52)+pow(abs(q.y),.52); float w=fwidth(s)*1.2; a=smoothstep(k+w,k-w,s); col=mix(vC,vec3(1.6,1.5,1.3),smoothstep(k,k*.6,s));
  } else if(ty<6.5){ /* camera ring */
    float r=length(q),e=1.-pow(1.-life,3.); float R=mix(.25,.96,e),W=.20*(1.-life); float n=vno(vec2(atan(q.y,q.x)*7.,sd*9.))*.5; float w=fwidth(r)*1.4; float d=abs(r-R)-W*(.5+n); a=smoothstep(w,-w,d); col=mix(vC,INK,smoothstep(-.035,-.012,d)*.0);
  } else if(ty<7.5){ /* paper scrap */
    vec2 k=vec2(abs(q.x)-.62,abs(q.y)-.40+.16*sin(q.x*5.+sd*20.)); float d=max(k.x,k.y); float w=fwidth(d)*1.2; a=smoothstep(w,-w,d)*step(life,.94); float flip=step(0.,sin(life*24.+sd*30.)); col=mix(vC*vec3(.68,.60,.78),vC,flip); col=mix(col,INK,smoothstep(-.16,-.10,d));
  } else { /* brush shockwave on the floor */
    float r=length(q),an=atan(q.y,q.x),e=1.-pow(1.-life,3.2); float n=fbm(vec2(an*3.2+sd*20.,r*3.)); float R=mix(.18,.95,e); float W=.30*(1.-life)+.015; float d=abs(r-R)-W*(.25+n*.75); float st=vno(vec2(an*26.,sd*31.+r*1.5)); a=smoothstep(.015,-.015,d)*step(life*.95,st+.25); col=mix(vC,vec3(1.3,1.22,1.05),step(d,-.045)); col=mix(col,INK,smoothstep(-.02,-.008,d));
  }
  if(a<.01) discard; oC=vec4(col,a); oI=vec4(0.);
}`;

const _c = new THREE.Color();

export class Vfx {
  mesh: THREE.Mesh;
  private pts: Pt[] = [];
  private pend: Spawn[] = [];
  private geo = new THREE.InstancedBufferGeometry();
  private max = 1100;
  private a: Record<string, THREE.InstancedBufferAttribute> = {};
  slashes: Slash[] = [];
  group = new THREE.Group();

  constructor() {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.index = q.index; this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv);
    for (const [k, n] of [['iP', 3], ['iV', 3], ['iA', 4], ['iC', 3]] as const) { this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(this.max * n), n); this.a[k].setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(k, this.a[k]); }
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uBoil: U.uBoil }, side: THREE.DoubleSide });
    applyBlend(m);
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
    this.group.add(this.mesh);
    for (let i = 0; i < 8; i++) { const s = new Slash(); this.slashes.push(s); this.group.add(s.mesh); }
  }

  add(s: Spawn) {
    if (s.delay && s.delay > 0) { this.pend.push({ ...s, p: s.p.clone(), v: s.v?.clone() }); return; }
    if (this.pts.length >= this.max) this.pts.shift();
    _c.set(s.c ?? '#ffffff');
    this.pts.push({ t: s.t, x: s.p.x, y: s.p.y, z: s.p.z, vx: s.v?.x ?? 0, vy: s.v?.y ?? 0, vz: s.v?.z ?? 0, s: s.s, grow: s.grow ?? 0, life: s.life, age: 0, seed: Math.random(), r: _c.r, gg: _c.g, b: _c.b, g: s.g ?? 0, drag: s.drag ?? 0 });
  }

  slash(o: SlashOpts) { const s = this.slashes.find((x) => !x.alive) ?? this.slashes[0]; s.start(o); return s; }

  update(dt: number) {
    for (let i = this.pend.length - 1; i >= 0; i--) { const s = this.pend[i]; s.delay! -= dt; if (s.delay! <= 0) { s.delay = 0; this.add(s); this.pend.splice(i, 1); } }
    let n = 0; const P = this.pts, { iP, iV, iA, iC } = this.a;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.age += dt; if (p.age >= p.life) continue;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.grow * dt;
      if (p.y < 0.02 && p.g > 0) { p.y = 0.02; p.vy *= -0.25; p.vx *= 0.6; p.vz *= 0.6; }
      P[n] = p;
      iP.setXYZ(n, p.x, p.y, p.z); iV.setXYZ(n, p.vx, p.vy, p.vz); iA.setXYZW(n, p.s, p.age / p.life, p.seed, p.t); iC.setXYZ(n, p.r, p.gg, p.b); n++;
    }
    P.length = n; this.geo.instanceCount = n;
    for (const k in this.a) this.a[k].needsUpdate = true;
    for (const s of this.slashes) s.update(dt);
  }

  clear() { this.pts.length = 0; this.pend.length = 0; this.geo.instanceCount = 0; this.slashes.forEach((s) => (s.mesh.visible = false)); }

  /* ---------- recipes ---------- */
  private v = new THREE.Vector3(); private p = new THREE.Vector3();
  puff(p: THREE.Vector3, n: number, spread: number, size: number, color: THREE.ColorRepresentation = '#f3e7d6', up = 1, life = 0.6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random() * spread; this.add({ t: FX.PUFF, p: this.p.set(p.x + Math.cos(a) * r * 0.35, p.y + Math.random() * size * 0.5, p.z + Math.sin(a) * r * 0.35), v: this.v.set(Math.cos(a) * r * 3.2, up * (0.5 + Math.random()), Math.sin(a) * r * 3.2), s: size * (0.6 + Math.random() * 0.6), grow: size * 0.8, life: life * (0.7 + Math.random() * 0.6), c: color, drag: 4.5 }); }
  }
  impact(p: THREE.Vector3, dir: THREE.Vector3, power: number, color: THREE.ColorRepresentation = '#ffc928') {
    this.add({ t: FX.STAR, p, s: 0.42 + power * 0.42, grow: 0.6, life: 0.17 + power * 0.05, c: color });
    const n = 4 + Math.round(power * 6);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(); this.v.set(Math.cos(a) * (3 + u * 5) + dir.x * 5, 1 + Math.random() * 5, Math.sin(a) * (3 + u * 5) + dir.z * 5).multiplyScalar(0.6 + power * 0.5); this.add({ t: FX.STREAK, p, v: this.v, s: 0.10 + Math.random() * 0.12, life: 0.16 + Math.random() * 0.16, c: i % 3 ? color : '#fff6e3', drag: 5 }); }
  }
  scraps(p: THREE.Vector3, n: number, cols: string[], sp = 4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; this.add({ t: FX.SCRAP, p, v: this.v.set(Math.cos(a) * sp * Math.random(), 2 + Math.random() * sp, Math.sin(a) * sp * Math.random()), s: 0.035 + Math.random() * 0.05, life: 0.5 + Math.random() * 0.7, c: cols[i % cols.length], g: 9, drag: 1.6 }); } }
  ground(p: THREE.Vector3, r: number, color: THREE.ColorRepresentation = '#fff0cf', life = 0.42) { this.add({ t: FX.GROUND, p: this.p.set(p.x, 0.035, p.z), s: r, life, c: color }); }
  glints(p: THREE.Vector3, n: number, spread: number, size = 0.16, color: THREE.ColorRepresentation = '#ffe08a', delay = 0) { for (let i = 0; i < n; i++) this.add({ t: FX.GLINT, p: this.p.set(p.x + (Math.random() - 0.5) * spread * 2, p.y + Math.random() * spread, p.z + (Math.random() - 0.5) * spread * 2), s: size * (0.5 + Math.random()), life: 0.35 + Math.random() * 0.3, c: color, delay: delay + Math.random() * 0.25 }); }
  bubbles(p: THREE.Vector3, n: number, spread: number, size = 0.09) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; this.add({ t: FX.BUBBLE, p: this.p.set(p.x + Math.cos(a) * spread * Math.random(), p.y + Math.random() * 0.4, p.z + Math.sin(a) * spread * Math.random()), v: this.v.set(Math.cos(a) * 1.2 * Math.random(), 0.7 + Math.random() * 1.5, Math.sin(a) * 1.2 * Math.random()), s: size * (0.4 + Math.random() * 1.1), life: 0.6 + Math.random() * 1.1, drag: 1.5 }); } }
  drops(p: THREE.Vector3, n: number, dir: THREE.Vector3, sp: number, color: THREE.ColorRepresentation = '#6fd6ee', size = 0.055) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random(); this.add({ t: FX.DROP, p, v: this.v.set(dir.x * sp + Math.cos(a) * r * sp * 0.55, 1.5 + Math.random() * sp * 0.7, dir.z * sp + Math.sin(a) * r * sp * 0.55), s: size * (0.5 + Math.random()), life: 0.4 + Math.random() * 0.45, c: i % 3 ? color : '#e9fbff', g: 13, drag: 0.6 }); } }
}

export interface SlashOpts { p: THREE.Vector3; yaw: number; from: number; to: number; r: number; dur?: number; tilt?: number; roll?: number; y?: number; c1?: THREE.ColorRepresentation; c2?: THREE.ColorRepresentation; len?: number; width?: number }

/** Crescent smear: dry-brush streaks that thin out along the tail. */
export class Slash {
  mesh: THREE.Mesh; private m: THREE.ShaderMaterial; private t = 0; private dur = 0.2; alive = false;
  constructor() {
    const n = 56, pos: number[] = [], uv: number[] = [], ix: number[] = [];
    for (let i = 0; i <= n; i++) for (const v of [0, 1]) { pos.push(i / n, v, 0); uv.push(i / n, v); }
    for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
      uniforms: { uP: { value: 0 }, uA: { value: new THREE.Vector4() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uS: { value: 0 }, uLen: { value: 0.8 }, uF: { value: 0 } },
      vertexShader: `varying vec2 vUv; uniform vec4 uA; void main(){ vUv=uv; float a=mix(uA.x,uA.y,uv.x); float r=mix(uA.z,uA.w,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(a)*r,0.,cos(a)*r,1.); }`,
      fragmentShader: /* glsl */ `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vUv; uniform float uP,uS,uLen,uF; uniform vec3 uC1,uC2; ${GLSL_LIB}
      void main(){ float t=(uP-vUv.x)/uLen; if(t<0.||t>1.) discard; float inn=mix(.05,.96,pow(t,.65)); float v=vUv.y; float br=vno(vec2(vUv.x*4.-uP*2.,v*17.+uS))*.6+vno(vec2(vUv.x*9.,v*41.+uS*3.))*.4;
        float k=(v-inn)/(1.-inn+.001); float dry=smoothstep(.0,.05,br-mix(-.1,.95,t*.75+uF*.8+ (1.-k)*.22)); float edge=smoothstep(0.,.035,k)*smoothstep(1.,.985,v); float a=edge*dry; if(a<.02) discard;
        vec3 c=mix(uC2,uC1,smoothstep(.25,.45,k+br*.25)); c=mix(c,vec3(1.35,1.3,1.2),smoothstep(.80,.88,k-t*.30)); c=mix(vec3(.051,.039,.078),c,smoothstep(.0,.055,1.-v)*.55+.45*step(v,.95)); oC=vec4(c,a); oI=vec4(0.); }`,
    });
    applyBlend(this.m); this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 18;
  }
  start(o: SlashOpts) {
    const u = this.m.uniforms; this.t = 0; this.dur = o.dur ?? 0.2; this.alive = true; this.mesh.visible = true;
    const w = o.width ?? 0.62; (u.uA.value as THREE.Vector4).set(o.from, o.to, o.r * (1 - w), o.r); u.uC1.value.set(o.c1 ?? '#ffe39a'); u.uC2.value.set(o.c2 ?? '#ff9a3c'); u.uS.value = Math.random() * 50; u.uLen.value = o.len ?? 0.85; u.uF.value = 0;
    this.mesh.position.copy(o.p); this.mesh.position.y += o.y ?? 0.45; this.mesh.rotation.set(o.tilt ?? 0.08, o.yaw, o.roll ?? 0, 'YXZ');
    this.update(0);
  }
  update(dt: number) {
    if (!this.alive) return; this.t += dt; const k = this.t / this.dur;
    this.m.uniforms.uP.value = 1.02 * (1 - (1 - Math.min(1, k)) ** 2.4); this.m.uniforms.uF.value = Math.max(0, (k - 0.75) / 0.85);
    if (k > 1.6) { this.alive = false; this.mesh.visible = false; }
  }
}
