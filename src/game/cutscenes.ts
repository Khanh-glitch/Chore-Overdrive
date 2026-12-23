/**
 * Sequencer. A cutscene is a list of camera shots, a list of timed cues and one tick.
 * Animation, camera, hitstop, impact frame and Foley all hang off the same clock.
 */
import * as THREE from 'three';
import type { Game } from './game';
import type { Shot } from './camera';
import * as C from './actors/clips';
import { FX } from './render/vfx';
import { applyBlend, GLSL_LIB, U } from './render/toon';
import { trashBag, basket } from './world/props';
import { hud } from './store';
import { EASE } from './actors/pose';

export interface Cue { t: number; f: () => void; must?: boolean }
export class Seq {
  t = 0; private i = 0; over = false; panels?: THREE.PerspectiveCamera[]; focus?: THREE.Vector3;
  constructor(public dur: number, public shots: Shot[], private cues: Cue[], private tick: (t: number, dt: number) => void, private end: () => void, public skippable = true) { cues.sort((a, b) => a.t - b.t); }
  step(dt: number) { if (this.over) return; this.t += dt; while (this.i < this.cues.length && this.cues[this.i].t <= this.t) this.cues[this.i++].f(); if (this.over) return; this.tick(this.t, dt); if (this.t >= this.dur) { this.over = true; this.end(); } }
  skip() { if (this.over) return; for (; this.i < this.cues.length; this.i++) if (this.cues[this.i].must) this.cues[this.i].f(); this.over = true; this.end(); }
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const _a = V(), _b = V(), _q = new THREE.Quaternion();
const vi = () => hud.s.lang === 'vi';
const letter = (g: Game, t: number, dur: number, h = 0.095) => { g.stage.post.u.uLetter.value = h * Math.min(sm(t, 0, 0.22), 1 - sm(t, dur - 0.25, dur)); };

/* ---------------------------------------------------------------- props for the jutsu */
function makeCore() {
  const grp = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: `varying vec3 vN,vV; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`, fragmentShader: `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec3 vN,vV; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); vec3 c=mix(vec3(.02,.01,.04),vec3(.55,.30,1.1),smoothstep(.55,.62,f)); c=mix(c,vec3(1.5,1.3,1.6),smoothstep(.80,.84,f)); oC=vec4(c,3.); oI=vec4(0.); }` }));
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uK: { value: 0 } }, vertexShader: `varying vec2 vQ; void main(){ vQ=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: /* glsl */ `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vQ; uniform float uTime,uK; ${GLSL_LIB} void main(){ float r=length(vQ),a=atan(vQ.y,vQ.x); if(r>1.) discard; float s=a*1.5+log(r+.02)*4.6+uTime*13.; float n=fbm(vec2(s*.62,r*5.-uTime*2.)); float arm=sin(s*2.)*.5+.5; float v=arm*.62+n*.55-(r-.16)*.62; float e=smoothstep(.52,.55,v)*smoothstep(1.,.86,r)*smoothstep(.13,.2,r)*uK; vec3 c=mix(vec3(.36,.18,.78),vec3(.78,.62,1.25),smoothstep(.62,.65,v)); c=mix(c,vec3(1.5,1.42,1.6),smoothstep(.76,.79,v)); c=mix(vec3(.05,.04,.08),c,smoothstep(.52,.58,v)); if(e<.02) discard; oC=vec4(c,e); oI=vec4(0.); }` });
  applyBlend(m); const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); disc.renderOrder = 15; disc.rotation.x = -1.02; const disc2 = new THREE.Mesh(disc.geometry, m); disc2.renderOrder = 15; disc2.rotation.set(-0.5, 0.75, 0);
  grp.add(ball, disc, disc2); return { grp, ball, disc, disc2, m };
}

/** cel lightning: a jagged ribbon that re-rolls 14 times a second */
function makeBolts(n: number) {
  const N = 12, g = new THREE.BufferGeometry(), pos = new Float32Array(n * N * 6), ix: number[] = []; for (let b = 0; b < n; b++) for (let i = 0; i < N - 1; i++) { const k = (b * N + i) * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix); const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(1.5, 1.4, 1.7) } }, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; uniform vec3 uC; void main(){ oC=vec4(uC,1.); oI=vec4(0.); }' }); applyBlend(mat);
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 25; let last = -1;
  return { mesh, mat, roll(c: THREE.Vector3, r0: number, r1: number, cam: THREE.Vector3, w = 0.03) { const s = Math.floor(U.uTime.value * 15); if (s === last) return; last = s; for (let b = 0; b < n; b++) { const d = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), e = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.9).add(d).normalize(), view = _a.copy(cam).sub(c).normalize(), side = V().crossVectors(d, view).normalize(), on = Math.random() < 0.72; for (let i = 0; i < N; i++) { const t = i / (N - 1); const p = d.clone().lerp(e, t).multiplyScalar(r0 + (r1 - r0) * t).add(c).addScaledVector(side, (Math.random() - 0.5) * 0.34 * Math.sin(t * 3)); const k = (b * N + i) * 6, ww = on ? w * (1 - t) * (0.5 + Math.random()) : 0; pos.set([p.x + side.x * ww, p.y + side.y * ww, p.z + side.z * ww, p.x - side.x * ww, p.y - side.y * ww, p.z - side.z * ww], k); } } g.attributes.position.needsUpdate = true; } };
}

/** Hokusai-style soap wave travelling along +x */
function makeWave() {
  const pr = new THREE.CatmullRomCurve3([[-4.4, 0], [-3.2, 0.35], [-2, 1.0], [-1, 1.75], [-0.2, 2.32], [0.45, 2.52], [1.05, 2.3], [1.38, 1.8], [1.2, 1.55], [0.92, 1.82], [0.55, 1.62], [0.3, 1.1], [0.42, 0.5], [0.95, 0.14], [1.7, 0]].map(([x, y]) => V(x, y, 0))).getPoints(70);
  const Z = 46, pos: number[] = [], uv: number[] = [], ix: number[] = []; for (let j = 0; j <= Z; j++) for (let i = 0; i <= 70; i++) { pos.push(pr[i].x, pr[i].y, -5.2 + (j / Z) * 10.6); uv.push(i / 70, (j / Z) * 10.6); } for (let j = 0; j < Z; j++) for (let i = 0; i < 70; i++) { const a = j * 71 + i; ix.push(a, a + 1, a + 71, a + 1, a + 72, a + 71); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const vs = (ink: boolean) => /* glsl */ `varying vec2 vUv; varying vec3 vW; varying float vZ; uniform float uTime,uH; void main(){ vUv=uv; vec3 p=position; float lip=smoothstep(.38,.55,uv.x)*(1.-smoothstep(.62,.78,uv.x)); float w=sin(uv.y*1.15+uTime*1.7)*.5+sin(uv.y*2.7-uTime*2.6)*.3; p.y*=uH*(1.+w*.10); p.x+=w*.34+lip*sin(uv.y*3.9+uTime*3.1)*.20; p.y+=lip*sin(uv.y*6.1-uTime*4.)*.07; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vec4 v=viewMatrix*q; vZ=-v.z; ${ink ? 'v.xyz*=1.006; v.y+=.018;' : ''} gl_Position=projectionMatrix*v; }`;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uH: { value: 0 } }, vertexShader: vs(false), fragmentShader: /* glsl */ `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vUv; varying vec3 vW; varying float vZ; uniform float uTime; ${GLSL_LIB}
    void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); float u=vUv.x,z=vUv.y; float wob=fbm(vec2(z*.55,u*4.-uTime*.6));
      vec3 deep=vec3(.07,.33,.50),mid=vec3(.13,.55,.70),lite=vec3(.38,.80,.90),pale=vec3(.74,.96,1.); float inner=smoothstep(.56,.60,u+wob*.04);
      vec3 c=mix(mid,deep,inner); float f=u*17.+wob*5.5-uTime*3.2; float s1=smoothstep(.30,.36,sin(f)*.5+.5); c=mix(c,mix(lite,mid,inner),s1); float s2=smoothstep(.93,.96,sin(f*1.02+.6)*.5+.5); c=mix(c,pale,s2*.9); float ln=smoothstep(.05,.02,abs(fract(f/6.2832+.5)-.62)); c=mix(c,vec3(.04,.16,.28),ln*.8);
      float fo=fbm(vec2(z*1.5,u*9.-uTime*1.3)); float cr=smoothstep(.30,.50,u)*(1.-smoothstep(.60,.70,u)); float ft=smoothstep(.86,.97,u)+smoothstep(.10,.0,u); float k=max(cr*.98,ft)+fo*.62; float foam=smoothstep(.92,.95,k); vec3 fc=mix(vec3(.72,.92,1.),vec3(1.12,1.12,1.10),smoothstep(.98,1.03,k+(vno(vec2(z*7.,u*30.))-.5)*.18)); fc=mix(vec3(.05,.22,.34),fc,smoothstep(.92,.965,k)); c=mix(c,fc,foam);
      float gl=smoothstep(.72,.75,vno(vec2(z*3.+uTime,u*34.)))*(1.-foam)*step(.5,vno(vec2(z*.9,u*5.))); c=mix(c,vec3(1.2),gl*.6); oC=vec4(c,vZ); oI=vec4(N*.5+.5,0.); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; return { mesh, m };
}

