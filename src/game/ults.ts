import * as THREE from 'three';
import { P } from './actors/hero';
import { pose } from './actors/rig';
import { ease, lerp, rand } from './core/math';
import type { Shot } from './core/seq';
import type { Game } from './game';
import { G } from './gfx/toon';
import { PAL, SP } from './gfx/vfx';

type T3 = [number, number, number];
const v = new THREE.Vector3(), f = new THREE.Vector3(), r = new THREE.Vector3(), q = new THREE.Quaternion();

/** Point in hero root space to world. */
export const rel = (g: Game, x: number, y: number, z: number): T3 => {
  const h = g.hero, s = Math.sin(h.yaw), c = Math.cos(h.yaw);
  return [h.pos.x + x * c + z * s, h.pos.y + y, h.pos.z - x * s + z * c];
};
/** Close-up locked to the head bone, wherever the pose put it. */
export const faceShot = (g: Game, d: number, fov: number, o: { x?: number; y?: number; r?: number; dy?: number } = {}): Shot => {
  const b = g.hero.rig.b.head;
  v.set(0, 0.098, 0.1).applyMatrix4(b.matrixWorld); b.getWorldQuaternion(q);
  f.set(0, 0, 1).applyQuaternion(q); r.set(1, 0, 0).applyQuaternion(q);
  const y = v.y + (o.dy ?? 0);
  return { p: [v.x + f.x * d + r.x * (o.x ?? 0), y + f.y * d * 0.6 + (o.y ?? 0), v.z + f.z * d + r.z * (o.x ?? 0)], l: [v.x, y, v.z], f: fov, r: o.r ?? 0 };
};

/* ================================================================== I. HÚT BỤI: ĐỊA BẠO THIÊN TINH */

const VA = pose({ hip: [0, -0.24, 0], hipR: [14, 20, 0], spine: [10, 0, 0], chest: [8, 0, 0], head: [-24, -16, 0], fl: [0.2, 0, 0.26, 0, 14], fr: [-0.22, 0, -0.2, 0, -40], w: [-0.3, 0.72, 0.24, -50, -12, 0], gr: 1, gp: [0.1, -0.25], hl: [0.32, 0.5, 0.28], cl: 0.9, el: [1, 0.2, -0.4] });
const VB = pose({ hip: [0, -0.07, 0], hipR: [-8, 0, 0], spine: [-10, 0, 0], chest: [-14, 0, 0], head: [-16, 0, 0], fl: [0.22, 0, 0.1, 0, 18], fr: [-0.24, 0, -0.04, 0, -22], w: [-0.24, 1.62, 0.1, 0, 80, 0], gr: 1, gp: [0.1, -0.2], hl: [0.03, 1.2, 0.3], el: [1, -0.7, 0], cl: 0.25, hlR: [-20, -70, 0] });
const VC = pose({ hip: [0, -0.2, 0.06], hipR: [10, -18, 0], spine: [6, 0, 0], chest: [6, 8, 0], head: [-16, 12, 0], fl: [0.2, 0, 0.36, 0, 12], fr: [-0.24, 0, -0.34, 0, -46], w: [-0.06, 1.12, 0.42, 0, 38, 0], gl: 1, gr: 1, gp: [0.16, -0.26] });
const VD = pose({ hip: [0, -0.26, -0.06], hipR: [-12, -14, 0], spine: [-6, 0, 0], chest: [-4, 8, 0], head: [2, 8, 0], fl: [0.24, 0, 0.4, 0, 14], fr: [-0.26, 0, -0.3, 0, -46], w: [-0.2, 1.08, 0.36, -6, 40, 0], gr: 1, gp: [0.16, -0.26], hl: [0.24, 1.42, 0.42], el: [1, -0.5, -0.2], cl: 0.2, hlR: [0, 40, 0] });
const VD2 = pose({ cl: 1, hl: [0.2, 1.27, 0.38] }, VD);
const VE = pose({ hip: [0.02, -0.02, 0], hipR: [0, -18, 0], spine: [0, 4, 0], chest: [-4, 6, 0], head: [6, 6, 4], fl: [0.13, 0, 0.07, 0, 14], fr: [-0.14, 0, -0.07, 0, -26], w: [-0.08, 0.72, 0.13, 0, 82, 0], gr: 1, gp: [0.3, 0.12], er: [-1, -0.3, -0.3], hl: [0.225, 0.95, 0.05], el: [1, 0.1, -0.7], cl: 0.95, hlR: [0, 0, 28] });

