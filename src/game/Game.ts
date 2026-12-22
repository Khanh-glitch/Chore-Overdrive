import * as THREE from 'three';
import apartmentUrl from '../assets/apartment.glb?url';
import aoUrl from '../assets/floor_ao.png?url';
import heroUrl from '../assets/hero.glb?url';
import momUrl from '../assets/mom.glb?url';
import propsUrl from '../assets/props.glb?url';
import { Actor } from './actors/Actor';
import { loadGLB, makeHero, makeMom } from './actors/character';
import type { HeroFace, MomFace } from './actors/faces';
import { MOM_POSES, POSES } from './actors/poses';
import { Ribbon } from './actors/Rig';
import { foley } from './audio/Foley';
import { Director, type Sequence } from './cine/Director';
import { intro, momReturns, type Fate } from './cine/story';
import { ULTS, ultFlood, ultPlates, ultVacuum } from './cine/ultimates';
import { input, type Act } from './core/input';
import { clamp, damp, lerp, pick, rand, v3 } from './core/math';
import { hud, type Pick, type Result, type Screen } from './core/store';
import { Smoke, Sprites } from './fx/particles';
import { Ghosts, GravityCore, Hose, Shapes } from './fx/shapes';
import { SFX_STYLE, wob, Words } from './fx/words';
import { Wave } from './fx/water';
import { baseStats, PAIRS, PERKS, rollPerks } from './perks';
import { Player } from './Player';
import { addInk, ink, LAYER, prep, shared, toon } from './render/toon';
import { Stage } from './render/Stage';
import { Apartment, BIN, floatGeo } from './world/Apartment';
import { Mess, ZONES, zoneOf, type Hit, type Pile } from './world/Mess';

const RUN = 180;
const GLYPHS = 'XOẸT!RÚT!KÉT...SÁNG!ĐING!PHẶT!RẦM!BỊCH!BỐP!ÀO!!XOẠTTT!RẮC!?NỘI TRỢ CHIẾN THẦN QUY NHÀ HÔM NAY 13 MẸ VỀ CHORE OVERDRIVE ĐỊA BẠO THIÊN TINH ĐẠI HỒNG THỦY LAU SÀN TỐC BIẾN RỬA BÁT';

export class Game {
  stage: Stage;
  dir: Director;
  hero!: Actor<HeroFace>;
  mom!: Actor<MomFace>;
  apt!: Apartment;
  mess!: Mess;
  smoke = new Smoke();
  spr = new Sprites();
  shapes = new Shapes();
  words = new Words();
  core = new GravityCore();
  wave = new Wave();
  ghosts!: Ghosts;
  hose!: Hose;
  world!: Record<'vacuum' | 'bucket' | 'bag' | 'board' | 'slipper' | 'basket', THREE.Group>;
  player: Player;
  state: Screen = 'load';
  private was: Screen = 'play';
  seq: Sequence | null = null;
  poseRate = 30;
  /** cam: key light follows the lens (GGXrd trick). back: silhouette lighting for the boss door */
  keyMode: 'cam' | 'back' = 'cam';

  stats = baseStats();
  time = RUN;
  private rageV = 0;
  private ready = false;
  private combo = 0; private comboT = 0; private best = 0;
  private ult: 0 | 1 | 2 = 0;
  private manual = false;
  private ults = 0;
  private perks: string[] = [];
  private zoneDone = [false, false, false];
  private pending = 0; private pickDelay = 0;
  private critCool = 0; private wordCool = 0; private spawnT = 4; private lastSec = RUN; private smashed = 0;
  private focusT = 0; private focusAt = v3();
  private acc = 0; private real = 0; private hudT = 0; private seenIntro = false; private doneT = -1;
  private perf = { n: 0, sum: 0, cool: 0 };
  private raf = 0; private last = 0;
  render = true;

  constructor(private canvas: HTMLCanvasElement, private debug = false) {
    this.stage = new Stage(canvas, debug);
    this.dir = new Director(this.stage);
    this.player = new Player(this);
  }

  get post() { return this.stage.post; }

