/** Isolated authored Mother scene donors. The base game owns triggers, choices, outcomes and saves. */
import * as THREE from 'three';
import type { Game } from './game';
import type { Shot } from './camera';
import * as C from './actors/clips';
import { flat, O, type Clip } from './actors/pose';
import { FX } from './render/vfx';
import { GLSL_LIB, LAYER, U } from './render/toon';
import { Builder, toonMesh } from './render/builder';
import { slipper } from './world/props';
import { Seq as BaseSeq, type Cue } from './cutscenes';
import { hud } from './store';

type P3 = [number, number, number];
type T2 = [string, string];
/** options: [text, outcome] where outcome 1 = fooled, 0 = suspicious, -1 = busted */
export interface Call { q: T2; o: [T2, 1 | 0 | -1][] }
export const CALLS: Call[] = [
  { q: ['Con đang làm gì đó?', 'What are you doing?'], o: [[['Dạ con đang học bài', 'Studying, Mum'], 1], [['Dạ… thở', 'Uh… breathing'], 0], [['Đang leo rank mẹ ơi', 'Ranked match, Mum'], -1]] },
  { q: ['Sao ồn vậy con?', 'What is that noise?'], o: [[['Hàng xóm khoan tường ạ', 'Neighbours drilling'], 1], [['Con đang hát', "I'm singing"], 0], [['Con đánh nhau với cục bụi', 'Fighting a dust ball'], -1]] },
  { q: ['Nồi cơm cắm chưa?', 'Did you start the rice?'], o: [[['Cắm rồi, thơm lắm mẹ', 'Yes, smells great'], 1], [['Nồi cơm nào ạ?', 'What rice?'], 0], [['Con cắm sạc điện thoại', 'I plugged in my phone'], -1]] },
  { q: ['Áo quần rút vô chưa?', 'Did you bring in the laundry?'], o: [[['Con gấp gọn rồi ạ', 'All folded, Mum'], 1], [['Trời có mưa đâu mẹ', "It isn't even raining"], 0], [['Nó tự bay vô rồi', 'It flew in by itself'], -1]] },
  { q: ['Mẹ nghe tiếng bát vỡ?', 'Was that a plate breaking?'], o: [[['Phim ma đó mẹ', 'Just a horror film'], 1], [['Bát nhựa mà mẹ', 'They are plastic, relax'], 0], [['Còn đúng một cái thôi', 'One survived though'], -1]] },
  { q: ['Dép tổ ong của mẹ đâu?', 'Where is my slipper?'], o: [[['Con cất trên kệ rồi', 'Safe on the shelf'], 1], [['Mẹ đang mang mà?', "Aren't you wearing it?"], 0], [['Con đang dùng làm vũ khí', 'I am using it as a weapon'], -1]] },
  { q: ['Mẹ về tới đầu hẻm rồi nha', "I'm at the end of the alley"], o: [[['Mẹ mua giúp con ly chè!', 'Get me some dessert!'], 1], [['Dạ… từ từ thôi mẹ', 'Take your time…'], 0], [['Khoan! Đừng về!', 'Wait! Do NOT come home!'], -1]] },
  { q: ['Cô giáo mới gọi cho mẹ', 'Your teacher just called me'], o: [[['Cô khen con đó mẹ', 'To praise me, right?'], 1], [['Cô nào ạ?', 'Which teacher?'], 0], [['Cô nói gì cũng xạo', 'Whatever she said is a lie'], -1]] },
];
export const CALL_END: Record<string, T2> = {
  1: ['Ừ, ngoan. Mẹ ghé chợ thêm chút nha.', "Good kid. I'll stop by the market then."],
  0: ['…Ừ. Mẹ nghi lắm à nha.', '…Hmm. I am suspicious.'],
  '-1': ['MẸ VỀ LIỀN!!!', 'I AM COMING HOME NOW!!!'],
};

