import * as THREE from 'three';
import { P } from './actors/hero';
import { MP, slipperParts } from './actors/mom';
import { pose } from './actors/rig';
import { ease, lerp, rand, TAU } from './core/math';
import type { Game } from './game';
import { build } from './gfx/geo';
import { atlas } from './gfx/textures';
import { caster, charMat, G, LAYER_DYN, lineMat, toonMesh } from './gfx/toon';
import { PAL, SP } from './gfx/vfx';
import { faceShot, rel } from './ults';

const SLEEP = pose({ hip: [0, -0.2, 0], hipR: [-88, 0, 0], spine: [8, 0, 0], chest: [8, 0, 0], head: [26, 24, 0], fl: [0.13, 0.53, 0.72, -64, 20], fr: [-0.1, 0.55, 0.66, -70, -24], kl: [0.2, 1, 0], kr: [-0.2, 1, 0], hl: [0.36, 0.3, -0.42], el: [1, 0.3, 0], cl: 0.3, hr: [-0.02, 0.86, -0.18], er: [-1, 0.4, 0], cr: 0.3 });
const HERO = pose({ hip: [0, -0.03, 0], hipR: [0, -22, 0], spine: [-2, 6, 0], chest: [-8, 10, 0], neck: [2, 0, 0], head: [-6, 14, 2], fl: [0.17, 0, 0.12, 0, 16], fr: [-0.19, 0, -0.1, 0, -34], w: [-0.19, 1.33, 0.0, 200, 26, 90], gr: 1, gp: [0.08, -0.32], hl: [0.23, 0.95, 0.05], el: [1, 0.1, -0.7], cl: 0.95, hlR: [0, 0, 28] });
const TIE = pose({ hip: [0, -0.02, 0], chest: [-8, 0, 0], head: [12, 0, 0], fl: [0.15, 0, 0.03, 0, 14], fr: [-0.15, 0, 0, 0, -14], hl: [0.15, 1.52, -0.17], hr: [-0.15, 1.52, -0.17], el: [1, 0.25, 0.4], er: [-1, 0.25, 0.4], cl: 0.9, cr: 0.9 });
const SPIN = (a: number) => pose({ hip: [0, -0.06, 0], hipR: [0, a * 0.06, 0], chest: [-6, 0, 0], fl: [0.2, 0, 0.1, 0, 16], fr: [-0.2, 0, -0.08, 0, -24], w: [0, 1.5, 0.3, a, 8, 0], gl: 1, gr: 1, gp: [0.1, -0.1] });
const SLAM = pose({ hip: [0, -0.22, 0.02], hipR: [12, 0, 0], spine: [8, 0, 0], chest: [6, 0, 0], head: [-26, 0, 0], fl: [0.26, 0, 0.18, 0, 22], fr: [-0.26, 0, -0.16, 0, -34], w: [-0.3, 0.72, 0.3, 0, 90, 0], gr: 1, gp: [0.4, 0.32], er: [-1, 0, -0.3], hl: [0.4, 0.72, 0.28], el: [1, 0.2, -0.4], cl: 1 });
const SEIZA = pose({ hip: [0, -0.55, -0.02], hipR: [4, 0, 0], spine: [2, 0, 0], chest: [2, 0, 0], head: [8, 0, 0], fl: [0.085, 0.075, -0.2, 82, 0], fr: [-0.085, 0.075, -0.2, 82, 0], kl: [0.1, 0, 1], kr: [-0.1, 0, 1], hl: [0.13, 0.46, 0.2], hr: [-0.13, 0.46, 0.2], el: [1, 0, -0.6], er: [-1, 0, -0.6], cl: 0.9, cr: 0.9 });
const CHEER = pose({ hip: [0, 0.16, 0], hipR: [-8, 0, 0], chest: [-14, 0, 0], head: [-12, 0, 0], fl: [0.2, 0.14, -0.1, 30, 14], fr: [-0.16, 0.24, -0.16, 40, -14], hl: [0.34, 1.82, 0.08], hr: [-0.34, 1.82, 0.08], el: [1, -0.2, -0.3], er: [-1, -0.2, -0.3], cl: 1, cr: 1 });
const KO = pose({ hip: [0, -0.7, 0], hipR: [-90, 0, 0], head: [-6, 14, 0], fl: [0.24, 0.42, 0.5, -30, 20], fr: [-0.24, 0.06, 0.68, -80, -20], kl: [0.3, 1, 0], kr: [-0.3, 1, 0], hl: [0.62, 0.05, -0.3], hr: [-0.6, 0.05, -0.36], el: [0, 1, 0], er: [0, 1, 0], cl: 0.2, cr: 0.2 });

export function titleShot(g: Game) {
  const h = g.hero;
  g.rig.hand = 0.8; h.step = 24; h.pos.set(-1.25, 0, -1.35); h.yaw = 0.34; h.prop('broom'); h.setFace('fight'); h.key(HERO, 0.01); h.update(0.02);
  const q = g.begin(1e9, () => undefined); g.barTo = 0; h.wind.set(0, 0, 0);
  q.span(0, 1e9, (_, t) => {
    const s = Math.sin(t * 0.16), port = g.rig.cam.aspect < 1;
    g.rig.shot(port ? { p: [-1.05 + s * 0.12, 0.42, 1.9], l: [-1.25, 1.52, -1.35], f: 38, r: 0.02 } : { p: [-1.3 + s * 0.2, 0.3, 1.42], l: [-1.98 + s * 0.05, 1.12, -1.4], f: 43, r: 0.035 });
    h.wind.set(6 + Math.sin(t * 1.3) * 5, 2.4 + Math.sin(t * 2.1) * 1.5, 3);
  });
}

