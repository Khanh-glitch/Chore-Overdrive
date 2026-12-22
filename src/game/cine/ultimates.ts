import * as THREE from 'three';
import { foley } from '../audio/Foley';
import { POSES, type KeyPose } from '../actors/poses';
import { clamp, ease, lerp, pick, rand, v3 } from '../core/math';
import { SFX_STYLE } from '../fx/words';
import type { Game } from '../Game';
import { shared } from '../render/toon';
import { BIN, ROOM } from '../world/Apartment';
import { lerpM } from '../world/Mess';
import { Sequence } from './Director';

export const ULTS = [
  { kicker: 'HÚT BỤI', title: 'ĐỊA BẠO THIÊN TINH', short: 'RÁC & BỤI', hue: '#8a55e0', cols: ['#130726', '#4c1c94', '#f1e6ff'] },
  { kicker: 'THỦY ĐỘN', title: 'ĐẠI HỒNG THỦY LAU SÀN', short: 'VẾT BẨN', hue: '#2f9be8', cols: ['#06163f', '#1560c4', '#d8f5ff'] },
  { kicker: 'BÍ THUẬT', title: 'TỐC BIẾN RỬA BÁT', short: 'CHÉN BÁT', hue: '#e8b400', cols: ['#0d0a14', '#2a2140', '#ffffff'] },
] as const;

/** Storm-style opener: hero isolated on focus lines, eyes first. */
function cutIn(s: Sequence, g: Game, i: number, dur = 0.66) {
  const d = g.dir, U = ULTS[i];
  s.at(0, () => {
    d.cut(); d.resetPost(); g.post.bars = 1;
    g.hero.equip(null); g.hero.go(POSES.surgeon, 0); g.hero.ch.setFace('focus'); g.poseRate = 24;
    g.cutin(1, U.cols[0], U.cols[1], U.cols[2]);
    g.banner(U.kicker, U.title, U.hue);
    foley.suck(0.34); foley.slash(0, 0.7);
    d.aim(null);
  });
  s.span(0, dur, (_u, _dt, raw) => { const c = g.eyes(lerp(0.80, 0.60, ease.outQ(raw)), lerp(0.16, 0.07, raw), 0.0); d.shot(c.p, c.t, 28, lerp(-13, -7, ease.out(raw))); });
  s.at(0.34, () => { g.hero.ch.setFace('fierce'); foley.sparkle(2); d.shake(0.25); g.spr.burst(g.eyes(0.4).t.clone(), { n: 1 }); });
  s.at(dur, () => { g.cutin(0); });
}