export interface MotherCallUi { i:number; order:number[]; picked:number; left:number }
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
/** close-ups follow the real head bone: a crouch must not leave the lens staring at hair */
interface FaceShot extends Shot { face: { x: number; z: number; r0: number; r1: number } }
const faceShot = (_p: THREE.Vector3, yaw: number, t: number, d: number, a = 0, r0 = 1.25, r1 = 1, f: [number, number] = [36, 30]): FaceShot => ({ t, d, p: [[0, 0, 0], [0, 0, 0]], l: [[0, 0, 0], [0, 0, 0]], f, e: 'out', face: { x: Math.sin(yaw + a), z: Math.cos(yaw + a), r0: r0 * 1.12, r1: r1 * 1.12 } });
const _h = V(); let hy = -1;
const track = (g: Game, shots: Shot[], t: number, dt: number) => { let k = 0; shots.forEach((x, i) => { if (x.t <= t) k = i; }); const s = shots[k] as FaceShot; if (!s.face) { hy = -1; return; } g.stage.hero.bonePos('head', _h); if (hy < 0) hy = _h.y; hy += (_h.y - hy) * Math.min(1, dt * 7); const y = hy + 0.045, F = s.face; s.l = [[_h.x, y, _h.z], [_h.x, y, _h.z]]; s.p = [[_h.x + F.x * F.r0, y + 0.03, _h.z + F.z * F.r0], [_h.x + F.x * F.r1, y + 0.05, _h.z + F.z * F.r1]]; };


const bars = (g: Game, t: number, d: number) => { g.stage.post.u.uLetter.value = 0.095 * Math.min(sm(t, 0, 0.2), 1 - sm(t, d - 0.22, d)); };
export const phone: Clip = { dur: 1.6, loop: true, fn: (() => { const a = flat({ hp: [0.03, -0.05, 0], hr: [0, 6, 2], sp: [6, -4, 3], hd: [4, 6, -10], fl: [0.06, 0, 0.06, 0, 14], fr: [-0.07, 0, -0.03, 0, -26], rh: [-0.15, 0.24, 0.13, 0, 0], re: [-0.85, -0.5, 0.2], lh: [0.3, 0.02, 0.3, 0, 0], le: [0.8, -0.6, -0.1], w: [0, -2, 0, 0, 1, 0, 0], cu: [0.15, 0.85] }); return (t, o) => { o.set(a); const s = Math.sin((t / 1.6) * 6.283 * 2); o[O.lh] += s * 0.1; o[O.lh + 1] += Math.cos((t / 1.6) * 6.283 * 4) * 0.03; o[O.hp + 1] += Math.abs(s) * -0.02; o[O.hd] += s * 3; }; })() };
const handset = lazy(() => { const b = new Builder(); b.box(0.085, 0.17, 0.016, '#e3262e', { r: 0.007 }); b.box(0.074, 0.15, 0.006, '#2b2740', { z: 0.01, line: 0.3 }); b.box(0.026, 0.026, 0.006, '#2b2740', { x: -0.02, y: 0.056, z: -0.01, line: 0.4 }); return toonMesh(b.build(), { layer: 2, outline: 2 }); });
export const hangUp = () => { handset().visible = false; };
export function callSeq(g: Game, voice: (anger: number) => void): BaseSeq {
  const h = g.hero, r = g.stage.hero, P = h.p.clone(); h.yaw = 0.15; g.useTool('none'); r.anim.play(phone, 0.12); r.setFace({ EYE_Surprised: 0.7, BRW_Sorrow: 1, MTH_I: 0.8 }, true); const at = (x: number, y: number, z: number): P3 => [P.x + x, y, P.z + z];
  const shots: Shot[] = [{ t: 0, d: 0.6, p: [at(1.4, 1.2, 3.1), at(1.0, 1.42, 2.4)], l: [at(0.4, 1.3, 0), at(0.42, 1.38, 0)], f: [44, 36], r: [0.1, 0.02], e: 'out' }, { t: 0.6, d: 9, p: [at(1.0, 1.42, 2.4), at(0.55, 1.5, 1.9)], l: [at(0.42, 1.38, 0), at(0.3, 1.42, 0)], f: [36, 30], e: 'lin' }];
  const ph = handset(); r.root.add(ph); ph.visible = true;
  let drip = 0; const s = new BaseSeq(999, shots, [{ t: 0.02, f: () => { g.sfx.buzz(); g.cam.shake(0.4); g.typo.say('RENGGG!', V(P.x - 0.1, 2.15, P.z + 0.3), { size: 0.4, fill: '#ffffff', fill2: '#ffc928', life: 0.7 }); } }, { t: 0.7, f: () => voice(0.35) }], (t, dt) => { ph.position.copy(r.palmR).add(_a.set(0.035, 0.035, 0.01)); ph.rotation.set(-0.25, -1.1, 0.12); g.stage.post.u.uDof.value.set(2.1, 0.75); bars(g, t, 999); drip -= dt; if (drip <= 0 && t > 0.6) { drip = 0.45; g.vfx.add({ t: FX.DROP, p: V(P.x + (Math.random() < 0.5 ? 0.13 : -0.13), 1.66, P.z + 0.1), v: V(0, -0.8, 0), s: 0.028, life: 0.6, c: '#aee9ff' }); } }, () => undefined, false);
  s.focus = P; return s;
}