const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const core = lazy(makeCore), bolts = lazy(() => makeBolts(9)), wave = lazy(makeWave), bag = lazy(trashBag), market = lazy(basket);

/* ================================================================ INTRO */
export function intro(g: Game): Seq {
  const h = g.hero, r = g.stage.hero, u = g.stage.post.u; h.p.set(-6.75, 0, 0.75); h.yaw = Math.PI / 2; r.anim.play(C.sofaLazy, 0); r.setFace({ MTH_Sorrow: 0.3, BRW_Sorrow: 0.3 }, true); g.useTool('none'); r.drawings = 14;
  const M = V(-1.4, 0, 1.7);
  const shots: Shot[] = [
    { t: 0, d: 2.5, p: [[-4.3, 1.25, 2.6], [-4.7, 1.2, 2.2]], l: [[-6.9, 0.85, 0.7], [-6.95, 0.95, 0.7]], f: [36, 31], e: 'lin' },
    { t: 2.5, d: 0.9, p: [[-5.75, 1.32, 0.95], [-5.95, 1.34, 0.9]], l: [[-7, 1.38, 0.72], [-7, 1.4, 0.72]], f: [34, 24], e: 'out', shake: 0.25 },
    { t: 3.4, d: 1.7, p: [[-5.4, 2.1, 3.9], [-2.4, 2.5, 5.6]], l: [[-6, 0.6, 0.4], [1.6, 0.5, -1.4]], f: [46, 54], e: 'io' },
    { t: 5.1, d: 1.7, p: [[-0.5, 0.42, 3.75], [-0.62, 0.5, 3.5]], l: [[-1.45, 1.15, 1.6], [-1.45, 1.12, 1.6]], f: [40, 34], r: [0.12, 0.09], e: 'out' },
  ];
  const cues: Cue[] = [
    { t: 0.5, f: () => { g.sfx.buzz(); hud.set({ phone: true }); g.cam.shake(0.2); } }, { t: 1.25, f: () => g.sfx.buzz() },
    { t: 2.45, f: () => { hud.set({ phone: false }); r.anim.play(C.startled, 0.02); h.p.set(-6.6, 0, 0.75); r.setFace({ EYE_Surprised: 1, BRW_Surprised: 1, MTH_O: 1 }, true); g.sfx.silence(0.08); g.sfx.hurt(); u.uSpeed.value = 0.9; (u.uSpeedCol.value as THREE.Color).set('#ffffff'); u.uFocus.value.set(0.5, 0.52); g.typo.say(vi() ? 'HẢ?!' : 'WHAT?!', V(-6.35, 1.98, 1.25), { size: 0.3, fill: '#ffffff', fill2: '#ffc928', yaw: 0.2, life: 0.85 }); } },
    { t: 3.38, f: () => { u.uSpeed.value = 0; g.sfx.whistle(0.7); } }, { t: 4.1, f: () => { g.sfx.thud(); g.typo.say(vi() ? 'TOANG RỒI!' : "I'M DEAD!", V(0.2, 2.0, 0.5), { size: 0.85, fill: '#ff6a3c', fill2: '#d8281f', life: 0.95, front: true }); g.cam.shake(0.5); } },
    { t: 5.05, must: true, f: () => { h.p.copy(M); h.yaw = 0.3; g.useTool('broom'); r.anim.play(C.ready, 0); r.setFace({ BRW_Angry: 1, EYE_Angry: 0.6, MTH_Fun: 0.8 }, true); g.sfx.swish(1); } },
    { t: 5.2, f: () => { g.sfx.slam(); g.cam.shake(0.8); g.focus(V(-1.4, 1.2, 1.7)); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.45); g.vfx.ground(M, 2.6); g.vfx.puff(M, 8, 0.9, 0.26); u.uSpeed.value = 0.5; g.typo.say(vi() ? 'CHIẾN!' : 'CLEAN UP!', V(-0.55, 1.72, 1.4), { size: 0.62, yaw: -0.25, roll: 0.1, life: 1.2 }); } },
  ];
  return new Seq(6.75, shots, cues, (t) => letter(g, t, 6.75), () => { r.drawings = 0; hud.set({ phone: false }); g.go(); });
}