// =========================================================================================================================
/** Vacuum: Chibaku Tensei. */
export function ultVacuum(g: Game): Sequence {
  const s = new Sequence(), d = g.dir, h = g.hero, M = v3(-0.5, 0, -1.75), C = v3(-0.5, 1.95, 0.45);
  const can = g.world.vacuum, bag = g.world.bag;
  const turb = foley.turbine();
  const at = (x: number, y: number, z: number) => M.clone().add(v3(x, y, z));
  const cp = v3(0.42, 0, 0.55);
  g.mess.core.copy(C);
  s.at(0, () => g.place(M.x, M.z, 0));
  cutIn(s, g, 0);

  // canister slams down
  s.at(0.66, () => { h.go(POSES.slam, 0); h.ch.setFace('shout'); can.visible = true; can.rotation.set(0, -0.35, 0); can.position.copy(M).add(cp).setY(1.5); });
  s.span(0.66, 1.1, (u) => d.shot(at(lerp(1.75, 1.6, u), 0.34, lerp(2.5, 2.2, u)), at(0.3, 0.52, 0.2), 46, lerp(9, 5, u)), ease.out);
  s.span(0.66, 0.74, (u) => { can.position.y = lerp(1.5, 0, u); }, ease.in);
  s.at(0.74, () => {
    foley.stomp(); d.shake(0.75); d.hitstop(0.05); d.punch(-5);
    g.smoke.burst(at(cp.x, 0.08, cp.z), { n: 12, ring: true, size: 0.3, speed: 3.6, life: 0.6 });
    g.shapes.ring(at(cp.x, 0.05, cp.z), 1.7, { life: 0.4 });
    g.words.spawn('RẦM!', at(0.95, 0.72, 0.75), { size: 0.42, life: 0.5, ...SFX_STYLE.vac, yaw: -0.4 });
  });
  s.span(0.74, 0.95, (u) => { const q = 1 - 0.22 * Math.sin(u * Math.PI); can.scale.set(1 / q, q, 1 / q); });

  // starter cord, turbine lights
  s.at(1.12, () => { h.go(POSES.yank, 0.06); h.ch.setFace('fierce'); foley.cord(); turb.set(0.3); });
  s.span(1.12, 1.56, (u) => d.shot(at(-1.7, 1.0, 2.3), at(lerp(0.0, 0.1, u), 1.02, 0.1), 40, -6), ease.out);
  s.at(1.2, () => { d.shake(0.35); g.spr.burst(can.position.clone().setY(0.35), { n: 10, color: ['#ffd426', '#ff8a2a'], speed: 5, size: 0.07, kind: 'streak', stretch: 4 }); });

  // nozzle to the ceiling
  s.at(1.56, () => { h.equip('nozzle'); h.go(POSES.raise, 0.08); g.hose.visible = true; h.wind.set(0, 15, 0); h.shiver = 1.4; turb.set(0.62); foley.cloth(); });
  s.span(1.56, 2.16, (u) => { d.shot(at(lerp(1.25, 1.05, u), 0.3, lerp(2.55, 2.3, u)), at(-0.1, 1.42, 0), 46, lerp(10, 7, u)); g.mood('#5b4a86', u * 0.55); shared.uSunAmt.value = 1 - u * 0.6; }, ease.out);
  s.beat(1.6, 2.2, 0.05, () => g.spr.burst(at(rand(-0.8, 0.8), 0.1, rand(-0.6, 0.8)), { n: 2, kind: 'streak', stretch: 8, size: 0.035, speed: 5, up: 3, dir: v3(0, 1.4, 0), color: ['#ffffff', '#c79bff'], life: 0.35 }));
  s.at(1.96, () => { foley.slash(0, 0.5); foley.suck(0.3); });
  s.span(1.96, 2.2, (u) => { const a = h.tip(-0.66); g.core.group.position.lerpVectors(a, C, u); g.core.set(lerp(0.03, 0.15, u), 0.4, 1); }, ease.out);

  // the whole flat gets pulled off the floor
  s.at(2.2, () => { g.mess.lift(); d.shake(0.5); foley.boom(0.35); g.dir.flash(0.35, '#c79bff', 7); });
  const angry = (a: number, b: number) => s.beat(a, b, 0.085, (i) => {
    const r = g.core.radius, o = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
    g.shapes.bolt(C.clone().addScaledVector(o, r), C.clone().addScaledVector(o, r + rand(0.6, 1.5)), { col: pick(['#b98cff', '#8a55e0', '#ffffff']), width: 0.035 });
    g.spr.burst(C.clone().addScaledVector(o, 2.6), { n: 2, kind: 'streak', stretch: 9, size: 0.04, speed: 7, dir: o.clone().multiplyScalar(-2), color: ['#ffffff', '#d9c2ff'], life: 0.3 });
    if (i % 2) g.smoke.burst(v3(C.x + rand(-3, 3), 0.1, C.z + rand(-2, 2)), { n: 1, kind: 'dust', size: 0.22, speed: 1.5, up: 2, rise: 7, life: 0.6 });
    d.shake(0.22 + r * 0.55);
  });
  angry(2.25, 4.75);
  s.span(2.2, 4.75, (u) => { g.core.set(lerp(0.15, 0.80, Math.pow(u, 1.25)), 0.4 + u * 0.6, C.y); turb.set(0.62 + u * 0.38); g.mood('#777399', 0.33 + u * 0.27); shared.uSunAmt.value = 0.54 - u * 0.25; });
  s.span(2.2, 3.55, (u) => { d.shot(v3(lerp(3.6, 2.8, u), lerp(3.05, 2.45, u), lerp(5.6, 5.05, u)), C.clone().add(v3(0, -0.77, -0.4)), lerp(57, 50, u), lerp(-3, 3, u)); d.aim(C); g.poseRate = 60; }, ease.io);
  s.at(2.3, () => d.lines(0.42, 1.2, '#efe4ff'));
  s.span(3.55, 4.15, (u, _d, raw) => { d.shot(v3(C.x + 0.5, 5.6 - raw * 0.7, C.z + 1.3), v3(C.x, 1.2, C.z), 48, u * 50); d.aim(C); }, ease.io);

  // claw ... breath ... fist
  s.at(4.15, () => { h.equip(null); g.hose.visible = false; h.go(POSES.claw, 0); h.ch.setFace('fierce'); g.poseRate = 24; h.shiver = 2.4; });
  s.span(4.15, 4.75, (u) => d.shot(at(lerp(0.95, 0.72, u), 1.12, lerp(1.55, 1.3, u)), at(-0.1, 1.56, 0.1), 42, lerp(-10, -5, u)), ease.out);
  s.at(4.75, () => { foley.hush(0.50); turb.stop(0.05); h.shiver = 0; d.slow(0.25, 0.42); h.wind.set(0, 2, 0); });
  s.span(4.75, 4.86, (u) => d.shot(at(0.18, 1.66, lerp(1.35, 1.12, u)), at(-0.16, 1.72, 0.3), 30, -3));
  s.at(4.805, () => { h.go(POSES.fist, 0.02); h.ch.setFace('shout'); });

  // RUT!
  s.at(4.87, () => {
    d.cut(); d.shot(v3(2.5, 0.75, 3.9), C.clone().add(v3(0.1, -0.12, -0.2)), 52, 4);
    g.stage.cam.position.copy(d.cam.p); d.apply(0);
    foley.boom(1.15); foley.snap(0.7);
    d.impact([2, 1, 4, 1], C); d.hitstop(0.1); d.shake(1.2); d.punch(-9); d.blur(0.16, 0.02);
    g.words.spawn('RÚT!', C.clone().add(v3(0.25, -0.1, 1.15)), { size: 1.5, life: 1.05, ...SFX_STYLE.vac, cast: true, yaw: -0.28, roll: 0.1, shake: 0.03 });
    g.mess.crush();
  });
  s.span(4.87, 4.95, (u) => { g.core.set(lerp(0.80, 0.0, u), 1, C.y); }, ease.in);
  s.at(4.95, () => {
    g.core.set(0, 0);
    d.flash(0.9, '#ffffff', 6); d.shake(1.2);
    g.smoke.burst(C, { n: 34, size: 0.72, speed: 7.5, life: 1.05, kind: 'white', spread: 0.3, rise: -0.4, drag: 4 });
    g.smoke.burst(C, { n: 16, size: 0.5, speed: 5, life: 0.9, kind: 'dark', spread: 0.3, rise: -0.6 });
    g.spr.burst(C, { n: 46, kind: 'streak', stretch: 10, size: 0.07, speed: 13, color: ['#ffffff', '#c79bff', '#ffd426'], life: 0.5, drag: 3 });
    g.spr.burst(C, { n: 18, kind: 'star', size: 0.22, speed: 7, color: ['#ffffff', '#ffd426'], life: 0.7 });
    g.shapes.ring(C, 4.6, { life: 0.5, col: '#ffffff' }); g.shapes.ring(v3(C.x, 0.05, C.z), 5.2, { life: 0.6, col: '#d9c2ff' });
    g.shapes.ring(C, 3.6, { life: 0.45, col: '#c79bff', tilt: new THREE.Euler(1.2, 0, 0.4) });
    h.ch.setFace('grin'); h.wind.set(0, 0, 0);
  });
  s.span(4.95, 5.35, (u) => { g.mood('#4a3a7c', 0.93 * (1 - u)); shared.uSunAmt.value = lerp(0.1, 1, u); });
  s.span(4.95, 5.85, (u) => d.shot(v3(2.5 + u * 0.5, 0.75 + u * 0.2, 3.9 + u * 0.2), C.clone().add(v3(0.1, -0.12 - u * 0.25, -0.2)), 52 + u * 3, 4 - u * 4), ease.out);

  // one bag, one bow
  const B = v3(BIN.x - 0.72, 0, BIN.z + 0.55);
  s.at(5.85, () => { bag.visible = true; can.visible = false; bag.rotation.y = 0.35; foley.cloth(); });
  s.span(5.85, 7.05, (u) => d.shot(v3(B.x - 0.75 + u * 0.12, 0.34, B.z + 2.15 - u * 0.25), v3(B.x + 0.22, 0.42, B.z), 40, 4 - u * 2), ease.out);
  s.span(5.85, 6.12, (u) => bag.position.set(B.x, lerp(3.0, 0, u), B.z), ease.in);
  s.at(6.12, () => {
    foley.bag(); d.shake(0.5); d.hitstop(0.05);
    g.smoke.burst(v3(B.x, 0.06, B.z), { n: 10, ring: true, size: 0.22, speed: 2.6, life: 0.55 });
    g.words.spawn('BỊCH!', v3(B.x - 0.55, 0.82, B.z + 0.15), { size: 0.34, life: 0.6, ...SFX_STYLE.small, yaw: 0.3, roll: -0.1 });
  });
  s.span(6.12, 6.5, (u) => { const q = 1 - 0.34 * Math.exp(-u * 4) * Math.cos(u * 15); bag.scale.set(1.25 / Math.sqrt(q), 1.25 * q, 1.25 / Math.sqrt(q)); });
  s.at(6.52, () => { g.spr.burst(v3(B.x + 0.16, 0.78, B.z + 0.2), { n: 1, kind: 'glint', size: 0.62, speed: 0, life: 0.5, color: '#ffffff', glow: 1.6, spread: 0 }); foley.sparkle(4); });
  return s.finish(7.05, () => { can.visible = false; can.scale.setScalar(1); g.endUlt(0); });
}