export function vacuumUlt(g: Game) {
  const { hero: h, rig, vfx: fx, ufx, snd, mess, room } = g;
  const C = new THREE.Vector3(-0.35, 1.72, -0.85), t = g.begin(7.3, () => { mess.endOrbit(); g.resumePlay(); });
  const loop = snd.vacuum();
  let ang = 0, spin = 0;
  h.pos.set(-0.5, 0, 1.55); h.yaw = Math.PI; h.prop('vac'); h.key(VA, 0.01); h.setFace('fight'); h.update(0.02);
  h.canister.visible = true; h.canister.position.set(0.02, 0, 1.78); h.canister.rotation.y = Math.PI * 0.86;

  // 0.00 slam + raise
  t.at(0.03, () => { snd.thud(); rig.shake(0.7); fx.puffs.emit({ x: 0, y: 0.05, z: 1.7 }, { n: 9, size: 0.2, spread: 0.35, vel: 2.4, up: 0.4, life: 0.5 }); });
  rig.move(t, 0, 0.85, { p: [-1.5, 0.22, -0.1], l: [-0.42, 0.85, 1.5], f: 46, r: 0.12 }, { p: [-1.15, 0.2, -0.35], l: [-0.42, 1.2, 1.5], f: 40, r: 0.06 }, ease.out2);
  t.at(0.36, () => { h.key(VB, 0.16, ease.outBack); h.setFace('rage'); snd.sweep(1); });
  t.at(0.74, () => { snd.click(); loop.set(0.05); fx.glints({ x: -0.72, y: 2.4, z: 1.3 }, 1, 0, 0.4); });
  // eyes
  t.span(0.85, 1.45, (k) => { rig.shot(faceShot(g, lerp(0.62, 0.5, k), 19, { x: 0.05, y: -0.03, r: -0.05 })); g.spdTo = 0.9; g.pipe.u.uSpdC.value.set(0.5, 0.5); loop.set(0.08 + k * 0.3); h.wind.set(0, 6, -8 * k); });
  t.at(1.02, () => { h.setFace('glow'); g.flash(0.65, 8); snd.glint(); });
  // the core is born, the room starts to lift
  t.at(1.45, () => { h.key(VC, 0.14, ease.outBack); h.setFace('shout'); g.spdTo = 0; mess.beginOrbit(); mess.orbit = { c: C, k: 0, r: 0.2, spin: 0, s: 1 }; ufx.core.visible = true; ufx.core.position.copy(C); fx.rings.emit({ x: C.x, y: 0, z: C.z }, 3, [0.8, 0.6, 1]); g.darkTo = 0.32; fx.puffs.attract = { c: C, k: 26 }; });
  rig.move(t, 1.45, 2.4, { p: [0.75, 0.32, 3.15], l: [-0.35, 1.25, -0.6], f: 58, r: -0.06 }, { p: [0.6, 0.26, 3.05], l: [-0.35, 1.45, -0.8], f: 64, r: -0.1 }, ease.io2);
  t.span(1.45, 4.3, (k, T) => {
    const O = mess.orbit; if (!O) return;
    O.k = ease.io2(k) * 1.02; spin += 0.05 + k * 0.1; O.spin = spin; O.r = lerp(0.12, 0.86, ease.io2(Math.max(0, (k - 0.25) / 0.75)));
    const cr = O.r * 0.8; ufx.core.scale.setScalar(Math.max(0.1, cr) * (1 + Math.sin(T * 40) * 0.025)); ufx.vortexAt(C, Math.min(1, k * 2.6), O.r);
    loop.set(0.35 + 0.65 * k); rig.shake(0.22 + 0.3 * k); h.wind.set(0, 7 * k, -26 * k);
    if (Math.random() < 0.55) fx.puffs.emit({ x: rand(-4.6, 4.2), y: 0.05, z: rand(-3, 3) }, { n: 1, size: 0.14, up: 1.2, vel: 0.3, life: 1, drag: 0.6, g: 0 });
    if (Math.random() < 0.6) fx.sparks.emit({ x: C.x + rand(-3, 3), y: rand(0.1, 2.4), z: C.z + rand(-2.4, 2.8) }, { n: 1, k: SP.chip, size: 0.035, vel: 0.5, up: 1, life: 0.5, c: [[1, 0.95, 0.85], [0.9, 0.75, 0.5]], dir: { x: (C.x - 0) * 0.5, y: 1.4, z: -1 } });
  });
  // orbit underneath the ball
  t.span(2.4, 3.5, (k) => { ang = lerp(2.5, 4.35, ease.io2(k)); const R = lerp(3.3, 2.75, k); rig.shot({ p: [C.x - Math.cos(ang) * R, lerp(0.34, 0.75, k), C.z + 0.3 - Math.sin(ang) * R * 0.9 + 0.35], l: [C.x, C.y - 0.1, C.z], f: lerp(56, 48, k), r: lerp(-0.12, 0.14, k) }); });
  // hold the line
  t.at(3.5, () => { h.key(VD, 0.1); h.setFace('rage'); g.spdTo = 0.55; });
  t.span(3.5, 4.3, (k) => { rig.shot({ p: rel(g, lerp(0.75, 0.55, k), 0.62, lerp(1.45, 1.25, k)), l: rel(g, 0.02, 1.22, 0.1), f: 42, r: 0.14 }); });
  t.at(4.02, () => { h.key(VD2, 0.07, ease.in2); h.setFace('shout'); snd.gloveStretch(0.25); });
  // compression, silence
  t.at(4.3, () => { g.spdTo = 0; fx.puffs.attract = null; loop.stop(0.02); snd.hush(0.6); g.darkTo = 0.86; });
  t.span(4.3, 4.82, (k, T) => {
    const O = mess.orbit; if (!O) return;
    const s = lerp(1, 0.34, ease.out3(k)); O.s = s * 0.95; O.r = 0.86 * s; O.spin = spin + T * 9; ufx.core.scale.setScalar(0.8 * O.r + Math.sin(T * 90) * 0.02); ufx.vortexAt(C, 1 - k, O.r);
    rig.shot({ p: [C.x + lerp(1.3, 0.85, k), C.y - 0.35, C.z + lerp(2.7, 1.9, k)], l: [C.x, C.y, C.z], f: lerp(44, 34, k), r: lerp(0.1, -0.04, k) }); rig.shake(0.5 * k);
  }, ease.lin);
  // RÚT!
  t.at(4.82, () => {
    fx.words.emit('RÚT!', { x: C.x + 0.12, y: C.y + 0.05, z: C.z + 0.5 }, { h: 1.0, roll: -0.08, life: 0.55, vy: 0, pop: 0.2 });
    snd.impact(1.1); g.impact(C, { b: [[1, 0.055], [2, 0.055], [1, 0.045]], inner: 0.16, hold: 0.06 });
  });
  t.at(4.86, () => {
    mess.endOrbit(); ufx.core.visible = false; ufx.vortexAt(C, 0, 1); g.darkTo = 0; snd.boom(); rig.shake(1.35); g.flash(0.85, 7); h.wind.set(0, 6, 22); room.thunk();
    fx.puffs.emit(C, { n: 34, size: 0.62, spread: 0.7, vel: 6.4, up: 2.6, life: 1.15, drag: 3.4, grow: 2 }); fx.puffs.emit(C, { n: 12, size: 0.5, spread: 0.3, vel: 2.6, up: 3.4, life: 0.8, pal: PAL.gold });
    fx.puffs.emit({ x: C.x, y: 0.1, z: C.z }, { n: 18, size: 0.4, spread: 1.4, vel: 6, up: 0.4, life: 0.9 });
    fx.rings.emit({ x: C.x, y: 0, z: C.z }, 5.4, [1, 0.8, 0.4], 0.6); fx.sparks.emit(C, { n: 46, k: SP.streak, size: 0.07, st: 8, vel: 12, up: 9, life: 0.5, c: [1.4, 1.2, 0.6], drag: 4 });
  });
  rig.move(t, 4.86, 5.62, { p: [C.x + 1.3, 0.62, C.z + 4.2], l: [C.x, 1.55, C.z], f: 56, r: 0.05 }, { p: [C.x + 1.7, 0.75, C.z + 4.9], l: [C.x + 0.25, 1.35, C.z], f: 50, r: 0 }, ease.out3);
  // the bag, tied with care
  const B0 = new THREE.Vector3(1.35, 2.9, -2.3), B1 = new THREE.Vector3(1.42, 0, -2.72);
  t.at(5.62, () => { ufx.bag.visible = true; ufx.bag.rotation.set(0.5, 0.35, 0.4); h.wind.set(0, 0, 0); });
  rig.move(t, 5.62, 6.55, { p: [0.55, 0.42, -0.75], l: [1.62, 0.85, -2.9], f: 44, r: -0.05 }, { p: [0.62, 0.45, -0.85], l: [1.68, 0.42, -2.95], f: 40, r: -0.02 }, ease.out3);
  t.span(5.62, 5.98, (k) => { ufx.bag.position.lerpVectors(B0, B1, k); ufx.bag.rotation.set(0.5 * (1 - k), 0.35, 0.4 * (1 - k)); }, ease.in2);
  t.at(5.98, () => { snd.thud(1.1); snd.poof(1.2); rig.shake(0.6); g.hitstop(0.05); fx.puffs.emit({ x: B1.x, y: 0.05, z: B1.z }, { n: 10, size: 0.18, spread: 0.4, vel: 2.4, up: 0.3, life: 0.5 }); fx.words.emit('BỊCH!', { x: 1.2, y: 1.2, z: -2.4 }, { h: 0.42, roll: 0.12, life: 0.6 }); });
  t.span(5.98, 6.5, (k) => { const s = Math.sin(k * 15) * Math.exp(-k * 4.5) * 0.26; ufx.bag.scale.set(1 + s, 1 - s, 1 + s); });
  t.at(6.2, () => { fx.glints({ x: 1.42, y: 0.75, z: -2.6 }, 4, 0.3, 0.17); snd.glint(); });
  // gunslinger finish
  t.at(6.55, () => { h.canister.visible = false; h.pos.set(0.1, 0, -1.2); h.yaw = 0.35; h.key(VE, 0.01); h.setFace('fight'); h.update(0.02); });
  t.span(6.55, 7.3, (k) => rig.shot({ p: rel(g, lerp(-0.5, -0.4, k), 1.28, lerp(1.5, 1.36, k)), l: rel(g, 0.02, 1.36, 0), f: 34, r: 0.03 }));
  t.at(6.72, () => { const [x, y, z] = rel(g, -0.05, 1.5, 0.28); fx.puffs.emit({ x, y, z }, { n: 4, size: 0.055, spread: 0.03, vel: 0.35, up: 0.8, life: 0.7 }); snd.poof(0.4); });
}