const vault = lazy(() => { const geo = slipper(true); return Array.from({ length: 16 }, () => { const m = toonMesh(geo, { layer: LAYER.DYNAMIC, outline: 2 }); m.visible = false; return m; }); });
/** a cel-shaded Earth and a star shell, parked 60 m above the living room */
const space = lazy(() => {
  const g = new THREE.Group(); g.position.set(0, 60, 0); const vs = 'varying vec3 vN,vP; varying float vZ; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vZ=-p.z; gl_Position=projectionMatrix*p; }', head = `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec3 vN,vP; varying float vZ; uniform float uTime; ${GLSL_LIB} float f3(vec3 p){ return fbm(p.xy*1.1+p.z*.7)*.5+fbm(p.yz*1.1-p.x*.6+7.)*.5; }`;
  const mk = (fs: string, side: THREE.Side = THREE.FrontSide) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side, uniforms: { uTime: U.uTime }, vertexShader: vs, fragmentShader: head + fs });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(6, 64, 40), mk('void main(){ vec3 n=normalize(vN); vec3 q=normalize(vP); float h=f3(q*2.3+3.); float l=dot(n,normalize(vec3(-.55,.55,.62))); vec3 c=h>.505?mix(vec3(.36,.66,.30),vec3(.86,.74,.38),step(.57,h)):mix(vec3(.10,.38,.62),vec3(.16,.52,.74),step(.46,h)); c=mix(c,vec3(.05,.04,.08),1.-smoothstep(.0,.006,abs(h-.505))); float cl=f3(q*3.4+vec3(uTime*.05,9.,2.)); c=mix(c,vec3(1.05,1.02,.96),step(.56,cl)); c=mix(c*vec3(.34,.28,.58),c,smoothstep(.02,.07,l)); float r=1.-max(n.z,0.); c=mix(c,vec3(.55,.85,1.3),smoothstep(.62,.68,r)*step(.02,l)); c=mix(c,vec3(.05,.04,.08),smoothstep(.90,.92,r)); oC=vec4(c,vZ); oI=vec4(0.); }'));
  earth.position.set(2.6, -1.4, -15); const sky = new THREE.Mesh(new THREE.SphereGeometry(42, 40, 24), mk('void main(){ vec3 q=normalize(vP); vec2 u=vec2(atan(q.z,q.x),asin(q.y)); vec3 c=mix(vec3(.045,.03,.10),vec3(.22,.08,.34),smoothstep(.42,.72,f3(q*2.4+vec3(4.,1.,uTime*.02)))); c=mix(c,vec3(.55,.16,.44),smoothstep(.60,.64,f3(q*4.+11.))*.45); for(int i=0;i<2;i++){ float s=i==0?46.:90.; vec2 g=floor(u*s); vec2 f=fract(u*s)-.5; float h=h21(g+float(i)*17.); float d=pow(abs(f.x),.55)+pow(abs(f.y),.55); c=mix(c,vec3(1.3,1.2,1.0),step(.965,h)*step(d,.42+.28*fract(h*91.))); } oC=vec4(c,vZ); oI=vec4(0.); }', THREE.BackSide));
  g.add(earth, sky); g.visible = false; return { g, earth };
});

