/** The new, utterly shameless cutscenes. Same sequencer, same impact frames, more nonsense. */
import * as THREE from 'three';
import type { Game } from './game';
import type { Shot } from './camera';
import { Seq, type Cue } from './cutscenes';
import * as C from './actors/clips';
import { FX } from './render/vfx';
import { bigSlipperMesh, motorbikeMesh, vaseMesh } from './world/extra';
import { slipper } from './world/props';
import { toonMesh } from './render/builder';
import { LAYER } from './render/toon';
import { hud } from './store';
import { BOSSES, type Enemy } from './actors/enemies';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const vi = () => hud.s.lang === 'vi';
const tx = (v: string, e: string) => (vi() ? v : e);
const letter = (g: Game, t: number, dur: number, h = 0.095) => { g.stage.post.u.uLetter.value = h * Math.min(sm(t, 0, 0.2), 1 - sm(t, dur - 0.2, dur)); };
const speed = (g: Game, k: number, color = '#ffffff') => { g.stage.post.u.uSpeed.value = k; (g.stage.post.u.uSpeedCol.value as THREE.Color).set(color); g.stage.post.u.uFocus.value.set(0.5, 0.5); };
const eyes = (g: Game, color: string, k: number) => {
  const m = g.stage.mom;
  for (const n of ['iris', 'white', 'hilite']) {
    const q = m.parts[n]?.material as THREE.ShaderMaterial | undefined;
    if (q) { q.uniforms.uEmis.value = k; (q.uniforms.uColor.value as THREE.Color).set(color); }
  }
};
let cardId = 0;
export const card = (kicker: string, name: string, sub: string, tone: 'boss' | 'mom' | 'evo' | 'day') => hud.set({ card: { id: ++cardId, kicker, name, sub, tone } });

function prepMom(g: Game) {
  const m = g.stage.mom;
  m.root.visible = true; m.root.scale.setScalar(1.06); m.root.rotation.set(0, 0, 0); m.silhouette(0); eyes(g, '#ffffff', 0); m.drawings = 0; m.autoBlink = true;
  return m;
}
function clearMom(g: Game) {
  const m = g.stage.mom;
  m.root.visible = false; m.root.scale.setScalar(1.06); m.root.position.set(1.65, 0, -4.95); m.silhouette(0); eyes(g, '#ffffff', 0);
  if (g.stage.apt.setDoor(0)) g.stage.shadows.staticDirty = true;
}

/* ================================================================ BOSS INTRO */
export function bossIntro(g: Game, e: Enemy, name: string, sub: string, done: () => void): Seq {
  const h = g.hero, r = g.stage.hero, save = h.p.clone(), sy = h.yaw;
  const bx = clamp(e.p.x, -5.5, 5.5), bz = clamp(e.p.z, -2, 2);
  e.p.set(bx, 7, bz); h.yaw = Math.atan2(bx - h.p.x, bz - h.p.z); h.sync(); r.anim.play(C.startled, 0.05); r.setFace({ EYE_Surprised: 1, BRW_Surprised: 1, MTH_O: 1 }, true); g.useTool('broom');
  const shots: Shot[] = [
    { t: 0, d: 1.0, p: [[bx + 0.6, 0.5, bz + 4.4], [bx + 0.3, 0.6, bz + 3.8]], l: [[bx, 3.5, bz], [bx, 0.9, bz]], f: [52, 46], r: [0.14, 0.05], e: 'in' },
    { t: 1.0, d: 1.4, p: [[bx - 1.2, 0.55, bz + 3.0], [bx - 0.8, 0.7, bz + 2.6]], l: [[bx, 0.9, bz], [bx, 1.0, bz]], f: [40, 34], r: [-0.1, -0.06], e: 'out', shake: 0.15 },
  ];
  let landed = false;
  const land = () => { if (landed) return; landed = true; e.p.y = 0; };
  const cues: Cue[] = [
    { t: 0.05, f: () => { g.sfx.whistle(0.9); g.sfx.duck(0.15, 0.9, 0.6); } },
    { t: 0.95, f: () => { land(); g.sfx.boom(); g.cam.shake(1); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); g.vfx.ground(e.p, 4, '#d7c8f2', 0.7); g.vfx.puff(V(bx, 0.1, bz), 18, 2.2, 0.45, '#cfc3df'); speed(g, 0.45, '#2a1038'); } },
    { t: 1.1, f: () => { card(tx('⚠ TRÙM XUẤT HIỆN', '⚠ BOSS INCOMING'), name, sub, 'boss'); g.sfx.drum(2); } },
    { t: 1.5, f: () => { speed(g, 0); g.typo.say(tx('GRÀOOO!', 'RAWWR!'), V(bx, 2.3, bz + 0.4), { size: 0.62, fill: '#d9c8ff', fill2: '#7b5ad0', life: 0.9, front: true }); e.m.scale.multiplyScalar(1.22); g.sfx.slam(); g.cam.shake(0.6); } },
    { t: 2.39, must: true, f: land },
  ];
  return new Seq(2.4, shots, cues, (t) => {
    letter(g, t, 2.4);
    if (!landed) e.p.y = 7 * (1 - Math.min(1, t / 0.95) ** 2);
    else { const k = Math.min(1, (t - 0.95) * 5); const sq = 1 + Math.exp(-(t - 0.95) * 7) * Math.cos((t - 0.95) * 24) * 0.35; e.m.scale.set(e.base * (2 - sq), e.base * sq * (t > 1.5 ? 1 + 0.12 * Math.exp(-(t - 1.5) * 5) : 1), e.base * (2 - sq) * (0.9 + 0.1 * k)); }
    e.yaw = 0; e.g.rotation.y = 0;
  }, () => { land(); e.m.scale.setScalar(e.base); e.st = e.kind === 'queen' ? 'fly' : 'wait'; e.t = 0; hud.set({ card: null }); g.resume(save, sy); done(); });
}