/* ================================================================== II. THỦY ĐỘN: ĐẠI HỒNG THỦY LAU SÀN */

const FA = pose({ hip: [0, 0.01, -0.02], hipR: [-8, 0, 0], spine: [6, 0, 0], chest: [10, 0, 0], head: [16, 0, 0], fl: [0.1, 0, -0.06, 0, 12], fr: [-0.05, 0.44, 0.3, -12, 0], w: [-0.02, 1.02, 0.28, 0, 84, 0], gl: 1, gr: 1, gp: [0.24, -0.06] });
const FB = pose({ hip: [0, -0.08, 0.05], hipR: [8, 0, 0], fr: [-0.05, 0.07, 0.29, 4, 0], head: [22, 0, 0] }, FA);
const FC = pose({ hip: [0, -0.08, 0], hipR: [-10, 0, 0], spine: [-10, 0, 0], chest: [-14, 0, 0], head: [-6, 0, 0], fl: [0.24, 0, 0.08, 0, 18], fr: [-0.24, 0, -0.06, 0, -20], w: [0, 1.64, 0.14, 0, 84, 0], gl: 1, gr: 1, gp: [0.08, -0.16], el: [1, -0.3, 0], er: [-1, -0.3, 0] });
const FD = pose({ hip: [0.02, -0.27, 0], hipR: [8, 34, 0], spine: [8, 10, 0], chest: [6, 10, 0], head: [-14, 14, 0], fl: [0.36, 0, 0.03, 0, 52], fr: [-0.34, 0, -0.02, 0, 12], kl: [0.7, 0, 0.9], kr: [-0.5, 0, 1], hl: [0.62, 1.12, 0.26], el: [0, -1, -0.4], cl: 0.05, hr: [-0.46, 1.0, -0.16], er: [-0.4, -1, -0.4], w: [-0.46, 1.0, -0.12, 256, 34, 0], gr: 1, gp: [0.1, -0.1] });
const FE = pose({ hip: [0, -0.02, 0], hipR: [0, -12, 0], spine: [-2, 4, 0], chest: [-6, 6, 0], head: [-4, 4, 0], fl: [0.15, 0, 0.06, 0, 16], fr: [-0.16, 0, -0.06, 0, -26], w: [-0.36, 0.84, 0.12, 0, 88, 0], gr: 1, gp: [0.3, 0.2], er: [-1, -0.2, -0.3], hl: [0.225, 0.95, 0.05], el: [1, 0.1, -0.7], cl: 0.95, hlR: [0, 0, 28] });