export function intro(g: Game) {
  const { hero: h, rig, vfx: fx, snd } = g, u = g.pipe.u;
  const t = g.begin(7.0, () => { h.pos.set(-1.2, 0, 1.3); h.yaw = 0; g.beginPlay(); rig.resume(0.6); });
  g.skippable = true;
  h.pos.set(-5.32, 0, 0.0); h.yaw = 0; h.prop(null); h.key(SLEEP, 0.01); h.setFace('shut'); h.update(0.02);
  // nap
  rig.move(t, 0, 1.95, { p: [-3.35, 1.35, 1.5], l: [-5.15, 0.62, -0.25], f: 36, r: 0.03 }, { p: [-3.7, 1.2, 1.05], l: [-5.2, 0.66, -0.35], f: 31, r: 0 }, ease.io2);
  t.at(0.35, () => { snd.buzz(); g.set({ phone: g.mode === 'classic' ? 'Mẹ về tới đầu ngõ rồi nghen. 3 phút nữa có mặt.' : 'Mẹ đi làm nha. Nhà bừa là biết tay. Chủ Nhật mẹ tổng kiểm tra!' }); }); t.at(0.55, () => snd.message());
  // oh no
  t.at(1.95, () => { h.setFace('panic'); snd.impact(0.6); rig.shake(0.9); g.spdTo = 1; u.uSpdCol.value.set(0.1, 0.08, 0.2); g.set({ phone: null }); fx.words.emit('MẸ VỀ?!', { x: -4.95, y: 1.18, z: -0.62 }, { h: 0.24, fill: '#ff3b46', life: 0.75, vy: 0.02 }); });
  t.span(1.95, 2.8, (k) => rig.shot(faceShot(g, lerp(0.95, 0.62, ease.out3(k)), 30, { x: 0.1, y: 0.05, r: 0.2 - k * 0.12 })));
  // the crime scene
  t.at(2.8, () => { g.spdTo = 0; u.uSpdCol.value.set(1, 0.98, 0.94); snd.gust(); });
  t.span(2.8, 3.55, (k) => { rig.shot({ p: [lerp(-2.4, 0.6, k), 1.35, 3.1], l: [lerp(-5.6, 4.4, k), lerp(0.35, 1.0, k), lerp(-0.6, -3.4, k)], f: 54, r: Math.sin(k * Math.PI) * 0.12 }); u.uRad.value = Math.sin(k * Math.PI) * 0.05; }, ease.io3);
  // Cut away to the actual culprit: a paw-print, a blink, then back to the hero.
  t.at(3.55,()=>{g.cat.sit(0);snd.meow();const p=g.cat.pos;fx.words.emit('…?',{x:p.x,y:p.y+.56,z:p.z},{h:.14,fill:'#ffe690',life:.5});});
  t.span(3.55,4.0,(k)=>{const p=g.cat.pos;rig.shot({p:[p.x+1.18-.12*k,p.y+.47,p.z+1.2],l:[p.x,p.y+.18,p.z],f:42,r:-.04});u.uRad.value=0;});
  // headband
  t.at(4.0, () => { h.pos.set(-1.2, 0, 1.0); h.yaw = 0; h.key(TIE, 0.01); h.setFace('shut'); h.update(0.02); h.wind.set(0, 1, -4); });
  t.span(4.0, 5.0, (k) => rig.shot({ p: rel(g, 0.16, 1.5, lerp(1.3, 0.98, k)), l: rel(g, 0, 1.53, 0), f: 31, r: -0.04 }));
  t.at(4.42, () => { snd.wring(); h.key(pose({ hl: [0.26, 1.54, -0.1], hr: [-0.26, 1.54, -0.1], head: [4, 0, 0] }, TIE), 0.06, ease.out3); rig.shake(0.3); });
  t.at(4.66, () => { h.setFace('rage'); g.flash(0.6, 9); snd.glint(); g.spdTo = 0.8; });
  // broom kata, slam
  t.at(5.0, () => { h.prop('broom'); g.spdTo = 0; h.play([0, 1, 2, 3, 4].map((i) => ({ t: i * 0.13, p: SPIN(i * 200) }))); h.setFace('shout'); });
  for (let i = 0; i < 4; i++) t.at(5.02 + i * 0.13, () => { snd.sweep(i % 3); const [x, , z] = rel(g, 0, 0, 0.1); fx.arcs.emit({ x, y: 1.5, z }, new THREE.Quaternion(), i * 3.4, i * 3.4 + 3.6, 0.5, 1.05, [1.05, 0.78, 0.3], 0.26, 0); });
  t.span(5.0, 6.35, (k) => rig.shot({ p: [lerp(-0.2, -0.5, k), lerp(0.42, 0.24, ease.out3(k)), lerp(3.7, 3.35, k)], l: [-1.2, 1.12, 1.0], f: 46, r: lerp(0.1, -0.04, k) }));
  t.at(5.54, () => { h.key(SLAM, 0.05, ease.in2); snd.hush(0.07); });
  t.at(5.62, () => { const p = rel(g, -0.3, 0, 0.3); snd.impact(0.9); snd.smash(); rig.shake(1.1); fx.rings.emit({ x: p[0], y: 0, z: p[2] }, 3); fx.puffs.emit({ x: p[0], y: 0.05, z: p[2] }, { n: 16, size: 0.3, spread: 0.5, vel: 4, up: 0.5, life: 0.75 }); fx.words.emit('DỌN!', { x: -1.95, y: 1.75, z: 1.2 }, { h: 0.95, fill: '#ffd426', life: 0.95, vy: 0.05, roll: 0.1 }); g.impact([0.5, 0.45], { inner: 0.32 }); });
}

