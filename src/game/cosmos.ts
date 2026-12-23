/** Scoped port: exact Cosmos camera/timeline, Earth/sky shaders and glasses
 * from comprehensive-game-project-overhaul (2), adapted to native day-loop APIs. */
import * as THREE from 'three';
import type { Game } from './game';
import type { Shot } from './camera';
import * as C from './actors/clips';
import { FX } from './render/vfx';
import { GLSL_LIB, LAYER, U } from './render/toon';
import { Builder, toonMesh } from './render/builder';
import { broom } from './world/props';
import { Seq, type Cue } from './cutscenes';
import { hud } from './store';
const make=(f:(b:Builder)=>void)=>{const b=new Builder();f(b);return b.build()};
const shape=(geo:THREE.BufferGeometry, look:{outline:number;rim:number})=>toonMesh(geo,{layer:LAYER.DYNAMIC,...look});
const shadesMesh = () => shape(make((b) => { const p = 0.0135, k = '#0d0a14', w = '#ffffff'; const px = (x: number, y: number, c: string, n = 1) => b.box(p * n, p, 0.012, c, { x: x * p + ((n - 1) * p) / 2, y: y * p, r: 0.0005, line: 0.35 }); px(-8, 1, k, 17); for (const o of [-7, 1]) { px(o, 0, k, 7); px(o, -1, k, 7); px(o + 1, -2, k, 5); px(o + 1, 0, w); px(o + 2, -1, w); px(o + 2, 0, w); px(o + 3, -1, w); px(o + 3, 0.02, k); } for (const s of [-1, 1]) b.box(0.008, p, 0.12, k, { x: s * p * 8.4, y: p, z: -0.055, r: 0.001, line: 0.3 }); }), { outline: 1.2, rim: 0 });
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const _a = V(), _b = V();
const vi = () => hud.s.lang === 'vi';
const say = (a: string, b: string) => (vi() ? a : b);
const cap = (a: string, b: string) => hud.set({ caption: say(a, b) });
const letter = (g: Game, t: number, dur: number, h = 0.095) => { g.stage.post.u.uLetter.value = h * Math.min(sm(t, 0, 0.22), 1 - sm(t, dur - 0.25, dur)); };
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const flash2 = [{ mode: 1 as const, frames: 1 }, { mode: 2 as const, frames: 1 }], flash3 = [...flash2, { mode: 1 as const, frames: 1 }];
const lines = (g: Game, k: number, c = '#ffffff') => { const u = g.stage.post.u; u.uSpeed.value = k; (u.uSpeedCol.value as THREE.Color).set(c); u.uFocus.value.set(0.5, 0.5); };

const shades=lazy(shadesMesh),bigBroom=lazy(broom);

const space = lazy(() => {
  const g = new THREE.Group(); g.position.set(0, 60, 0); const vs = 'varying vec3 vN,vP; varying float vZ; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vZ=-p.z; gl_Position=projectionMatrix*p; }', head = `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec3 vN,vP; varying float vZ; uniform float uTime; ${GLSL_LIB} float f3(vec3 p){ return fbm(p.xy*1.1+p.z*.7)*.5+fbm(p.yz*1.1-p.x*.6+7.)*.5; }`;
  const mk = (fs: string, side: THREE.Side = THREE.FrontSide) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side, uniforms: { uTime: U.uTime }, vertexShader: vs, fragmentShader: head + fs });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(6, 64, 40), mk('void main(){ vec3 n=normalize(vN); vec3 q=normalize(vP); float h=f3(q*2.3+3.); float l=dot(n,normalize(vec3(-.55,.55,.62))); vec3 c=h>.505?mix(vec3(.36,.66,.30),vec3(.86,.74,.38),step(.57,h)):mix(vec3(.10,.38,.62),vec3(.16,.52,.74),step(.46,h)); c=mix(c,vec3(.05,.04,.08),1.-smoothstep(.0,.006,abs(h-.505))); float cl=f3(q*3.4+vec3(uTime*.05,9.,2.)); c=mix(c,vec3(1.05,1.02,.96),step(.56,cl)); c=mix(c*vec3(.34,.28,.58),c,smoothstep(.02,.07,l)); float r=1.-max(n.z,0.); c=mix(c,vec3(.55,.85,1.3),smoothstep(.62,.68,r)*step(.02,l)); c=mix(c,vec3(.05,.04,.08),smoothstep(.90,.92,r)); oC=vec4(c,vZ); oI=vec4(0.); }'));
  earth.position.set(2.6, -1.4, -15); const sky = new THREE.Mesh(new THREE.SphereGeometry(42, 40, 24), mk('void main(){ vec3 q=normalize(vP); vec2 u=vec2(atan(q.z,q.x),asin(q.y)); vec3 c=mix(vec3(.045,.03,.10),vec3(.22,.08,.34),smoothstep(.42,.72,f3(q*2.4+vec3(4.,1.,uTime*.02)))); c=mix(c,vec3(.55,.16,.44),smoothstep(.60,.64,f3(q*4.+11.))*.45); for(int i=0;i<2;i++){ float s=i==0?46.:90.; vec2 g=floor(u*s); vec2 f=fract(u*s)-.5; float h=h21(g+float(i)*17.); float d=pow(abs(f.x),.55)+pow(abs(f.y),.55); c=mix(c,vec3(1.3,1.2,1.0),step(.965,h)*step(d,.42+.28*fract(h*91.))); } oC=vec4(c,vZ); oI=vec4(0.); }', THREE.BackSide));
  g.add(earth, sky); g.visible = false; return { g, earth };
});