export function floodUlt(g: Game) {
  const { hero: h, rig, vfx: fx, ufx, snd, mess } = g, u = g.pipe.u;
  const t = g.begin(7.25, () => { g.floorState(0.8, 0, 99); g.resumePlay(); }), loop = snd.wave();
  h.pos.set(-1.0, 0, 1.3); h.yaw = Math.PI / 2; h.prop('mop'); h.key(FB, 0.01); h.setFace('fight'); h.update(0.02);
  ufx.bucket.visible = true; ufx.bucket.position.set(-0.36, 0, 1.36); ufx.waveX = -9; ufx.waveH = 0;

  // pedal: three stomps, close enough to smell the rubber
  rig.move(t, 0, 1.0, { p: [-0.62, 0.34, 2.45], l: [-0.62, 0.24, 1.35], f: 34, r: 0.05 }, { p: [-0.58, 0.28, 2.15], l: [-0.62, 0.26, 1.35], f: 31, r: 0.02 }, ease.out2);
  for (const [i, s] of [0.2, 0.48, 0.76].entries()) {
    t.at(s - 0.13, () => h.key(FA, 0.1, ease.out2)); t.at(s, () => { h.key(FB, 0.045, ease.in2); });
    t.at(s + 0.045, () => { snd.wring(); snd.thud(0.4); rig.shake(0.42 + i * 0.12); ufx.bucket.rotation.y += 0.1; fx.bubbles({ x: -0.26, y: 0.42, z: 1.36 }, 7, 0.14, 0.045); fx.sparks.emit({ x: -0.26, y: 0.42, z: 1.36 }, { n: 9, k: SP.dot, size: 0.028, vel: 1.3, up: 3.2, g: 9, life: 0.6, c: [[0.6, 0.9, 1.2], [1, 1.1, 1.2]] }); if (i !== 1) fx.words.emit('RẮC!', { x: -0.95 + i * 0.28, y: 0.62, z: 1.7 }, { h: 0.17, life: 0.26, fill: '#c9f0ff', vy: 0.1 }); });
  }
  // mop to the heavens
  t.at(1.0, () => { h.key(FC, 0.14, ease.outBack); h.setFace('shout'); snd.gust(); loop.set(0.15); g.spdTo = 0.75; u.uSpdCol.value.set(0.82, 0.96, 1); g.darkTo = 0.18; });
  t.span(1.0, 1.7, (k) => { rig.shot({ p: rel(g, lerp(0.75, 0.5, k), 0.24, lerp(1.7, 1.45, k)), l: rel(g, 0, lerp(1.1, 1.5, k), 0), f: lerp(50, 58, k), r: lerp(-0.12, 0.04, k) }); loop.set(0.15 + k * 0.3); rig.shake(0.3); h.wind.set(0, 14, 0); const a = k * 26; fx.puffs.emit({ x: h.pos.x + Math.cos(a) * 0.62, y: k * 1.9, z: h.pos.z + Math.sin(a) * 0.62 }, { n: 1, size: 0.13, vel: 0.5, up: 2.6, life: 0.5, pal: PAL.foam }); if (Math.random() < 0.5) fx.bubbles({ x: h.pos.x, y: 0.5, z: h.pos.z }, 2, 0.7, 0.06); });
  // it answers
  t.at(1.7, () => { ufx.bucket.visible = false; ufx.wave.visible = true; ufx.flood.visible = true; ufx.flood.position.y = 0.12; h.pos.set(0.9, 0, 0.9); h.yaw = 0.7; h.key(FE, 0.01); h.setFace('fight'); h.update(0.02); g.spdTo = 0; h.wind.set(8, 2, 0); snd.boom(); });
  rig.move(t, 1.7, 2.45, { p: [3.5, 0.75, 2.75], l: [-3.4, 1.25, -0.4], f: 44, r: 0.05 }, { p: [3.1, 0.7, 2.6], l: [-3.4, 1.55, -0.4], f: 47, r: 0.02 }, ease.io2);
  t.span(1.7, 2.45, (k) => { ufx.waveH = ease.outBack(k) * 0.98; ufx.waveX = lerp(-7.2, -4.6, k); loop.set(0.45 + k * 0.3); rig.shake(0.25 + 0.35 * k); });
  // surf
  t.at(2.45, () => { g.room.setCeilingVisible(false); h.board.visible = true; h.key(FD, 0.01); h.setFace('shout'); h.update(0.02); g.darkTo = 0; });
  t.span(2.45, 4.35, (k, T) => {
    ufx.waveX = lerp(-4.6, 4.4, ease.io2(k)); loop.set(0.75 + 0.25 * k); const [x, y, z] = ufx.crest(0.55, G.uTime.value), bob = Math.sin(T * 7) * 0.05;
    h.pos.set(x, y + bob, z); h.yaw = Math.sin(T * 5) * 0.09; h.board.position.set(x, y + bob - 0.045, z); h.board.rotation.set(0.05 + Math.sin(T * 7) * 0.05, Math.PI / 2 + h.yaw, 0.16 + Math.sin(T * 6) * 0.06); h.wind.set(-22, 5, 2);
    const n = mess.floodTo(ufx.waveX + 0.95); if (n) snd.squeak(); g.floorState(0.8 * k, 1, ufx.waveX + 0.6);
    for (let i = 0; i < 2; i++) { const z = i === 0 ? rand(-3.75, -0.65) : rand(1.75, 3.5); const c = ufx.crest(z, G.uTime.value); fx.puffs.emit({ x: c[0] + 0.55, y: c[1] - 0.12, z: c[2] }, { n: 1, size: 0.14, spread: 0.1, vel: 0.4, up: -0.4, g: -3, life: 0.42, pal: PAL.foam, dir: { x: 3.2, y: 0, z: 0 } }); }
    if (Math.random() < 0.7) fx.bubbles({ x: ufx.waveX + 1.4, y: rand(0.2, 2.3), z: rand(-3, 3.2) }, 2, 0.4, rand(0.05, 0.12)); rig.shake(0.3);
  });
  t.span(2.45, 3.4, (k) => rig.shot({ p: [ufx.waveX + lerp(4.3, 3.7, k), lerp(3.0, 2.7, k), 3.15], l: [ufx.waveX + 0.7, lerp(2.65, 2.75, k), 0.3], f: 60, r: lerp(-0.1, -0.03, k) }));
  t.span(3.4, 4.35, (k) => { rig.shot({ p: [ufx.waveX + lerp(2.9, 2.3, k), lerp(2.75, 2.5, k), 3.15], l: [ufx.waveX + 0.62, lerp(2.75, 2.6, k), 0.4], f: lerp(52, 55, k), r: lerp(0.08, 0.16, k) }); g.spdTo = 0.45; });
  // whiteout
  t.span(4.1, 4.42, (k) => { g.flash(ease.in2(k), 0.01, [1, 1, 1]); });
  t.at(4.42, () => { g.room.setCeilingVisible(true); loop.stop(0.02); snd.hush(0.75); g.spdTo = 0; ufx.wave.visible = ufx.flood.visible = false; h.board.visible = false; mess.floodTo(99); g.floorState(0.8, 0, 99); fx.clear(); h.pos.set(-0.9, 0, 0.5); h.yaw = 0.25; h.key(FE, 0.01); h.setFace('shut'); h.wind.set(0, 0, 0); h.update(0.02); rig.shot({ p: [0.5, 0.16, 3.0], l: [-0.75, 0.82, 0.3], f: 42, r: -0.05 }); });
  t.span(4.42, 5.24, () => g.flash(1, 0.01, [1, 1, 1]));
  t.at(4.56, () => { ufx.big('KÉT...', 0.3, 0.62, -0.18, 0.12, { fill: '#0d0a14', edge: '#0d0a14', ink: '#0d0a14', jitter: 0.4 }); snd.squeak(true); });
  // SÁNG!
  t.at(5.24, () => { h.setFace('fight'); ufx.big('SÁNG!', 1.02, 0.62, 0.06, 0.05, { fill: '#ffffff', edge: '#0d0a14', ink: '#0d0a14' }); snd.impact(1); g.flash(0, 9); g.impact([0.5, 0.48], { b: [[2, 0.055], [1, 0.05], [2, 0.05]], inner: 0.34, hold: 0.07 }); });
  t.at(5.28, () => { snd.ding(); g.flash(0.9, 5, [1, 1, 1]); rig.shake(0.8); for (let i = 0; i < 16; i++) fx.sparks.emit({ x: rand(-4, 3.6), y: 0.05, z: rand(-3, 2.6) }, { n: 1, k: SP.star, size: rand(0.14, 0.3), vel: 0, up: 0, life: rand(0.5, 1.5), spread: 0, c: [1.4, 1.35, 1.1] }); });
  rig.move(t, 5.24, 7.25, { p: [0.5, 0.16, 3.0], l: [-0.75, 0.82, 0.3], f: 42, r: -0.05 }, { p: [-0.35, 0.21, 2.75], l: [-0.85, 0.86, 0.3], f: 37, r: 0 }, ease.out2);
  t.at(6.15, () => { snd.squeak(true); fx.words.emit('KÍT!', { x: -0.45, y: 0.42, z: 0.95 }, { h: 0.26, life: 0.6, roll: 0.1 }); fx.glints({ x: -0.72, y: 0.12, z: 0.75 }, 3, 0.14, 0.13); h.key(pose({ fl: [0.21, 0, 0.16, 0, 30] }, FE), 0.12); });
}