/* ================================================================== Boss: Mẹ */

let props: { light: THREE.Mesh; slip: THREE.Group } | null = null;
function stage(g: Game) {
  if (!props) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([6.38, 0.02, 0.13, 6.38, 0.02, 1.13, -1.6, 0.02, 1.95, -1.6, 0.02, -0.35], 3)); geo.setIndex([0, 2, 1, 0, 3, 2]);
    const light = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uInk: G.uInk }, vertexShader: 'varying float vX; void main(){ vX=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vX; uniform float uInk; void main(){ gl_FragColor=vec4(uInk>.5?vec3(1.):vec3(1.22,1.02,.66),uInk>.5?1.:.82); }' }));
    light.renderOrder = 2;
    const slip = toonMesh(build(slipperParts()), charMat({ map: atlas() }), lineMat({ px: 3 }));
    caster(slip, LAYER_DYN); props = { light, slip };
  }
  g.scene.add(props.light, props.slip); props.light.visible = props.slip.visible = false; props.slip.scale.setScalar(1);
  return props;
}

export function finale(g: Game, win: boolean, end: () => void) {
  const { hero: h, mom: m, rig, vfx: fx, snd, room, mess } = g, u = g.pipe.u, S = stage(g);
  const t = g.begin(30, () => { g.barTo = 0; end(); after(g, win); });
  const bang = 2.1; let c = 4.35;
  h.pos.set(0.7, 0, 0.72); h.yaw = Math.PI / 2; h.prop(null); h.setFace('sweat'); h.key(SEIZA, 0.01); h.update(0.02); fx.clear();
  m.root.visible = true; m.pos.set(6.1, 0, 0.63); m.yaw = -Math.PI / 2; m.setFace('cold'); m.backlit(1); m.key(MP.stand, 0.01); m.slipper.visible = false; m.basket.visible = true; m.root.visible = false;
  window.setTimeout(() => { if (g.seq === t) g.skippable = true; }, 900);

  // key in the lock
  rig.move(t, 0, 1.45, { p: [5.2, 1.18, 1.62], l: [6.36, 1.04, 0.98], f: 30, r: 0.05 }, { p: [5.42, 1.12, 1.45], l: [6.36, 1.04, 0.99], f: 24, r: 0 }, ease.out2);
  t.at(0.1, () => { snd.keys(0.3); g.darkTo = 0.18; }); t.at(0.95, () => { snd.lock(); rig.shake(0.25); });
  t.span(1.45, bang, (k) => rig.shot({ p: rel(g, 0.18, 0.86, lerp(1.0, 0.86, k)), l: rel(g, 0, 0.98, 0.1), f: 30, r: -0.05 })); t.at(1.5, () => { snd.hush(0.55); snd.heart(1); });
  // door
  t.at(bang, () => { snd.release(); snd.door(); rig.shake(1.1); g.flash(0.9, 5, [1, 0.96, 0.82]); room.hall.visible = true; S.light.visible = true; m.root.visible = true; m.shadow.visible = true; g.darkTo = 0.46; fx.puffs.emit({ x: 6, y: 0.05, z: 0.63 }, { n: 9, size: 0.24, spread: 0.5, vel: 2.4, up: 0.4, life: 0.8, dir: { x: -2.6, y: 0, z: 0 } }); });
  t.span(bang, bang + 0.16, (k) => { room.door.rotation.y = -1.78 * ease.out3(k); });
  rig.move(t, bang, 3.3, { p: [2.55, 0.26, 1.5], l: [6.3, 1.12, 0.6], f: 46, r: -0.07 }, { p: [2.95, 0.3, 1.36], l: [6.3, 1.1, 0.6], f: 41, r: -0.03 }, ease.out3);
  t.at(bang + 0.55, () => { snd.momStep(1); rig.shake(0.5); g.card('Trùm cuối', 'Mẹ Đã Về'); }); t.at(bang + 1.0, () => { snd.momStep(1); rig.shake(0.55); });
  const eyes = () => { const b = m.rig.b.head; return [1, -1].map((s) => new THREE.Vector3(s * 0.036, 0.096, 0.13).applyMatrix4(b.matrixWorld)); };
  t.span(3.3, c, (k) => rig.shot({ p: [lerp(4.75, 5.0, k), 1.26, lerp(1.0, 0.9, k)], l: [6.1, 1.36, 0.63], f: lerp(30, 25, k), r: 0.05 }));
  t.at(3.62, () => { snd.glint(); for (const e of eyes()) fx.sparks.emit(e, { n: 1, k: SP.star, size: 0.17, vel: 0, up: 0, life: 0.6, spread: 0, c: [1.5, 1.3, 0.9] }); });

  const dirt = g.reason === 'dirt', left = mess.items.find((i) => i.st === 'idle')?.p ?? mess.bunnies[0]?.p ?? (mess.stains[0] ? new THREE.Vector3(mess.stains[0].x, 0, mess.stains[0].z) : null) ?? new THREE.Vector3(3.9, 1.1, -3.6);
  const spot = g.reason === 'rug' ? new THREE.Vector3(-2.5, 0.08, 0.9) : left.clone();
  if (g.reason === 'dirt' || g.reason === 'rug') {
    // the inspection
    t.at(c, () => { g.set({ scan: true, card: null }); snd.scan(); g.darkTo = 0; m.root.visible = false; m.shadow.visible = false; });
    const K: [number, number, number][] = [[3.9, 0.9, -3.6], [-2.4, 0.5, -3.7], [-5.4, 0.4, 0.2], [-1.0, 0.1, 2.9]], a = c;
    K.slice(1).forEach((k1, i) => t.span(a + i * 0.62, a + (i + 1) * 0.62, (k) => rig.shot({ p: [5.7, 1.42, 0.66], l: [0, 1, 2].map((q) => lerp(K[i][q], k1[q], k)) as [number, number, number], f: 47, r: 0 }), ease.io2));
    c += 1.92; t.at(a + 1.0, () => snd.scan());
    t.at(c, () => { g.set({ scan: false }); m.root.visible = true; m.shadow.visible = true; });
  }

  if (win) {
    m.key(MP.scan, 0.01);
    t.at(c, () => { snd.hush(0.4); m.key(MP.scan, 0.01); g.darkTo = 0.3; m.backlit(0.75); });
    t.span(c, c + 1.35, (k) => rig.shot({ p: [lerp(4.85, 5.05, k), 1.33, 0.82], l: [6.1, 1.35, 0.63], f: 25, r: 0.02 }));
    for (let i = 0; i < 3; i++) t.at(c + 0.3 + i * 0.36, () => snd.tick(1)); t.at(c + 0.7, () => m.key(MP.scan2, 0.2, ease.io2));
    const y = c + 1.35;
    t.at(y, () => { m.setFace('smile'); m.backlit(0); m.light.set(-0.55, 0.55, 0.5).normalize(); m.key(MP.proud, 0.12, ease.outBack); g.darkTo = 0; g.flash(0.9, 4, [1, 0.95, 0.8]); snd.ding(); fx.words.emit('NGOAN!', { x: 5.5, y: 1.72, z: 1.05 }, { h: 0.5, fill: '#ffd426', life: 1.3, vy: 0.04, roll: 0.09 }); });
    t.span(y, y + 1.4, (k) => { rig.shot({ p: [lerp(4.55, 4.75, k), 1.22, lerp(0.98, 0.9, k)], l: [6.1, 1.24, 0.66], f: 33, r: -0.03 }); if (Math.random() < 0.35) fx.sparks.emit({ x: 5.5, y: rand(0.6, 2), z: rand(-0.4, 1.7) }, { n: 1, k: Math.random() < 0.5 ? SP.star : SP.dot, size: rand(0.04, 0.12), vel: 0.3, up: 0.6, life: 0.9, c: [[1.3, 1.15, 0.7], [1.2, 0.7, 0.8]] }); });
    t.at(y + 1.4, () => { h.setFace('happy'); h.key(CHEER, 0.16, ease.outBack); snd.zone(); for (let i = 0; i < 40; i++) fx.sparks.emit({ x: 0.7 + rand(-1.4, 1.4), y: rand(1.6, 2.7), z: 0.7 + rand(-1.2, 1.2) }, { n: 1, k: SP.chip, size: 0.045, vel: 0.6, up: 0.6, g: 1.6, life: 1.6, c: [[1, 0.83, 0.15], [0.14, 0.7, 0.65], [0.93, 0.2, 0.25], [1, 1, 1]] }); });
    t.span(y + 1.4, y + 2.5, (k) => rig.shot({ p: rel(g, 0.7, 0.5, lerp(2.7, 2.4, k)), l: rel(g, 0, 1.2, 0), f: 42, r: 0.06 }));
    t.at(y + 2.5, () => { m.setFace('sly'); m.key(MP.stand, 0.1); g.set({ cap: { who: 'Mẹ', text: 'Ừ, sạch đó. Thế còn phòng ngủ?' } }); snd.hush(0.3); });
    t.span(y + 2.5, y + 4.1, (k) => rig.shot({ p: [lerp(5.0, 5.12, k), 1.3, 0.84], l: [6.1, 1.35, 0.63], f: 26, r: 0 }));
    t.at(y + 4.1, () => { h.setFace('dead'); h.key(SEIZA, 0.05); u.uSat.value = 0.25; snd.thud(0.8); rig.shake(0.4); });
    t.span(y + 4.1, y + 5.2, (k) => rig.shot(faceShot(g, lerp(1.15, 1.4, k), 34, { x: 0.1, y: 0.02 })));
    t.dur = y + 5.2;
    return;
  }

  // caught
  t.at(c, () => { snd.release(); snd.alarm(); g.set({ cap: { who: 'Mẹ', text: g.reason === 'bowl' ? 'Chén con gà của mẹ đâu?' : g.reason === 'rug' ? 'Dưới thảm có cái gì cộm cộm vậy con?' : g.reason === 'faint' ? 'Nằm ăn vạ giữa nhà hả con?' : g.reason === 'mom' ? 'Còn dám né dép của mẹ hả?!' : 'Cái gì kia?' } }); });
  if (g.reason !== 'dirt' && g.reason !== 'rug') t.span(c, c + 1.15, (k) => rig.shot({ p: [lerp(4.7, 4.95, k), 1.25, 0.9], l: [6.1, 1.34, 0.63], f: 27, r: 0.05 }));
  else { const up = spot.y + 0.1; t.span(c, c + 1.15, (k) => rig.shot({ p: [spot.x + lerp(1.5, 0.75, k), up + lerp(0.8, 0.45, k), spot.z + lerp(1.7, 0.95, k)], l: [spot.x, up, spot.z], f: lerp(46, 34, k), r: 0.08 }), ease.out5); t.at(c + 0.12, () => { fx.words.emit('!', { x: spot.x, y: up + 0.5, z: spot.z }, { h: 0.42, fill: '#ff3b46', life: 0.9, vy: 0 }); g.spdTo = 0.6; g.pipe.u.uSpdC.value.set(0.5, 0.45); }); }
  void dirt;
  const y = c + 1.15;
  // slipper off
  t.at(y, () => { g.spdTo = 0; g.set({ cap: null }); m.setFace('rage'); m.backlit(0.62); m.key(MP.reach, 0.16); g.darkTo = 0.62; snd.momStep(0.7); g.card('Tuyệt kỹ', 'Chiếc Dép Hủy Diệt'); });
  rig.move(t, y, y + 0.7, { p: [4.35, 0.5, 1.25], l: [6.05, 0.72, 0.6], f: 40, r: 0.08 }, { p: [4.55, 0.42, 1.15], l: [6.05, 0.85, 0.6], f: 37, r: 0.03 }, ease.out2);
  t.at(y + 0.52, () => { snd.slap(); m.slipper.visible = true; m.basket.visible = false; });
  t.at(y + 0.7, () => { m.key(MP.charge, 0.16, ease.outBack); snd.charge(1.25); });
  t.span(y + 0.7, y + 1.95, (k, T) => {
    rig.shot({ p: [lerp(4.5, 4.75, k), lerp(0.2, 0.26, k), lerp(1.75, 1.5, k)], l: [6.0, lerp(1.25, 1.5, k), 0.62], f: lerp(56, 48, k), r: lerp(0.15, -0.05, k) }); rig.shake(0.2 + k * 0.7); g.darkTo = 0.62 + 0.25 * k;
    const p = m.slipper.getWorldPosition(new THREE.Vector3()), a = rand(0, TAU), R = rand(0.5, 1.3); fx.sparks.emit({ x: p.x + Math.cos(a) * R * 0.4, y: p.y + Math.sin(a) * R, z: p.z + Math.cos(a) * R }, { n: 1, k: SP.streak, size: 0.045, st: 6, vel: 0, up: 0, life: 0.24, spread: 0, c: [1.4, 0.7 + k * 0.4, 0.3], dir: { x: 0, y: -Math.sin(a) * R * 4, z: -Math.cos(a) * R * 4 }, drag: 0 });
    if (Math.floor(T * 24) % 9 === 0) fx.puffs.emit({ x: 6.0, y: 0.05, z: 0.6 }, { n: 1, size: 0.16, spread: 0.6, vel: 1.4, up: 1.6, life: 0.6, pal: PAL.rage });
  });
  t.at(y + 1.55, () => g.flash(0.4, 12, [1, 0.5, 0.35]));
  // throw
  const z = y + 1.95, hit = z + 0.78, from = new THREE.Vector3(5.35, 1.12, 0.74), to = new THREE.Vector3();
  t.at(z, () => { m.key(MP.throw, 0.07, ease.in2); snd.throwIt(); g.spdTo = 1; rig.shake(0.9); h.setFace('dead'); });
  t.span(z, z + 0.3, (k) => rig.shot({ p: [lerp(3.6, 3.2, k), 0.85, 1.5], l: [5.9, 1.05, 0.62], f: 52, r: -0.16 }));
  t.at(z + 0.09, () => { m.slipper.visible = false; S.slip.visible = true; });
  t.span(z + 0.09, hit, (k, T) => { to.set(...rel(g, 0, 0.99, 0.2)); S.slip.position.lerpVectors(from, to, k); S.slip.position.y += Math.sin(k * Math.PI) * 0.12; S.slip.rotation.set(T * 31, 0.4, 1.2); S.slip.scale.setScalar(1 + k * 0.55); if (Math.random() < 0.8) fx.puffs.emit(S.slip.position, { n: 1, size: 0.09, spread: 0.03, vel: 0.3, up: 0.1, life: 0.34, pal: PAL.gold }); }, ease.in2);
  t.span(z + 0.3, hit, (k) => { rig.shot({ p: rel(g, lerp(-0.62, -0.5, k), 1.12, -0.75), l: [5.6, 1.08, 0.68], f: lerp(46, 56, k), r: 0.09 }); u.uRad.value = 0.04 * k; });
  t.at(hit - 0.04, () => snd.hush(0.06));
  t.at(hit, () => { u.uRad.value = 0; rig.shot({ p: rel(g, 0.85, 0.72, 1.0), l: rel(g, 0, 0.98, 0.05), f: 38, r: -0.14 }); rig.update(0, h.pos, 0, 0, 0); snd.slap(); snd.impact(1.25); const p = rel(g, 0.1, 1.12, 0.3); fx.words.emit('BỐP!!!', { x: p[0], y: p[1] + 0.18, z: p[2] }, { h: 0.62, life: 0.5, fill: '#ffffff', vy: 0, roll: -0.12, pop: 0.2 }); g.impact([0.5, 0.52], { b: [[1, 0.06], [2, 0.055], [1, 0.05], [2, 0.045]], inner: 0.18, hold: 0.09 }); });
  t.at(hit + 0.02, () => { g.spdTo = 0; snd.boom(); rig.shake(1.4); g.flash(0.8, 6); g.darkTo = 0.1; h.pos.set(-1.1, 0, 0.72); h.yaw = Math.PI / 2; h.key(KO, 0.01); h.setFace('dead'); h.update(0.02); m.backlit(0.5); m.key(MP.proud, 0.2); m.setFace('cold'); S.slip.rotation.set(0, 0.6, 0.25); S.slip.scale.setScalar(1.1); fx.puffs.emit({ x: -1.4, y: 0.3, z: 0.72 }, { n: 26, size: 0.42, spread: 0.6, vel: 4.4, up: 1.8, life: 1.2 }); });
  t.span(hit + 0.02, hit + 0.3, () => { const b = h.rig.b.head; S.slip.position.set(0, 0.1, 0.17).applyMatrix4(b.matrixWorld); S.slip.position.y += 0.02; });
  rig.move(t, hit + 0.02, hit + 2.1, { p: [0.35, 0.5, 2.5], l: [-1.55, 0.3, 0.72], f: 48, r: 0.14 }, { p: [-0.35, 1.25, 2.05], l: [-1.75, 0.22, 0.72], f: 40, r: 0.03 }, ease.out3);
  t.at(hit + 0.75, () => { snd.plate(2, 0.1); fx.sparks.emit({ x: -1.95, y: 0.42, z: 0.72 }, { n: 4, k: SP.star, size: 0.1, vel: 0.3, up: 0.2, life: 1.1, spread: 0.22, c: [1.3, 1.1, 0.4] }); });
  t.dur = hit + 2.1;
}