const headAt = (g: Game) => g.stage.hero.bonePos('head', V());
const HP = V(-0.7, 0, 1.4), D = V(1.65, 0, -4.4);
function momStage(g: Game) {
  hy = -1; const h = g.hero, r = g.stage.hero, m = g.stage.mom, apt = g.stage.apt; h.p.copy(HP); h.yaw = Math.atan2(D.x - HP.x, D.z - HP.z); g.enemies.clear(); g.vfx.clear(); g.typo.clear(); g.resetPost(); g.useTool('none'); r.anim.play(C.startled, 0); r.anim.t = 0.5; r.setFace({ EYE_Surprised: 0.7, BRW_Sorrow: 1, MTH_I: 1 }, true); g.momSlipper.visible = false;
  m.root.visible = false; m.root.position.copy(D); m.root.rotation.set(0, 0, 0); m.root.scale.setScalar(1.06); m.anim.play(C.momStand, 0); m.setFace({ BRW_Angry: 1, EYE_Angry: 0.6 }, true); m.silhouette(1, '#ffcf7a'); m.drawings = 0;
  const door = (v: number) => { if (apt.setDoor(v)) g.stage.shadows.staticDirty = true; }, eyes = (c: string, k: number) => { for (const n of ['iris', 'white', 'hilite']) { const q = m.parts[n]?.material as THREE.ShaderMaterial | undefined; if (q) { q.uniforms.uSil.value = k > 0 ? 0 : (m.parts.face.material as THREE.ShaderMaterial).uniforms.uSil.value; q.uniforms.uEmis.value = k; (q.uniforms.uColor.value as THREE.Color).set(c); } } };
  const slamIn = () => { g.focus(V(1.6, 1.2, -4.4)); g.beat(() => { m.root.visible = true; door(1); g.sfx.door(); g.cam.shake(1); g.stage.post.impact(flash3, 0.5); g.typo.say('RẦM!!!', V(1.0, 2.2, -2.9), { size: 0.95, fill: '#ff6a3c', fill2: '#d8281f', yaw: 0.12, life: 1.1 }); g.vfx.puff(V(1.65, 0.1, -4.0), 16, 1.7, 0.36, '#ffe9c8', 0.6, 0.9); lines(g, 0.35, '#ffe0a0'); }, 0.1, 0.1); };
  const puffy = () => { r.parts.extra.visible = true; for (const n of ['iris', 'hilite', 'white', 'line', 'lash']) if (r.parts[n]) r.parts[n].visible = false; };
  const smack = (word: string) => { g.focus(V(-0.7, 1.4, 1.5)); g.beat(() => { g.sfx.smack(); g.stage.post.impact([{ mode: 3, frames: 1 }, { mode: 2, frames: 1 }, { mode: 4, frames: 1 }, { mode: 1, frames: 1 }], 0.5); g.cam.shake(1); r.anim.play(C.blown, 0); puffy(); g.typo.say(word, V(-0.5, 2.0, 1.9), { size: 1.0, fill: '#ff4a2e', fill2: '#a81a12', yaw: -0.12, life: 1, front: true }); g.vfx.add({ t: FX.STAR, p: V(-0.7, 1.4, 1.5), s: 1.6, grow: 2, life: 0.35, c: '#ff8a5a' }); g.vfx.puff(V(-0.7, 1.2, 1.5), 14, 1.6, 0.34); }, 0.1, 0.15); };
  const tableau = () => { door(1); m.root.visible = true; lines(g, 0); m.silhouette(0); eyes('#ffffff', 0); m.root.position.set(0.35, 0, 0.75); m.root.rotation.y = -0.5; m.anim.play(C.momHip, 0); m.setFace({ BRW_Angry: 1, MTH_Angry: 0.8 }, true); g.momSlipper.visible = false; h.p.set(-0.75, 0, 1.45); h.yaw = 0.75; h.sync(); r.anim.play(C.kneel, 0); r.anim.t = 0.4; puffy(); r.setFace({ MTH_Sorrow: 1, BRW_Sorrow: 1 }, true); hud.set({ caption: '' }); };
  const fly = (t: number, t0: number, dt: number) => { if (t > t0 && t < t0 + 0.86) { const k = clamp((t - t0 - 0.05) / 0.7, 0, 1); h.p.set(HP.x - 2.2 * k, Math.sin(k * Math.PI * 0.95) * 0.75, HP.z + 1.1 * k); h.yaw += dt * 6; } };
  return { h, r, m, door, eyes, slamIn, smack, tableau, fly };
}
const TAB = (t: number): Shot => ({ t, d: 2.2, p: [[-0.35, 0.92, 4.35], [-0.25, 0.98, 4.05]], l: [[-0.5, 0.92, 1.3], [-0.45, 0.95, 1.3]], f: [40, 36], e: 'out' });