/* ================================================================== III. BÍ THUẬT: TỐC BIẾN RỬA BÁT */

const PA = pose({ hip: [0, -0.05, 0], hipR: [2, 0, 0], spine: [4, 0, 0], chest: [4, 0, 0], head: [6, 0, 0], fl: [0.15, 0, 0.05, 0, 16], fr: [-0.15, 0, -0.05, 0, -16], hl: [0.05, 1.33, 0.3], el: [1, -0.7, 0], cl: 0.12, hr: [0.09, 1.19, 0.31], er: [-1, -0.7, 0.1], cr: 0.85, hrR: [0, -50, 0] });
const PB = pose({ hip: [0, -0.07, 0], chest: [6, -10, 0], hr: [0.23, 1.03, 0.4], cu: 1, cl: 0.02 }, PA);
const PC = pose({ hip: [0, -0.05, 0], chest: [-4, 10, 0], head: [-2, 0, 0], hl: [0.07, 1.36, 0.32], cl: 1, hr: [-0.4, 1.28, 0.3], er: [-1, -0.4, -0.2], cr: 0, cu: 0 }, PA);
const PD = pose({ hip: [0, -0.33, 0.02], hipR: [26, -34, 0], spine: [14, -8, 0], chest: [10, -10, 0], head: [-26, 40, 0], fl: [0.2, 0, 0.34, 0, 10], fr: [-0.26, 0, -0.36, 28, -50], hl: [0.27, 0.68, 0.06], el: [1, 0.2, -0.6], cl: 0.9, hr: [0.12, 0.74, 0.24], er: [-1, -0.3, 0], cr: 1, w: [0.14, 0.7, 0.24, 120, -20, 0] });
const PE = pose({ hip: [0, -0.04, 0], hipR: [0, -10, 0], spine: [0, 0, 0], chest: [2, -6, 0], head: [14, 14, 0], fl: [0.17, 0, 0.06, 0, 16], fr: [-0.18, 0, -0.05, 0, -24], hl: [0.25, 0.84, 0.05], el: [1, 0.1, -0.7], cl: 0.95, hr: [-0.56, 0.92, 0.06], er: [-0.6, 0.6, -0.6], cr: 1, w: [-0.6, 0.84, 0.08, -90, 0, 0] });
const PF = pose({ hr: [0.05, 0.86, 0.24], er: [-1, -0.2, 0], w: [0.1, 0.82, 0.24, 90, 0, 0], chest: [4, 6, 0], head: [18, 4, 0] }, PE);