/* ================================================================ MUM'S INSPECTION */
export type Entrance = 'door' | 'bike' | 'ninja' | 'giant';
export interface Inspect { pass: boolean; entrance: Entrance; day: number; counts: number; clean: number; quote: string; gag: number }

export function inspection(g: Game, o: Inspect, done: () => void): Seq {
  const h = g.hero, r = g.stage.hero, m = prepMom(g), u = g.stage.post.u, apt = g.stage.apt;
  const D = V(1.65, 0, -4.95), Hp = V(-1.0, 0, 1.55), Mp = V(0.55, 0, 0.35);
  g.useTool('none'); g.enemies.group.visible = false; g.powers.group.visible = false;
  h.p.copy(Hp); h.yaw = Math.atan2(1.65 - Hp.x, -4.6 - Hp.z); h.sync();
  r.anim.play(C.startled, 0.05); r.setFace({ EYE_Surprised: 0.8, BRW_Sorrow: 1, MTH_O: 0.8 }, true);
  m.root.position.set(D.x, 0, D.z); m.root.visible = false;
  let bike: THREE.Mesh | null = null;
  const door = (v: number) => { if (apt.setDoor(v)) g.stage.shadows.staticDirty = true; };
  const E = o.pass ? 7.2 : 7.6;

  const enter: Record<Entrance, Shot> = {
    door: { t: 0, d: 1.6, p: [[0.75, 0.3, 0.75], [1.0, 0.4, -0.35]], l: [[1.62, 1.12, -4.6], [1.64, 1.22, -4.6]], f: [40, 36], r: [-0.05, 0], e: 'lin' },
    bike: { t: 0, d: 1.6, p: [[3.6, 0.45, 0.4], [3.0, 0.75, 2.9]], l: [[1.4, 1.0, -4.2], [0.6, 0.85, -0.2]], f: [44, 50], r: [0.12, -0.08], e: 'in', shake: 0.35 },
    ninja: { t: 0, d: 1.6, p: [[0.4, 0.35, 3.0], [0.5, 0.5, 2.7]], l: [[0.55, 2.9, 0.35], [0.55, 0.8, 0.35]], f: [56, 44], r: [0.18, 0.04], e: 'in' },
    giant: { t: 0, d: 1.6, p: [[-4.6, 1.0, 3.8], [-4.7, 1.3, 2.8]], l: [[-4.8, 1.2, -5], [-4.8, 1.7, -6]], f: [50, 40], e: 'out', shake: 0.3 },
  };
  const shots: Shot[] = [
    enter[o.entrance],
    { t: 1.6, d: 1.9, p: [[1.4, 1.75, -3.2], [1.4, 1.75, -3.2]], l: [[-7, 0.2, 0.6], [7.2, 0.3, 0.6]], f: [60, 56], e: 'io' },
    { t: 3.5, d: 1.3, p: [[Mp.x + 0.1, 1.28, Mp.z + 2.3], [Mp.x + 0.05, 1.32, Mp.z + 2.0]], l: [[Mp.x, 1.34, Mp.z], [Mp.x, 1.36, Mp.z]], f: [34, 29], r: [-0.04, 0], e: 'out' },
    ...(o.pass
      ? ([{ t: 4.8, d: 2.4, p: [[-0.25, 1.0, 4.4], [-0.25, 1.1, 3.9]], l: [[-0.25, 1.05, 0.9], [-0.25, 1.1, 0.9]], f: [42, 38], e: 'out' }] as Shot[])
      : ([
          { t: 4.8, d: 1.4, p: [[Mp.x - 0.5, 0.6, Mp.z + 1.7], [Mp.x - 0.3, 0.7, Mp.z + 1.45]], l: [[Mp.x, 1.45, Mp.z], [Mp.x, 1.5, Mp.z]], f: [44, 36], r: [0.16, 0.12], e: 'out', shake: 0.25 },
          { t: 6.2, d: 1.4, p: [[-0.5, 1.5, 3.9], [-0.6, 1.3, 3.4]], l: [[-0.4, 0.9, 1.0], [-0.5, 0.85, 1.1]], f: [44, 40], r: [-0.08, 0.05], e: 'io' },
        ] as Shot[])),
  ];

  const toRoom = () => {
    door(1); m.root.visible = true; m.root.scale.setScalar(1.06); m.silhouette(0); eyes(g, '#ffffff', 0); m.root.position.copy(Mp); m.root.rotation.y = -0.2;
    h.p.copy(Hp); h.yaw = 0.35; h.sync();
    if (bike) bike.position.set(2.4, 0, -0.8);
  };

  const cues: Cue[] = [];
  if (o.entrance === 'door') cues.push({ t: 0.05, f: () => g.sfx.keys() }, { t: 0.55, f: () => g.beat(() => { m.root.visible = true; door(1); g.sfx.door(); g.cam.shake(1); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); g.typo.say('RẦM!!!', V(1.0, 2.2, -2.9), { size: 0.95, fill: '#ff6a3c', fill2: '#d8281f', life: 1 }); g.vfx.puff(V(1.65, 0.1, -4.2), 16, 1.7, 0.36, '#ffe9c8', 0.6, 0.9); }, 0.08, 0.1) });
  if (o.entrance === 'bike') {
    bike = motorbikeMesh(); g.stage.scene.add(bike); bike.position.set(1.65, 0, -6.2); bike.visible = false;
    cues.push({ t: 0.05, f: () => { g.sfx.horn(); g.sfx.motorbike(2.1); g.typo.say('BÍP BÍP!!', V(1.2, 2.1, -3.8), { size: 0.45, fill: '#fff6c9', fill2: '#ffc928', life: 0.8 }); } },
      { t: 0.45, f: () => { door(1); bike!.visible = true; m.root.visible = true; m.anim.play(C.momRide, 0); m.setFace({ BRW_Angry: 0.8, MTH_A: 0.6 }, true); g.sfx.door(); g.cam.shake(1); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.5); g.vfx.scraps(V(1.65, 1.2, -4.4), 26, ['#a45c3b', '#f0c25a', '#fdf6e6'], 8); g.typo.say('RẦMMM!', V(0.4, 2.3, -2.4), { size: 0.9, fill: '#ff6a3c', fill2: '#d8281f', life: 0.9 }); } },
      { t: 1.35, f: () => { g.sfx.squeak(true); g.typo.say('KÉTTT!', V(1.3, 1.6, 0.3), { size: 0.5, fill: '#eafcff', fill2: '#8fc8e0', life: 0.7 }); g.cam.shake(0.6); } });
  }
  if (o.entrance === 'ninja') cues.push({ t: 0.05, f: () => { m.root.visible = true; door(0); m.anim.play(C.momPower, 0); g.sfx.whistle(0.9); g.typo.say(tx('TỪ TRÊN TRỜI!', 'FROM ABOVE!'), V(-0.6, 2.3, 0.6), { size: 0.42, fill: '#ffffff', fill2: '#ffc928', life: 0.8 }); } },
    { t: 0.9, f: () => { g.sfx.slam(); g.sfx.boom(); g.cam.shake(1); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); g.vfx.ground(Mp, 3.6, '#ffd58a', 0.6); g.vfx.puff(Mp, 16, 2, 0.38, '#ffe9c8'); m.anim.play(C.momHip, 0.1); g.typo.say('BỊCH!', V(1.5, 1.6, 0.6), { size: 0.55, fill: '#ff6a3c', fill2: '#d8281f' }); } });
  if (o.entrance === 'giant') cues.push({ t: 0.02, f: () => { m.root.visible = true; m.root.position.set(-4.8, -4.2, -9.2); m.root.scale.setScalar(5); m.anim.play(C.momPoint, 0); m.setFace({ BRW_Angry: 1, EYE_Angry: 0.6, MTH_A: 0.6 }, true); eyes(g, '#ff5a3c', 1.4); g.sfx.rise(1.1); } },
    { t: 0.6, f: () => { g.sfx.boom(); g.cam.shake(1); card(tx('ĐỒ CỔNG THẦN', 'ATTACK ON MUM'), tx('MẸ KHỔNG LỒ', 'COLOSSAL MUM'), tx('“Trong đó đang làm cái gì đấy?!”', '"WHAT is going on in there?!"'), 'mom'); g.typo.say('ẦM!!!', V(-2.8, 2.5, -4.2), { size: 0.8, fill: '#ff6a3c', fill2: '#d8281f' }); } },
    { t: 1.55, f: () => { hud.set({ card: null }); g.stage.post.impact([{ mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); } });

  cues.push(
    { t: 1.6, f: () => { toRoom(); m.anim.play(C.momInspect, 0.15); m.setFace({ BRW_Angry: 0.5, EYE_Angry: 0.3 }, true); r.anim.play(C.idle, 0.2); r.setFace({ BRW_Sorrow: 0.6, MTH_I: 0.6 }, true); g.useTool('broom'); speed(g, 0); g.sfx.stretch(1.3); g.typo.say(tx('SOI...', 'SCANNING...'), V(-1.5, 2.1, -1.2), { size: 0.45, fill: '#d9f0ff', fill2: '#6fb4d6', life: 1.4, front: true }); hud.set({ comic: { id: ++cardId, kind: 'csi', title: tx('GIÁM ĐỊNH HIỆN TRƯỜNG', 'CRIME SCENE ANALYSIS'), lines: [tx(`Độ sạch: ${o.clean}%`, `Cleanliness: ${o.clean}%`), tx(`Ngày thứ ${o.day}`, `Day ${o.day}`)] } }); } },
    { t: 1.9, f: () => { for (let i = 0; i < 10; i++) g.vfx.glints(V(-5 + i * 1.1, 0.2, -0.5 + (i % 3)), 2, 0.4, 0.24, '#bff6ff', i * 0.12); } },
    { t: 3.5, f: () => { hud.set({ comic: null }); m.anim.play(o.pass ? C.momStand : C.momHip, 0.15); m.setFace(o.pass ? { MTH_Fun: 0.5 } : { BRW_Angry: 1, EYE_Angry: 0.8, MTH_Angry: 0.9 }, true); m.root.rotation.y = 0; g.sfx.duck(0.1, 0.8, 0.6); g.typo.say(tx('...', '...'), V(Mp.x + 0.45, 1.9, Mp.z + 0.2), { size: 0.35, fill: '#ffffff', fill2: '#cfc3df', life: 0.9 }); } },
  );
  if (o.pass) {
    cues.push(
      { t: 4.8, must: true, f: () => { toRoom(); m.root.rotation.y = -0.45; hud.set({ card: null }); g.sfx.tada(); m.anim.play(C.salute, 0.2); m.setFace({ EYE_Joy: 1, MTH_Joy: 1, BRW_Joy: 0.6 }, true); g.useTool('broom'); r.anim.play(o.gag % 2 ? C.dance : C.proud, 0.15); r.setFace({ EYE_Joy: 1, MTH_Joy: 1 }, true); h.yaw = 0.15; h.sync(); g.typo.say(tx('TẠM ĐƯỢC!', 'ACCEPTABLE!'), V(-0.2, 2.35, 0.8), { size: 0.66, fill: '#ffe08a', fill2: '#ff9a3c', life: 2, front: true }); for (let i = 0; i < 8; i++) g.vfx.glints(V(-0.3, 1, 0.9), 5, 1.6, 0.3, i % 2 ? '#ffe08a' : '#ffffff', i * 0.18); } },
      { t: 5.6, f: () => { if (o.gag % 3 === 0) { g.sfx.womp(); hud.set({ comic: { id: ++cardId, kind: 'neighbor', title: tx('CON NHÀ NGƯỜI TA', "THE NEIGHBOUR'S KID"), lines: [tx('“Tạm được. Nhưng con nhà bác Năm', '"Fine. But Aunt Five\'s kid'), tx('lau cả TRẦN NHÀ, vừa giải toán,', 'mopped the CEILING while doing calculus,'), tx('vừa đi làm lương 100 triệu.”', 'and earns $5,000 a month."')] } }); r.anim.play(C.facepalm, 0.1); r.setFace({ MTH_Sorrow: 1, BRW_Sorrow: 1 }, true); } else hud.set({ comic: { id: ++cardId, kind: 'report', title: tx('MẸ PHÁN', 'MUM SAYS'), lines: [o.quote] } }); } },
    );
  } else {
    const n = Math.min(3, o.counts);
    const words = n === 1 ? [tx('MỘT!', 'ONE!')] : n === 2 ? [tx('HAI!', 'TWO!'), tx('HAI RƯỠI...', 'TWO AND A HALF...')] : [tx('BA!!!', 'THREE!!!')];
    cues.push(
      { t: 4.8, must: true, f: () => { toRoom(); m.root.rotation.y = 0; m.anim.play(C.momCount, 0.08); m.setFace({ BRW_Angry: 1, EYE_Angry: 1, MTH_A: 1 }, true); eyes(g, '#ff3a2a', 1.6); g.useTool('none'); r.anim.play(C.beg, 0.1); r.setFace({ EYE_Close: 1, MTH_O: 1, BRW_Sorrow: 1 }, true); speed(g, 0.5, '#c01c24'); } },
      { t: 4.95, f: () => { g.sfx.drum(n); g.cam.shake(1); g.stage.post.impact([{ mode: 3, frames: 1 }, { mode: 4, frames: 1 }, { mode: 3, frames: 1 }], 0.5); g.typo.say(words[0], V(Mp.x - 0.35, 2.3, Mp.z + 0.3), { size: n === 3 ? 1.2 : 0.9, fill: '#ff4a2e', fill2: '#a81a12', life: 1.3, front: true }); hud.set({ comic: { id: ++cardId, kind: 'count', title: tx('MẸ ĐẾM', 'MUM IS COUNTING'), lines: [String(n)] } }); } },
      { t: 6.3, f: () => { speed(g, 0); if (words[1]) { g.sfx.drum(1); g.cam.shake(0.6); g.typo.say(words[1], V(Mp.x, 2.45, Mp.z + 0.3), { size: 0.5, fill: '#ffb14a', fill2: '#d8281f', life: 1.1, front: true }); } else if (n === 1) g.typo.say(tx('Mẹ đếm đến BA đấy!', 'I count to THREE!'), V(0, 2.25, 0.6), { size: 0.3, fill: '#ffffff', fill2: '#ffc928', life: 1.1, front: true }); r.anim.play(C.kneel, 0.2); r.setFace({ MTH_Sorrow: 1, BRW_Sorrow: 1 }, true); } },
    );
  }

  const s = new Seq(E, shots, cues, (t, dt) => {
    letter(g, t, E, 0.085);
    u.uDanger.value = !o.pass && t > 3.5 ? 0.6 : 0;
    if (o.entrance === 'bike' && bike && bike.visible && t < 1.6) {
      const k = clamp((t - 0.45) / 0.95, 0, 1), e = 1 - (1 - k) ** 2;
      bike.position.set(1.65 - e * 0.95, 0, -5.4 + e * 5.6); bike.rotation.y = -0.17 - sm(t, 1.15, 1.45) * 1.2; bike.rotation.z = Math.sin(t * 30) * 0.03;
      m.root.position.set(bike.position.x, 0.08, bike.position.z); m.root.rotation.y = bike.rotation.y;
      if (dt > 0) g.vfx.add({ t: FX.PUFF, p: V(bike.position.x, 0.2, bike.position.z - 0.8), v: V(0, 0.4, -1), s: 0.18, grow: 0.5, life: 0.5, c: '#cfc3df' });
    }
    if (o.entrance === 'ninja' && t < 0.9) { m.root.position.set(Mp.x, 6 * (1 - (t / 0.9) ** 2), Mp.z); m.root.rotation.y = (1 - t / 0.9) * 12; }
    if (o.entrance === 'giant' && t < 1.6) { const k = sm(t, 0.05, 0.6); m.root.position.set(-4.8, -9 + k * 4.6, -9.6); }
  }, () => {
    hud.set({ card: null, comic: null }); u.uDanger.value = 0; speed(g, 0);
    if (bike) g.stage.scene.remove(bike);
    clearMom(g); g.enemies.group.visible = true; g.powers.group.visible = true; r.parts.extra.visible = false;
    done();
  });
  s.focus = V(0.4, 0, 0);
  return s;
}

/* ================================================================ GAME OVER: UNLIMITED SLIPPER WORKS */
export function doomFinale(g: Game, done: () => void): Seq {
  const h = g.hero, r = g.stage.hero, m = prepMom(g);
  const Mp = V(0.9, 0, -0.6), Hp = V(-1.6, 0, 1.6);
  g.useTool('none'); g.enemies.group.visible = false; g.powers.group.visible = false; g.enemies.clear();
  h.p.copy(Hp); h.yaw = Math.atan2(Mp.x - Hp.x, Mp.z - Hp.z); h.sync(); r.anim.play(C.beg, 0); r.setFace({ EYE_Surprised: 1, BRW_Sorrow: 1, MTH_O: 1 }, true);
  m.root.position.copy(Mp); m.root.rotation.y = -0.75; m.anim.play(C.momPower, 0); m.setFace({ BRW_Angry: 1, EYE_Angry: 1, MTH_A: 1 }, true); eyes(g, '#ffd23a', 1.8);
  if (g.stage.apt.setDoor(1)) g.stage.shadows.staticDirty = true;
  const geo = slipper(true, '#f4e7bb', 1);
  const army = Array.from({ length: 56 }, (_, i) => {
    const mesh = toonMesh(geo, { layer: LAYER.DYNAMIC, outline: 1.8 }); mesh.visible = false; g.stage.scene.add(mesh);
    const a = (i * 2.399) % 6.283, ring = 1.2 + (i % 5) * 0.55;
    const home = V(Mp.x + Math.cos(a) * ring * 1.4, 1.1 + ((i * 7) % 11) * 0.2, Mp.z + Math.sin(a) * ring * 0.55 - 0.6);
    return { mesh, home, t0: 1.4 + i * 0.025, fire: 3.9 + (i % 28) * 0.03 };
  });
  const big = bigSlipperMesh('#ffc928', 1); big.visible = false; g.stage.scene.add(big);
  const shots: Shot[] = [
    { t: 0, d: 1.4, p: [[Mp.x - 0.9, 0.45, Mp.z + 2.0], [Mp.x - 0.6, 0.6, Mp.z + 1.6]], l: [[Mp.x, 1.2, Mp.z], [Mp.x, 1.45, Mp.z]], f: [40, 30], r: [0.14, 0.06], e: 'out', shake: 0.3 },
    { t: 1.4, d: 2.3, p: [[-3.9, 1.75, 2.9], [-3.2, 2.2, 3.5]], l: [[Mp.x, 1.55, Mp.z], [Mp.x - 0.4, 1.75, Mp.z]], f: [48, 58], r: [-0.08, 0.05], e: 'io', shake: 0.15 },
    { t: 3.7, d: 0.9, p: [[Hp.x + 0.5, 1.5, Hp.z + 1.4], [Hp.x + 0.3, 1.4, Hp.z + 1.2]], l: [[Hp.x, 1.0, Hp.z], [Hp.x, 1.0, Hp.z]], f: [36, 28], e: 'in' },
    { t: 4.6, d: 2.2, p: [[0.4, 1.9, 5.0], [0.2, 1.7, 4.4]], l: [[-1.0, 0.9, 0.8], [-1.2, 0.8, 0.9]], f: [46, 40], r: [0.1, -0.04], e: 'out', shake: 0.45 },
    { t: 6.8, d: 1.8, p: [[-1.2, 0.6, 3.8], [-1.3, 0.7, 3.4]], l: [[-1.6, 0.7, 1.6], [-1.6, 0.6, 1.6]], f: [38, 34], e: 'out' },
  ];
  const cues: Cue[] = [
    { t: 0.05, f: () => { g.sfx.rise(1.4); speed(g, 0.55, '#ffb52e'); card(tx('TUYỆT KỸ CUỐI CÙNG', 'ULTIMATE TECHNIQUE'), tx('VÔ HẠN DÉP CHẾ', 'UNLIMITED SLIPPER WORKS'), tx('“Thân ta là dép. Máu ta là nhựa tổ ong.”', '"I am the bone of my slipper."'), 'mom'); } },
    { t: 1.4, f: () => { speed(g, 0); g.sfx.boom(); g.cam.shake(0.9); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); m.anim.play(C.momThrowBoth, 0.12); hud.set({ card: null }); g.typo.say(tx('CHA CHA CHA!', 'BEHOLD!'), V(0, 3.0, -0.6), { size: 0.55, fill: '#ffe08a', fill2: '#ff9a3c', life: 1.6 }); } },
    ...army.slice(0, 20).map((a, i) => ({ t: a.t0, f: () => { g.sfx.swish(0, (i % 3 - 1) * 0.6); } })),
    { t: 3.7, f: () => { g.sfx.whistle(1); speed(g, 0.7, '#e3262e'); g.slowmo(0.6, 0.8); r.setFace({ EYE_Surprised: 1, MTH_O: 1 }, true); g.typo.say(tx('MẸ ƠIIII!', 'MOMMYYY!'), V(Hp.x - 0.3, 2.1, Hp.z), { size: 0.45, fill: '#ffffff', fill2: '#8fd0e6', life: 0.9, front: true }); } },
    ...Array.from({ length: 14 }, (_, i) => ({ t: 4.45 + i * 0.13, f: () => { g.sfx.slap(0, 1.4); g.cam.shake(0.8); const p = V(Hp.x + (Math.random() - 0.5) * 0.9, 0.6 + Math.random() * 1.2, Hp.z + 0.2); g.vfx.impact(p, V(-1, 0, 0.5), 0.8, '#ff9a3c'); if (i % 3 === 0) { g.typo.say(i % 2 ? 'BỐP!' : 'CHÁT!', p.clone().add(V(0, 0.4, 0.3)), { size: 0.4 + (i % 4) * 0.08, fill: '#ff4a2e', fill2: '#a81a12', life: 0.45 }); g.stage.post.impact([{ mode: i % 2 ? 3 : 1, frames: 1 }], 0.5); } } })),
    { t: 4.45, f: () => { r.anim.play(C.blown, 0); r.parts.extra.visible = true; for (const n of ['iris', 'hilite', 'white', 'line', 'lash']) if (r.parts[n]) r.parts[n].visible = false; speed(g, 0.4); } },
    { t: 6.8, must: true, f: () => { speed(g, 0); h.p.copy(Hp); h.sync(); r.anim.play(C.kneel, 0); r.anim.t = 0.4; big.visible = true; big.position.set(h.p.x, 1.95, h.p.z + 0.1); big.rotation.set(-0.3, 0.5, 0.2); big.scale.setScalar(2.2); g.sfx.womp(); g.typo.say(tx('TOANG.', 'WASTED.'), V(h.p.x, 1.5, h.p.z + 0.7), { size: 0.55, fill: '#cfc3df', fill2: '#7b5ad0', life: 3 }); } },
  ];
  const s = new Seq(8.6, shots, cues, (t, dt) => {
    letter(g, t, 8.6 + 3);
    for (const [i, a] of army.entries()) {
      if (t < a.t0 || t > 6.8) { a.mesh.visible = false; continue; }
      a.mesh.visible = true;
      if (t < a.fire) { const k = Math.min(1, (t - a.t0) / 0.35), e = 1 - (1 - k) ** 3; a.mesh.position.copy(Mp).setY(1.4).lerp(a.home, e); a.mesh.position.y += Math.sin(t * 4 + i) * 0.05; a.mesh.scale.setScalar(2.3 * e); a.mesh.lookAt(h.p.x, 1, h.p.z); }
      else { const k = Math.min(1, (t - a.fire) / 0.4); a.mesh.position.lerpVectors(a.home, V(h.p.x + Math.sin(i * 3.1) * 0.35, 0.5 + (i % 7) * 0.18, h.p.z), k * k); a.mesh.rotation.x += dt * 30; if (k >= 1) a.mesh.visible = false; if (dt > 0 && k < 1) g.vfx.add({ t: FX.STREAK, p: a.mesh.position, v: V(h.p.x - a.home.x, 0, h.p.z - a.home.z), s: 0.1, life: 0.12, c: '#ffb14a' }); }
    }
    if (t > 4.45 && t < 6.8) { h.p.set(Hp.x + Math.sin(t * 23) * 0.12 - (t - 4.45) * 0.1, Math.abs(Math.sin(t * 11)) * 0.5, Hp.z); h.yaw += dt * 9; }
  }, () => {
    hud.set({ card: null }); speed(g, 0);
    for (const a of army) g.stage.scene.remove(a.mesh);
    g.stage.scene.remove(big);
    h.p.y = 0; h.sync(); r.parts.extra.visible = false; for (const n of ['iris', 'hilite', 'white', 'line', 'lash']) if (r.parts[n]) r.parts[n].visible = true;
    clearMom(g); g.enemies.group.visible = true; g.powers.group.visible = true;
    done();
  });
  s.focus = V(-0.5, 0, 0.5);
  return s;
}