/** Keep the last frame alive behind the result sheet. */
function after(g: Game, win: boolean) {
  const { hero: h, mom: m } = g;
  g.room.door.rotation.y = -1.78; g.room.hall.visible = true; m.root.visible = true; m.shadow.visible = true; if (props) props.light.visible = true;
  const q = g.begin(1e9, () => undefined); g.barTo = 0; g.rig.hand = 0.6;
  if (win) {
    if (props) props.slip.visible = false;
    h.pos.set(4.2, 0, 1.25); h.yaw = 0.05; h.prop('broom'); h.key(P.stand, 0.01); h.setFace('happy'); m.pos.set(5.15, 0, 0.95); m.yaw = -0.15; m.key(MP.proud, 0.01); m.setFace('smile'); m.backlit(0); m.light.set(-0.5, 0.55, 0.68).normalize(); g.set({ cap: null });
    q.span(0, 1e9, (_, t) => g.rig.shot({ p: [3.5 + Math.sin(t * 0.2) * 0.1, 1.0, 4.5], l: [3.45, 1.08, 1.1], f: 40, r: 0.01 }));
  } else {
    h.pos.set(-1.1, 0, 0.72); h.yaw = Math.PI / 2; h.prop(null); h.key(KO, 0.01); h.setFace('dead'); m.pos.set(6.1, 0, 0.63); m.yaw = -Math.PI / 2; m.key(MP.proud, 0.01); m.setFace('cold'); m.backlit(0.4);
    q.span(0, 1e9, (_, t) => { g.rig.shot({ p: [-0.5 + Math.sin(t * 0.2) * 0.08, 0.78, 2.5], l: [-0.5, 0.42, 0.72], f: 44, r: 0.02 }); if (props) { props.slip.visible = true; props.slip.position.set(0, 0.1, 0.17).applyMatrix4(h.rig.b.head.matrixWorld); props.slip.position.y += 0.02; props.slip.rotation.set(0, 0.6, 0.25); } });
  }
}