/* ================================================================ 1. CHIBAKU TENSEI */
export function ultVacuum(g: Game): Seq {
  const h = g.hero, r = g.stage.hero, u = g.stage.post.u, H = V(-1.1, 1.98, -0.8), M = V(-3.5, 0, 1.75), save = h.p.clone(), sy = h.yaw, K = core(), B = bolts(), T = bag(), sc = g.stage.scene;
  h.p.copy(M); h.yaw = Math.atan2(H.x - M.x, H.z - M.z); g.useTool('vacuum'); r.anim.play(C.cannonAim, 0); r.setFace({ BRW_Angry: 1, EYE_Angry: 0.5, MTH_E: 0.7 }, true); r.drawings = 15;
  sc.add(K.grp, B.mesh, T); K.grp.position.copy(H); K.grp.visible = B.mesh.visible = T.visible = false; g.enemies.group.visible = false;
  const real = g.field.items.filter((i) => i.st !== 'gone'), n0 = real.length; while (g.field.items.length < 34) { const a = Math.random() * 6.28; g.field.addTrash(H.x + Math.cos(a) * 5.5, H.z + Math.sin(a) * 3.6); }
  const all = [...g.field.items], R = 0.46 + Math.min(all.length, 80) * 0.0052, info = all.map((it, i) => { const y = 1 - (2 * (i + 0.5)) / all.length, q = Math.sqrt(1 - y * y), a = i * 2.39996; return { it, p: it.p.clone(), d: Math.hypot(it.p.x - H.x, it.p.z - H.z), a0: Math.atan2(it.p.z - H.z, it.p.x - H.x), n: V(Math.cos(a) * q, y, Math.sin(a) * q), t0: 0, s: it.s }; }); info.forEach((o) => { o.t0 = 1.62 + o.d * 0.12 + Math.random() * 0.35; o.it.st = 'pull'; });
  const f = V(Math.sin(h.yaw), 0, Math.cos(h.yaw)), rt = V(-f.z, 0, f.x), at = (a: number, b: number, y: number): [number, number, number] => [M.x + f.x * a + rt.x * b, y, M.z + f.z * a + rt.z * b];
  const shots: Shot[] = [
    { t: 0, d: 0.95, p: [at(2.5, 1.0, 0.42), at(2.05, 0.75, 0.55)], l: [at(0, 0, 0.95), at(0.1, 0, 1.12)], f: [46, 36], r: [0.16, 0.1], e: 'out' },
    { t: 0.95, d: 0.62, p: [at(2.3, 0.2, 1.75), at(1.75, 0.12, 1.85)], l: [at(0.5, 0, 1.6), at(0.55, 0, 1.72)], f: [34, 26], e: 'in', shake: 0.35 },
    { t: 1.57, d: 2.15, p: [[2.6, 0.62, 3.5], [1.5, 1.05, 4.3]], l: [[-1.5, 1.45, -0.5], [-1.4, 1.65, -0.6]], f: [54, 46], r: [-0.1, 0.07], e: 'io', shake: 0.22 },
    { t: 3.72, d: 0.72, p: [[-0.4, 1.35, 2.5], [-0.75, 1.75, 1.35]], l: [[-1.1, 1.95, -0.8], [-1.1, 1.98, -0.8]], f: [44, 34], r: [0.1, -0.12], e: 'in', shake: 0.55 },
    { t: 4.44, d: 0.85, p: [[-1.0, 1.35, 4.5], [-1.0, 1.45, 5.1]], l: [[-1.1, 1.65, -0.8], [-1.1, 1.5, -0.8]], f: [50, 58], e: 'out' },
    { t: 5.3, d: 1.5, p: [[1.45, 0.42, 0.35], [1.62, 0.5, 0.05]], l: [[2.72, 0.42, -1.55], [2.75, 0.34, -1.5]], f: [40, 34], e: 'out' },
  ];
  let gone = false; const clearAll = () => { if (gone) return; gone = true; g.field.items = g.field.items.filter((i) => i.st !== 'pull'); g.credit(n0); };
  const cues: Cue[] = [
    { t: 0.02, f: () => { g.banner(vi() ? 'ĐỊA BẠO THIÊN TINH' : 'CHIBAKU VACUUM', vi() ? 'Bí thuật · Hút Bụi' : 'Forbidden art · Suction', 'jutsu'); g.sfx.rise(1.4); g.sfx.jet(true, 0.05); g.sfx.lock(); g.cam.shake(0.3); } },
    { t: 1.5, f: () => { K.grp.visible = B.mesh.visible = true; g.sfx.boom(); g.cam.shake(0.8); g.vfx.ground(H, 4.5, '#cbb0ff', 0.7); u.uSpeed.value = 0.55; (u.uSpeedCol.value as THREE.Color).set('#1a1030'); } },
    { t: 1.75, f: () => g.typo.say('RRRÀO...', V(0.6, 2.4, 0.6), { size: 0.62, fill: '#d9c8ff', fill2: '#7b5ad0', life: 1.3, yaw: -0.2 }) }, { t: 3.7, f: () => g.sfx.rise(0.75) },
    { t: 4.42, f: () => { g.focus(H); g.beat(() => { clearAll(); K.grp.visible = B.mesh.visible = false; g.sfx.jet(false); g.sfx.boom(); g.sfx.slam(); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.5); g.cam.shake(1); u.uSpeed.value = 0.8; (u.uSpeedCol.value as THREE.Color).set('#ffffff'); u.uRB.value = 1; g.vfx.add({ t: FX.RING, p: H, s: 3.4, life: 0.6, c: '#e9dcff' }); g.vfx.add({ t: FX.STAR, p: H, s: 2.2, grow: 3, life: 0.4, c: '#d9c8ff' }); g.vfx.puff(H, 24, 2.6, 0.5, '#efe6f7', 0.2, 1); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28; g.vfx.add({ t: FX.STREAK, p: H, v: V(Math.cos(a) * 12, (Math.random() - 0.4) * 12, Math.sin(a) * 9), s: 0.22, life: 0.4, c: i % 2 ? '#ffffff' : '#ffc928', drag: 2 }); } g.vfx.scraps(H, 26, ['#fdf6e6', '#e2392f', '#f0b020', '#8fd0e6'], 8); g.typo.say('RÚT!', V(-1.05, 2.15, 1.1), { size: 1.75, fill: '#ffffff', fill2: '#b9a4ff', yaw: -0.12, roll: 0.09, life: 0.95, front: true }); }, 0.1, 0.13); } },
    { t: 5.28, f: () => { u.uSpeed.value = 0; u.uRB.value = 0; T.visible = true; T.position.set(2.62, 2.6, -1.35); g.sfx.whistle(0.3); } },
    { t: 5.66, f: () => { g.sfx.thud(); g.sfx.hit('cloth', 6); g.cam.shake(0.55); g.vfx.puff(T.position, 9, 0.8, 0.22); g.vfx.ground(T.position, 1.2); g.typo.say('PHỊCH!', V(2.35, 1.15, -1.2), { size: 0.38, yaw: 0.2, fill: '#ff6a5a', fill2: '#d8281f' }); } }, { t: 6.02, f: () => { g.sfx.ding(); g.vfx.glints(V(2.62, 0.6, -1.3), 6, 0.35, 0.2); } },
    { t: 6.79, must: true, f: clearAll },
  ];
  const s = new Seq(6.8, shots, cues, (t, dt) => {
    letter(g, t, 6.8); if (t < 4.4) g.sfx.jet(true, clamp(t / 3.6, 0, 1)); u.uCA.value = t > 1.5 && t < 4.4 ? 0.006 : 0; if (t > 1.5 && t < 5.2) g.focus(H); const k = sm(t, 1.5, 1.95), cr = 1 - 0.72 * EASE.in(clamp((t - 3.75) / 0.62, 0, 1)), jx = t > 3.7 ? Math.sin(t * 160) * 0.035 : 0; K.grp.position.set(H.x + jx, H.y, H.z);
    K.ball.scale.setScalar(Math.max(0.001, 0.30 * k * cr * (1 + Math.sin(t * 22) * 0.05))); const ds = k * (1.9 + 0.35 * Math.sin(t * 5)) * (0.4 + 0.6 * cr); K.disc.scale.setScalar(Math.max(0.001, ds)); K.disc2.scale.setScalar(Math.max(0.001, ds * 0.78)); K.m.uniforms.uK.value = k; if (K.grp.visible) B.roll(H, 0.25, 1.1 + 0.6 * k, g.stage.camera.position, 0.045);
    for (const o of info) { if (gone) break; const x = clamp((t - o.t0) / 1.15, 0, 1); if (x <= 0) { if (t > 1.55) { o.it.p.y = Math.abs(Math.sin(t * 31 + o.a0 * 9)) * 0.05 * sm(t, 1.5, 1.7); o.it.q.setFromAxisAngle(_a.set(0, 1, 0), o.a0 + Math.sin(t * 24 + o.d) * 0.25); } continue; } const e = x * x, a = o.a0 + e * 4.6, rr = o.d * (1 - e) + R * e, spin = t * 3.4; _b.copy(o.n).applyAxisAngle(_a.set(0.3, 1, 0.1).normalize(), spin).multiplyScalar(R * cr).add(K.grp.position); const lift = o.p.y + (H.y - o.p.y) * Math.pow(x, 1.4); o.it.p.set(H.x + Math.cos(a) * rr, lift, H.z + Math.sin(a) * rr * (1 - 0.15 * e)).lerp(_b, sm(x, 0.7, 1)); o.it.q.premultiply(_q.setFromAxisAngle(o.it.ax, dt * 11)); o.it.s = o.s * (1 - 0.28 * e) * (0.45 + 0.55 * cr); }
    if (t > 1.5 && t < 4.35 && dt > 0) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, q = 2.2 + Math.random() * 2.6; _a.set(H.x + Math.cos(a) * q, H.y + (Math.random() - 0.5) * 3, H.z + Math.sin(a) * q); g.vfx.add({ t: FX.STREAK, p: _a, v: _b.copy(H).sub(_a).multiplyScalar(3.1), s: 0.11, life: 0.27, c: i ? '#e6d8ff' : '#ffd98a' }); }
    if (T.visible) { const q = clamp((t - 5.28) / 0.38, 0, 1); T.position.y = t < 5.66 ? 2.6 * (1 - q * q) : Math.abs(Math.sin((t - 5.66) * 9)) * 0.2 * Math.max(0, 1 - (t - 5.66) * 2.6); const sq = t > 5.66 ? 1 - 0.3 * Math.exp(-(t - 5.66) * 9) * Math.cos((t - 5.66) * 22) : 1.08; T.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); T.rotation.y = 0.3 + (1 - q) * 5; }
  }, () => { clearAll(); sc.remove(K.grp, B.mesh); g.sfx.jet(false); g.enemies.group.visible = true; g.after(6, () => { T.visible = false; }); g.resume(save, sy); });
  s.focus = H.clone().setY(0); return s;
}