// =========================================================================================================================
const pedalUp: KeyPose = { ...POSES.pedal, thighL: [-96, 0, 6], shinL: [74, 0, 0], hips: [4, 18, 0] };

/** Water release: the great mopping flood. */
export function ultFlood(g: Game): Sequence {
  const s = new Sequence(), d = g.dir, h = g.hero, M = v3(-2.7, 0, 0.75), Y = Math.PI / 2;
  const at = (f: number, y: number, side: number) => v3(M.x + f, y, M.z + side);     // f = forward (+x), side = +z
  const bucket = g.world.bucket, board = g.world.board, W = g.wave, water = foley.flood();
  const Z = 0.55, E = v3(2.0, 0, 1.0);
  let X = -11;
  s.at(0, () => g.place(M.x, M.z, Y));
  cutIn(s, g, 1);

  // stomp the pedal
  s.at(0.66, () => { h.equip('mop'); h.go(pedalUp, 0); bucket.visible = true; bucket.position.copy(at(0.74, 0, -0.10)); bucket.rotation.y = 0; bucket.scale.setScalar(1.12); water.set(0.12); });
  s.span(0.66, 1.12, (u) => d.shot(at(1.5, 0.36, 1.35 - u * 0.12), at(0.46, 0.40, -0.05), 42, -8 + u * 3), ease.out);
  s.at(0.78, () => {
    h.go(POSES.pedal, 0.035); foley.stomp(); foley.splash(0.4); d.shake(0.55); d.hitstop(0.045); d.punch(-5);
    g.spr.burst(at(0.74, 0.42, -0.1), { n: 22, kind: 'drop', size: 0.07, stretch: 2.2, speed: 4.2, up: 1.8, gravity: 11, color: ['#bff0ff', '#5cc6ff', '#ffffff'], life: 0.7, pop: false });
    g.smoke.burst(at(0.74, 0.38, -0.1), { n: 7, kind: 'foam', size: 0.17, speed: 2, up: 1.6, life: 0.6 });
  });
  s.span(0.78, 1.0, (u) => { const q = 1 - 0.24 * Math.sin(u * Math.PI * 1.5) * (1 - u); bucket.scale.set(1.12 / q, 1.12 * q, 1.12 / q); });

  // wring it out: RAC RAC RAC
  s.at(1.12, () => { h.equip('cloth'); h.go(POSES.wring, 0); h.shiver = 3; foley.wring(10, 0.5); g.poseRate = 24; });
  s.span(1.12, 1.66, (u) => {
    d.shot(at(1.18 - u * 0.12, 1.22, 0.42), at(0.30, 1.10, 0.0), 32, 7 - u * 3);
    h.tools.cloth.rotation.x += 0.4; const k = Math.sin(u * 22) * 0.02;
    h.pose.hL = [0.13, 1.13 + k, 0.40]; h.pose.hR = [-0.13, 1.03 - k, 0.40];
  }, ease.out);
  s.beat(1.14, 1.62, 0.1, (i) => {
    g.words.spawn('RẮC', at(0.62, 1.32 - (i % 2) * 0.24, (i % 2 ? 0.36 : -0.30) + rand(-0.04, 0.04)), { size: 0.13, life: 0.26, ...SFX_STYLE.water, roll: rand(-0.3, 0.3), yaw: rand(-0.3, 0.3) });
    g.spr.burst(at(0.46, 1.04, rand(-0.1, 0.1)), { n: 5, kind: 'drop', size: 0.03, stretch: 2, speed: 1.4, gravity: 9, color: ['#bff0ff', '#5cc6ff'], life: 0.5, pop: false });
    d.shake(0.24);
  });

  // overhead, smash, geyser
  s.at(1.66, () => { h.shiver = 0; h.equip('mop'); h.go(POSES.overhead, 0.05); h.ch.setFace('shout'); foley.dash(); });
  s.span(1.66, 2.2, (u) => d.shot(at(2.5, 0.3, 1.75), at(lerp(0.0, 0.5, u), lerp(1.25, 0.72, u), 0), 48, -9 + u * 5), ease.io);
  s.at(1.88, () => h.go(POSES.smash, 0.035));
  s.at(1.915, () => {
    foley.splash(1); foley.boom(0.55); water.set(0.5); d.shake(0.95); d.hitstop(0.07); d.impact([4, 3], at(1.2, 0.3, 0)); d.punch(-7);
    g.smoke.burst(at(1.25, 0.15, 0), { n: 20, kind: 'foam', size: 0.42, speed: 5.4, up: 2, life: 0.85 });
    g.spr.burst(at(1.25, 0.2, 0), { n: 44, kind: 'drop', size: 0.11, stretch: 2.4, speed: 8, up: 2, gravity: 13, color: ['#bff0ff', '#5cc6ff', '#ffffff'], life: 0.9, pop: false });
    g.shapes.ring(at(1.25, 0.05, 0), 3, { life: 0.5, col: '#bfeaff' });
    g.words.spawn('ÀO!!', at(1.0, 1.35, 0.55), { size: 0.62, life: 0.55, ...SFX_STYLE.water, yaw: -0.2 });
  });

  // it rises behind him
  s.at(2.2, () => { bucket.visible = false; g.poseRate = 60; h.ch.setFace('grin'); d.shake(0.5); });
  s.span(2.2, 3.05, (u) => {
    X = lerp(-10.5, -5.6, u); W.set(X, lerp(0.4, 2.5, u), 1); water.set(0.5 + u * 0.4);
    d.shot(v3(lerp(1.5, 1.1, u), 0.42, lerp(2.9, 3.2, u)), v3(lerp(-3.2, -4.0, u), lerp(1.0, 1.55, u), -0.1), lerp(50, 58, u), lerp(4, -5, u));
    h.wind.set(9 * u, 3, 0); d.shake(0.25 + u * 0.35);
  }, ease.io);
  s.at(2.5, () => d.lines(0.35, 0.6, '#d8f5ff'));
  // take off: hop onto the mop, land on the crest
  s.at(2.86, () => { h.equip(null); h.go(POSES.surf, 0.1); board.visible = true; foley.dash(); });
  const hop = v3();
  const ride = (k: number) => {
    const c = W.crest(Z, 0.62, hop);
    h.root.position.set(lerp(M.x, c.x, k), lerp(0, c.y + 0.03, k) + Math.sin(k * Math.PI) * 0.9, lerp(M.z, Z, k));
    h.root.rotation.set(0, Y, 0);
    board.position.copy(h.root.position).add(v3(0.1, -0.02, 0)); board.rotation.set(0, 0, -Math.PI / 2 + 0.10);
  };
  s.span(2.86, 3.05, (u) => ride(u * 0.55));
  const foam = (dt: number, k = 1) => {
    if (dt <= 0 || k < 0.03) return;
    for (let i = 0; i < (k > 0.6 ? 2 : 1); i++) {
      const p = W.lip(rand(ROOM.z0 + 0.1, ROOM.z1 - 0.1));
      // Keep the moving foam on the visible room side of the far wall.
      if (p.x > ROOM.x1 + 0.18) continue;
      g.smoke.add(p, v3(rand(1.8, 4.3) * k, rand(-1, 1.25) * k, 0), rand(0.18, 0.40) * k, rand(0.34, 0.60), 'foam', -3);
      if (Math.random() < 0.55 * k) g.spr.burst(p, { n: 1, kind: 'drop', size: 0.08 * k, stretch: 2, speed: 4, dir: v3(1.4, 0.3, 0), gravity: 11, color: '#bff0ff', life: 0.6, pop: false });
    }
  };
  const cleanWake = () => {
    g.apt.floorU.uWaveX.value = W.frontBase();
    g.stage.mirror = clamp((X + 4) / 5); g.apt.floorU.uMirror.value = g.stage.mirror;
    g.mess.flood((z) => W.front(z), (st) => {
      g.spr.burst(st.p.clone().setY(0.1), { n: 5, kind: 'star', size: 0.13, speed: 2.4, up: 2, color: ['#ffffff', '#bff0ff'], life: 0.5 });
      foley.squeak(0.3, g.pan(st.p));
    });
  };
  // Build a continuous push through the kitchen, then let the trailing water
  // narrow and drain past the far edge. Hold the room-side camera until it's clear.
  const dismount = 4.34, washEnd = 4.64, drainEnd = 5.05, land = 5.08;
  let takeoff: THREE.Vector3 | null = null;
  const wallRun = ROOM.x1 - 0.72;
  const lastHeight = 2.5 + Math.sin(9) * 0.12;
  s.span(3.05, washEnd, (_u, dt, raw) => {
    X = lerp(-5.6, wallRun, Math.pow(raw, 1.12));
    W.set(X, 2.5 + Math.sin(raw * 9) * 0.12, 1);
    if (s.t <= dismount || takeoff === null) ride(clamp(0.55 + raw * 6));
    foam(dt); water.set(0.95);
    cleanWake(); d.shake(0.32);
  });
  s.span(3.05, 3.78, (u) => { const c = h.root.position; d.shot(v3(c.x + lerp(4.6, 5.0, u), 0.55, lerp(3.4, 2.7, u)), v3(c.x + 0.3, c.y * 0.72 + 0.25, c.z - 0.2), lerp(54, 50, u), lerp(-7, 5, u)); d.aim(h.root.position); });
  s.at(3.1, () => { d.lines(0.5, 1.6, '#eafaff'); g.words.spawn('XOẠTTT!', v3(-3.0, 2.3, 1.8), { size: 0.72, life: 0.7, ...SFX_STYLE.water, yaw: -0.5, rise: 0.3 }); });
  s.at(3.78, () => { h.ch.setFace('shout'); foley.slash(0.2, 0.6); });
  s.span(3.78, drainEnd, (u) => {
    const tight = g.stage.cam.aspect < 1.05;
    const focus = clamp(X + 0.12, -1.5, 4.3);
    d.shot(v3(lerp(0.3, 3.1, u), tight ? 5.6 : 4.2, tight ? 8.5 : 7.0), v3(focus, 0.62, -0.20), tight ? 58 : 52, lerp(-4, -1, u));
    d.aim(v3(focus + 0.4, 0.8, 0));
  });
  s.span(washEnd, drainEnd, (u, dt) => {
    if (s.t >= land) return;
    X = lerp(wallRun, ROOM.x1 + 6.2, u);
    W.set(X, lerp(lastHeight, 0.06, ease.out(u)), lerp(1, 0.55, u));
    foam(dt, (1 - u) * 0.68);
    cleanWake(); water.set(0.95 * (1 - u));
  });
  // Step off into the cleaned wake instead of holding the surfer aloft when
  // the wave has gone. The playable landing location remains the original one.
  s.span(dismount, drainEnd, (u) => {
    if (s.t >= land) return;
    takeoff ??= h.root.position.clone();
    const q = ease.io(u);
    h.root.position.set(lerp(takeoff.x, E.x - 1.5, q), takeoff.y * (1 - u * u) + 0.18 * Math.sin(Math.PI * u), lerp(takeoff.z, E.z, q));
    board.position.copy(h.root.position).add(v3(0.1, -0.02, 0));
    board.rotation.z = lerp(-Math.PI / 2 + 0.10, -0.35, q);
  });
  s.at(5.01, () => { foley.hush(0.58, 0.05); water.stop(0.12); });
  const clearWave = () => {
    W.set(-20, 0); board.visible = false; g.apt.dirt.wipeTo(ROOM.x1);
    g.apt.floorU.uWaveX.value = -99; g.stage.mirror = 1; g.apt.floorU.uMirror.value = 1;
  };

  // Deliberately later than the last movement span. Sequence evaluates cues first
  // on the crossing tick; use the time guard below as well for a larger frame.
  s.at(land, () => {
    clearWave(); g.smoke.clear(); h.equip('mop'); h.go(POSES.slideEnd, 0); h.ch.setFace('grin');
    h.wind.set(0, 0, 0); g.place(E.x - 1.5, E.z, Y + 0.5); d.flash(0.27, '#edfbff', 8); g.poseRate = 60;
  });
  s.span(land, 5.46, (u) => { h.root.position.set(lerp(E.x - 1.5, E.x, u), 0, E.z); }, ease.out);
  s.span(land, 5.52, (u) => d.shot(v3(E.x + 0.65, 0.83, E.z + 2.6 - u * 0.15), v3(E.x - 0.15, 0.89, E.z), 40, 4), ease.out);
  s.at(5.23, () => { foley.squeak(1); g.words.spawn('KÉT...', v3(E.x + 0.7, 0.95, E.z + 0.5), { size: 0.30, life: 0.9, ...SFX_STYLE.water, yaw: -0.2, roll: -0.08 }); });
  s.at(5.52, () => {
    foley.ding(); foley.sparkle(8, 0.05); foley.boom(0.5);
    d.flash(0.84, '#ffffff', 9); d.impact([1, 1, 3], v3(E.x, 0.7, E.z), 0.36); d.hitstop(0.09); d.shake(0.5); d.punch(-6);
    g.words.spawn('SÁNG!', v3(E.x - 0.55, 1.52, E.z - 0.4), { size: 0.95, life: 1.25, ...SFX_STYLE.water, cast: true, yaw: 0.22, roll: 0.08 });
    g.spr.burst(v3(E.x, 0.6, E.z), { n: 20, kind: 'star', size: 0.2, speed: 5, color: ['#ffffff', '#bff0ff', '#ffe14a'], life: 0.7 });
  });
  s.every((t) => { if (t >= land && W.mesh.visible) clearWave(); });
  s.beat(5.5, 6.7, 0.055, () => g.spr.burst(v3(rand(-5, 6), 0.03, rand(-3.6, 3)), { n: 1, kind: 'glint', size: rand(0.25, 0.7), speed: 0, spread: 0, color: '#ffffff', glow: 1.5, life: 0.4 }));
  s.span(5.52, 6.75, (u) => d.shot(v3(E.x + 0.65 + u * 0.3, 0.83 + u * 0.18, E.z + 2.45 + u * 0.42), v3(E.x - 0.15 - u * 0.23, 0.89, E.z - 0.1), 40 + u * 3, 4 - u * 4), ease.io);
  return s.finish(6.75, () => { clearWave(); g.endUlt(1); });
}