/* ================================================================== Roguelite beats */

/** A fast door check between days. */
export function quickCheck(g: Game, pass: boolean, line: string, end: () => void) {
  const { hero: h, mom: m, rig, vfx: fx, snd, room } = g;
  const t = g.begin(pass ? 3.3 : 3.6, end);
  g.skippable = true;
  h.pos.set(3.5, 0, 1.25); h.yaw = Math.PI / 2; h.prop(null); h.setFace(pass ? 'happy' : 'sweat'); h.key(pass ? P.stand : SEIZA, 0.01); h.update(0.02); fx.clear();
  m.root.visible = false; m.pos.set(6.1, 0, 0.63); m.yaw = -Math.PI / 2; m.setFace('cold'); m.backlit(0.7); m.key(MP.stand, 0.01); m.slipper.visible = false; m.basket.visible = true;
  rig.move(t, 0, 0.75, { p: [4.4, 1.25, 2.1], l: [6.36, 1.05, 0.8], f: 36, r: 0.04 }, { p: [4.9, 1.15, 1.7], l: [6.36, 1.05, 0.9], f: 28, r: 0 }, ease.out2);
  t.at(0.05, () => snd.keys(0.25));
  t.at(0.45, () => snd.lock());
  t.at(0.75, () => { snd.door(); room.hall.visible = true; m.root.visible = true; m.shadow.visible = true; g.darkTo = 0.35; rig.shake(0.7); });
  t.span(0.75, 0.9, (k) => { room.door.rotation.y = -1.78 * ease.out3(k); });
  rig.move(t, 0.75, 1.75, { p: [2.9, 0.45, 1.75], l: [6.2, 1.15, 0.6], f: 40, r: -0.06 }, { p: [3.3, 0.75, 1.5], l: [6.1, 1.25, 0.6], f: 34, r: -0.02 }, ease.out3);
  t.at(1.75, () => {
    g.darkTo = pass ? 0 : 0.55;
    if (pass) { m.setFace('smile'); m.backlit(0); m.key(MP.proud, 0.12, ease.outBack); snd.ding(); fx.words.emit('NGOAN!', { x: 5.5, y: 1.75, z: 1.05 }, { h: 0.45, fill: '#ffd426', life: 1.1, vy: 0.04, roll: 0.09 }); }
    else { m.setFace('rage'); m.backlit(0.55); m.slipper.visible = true; m.basket.visible = false; m.key(MP.charge, 0.16, ease.outBack); snd.alarm(); fx.words.emit('CHƯA SẠCH!', { x: 5.4, y: 1.9, z: 1.1 }, { h: 0.45, fill: '#ff3b46', life: 1.1, vy: 0.04 }); }
    g.set({ cap: { who: 'Mẹ', text: line } });
  });
  rig.move(t, 1.75, 2.75, { p: [4.45, 1.3, 1.05], l: [6.1, 1.35, 0.63], f: 31, r: 0.02 }, { p: [4.7, 1.3, 0.9], l: [6.1, 1.35, 0.63], f: 26, r: 0 }, ease.out2);
  if (pass) t.at(2.4, () => { h.setFace('happy'); h.key(CHEER, 0.16, ease.outBack); snd.zone(); });
  else {
    t.at(2.75, () => { m.key(MP.throw, 0.07, ease.in2); snd.throwIt(); });
    t.at(3.05, () => { snd.slap(); snd.impact(1); rig.shot({ p: rel(g, 0.85, 0.75, 1.1), l: rel(g, 0, 0.95, 0), f: 40, r: -0.14 }); rig.shake(1.2); fx.words.emit('BỐP!!!', { x: h.pos.x, y: 1.5, z: h.pos.z + 0.3 }, { h: 0.55, fill: '#ffffff', life: 0.5 }); h.setFace('dead'); g.impact([0.5, 0.5], { inner: 0.2 }); });
  }
}