/* ================================================================ 2. SUPER CLEANSE */
export function ultFlood(g: Game): Seq {
  const h = g.hero, r = g.stage.hero, u = g.stage.post.u, M = V(-3.9, 0, 2.1), save = h.p.clone(), sy = h.yaw, Wv = wave(), sc = g.stage.scene, bk = g.bucket, n0 = g.field.stainLeft; sc.add(Wv.mesh); Wv.mesh.visible = false; g.enemies.group.visible = false;
  h.p.copy(M); h.yaw = Math.PI / 2; g.useTool('mop'); r.anim.play(C.kickBucket, 0); r.setFace({ BRW_Angry: 1, MTH_Fun: 0.8 }, true); r.drawings = 15; bk.visible = true; bk.position.set(M.x + 0.92, 0, M.z + 0.02); bk.rotation.set(0, 0, 0);
  let wiped = false; const clean = () => { if (wiped) return; wiped = true; for (const s of g.field.stains) s.dead = true; g.credit(n0); g.shine(1); };
  const shots: Shot[] = [
    { t: 0, d: 1.05, p: [[-1.35, 0.36, 3.15], [-1.75, 0.5, 2.95]], l: [[-3.3, 0.72, 2.1], [-3.1, 1.0, 2.1]], f: [46, 40], r: [-0.1, -0.05], e: 'out' },
    { t: 1.05, d: 0.95, p: [[-2.75, 1.42, 3.05], [-2.95, 1.44, 2.9]], l: [[-3.9, 1.28, 2.1], [-3.9, 1.32, 2.1]], f: [36, 28], e: 'out' },
    { t: 2.0, d: 1.35, p: [[5.8, 3.8, 6.4], [3.7, 4.6, 6.7]], l: [[-3.6, 1.1, 0.2], [-1.0, 1.2, 0.35]], f: [56, 53], r: [0.035, -0.02], e: 'io', shake: 0.16 },
    { t: 3.35, d: 1.05, p: [[3.7, 4.6, 6.7], [6.5, 4.55, 6.8]], l: [[-1.0, 1.2, 0.35], [3.8, 1.35, 0.55]], f: [53, 55], r: [-0.02, 0.04], e: 'lin', shake: 0.16 },
    { t: 4.4, d: 0.42, p: [[6.5, 4.55, 6.8], [7.6, 4.35, 6.5]], l: [[3.8, 1.35, 0.55], [6.2, 1.45, 0.5]], f: [55, 58], r: [0.04, 0.065], e: 'in', shake: 0.25 },
    { t: 4.82, d: 2.2, p: [[-4.9, 0.34, 4.1], [-3.4, 0.4, 3.75]], l: [[-2.2, 0.72, -1.2], [-1.9, 0.86, -1.2]], f: [48, 42], e: 'out' },
  ];
  const cues: Cue[] = [
    { t: 0.02, f: () => { g.banner(vi() ? 'ĐẠI HỒNG THỦY LAU SÀN' : 'SUPER CLEANSE', vi() ? 'Thủy Độn · Xà Phòng' : 'Water style · Soap', 'jutsu'); g.sfx.rise(0.3); } },
    { t: 0.24, f: () => { g.sfx.lock(); g.sfx.hit('plastic', 8); g.sfx.splash(0.6); g.hitstop = 0.09; g.cam.shake(0.8); g.cam.punch(7, 0.04); g.vfx.impact(bk.position.clone().setY(0.3), V(1, 0, 0), 1.3, '#8fe9ff'); g.typo.say('BỐP!', V(-2.7, 1.15, 2.5), { size: 0.55, fill: '#8ff0ff', fill2: '#2fa8d8', yaw: -0.3 }); for (let i = 0; i < 3; i++) g.vfx.drops(bk.position.clone().setY(0.3), 16, V(1, 0, (i - 1) * 0.5), 6, '#6fd6ee', 0.085); } },
    { t: 1.05, f: () => { r.anim.play(C.mopPose, 0.05); g.sfx.wring(); g.typo.say('RẮC RẮC!', V(-3.35, 1.9, 2.25), { size: 0.26, fill: '#eafcff', fill2: '#6fc8dd', yaw: 0.2, life: 0.8 }); g.vfx.bubbles(M.clone().setY(0.4), 18, 0.9, 0.1); } },
    { t: 1.6, f: () => { g.sfx.splash(1.6); g.sfx.rise(1); g.cam.shake(0.5); } },
    { t: 1.98, f: () => { bk.visible = false; Wv.mesh.visible = true; r.anim.play(C.surf, 0); r.setFace({ BRW_Angry: 0.8, MTH_A: 0.9, EYE_Joy: 0 }, true); g.sfx.splash(2); u.uSpeed.value = 0.35; (u.uSpeedCol.value as THREE.Color).set('#ffffff'); } }, { t: 2.5, f: () => g.typo.say('ÀOOO!', V(1.6, 2.6, 2.2), { size: 0.9, fill: '#eafcff', fill2: '#48b9d8', yaw: 0.15, life: 1.1 }) }, { t: 3.4, f: () => g.sfx.splash(1.5) },
    { t: 4.80, f: () => { (u.uFade.value as THREE.Vector4).set(0.93, 0.99, 1, 1); g.beat(() => { clean(); Wv.mesh.visible = false; h.p.set(-2.1, 0, 0.6); h.yaw = 0.15; g.useTool('mop'); r.anim.play(C.mopPose, 0); r.anim.t = 0.3; r.setFace({ EYE_Joy: 1, MTH_Joy: 0.9 }, true); (u.uFade.value as THREE.Vector4).w = 0; u.uSpeed.value = 0; g.stage.post.u.uFocus.value.set(0.5, 0.45); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.55); g.sfx.squeak(true); g.sfx.ding(); g.cam.shake(0.6); g.typo.say('KÉT... SÁNG!', V(-2.35, 2.0, 1.0), { size: 0.72, fill: '#8ff0ff', fill2: '#2fa8d8', yaw: 0.08, roll: 0.05, life: 1.7, front: true }); }, 0.1, 0.12); } },
    { t: 5.05, f: () => { for (let i = 0; i < 5; i++) g.vfx.glints(V(-3.5 + i * 1.1, 0.1, 1.6 - (i % 2) * 1.4), 4, 0.7, 0.3, '#eafcff', i * 0.14); } }, { t: 5.6, f: () => g.sfx.squeak() },
    { t: 7.0, must: true, f: clean },
  ];
  const s = new Seq(7.05, shots, cues, (t, dt) => {
    letter(g, t, 7.05); if (bk.visible && t > 0.24) { const q = t - 0.24; bk.position.set(M.x + 0.92 + q * 2.6, 0.15 + q * 4.6 - q * q * 5.4, M.z - q * 0.4); if (bk.position.y < 0) bk.position.y = 0; bk.rotation.z = -q * 9; if (dt > 0 && q < 0.8) g.vfx.drops(bk.position, 3, V(Math.sin(q * 9), 0, 0.3), 3.5, '#6fd6ee', 0.075); }
    if (t > 1.05 && t < 2 && dt > 0 && Math.random() < 0.6) g.vfx.bubbles(M.clone().setY(0.15), 2, 1.1, 0.11);
    if (Wv.mesh.visible) { const q = clamp((t - 1.98) / 2.75, 0, 1), x = -9 + 17.5 * Math.pow(q, 1.12); Wv.mesh.position.set(x, 0, 0); Wv.m.uniforms.uH.value = 0.45 + 0.6 * sm(t, 1.98, 2.7); h.p.set(x + 0.15, 2.4 * Wv.m.uniforms.uH.value + Math.sin(t * 5) * 0.05, 0.9); h.yaw = Math.PI / 2; U.uWash.value.set(-12, 0.5, 0, Math.max(0, x + 12.6)); if (dt > 0) for (let i = 0; i < 4; i++) { const z = -4.4 + Math.random() * 9; g.vfx.add({ t: FX.PUFF, p: _a.set(x + 1.5 + Math.random() * 0.5, 0.12 + Math.random() * 0.3, z), v: _b.set(3.2, 1 + Math.random(), 0), s: 0.26 + Math.random() * 0.26, grow: 0.5, life: 0.5, c: '#eefcff' }); if (i < 2) { g.vfx.drops(_a.set(x + 1.1, 2.1, z), 1, _b.set(1, 0, 0), 4, '#8fe4f4', 0.08); g.vfx.bubbles(_a.set(x + 0.8, 2.3, z), 1, 0.5, 0.13); } } for (const q2 of g.field.stains) if (!q2.dead && q2.p.x < x + 1) { q2.dead = true; } g.focus(_a.copy(h.p)); }
    if (t > 4.45 && t < 4.82) (u.uFade.value as THREE.Vector4).set(0.93, 0.99, 1, sm(t, 4.5, 4.8));
  }, () => { clean(); Wv.mesh.visible = false; bk.visible = false; U.uWash.value.w = -1; g.enemies.group.visible = true; h.p.y = 0; save.y = 0; g.resume(save, sy); });
  return s;
}