/** Vương Dép Bảo Khố: fourteen generations of slippers, all at once */
export function momGate(g: Game, left: number, done = () => g.result(false, left)): BaseSeq {
  const { h, r, m, eyes, slamIn, smack, tableau, fly } = momStage(g), VT = vault(); VT.forEach((s) => { if (!s.parent) g.stage.scene.add(s); s.visible = false; });
  const slot = VT.map((_, i) => { const row = i < 7 ? 0 : 1, n = row ? 9 : 7, k = row ? i - 7 : i, a = (k / (n - 1) - 0.5) * (row ? 2.5 : 2.1); return V(D.x - 0.6 + Math.sin(a) * (row ? 2.9 : 2.0), 1.25 + Math.cos(a) * (row ? 1.6 : 0.95), D.z + 0.9 + row * -0.15); }), stick = VT.map((_, i) => { const a = i * 2.4, q = 0.7 + (i % 4) * 0.35; return V(HP.x + Math.cos(a) * q, 0.12, HP.z + Math.sin(a) * q * 0.8); });
  const E = 11.8, L0 = 7.2, shots: Shot[] = [
    { t: 0, d: 1.35, p: [[0.6, 0.35, -0.2], [0.8, 0.45, -0.8]], l: [[1.6, 1.15, -4.4], [1.62, 1.25, -4.4]], f: [42, 38], r: [-0.06, 0], e: 'lin' }, { t: 1.35, d: 1.75, p: [[1.75, 1.5, -2.9], [1.72, 1.52, -3.15]], l: [[1.65, 1.5, -4.4], [1.65, 1.5, -4.4]], f: [32, 25], e: 'out' },
    { t: 3.1, d: 2.9, p: [[0.9, 0.7, -0.6], [0.5, 0.95, 0.9]], l: [[1.1, 1.45, -4], [1.05, 1.4, -4]], f: [58, 60], r: [0.05, -0.03], e: 'io' }, { ...faceShot(HP, h.yaw, 6.0, 1.15, 0.1, 1.15, 0.85, [34, 27]) }, { t: L0 - 0.05, d: 1.15, p: [[-2.6, 1.9, 4.6], [-2.2, 1.7, 4.2]], l: [[0.3, 1.2, -1.6], [-0.5, 1.0, 0.9]], f: [52, 44], r: [-0.1, 0.06], e: 'out', shake: 0.4 }, { t: 8.4, d: 1.0, p: [[1.7, 1.0, 2.6], [1.9, 1.05, 2.7]], l: [[-0.9, 1.0, 1.7], [-2.2, 0.9, 2.3]], f: [46, 54], e: 'out' }, TAB(9.4)];
  const cues: Cue[] = [
    { t: 0.05, f: slamIn }, { t: 1.4, f: () => { lines(g, 0); m.silhouette(0.0); m.setFace({ BRW_Angry: 1, EYE_Angry: 1 }, true); eyes('#ff5a3c', 1.5); g.sfx.ding(); cap('“Con nghĩ mẹ chỉ có MỘT đôi dép thôi sao?”', '“You thought I owned only ONE pair of slippers?”'); } },
    { t: 3.1, f: () => { hud.set({ caption: '' }); m.anim.play(C.crossed, 0.1); m.anim.t = 0.52; g.banner(say('VƯƠNG DÉP BẢO KHỐ', 'VAULT OF SLIPPERS'), say('Gia truyền mười bốn đời', 'Fourteen generations of footwear'), 'mom'); g.sfx.choir(2.6); g.sfx.rise(2); (g.stage.post.u.uMood.value as THREE.Vector4).set(1.1, 0.8, 0.5, 0.5); } },
    ...VT.map((s, i) => ({ t: 3.3 + i * 0.11, f: () => { s.visible = true; g.vfx.add({ t: FX.RING, p: slot[i], s: 0.55, life: 0.9, c: '#ffd84a' }); g.vfx.add({ t: FX.GLINT, p: slot[i], s: 0.22, life: 0.5, c: '#fff3c4' }); g.sfx.coin(i % 10); g.cam.shake(0.16); } })),
    { t: 6.0, f: () => { r.setFace({ EYE_Surprised: 1, BRW_Sorrow: 1, MTH_O: 0.6 }, true); cap('Mẹ ơi con giải thích được mà…', 'Mum, I can explain…'); g.vfx.add({ t: FX.DROP, p: headAt(g).add(V(0.1, 0.12, -0.1)), v: V(0, -0.4, 0), s: 0.03, life: 0.9, c: '#aee9ff' }); g.sfx.bubble(); } },
    { t: L0 - 0.05, f: () => { hud.set({ caption: '' }); lines(g, 0.7, '#e3262e'); g.sfx.whistle(1); g.sfx.swish(1); } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: L0 + 0.35 + i * 0.12, f: () => { g.sfx.slap(0, 1); g.sfx.hit('plastic', 5); g.cam.shake(0.7); g.vfx.impact(V(HP.x + (i % 3 - 1) * 0.5, 0.6 + (i % 2) * 0.7, HP.z), V(-0.4, 0, 1), 0.9, '#ff8a5a'); g.typo.say(['BỐP!', 'CHÁT!', 'BẸP!'][i % 3], V(HP.x + (i % 3 - 1) * 1.1, 1.2 + (i % 2) * 0.8, HP.z + 0.4), { size: 0.4, fill: '#ff6a3c', fill2: '#d8281f', life: 0.5 }); } })), { t: 8.35, f: () => smack('CHÁT x16!!!') }, { t: 9.2, f: () => { g.sfx.thud(); g.sfx.slam(); } },
    { t: 9.4, must: true, f: () => { tableau(); VT.forEach((s, i) => { s.visible = true; s.position.copy(stick[i]); s.rotation.set(1.2 + (i % 3) * 0.2, i * 1.3, 0); s.scale.setScalar(1.25); }); } },
  ];
  const s = new BaseSeq(E, shots, cues, (t, dt) => { track(g, shots, t, dt); letter(g, t, E + 9, 0.1); if (t < 9.4) VT.forEach((x, i) => { if (!x.visible) return; const k = clamp((t - L0 - (i % 6) * 0.1) / 0.36, 0, 1), born = clamp((t - 3.3 - i * 0.11) / 0.3, 0, 1); if (k <= 0) { x.position.copy(slot[i]); x.position.z += born * 0.25 + Math.sin(t * 3 + i) * 0.03; x.rotation.set(1.15, Math.atan2(HP.x - slot[i].x, HP.z - slot[i].z), Math.sin(t * 2 + i) * 0.1); x.scale.setScalar(0.01 + 2.5 * born); if (dt > 0 && Math.random() < 0.04) g.vfx.add({ t: FX.RING, p: slot[i], s: 0.4, life: 0.6, c: '#ffd84a' }); } else { x.position.lerpVectors(slot[i], stick[i], k); x.position.y += Math.sin(k * Math.PI) * 0.4 + (1 - k) * 0.2; x.rotation.x = 1.15 + k * 0.2; x.scale.setScalar(2.5 - 1.2 * k); if (dt > 0 && k < 1) g.vfx.add({ t: FX.STREAK, p: x.position, v: _a.copy(stick[i]).sub(slot[i]).multiplyScalar(1.6), s: 0.18, life: 0.2, c: '#ffc928' }); } }); fly(t, 8.45, dt); }, () => { VT.forEach((x) => { x.visible = false; }); h.p.y = 0; h.sync(); r.drawings = 0; lines(g, 0); done(); VT.forEach((x) => (x.visible = true)); });
  s.focus = V(0.4, 0, -1); return s;
}