export function plateUlt(g: Game) {
  const { hero: h, rig, vfx: fx, ufx, snd, mess } = g, u = g.pipe.u;
  const D = new THREE.Vector3(3.9, 1.45, -3.6), t = g.begin(6.9, () => { mess.finishDishes(); g.resumePlay(); });
  h.pos.set(3.9, 0, -2.3); h.yaw = Math.PI; h.prop(null); h.key(PA, 0.01); h.setFace('rage'); h.update(0.02);
  const cams = [0, 1, 2].map(() => new THREE.PerspectiveCamera(30, 1, 0.05, 60)), put = (c: THREE.PerspectiveCamera, s: Shot) => { c.position.set(...s.p); c.up.set(0, 1, 0); c.lookAt(...s.l); c.rotateZ(s.r ?? 0); c.fov = s.f ?? 30; };

  // manga split: eyes / glove / mountain
  t.at(0, () => { g.pipe.panels = cams; snd.sweep(0); snd.ui(); });
  t.at(0.3, () => snd.sweep(1)); t.at(0.62, () => { snd.thud(0.8); rig.shake(0.4); });
  t.span(0, 1.72, (_, T) => {
    u.uPan.value.set(ease.out5(Math.min(1, T / 0.24)), T < 0.3 ? 0 : ease.out5(Math.min(1, (T - 0.3) / 0.24)), T < 0.6 ? 0 : ease.out5(Math.min(1, (T - 0.6) / 0.24)));
    const j = T > 1.3 ? Math.exp(-(T - 1.3) * 9) * 0.02 : 0;
    put(cams[0], faceShot(g, lerp(0.56, 0.5, T / 1.7), 12.5, { r: -0.05 + j })); put(cams[1], { p: rel(g, lerp(-0.42, -0.34, T / 1.7), 1.34 + j, 1.02), l: rel(g, 0.12, 1.21 + j, 0.27), f: 27, r: 0.1 });
    put(cams[2], { p: [2.75 + T * 0.05, 0.82, -2.05], l: [3.92, lerp(1.35, 1.52, T / 1.7), -3.66], f: 47, r: -0.13 + j }); rig.shot(faceShot(g, 0.5, 20));
  });
  t.at(0.4, () => { h.key(PB, 0.82, ease.io2); snd.gloveStretch(0.84); });
  t.at(1.28, () => { h.key(PC, 0.045, ease.out3); h.setFace('glow'); snd.gloveSnap(); g.flash(0.7, 10); g.hitstop(0.09); const [x, y, z] = rel(g, 0.02, 1.43, 0.36); fx.words.emit('PHẶT!', { x, y, z }, { h: 0.235, life: 0.5, fill: '#ffd426', vy: 0, roll: 0.1 }); fx.sparks.emit({ x, y: y - 0.16, z }, { n: 1, k: SP.burst, size: 0.13, vel: 0, up: 0, life: 0.2, c: [1.3, 1.1, 0.4], spread: 0 }); });
  // draw stance
  t.at(1.72, () => { g.pipe.panels = null; h.prop('sponge'); h.key(PD, 0.16, ease.out3); h.setFace('shut'); g.darkTo = 0.72; snd.sweep(2); });
  rig.move(t, 1.72, 2.52, { p: [2.0, 0.5, -1.55], l: [3.8, 0.82, -2.45], f: 40, r: 0.09 }, { p: [2.25, 0.52, -1.7], l: [3.82, 0.8, -2.45], f: 34, r: 0.05 }, ease.out2);
  t.at(2.06, () => { snd.hush(0.5); snd.drop(); fx.sparks.emit({ x: 3.9, y: 0.98, z: -3.55 }, { n: 1, k: SP.ring, size: 0.3, vel: 0, up: 0, life: 0.5, c: [1, 1.2, 1.3], spread: 0 }); });
  t.at(2.42, () => { h.setFace('glow'); const [x, y, z] = rel(g, 0.1, 1.2, 0.36); fx.sparks.emit({ x, y, z }, { n: 1, k: SP.star, size: 0.55, vel: 0, up: 0, life: 0.2, spread: 0, c: [1.4, 1.5, 1.5] }); });
  // gone
  t.at(2.52, () => { snd.release(); snd.slash(0); h.show(false); u.uFade.value = 0.94; ufx.stroke(0, 34); rig.shot({ p: [3.9, 1.3, -0.7], l: [3.9, 1.4, -3.6], f: 52 }); });
  const N = 38; let last = 2.52;
  for (let i = 1; i <= N; i++) {
    last += lerp(0.115, 0.014, Math.min(1, i / 22) ** 0.7) + (i > 28 ? 0.004 : 0); const T = last;
    t.at(T, () => { ufx.stroke(i, N); if (i < 16 || i % 3 === 0) snd.slash(i); const p = mess.scrubDish(i * 7); fx.bubbles(p, 3, 0.25, 0.07); fx.sparks.emit(p, { n: 2, k: SP.dot, size: 0.04, vel: 3, up: 2, life: 0.4, c: [1.2, 1.3, 1.4] }); mess.shakeDishes(0.035); rig.shake(0.35); u.uFade.value = i % 6 === 2 ? 0.55 : 0.94; });
  }
  const E = last + 0.12;
  t.at(E, () => { snd.hush(0.8); u.uFade.value = 1; });
  // back turned, everything hanging in the air
  const X = E + 0.52;
  t.at(E + 0.05, () => { mess.poseDishes(1); h.show(true); h.pos.set(3.9, 0, -1.75); h.yaw = Math.PI; h.key(PE, 0.01); h.setFace('calm'); h.update(0.03); rig.shot({ p: [3.55, 0.62, 0.95], l: [3.9, 1.3, -2.4], f: 50, r: -0.04 }); g.darkTo = 0.5; });
  t.at(X, () => { u.uFade.value = 0; snd.impact(1.05); g.impact([0.5, 0.52], { b: [[2, 0.06], [1, 0.055], [2, 0.05]], inner: 0.36, hold: 0.07 }); });
  rig.move(t, X, X + 1.0, { p: [3.55, 0.62, 0.95], l: [3.9, 1.3, -2.4], f: 50, r: -0.04 }, { p: [3.62, 0.66, 0.55], l: [3.9, 1.28, -2.4], f: 46, r: 0 }, ease.out2);
  t.span(X, X + 0.95, (k) => mess.poseDishes(1 - 0.06 * Math.sin(k * 3)));
  t.at(X + 0.08, () => { h.key(PF, 0.82, ease.io2); fx.bubbles(D, 26, 1.5, 0.08); });
  // ĐING!
  t.at(X + 0.95, () => { snd.click(); g.darkTo = 0; });
  t.span(X + 0.98, X + 1.3, (k) => mess.poseDishes(1 + k), ease.lin);
  for (let i = 0; i < 9; i++) t.at(X + 1.06 + i * 0.024, () => snd.plate(i, 0.24));
  t.at(X + 1.32, () => { mess.finishDishes(); snd.ding(); g.flash(0.55, 6); g.hitstop(0.05); rig.shake(0.3); fx.words.emit('ĐING!', { x: 3.3, y: 1.62, z: -3.1 }, { h: 0.55, fill: '#ffd426', life: 0.9, vy: 0.08, roll: -0.08 }); fx.glints({ x: 2.7, y: 1.12, z: -3.5 }, 1, 0, 0.42); fx.glints({ x: 3.9, y: 1.1, z: -3.5 }, 7, 0.9, 0.2); });
  rig.move(t, X + 1.0, 9, { p: [2.75, 1.28, -1.55], l: [3.55, 1.06, -3.6], f: 40, r: 0.03 }, { p: [2.95, 1.24, -1.75], l: [3.5, 1.06, -3.6], f: 36, r: 0 }, ease.out3);
  t.dur = X + 2.35;
  t.at(X + 1.0, () => { h.pos.set(4.75, 0, -2.5); h.yaw = -0.6; h.key(P.stand, 0.01); h.prop(null); h.setFace('fight'); });
}