/* ================================================================ 3. THOUSAND PLATES */
export function ultPlates(g: Game): Seq {
  const h = g.hero, r = g.stage.hero, u = g.stage.post.u, M = V(4.7, 0, -1.4), save = h.p.clone(), sy = h.yaw, n0 = g.field.dishLeft; h.p.copy(M); h.yaw = 0; g.useTool('none'); r.anim.play(C.glovePull, 0); r.setFace({ BRW_Angry: 1, EYE_Angry: 0.7 }, true); r.autoBlink = false; r.drawings = 15; g.enemies.group.visible = false;
  const cam = (p: [number, number, number], l: [number, number, number], f: number) => { const c = new THREE.PerspectiveCamera(f, 1, 0.05, 90); c.position.set(...p); c.lookAt(...l); c.updateMatrixWorld(); return c; };
  const pc = [cam([M.x - 0.12, 1.5, M.z + 1.22], [M.x + 0.02, 1.38, M.z + 0.2], 40), cam([M.x + 0.16, 1.63, M.z + 1.0], [M.x, 1.605, M.z], 25), cam([4.75, 1.62, -2.5], [5.25, 1.05, -4.25], 46)];
  let washed = false; const wash = (d = 0, st = 0) => { if (washed) return; washed = true; g.field.washDish(999, d, st); g.credit(n0); };
  const glove = r.parts.gloveL.material as THREE.ShaderMaterial; void glove; r.parts.gloveL.scale.setScalar(1);
  const shots: Shot[] = [
    { t: 0, d: 1.9, p: [[M.x, 1.4, M.z + 3], [M.x, 1.4, M.z + 3]], l: [[M.x, 1.3, M.z], [M.x, 1.3, M.z]], f: [36, 36] },
    { t: 1.9, d: 1.6, p: [[M.x + 0.4, 0.95, M.z + 3.1], [M.x - 0.2, 1.0, M.z + 2.6]], l: [[M.x, 1.15, M.z], [M.x, 1.2, M.z]], f: [40, 36], r: [0.08, -0.05], e: 'lin' },
    { t: 3.5, d: 1.5, p: [[3.9, 1.5, -0.9], [4.35, 1.42, -1.55]], l: [[5.9, 1.05, -3.9], [6.05, 1.02, -4.0]], f: [48, 38], r: [-0.06, 0], e: 'out' },
    { t: 5.0, d: 1.5, p: [[5.35, 1.3, -2.85], [5.55, 1.26, -3.0]], l: [[6.35, 1.0, -4.2], [6.4, 1.0, -4.2]], f: [40, 34], e: 'out' },
  ];
  const cues: Cue[] = [
    { t: 0.02, f: () => { u.uPanels.value = 1; u.uPanelIn.value = 0; g.sfx.swish(1, -0.6); g.sfx.stretch(1.2); } }, { t: 0.3, f: () => g.sfx.swish(1, 0) }, { t: 0.6, f: () => g.sfx.swish(1, 0.6) },
    { t: 1.28, f: () => { g.beat(() => { g.sfx.glove(); g.cam.shake(0.9); r.anim.play(C.glovePull, 0.02); r.anim.t = 0.02; r.flash('#ffffff', 0.8); g.after(0.07, () => r.flash('#fff', 0)); g.typo.say('PHẶT!', V(M.x + 0.03, 1.56, M.z + 0.42), { size: 0.17, yaw: 0, roll: 0.12, life: 0.7, vel: V(0, 0.05, 0), shake: 0.3 }); r.setFace({ BRW_Angry: 1, EYE_Angry: 1, MTH_E: 1 }, true); }, 0.1, 0.08); } },
    { t: 1.86, f: () => { u.uPanels.value = 0; s.panels = undefined; u.uCut.value = 0.01; r.anim.play(C.crossed, 0); g.banner(vi() ? 'TỐC BIẾN RỬA BÁT' : 'THOUSAND PLATES', vi() ? 'Bí thuật · Bọt Tuyết' : 'Secret art · Snow foam', 'jutsu'); g.sfx.silence(0.12); } },
    ...Array.from({ length: 14 }, (_, i) => ({ t: 2.02 + i * 0.098, f: () => { g.sfx.slice(i); if (i % 3 === 0) g.sfx.clink(i); g.cam.shake(0.35); } })),
    { t: 3.48, must: true, f: () => { u.uCut.value = 0; h.p.set(7.05, 0, -2.75); h.yaw = -0.85; r.anim.play(C.crossed, 0); r.anim.t = 0.5; r.setFace({ BRW_Angry: 0.9, MTH_Fun: 1 }, true); g.sfx.swish(1); wash(0.05, Math.min(0.05, 1.05 / Math.max(1, n0))); g.vfx.bubbles(V(5.3, 1.1, -3.9), 26, 0.9, 0.12); g.vfx.drops(V(5.3, 1.1, -3.9), 26, V(0, 0, 0.6), 5, '#aef0ff', 0.06); g.vfx.add({ t: FX.RING, p: V(5.5, 1.1, -3.7), s: 1.7, life: 0.4, c: '#dffaff' }); u.uSpeed.value = 0.4; (u.uSpeedCol.value as THREE.Color).set('#ffffff'); g.cam.shake(0.6); } },
    { t: 4.1, f: () => g.typo.say('XẾP! XẾP! XẾP!', V(5.6, 1.9, -3.4), { size: 0.36, fill: '#ffffff', fill2: '#8fe4f4', yaw: 0.25, life: 0.8 }) },
    { t: 4.98, f: () => { u.uSpeed.value = 0; g.focus(V(6.4, 1, -4.2)); g.beat(() => { g.sfx.ding(); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.6); g.vfx.add({ t: FX.GLINT, p: V(6.42, 1.16, -4.05), s: 0.75, life: 0.75, c: '#fff3c4' }); g.vfx.glints(V(6.5, 0.95, -4.15), 9, 0.3, 0.16, '#ffffff'); g.typo.say('ĐING!', V(6.1, 1.52, -3.75), { size: 0.5, fill: '#fff6c9', fill2: '#ffc928', yaw: 0.12, roll: 0.08, life: 1.25, front: true }); g.cam.shake(0.4); r.anim.play(C.thumbs, 0.08); r.setFace({ EYE_Joy: 1, MTH_Joy: 1 }, true); }, 0.1, 0.1); } },
  ];
  const s = new Seq(6.4, shots, cues, (t) => { if (t < 1.86) { u.uPanelIn.value = clamp(t / 0.92, 0, 1); pc[1].fov = 25 - 5 * sm(t, 0.2, 1.8); const st = sm(t, 0.3, 1.27) * (t < 1.4 ? 1 : 0); r.parts.gloveL.position.set(st * 0.03, 0, 0); } else letter(g, t - 1.86, 4.54); if (t >= 1.9 && t < 3.48) u.uCut.value = clamp((t - 1.95) / 1.42, 0.01, 1.15); }, () => { wash(); r.autoBlink = true; r.parts.gloveL.position.set(0, 0, 0); g.enemies.group.visible = true; g.resume(save, sy); });
  s.panels = pc; return s;
}

