/** Donor (1): Slipper Vault camera, 40 modeled prop instances, portals, impact, and final gag. */
import * as THREE from 'three';
import type { Game } from './game';
import type { Shot } from './camera';
import * as C from './actors/clips';
import { EASE } from './actors/pose';
import { FX } from './render/vfx';
import { applyBlend, makeOutline, makeToon, U } from './render/toon';
import { slipper } from './world/props';
import { Seq, type Cue } from './cutscenes';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, _a = V(), _b = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _e = new THREE.Euler();
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const bars = (g: Game, t: number, d: number) => { g.stage.post.u.uLetter.value = 0.095 * Math.min(sm(t, 0, 0.2), 1 - sm(t, d - 0.22, d)); };
const speed = (g: Game, v: number, c = '#ffffff') => { g.stage.post.u.uSpeed.value = v; (g.stage.post.u.uSpeedCol.value as THREE.Color).set(c); };
const flashes = (g: Game, modes: (1 | 2 | 3 | 4)[], thr = 0.5) => g.stage.post.impact(modes.map((mode) => ({ mode, frames: 1 })), thr);

/* ================================================================ 4. THE SLIPPER VAULT */
const N = 40;
const vault = lazy(() => {
  const geo = slipper(true, '#f4e7bb', 1), m = new THREE.InstancedMesh(geo, makeToon({ vertexColors: true, mask: true, emissive: 0.12 }), N), h = new THREE.InstancedMesh(geo, makeOutline(2.2, true), N); h.instanceMatrix = m.instanceMatrix;
  const pm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec2 vQ; varying float vI; void main(){ vQ=uv*2.-1.; vI=float(gl_InstanceID); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vQ; varying float vI; uniform float uTime; void main(){ float r=length(vQ); if(r>1.) discard; float w=sin(r*19.-uTime*9.+vI*2.1)*.5+.5; vec3 c=mix(vec3(.10,.05,.17),vec3(.36,.17,.30),step(.62,w)); c=mix(c,mix(vec3(1.,.58,.12),vec3(1.35,1.15,.62),step(.5,w)),smoothstep(.62,.66,r)); c=mix(c,vec3(.05,.04,.08),smoothstep(.90,.93,r)); oC=vec4(c,smoothstep(1.,.97,r)*.94); oI=vec4(0.); }' }); applyBlend(pm);
  const p = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), pm, N); p.renderOrder = 12; const one = new THREE.Mesh(geo, m.material as THREE.Material); one.add(new THREE.Mesh(geo, h.material as THREE.Material)); for (const x of [m, h, p, one]) x.frustumCulled = false; const grp = new THREE.Group(); grp.add(m, h, p); return { grp, m, h, p, one };
});
export function ultSlippers(g: Game): Seq {
  const h = g.hero, r = g.stage.hero, save = h.p.clone(), sy = h.yaw, M = V(-0.6, 0, 1.9), K = vault(), sc = g.stage.scene; h.p.copy(M); h.yaw = 0; g.useTool('none'); r.anim.play(C.summon, 0); r.setFace({ BRW_Angry: 1, EYE_Close: 1 }, true); r.drawings = 15; sc.add(K.grp, K.one); K.grp.visible = false; K.one.visible = false; K.one.scale.setScalar(1.7);
  const foes = g.enemies.list.filter((b) => b.st !== 'dead'), slot = Array.from({ length: N }, (_, i) => { const c = i % 10, w = Math.floor(i / 10); return { p: V(-5.0 + c * 0.98 + (w % 2) * 0.45, 0.95 + w * 0.56 + (Math.random() - 0.5) * 0.18, -1.0 - w * 0.35 - Math.random() * 0.3), t: 1.1 + (Math.abs(c - 4.5) * 0.09 + w * 0.12) + Math.random() * 0.06, go: 2.95 + i * 0.03, to: i < foes.length * 3 && foes.length ? foes[i % foes.length].p.clone().setY(0.2) : V(-6 + Math.random() * 12, 0.05, -2 + Math.random() * 5), hit: false }; });
  let done = false; const pay = () => { if (done) return; done = true; for (const b of foes) g.vaultHit(b, V(Math.random() - 0.5, 0, 0.6).normalize(), b.king ? 11 : 9); const its = g.field.items.filter((i) => i.st === 'rest'); let n = 0; for (const it of its) if (g.vaultRoll() < 0.45) { g.field.hitItem(it, V(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(), 6); n++; } g.credit(n); };
  const shots: Shot[] = [
    { t: 0, d: 1.02, p: [[-0.1, 0.6, 4.5], [-0.3, 0.75, 3.95]], l: [[-0.6, 1.2, 1.9], [-0.6, 1.36, 1.9]], f: [42, 33], r: [0.1, 0.05], e: 'out' },
    { t: 1.02, d: 1.85, p: [[-0.6, 0.75, 4.7], [-0.6, 1.1, 6.0]], l: [[-0.6, 1.4, 0.6], [-0.6, 1.42, 0]], f: [48, 50], e: 'out' },
    { t: 2.87, d: 1.5, p: [[-5.4, 1.0, 4.3], [-4.6, 1.5, 4.7]], l: [[0.2, 1.0, 0.2], [0.4, 0.6, 0.6]], f: [56, 50], r: [-0.12, 0.02], e: 'out', shake: 0.3 },
    { t: 4.37, d: 0.6, p: [[0, 1.5, 6.0], [0, 1.6, 6.5]], l: [[0, 0.8, 0], [0, 0.8, 0]], f: [54, 58], e: 'out' },
    { t: 4.97, d: 1.9, p: [[-0.2, 1.5, 3.9], [-0.38, 1.52, 3.55]], l: [[-0.6, 1.5, 1.9], [-0.6, 1.52, 1.9]], f: [40, 34], e: 'out' },
  ];
  const cues: Cue[] = [
    { t: 0.02, f: () => { g.banner(g.tr('KHO BÁU CỦA MẸ', "MUM'S TREASURY"), g.tr('Cấm thuật · Vạn Dép Tổ Ong', 'Forbidden art · Ten thousand slippers'), 'jutsu'); g.sfx.rise(1); g.sfx.lock(); } }, { t: 1.0, f: () => { K.grp.visible = true; r.setFace({ BRW_Angry: 1, EYE_Angry: 0.8, MTH_A: 0.7 }, true); g.sfx.choir(2.2); g.sfx.boom(); g.cam.shake(0.8); g.vfx.ground(M, 4, '#ffd23c', 0.8); speed(g, 0.25, '#ffe9a0'); g.stage.post.u.uFocus.value.set(0.5, 0.5); } },
    ...Array.from({ length: 10 }, (_, i) => ({ t: 1.15 + i * 0.11, f: () => g.sfx.coin(i + 4) })), { t: 2.72, f: () => { g.sfx.swish(1); g.sfx.mom(0.8); g.typo.say(g.tr('PHÓNG!', 'FIRE!'), V(-0.3, 2.35, 2.2), { size: 0.55, fill: '#fff6c9', fill2: '#ffc928', yaw: 0, life: 0.7 }); } }, { t: 2.9, f: () => { speed(g, 0.45); g.sfx.whistle(1.2); } },
    { t: 4.36, f: () => { g.focus(V(0, 0.8, 0)); g.beat(() => { pay(); g.sfx.smack(); g.cam.shake(1); flashes(g, [1, 2, 3, 2, 1]); g.vfx.ground(V(0, 0, 0.8), 7, '#ffe08a', 0.8); g.vfx.puff(V(0, 0.2, 0.8), 30, 5, 0.55, '#fff1d0', 1, 1); g.typo.say('CHÁT! CHÁT! CHÁT!', V(0, 1.9, 1.8), { size: 0.95, fill: '#fff6c9', fill2: '#ff9a3c', yaw: 0, roll: 0.07, life: 0.9, front: true }); }, 0.1, 0.14); } },
    { t: 4.97, f: () => { K.grp.visible = false; speed(g, 0); h.p.copy(M); r.anim.play(C.thumbs, 0); r.setFace({ EYE_Joy: 1, MTH_Fun: 1 }, true); g.sfx.ding(); } }, { t: 5.35, f: () => { K.one.visible = true; g.sfx.whistle(0.35); } },
    { t: 5.82, f: () => { g.sfx.hit('plastic', 7); g.cam.shake(0.5); g.hitstop = 0.08; r.anim.play(C.hurt, 0.02); r.setFace({ EYE_Close: 1, MTH_O: 1, BRW_Sorrow: 1 }, true); g.vfx.add({ t: FX.STAR, p: V(-0.6, 1.78, 2.05), s: 0.45, life: 0.25, c: '#ffc928' }); g.typo.say('BỐP.', V(-0.25, 1.98, 2.1), { size: 0.26, fill: '#ff6a3c', fill2: '#d8281f', yaw: 0, life: 0.9 }); } }, { t: 6.85, must: true, f: pay },
  ];
  const s = new Seq(6.9, shots, cues, (t, dt) => {
    bars(g, t, 6.9);
    if (K.grp.visible) { slot.forEach((o, i) => { const e = clamp((t - o.t) / 0.22, 0, 1), pop = e <= 0 ? 0 : EASE.back(e), k = clamp((t - o.go) / 0.3, 0, 1), out = sm(t, o.t + 0.12, o.t + 0.7), gone = k >= 1 ? 0.0001 : 1; _a.copy(o.p); _a.z += -0.25 + out * 0.6; if (k > 0) _a.lerp(o.to, k * k); _q.setFromEuler(_e.set(k > 0 ? 0.95 - k * 0.4 : 0.95 + Math.sin(t * 3 + i) * 0.06, 0, k * 6)); K.m.setMatrixAt(i, _m.compose(_a, _q, _s.setScalar(Math.max(0.0001, 2.35 * pop * gone)))); const pk = Math.max(0.0001, 0.42 * pop * (1 - sm(t, o.go, o.go + 0.25))); K.p.setMatrixAt(i, _m.compose(o.p, _q.identity(), _s.set(pk, pk, pk))); if (k > 0 && k < 1 && dt > 0) g.vfx.add({ t: FX.STREAK, p: _a, v: _b.copy(o.to).sub(o.p).multiplyScalar(1.5), s: 0.16, life: 0.16, c: '#ffd23c' }); if (k >= 1 && !o.hit) { o.hit = true; if (i % 3 === 0) g.sfx.slap(0, 0.9); g.vfx.impact(o.to, V(0, 0, 1), 0.7, '#ffd23c'); g.vfx.puff(o.to, 3, 0.5, 0.2); } }); K.m.instanceMatrix.needsUpdate = K.p.instanceMatrix.needsUpdate = true; }
    if (K.one.visible) { const q = clamp((t - 5.35) / 0.45, 0, 1), a = Math.max(0, t - 5.82); K.one.position.set(-0.6 + a * 0.9, a > 0 ? 1.8 + a * 2.1 - a * a * 6 : 3.4 - 1.62 * q * q, 1.98 + a * 0.3); K.one.rotation.set(a * 9, 0.4, t < 5.82 ? t * 7 : 0.4); if (K.one.position.y < 0.03) K.one.position.y = 0.03; }
  }, () => { pay(); sc.remove(K.grp, K.one); r.drawings = 0; speed(g, 0); g.resume(save, sy); });
  s.focus = V(-0.4, 0, 0.8); return s;
}