/** park the hero for a scene and remember where he was */
function park(g: Game, p: THREE.Vector3, yaw: number) { const h = g.hero, s = { p: h.p.clone().setY(0), y: h.yaw }; h.p.copy(p); h.yaw = yaw; h.v.set(0, 0, 0); h.sync(); return s; }
const headAt = (g: Game) => g.stage.hero.bonePos('head', V());
function wearShades(g: Game, drop = 0) { const s = shades(); if (!s.parent) g.stage.scene.add(s); s.visible = true; const y = g.hero.yaw, f = headAt(g); s.position.set(f.x + Math.sin(y) * 0.128, f.y + 0.072 + drop, f.z + Math.cos(y) * 0.128); s.rotation.set(0, y, 0); return s; }


export function ultCosmos(g: Game): Seq {
  const r = g.stage.hero, u = g.stage.post.u, sc = g.stage.scene, M = V(-0.9, 0, 1.1), sv = park(g, M, 0.1), S = space(), B = bigBroom(), sh = shades(); if (S.g.parent !== sc) sc.add(S.g); if (B.parent !== sc) sc.add(B); if (sh.parent !== sc) sc.add(sh); B.visible = sh.visible = S.g.visible = false; g.enemies.group.visible = false; g.useTool('broom'); r.anim.play(C.mopPose, 0); r.setFace({ BRW_Angry: 1, EYE_Angry: 0.6 }, true); r.drawings = 15; let swept = false, done = false; const Y = 60;
  const initial = g.field.trashLeft + g.field.stainLeft + g.field.dishLeft;
  const sweep = () => { if (swept) return; swept = true; const f = g.field;
    f.items = []; f.stains.forEach((x) => (x.dead = true)); f.washDish(999, 0, 0.01);
    g.credit(initial); g.shine(1); g.cosmosDamage(); };
  const E = 8.6, shots: Shot[] = [
    { t: 0, d: 1.35, p: [[-0.2, 0.3, 3.4], [-0.5, 0.4, 2.8]], l: [[-0.9, 1.1, 1.1], [-0.9, 1.45, 1.1]], f: [46, 38], r: [0.12, 0.04], e: 'out' }, { t: 1.35, d: 0.75, p: [[-0.6, 0.25, 2.5], [-0.6, 0.2, 2.5]], l: [[-0.9, 1.4, 1.1], [-0.9, 5.5, 0.6]], f: [50, 66], e: 'in', shake: 0.6 },
    { t: 2.1, d: 1.6, p: [[-3.6, Y + 1.3, 4.6], [-2.9, Y + 1.6, 4.0]], l: [[-1.4, Y + 1.5, 0], [-0.9, Y + 1.5, -1]], f: [44, 40], r: [0.1, 0.03], e: 'out' }, { t: 3.7, d: 1.75, p: [[-1.0, Y + 1.0, 8.5], [2.0, Y + 1.6, 7.6]], l: [[1.5, Y + 0.2, -9], [2.2, Y - 0.2, -11]], f: [50, 56], r: [-0.12, 0.1], e: 'io', shake: 0.3 },
    { t: 5.45, d: 1.15, p: [[0.2, 1.5, 6.4], [0.2, 1.6, 6.0]], l: [[0, 1.0, 0], [0, 1.0, 0]], f: [58, 62], r: [0.05, -0.05], e: 'lin', shake: 0.5 }, { t: 6.6, d: 2.0, p: [[0.1, 0.4, 3.9], [-0.35, 0.95, 3.0]], l: [[-0.9, 0.8, 1.1], [-0.9, 1.25, 1.1]], f: [44, 36], r: [0.08, 0], e: 'out' }];
  const cues: Cue[] = [
    { t: 0.02, f: () => { g.banner(say('TỔNG VỆ SINH VŨ TRỤ', 'COSMIC SPRING CLEAN'), say('Cấm thuật · Dọn luôn dải Ngân Hà', 'Forbidden art · Including the Milky Way'), 'jutsu'); g.sfx.rise(1.3); g.sfx.choir(1.4); lines(g, 0.4, '#ffc928'); } }, { t: 1.32, f: () => { g.sfx.boom(); g.sfx.jet(true, 0.8); g.cam.shake(1); g.vfx.ground(M, 4, '#ffe2ab', 0.6); g.vfx.puff(M, 18, 2, 0.45); r.anim.play(C.dash, 0); r.anim.t = 0.1; r.anim.speed = 0; lines(g, 0.9); g.typo.say('VÚTTT!', V(-0.3, 1.6, 1.6), { size: 0.5, fill: '#ffffff', fill2: '#8fc7dc', life: 0.7 }); } },
    { t: 2.08, f: () => { S.g.visible = true; B.visible = true; g.sfx.jet(false); g.sfx.silence(0.25); lines(g, 0); g.useTool('none'); g.hero.p.set(-1.6, Y, 0); g.hero.yaw = 0.5; r.anim.speed = 1; r.anim.play(C.cannonAim, 0); r.setFace({ BRW_Angry: 1, MTH_Fun: 1 }, true); sh.visible = true; cap('Nhìn từ đây, nhà mình bừa thật.', 'From up here, the flat really is a mess.'); } },
    { t: 3.66, f: () => { hud.set({ caption: '' }); g.sfx.whistle(1); g.sfx.rise(1.4); r.anim.play(C.sweep1, 0.05, 0.35); lines(g, 0.5); g.typo.say('XOẸTTTT!', V(1.5, Y + 3, -3), { size: 1.5, life: 1.4, fill: '#ffc928', fill2: '#ff7a2a' }); } },
    { t: 4.55, f: () => { g.sfx.slam(); g.cam.shake(0.8); const p = V(2.4, Y - 0.4, -8.4); g.vfx.add({ t: FX.RING, p, s: 7, life: 0.8, c: '#fff3c4' }); g.vfx.puff(p, 20, 6, 1.1, '#f3e7d6', 1, 1.1); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28; g.vfx.add({ t: FX.STREAK, p, v: V(Math.cos(a) * 16, Math.sin(a) * 16, 6), s: 0.4, life: 0.5, c: i % 2 ? '#ffffff' : '#ffc928', drag: 1 }); } } },
    { t: 5.42, f: () => { S.g.visible = false; sh.visible = false; g.hero.p.set(M.x, -9, M.z); g.sfx.whistle(0.7); lines(g, 0.7); g.typo.say('RÀOOOO!', V(-1.5, 2.4, 1.4), { size: 0.95, fill: '#ffc928', fill2: '#ff5a2c', life: 1 }); for (const it of g.field.items) if (it.st === 'rest') { it.st = 'pull'; } } },
    { t: 6.56, f: () => { g.beat(() => { sweep(); done = true; B.visible = false; g.hero.p.copy(M); g.hero.yaw = 0.1; g.useTool('broom'); r.anim.play(C.slam, 0); r.anim.t = 0.3; r.setFace({ BRW_Angry: 1 }, true); g.sfx.boom(); g.stage.post.impact(flash3, 0.5); g.cam.shake(1); lines(g, 0.3); g.vfx.ground(M, 5, '#fff0cf', 0.7); g.vfx.puff(M, 14, 1.6, 0.35); g.typo.say(say('SẠCH CẢ VŨ TRỤ!', 'UNIVERSE CLEAN!'), V(-0.8, 2.15, 1.0), { size: 0.5, fill: '#fff3a8', fill2: '#ffb000', yaw: 0, life: 1.8, front: true }); }, 0.12, 0.12); } },
    { t: 7.25, f: () => { lines(g, 0); sh.visible = true; g.sfx.ding(); r.anim.play(C.thumbs, 0.12); r.setFace({ MTH_Fun: 1, BRW_Angry: 0.4 }, true); g.vfx.glints(V(-0.9, 1.3, 1.4), 9, 1.2, 0.26); } }, { t: 8.55, must: true, f: sweep },
  ];
  const s = new Seq(E, shots, cues, (t, dt) => {
    letter(g, t, E); const h = g.hero; if (t < 1.35) { B.visible = false; if (dt > 0) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; g.vfx.add({ t: FX.STREAK, p: _a.set(M.x + Math.cos(a) * 0.8, 0.1, M.z + Math.sin(a) * 0.8), v: _b.set(0, 6, 0), s: 0.17, life: 0.4, c: i ? '#fff3a8' : '#ffb52e' }); } } else if (t < 2.08) { h.p.y = 14 * ((t - 1.35) / 0.73) ** 2; if (dt > 0) g.vfx.puff(_a.set(M.x, h.p.y * 0.8, M.z), 2, 0.4, 0.3); }
    if (t >= 2.08 && t < 5.42) { S.earth.rotation.y = t * 0.12; h.p.y = Y + Math.sin(t * 2) * 0.05; if (t < 3.7) { B.scale.setScalar(4.6); B.position.set(-1.1, Y + 1.5, -0.6); B.rotation.set(0, 0.2, -0.75 + Math.sin(t * 2) * 0.03); } else { const q = sm(t, 3.8, 4.9); B.scale.setScalar(11); B.position.set(-4 + q * 9, Y + 6.5, -7.4); B.rotation.set(0.12, 0, Math.PI - 0.85 + q * 1.9); if (dt > 0 && q > 0.1 && q < 0.95) for (let i = 0; i < 3; i++) g.vfx.scraps(_a.set(-2 + q * 9 + Math.random() * 2, Y - 2 + Math.random() * 3, -8), 1, ['#fdf6e6', '#e2392f', '#f0b020', '#8fd0e6'], 9); } }
    if (t >= 5.42 && !done) { const q = clamp((t - 5.42) / 1.12, 0, 1), x = -11 + q * 22; B.visible = true; B.scale.setScalar(5.6); B.position.set(x - 0.8, 4.7, 0.3); B.rotation.set(0, Math.PI / 2, 0); B.rotation.set(0, 0, Math.PI - 0.22 + Math.sin(q * 9) * 0.12); for (const it of g.field.items) if (it.st === 'pull' && it.p.x < x + 0.8) { it.p.x = x + 0.8 + it.k * 1.4; it.p.y = Math.abs(Math.sin(t * 14 + it.k * 9)) * (0.4 + it.k * 1.4); it.q.setFromAxisAngle(it.ax, t * 12); } for (const st of g.field.stains) if (st.p.x < x) st.dead = true; if (dt > 0) for (let i = 0; i < 4; i++) g.vfx.add({ t: FX.PUFF, p: _a.set(x + 0.9, 0.2, -4 + Math.random() * 8), v: _b.set(4, 1.5, 0), s: 0.35, grow: 0.7, life: 0.5, c: '#f3e7d6' }); }
    if (sh.visible) { h.sync(); wearShades(g); } if (t > 2.1 && t < 5.4) u.uBloom.value = 1;
  }, () => { sweep(); S.g.visible = B.visible = sh.visible = false; g.hero.p.y = 0; r.anim.speed = 1; g.sfx.jet(false); g.enemies.group.visible = true; hud.set({ caption: '' }); g.resume(sv.p, sv.y); });
  s.focus = M.clone(); return s;
}