  // ================================================================ boot
  async load() {
    const prog = (p: number) => hud.set({ progress: p });
    prog(0.05);
    await Promise.all([document.fonts.load('60px "Dela Gothic One"', GLYPHS), document.fonts.load('800 40px "Barlow Condensed"', GLYPHS), document.fonts.load('600 40px "Barlow Condensed"', GLYPHS)]).catch(() => null);
    prog(0.15);
    const tick = <T,>(p: Promise<T>) => p.then((v) => { prog(Math.min(0.85, hud.get().progress + 0.14)); return v; });
    const [hc, mc, ag, pg, ao] = await Promise.all([tick(makeHero(heroUrl)), tick(makeMom(momUrl)), tick(loadGLB(apartmentUrl)), tick(loadGLB(propsUrl)), tick(new THREE.TextureLoader().loadAsync(aoUrl))]);
    const S = this.stage.scene;
    this.hero = new Actor(hc, POSES.stance);
    this.mom = new Actor(mc, MOM_POSES.stand);
    for (const [n, len, st, dr] of [['tA', 0.135, 0.10, 0.93], ['tB', 0.135, 0.09, 0.94], ['bA', 0.15, 0.22, 0.9], ['bB', 0.15, 0.22, 0.9]] as const) {
      const k = Object.keys(hc.rig.info).filter((x) => x.startsWith(n) && /\d$/.test(x)).sort();
      this.hero.ribbons.push(new Ribbon(hc.rig, k, len, st, dr));
    }
    this.apt = new Apartment(ag, ao, this.stage);

    const geo: Record<string, THREE.BufferGeometry> = {};
    pg.scene.updateMatrixWorld(true);
    pg.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) geo[(o.name || o.parent!.name).replace(/_\d+$/, '')] = floatGeo(o as THREE.Mesh); });
    this.mess = new Mess(geo);
    const prop = (g: THREE.BufferGeometry, uni = hc.uni, spec: 0 | 1 = 0, w = 2.8) => {
      const G = new THREE.Group(), m = new THREE.Mesh(g, toon({ vcol: true, actor: uni, spec, specCol: '#ffffff' }));
      m.layers.enable(LAYER.SHADOW); m.layers.enable(LAYER.CAST); m.frustumCulled = false;
      G.add(m); addInk(m, ink({ width: w })).layers.enable(LAYER.CAST);
      return G;
    };
    this.hero.addTool('broom', prop(geo.broom)); this.hero.addTool('mop', prop(geo.mop)); this.hero.addTool('nozzle', prop(geo.nozzle, hc.uni, 1)); this.hero.addTool('phone', prop(geo.phone));
    const cl = new THREE.CylinderGeometry(0.036, 0.036, 0.30, 14, 12), cp = cl.attributes.position;
    for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)) + cp.getY(i) * 26, r = Math.hypot(cp.getX(i), cp.getZ(i)) * (1 + 0.26 * Math.sin(a * 4)); const b = a - cp.getY(i) * 13; cp.setX(i, Math.cos(b) * r); cp.setZ(i, Math.sin(b) * r); }
    cl.computeVertexNormals(); prep(cl); cl.setAttribute('_col', new THREE.BufferAttribute(new Float32Array(cp.count * 3).map((_, i) => [0.86, 0.96, 1][i % 3]), 3));
    const cloth = new THREE.Group(), ci = prop(cl); ci.position.set(0, 1.075, 0.47); ci.rotation.z = -1.95; cloth.add(ci);
    this.hero.addTool('cloth', cloth);
    this.world = { vacuum: prop(geo.vacuum, hc.uni, 1), bucket: prop(geo.bucket, hc.uni, 1), bag: prop(geo.bag, hc.uni, 1), board: prop(geo.mop), slipper: prop(geo.slipper, mc.uni), basket: prop(geo.basket, mc.uni) };
    for (const k in this.world) { this.world[k as 'bag'].visible = false; S.add(this.world[k as 'bag']); }
    const hm = toon({ vcol: true, actor: hc.uni });
    this.hose = new Hose(hm, ink({ width: 2.6 }));
    this.ghosts = new Ghosts(hc.meshes.filter((m) => !m.userData.ink) as THREE.SkinnedMesh[]);

    this.mom.root.visible = false;
    S.add(this.apt.group, this.mess.group, this.hero.root, this.mom.root, this.smoke.mesh, this.smoke.hull, this.spr.mesh, this.shapes.group, this.words.group, this.core.group, this.wave.mesh, this.hose.mesh, this.ghosts.group);
    this.mess.onBin = (p) => { foley.bin(this.pan(p)); this.spr.burst(p, { n: 3, kind: 'star', size: 0.09, speed: 1.6, up: 2, color: ['#ffffff', '#ffe14a'], life: 0.35 }); };
    this.mess.onSpawn = (p) => { foley.puff(0.2, this.pan(p)); this.smoke.burst(p.clone().setY(0.1), { n: 3, size: 0.16, speed: 1, life: 0.4 }); };
    prog(0.88);
    await new Promise((r) => setTimeout(r, 20));
    this.resize();
    this.warm();
    prog(1);
    this.title();
    input.onPress = (a) => this.key(a);
    if (!this.debug) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
  }

  /** Compile every shader + upload every texture before the player can see a hitch. */
  private warm() {
    const r = this.stage.renderer;
    this.hero.ch.warm(['calm', 'fierce', 'shout', 'grin', 'shock', 'blink', 'cry', 'focus', 'dizzy'], r);
    this.mom.ch.warm(['stern', 'glow', 'rage', 'smile', 'suspicious'], r);
    this.words.prewarm([['RÚT!', SFX_STYLE.vac], ['RẦM!', SFX_STYLE.vac], ['BỊCH!', SFX_STYLE.small], ['RẮC', SFX_STYLE.water], ['ÀO!!', SFX_STYLE.water], ['XOẠTTT!', SFX_STYLE.water], ['KÉT...', SFX_STYLE.water], ['SÁNG!', SFX_STYLE.water], ['PHẶT!', SFX_STYLE.plate], ['ĐING!', SFX_STYLE.plate], ['BỐP!!!', SFX_STYLE.mom], ['!?', SFX_STYLE.mom], ['XOẸT!', SFX_STYLE.crit], ['XOẸT!', SFX_STYLE.sweep], ['KÍT!', SFX_STYLE.sweep], ['CHOANG!', SFX_STYLE.mom]], r);
    const hid: THREE.Object3D[] = [];
    const show = (o: THREE.Object3D) => o.traverse((c) => { if (!c.visible) { c.visible = true; hid.push(c); } });
    this.mess.reset();
    this.smoke.burst(v3(0, 1, 0), { n: 2 }); this.spr.burst(v3(0, 1, 0), { n: 2 }); this.smoke.update(0.01); this.spr.update(0.01);
    this.hero.solve(0.016); this.mom.solve(0.016);
    this.core.set(0.3, 1); this.wave.set(0, 1); this.words.spawn('RÚT!', v3(0, 1, 0), SFX_STYLE.vac); this.words.update(0.05, this.stage.cam);
    show(this.stage.scene);
    this.dir.shot(v3(0, 3, 6), v3(0, 1, 0)); this.dir.apply(0);
    this.stage.mirror = 1;
    this.stage.render();
    this.post.panels = 3; this.stage.render(); this.post.panels = 0;
    for (const o of hid) o.visible = false;
    this.stage.mirror = 0; this.core.set(0, 0); this.wave.set(-20, 0); this.words.clear(); this.smoke.clear(); this.spr.clear(); this.shapes.clear();
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.stage.resize(w, h, this.debug ? 1 : undefined);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const ms = now - this.last;
    this.last = now;
    if (document.hidden) return;
    this.step(Math.min(0.05, ms / 1000));
    this.adapt(ms);
  };

  /** Dynamic resolution, only ever changed between shots. */
  private adapt(ms: number) {
    if (this.state !== 'play' && this.state !== 'title') return;
    // Software/weak GPUs used to miss adaptation entirely when frames exceeded 200 ms.
    if (ms > 125 && this.stage.scale > .58 && this.perf.cool <= 0) {
      this.stage.setScale(Math.max(.55, this.stage.scale - .19));
      this.perf.cool = 1400; return;
    }
    if (ms > 125) { this.perf.cool -= Math.min(ms, 500); return; }
    const p = this.perf;
    p.sum += ms; p.n++; p.cool -= ms;
    if (p.n < 50) return;
    const a = p.sum / p.n;
    p.n = p.sum = 0;
    if (p.cool > 0) return;
    if (a > 21 && this.stage.scale > 0.55) { this.stage.setScale(Math.max(0.55, this.stage.scale - (a > 30 ? 0.2 : 0.1))); p.cool = 1500; } else if (a < 13 && this.stage.scale < 1) { this.stage.setScale(Math.min(1, this.stage.scale + 0.08)); p.cool = 4000; }
  }

  dispose() { cancelAnimationFrame(this.raf); this.stage.renderer.dispose(); }

  // ================================================================ helpers used by the cinematics
  pan(p: THREE.Vector3) { return clamp((p.x - this.stage.cam.position.x) / 6, -0.8, 0.8); }
  mood(col: string, a: number) { const c = new THREE.Color(col); shared.uMood.value.set(c.r, c.g, c.b, clamp(a)); }
  cutin(style: number, a?: string, b?: string, c?: string) { const p = this.post; p.cut = style; if (a) p.cutA.set(a); if (b) p.cutB.set(b); if (c) p.cutC.set(c); }
  banner(kicker: string, title: string, hue: string, side: 'left' | 'right' | 'mid' = 'left') { const id = hud.id(); hud.set({ banner: { id, kicker, title, hue, side } }); setTimeout(() => { if (hud.get().banner?.id === id) hud.set({ banner: null }); }, this.debug ? 1e9 : 1500); }
  place(x: number, z: number, yaw: number) { const r = this.hero.root; r.position.set(x, 0, z); r.rotation.set(0, yaw, 0); this.player.reset(x, z, yaw); this.hero.settle(); this.hero.solve(1 / 60); }
  private look(a: Actor<HeroFace> | Actor<MomFace>, y: number, dist: number, side: number, up: number) {
    const t = a.headPoint(0, y, 0.02), f = a.headDir(), r = v3(0, 1, 0).cross(f).normalize();
    return { t, p: t.clone().addScaledVector(f, dist).addScaledVector(r, side).add(v3(0, up, 0)) };
  }
  eyes(dist: number, side = 0, up = 0) { return this.look(this.hero, 1.548, dist, side, up); }
  momEyes(dist: number, side = 0, up = 0.02) { return this.look(this.mom, 1.40, dist * this.mom.scale, side, up); }

  // ================================================================ flow
  private set(s: Screen) { this.state = s; hud.set({ screen: s }); }

  title() {
    this.seq = null; this.reset();
    this.set('title');
    this.dir.cut();
    this.place(0.1, 0.9, 0.42);
    this.hero.equip('broom'); this.hero.go(POSES.shoulder, 0); this.hero.ch.setFace('grin');
    this.poseRate = 24;
  }

  private reset() {
    this.stats = baseStats(); this.time = RUN; this.rageV = 0; this.ready = false; this.combo = 0; this.best = 0; this.ult = 0; this.manual = false; this.ults = 0; this.perks = [];
    this.zoneDone = [false, false, false]; this.pending = 0; this.spawnT = 6; this.lastSec = RUN; this.smashed = 0; this.doneT = -1;
    this.focusT = 0; this.mess.reset(); this.apt.dirt.fill(); this.apt.setDoor(0, true); this.apt.setClock(RUN);
    this.stage.mirror = 0; this.apt.floorU.uMirror.value = 0; this.apt.floorU.uWaveX.value = -99; shared.uSunAmt.value = 1; this.mood('#ffffff', 0);
    this.dir.resetPost(); this.smoke.clear(); this.spr.clear(); this.shapes.clear(); this.words.clear(); this.words.face = null; this.core.set(0, 0); this.wave.set(-20, 0); this.hose.visible = false;
    for (const k in this.world) this.world[k as 'bag'].visible = false;
    this.mom.root.visible = false; this.mom.ch.uni.uSil.value = 0; this.keyMode = 'cam';
    this.hero.wind.set(0, 0, 0); this.hero.shiver = 0; this.hero.cuffL.set(0, 0, 0); this.hero.root.rotation.set(0, 0, 0);
    hud.set({ time: RUN, rage: 0, ready: false, combo: 0, clean: 0, perks: [], picks: null, banner: null, chat: null, caption: null, toast: null, scan: null, result: null, ult: 0, hint: true, zones: [0, 0, 0], left: this.mess.counts() });
  }

  start() {
    this.audio();
    this.reset();
    input.flush();
    if (this.seenIntro) { this.place(-0.6, 1.2, 0.1); this.hero.equip('broom'); this.dir.cut(); this.go(); return; }
    this.seenIntro = true;
    this.set('intro');
    this.seq = intro(this);
  }

  audio() {
    if (!foley.ctx) { const c = new AudioContext({ latencyHint: 'interactive' }); foley.init(c); foley.setVolume(hud.get().volume); }
    void (foley.ctx as AudioContext).resume?.();
    foley.ambience(true);
  }

  /** control handed to the player */
  go() {
    this.seq = null; this.dir.resetPost(); this.dir.blend(0.6);
    const r = this.hero.root; this.player.reset(r.position.x, r.position.z, r.rotation.y);
    this.hero.equip('broom'); this.hero.ch.setFace('focus'); this.poseRate = 30; this.keyMode = 'cam';
    input.flush(); this.set('play');
  }

  private key(a: Act) {
    const s = this.state;
    if (a === 'pause' && (s === 'play' || s === 'pause')) { this.pause(s === 'play'); return; }
    if (s === 'title' && a === 'ok') { input.flush(); this.start(); } else if (s === 'intro' && a === 'ok') { this.hero.shiver = 0; this.cutin(0); hud.set({ chat: null, caption: null }); this.place(-0.6, 1.2, 0.1); this.go(); } else if ((s === 'win' || s === 'lose') && a === 'ok') this.start();
    else if (s === 'upgrade') {
      const n = hud.get().picks?.length ?? 0;
      if (a === 'p1' || a === 'p2' || a === 'p3') this.choose(Number(a[1]) - 1);
      else if (a === 'left' || a === 'right') { hud.set({ pickIndex: (hud.get().pickIndex + (a === 'left' ? n - 1 : 1)) % n }); foley.uiMove(); } else if (a === 'ok') this.choose(hud.get().pickIndex);
    }
  }

  pause(on: boolean) { if (on) { this.was = this.state; this.set('pause'); } else if (this.state === 'pause') { input.flush(); this.set(this.was); } }

  // ================================================================ rage + ultimates
  rage(v: number) {
    if (v <= 0 || this.state !== 'play' || this.ready) return;
    this.rageV = Math.min(100, this.rageV + v * this.stats.rage * (1 + Math.min(this.combo, 60) * 0.008));
    if (this.rageV >= 100) {
      this.ready = true;
      if (!this.manual) this.autoUlt();
      foley.gloveStretch(0.3); foley.sparkle(4, 0.2); this.dir.flash(0.25, ULTS[this.ult].hue, 6); this.dir.punch(-3);
      this.shapes.ring(this.player.pos.clone().setY(0.05), 2.4, { col: ULTS[this.ult].hue, life: 0.5, glow: 1.3 });
    }
  }

  private autoUlt() { const c = this.mess.counts(), w = [c[0], c[1] * 2.4, c[2] * 5]; this.ult = w.indexOf(Math.max(...w)) as 0; }

  switchUlt(i?: number) { this.manual = true; this.ult = (i ?? (this.ult + 1) % 3) as 0; foley.uiMove(); }

  private cast() {
    this.ready = false; this.rageV = 0; this.manual = false; this.ults++;
    hud.set({ toast: null, combo: 0, hint: false });
    this.set('ult');
    this.seq = [ultVacuum, ultFlood, ultPlates][this.ult](this);
  }

  endUlt(i: number) {
    this.mood('#ffffff', 0); shared.uSunAmt.value = 1; this.mess.dishMood.value.set(1, 1, 1, 0); this.hero.wind.set(0, 0, 0); this.hero.shiver = 0; this.words.face = null;
    this.go();
    this.comboT = 3;
    hud.toast(['RÁC & BỤI: 0', 'SÀN NHÀ: SOI GƯƠNG ĐƯỢC', 'CHÉN BÁT: XẾP HÀNG'][i], 'Dọn nốt phần còn lại!');
    this.autoUlt();
  }

  // ================================================================ hits
  onHits(hits: Hit[], at: THREE.Vector3, fin: boolean, dash: boolean) {
    if (!hits.length) return;
    const st = this.stats, n = hits.length;
    let gain = 0;
    const heard = new Set<string>();
    for (const h of hits) {
      const p = this.pan(h.at);
      if (h.type === 'trash') {
        gain += 6;
        if (!heard.has(h.kind!)) { heard.add(h.kind!); if (h.kind === 't_can') foley.can(p); else if (h.kind === 't_sock' || h.kind === 't_banana') foley.sock(p); else if (h.kind === 't_paper' || h.kind === 't_chips' || h.kind === 't_pizza') foley.paper(p); else foley.plastic(p); }
        this.spr.burst(h.at.clone().setY(h.at.y + 0.15), { n: 4, kind: 'streak', stretch: 5, size: 0.05, speed: 5, color: ['#ffffff', '#ffe14a'], life: 0.22 });
      } else if (h.type === 'dust') {
        gain += 6; if (!heard.has('dust')) { heard.add('dust'); foley.puff(0.5, p); }
        this.smoke.burst(h.at, { n: 6, size: 0.24, speed: 2.6, life: 0.6, kind: 'white' });
      } else if (h.type === 'stain') {
        const s = this.mess.stains.find((x) => x.p.x === h.at.x && x.p.z === h.at.z);
        if (s && !h.done) { s.hp -= st.oneStain ? 9 : st.scrub - 1; if (s.hp <= 0) { s.goal = 0; h.done = true; } }
        gain += h.done ? 9 : 3; foley.scrub(p);
        this.smoke.burst(h.at.clone().setY(0.06), { n: st.foam ? 4 : 2, size: 0.15, speed: 1.4, life: 0.45, kind: 'foam' });
        if (h.done) { foley.squeak(0.7, p); this.spr.burst(h.at.clone().setY(0.12), { n: 5, kind: 'star', size: 0.13, speed: 1.8, up: 2, color: ['#ffffff', '#bff0ff'], life: 0.5 }); if (this.wordCool <= 0) { this.wordCool = 0.8; this.words.spawn('KÍT!', h.at.clone().setY(0.55), { size: 0.3, life: 0.5, ...SFX_STYLE.sweep, yaw: wob(), roll: wob() }); } }
      } else {
        const d = this.mess.piles.find((x) => x.p.x === h.at.x && x.p.z === h.at.z);
        if (d && !h.done && st.scrub > 1) { d.hp -= st.scrub - 1; if (d.hp <= 0) { this.mess.tidy(d); h.done = true; } }
        gain += h.done ? 12 : 4; foley.dish(p); foley.dish(p, 1.2, 0.14, 0.04);
        this.spr.burst(h.at.clone(), { n: 5, kind: 'bubble', size: 0.06, speed: 1.6, up: 2, color: ['#ffffff', '#bff0ff'], life: 0.6 });
        if (h.done) { foley.dishRun(9, 0.32, 0.8); foley.sparkle(4, 0.3); this.spr.burst(h.at.clone().setY(h.at.y + 0.2), { n: 1, kind: 'glint', size: 0.5, speed: 0, spread: 0, life: 0.5, glow: 1.5, delay: 0.3 }); }
      }
    }
    this.combo += n; this.comboT = 2.6; this.best = Math.max(this.best, this.combo);
    if (dash) { this.rage(gain * 0.8); this.dir.shake(0.16); foley.hit(0.3, this.pan(at)); return; }
    const crit = this.critCool <= 0 && ((fin && n >= 3) || (st.crit && n >= 3) || (fin && Math.random() < 0.25));
    const mid = hits.reduce((a, h) => a.add(h.at), v3()).divideScalar(n).setY(0.6);
    if (fin && n >= 2 && !hud.get().calm) { this.focusAt.copy(mid); this.focusT = .38; }
    if (crit) {
      this.critCool = 2.6;
      gain += (st.crit ? 6 : 0) + (st.sixth ? 12 : 0);
      this.dir.impact([2, 1], mid, 0.5); this.dir.hitstop(0.1); this.dir.shake(0.62); this.dir.punch(-6); this.dir.blur(0.06, 0.012);
      foley.boom(0.5); foley.hit(1, this.pan(mid));
      this.words.spawn('XOẸT!', mid.clone().add(v3(0.2, 0.75, 0)), { size: 0.78, life: 0.65, ...SFX_STYLE.crit, yaw: -0.3 + wob(), roll: 0.12 + wob() * 0.5 });
      this.shapes.ring(mid.clone().setY(0.06), 2.6, { life: 0.4, col: '#ffffff' });
      this.spr.burst(mid, { n: 16, kind: 'streak', stretch: 9, size: 0.06, speed: 11, color: ['#ffffff', '#ffd426', '#ff5f7e'], life: 0.35, drag: 3 });
    } else {
      this.dir.hitstop(clamp(0.026 + n * 0.009, 0, 0.06)); this.dir.shake(0.2 + Math.min(n, 5) * 0.05 + (fin ? 0.12 : 0)); this.dir.punch(-1.6);
      foley.hit(0.25 + Math.min(n, 5) * 0.1, this.pan(mid));
      if (this.wordCool <= 0 && n >= 2) { this.wordCool = 1.1; this.words.spawn('XOẸT!', mid.clone().add(v3(rand(-0.2, 0.3), 0.55, 0)), { size: 0.42, life: 0.45, ...SFX_STYLE.sweep, yaw: wob() * 2, roll: wob() }); }
    }
    this.rage(gain);
  }

  /** Dashed into a tower of dishes. */
  smash(d: Pile) {
    this.smashed++;
    foley.crash(); this.dir.hitstop(0.09); this.dir.shake(0.9); this.dir.impact([4, 3], d.p.clone().setY(0.6), 0.5);
    this.hero.ch.setFace('shock');
    this.spr.burst(d.p.clone().setY(0.4), { n: 34, kind: 'shard', size: 0.1, speed: 6, up: 1.6, gravity: 12, color: ['#ffffff', '#dfe6f5', '#f0c9a0'], life: 1, pop: false });
    this.smoke.burst(d.p.clone().setY(0.2), { n: 10, size: 0.3, speed: 3.4, life: 0.7, kind: 'white' });
    this.words.spawn('CHOANG!', d.p.clone().setY(1.25), { size: 0.62, life: 0.8, ...SFX_STYLE.mom, roll: -0.1 });
    if (this.stats.fragile) { this.startMom('broken'); return; }
    this.time = Math.max(1, this.time - 8);
    hud.toast('-8 GIÂY', 'Vỡ chén! Đừng lướt vào chồng bát.');
  }

  // ================================================================ upgrades
  private openPicks() {
    const picks = rollPerks(this.perks);
    if (!picks.length) return;
    this.pending--;
    this.set('upgrade'); hud.set({ picks, pickIndex: 1 % picks.length, toast: null });
    foley.cloth(); foley.sparkle(3, 0.1); input.flush();
  }

  choose(i: number) {
    const picks = hud.get().picks, p: Pick | undefined = picks?.[i];
    if (!p || this.state !== 'upgrade') return;
    const full = PERKS.find((x) => x.id === p.id)!;
    full.apply(this.stats); this.perks.push(p.id);
    if (full.bonus) this.time += full.bonus;
    const pair = PAIRS.find((q) => (q.a === p.id && this.perks.includes(q.b)) || (q.b === p.id && this.perks.includes(q.a)));
    if (pair) { pair.apply(this.stats); hud.toast(`CỘNG HƯỞNG: ${pair.name}`, pair.desc); foley.boom(0.5); this.dir.flash(0.5, p.hue, 5); } else hud.toast(p.name.toUpperCase(), p.desc);
    foley.uiPick();
    hud.set({ picks: null, perks: this.perks.map((x) => PERKS.find((q) => q.id === x)!.name) });
    input.flush(); this.set('play'); this.pickDelay = 0.5;
    this.shapes.ring(this.player.pos.clone().setY(0.05), 2.6, { col: p.hue, life: 0.5, glow: 1.2 });
    this.spr.burst(this.player.pos.clone().setY(1), { n: 18, kind: 'star', size: 0.13, speed: 3, color: ['#ffffff', p.hue], life: 0.7 });
  }

  // ================================================================ ending
  startMom(f?: Fate) {
    if (this.state === 'mom') return;
    const fate: Fate = f ?? (this.mess.clean() >= 0.95 ? 'clean' : 'dirty');
    if (fate === 'clean') for (const t of this.mess.trash) if (t.st === 'idle') t.st = 'gone';
    if (fate === 'clean') { for (const b of this.mess.bunnies) b.st = 'gone'; for (const s of this.mess.stains) { s.hp = 0; s.goal = 0; } }
    this.set('mom'); hud.set({ toast: null, combo: 0 });
    this.seq = momReturns(this, fate);
  }

  finish(win: boolean, fate: Fate) {
    this.seq = null;
    const clean = win ? 1 : this.mess.clean(), left = Math.max(0, Math.ceil(this.time));
    const score = Math.round(clean * 6000 + (win ? left * 40 : 0) + this.best * 15 + this.ults * 300 - this.smashed * 250);
    const rank = !win ? (clean > 0.8 ? 'D' : 'F') : left >= 45 && !this.smashed ? 'S' : left >= 15 ? 'A' : 'B';
    let best = 0;
    try { best = Math.max(Number(localStorage.getItem('chore-best') ?? 0), score); localStorage.setItem('chore-best', String(best)); } catch { best = score; }
    const reason = win ? 'Mẹ không nói gì. Đó là lời khen cao nhất.' : fate === 'broken' ? 'Vỡ đúng cái chén mẹ thích nhất.' : pick(['Mẹ chỉ cần ba giây để tìm ra góc con giấu rác.', 'Sai một ly, đi một dép.', 'Tầm bắn của dép: vô hạn.']);
    const result: Result = { win, rank, score, clean, timeLeft: left, best, combo: this.best, ults: this.ults, reason, perks: hud.get().perks };
    this.mood('#ffffff', 0); shared.uSunAmt.value = 1; this.dir.resetPost(); this.post.bars = 0; this.dir.cut();
    if (win) { this.place(0.35, 1.5, 0.35); this.hero.equip('broom'); this.hero.go(POSES.shoulder, 0); this.hero.ch.setFace('cry'); this.dir.shot(v3(1.7, 1.15, 4.0), v3(-0.55, 1.05, 1.0), 40, 2); } else { this.place(0.35, 1.5, 0.5); this.hero.go(POSES.slam, 0); this.hero.equip(null); this.hero.ch.setFace('cry'); this.dir.shot(v3(1.5, 0.75, 3.7), v3(-0.45, 0.62, 1.2), 42, -3); }
    this.mom.root.position.set(1.35, 0, -1.7); this.mom.root.rotation.y = -0.1; this.mom.scale = 1.12; this.mom.go(MOM_POSES.hipHand, 0); this.mom.ch.setFace(win ? 'smile' : 'stern'); this.mom.settle(); this.world.slipper.visible = false;
    this.poseRate = 12;
    hud.set({ result, caption: null, banner: null, scan: null });
    this.set(win ? 'win' : 'lose');
    if (win) foley.sparkle(8, 0.1); else foley.momStep();
  }

  // ================================================================ frame
  step(rdt: number) {
    input.poll();
    this.real += rdt;
    const live = this.state === 'play' || this.state === 'intro' || this.state === 'ult' || this.state === 'mom' || this.state === 'title' || this.state === 'win' || this.state === 'lose';
    const dt = live ? this.dir.tick(rdt) : 0;
    shared.uTime.value += this.state === 'pause' ? 0 : live ? dt : rdt * 0.05;
    this.dir.calm = hud.get().calm;
    if (this.state === 'play') this.playStep(dt, rdt);
    else if (this.state === 'title') this.titleStep();
    this.seq?.update(dt);
    if (this.seq?.finished) this.seq = null;

    if (dt > 0) {
      this.mess.update(dt, this.player.pos, this.state === 'play', this.core.radius);
      this.smoke.update(dt); this.spr.update(dt); this.ghosts.update(dt);
      this.acc += dt;
      if (this.acc >= 1 / this.poseRate - 0.002) { this.hero.solve(this.acc); if (this.mom.root.visible) this.mom.solve(this.acc); this.acc = 0; }
    }
    this.core.group.position.y = this.core.radius > 0.004 ? this.core.group.position.y : 0;
    if (this.hose.visible) {
      const c = this.world.vacuum, a = c.localToWorld(v3(0, 0.2, 0.34)), da = v3(0, 0, 1).applyQuaternion(c.quaternion).multiplyScalar(0.45), b = this.hero.tip(0.6), db = this.hero.tip(0.95).sub(b);
      this.hose.update(a, da, b, db);
    }
    if (this.world.basket.visible) { const p = this.mom.bone('mid1L'); this.world.basket.position.copy(p).add(v3(0, -0.52 * this.mom.scale, 0)); this.world.basket.rotation.y = this.mom.root.rotation.y + 0.5; this.world.basket.scale.setScalar(this.mom.scale); this.world.basket.visible = this.mom.root.visible; }
    if (this.post.cut && !this.post.impact) this.post.seed = Math.floor(this.real * 12) * 1.37 + 1;
    this.dir.apply(this.state === 'pause' ? 0 : rdt);
    this.shapes.update(dt, this.stage.cam);
    this.words.update(live ? rdt : 0, this.stage.cam);
    this.apt.update(dt, this.stage.cam);
    this.light();
    this.sync(rdt);
    if (this.render) this.stage.render();
  }

  private light() {
    const c = this.stage.cam, R = v3(1, 0, 0).applyQuaternion(c.quaternion), B = v3(0, 0, 1).applyQuaternion(c.quaternion);
    for (const a of [this.hero.ch.uni, this.mom.ch.uni]) {
      a.uKey.value.copy(R).multiplyScalar(-0.52).addScaledVector(v3(0, 1, 0), 0.52).addScaledVector(B, 0.66).normalize();
      a.uRimDir.value.copy(R).multiplyScalar(0.85).addScaledVector(v3(0, 1, 0), 0.45).addScaledVector(B, -0.7).normalize();
    }
    if (this.keyMode === 'back') this.mom.ch.uni.uRimDir.value.set(0, 0.35, -1).normalize();
  }

  private titleStep() {
    const t = this.real * 0.22, w = this.stage.cam.aspect, wide = clamp((w - 0.8) / 0.9);
    const a = 0.42 + Math.sin(t) * 0.16, H = this.hero.root.position;
    const r = lerp(4.9, 3.25, wide);
    this.dir.shot(v3(H.x + Math.sin(a) * r, 0.78 + Math.sin(t * 1.3) * 0.08, H.z + Math.cos(a) * r), v3(H.x - 0.95 * wide, lerp(1.55, 1.12, wide), H.z), 42, -3);
    this.hero.wind.set(-3.5 + Math.sin(this.real * 1.7) * 2.5, 1.5, 0);
    this.post.vig = 0.4;
  }

  private playStep(dt: number, rdt: number) {
    if (input.take('next')) this.switchUlt();
    if (input.take('p1')) this.switchUlt(0);
    if (input.take('p2')) this.switchUlt(1);
    if (input.take('p3')) this.switchUlt(2);
    if (this.ready && !this.dir.frozen && input.take('ult', 220)) { this.cast(); return; }

    this.player.update(dt);
    if (this.state !== 'play') return;
    const P = this.player.pos;
    // camera: high three-quarter arena view, clamped so the set never runs out
    const asp = this.stage.cam.aspect, k = asp < 1 ? 1.32 : 1;
    const lead = v3(this.player.vel.x, 0, this.player.vel.z).multiplyScalar(0.07);
    this.focusT = Math.max(0, this.focusT - rdt);
    const focus = hud.get().calm ? 0 : Math.sin(Math.PI * this.focusT / .38) * .31;
    const tx = clamp(P.x + lead.x + clamp(this.focusAt.x - P.x, -.8, .8) * focus, -4.5, 4.5), tz = clamp(P.z + lead.z + clamp(this.focusAt.z - P.z, -.8, .8) * focus, -2.7, 2.9);
    const c = this.dir.cam, s = 1 - Math.exp(-7 * rdt);
    c.p.lerp(v3(tx, 5.0 * k, tz + 5.4 * k), s); c.t.lerp(v3(tx, 0.62, tz - 0.55), s); c.fov = damp(c.fov, 41 - 5.8 * focus, 10, rdt); c.roll = damp(c.roll, 0, 6, rdt);

    this.time -= dt; this.comboT -= dt; this.critCool -= dt; this.wordCool -= dt; this.pickDelay -= dt;
    if (this.comboT <= 0 && this.combo) this.combo = 0;
    if (this.ready && Math.random() < dt * 26) this.spr.burst(P.clone().add(v3(rand(-0.35, 0.35), rand(0, 0.9), rand(-0.35, 0.35))), { n: 1, kind: 'streak', stretch: 7, size: 0.04, speed: 2.6, up: 3, dir: v3(0, 1.4, 0), color: ['#ffffff', ULTS[this.ult].hue], life: 0.4 });

    // dust keeps crawling out while there is still real work left
    const n = this.mess.counts();
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = rand(4.2, 6.2); if (this.time > 26 && n[1] + n[2] > 0 && n[0] < 12) this.mess.spawnBunny(); }

    // corners
    for (let z = 0; z < 3; z++) if (!this.zoneDone[z] && this.mess.load(z) === 0) {
      this.zoneDone[z] = true; this.pending++; this.pickDelay = Math.max(this.pickDelay, 0.7);
      foley.squeak(1); foley.sparkle(6, 0.1); hud.toast(`${ZONES[z]} SẠCH BÓNG`, 'Bản năng sinh tồn trỗi dậy');
      for (let i = 0; i < 9; i++) this.spr.burst(v3(rand(-1.8, 1.8) + (z - 1) * 4.6, 0.05, rand(-3, 3)), { n: 1, kind: 'glint', size: rand(0.3, 0.6), speed: 0, spread: 0, life: 0.6, glow: 1.4, delay: 0.5 });
    }
    if (this.mess.clean() >= 1) {
      if (this.doneT < 0) { this.doneT = 1.3; this.pending = 0; foley.ding(); foley.sparkle(8, 0.1); hud.toast('CẢ NHÀ SẠCH BÓNG', `Còn dư ${Math.ceil(this.time)} giây`); this.dir.slow(0.35, 0.7); this.dir.flash(0.4, '#fff7e6', 5); }
      this.doneT -= rdt;
      if (this.doneT <= 0) { this.startMom('clean'); return; }
    } else if (this.pending > 0 && this.pickDelay <= 0 && this.player.st === 'move') { this.openPicks(); return; }

    // clock
    const sec = Math.ceil(this.time);
    if (sec !== this.lastSec) {
      this.lastSec = sec; this.apt.setClock(sec);
      if (sec <= 30 || sec % 2 === 0) { const hard = sec <= 10 ? 1 : sec <= 30 ? 0.4 : 0; if (sec % 2) foley.tick(hard); else foley.tock(hard); }
      if (sec <= 10 && sec > 0) foley.heart(0.9);
      if (sec === 60 || sec === 30) hud.toast(sec === 60 ? 'CÒN 1 PHÚT' : 'CÒN 30 GIÂY', sec === 60 ? 'Mẹ đang đợi đèn đỏ.' : 'Mẹ đã vào thang máy.');
    }
    const danger = clamp((20 - this.time) / 20) * (0.6 + 0.4 * Math.sin(this.real * 9));
    this.post.vig = lerp(0.34, 0.62, danger); this.post.vigCol.set('#1c0f2a').lerp(new THREE.Color('#a8001c'), danger);
    if (this.time <= 0) { this.time = 0; this.startMom(); }
  }

  /** Push gameplay numbers to React at ~12 Hz. */
  private sync(rdt: number) {
    this.hudT -= rdt;
    if (this.hudT > 0) return;
    this.hudT = 0.08;
    if (this.state !== 'play' && this.state !== 'ult') return;
    const c = this.mess.counts(), z = [0, 1, 2].map((i) => Math.round(clamp(1 - this.mess.load(i) / this.mess.total[i]) * 100)) as [number, number, number], h = hud.get();
    hud.set({ time: Math.max(0, Math.ceil(this.time)), rage: Math.round(this.rageV), ready: this.ready, combo: this.combo, clean: Math.floor(this.mess.clean() * 100), ult: this.ult });
    if (c.some((v, i) => v !== h.left[i])) hud.set({ left: c });
    if (z.some((v, i) => v !== h.zones[i])) hud.set({ zones: z });
  }

  // ================================================================ debug / verification hooks
  cheat = {
    rage: () => { this.rageV = 99.9; this.ready = false; this.rage(1); },
    ult: (i: 0 | 1 | 2) => { this.ult = i; this.ready = true; this.manual = true; this.cast(); },
    zone: (x: number) => zoneOf(x),
    bin: BIN,
  };
}

let game: Game | null = null;
export function boot(canvas: HTMLCanvasElement): Game {
  if (game) return game;
  const q = new URLSearchParams(location.search), debug = q.has('debug');
  game = new Game(canvas, debug);
  if (debug || q.get('qa') === '1') (window as unknown as { __co: unknown }).__co = { game, hud, foley, input, THREE };
  input.attach(canvas);
  window.addEventListener('resize', () => game!.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden && game!.state === 'play') game!.pause(true); });
  game.load().then(() => { (window as unknown as { ready: boolean }).ready = true; }).catch((e: Error) => { console.error(e); hud.set({ screen: 'error', error: e.message }); });
  return game;
}