/* ================================================================ FINAL BOSS: MUM */
export function momArrives(g: Game, win: boolean, left: number): Seq {
  const h = g.hero, r = g.stage.hero, m = g.stage.mom, u = g.stage.post.u, apt = g.stage.apt, sl = g.momSlipper, bas = market(), D = V(1.65, 0, -4.95), Hp = V(-0.7, 0, 1.4);
  h.p.copy(Hp); h.yaw = Math.atan2(1.65 - Hp.x, -4.6 - Hp.z); g.useTool('broom'); r.anim.play(C.ready, 0); r.anim.t = 1; r.setFace({ EYE_Surprised: 0.7, BRW_Sorrow: 1, MTH_I: 1 }, true); g.enemies.clear(); g.vfx.clear(); g.typo.clear(); g.resetPost(); g.useTool('none'); r.anim.play(C.startled, 0); r.anim.t = 0.5;
  m.root.visible = false; m.root.position.copy(D); m.root.rotation.y = 0; m.root.scale.setScalar(1.06); m.anim.play(C.momStand, 0); m.setFace({ BRW_Angry: 0.6 }, true); m.silhouette(1, '#ffcf7a'); if (!bas.parent) { m.root.add(bas); } bas.visible = true; m.drawings = 0; sl.visible = false;
  const gaze = V(0, 0, 0), eye = () => m.bonePos('head', V()).add(V(0, 0.05, 0.1)); const eyes = (c: string, k: number) => { for (const n of ['iris', 'white', 'hilite']) { const q = m.parts[n]?.material as THREE.ShaderMaterial | undefined; if (q) { q.uniforms.uSil.value = k > 0 ? 0 : (m.parts.face.material as THREE.ShaderMaterial).uniforms.uSil.value; q.uniforms.uEmis.value = k; (q.uniforms.uColor.value as THREE.Color).set(c); } } };
  const mAt = (x: number, y: number, z: number): [number, number, number] => [D.x + x, y, D.z + z];
  const E = win ? 11.6 : 14.2;
  const shots: Shot[] = [
    { t: 0, d: 1.75, p: [[1.15, 1.12, -3.55], [1.42, 1.06, -3.85]], l: [[2.0, 1.02, -4.6], [2.03, 1.0, -4.6]], f: [34, 27], e: 'lin' },
    { t: 1.75, d: 0.85, p: [[-0.2, 1.62, 0.42], [-0.28, 1.62, 0.55]], l: [[-0.72, 1.56, 1.4], [-0.72, 1.57, 1.4]], f: [32, 25], e: 'out' },
    { t: 2.6, d: 2.0, p: [[0.75, 0.3, 0.75], [1.0, 0.4, -0.35]], l: [[1.62, 1.12, -4.6], [1.64, 1.22, -4.6]], f: [40, 36], r: [-0.05, 0], e: 'lin' },
    { t: 4.6, d: 1.5, p: [mAt(0.18, 1.26, 2.45), mAt(0.12, 1.3, 2.2)], l: [mAt(0, 1.5, 0.9), mAt(0, 1.5, 0.9)], f: [34, 25], e: 'out' },
    { t: 6.1, d: 1.9, p: [[1.4, 1.7, -3.4], [1.4, 1.7, -3.4]], l: [[-7, 0.2, 0.6], [7.2, 0.3, 0.6]], f: [58, 54], e: 'io' },
    ...(win ? ([{ t: 8.0, d: 3.4, p: [[-0.05, 1.3, 4.3], [0.0, 1.32, 3.7]], l: [[-0.05, 1.12, 0.6], [0, 1.14, 0.6]], f: [40, 34], e: 'out' }] as Shot[]) : ([
      { t: 8.0, d: 1.35, p: [[0.55, 0.35, -1.0], [0.8, 0.42, -1.4]], l: [[1.65, 1.3, -3.7], [1.65, 1.45, -3.7]], f: [44, 40], r: [0.16, 0.08], e: 'out', shake: 0.2 },
      { t: 9.35, d: 1.1, p: [[1.7, 1.75, -2.2], [0.15, 1.75, 0.2]], l: [[0.9, 1.5, -1.6], [-0.6, 1.5, 1.4]], f: [50, 40], r: [-0.12, 0.12], e: 'lin' },
      { t: 10.45, d: 0.5, p: [[-0.1, 1.55, 0.35], [-0.2, 1.56, 0.5]], l: [[-0.7, 1.55, 1.4], [-0.7, 1.55, 1.4]], f: [36, 28], e: 'in' },
      { t: 10.95, d: 1.0, p: [[1.7, 1.0, 2.0], [1.95, 1.05, 2.1]], l: [[-0.9, 1.0, 1.9], [-2.3, 0.9, 2.5]], f: [46, 54], e: 'out' },
      { t: 11.95, d: 2.2, p: [[-0.35, 0.92, 4.35], [-0.25, 0.98, 4.05]], l: [[-0.5, 0.92, 1.3], [-0.45, 0.95, 1.3]], f: [40, 36], e: 'out' }] as Shot[])),
  ];
  const door = (v: number) => { if (apt.setDoor(v)) g.stage.shadows.staticDirty = true; };
  const cues: Cue[] = [
    { t: 0.1, f: () => g.sfx.keys() }, { t: 0.45, f: () => g.sfx.slap(0, 0.7) }, { t: 1.0, f: () => { g.sfx.lock(); g.cam.shake(0.3); g.typo.say('CẠCH.', V(1.62, 1.42, -4.2), { size: 0.24, fill: '#ffffff', fill2: '#cfc3df', yaw: 0.1, life: 0.7 }); } },
    { t: 1.8, f: () => { g.typo.say(vi() ? 'ực...' : 'gulp...', V(-0.35, 1.85, 1.15), { size: 0.15, fill: '#dff6ff', fill2: '#8fc8e0', life: 0.8, yaw: 0 }); g.vfx.add({ t: FX.DROP, p: V(-0.62, 1.72, 1.2), v: V(0, -0.7, 0), s: 0.03, life: 0.7, c: '#aee9ff' }); g.sfx.bubble(); } },
    { t: 2.5, f: () => { u.uFocus.value.set(0.5, 0.45); g.beat(() => { m.root.visible = true; door(1); g.sfx.door(); g.cam.shake(1); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); g.typo.say('RẦM!!!', V(1.0, 2.2, -2.9), { size: 0.95, fill: '#ff6a3c', fill2: '#d8281f', yaw: 0.12, life: 1.1 }); g.vfx.puff(V(1.65, 0.1, -4.2), 16, 1.7, 0.36, '#ffe9c8', 0.6, 0.9); g.vfx.scraps(V(1.65, 1.2, -4.4), 14, ['#fdf6e6', '#f0c25a'], 5); u.uSpeed.value = 0.35; (u.uSpeedCol.value as THREE.Color).set('#ffe0a0'); }, 0.1, 0.1); } }, { t: 3.5, f: () => (u.uSpeed.value = 0) },
    { t: 5.15, f: () => { eyes(win ? '#ffe9b0' : '#ff5a3c', 1.7); g.sfx.ding(); g.sfx.duck(0, 0.3, 1); const p = eye(); for (const x of [-0.036, 0.036]) g.vfx.add({ t: FX.GLINT, p: p.clone().add(V(x, 0, 0.02)), s: 0.14, life: 0.5, c: win ? '#fff0c0' : '#ff6a4a' }); g.cam.shake(0.35); } }, { t: 6.1, f: () => { g.sfx.whistle(1.4); } },
    { t: 6.35, f: () => { if (win) for (let i = 0; i < 12; i++) g.vfx.glints(V(-6 + i * 1.1, 0.3 + (i % 3) * 0.4, -1 + (i % 4) * 0.9), 2, 0.5, 0.42, '#fff0c0', i * 0.1); else { hud.set({ caption: vi() ? `Còn sót ${left} chỗ bẩn…` : `${left} messes left…` }); let k = 0; const mark = (x: number, z: number) => { if (k > 9) return; k++; g.after(0.1 + ((x + 8) / 16) * 1.3, () => { g.typo.say('!', V(x, 0.95, z), { size: 0.6, fill: '#ff4a2e', fill2: '#a81a12', life: 0.9, yaw: 0, front: true }); g.sfx.ui('no'); }); }; for (const s of g.field.stains) mark(s.p.x, s.p.y); for (const it of g.field.items) mark(it.p.x, it.p.z); if (g.field.dishLeft) mark(5.3, -3.9); } } },
  ];
  if (win) cues.push(
    { t: 8.0, must: true, f: () => { door(1); m.root.visible = true; m.silhouette(0); eyes('#ffffff', 0); m.root.position.set(0.55, 0, 0.75); m.root.rotation.y = -0.62; m.anim.play(C.momHug, 0); m.setFace({ EYE_Joy: 1, MTH_Fun: 1, BRW_Joy: 0.6 }, true); h.p.set(-0.5, 0, 0.7); h.yaw = 0.5; g.useTool('broom'); r.anim.play(C.proud, 0); r.setFace({ EYE_Joy: 1, MTH_Joy: 1, BRW_Joy: 1 }, true); g.sfx.choir(2.8); hud.set({ caption: '' }); g.shine(1); } },
    { t: 8.45, f: () => { g.beat(() => { g.sfx.boom(); g.sfx.ding(); g.cam.shake(0.5); u.uFocus.value.set(0.5, 0.5); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.55); g.typo.say(vi() ? 'SẠCH BÓNG!' : 'SPOTLESS!', V(0, 2.28, 0.9), { size: 0.6, fill: '#ffe08a', fill2: '#ff9a3c', yaw: 0, roll: 0.04, life: 2.7, front: true }); }, 0.1, 0.09); } }, { t: 9.0, f: () => { for (let i = 0; i < 8; i++) g.vfx.glints(V(0, 1, 0.9), 5, 1.7, 0.3, i % 2 ? '#ffe08a' : '#ffffff', i * 0.28); } });
  else cues.push(
    { t: 8.0, f: () => { hud.set({ caption: '' }); m.anim.play(C.momThrow, 0); m.setFace({ BRW_Angry: 1, EYE_Angry: 1, MTH_A: 1 }, true); sl.visible = true; bas.visible = false; g.banner(vi() ? 'CHIẾC DÉP HỦY DIỆT' : 'SLIPPER OF DOOM', vi() ? 'Tuyệt kỹ tối thượng của Mẹ' : "Mum's ultimate technique", 'mom'); g.sfx.rise(1.35); u.uSpeed.value = 0.6; (u.uSpeedCol.value as THREE.Color).set('#e3262e'); u.uFocus.value.set(0.5, 0.5); } },
    { t: 9.34, f: () => { g.sfx.swish(1); g.sfx.whistle(1.6); g.cam.shake(0.9); u.uSpeed.value = 0.75; r.setFace({ EYE_Surprised: 1, BRW_Surprised: 1, MTH_O: 1 }, true); g.slowmo(0.72, 1.4); } }, { t: 10.45, f: () => { g.vfx.add({ t: FX.DROP, p: V(-0.6, 1.72, 1.2), v: V(0, -0.5, 0), s: 0.03, life: 0.6, c: '#aee9ff' }); } },
    { t: 10.92, f: () => { u.uFocus.value.set(0.52, 0.52); g.beat(() => { sl.visible = false; g.sfx.smack(); g.stage.post.impact([{ mode: 3, frames: 1 }, { mode: 2, frames: 1 }, { mode: 4, frames: 1 }, { mode: 1, frames: 1 }], 0.5); g.cam.shake(1); r.anim.play(C.blown, 0); r.parts.extra.visible = true; for (const n of ['iris', 'hilite', 'white', 'line', 'lash']) if (r.parts[n]) r.parts[n].visible = false; g.typo.say('CHÁT!!!', V(-0.5, 2.0, 1.9), { size: 1.05, fill: '#ff4a2e', fill2: '#a81a12', yaw: -0.15, life: 1.0, front: true }); g.vfx.add({ t: FX.STAR, p: V(-0.7, 1.55, 1.5), s: 1.5, grow: 2, life: 0.35, c: '#ff8a5a' }); g.vfx.puff(V(-0.7, 1.4, 1.5), 12, 1.5, 0.3); u.uSpeed.value = 0.6; (u.uSpeedCol.value as THREE.Color).set('#ffffff'); }, 0.1, 0.16); } }, { t: 11.7, f: () => { g.sfx.thud(); g.sfx.slam(); g.cam.shake(0.7); } },
    { t: 11.95, must: true, f: () => { door(1); m.root.visible = true; u.uSpeed.value = 0; sl.visible = false; m.silhouette(0); eyes('#ffffff', 0); m.root.position.set(0.35, 0, 0.75); m.root.rotation.y = -0.5; m.anim.play(C.momHip, 0); m.setFace({ BRW_Angry: 1, MTH_Angry: 0.8 }, true); bas.visible = true; h.p.set(-0.75, 0, 1.45); h.yaw = 0.75; h.sync(); r.anim.play(C.kneel, 0); r.anim.t = 0.4; r.parts.extra.visible = true; for (const n of ['iris', 'hilite', 'white', 'line', 'lash']) if (r.parts[n]) r.parts[n].visible = false; r.setFace({ MTH_Sorrow: 1, BRW_Sorrow: 1 }, true); hud.set({ caption: '' }); } });
  const from = V(1.35, 1.62, -3.35), to = V(-0.7, 1.58, 1.35);
  const s = new Seq(E, shots, cues, (t, dt) => {
    letter(g, t, E + 9, 0.1); apt.setHandle(t < 2.5 ? -Math.max(0, Math.sin((t - 0.95) * 9)) * (t > 0.95 && t < 1.75 ? 0.6 : 0) + (t > 2.1 ? -0.7 : 0) : 0); u.uDof.value.set(t < 1.75 ? 1.1 : 2.2, t < 1.75 || (t > 4.6 && t < 6.1) ? 0.8 : 0);
    if (t > 2.6 && t < 8) { const k = sm(t, 3.1, 4.5); m.root.position.set(D.x, 0, D.z + 0.35 + k * 0.62); if (t > 3.05 && t < 4.5) m.anim.loop(C.momWalk, 0.2); else if (t < 8 && t > 4.5) m.anim.loop(C.momStand, 0.25); m.anim.cur[9] += 18 * (1 - sm(t, 4.9, 5.3)); if (dt > 0 && t < 4.6 && Math.random() < 0.5) g.vfx.add({ t: FX.STREAK, p: _a.set(D.x + (Math.random() - 0.5) * 1.1, Math.random() * 2, D.z + 0.4), v: _b.set(1.4, 0.2, 4.5), s: 0.12, life: 0.4, c: '#ffdf9a' }); if (t > 3.1 && t < 4.5 && Math.floor(t * 2.2) !== Math.floor((t - dt) * 2.2)) { g.sfx.slap(0, 1); g.cam.shake(0.24); } }
    if (bas.visible) { const q = m.palmL; bas.position.set(q.x, q.y - 0.42, q.z); }
    if (!win && t > 8 && t < 9.34) { sl.position.copy(m.weapon.position).applyMatrix4(m.root.matrixWorld); const f = V(0, 1, 0).applyQuaternion(m.weapon.quaternion).applyQuaternion(m.root.quaternion); sl.quaternion.setFromUnitVectors(_a.set(0, 0, 1), f); sl.scale.setScalar(1.25); sl.position.addScaledVector(f, 0.12); if (dt > 0) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; g.vfx.add({ t: FX.STREAK, p: _a.copy(m.root.position).add(_b.set(Math.cos(a) * 0.6, Math.random() * 0.6, Math.sin(a) * 0.6)), v: _b.set(0, 4.5, 0), s: 0.15, life: 0.35, c: i ? '#ff3a2c' : '#ffb14a' }); } from.copy(sl.position); }
    if (!win && t >= 9.34 && t < 10.95 && sl.visible) { const k = clamp((t - 9.34) / 1.56, 0, 1), e = Math.pow(k, 0.8); sl.position.lerpVectors(from, to, e); sl.position.y += Math.sin(e * Math.PI) * 0.28; sl.rotation.set(t * 24, 0.45, 0.2); sl.scale.setScalar(1.3 + e * 0.5); if (dt > 0) { g.vfx.add({ t: FX.STREAK, p: sl.position, v: _a.copy(to).sub(from).multiplyScalar(0.8), s: 0.22, life: 0.25, c: '#ff6a3c' }); g.vfx.add({ t: FX.PUFF, p: sl.position, s: 0.11, grow: 0.3, life: 0.35, c: '#ffd9b0' }); } }
    if (!win && t > 10.95 && t < 11.95) { const k = clamp((t - 11.0) / 0.7, 0, 1); h.p.set(Hp.x - 2.4 * k, Math.sin(k * Math.PI * 0.95) * 0.75, Hp.z + 1.1 * k); h.yaw += dt * 5; }
    void gaze;
  }, () => { h.p.y = 0; h.sync(); g.stage.hero.drawings = 0; u.uSpeed.value = 0; u.uDof.value.y = 0; g.result(win, left); });
  s.focus = V(0.6, 0, -1.2); return s;
}
