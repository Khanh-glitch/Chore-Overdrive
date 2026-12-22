import * as THREE from 'three';
import { foley } from '../audio/Foley';
import { MOM_POSES, POSES } from '../actors/poses';
import { hud } from '../core/store';
import { ease, lerp, pick, rand, v3 } from '../core/math';
import { SFX_STYLE } from '../fx/words';
import type { Game } from '../Game';
import { shared } from '../render/toon';
import { ZONES } from '../world/Mess';
import { Sequence } from './Director';

/** Five seconds: sofa, phone, panic, broom. */
export function intro(g: Game): Sequence {
  const s = new Sequence(), d = g.dir, h = g.hero, S = v3(-0.6, 0, 1.2);
  s.at(0, () => {
    d.cut(); d.resetPost(); g.post.bars = 1; g.mood('#000000', 0);
    g.place(-4.25, -3.44, 0); h.equip('phone'); h.go(POSES.lie, 0); h.ch.setFace('calm'); g.poseRate = 12;
  });
  s.span(0, 2.35, (u) => d.shot(v3(lerp(-2.95, -3.15, u), lerp(1.25, 1.12, u), lerp(-1.25, -1.5, u)), v3(-4.3, 0.82, -3.35), lerp(42, 36, u), 0));
  s.at(0.35, () => { foley.phone(); hud.set({ chat: { from: 'Mẹ', text: '3 phút nữa mẹ về tới nhà nha con', id: hud.id() } }); });
  s.at(1.4, () => { foley.phone(); h.ch.setFace('blink'); hud.set({ chat: { from: 'Mẹ', text: 'Nhà sạch chưa?', id: hud.id() } }); });
  s.at(1.62, () => h.ch.setFace('calm'));
  s.at(2.2, () => foley.hush(0.2));
  s.at(2.35, () => {
    hud.set({ chat: null });
    h.equip(null); g.place(S.x, S.z, 0.12); h.go(POSES.panic, 0); h.ch.setFace('shock'); h.shiver = 3; g.poseRate = 24;
    g.cutin(1, '#1b2b6b', '#0d1436', '#dfe8ff');
    foley.boom(0.7); d.impact([2, 1], null, 0.5); d.shake(0.7); d.hitstop(0.08);
    hud.caption('3 PHÚT?!!', true, '#ffd426');
  });
  s.span(2.35, 3.15, (u) => { const c = g.eyes(lerp(1.0, 0.86, u), 0.08, 0.02); d.shot(c.p, c.t, 34, lerp(8, 4, u)); }, ease.out);
  s.at(3.15, () => { g.cutin(0); hud.caption(null); foley.swish(0.5); foley.heart(0.8); });
  s.span(3.15, 4.3, (u) => d.shot(v3(lerp(5.4, 4.3, u), 2.45, lerp(4.2, 3.9, u)), v3(lerp(-2.4, -1.4, u), 0.35, -0.9), 58, lerp(-3, 2, u)), ease.io);
  s.at(4.3, () => {
    h.shiver = 0; h.equip('broom'); h.go(POSES.stance, 0.05); h.ch.setFace('fierce');
    foley.swish(1); foley.snap(0.5); d.shake(0.45); d.punch(-6); d.lines(0.55, 0.5, '#fff7e6');
    g.shapes.arc(S.clone().setY(0.45), 0.1, { r: 1.7, roll: 0.35, life: 0.3, edge: '#ffd426' });
    g.smoke.burst(S.clone().setY(0.1), { n: 12, ring: true, size: 0.26, speed: 3.2, life: 0.6 });
    hud.caption('VÀO VIỆC!', true, '#5fe3d2');
  });
  s.span(4.3, 5.05, (u) => d.shot(S.clone().add(v3(1.05 - u * 0.1, 0.46, 2.35 - u * 0.15)), S.clone().add(v3(0, 1.06, 0)), 46, -9 + u * 3), ease.out);
  return s.finish(5.05, () => { hud.caption(null); g.go(); });
}

export type Fate = 'clean' | 'dirty' | 'broken';