// =========================================================================================================================
/** Thousand plates. */
export function ultPlates(g: Game): Sequence {
  const s = new Sequence(), d = g.dir, h = g.hero, M = v3(4.89, 0, -3.02), post = g.post;
  const pile = g.mess.piles.find((p) => p.big)!;
  const fwd = v3(0, 0, -1);
  const P = pile.pcs, F = P.map((_, i) => {
    const a = (i / P.length) * Math.PI * 2 * 3.3, r = 0.55 + (i % 7) * 0.17;
    return new THREE.Matrix4().compose(v3(M.x + Math.cos(a) * r * 1.35, 1.35 + Math.sin(a) * r * 0.62 + (i % 3) * 0.12, M.z - 0.55 - (i % 5) * 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-1.2, 1.2), rand(0, 6), rand(-1.2, 1.2))), v3(1.25, 1.25, 1.25));
  });
  const A = P.map((q) => q.cur.clone());

  // ------- manga page: glove, eyes, stance
  s.at(0, () => {
    d.cut(); d.resetPost(); g.place(M.x, M.z, Math.PI); h.equip(null); h.go(POSES.gloveL, 0); h.ch.setFace('focus'); g.poseRate = 24;
    g.cutin(3, '#0d0a14', '#0d0a14', '#0d0a14'); d.shot(v3(M.x, 9, M.z), v3(M.x, 10, M.z - 1), 30);
    foley.gloveStretch(1.22); h.shiver = 1.2;
  });
  s.every((t) => {
    if (t > 1.72) return;
    const c = g.stage.panelCams, cuff = h.bone('cuffL'), e = g.eyes(0.62, 0.05, 0.01), k = clamp(t / 1.3);
    const look = (i: number, p: THREE.Vector3, q: THREE.Vector3, fov: number, roll: number) => { c[i].position.copy(p); c[i].up.set(0, 1, 0); c[i].lookAt(q); c[i].rotateZ(roll); c[i].fov = fov; c[i].updateProjectionMatrix(); c[i].updateMatrixWorld(); };
    look(0, cuff.clone().addScaledVector(fwd, 0.78 - k * 0.12).add(v3(0.10, 0.06, 0)), cuff.clone().add(v3(0.02, 0.02, 0)), 30, 0.12);
    look(1, e.p, e.t, 25 - k * 3, -0.09);
    look(2, M.clone().addScaledVector(fwd, 1.75).add(v3(0.55, 0.34, 0)), M.clone().add(v3(0, 1.08, 0)), 46, -0.12);
    g.words.face = c[0];
  });
  s.span(0, 0.16, (u) => { post.panels = u; }, ease.outQ);
  s.at(0.02, () => foley.slash(-0.6, 0.6));
  s.at(0.42, () => foley.slash(0, 0.75)); s.span(0.42, 0.58, (u) => { post.panels = 1 + u; }, ease.outQ);
  s.at(0.6, () => h.ch.setFace('fierce'));
  s.at(0.82, () => foley.slash(0.6, 0.9)); s.span(0.82, 0.98, (u) => { post.panels = 2 + u; }, ease.outQ);
  s.span(0, 1.3, (u) => { const k = u * 0.15; h.cuffL.set(-0.72 * k, 0.72 * k, 0.30 * k); h.pose.hR = [0.06, 1.20 - k * 0.8, 0.42]; }, ease.out);
  // PHAT!
  s.at(1.3, () => {
    h.shiver = 0; foley.snap(1.25); d.shake(0.8); d.impact([2, 1], null, 0.55); d.hitstop(0.08);
    g.words.spawn('PHẶT!', h.bone('cuffL').add(v3(0.03, 0.16, -0.12)), { size: 0.17, life: 0.6, ...SFX_STYLE.plate, cast: true, yaw: 0.2, roll: 0.16, rise: 0.02 });
    h.ch.setFace('shout');
  });
  s.span(1.3, 1.62, (u) => { const k = -0.05 * Math.exp(-u * 5) * Math.cos(u * 30); h.cuffL.set(-0.72 * k, 0.72 * k, 0.3 * k); });
  s.at(1.72, () => {
    post.panels = 0; g.cutin(0); g.words.face = null; h.cuffL.set(0, 0, 0); post.fade = 1; post.bars = 1; g.mood('#000000', 1); shared.uSunAmt.value = 0; foley.hush(0.34);
    g.banner(ULTS[2].kicker, ULTS[2].title, ULTS[2].hue, 'mid');
  });

  // ------- blackout: only blades of foam and a hero who is never where he was
  s.at(2.04, () => { post.fade = 0; g.poseRate = 60; g.mess.dishMood.value.w = 0; });
  let beats = 0;
  s.beat(2.06, 3.78, (i) => Math.max(0.048, 0.135 - i * 0.0055), (i) => {
    beats = i;
    if (i) g.ghosts.snap(i % 3 ? '#8fe6ff' : '#ffffff', 0.22);
    const side = i % 2 ? 1 : -1, x = M.x + side * rand(0.25, 1.15), y = rand(0, 0.85), z = M.z + rand(-0.15, 0.65);
    h.root.position.set(x, y, z); h.root.rotation.y = Math.PI + side * rand(0.3, 1.5); h.settle();
    h.go([POSES.washA, POSES.washB, POSES.washC][i % 3], 0); h.ch.setFace(i % 4 === 3 ? 'shout' : 'fierce');
    const c = v3(M.x + rand(-0.8, 0.8), 1.3 + rand(-0.5, 0.5), M.z - 0.3);
    for (let k = 0; k < 2; k++) g.shapes.arc(c.clone().add(v3(rand(-0.4, 0.4), rand(-0.3, 0.3), 0.3)), rand(0, 6), { r: rand(0.9, 1.9), roll: rand(-1.6, 1.6), pitch: rand(-1.2, 1.2), dir: side, life: 0.2, edge: '#8fe6ff', glow: 1.35 });
    g.spr.burst(c, { n: 7, kind: 'bubble', size: 0.07, speed: 2.8, color: ['#ffffff', '#bff0ff'], life: 0.6 });
    g.spr.burst(c, { n: 5, kind: 'streak', stretch: 12, size: 0.045, speed: 10, color: '#ffffff', life: 0.18 });
    foley.slash(side * 0.5, 0.8 + i * 0.03); foley.dish(side * 0.6, 0.8 + i * 0.03, 0.16);
    d.shot(v3(M.x + rand(-0.35, 0.35), 1.25 + rand(-0.15, 0.25), M.z + 3.1 - i * 0.03), v3(M.x, 1.22, M.z - 0.4), 52 - i * 0.5, rand(-13, 13));
    d.punch(3); d.shake(0.3);
  });
  s.span(2.06, 3.3, (u) => { P.forEach((q, i) => { lerpM(A[i], F[i], ease.io(clamp(u * 1.6 - (i / P.length) * 0.6)), q.cur); }); pile.hp = pile.max * (1 - u); });
  s.span(2.4, 3.86, (_u, dt) => { const m = new THREE.Matrix4().makeRotationY(dt * 3.5); P.forEach((q) => q.cur.multiply(m)); });

  // ------- silence, back turned
  s.at(3.8, () => { foley.hush(0.42); d.slow(0.12, 0.34); g.place(M.x, M.z + 0.55, Math.PI); h.go(POSES.backturn, 0); h.ch.setFace('blink'); g.poseRate = 24; });
  s.span(3.8, 3.84, () => d.shot(v3(M.x + 0.25, 0.85, M.z + 3.3), v3(M.x, 1.12, M.z), 44, -3));
  s.at(3.845, () => {
    foley.boom(1); foley.slash(0, 1.4);
    d.impact([1, 2, 1, 1], v3(M.x, 1.1, M.z), 1.3); d.hitstop(0.1); d.shake(0.9); d.blur(0.1, 0.02);
  });
  s.at(3.95, () => { g.mess.washed(); d.flash(0.8, '#ffffff', 7); });
  s.span(3.95, 4.3, (u) => { g.mood('#000000', 1 - u); shared.uSunAmt.value = u; });

  // ------- the mountain stacks itself
  const N = P.length, T0 = 4.05, T1 = 5.2;
  s.at(T0, () => { foley.dishRun(26, T1 - T0, 1.1); d.shot(v3(3.75, 2.0, -0.55), v3(4.85, 1.12, -4.0), 40, 3); });
  s.span(T0, T1, (_u, _d, raw) => { P.forEach((q, i) => { const k = clamp((raw * 1.12 - (i / N) * 0.86) / 0.24); if (k > 0) lerpM(F[i], q.b, ease.back(k), q.cur); }); });
  s.span(3.95, 5.3, (u) => d.shot(v3(3.55 + u * 0.35, 1.75, -0.45 - u * 0.55), v3(4.9, 1.08, -3.9), 42 - u * 4, 4 - u * 4), ease.io);
  // DING!
  s.at(5.3, () => {
    foley.ding(); foley.sparkle(5, 0.1); d.hitstop(0.07); d.shake(0.22); d.flash(0.4, '#ffffff', 9);
    g.words.spawn('ĐING!', v3(5.62, 1.78, -3.5), { size: 0.62, life: 1.2, ...SFX_STYLE.plate, yaw: -0.2, roll: 0.12 });
    for (const x of [4.05, 4.47, 5.31, 5.73]) g.spr.burst(v3(x, 1.32 + rand(0, 0.3), -4.0), { n: 1, kind: 'glint', size: 0.55, speed: 0, spread: 0, color: '#ffffff', glow: 1.6, life: 0.55 });
    g.spr.burst(v3(4.9, 1.5, -3.9), { n: 16, kind: 'star', size: 0.12, speed: 2.4, color: ['#ffffff', '#ffe14a'], life: 0.8 });
    h.root.rotation.y = -0.35; h.settle(); h.go(POSES.thumb, 0); h.ch.setFace('grin');
  });
  s.span(5.3, 6.45, (u) => d.shot(v3(3.9 + u * 0.25, 1.38, -0.85 + u * 0.1), v3(4.95, 1.2, -3.6), 38, 0), ease.out);
  return s.finish(6.45, () => { void beats; g.endUlt(2); });
}