/** A quick fly-over of today's disaster. */
export function dayIntro(g: Game, title: string, sub: string, end: () => void) {
  const { hero: h, rig, snd } = g;
  const t = g.begin(2.5, () => { end(); rig.resume(0.6); });
  g.skippable = true;
  h.pos.set(0, 0, 1.6); h.yaw = 0; h.prop('broom'); h.setFace('fight'); h.key(P.stand, 0.01); h.update(0.02);
  rig.move(t, 0, 1.5, { p: [-4.6, 3.1, 3.4], l: [-2.5, 0.2, -1.2], f: 52, r: 0.06 }, { p: [3.6, 2.9, 3.4], l: [1.8, 0.2, -1.6], f: 50, r: -0.04 }, ease.io2);
  t.at(0.05, () => { snd.gust(); g.card(title, sub); });
  t.at(1.5, () => { snd.sweep(2); h.setFace('rage'); });
  rig.move(t, 1.5, 2.5, { p: [0.9, 0.5, 3.2], l: [0, 1.1, 1.6], f: 40, r: 0.06 }, { p: [0.4, 0.7, 3.5], l: [0, 1.15, 1.6], f: 36, r: 0 }, ease.out3);
}

/** Sunday. The key turns early. */
export function momArrives(g: Game, end: () => void) {
  const { hero: h, mom: m, rig, vfx: fx, snd, room } = g;
  const t = g.begin(5.0, () => { g.set({ cap: null }); end(); rig.resume(0.7); });
  g.skippable = true;
  h.pos.set(2.4, 0, 0.7); h.yaw = Math.PI / 2; h.prop('broom'); h.setFace('sweat'); h.key(P.stand, 0.01); h.update(0.02); fx.clear();
  m.root.visible = false; m.pos.set(5.3, 0, 0.63); m.yaw = -Math.PI / 2; m.setFace('cold'); m.backlit(0.85); m.key(MP.stand, 0.01); m.slipper.visible = false; m.basket.visible = true;
  rig.move(t, 0, 1.3, { p: [4.2, 1.2, 2.3], l: [6.36, 1.0, 0.8], f: 34, r: 0.05 }, { p: [5.0, 1.12, 1.6], l: [6.36, 1.04, 0.95], f: 24, r: 0 }, ease.out2);
  t.at(0.15, () => { snd.keys(0.3); g.darkTo = 0.3; });
  t.at(0.8, () => { snd.lock(); snd.heart(1); });
  t.at(1.3, () => { snd.door(); snd.impact(0.8); room.hall.visible = true; m.root.visible = true; m.shadow.visible = true; g.darkTo = 0.55; rig.shake(1.2); g.flash(0.9, 5, [1, 0.96, 0.82]); });
  t.span(1.3, 1.45, (k) => { room.door.rotation.y = -1.78 * ease.out3(k); });
  rig.move(t, 1.3, 2.6, { p: [2.4, 1.25, 2.55], l: [5.5, 1.1, 0.45], f: 46, r: -0.08 }, { p: [3.0, 1.3, 2.15], l: [5.45, 1.2, 0.55], f: 40, r: -0.02 }, ease.out3);
  t.at(1.8, () => { snd.momStep(1); rig.shake(0.5); g.set({ cap: { who: 'Mẹ', text: 'Mẹ về sớm đây. CÁI NHÀ NÀY LÀ SAO?!' } }); });
  t.at(2.55, () => g.set({ cap: null }));
  t.at(2.6, () => { m.setFace('rage'); m.backlit(0.35); m.slipper.visible = true; m.basket.visible = false; m.key(MP.charge, 0.18, ease.outBack); snd.charge(1); g.card('Trùm cuối', 'MẸ ĐÃ VỀ!'); });
  rig.move(t, 2.6, 3.9, { p: [3.9, 0.9, 1.6], l: [5.3, 1.4, 0.62], f: 40, r: 0.1 }, { p: [4.1, 1.1, 1.3], l: [5.3, 1.45, 0.62], f: 32, r: 0.04 }, ease.out3);
  t.span(2.6, 3.9, (k) => { rig.shake(0.1 + k * 0.5); });
  t.at(3.9, () => { h.setFace('panic'); snd.alarm(); m.backlit(0); });
  rig.move(t, 3.9, 5.0, { p: [0.6, 2.2, 4.6], l: [3.4, 0.9, 0.4], f: 48, r: -0.04 }, { p: [0.9, 3.4, 5.4], l: [2.6, 0.5, 0], f: 46, r: 0 }, ease.io2);
}