/** Boss entrance, inspection, verdict. */
export function momReturns(g: Game, fate: Fate): Sequence {
  const s = new Sequence(), d = g.dir, h = g.hero, m = g.mom, D = v3(0.9, 0, -4.05), H = v3(0.35, 0, 1.5), post = g.post;
  const aura = foley.aura(), win = fate === 'clean';
  const left = [0, 1, 2].map((z) => g.mess.load(z) === 0);
  const mp = (x: number, y: number, z: number) => m.root.position.clone().add(v3(x, y, z));

  // ---- keys in the lock
  s.at(0, () => {
    d.resetPost(); d.blend(0.7); post.bars = 1; hud.caption(null);
    foley.hush(0.35); foley.ambience(false);
    g.place(H.x, H.z, Math.PI); h.equip('broom'); h.go(POSES.stance, 0.1); g.poseRate = 24; g.mood('#8d7bb0', 0);
  });
  s.span(0, 1.6, (u) => { d.shot(v3(lerp(1.75, 1.15, u), lerp(1.5, 1.05, u), lerp(2.9, -0.3, u)), v3(0.9, 1.12, -4.5), lerp(42, 30, u), 0); g.mood('#8d7bb0', u * 0.55); shared.uSunAmt.value = 1 - u * 0.5; }, ease.io);
  s.at(0.42, () => { foley.keys(18, 0.8); hud.caption(fate === 'broken' ? 'Mẹ nghe tiếng chén vỡ từ dưới bãi xe.' : 'Leng keng...'); });
  s.at(1.3, () => { foley.lock(); });
  s.at(1.6, () => {
    hud.caption(null); d.cut(); h.equip(null); g.place(H.x, H.z, Math.PI); h.go(POSES.panic, 0); h.ch.setFace('shock'); h.shiver = 3.5;
    g.cutin(1, '#16245c', '#0a0f2c', '#dfe8ff'); foley.heart(1);
  });
  s.span(1.6, 2.15, (u) => { const c = g.eyes(lerp(1.0, 0.8, u), -0.08, 0.02); d.shot(c.p, c.t, 32, -6 + u * 3); }, ease.out);
  s.at(2.0, () => foley.hush(0.2));

  // ---- the door
  s.at(2.18, () => {
    g.cutin(0); g.apt.setDoor(1, true);
    m.root.visible = true; m.root.position.copy(D); m.root.rotation.set(0, 0, 0); m.scale = 1.3; m.settle(); m.go(MOM_POSES.stand, 0); m.ch.setFace('glow'); m.ch.uni.uSil.value = 1; m.ch.uni.uSilCol.value.set('#170716');
    g.world.basket.visible = true; g.keyMode = 'back';
    d.shot(v3(1.45, 0.24, -1.15), v3(0.88, 1.42, -4.2), 46, -6);
    foley.door(); aura.set(0.9); d.impact([2, 1, 2], v3(0.9, 1.6, -4.4), 0.5); d.hitstop(0.09); d.shake(1.2); d.flash(0.8, '#fff0c8', 3); d.blur(0.12, 0.015);
    g.smoke.burst(v3(0.9, 0.2, -4.0), { n: 16, ring: true, size: 0.4, speed: 4, life: 0.9 });
    g.spr.burst(v3(0.9, 1.3, -4.2), { n: 26, kind: 'streak', stretch: 9, size: 0.05, speed: 9, dir: v3(0, 0, 1.2), color: ['#fff0c8', '#ffffff'], life: 0.5 });
    g.mood('#5a3f6e', 0.62);
  });
  s.at(2.62, () => g.banner('CUỐI CÙNG CŨNG TỚI', 'MẸ VỀ RỒI ĐÂY', '#ff2a3c', 'mid'));
  s.span(2.18, 3.3, (u) => d.shot(v3(1.45 - u * 0.12, 0.24, -1.15 - u * 0.25), v3(0.88, 1.42, -4.2), 46 - u * 3, -6 + u * 2), ease.out);
  s.beat(2.3, 5.2, 0.11, () => { g.spr.burst(mp(rand(-0.7, 0.7), rand(0.1, 0.8), 0.1), { n: 1, kind: 'streak', stretch: 9, size: 0.05, speed: 3.4, up: 3, dir: v3(0, 1.6, 0), color: ['#ff2a3c', '#ffb03d', '#7a1838'], life: 0.55 }); if (Math.random() < 0.3) d.shake(0.2); });
  const step = (t: number, z: number) => s.at(t, () => {
    m.root.position.z = z; foley.momStep(); d.shake(0.7); d.punch(-3); g.smoke.burst(mp(0, 0.05, 0.2), { n: 8, ring: true, size: 0.24, speed: 2.6, life: 0.6 }); g.shapes.ring(mp(0, 0.04, 0.1), 1.5, { life: 0.4, col: '#ffd2a0' });
  });
  step(3.3, -3.72); step(3.75, -3.32);
  s.span(3.3, 4.2, (u) => d.shot(v3(1.3, 0.34 + u * 0.1, -0.7), v3(0.88, 1.30, -3.5), 42, 3 - u * 3), ease.out);

  // ---- reveal + inspection
  s.at(4.2, () => { m.go(MOM_POSES.hipHand, 0.12); m.ch.setFace('suspicious'); aura.set(0.35); foley.cloth(); g.keyMode = 'cam'; });
  s.span(4.2, 4.45, (u) => { m.ch.uni.uSil.value = 1 - u; g.mood('#8d7bb0', 0.62 - u * 0.42); shared.uSunAmt.value = 0.5 + u * 0.4; });
  s.span(4.2, 5.0, (u) => d.shot(v3(1.65, 1.5, -1.35 + u * 0.05), v3(0.9, 1.42, -3.3), 38 - u * 3, 0), ease.out);
  s.at(5.0, () => { hud.set({ scan: [null, null, null] }); });
  const looks = [v3(-4.9, 0.1, -0.6), v3(-0.2, 0, 1.6), v3(4.7, 0.3, -1.0)];
  looks.forEach((L, i) => {
    const t = 5.0 + i * 0.62;
    s.at(t, () => { foley.slash(-0.5 + i * 0.5, 0.45); d.punch(5); });
    s.span(t, t + 0.6, (u) => d.shot(v3(0.7, 2.05, -2.7), L.clone().add(v3((u - 0.5) * 0.35, 0, 0)), 50 - u * 5, (i - 1) * 3));
    s.at(t + 0.3, () => { const a = [...(hud.get().scan ?? [null, null, null])]; a[i] = left[i]; hud.set({ scan: a }); if (left[i]) { foley.squeak(0.7); foley.sparkle(3); } else { foley.hit(1); foley.tock(1); d.shake(0.4); } });
  });
  const T = 6.95;
  s.at(T, () => { hud.set({ scan: null }); });

  if (win) {
    s.at(T, () => { m.ch.setFace('stern'); hud.caption('...'); aura.set(0.12); });
    s.span(T, T + 1.0, (u) => { const c = g.momEyes(lerp(1.25, 1.05, u), 0.12); d.shot(c.p, c.t, 32, 0); });
    s.at(T + 1.0, () => { m.ch.setFace('smile'); aura.stop(0.3); foley.sparkle(8); foley.ding(); hud.caption('Ừ. Được.', true, '#ffd426'); g.mood('#ffffff', 0); shared.uSunAmt.value = 1; g.spr.burst(m.headPoint(0, 1.4, 0.3), { n: 18, kind: 'star', size: 0.09, speed: 1.4, color: ['#ffffff', '#ffe14a', '#ff9ed0'], life: 1 }); });
    s.span(T + 1.0, T + 2.1, () => { const c = g.momEyes(1.05, 0.12); d.shot(c.p, c.t, 32, 0); });
    s.at(T + 2.1, () => { h.shiver = 0; h.go(POSES.thumb, 0); h.ch.setFace('cry'); g.place(H.x, H.z, Math.PI); hud.caption(null); foley.cloth(); });
    s.span(T + 2.1, T + 3.1, (u) => { const c = g.eyes(1.25 - u * 0.1, 0.1, -0.04); d.shot(c.p, c.t, 34, 3); }, ease.out);
    s.at(T + 3.1, () => { m.ch.setFace('stern'); m.go(MOM_POSES.point, 0.05); hud.caption('Mà... cơm nấu chưa con?', true, '#ff8a5c'); foley.tock(1); foley.hush(0.9, 0.2); });
    s.span(T + 3.1, T + 4.2, (u) => { const c = g.momEyes(lerp(1.3, 1.0, u), -0.1); d.shot(c.p, c.t, 34, -4); });
    s.at(T + 4.2, () => { hud.caption(null); h.go(POSES.panic, 0); h.ch.setFace('shock'); h.shiver = 4; g.cutin(1, '#1b2b6b', '#0d1436', '#dfe8ff'); foley.boom(0.85); d.impact([2, 1, 2], null, 0.5); d.hitstop(0.09); d.shake(0.9); });
    s.span(T + 4.2, T + 5.3, (u) => { const c = g.eyes(lerp(0.95, 0.8, u), 0.06, 0.02); d.shot(c.p, c.t, 34, 6 - u * 3); }, ease.out);
    return s.finish(T + 5.3, () => { g.cutin(0); h.shiver = 0; g.finish(true, fate); });
  }

  // ================================================================ ULTIMATE: the slipper
  const ev = (g.mess.evidence() ?? looks[1]).clone();
  s.at(T, () => { d.lines(0.7, 0.5, '#ffffff'); foley.suck(0.25); });
  s.span(T, T + 0.34, (u) => { d.shot(v3(lerp(0.7, ev.x + 0.55, u), lerp(2.05, 0.85 + ev.y, u), lerp(-2.7, ev.z + 1.0, u)), ev.clone().setY(ev.y + 0.12), lerp(50, 38, u), u * 8); }, ease.inQ);
  s.at(T + 0.34, () => { foley.hit(1); foley.boom(0.4); d.impact([3, 4], ev); d.shake(0.7); d.hitstop(0.06); hud.caption(fate === 'broken' ? 'CHÉN CỦA MẸ ĐÂU?' : 'CÁI GÌ ĐÂY?!', true, '#ff2a3c'); g.words.spawn('!?', ev.clone().add(v3(0.35, 0.75, 0)), { size: 0.5, life: 0.7, ...SFX_STYLE.mom }); });
  s.span(T + 0.34, T + 1.1, (u) => d.shot(ev.clone().add(v3(0.55 - u * 0.05, 0.85, 1.0 - u * 0.06)), ev.clone().setY(ev.y + 0.12), 38 - u * 2, 8), ease.out);

  const U = T + 1.1, sl = g.world.slipper;
  const hold = () => { const p = m.bone('mid1R'); sl.position.copy(p).add(v3(0, 0.12, -0.02)); };
  s.at(U, () => {
    hud.caption(null); post.bars = 1; m.root.position.set(0.75, 0, -2.9); m.settle(); m.go(MOM_POSES.wind, 0); m.ch.setFace('rage'); aura.set(1); g.poseRate = 24;
    g.banner('ULTIMATE', 'CHIẾC DÉP HỦY DIỆT', '#ff2a3c'); g.cutin(1, '#3c0410', '#c01228', '#ffd23e');
    foley.slipperCharge(1.45); foley.snap(0.8); sl.visible = true; sl.scale.setScalar(1.9); d.aim(null); g.mood('#5c1c34', 0.8); shared.uSunAmt.value = 0.2;
  });
  s.span(U, U + 0.7, (u) => { const c = g.momEyes(lerp(1.15, 0.92, u), 0.10); d.shot(c.p, c.t, 34, lerp(-14, -8, u)); hold(); sl.rotation.set(-1.9, 0.2, 0.4); }, ease.out);
  s.at(U + 0.7, () => { g.cutin(0); d.shake(0.6); });
  s.span(U + 0.7, U + 1.45, (u, _d, raw) => {
    hold(); sl.rotation.set(-1.9, 0.2, 0.4); sl.scale.setScalar(1.9 + u * 0.9);
    const p = m.root.position; d.shot(v3(p.x - 1.25 + u * 0.12, 0.42, p.z + 2.35 - u * 0.2), v3(p.x - 0.12, 1.55, p.z), 46, 9 - u * 3); d.shake(0.25 + raw * 0.5); d.aim(sl.position);
  }, ease.out);
  s.beat(U + 0.7, U + 1.45, 0.07, () => { const o = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); g.shapes.bolt(sl.position.clone().addScaledVector(o, 1.1), sl.position, { col: pick(['#ff2a3c', '#ffb03d']), width: 0.03 }); g.spr.burst(sl.position.clone().addScaledVector(o, 1.3), { n: 2, kind: 'streak', stretch: 7, size: 0.045, speed: 5, dir: o.clone().multiplyScalar(-2), color: ['#ffd23e', '#ff2a3c'], life: 0.25 }); });

  const R = U + 1.45, from = v3(), to = v3(H.x, 1.34, H.z - 0.15);
  s.at(R, () => {
    from.copy(m.bone('mid1R')).add(v3(0.35, -0.1, 0.5)); m.go(MOM_POSES.throw, 0.03); foley.slipperFly(1.0); d.shake(0.9); d.lines(1, 1.1, '#fff0c8'); d.flash(0.5, '#ffd23e', 9);
    h.equip(null); g.place(H.x, H.z, Math.PI); h.go(POSES.panic, 0); h.ch.setFace('shock'); h.shiver = 4; g.poseRate = 60;
  });
  s.span(R, R + 0.95, (_u, _d, raw) => {
    const k = Math.pow(raw, 1.5); sl.position.lerpVectors(from, to, k); sl.position.y += Math.sin(k * Math.PI) * 0.25;
    sl.rotation.set(0.3, raw * 40, 0.15); const dir = to.clone().sub(from).normalize();
    d.shot(sl.position.clone().addScaledVector(dir, -1.15).add(v3(0.35, 0.28, 0)), sl.position.clone().addScaledVector(dir, 2.4), 62, Math.sin(raw * 9) * 7); d.aim(to);
    g.spr.burst(sl.position, { n: 3, kind: 'streak', stretch: 9, size: 0.06, speed: 6, dir: dir.clone().multiplyScalar(-1.4), color: ['#ffffff', '#ffd23e', '#ff2a3c'], life: 0.3 });
    if (Math.random() < 0.5) g.shapes.ring(sl.position.clone(), 0.8, { life: 0.25, col: '#fff0c8', tilt: new THREE.Euler(Math.PI / 2, 0, 0) });
  });
  s.at(R + 0.68, () => { foley.hush(0.36, 0.02); d.slow(0.3, 0.22); });
  // BOP
  const K = R + 0.95;
  s.at(K, () => {
    aura.stop(0.05); d.cut(); d.shot(v3(H.x + 2.0, 1.05, H.z + 0.9), v3(H.x, 1.15, H.z - 0.1), 46, 7); d.apply(0);
    h.shiver = 0; h.ch.setFace('dizzy'); h.go(POSES.hurt, 0);
    foley.slap(); d.impact([2, 1, 4, 1], v3(H.x, 1.35, H.z - 0.2), 0.52); d.hitstop(0.1); d.shake(1.25); d.punch(-10); d.blur(0.18, 0.03);
    g.words.spawn('BỐP!!!', v3(H.x - 0.1, 1.95, H.z - 0.5), { size: 0.95, life: 0.85, ...SFX_STYLE.mom, cast: true, yaw: -0.2, roll: 0.14, shake: 0.05 });
    g.spr.burst(to, { n: 40, kind: 'streak', stretch: 10, size: 0.08, speed: 13, color: ['#ffffff', '#ffd23e', '#ff2a3c'], life: 0.5, drag: 3 });
    g.smoke.burst(to, { n: 18, size: 0.42, speed: 6, life: 0.8, kind: 'fire' }); g.shapes.ring(to, 2.8, { life: 0.4, col: '#ffffff', tilt: new THREE.Euler(Math.PI / 2, 0, 0) });
  });
  // ... into the fourth wall
  const F = v3(0.55, 1.46, 4.12);
  s.at(K + 0.5, () => { d.shot(F, v3(0.6, 1.25, 0), 62, 0); m.go(MOM_POSES.hipHand, 0); m.ch.setFace('stern'); m.root.position.set(0.7, 0, -1.6); m.settle(); sl.visible = false; g.mood('#8d7bb0', 0.2); shared.uSunAmt.value = 0.9; d.lines(0.8, 0.3, '#ffffff'); foley.dash(); });
  s.span(K + 0.5, K + 0.8, (u) => { h.root.position.set(lerp(H.x, F.x, u), Math.sin(u * Math.PI) * 0.7, lerp(H.z, 3.56, u)); h.root.rotation.set(u * Math.PI * 4, 0, 0); d.shot(F, v3(0.6, 1.25, 0), 62, 0); }, ease.in);
  s.at(K + 0.8, () => { h.root.rotation.set(0, 0, 0); h.root.position.set(F.x, 0, 3.56); h.settle(); h.go(POSES.splat, 0); foley.hit(1); foley.plastic(); foley.snap(0.7); d.shake(0.9); d.hitstop(0.09); d.flash(0.35, '#ffffff', 9); });
  s.at(K + 1.25, () => { foley.scrub(); });
  s.beat(K + 1.3, K + 2.1, 0.2, () => foley.squeak(0.5));
  s.span(K + 1.25, K + 2.35, (u) => { h.root.position.y = -u * 1.75; h.root.rotation.z = u * 0.12; }, ease.in);
  s.at(K + 2.2, () => foley.bag());
  return s.finish(K + 2.6, () => g.finish(false, fate));
}

export const ZONE_NAMES = ZONES;