/** Dép Vệ Tinh: you can duck, but you cannot out-orbit */
export function momOrbit(g: Game, left: number, done = () => g.result(false, left)): BaseSeq {
  const { h, r, m, eyes, slamIn, smack, tableau, fly } = momStage(g), S = space(), sl = g.momSlipper; if (!S.g.parent) g.stage.scene.add(S.g); S.g.visible = false; const Y = 60, from = V(1.35, 1.6, -3.4), win = V(-6.5, 3.0, 4.2), W2 = V(-4.4, 2.6, -4.2), E = 12.4, HY = 0.35;
  const shots: Shot[] = [
    { t: 0, d: 1.3, p: [[0.6, 0.35, -0.2], [0.8, 0.45, -0.8]], l: [[1.6, 1.15, -4.4], [1.62, 1.25, -4.4]], f: [42, 38], r: [-0.06, 0], e: 'lin' }, { t: 1.3, d: 1.35, p: [[0.55, 0.45, -1.4], [0.75, 0.5, -1.8]], l: [[1.65, 1.35, -4.2], [1.65, 1.5, -4.2]], f: [44, 40], r: [0.14, 0.06], e: 'out', shake: 0.15 }, { t: 2.65, d: 0.75, p: [[2.4, 1.5, 3.4], [2.2, 1.4, 3.2]], l: [[0.3, 1.2, -1.6], [-1.2, 1.2, 1.4]], f: [50, 46], r: [-0.08, 0.05], e: 'lin' },
    { ...faceShot(V(HP.x, 0, HP.z), HY, 3.4, 1.7, 0.1, 1.9, 1.45, [38, 34]) }, { t: 5.1, d: 2.6, p: [[-2.4, Y + 1.2, 5.2], [1.2, Y + 1.6, 4.6]], l: [[1.2, Y + 0.2, -9], [2.6, Y - 0.6, -13]], f: [50, 46], r: [0.1, -0.08], e: 'io' }, { t: 7.7, d: 1.5, p: [[0.0, 1.35, 3.7], [-0.15, 1.4, 3.4]], l: [[-1.0, 1.35, 0.6], [-0.95, 1.38, 0.8]], f: [42, 38], e: 'out' }, { t: 9.15, d: 0.95, p: [[1.7, 1.0, 2.6], [1.9, 1.05, 2.7]], l: [[-0.9, 1.0, 1.7], [-2.2, 0.9, 2.3]], f: [46, 54], e: 'out' }, TAB(10.1)];
  const cues: Cue[] = [
    { t: 0.05, f: slamIn }, { t: 1.3, f: () => { m.silhouette(0); eyes('#ff5a3c', 1.4); m.anim.play(C.momThrow, 0); m.setFace({ BRW_Angry: 1, EYE_Angry: 1, MTH_A: 1 }, true); sl.visible = true; g.sfx.rise(1.2); lines(g, 0.5, '#e3262e'); } },
    { t: 2.65, f: () => { g.sfx.swish(1); g.sfx.whistle(0.9); lines(g, 0.6); r.anim.play(C.slide, 0.03); r.anim.speed = 0.5; g.typo.say(say('NÉ!', 'DODGED!'), V(HP.x + 0.5, 1.7, HP.z + 0.3), { size: 0.6, fill: '#ffffff', fill2: '#b9a4ff', life: 0.7 }); } },
    { t: 3.4, f: () => { r.anim.speed = 1; sl.visible = false; h.yaw = HY; lines(g, 0); r.anim.play(C.proud, 0); r.setFace({ EYE_Joy: 1, MTH_Joy: 1 }, true); cap('Haha! Hụt rồi mẹ ơi!', 'Haha! You missed!'); g.sfx.ding(); } },
    { t: 5.08, f: () => { S.g.visible = true; sl.visible = true; m.root.visible = false; hud.set({ caption: '' }); g.banner(say('DÉP VỆ TINH', 'ORBITAL SLIPPER'), say('Quỹ đạo tầm thấp · Không ai thoát', 'Low Earth orbit · Nobody escapes'), 'mom'); g.sfx.silence(0.2); g.sfx.choir(2.2); } },
    { t: 6.9, f: () => { g.sfx.rise(0.8); cap('Tốc độ: 28.000 km/h. Độ chính xác: tình mẫu tử.', 'Speed: 28,000 km/h. Guidance: a mother’s love.'); } },
    { t: 7.66, f: () => { S.g.visible = false; m.root.visible = true; hud.set({ caption: '' }); r.anim.play(C.thumbs, 0); r.setFace({ EYE_Joy: 1, MTH_Fun: 1 }, true); g.sfx.whistle(1.5); cap('Mẹ yếu nghề quá…', 'Losing your touch…'); } }, { t: 8.75, f: () => { hud.set({ caption: '' }); r.setFace({ EYE_Surprised: 1, BRW_Surprised: 1, MTH_O: 1 }, true); g.typo.say('?', headAt(g).add(V(0.25, 0.35, 0.1)), { size: 0.25, fill: '#ffffff', fill2: '#ffc928', yaw: 0, life: 0.5 }); g.sfx.duck(0, 0.4, 0.6); } },
    { t: 9.1, f: () => { sl.visible = false; smack('CHÁTTT!!!'); } }, { t: 9.95, f: () => { g.sfx.thud(); g.sfx.slam(); } }, { t: 10.1, must: true, f: tableau },
  ];
  const s = new BaseSeq(E, shots, cues, (t, dt) => {
    track(g, shots, t, dt); letter(g, t, E + 9, 0.1); if (t < 2.62 && t > 1.3) { const q = m.bonePos('haR', V()); sl.position.copy(q); sl.position.y += 0.05; sl.rotation.set(-0.8, 0, 0); sl.scale.setScalar(1.2); } else if (t < 3.4 && t >= 2.62) { const k = clamp((t - 2.62) / 0.7, 0, 1); sl.position.lerpVectors(from, win, k); sl.rotation.set(t * 24, 0.4, 0); sl.scale.setScalar(1.5); if (dt > 0) g.vfx.add({ t: FX.STREAK, p: sl.position, v: _a.copy(win).sub(from), s: 0.25, life: 0.25, c: '#ff6a3c' }); }
    if (t >= 5.08 && t < 7.66) { const q = (t - 5.08) / 2.58, a = -2.3 + q * 5.0, R = 8.2, c = S.earth.position; sl.position.set(c.x + Math.sin(a) * R, Y + c.y + 1.2 + Math.cos(a) * 1.6, c.z + Math.cos(a) * R); sl.scale.setScalar(5.5); sl.rotation.set(t * 5, a, t * 3); S.earth.rotation.y = t * 0.15; if (dt > 0) { g.vfx.add({ t: FX.STREAK, p: sl.position, v: _a.set(Math.cos(a) * 14, 0, -Math.sin(a) * 14), s: 0.7, life: 0.5, c: '#ff8a3c' }); g.vfx.add({ t: FX.PUFF, p: sl.position, s: 0.4, grow: 0.6, life: 0.7, c: '#ffd9b0' }); } }
    if (t >= 7.66 && t < 9.1) { const k = clamp((t - 7.75) / 1.35, 0, 1), e = k * k * k; sl.position.lerpVectors(W2, _a.set(HP.x - 0.1, 1.55, HP.z - 0.2), e); sl.scale.setScalar(0.5 + e * 1.9); sl.rotation.set(t * 22, 0.3, 0); if (dt > 0) g.vfx.add({ t: FX.STREAK, p: sl.position, v: _b.set(3, -1, 5), s: 0.15 + e * 0.15, life: 0.25, c: '#ff7a3c' }); } fly(t, 9.2, dt);
  }, () => { S.g.visible = false; sl.visible = false; r.anim.speed = 1; h.p.y = 0; h.sync(); r.drawings = 0; lines(g, 0); done(); });
  s.focus = V(0.2, 0, -0.6); return s;
}

/** Run on title/start/interrupt. Vault slippers deliberately remain only in their results tableau. */
export function hideMotherExtras(g: Game) { hangUp(); vault().forEach(x => { x.visible=false; }); space().g.visible=false; if (g.momSlipper) g.momSlipper.visible=false; }