/** She relents. Dinner is served. */
export function momDefeated(g: Game, end: () => void) {
  const { hero: h, mom: m, rig, vfx: fx, snd } = g;
  const t = g.begin(6.2, end);
  g.skippable = true;
  m.pos.y = 0; m.slipper.visible = false; m.basket.visible = false; m.setFace('cold'); m.key(MP.stand, 0.2); m.backlit(0); m.shadow.visible = false;
  h.pos.set(m.pos.x - 1.3, 0, m.pos.z + 0.35); if (h.pos.x < -5) h.pos.x = m.pos.x + 1.3;
  h.yaw = Math.atan2(m.pos.x - h.pos.x, m.pos.z - h.pos.z); h.prop(null); h.key(SEIZA, 0.01); h.setFace('sweat'); h.update(0.02); fx.clear();
  m.yaw = Math.atan2(h.pos.x - m.pos.x, h.pos.z - m.pos.z);
  const face = () => { const s = Math.sin(m.yaw), c = Math.cos(m.yaw); return (d: number, y: number) => [m.pos.x + s * d + c * 0.95, y, m.pos.z + c * d - s * 0.95] as [number, number, number]; };
  const f = face();
  rig.move(t, 0, 2.2, { p: f(2.4, 1.1), l: [m.pos.x, 1.2, m.pos.z], f: 34 }, { p: f(1.8, 1.25), l: [m.pos.x, 1.32, m.pos.z], f: 28 }, ease.out2);
  t.at(0.3, () => { snd.hush(0.8); g.darkTo = 0.2; g.set({ cap: { who: 'Mẹ', text: '…Thôi. Mẹ mệt rồi.' } }); });
  t.at(2.2, () => { m.setFace('smile'); m.key(MP.proud, 0.2, ease.outBack); g.darkTo = 0; g.flash(0.8, 4, [1, 0.95, 0.8]); snd.ding(); snd.fanfare(); g.set({ cap: { who: 'Mẹ', text: 'Con dọn giỏi lắm. Vô ăn cơm, mẹ kho thịt rồi đó.' } }); });
  t.span(2.2, 4.0, () => { if (Math.random() < 0.5) fx.sparks.emit({ x: m.pos.x + rand(-1.6, 1.6), y: rand(1.2, 2.6), z: m.pos.z + rand(-1, 1.4) }, { n: 1, k: SP.chip, size: 0.05, vel: 0.5, up: 0.4, g: 1.4, life: 1.5, c: [[1, 0.83, 0.15], [0.14, 0.7, 0.65], [0.93, 0.2, 0.25], [1, 1, 1]] }); });
  t.at(3.4, () => { h.setFace('happy'); h.key(CHEER, 0.16, ease.outBack); snd.zone(); fx.words.emit('CON NGOAN NĂM!', { x: h.pos.x, y: 2.1, z: h.pos.z }, { h: 0.35, fill: '#ffd426', life: 1.6 }); });
  rig.move(t, 3.4, 6.2, { p: [(h.pos.x + m.pos.x) / 2 + 0.2, 1.3, m.pos.z + 3.4], l: [(h.pos.x + m.pos.x) / 2, 1.0, m.pos.z], f: 42 }, { p: [(h.pos.x + m.pos.x) / 2 - 0.2, 1.1, m.pos.z + 2.8], l: [(h.pos.x + m.pos.x) / 2, 1.05, m.pos.z], f: 40 }, ease.io2);
}