/* ================================================================ THE CAT AND THE VASE */
export function catVase(g: Game, done: () => void): Seq {
  const h = g.hero, r = g.stage.hero, cat = g.powers.cat, save = h.p.clone(), sy = h.yaw, catSave = g.powers.catP.clone();
  const T = V(-4.55, 0.44, 0.72);
  const vase = vaseMesh(); g.stage.scene.add(vase); vase.position.copy(T);
  cat.position.set(-5.15, 0.44, 0.62); cat.rotation.y = Math.PI / 2; cat.scale.setScalar(1.05);
  const Hs = V(-2.2, 0, 1.9); h.p.copy(Hs); h.yaw = Math.atan2(T.x - Hs.x, T.z - Hs.z); h.sync(); r.anim.play(C.idle, 0); g.useTool('broom'); r.setFace({ BRW_Angry: 0.3 }, true);
  g.enemies.group.visible = false;
  let broke = false;
  const smashIt = () => {
    if (broke) return; broke = true; vase.visible = false;
    const at = V(-4.0, 0.05, 1.05);
    g.field.addStain(at.x, at.z); g.field.addStain(at.x + 0.5, at.z + 0.3);
    for (let i = 0; i < 9; i++) { const [x, z] = g.field.spot(0.16, at, 1.2); g.field.addTrash(x, z); }
    g.plannedAdd(11);
  };
  const shots: Shot[] = [
    { t: 0, d: 1.2, p: [[-4.9, 0.8, 2.3], [-4.85, 0.75, 1.9]], l: [[-5.0, 0.72, 0.65], [-4.8, 0.68, 0.68]], f: [34, 26], e: 'out' },
    { t: 1.2, d: 1.4, p: [[-3.0, 0.35, 2.5], [-3.2, 0.3, 2.2]], l: [[-4.4, 0.6, 0.8], [-4.0, 0.2, 1.0]], f: [40, 36], r: [0.16, 0.06], e: 'lin' },
    { t: 2.6, d: 0.9, p: [[-1.4, 1.4, 3.6], [-1.6, 1.3, 3.4]], l: [[-3.2, 0.7, 1.4], [-3.4, 0.6, 1.3]], f: [44, 38], e: 'out' },
  ];
  const cues: Cue[] = [
    { t: 0.05, f: () => { g.sfx.meow(); card(tx('PHÁ HOẠI CẤP ĐỘ TỐI THƯỢNG', 'MAXIMUM SABOTAGE'), tx('MÈO MUN RA TAY', 'THE VOID CAT STRIKES'), tx('Nó nhìn thẳng vào mắt bạn…', 'It maintains eye contact…'), 'evo'); g.sfx.duck(0.2, 2, 0.6); } },
    { t: 0.95, f: () => { g.sfx.hit('plastic', 2); g.typo.say(tx('khều.', 'tap.'), V(-4.6, 0.95, 0.9), { size: 0.18, fill: '#ffffff', fill2: '#ffd1e6', life: 0.8 }); } },
    { t: 1.2, f: () => { hud.set({ card: null }); g.stage.post.u.uRB.value = 0.1; r.anim.play(C.startled, 0.3); r.setFace({ EYE_Surprised: 1, MTH_O: 1 }, true); g.sfx.stretch(1.2); g.typo.say(tx('KHÔÔÔNGGG!', 'NOOOOO!'), V(-2.6, 1.9, 1.6), { size: 0.48, fill: '#d9f0ff', fill2: '#6fb4d6', life: 1.3, front: true }); } },
    { t: 2.35, f: () => { g.stage.post.u.uRB.value = 0; g.beat(() => { smashIt(); g.sfx.smash(); g.sfx.splash(0.4); g.cam.shake(0.9); g.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.5); g.vfx.scraps(V(-4.0, 0.2, 1.05), 24, ['#2f6fb0', '#ff6fae', '#ffc928', '#fbf8f0'], 5); g.vfx.drops(V(-4.0, 0.2, 1.05), 18, V(0, 0, 0.5), 4); g.typo.say('XOẢNG!!', V(-3.8, 1.2, 1.3), { size: 0.6, fill: '#ff6a3c', fill2: '#d8281f', life: 1 }); }, 0.08, 0.1); } },
    { t: 2.75, f: () => { g.sfx.meow(); g.typo.say(tx('meo.', 'mew.'), V(-5.1, 1.2, 0.8), { size: 0.24, fill: '#ffffff', fill2: '#ffd1e6', life: 0.8 }); r.anim.play(C.facepalm, 0.2); } },
    { t: 3.49, must: true, f: smashIt },
  ];
  const s = new Seq(3.5, shots, cues, (t) => {
    letter(g, t, 3.5);
    const paw = sm(t, 0.75, 1.1);
    cat.position.x = -5.15 + paw * 0.2;
    if (!broke && t > 1.0) { const k = clamp((t - 1.0) / 1.35, 0, 1), e = k * k; vase.position.set(T.x + 0.55 * Math.min(1, k * 1.6), T.y + Math.sin(k * 2.2) * 0.12 - e * 0.5, T.z + k * 0.34); vase.rotation.z = -k * 3.4; }
    else if (!broke) vase.position.x = T.x + paw * 0.06;
  }, () => { smashIt(); hud.set({ card: null }); g.stage.scene.remove(vase); cat.scale.setScalar(1); g.powers.catP.copy(catSave); cat.position.copy(catSave); g.enemies.group.visible = true; g.resume(save, sy); done(); });
  s.focus = V(-4, 0, 1);
  return s;
}

export const isBossKind = (k: string) => (BOSSES as string[]).includes(k);
