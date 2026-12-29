import {daylight} from '../fusion/daylight';
import {ownedEvos,EVOS} from '../fusion/evolutions';
import {FusionRound} from '../fusion/round';
import {HATS as FUSION_HATS} from '../tower/game/meta';
import {roomFor,THEMES} from '../fusion/catalog';
import * as THREE from 'three';
import { Cat, PERCH } from './actors/cat';
import { VIEW } from './actors/cloth';
import { EnemyHazards } from './actors/enemyHazards';
import { DEFAULT_HP, EnemyPort, type Enemy, type Kind as EnemyKind } from './actors/enemyPort';
import { ATTACKS, FACES, Hero, P } from './actors/hero';
import { Mom, MOM_FACES } from './actors/mom';
import { Calls, type MotherCallView, type MotherJobView } from './calls';
import { Companions } from './combat/companions';
import { MomBoss } from './combat/momboss';
import { Pickups, type PickupKind } from './combat/pickups';
import { dressHero } from './combat/recolor';
import { Weapons } from './combat/weapons';
import { Foley } from './core/audio';
import { Input, type Btn } from './core/input';
import { clamp, damp, dampAng, inv, rand, Rng } from './core/math';
import { Music } from './core/music';
import { Voice } from './core/voice';
import { CamRig, Seq } from './core/seq';
import { ACH } from './data/achievements';
import { EVENTS, type ChuyenXom, type EventCtx } from './data/events';
import { CHAR, CHARS, WEAPONS } from './data/loadout';
import { DAY_NAMES, FAIL_LINES, PASS_LINES, QUIPS } from './data/lines';
import { MOD, type DayMod } from './data/modifiers';
import { RELIC } from './data/relics';
import { activeDuos, DUOS, ELEM, elemCount, UP, type Elem, type Rarity } from './data/upgrades';
import { ExtraEvents } from './extra-events';
import { Pipeline } from './gfx/post';
import { loadFonts, sfxTexture } from './gfx/textures';
import { G } from './gfx/toon';
import { UltFx } from './gfx/ultfx';
import { PAL, SP, Vfx } from './gfx/vfx';
import { cosmosUlt, prewarmExtraUlts, slipperUlt } from './new-ults';
import { addRelic, addUpgrade, computeStats, draft, draftRelics, hpMaxOf, levelRandom, NODE_INFO, newRun, hash, makeMap, rngFor, shopStock, todayKey, type Choice, type MapNode, type NodeKind, type RunData, type ShopItem } from './rogue/run';
import { award, buyPerk, buyUnlock, isUnlocked, loadSave, persist, type Save } from './rogue/save';
import { baseStats, type Stats } from './rogue/stats';
import { dayIntro, finale, intro, momArrives, momDefeated, quickCheck, titleShot } from './story';
import { floodUlt, plateUlt, vacuumUlt } from './ults';
import { Mess, ZONES, type Cleaned, type MessMod } from './world/mess';
import { blocked, collide, Room, RX0, RX1, RZ0, RZ1, SINK } from './world/room';

export type Phase = 'load' | 'title' | 'map' | 'node' | 'intro' | 'play' | 'ult' | 'pick' | 'relic' | 'call' | 'finale' | 'report' | 'result';
export type Mode = 'classic' | 'week' | 'daily';
export const SPECIALS = [{ key: 4, kick: 'Thiên Vệ Sinh', name: 'Tổng Vệ Sinh Vũ Trụ' }, { key: 5, kick: 'Mẹ Truyền Nhân', name: 'Vạn Dép' }] as const;
export const NEED = 95;
export const ULTS: { kick: string; name: string; el: Elem; group: Elem[]; what: string }[] = [
  { kick: 'Hút Bụi', name: 'Địa Bạo Thiên Tinh', el: 'gio', group: ['gio', 'dien'], what: 'rác và bụi' },
  { kick: 'Thủy Độn', name: 'Đại Hồng Thủy Lau Sàn', el: 'nuoc', group: ['nuoc', 'nha'], what: 'vết bẩn' },
  { kick: 'Bí Thuật', name: 'Tốc Biến Rửa Bát', el: 'bot', group: ['bot', 'lua'], what: 'chén đĩa' },
];
export const STAGES = ['Đầu ngõ', 'Đang gửi xe', 'Gặp cô Sáu', 'Lên cầu thang', 'Trước cửa'] as const;
const TEXTS = ['', 'Mẹ đang gửi xe.', 'Gặp cô Sáu, đứng nói chuyện chút.', 'Mẹ lên cầu thang rồi nghen.', 'Tới cửa rồi. Mở cho mẹ.'];
const BOSS_NAMES: Record<string, string> = { king: 'Vua Bụi', golem: 'Chồng Bát Đĩa', washer: 'Máy Giặt Nổi Loạn', queen: 'Gián Chúa', cooker: 'Nồi Cơm Thiu Bạo Chúa' };
export const xpNeed = (level: number) => 24 + level * 18;

export interface DayReport { day: number; kind: NodeKind; pass: boolean; pct: number; goal: number; coins: number; breakdown: [string, number][]; hpLost: number; rival: number | null; line: string; early: boolean; cleaned: number; kills: number; combo: number; reason: string; bossAlive: boolean }
export interface Result { mode: Mode; win: boolean; rank: string; line: string; pct: number; left: number; combo: number; ults: number; broken: number; cleaned: number; ups: Record<string, number>; relics: string[]; score: number; best: boolean; days: number; kills: number; banked: number; week: number; heat: number; parries: number; hits: number }
export interface NodeView { kind: 'shop' | 'event' | 'rest'; shop?: ShopItem[]; event?: ChuyenXom; outcome: string | null; quip?: string }
export interface AchPop { n: number; id: string }
export interface Tutorial { move: boolean; sweep: boolean; dash: boolean; wash: boolean; ult: boolean }

export interface Hud {
  phase: Phase; paused: boolean; mode: Mode; time: number; duration: number; goal: number; pct: number; left: [number, number, number];
  rage: number; ready: boolean; ult: number; combo: number; comboK: number; zones: boolean[]; ups: Record<string, number>; relics: string[]; stage: number;
  hp: number; hpMax: number; shield: boolean; coins: number; dashes: number; dashMax: number; xp: number; xpNext: number; level: number;
  char: string; weapon: string; day: number; week: number; heat: number; mod: string | null; rival: number | null;
  boss: { name: string; hp: number; max: number; mom: boolean } | null; special: number; canEarly: boolean; momFight: boolean;
  toast: { id: number; text: string; sub?: string } | null; card: { id: number; kick: string; title: string } | null; cap: { who: string; text: string } | null; phone: string | null; scan: boolean;
  choices: Choice[]; pickReason: 'zone' | 'level' | 'reward'; rerolls: number; relicChoices: string[];
  run: RunData | null; available: string[]; node: NodeView | null; report: DayReport | null; result: Result | null;
  motherCall: MotherCallView | null; sideJob: MotherJobView | null;
  hurtId: number; achievement: AchPop | null; save: Save; saveRev: number;
  quip: { id: number; text: string } | null; canPet: boolean; tutorial: Tutorial | null; shakeOn: boolean; voiceOn: boolean;
  lensCount?:number; liveOn?:boolean;
  reduce: boolean; volume: number; music: number; mono: boolean; tip: boolean; error: string | null;
}

class Store {
  s: Hud;
  private subs = new Set<() => void>();
  constructor(s: Hud) { this.s = s; }
  get = () => this.s;
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  set(p: Partial<Hud>) {
    for (const k in p) if (p[k as keyof Hud] !== this.s[k as keyof Hud]) { this.s = { ...this.s, ...p }; this.subs.forEach((f) => f()); return; }
  }
}

const ls = { get: (k: string) => { try { return localStorage.getItem('fusion.'+k)??localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem('fusion.'+k, v); } catch { /* private mode */ } } };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Time-of-day grade per weekday: [lit, shade, rim]. Wednesday is the original golden afternoon. */
const MOODS: [number, number, number][][] = [
  [[1.13, 1.12, 1.03], [0.79, 0.76, 0.85], [1.0, 0.93, 0.72]],
  [[1.22, 1.15, 0.98], [0.87, 0.79, 0.77], [1.0, 0.9, 0.64]],
  [[1.2, 1.06, 0.8], [0.84, 0.72, 0.74], [1.0, 0.83, 0.52]],
  [[0.99, 0.95, 1.04], [0.66, 0.62, 0.82], [0.78, 0.74, 1.0]],
  [[1.27, 0.95, 0.68], [0.83, 0.61, 0.72], [1.0, 0.64, 0.38]],
  [[0.86, 0.9, 1.12], [0.55, 0.56, 0.82], [0.52, 0.72, 1.0]],
  [[1.22, 0.9, 0.76], [0.77, 0.55, 0.66], [1.0, 0.52, 0.4]],
];
function grade(day: number) {
  const [lit, shd, rim] = MOODS[clamp(day - 1, 0, 6)];
  G.uLit.value.set(...lit); G.uShd.value.set(...shd); G.uRimC.value.set(...rim);
}

export class Game {
  hud: Store; fusion!:FusionRound; bargainUsed=false;restocks=0;
  equipHat(id:string){persist(this.save);const h=FUSION_HATS.find(x=>x.id===id);if(!h||this.hud.s.phase!=='title')return;
    const hats=this.save.hats??['none'];if(!hats.includes(id)){if(this.save.bank<h.cost){this.snd.womp();return;}this.save.bank-=h.cost;hats.push(id);}
    this.save.hats=hats;this.save.hat=id;this.hero.hat(id);this.snd.ui();this.refreshSave();}
  shopDeal(restock:boolean){const r=this.run,n=this.hud.s.node;if(this.hud.s.phase!=='node'||!r||n?.kind!=='shop'||!n.shop)return;
    if(restock){const fee=8+this.restocks*6;if(this.restocks>=2||r.coins<fee)return;r.coins-=fee;this.restocks++;
      const stock=shopStock(r,rngFor(r,'restock:'+r.at+':'+this.restocks),this.perks.van??0);
      this.set({node:{...n,shop:stock,quip:'Hàng mới vừa về. Xem thử đi con!'}});}
    else{if(this.bargainUsed||!n.shop.some(it=>!it.sold))return;this.bargainUsed=true;
      this.set({node:{...n,shop:n.shop.map(it=>it.sold?it:{...it,price:Math.max(1,Math.round(it.price*.85))}),quip:'Thôi được, bớt 15% lô này. Đừng kể Mẹ!'}});}
    this.snd.cash();this.sync();}

  pipe!: Pipeline;
  scene = new THREE.Scene();
  rig = new CamRig();
  hero!: Hero;
  mom!: Mom;
  cat!: Cat;
  room!: Room;
  mess!: Mess;
  vfx!: Vfx;
  ufx!: UltFx;
  snd = new Foley();
  music = new Music(this.snd);
  voice = new Voice();
  input: Input;
  seq: Seq | null = null;
  stats: Stats = baseStats();
  rng = new Rng();
  time = 180;
  items!: Weapons;
  calls!: Calls;
  extraEvents!: ExtraEvents;
  enemyPort!: EnemyPort;
  hazards!: EnemyHazards;
  companions!: Companions;
  pickups!: Pickups;
  boss!: MomBoss;
  save: Save = loadSave();
  run: RunData | null = null;
  mode: Mode = 'classic';
  day = 1;
  node: MapNode | null = null;
  duoSet = new Set<string>();
  perks: Record<string, number> = {};
  heroId = 'ti';
  vel = new THREE.Vector3();
  rage = 0;
  stop = 0;
  broken = 0;
  usedUlts = 0;
  reason: 'dirt' | 'bowl' | 'rug' | 'faint' | 'mom' = 'dirt';
  skippable = false;
  barTo = 0;
  spdTo = 0;
  darkTo = -1;

  private classicUps: Record<string, number> = {};
  private specialCharge = 0;
  private specialCooldown = 0;
  private duration = 180;
  private dayGoal = NEED;
  private mod: DayMod | null = null;
  private rival: { pct: number; rate: number } | null = null;
  private waveT = 0;
  private waveN = 0;
  private waveMax = 0;
  private raf = 0;
  private last = 0;
  private dead = false;
  private maxDpr = 1;
  private dpr = 1;
  private ft = 16;
  private ftN = 0;
  private imp: { i: number; t: number; b: [number, number][] } | null = null;
  private flashK = 0;
  private flashD = 8;
  private combo = 0;
  private comboT = 0;
  private maxCombo = 0;
  private chain = 0;
  private chainT = 0;
  private struck = false;
  private arced = false;
  private lunge = 0;
  private dashD = 0.34;
  private dashLeft = 1;
  private dashRegen = 0;
  private dashV = new THREE.Vector3();
  private inv = 0;
  private critCd = 0;
  private washT = 0;
  private hold = 0;
  private foot = 0;
  private zoneDone = [false, false, false, false];
  private pickQ = 0;
  private pickQueue: ('zone' | 'level')[] = [];
  private rewardQueue: ('upgrade' | 'relic')[] = [];
  private dayRerolls = 0;
  private manual = false;
  private wasReady = false;
  private evN = 0;
  private evT = 0;
  private gust = 0;
  private modT = 0;
  private shocks: { p: THREE.Vector3; t: number; r: number }[] = [];
  private blades: { p: THREE.Vector3; d: THREE.Vector3; yaw: number; t: number; a: number }[] = [];
  private booms: THREE.Vector3[] = [];
  private cleaned = 0;
  private dayKills = 0;
  private startAll = 1;
  private toastId = 0;
  private allyT = 0;
  private hideId = 0;
  private passiveDepth = 0;
  private quipAt = 0;
  private quipN = 0;
  private idleT = 0;
  private petted = false;
  private bossNagged = false;
  private doomed = false;
  private blinkOn = false;
  private ratAt = 0;
  private pickOpenedAt = 0;
  private petCd = 0;
  private moved = 0;
  private swings = 0;
  private hurtN = 0;
  private achQueue: string[] = [];
  private achT = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.input = new Input(canvas);
    this.hud = new Store({
      phase: 'load', paused: false, mode: 'classic', time: 180, duration: 180, goal: NEED, pct: 0, left: [0, 0, 0],
      rage: 0, ready: false, ult: 0, combo: 0, comboK: 0, zones: [false, false, false, false], ups: {}, relics: [], stage: 0,
      hp: 0, hpMax: 0, shield: false, coins: 0, dashes: 1, dashMax: 1, xp: 0, xpNext: xpNeed(1), level: 1,
      char: 'ti', weapon: 'broom', day: 1, week: 1, heat: 0, mod: null, rival: null, boss: null, special: 0, canEarly: false, momFight: false,
      toast: null, card: null, cap: null, phone: null, scan: false, choices: [], pickReason: 'zone', rerolls: 0, relicChoices: [],
      run: null, available: [], node: null, report: null, result: null, motherCall: null, sideJob: null, hurtId: 0, achievement: null, save: this.save, saveRev: 0,
      quip: null, canPet: false, tutorial: null, shakeOn: ls.get('cod.shake') !== '0', voiceOn: ls.get('cod.voice') !== '0',
      liveOn:ls.get('cod.live')==='1',
      reduce: ls.get('cod.reduce') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches, volume: Number(ls.get('cod.vol') ?? 0.85), music: Number(ls.get('cod.music') ?? 0.55), mono: false, tip: true, error: null,
    });
    this.input.onAny = (b) => this.onKey(b);
    this.calls = new Calls(this);
    this.music.volume = this.hud.s.music;
    this.voice.enabled = this.hud.s.voiceOn; this.voice.volume = this.hud.s.volume;
    this.rig.shakeScale = this.hud.s.shakeOn ? 1 : 0.2;
    window.addEventListener('pointerdown', this.wake);
    window.addEventListener('keydown', this.wake);
  }

  private wake = () => {
    if (location.hash === '#qa') return;
    this.snd.start(); this.snd.setVolume(this.hud.s.volume);
    this.music.setMood(this.moodFor());
  };

  async load() {
    await loadFonts();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    if (this.dead) return;
    try { this.pipe = new Pipeline(this.canvas, location.hash === '#qa'); } catch { this.hud.set({ error: 'Trình duyệt này chưa bật WebGL 2 nên game không chạy được. Hãy thử Chrome, Edge hoặc Firefox bản mới.' }); return; }
    const { scene } = this;
    this.room = new Room(scene);
    this.vfx = new Vfx(scene);
    this.ufx = new UltFx(scene, this.pipe.overlay);
    this.hero = new Hero(scene);
    this.mom = new Mom(scene);
    this.cat = new Cat(scene);
    this.mess = new Mess(scene, this.room, this.vfx, this.snd);
    this.fusion = new FusionRound(this);
    this.items = new Weapons(scene, this.hero, this.mess, this.vfx, this.snd);
    this.companions = new Companions(this);
    this.pickups = new Pickups(scene);
    this.boss = new MomBoss(this);
    this.hazards = new EnemyHazards(scene, {
      damage: (p, big) => this.touched(p, big),
      parry: (p) => { this.snd.hit(); this.vfx.words.emit('PHẢN ĐÒN!', p.clone().setY(0.9), { h: 0.4, fill: '#ffd426' }); this.onParry(1); },
      impact: (p) => this.vfx.hitFx(p, 0.7),
      bossHit: (e, dir, dmg) => this.enemyPort.hit(e, dmg * this.stats.damage, dir),
    });
    this.enemyPort = new EnemyPort(scene, {
      bounds: [RX0, RX1, RZ0, RZ1], blocked,
      spot: (r) => { for (let i = 0; i < 80; i++) { const x = this.rng.range(RX0 + r, RX1 - r), z = this.rng.range(RZ0 + r, RZ1 - r); if (!blocked(x, z, r)) return [x, z]; } return [0, 1]; },
    }, {
      shed: (e) => { this.mess.litter('paper', e.p.x, e.p.z, 0.2); },
      touch: (e) => this.touched(e.p, e.king),
      slam: (e) => { this.vfx.rings.emit(e.p, 1.7); this.rig.shake(0.5); if (Math.hypot(e.p.x - this.hero.pos.x, e.p.z - this.hero.pos.z) < 1.4) this.touched(e.p, true); },
      tell: (e) => this.hazards.tell(e.aim.clone().setY(0), e.king ? 1.4 : 0.7, 0.65),
      die: (e) => this.enemyDied(e),
      escape: (e) => { this.vfx.puffs.emit(e.p, { n: 6, size: 0.2, life: 0.5 }); this.vfx.words.emit('CHÍT CHÍT!', { x: e.p.x, y: 0.9, z: e.p.z }, { h: 0.34, fill: '#d0c0b8', life: 0.9 }); this.toast('Chuột trốn mất rồi!', 'Mang theo cả bao xu…'); this.snd.womp(); },
      bossDefeated: (e) => this.bossDown(e),
      plate: (p, to) => this.hazards.plate(p, to), stink: (p) => this.hazards.stink(p),
      brood: (e) => { if (this.enemyPort.active.length < 9) this.enemyPort.spawn('roach', this.hero.pos, 2, e.p.clone()); },
      suck: (e, dt) => { if (Math.hypot(e.p.x - this.hero.pos.x, e.p.z - this.hero.pos.z) < 4) { const v = e.p.clone().sub(this.hero.pos).setY(0); if (v.lengthSq() > 0.01) { this.hero.pos.addScaledVector(v.normalize(), dt * 2.25); collide(this.hero.pos, 0.27); } } },
      crash: (e) => { this.vfx.rings.emit(e.p, 2); this.rig.shake(0.7); if (Math.hypot(e.p.x - this.hero.pos.x, e.p.z - this.hero.pos.z) < 1.5) this.touched(e.p, true); },
    });
    this.mess.onClean = (c) => this.credit(c);
    this.mess.onBump = (b) => this.bump(b.p, b.big);
    this.pickups.onCollect = (k, v, p) => this.collected(k, v, p);
    this.cat.onPaw = (x, z, yaw) => this.paw(x, z, yaw);
    this.cat.onArrive = () => { if (this.hud.s.phase === 'play' && !this.stats.ally) { const p = this.cat.pos; for (let i = 0; i < 2; i++) this.mess.litter(this.rng.pick(['paper', 'can', 'tea'] as const), clamp(p.x + rand(-0.6, 0.6), -4.6, 5.7), clamp(p.z + rand(0.7, 1.2), -2.9, 3), 1); } };
    this.extraEvents = new ExtraEvents(this);
    VIEW.cam = this.rig.cam;
    this.snd.volume = this.hud.s.volume;
    this.resize();
    this.warm(); this.prewarmPort(); prewarmExtraUlts(this);
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVis);
    this.toTitle();
    if (location.hash !== '#qa') { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); }
    else (window as unknown as { game: Game }).game = this;
  }

  /** Compile every shader and upload every texture up front: cinematics must not hitch. */
  private warm() {
    const { ufx, hero: h, mom: m, room, pipe } = this, on: THREE.Object3D[] = [ufx.core, ufx.bag, ufx.bucket, ufx.wave, ufx.flood, h.board, h.canister, m.root, m.shadow, m.slipper, room.hall], was = on.map((o) => o.visible);
    for (const s of ['RÚT!', 'BỊCH!', 'RẮC!', 'KÍT!', 'PHẶT!', 'ĐING!', 'XOẸT!', 'RẦM!', 'MẸ VỀ?!', 'DỌN!', 'NGOAN!', 'BỐP!!!']) sfxTexture(s, s === 'RẦM!' || s === 'PHẶT!' || s === 'ĐING!' || s === 'DỌN!' || s === 'NGOAN!' ? { fill: '#ffd426' } : {});
    on.forEach((o) => (o.visible = true)); ufx.vortexAt(new THREE.Vector3(0, 1, 0), 1, 1); h.setAura(1); this.vfx.puffs.emit({ x: 0, y: 1, z: 0 }, { n: 1 }); this.vfx.hitFx({ x: 0, y: 1, z: 0 }); this.vfx.rings.emit({ x: 0, y: 0, z: 0 }, 1); this.vfx.arcs.emit({ x: 0, y: 1, z: 0 }, q1.identity(), 0, 1, 1, 2, [1, 1, 1]); this.vfx.words.emit('RÚT!', { x: 0, y: 1, z: 0 });
    this.rig.shot({ p: [0, 2, 5], l: [0, 1, 0], f: 60 }); this.rig.update(0.016, h.pos, 0, 0, 0); this.vfx.update(0.016, this.rig.cam); h.update(0.016);
    for (const n of Object.keys(FACES)) { h.setFace(n); pipe.r.initTexture(h.head.uniforms.uFace.value); }
    for (const n of Object.keys(MOM_FACES)) pipe.r.initTexture(m.setFace(n));
    pipe.render(this.scene, this.rig.cam, 0.5, [room.floor]); pipe.u.uImp.value = 1; pipe.render(this.scene, this.rig.cam); pipe.u.uImp.value = 0;
    on.forEach((o, i) => (o.visible = was[i])); this.vfx.clear(); ufx.reset(); h.setAura(0); m.setFace('cold');
  }
  private prewarmPort() {
    const names: EnemyKind[] = ['bunny', 'roach', 'mosquito', 'sock', 'king', 'golem', 'washer', 'queen', 'rat', 'cooker'];
    names.forEach((k, i) => this.enemyPort.spawn(k, this.hero.pos, DEFAULT_HP[k], new THREE.Vector3(-3 + (i % 4) * 1.6, 0, -1 + (i >> 2) * 1.6)));
    this.hazards.plate(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); this.hazards.stink(new THREE.Vector3(-1, 0, 0)); this.hazards.step(0.016, this.hero.pos.clone().setX(99));
    for (const k of ['coin', 'heart', 'lixi', 'xp'] as PickupKind[]) this.pickups.spawn(k, new THREE.Vector3(0, 0.5, 1));
    this.pipe.render(this.scene, this.rig.cam, 0.5, [this.room.floor]); this.enemyPort.clear(); this.hazards.clear(); this.pickups.clear();
  }
  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); window.clearTimeout(this.hideId);
    window.removeEventListener('resize', this.resize); document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('pointerdown', this.wake); window.removeEventListener('keydown', this.wake);
    this.music.dispose(); this.voice.dispose();
    this.enemyPort?.dispose(); this.hazards?.dispose(); this.extraEvents?.dispose(); this.companions?.dispose();
    this.input.dispose(); void this.snd.ctx?.close(); this.pipe?.r.dispose();
  }
  private onVis = () => { if (document.hidden && (this.hud.s.phase === 'play' || this.hud.s.phase === 'call')) this.pause(true); this.snd.suspend(document.hidden || this.hud.s.paused); };
  resize = () => {
    const w = innerWidth, h = innerHeight;
    this.maxDpr = Math.min(devicePixelRatio || 1, Math.sqrt(3.4e6 / Math.max(1, w * h)), 2);
    this.dpr = Math.min(this.dpr, this.maxDpr) || this.maxDpr;
    if (location.hash === '#qa') this.dpr = 1;
    this.rig.cam.aspect = w / h;
    this.pipe.resize(w, h, this.dpr);
    this.ufx.camAsp = w / h;
  };
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const ms = now - this.last; this.last = now;
    if (!document.hidden) this.adapt(ms);
    this.tick(Math.min(0.05, ms / 1000));
    this.render();
  };
  /** Keep the action at frame rate: trade resolution, never timing. */
  private adapt(ms: number) {
    if (ms > 200) return;
    this.ft = this.ft * 0.95 + ms * 0.05;
    if (++this.ftN < 50) return;
    this.ftN = 0;
    const d = this.ft > 21 ? Math.max(0.55, this.dpr * 0.86) : this.ft < 12.5 && this.dpr < this.maxDpr ? Math.min(this.maxDpr, this.dpr * 1.08) : this.dpr;
    if (Math.abs(d - this.dpr) > 0.01) { this.dpr = d; this.pipe.resize(innerWidth, innerHeight, d); }
  }

  /* ------------------------------------------------------------------ hud helpers */

  set(p: Partial<Hud>) {
    this.narrate(p);
    this.hud.set(p);
  }
  private narrate(p: Partial<Hud>) {
    const s = this.hud.s, c = p.motherCall;
    if (p.cap?.who === 'Mẹ' && p.cap.text !== s.cap?.text) this.voice.say(p.cap.text);
    if (c && !c.ringing && c.outcome === null && s.motherCall?.ringing) this.voice.say(c.q);
    if (c?.reply && c.reply !== s.motherCall?.reply) this.voice.say(c.reply, c.outcome === -1 ? 1.5 : 1.2);
    if (p.report && p.report !== s.report) this.voice.say(p.report.line);
  }
  toast(text: string, sub?: string) { if(this.fusion)this.fusion.quiet=2.7;this.set({ toast: { id: ++this.toastId, text, sub } }); }
  card(kick: string, title: string) { this.set({ card: { id: ++this.toastId, kick, title } }); }
  private refreshSave() { persist(this.save); this.set({ save: this.save, saveRev: this.hud.s.saveRev + 1 }); }
  private moodFor() {
    const p = this.hud.s.phase;
    if (p === 'title' || p === 'load') return 'title';
    if (p === 'map' || p === 'node' || p === 'report' || p === 'relic' || p === 'result' || (p === 'pick' && this.hud.s.pickReason === 'reward')) return 'map';
    if (this.boss?.active) return 'boss';
    if (p === 'finale' || p === 'ult') return 'off';
    return this.time <= 15 ? 'hot' : 'play';
  }
  private refreshMood() { if (this.snd.ctx) this.music.setMood(this.moodFor()); }

  ach(id: string) {
    const a = award(this.save, id);
    if (a) { this.achQueue.push(id); this.refreshSave(); }
  }
  private total(k: keyof Save['total'], n: number) {
    this.save.total[k] += n;
    const t = this.save.total;
    if (t.cleaned >= 100) this.ach('first');
    if (t.kills >= 80) this.ach('kill80');
    if (t.parries >= 8) this.ach('parry');
    if (t.perfectCalls >= 10) this.ach('calls');
    if (t.events >= 12) this.ach('events');
    if (t.dishes >= 200) this.ach('dishes');
    if (t.ults >= 25) this.ach('ults');
    if (t.early >= 5) this.ach('early');
    if (t.pets >= 10) this.ach('sen');
  }

  /** A little speech bubble over the hero; rate limited so it stays funny. */
  quip(kind: keyof typeof QUIPS, chance = 1) {
    const now = performance.now();
    if (Math.random() > chance || now - this.quipAt < 6500) return;
    this.quipAt = now;
    const list = QUIPS[kind];
    this.set({ quip: { id: ++this.quipN, text: list[Math.floor(Math.random() * list.length)] } });
  }

  private learn(k: keyof Tutorial) {
    const t = this.hud.s.tutorial;
    if (!t || t[k]) return;
    const n = { ...t, [k]: true };
    this.snd.ding();
    if (Object.values(n).every(Boolean)) { this.save.tutorial = true; this.refreshSave(); this.set({ tutorial: null }); this.toast('Tốt nghiệp khoá Dọn Nhà!', 'Giờ thì chiến thôi'); }
    else this.set({ tutorial: n });
  }

  /** The cat accepts tribute. Once a day it even heals you. */
  petCat() {
    if (this.hud.s.phase !== 'play' || !this.hud.s.canPet || this.petCd > 0) return;
    this.petCd = 9;
    const c = this.cat.pos;
    this.snd.meow();
    this.vfx.words.emit('GRỪ GRỪ~', { x: c.x, y: c.y + 0.75, z: c.z }, { h: 0.3, fill: '#ffb3c6', life: 1.1 });
    this.vfx.sparks.emit({ x: c.x, y: c.y + 0.45, z: c.z }, { n: 10, k: SP.dot, size: 0.05, vel: 0.8, up: 1.4, life: 0.8, c: [[1.3, 0.5, 0.7], [1.3, 0.8, 0.9]] });
    this.hero.setFace('happy'); this.gain(12);
    if (this.run && !this.petted) { this.petted = true; this.run.hp = Math.min(hpMaxOf(this.run, this.perks), this.run.hp + 1); this.vfx.words.emit('+1 MÁU', { x: this.hero.pos.x, y: 2.1, z: this.hero.pos.z }, { h: 0.34, fill: '#ff8fa0' }); }
    this.fusion.say('Mèo Chủ Tịch','Được rồi. Trẫm tha cho một mạng.');
    this.quip('pet');
    this.total('pets',1);this.fusion.record('pet');this.fusion.liveSay('pet');
  }

  /* ------------------------------------------------------------------ menus */

  private resetWorld() {
    this.fusion?.reset();
    this.seq = null; this.stop = 0; this.clearInk();
    this.extraEvents.reset(); this.enemyPort.clear(); this.hazards.clear(); this.pickups.clear(); this.companions.reset(); this.boss.clear(); this.calls.reset(); this.items.reset();
    this.clean(); this.mom.root.visible = false; this.mom.shadow.visible = false; this.vfx.clear();
    this.room.door.rotation.y = 0; this.room.hall.visible = false; this.room.rug.scale.y = 1;
    this.floorState(0, 1, -99);
    grade(3);
  }

  toTitle() {
    this.room.setTheme('khach');
    this.resetWorld();
    this.run = null; this.node = null; this.mode = 'classic';
    this.wear(this.save.char);
    this.items.equip(this.save.weapon);
    this.mess.reset(4, { litter: 1, stain: 1, bunny: 1, dish: 1 });
    this.cat.sit(0);
    this.time = 180;
    this.set({ phase: 'title', paused: false, result: null, report: null, node: null, run: null, choices: [], relicChoices: [], cap: null, phone: null, card: null, toast: null, boss: null, momFight: false, scan: false, motherCall: null, sideJob: null, save: this.save, saveRev: this.hud.s.saveRev + 1 });
    titleShot(this);
    this.refreshMood();
  }

  private wear(id: string) {
    this.heroId = CHAR[id] ? id : 'ti';
    dressHero(this.hero, this.heroId); this.hero.hat(this.mode==='daily'?'none':(this.save.hat??'none'));
    this.hero.root.scale.setScalar(CHAR[this.heroId].scale);
  }

  /** Slow look around the flat behind menus. */
  private lounge() {
    this.room.setTheme('khach');
    this.resetWorld();
    const h = this.hero;
    this.wear(this.run?.char ?? this.save.char); this.items.equip(this.run?.weapon ?? 'broom');
    h.pos.set(0.4, 0, 1.2); h.yaw = 0.3; h.prop('broom'); h.setFace('calm'); h.key(P.stand, 0.01); h.update(0.02);
    const q = this.begin(1e9, () => undefined);
    this.barTo = 0; this.rig.hand = 0.5;
    q.span(0, 1e9, (_, t) => this.rig.shot({ p: [Math.sin(t * 0.07) * 2.6, 3.1 + Math.sin(t * 0.11) * 0.3, 5.2], l: [Math.sin(t * 0.07) * 0.6, 0.55, -0.4], f: 44 }));
    this.hero.root.scale.setScalar(CHAR[this.heroId].scale);
  }

  chooseLoadout(char: string, weapon: string, heat: number) {
    const c = CHARS.find((x) => x.id === char), w = WEAPONS.find((x) => x.id === weapon);
    if (c && isUnlocked(this.save, 'char', char, c.unlock)) this.save.char = char;
    if (w && isUnlocked(this.save, 'weapon', weapon, w.unlock)) this.save.weapon = weapon;
    this.save.heat = clamp(Math.round(heat), 0, this.save.heatMax);
    this.wear(this.save.char); this.items.equip(this.save.weapon);
    this.snd.ui(); this.refreshSave();
  }
  buyPerk(id: string) { persist(this.save); if (buyPerk(this.save, id)) { this.snd.cash(); this.refreshSave(); } else this.snd.womp(); }
  buyUnlock(kind: 'char' | 'weapon', id: string) { persist(this.save); if (buyUnlock(this.save, kind, id)) { this.snd.fanfare(); this.refreshSave(); } else this.snd.womp(); }
  setHelped() { if (!this.save.helped) { this.save.helped = true; this.refreshSave(); } }
  markSeen(ids: string[]) { let changed = false; for (const id of ids) if (!this.save.seen.includes(id)) { this.save.seen.push(id); changed = true; } if (changed) persist(this.save); }

  /* ------------------------------------------------------------------ run flow */

  startClassic() {
    this.room.setTheme('khach');
    this.snd.start(); this.snd.setVolume(this.hud.s.volume);
    this.resetWorld();
    this.mode = 'classic'; this.run = null; this.node = null; this.day = 1; this.perks = {}; this.mod = null; this.rival = null;
    this.wear('ti');
    const seed = (Math.random() * 1e9) | 0, first = !ls.get('cod.runs');
    this.rng = new Rng(seed);
    const SIT = [
      { name: 'Sáng Chủ Nhật', desc: 'Bừa bộn tiêu chuẩn.', mod: { litter: 1, stain: 1, bunny: 1, dish: 1 }, time: 180, rage: 1 },
      { name: 'Tối Qua Liên Hoan', desc: 'Vỏ lon khắp nơi, nước ngọt đổ đầy sàn.', mod: { litter: 1.15, stain: 1.4, bunny: 0.6, dish: 1, cans: true }, time: 180, rage: 1.1 },
      { name: 'Ba Tuần Chưa Hút Bụi', desc: 'Bụi đã thành lập chính quyền riêng.', mod: { litter: 0.85, stain: 0.8, bunny: 2, dish: 1 }, time: 180, rage: 1.05 },
      { name: 'Mẹ Đi Xe Ôm', desc: 'Mẹ về sớm 20 giây, Nộ tích nhanh hơn 35%.', mod: { litter: 1, stain: 1, bunny: 1, dish: 1 }, time: 160, rage: 1.35 },
    ];
    const sit = first ? SIT[0] : this.rng.pick(SIT);
    this.save.total.runs++;
    ls.set('cod.runs', String(Number(ls.get('cod.runs') ?? 0) + 1));
    this.classicUps = {};
    this.resetRound();
    this.stats = computeStats({}, [], 'ti', 'broom', {});
    this.items.equip('broom');
    this.time = sit.time; this.duration = sit.time; this.dayGoal = NEED;
    this.sitRage = sit.rage;
    this.mess.reset(seed, sit.mod); this.startAll = this.mess.total; this.cat.sit(this.rng.int(0, 3));
    this.sitName = sit.name; this.sitDesc = sit.desc;
    this.set({ phase: 'intro', mode: 'classic', result: null, report: null, node: null, run: null, goal: NEED, duration: this.duration, char: 'ti', weapon: 'broom', day: 1, week: 1, heat: 0, mod: null, momFight: false, ups: {}, relics: [], stage: 0, zones: [...this.zoneDone], paused: false, choices: [], cap: null, toast: null, card: null, scan: false });
    this.sync();
    intro(this);
    this.refreshMood();
  }
  private sitRage = 1;
  private sitName = '';
  private sitDesc = '';

  private resetRound() {
    this.rage = 0; this.combo = this.comboT = this.maxCombo = this.broken = this.usedUlts = this.cleaned = this.dayKills = 0;
    this.zoneDone = [false, false, false, false]; this.pickQ = 0; this.pickQueue = []; this.manual = this.wasReady = false; this.evN = 0; this.evT = 21; this.gust = 0; this.modT = 6;
    this.shocks = []; this.blades = []; this.booms = []; this.reason = 'dirt';
    this.inv = this.critCd = this.washT = this.hold = 0; this.allyT = 3; this.specialCooldown = 0; this.dashRegen = 0; this.vel.set(0, 0, 0);
    this.waveT = 7; this.waveN = 0; this.waveMax = 0;
    this.ratAt = 0; this.doomed = false; this.bossNagged = false; this.petted = false; this.petCd = 0; this.idleT = 0; this.moved = 0; this.swings = 0;
    this.input.clear();
  }

  startWeek(mode: 'week' | 'daily') {
    this.snd.start(); this.snd.setVolume(this.hud.s.volume);
    if (mode === 'daily') {
      const seed = hash('daily|' + todayKey()) | 0, r = new Rng(seed);
      this.run = newRun('daily', seed, r.pick(CHARS).id, r.pick(WEAPONS).id, 1, this.save);
    } else {
      const c = CHARS.find((x) => x.id === this.save.char)!, w = WEAPONS.find((x) => x.id === this.save.weapon)!;
      const char = isUnlocked(this.save, 'char', c.id, c.unlock) ? c.id : 'ti', weapon = isUnlocked(this.save, 'weapon', w.id, w.unlock) ? w.id : 'broom';
      this.run = newRun('week', (Math.random() * 0x7fffffff) | 0, char, weapon, Math.min(this.save.heat, this.save.heatMax), this.save);
    }
    this.save.total.runs++; this.markSeen([this.run.weapon, this.run.char]);
    this.enterRun();
    this.openMap();
    // Map already tells the player to select Monday; do not cover the branching route with a toast.
    this.set({toast:null});
  }

  continueRun() {
    if (!this.save.run) return;
    this.snd.start(); this.snd.setVolume(this.hud.s.volume);
    this.run = clone(this.save.run);
    this.enterRun();
    this.openMap();
  }

  private enterRun() {
    const run = this.run!;
    this.mode = run.mode; this.perks = run.mode === 'daily' ? {} : this.save.perks;
  }

  private nextNodes() {
    const run = this.run!;
    if (!run.at) return run.map[0].map((n) => n.id);
    return run.map.flat().find((n) => n.id === run.at)?.next ?? [];
  }

  openMap() {
    const run = this.run;
    if (!run) return this.toTitle();
    this.lounge();
    this.node = null;
    run.hp = Math.min(run.hp, hpMaxOf(run, this.perks));
    if (run.mode === 'week') { this.save.run = clone(run); }
    this.refreshSave();
    this.set({ phase: 'map', run: clone(run), available: this.nextNodes(), node: null, report: null, result: null, choices: [], relicChoices: [], cap: null, card: null, phone: null, boss: null, momFight: false, scan: false, motherCall: null, sideJob: null, paused: false, mode: run.mode, ups: { ...run.ups }, relics: [...run.relics], coins: run.coins, hp: run.hp, hpMax: hpMaxOf(run, this.perks), char: run.char, weapon: run.weapon, week: run.week, heat: run.heat, level: run.level, special: run.special });
    this.refreshMood();
  }

  enterNode(id: string) {
    const run = this.run;
    if (!run || this.hud.s.phase !== 'map' || !this.hud.s.available.includes(id)) return;
    const node = run.map.flat().find((n) => n.id === id);
    if (!node) return;
    run.at = id; run.path.push(id);
    this.node = node; this.day = node.row + 1;
    this.snd.pick();
    if (node.kind === 'shop') this.openShop();
    else if (node.kind === 'event') this.openEvent();
    else if (node.kind === 'rest') this.set({ phase: 'node', node: { kind: 'rest', outcome: null } });
    else if (node.kind === 'mom') this.startMom();
    else this.startDay();
  }

  private refreshBuild() {
    const run = this.run;
    const ups = run ? run.ups : this.classicUps;
    this.stats = computeStats(ups, run?.relics ?? [], run?.char ?? 'ti', run?.weapon ?? 'broom', this.perks);
    if(this.mode==='week'){const id=this.save.hat;if(id==='nonla')this.stats.coin*=1.1;if(id==='thau')this.stats.dashCd*=.8;if(id==='noi')this.stats.startShield=true;}
    this.duoSet = new Set(activeDuos(ups).map((d) => d.id));
    this.fusion.evos=ownedEvos(ups,this.mode==='daily');this.cat.root.scale.setScalar(this.fusion.evos.has('ho')?1.68:1.22);
    this.items.setDurian(this.stats.durian);
    this.set({ ups: { ...ups }, relics: [...(run?.relics ?? [])] });
  }

  private setupRound(seed: number, mm: MessMod) {
    const run = this.run!;
    this.resetWorld();
    this.resetRound();
    this.wear(run.char);
    this.room.setTheme(roomFor(this.node,run));
    this.rng = new Rng(seed);
    this.refreshBuild();
    this.items.equip(run.weapon);
    this.specialCharge = run.special;
    this.dayRerolls = this.stats.reroll;
    this.dashLeft = this.stats.dashes;
    if (run.relics.includes('noicom')) run.hp = Math.min(hpMaxOf(run, this.perks), run.hp + 1);
    const mods=THEMES[this.room.theme].mod;mm={...mm,litter:mm.litter*(mods.litter??1),stain:mm.stain*(mods.stain??1),bunny:mm.bunny*(mods.bunny??1)};
    this.mess.reset(seed, mm);
    this.startAll = this.mess.total;
    this.cat.sit(this.rng.int(0, 3));
    this.hero.pos.set(0, 0, 1.6); this.hero.yaw = Math.PI;
    if (this.stats.rug) this.hideLitter(Math.ceil(this.mess.items.length * 0.18));
  }

  private startDay() {
    const run = this.run!, node = this.node!, d = node.row + 1;
    this.mod = node.mod ? MOD[node.mod] ?? null : null;
    let mm: MessMod = { litter: 0.56 + 0.1 * d, stain: 0.5 + 0.09 * d, bunny: 0.35 + 0.1 * d, dish: 1, dishes: 10 + 4 * d, noBoss: true };
    if (node.kind === 'elite') mm = { ...mm, litter: mm.litter * 1.08, stain: mm.stain * 1.05, bunny: mm.bunny * 1.15 };
    if (node.kind === 'boss') mm = { ...mm, litter: mm.litter * 0.8, stain: mm.stain * 0.8, dishes: Math.round((mm.dishes ?? 20) * 0.7) };
    if (this.mod?.mess) mm = this.mod.mess(mm);
    const seed = rngFor(run, node.id).int(0, 1e9);
    this.setupRound(seed, mm);
    if(this.room.theme==='khach')grade(d); if(d>1)daylight(this.room,d);
    this.time = Math.max(40, 66 + 4 * d + this.stats.time + (this.mod?.time ?? 0) - (run.heat >= 4 ? 10 : 0) + run.timeNext + (node.kind === 'boss' ? 14 : 0));
    run.timeNext = 0;
    this.duration = this.time;
    this.dayGoal = Math.min(94, 56 + 5 * d + (run.heat >= 1 ? 3 : 0) + (run.heat >= 7 ? 5 : 0));
    this.rival = this.mod?.id === 'connguoi' ? { pct: 0, rate: (this.dayGoal + 8) / (this.duration * 0.92) } : null;
    this.waveMax = 3 + (d >= 3 ? 1 : 0) + (node.kind === 'elite' ? 1 : 0);
    this.sitRage = this.mod?.rage ?? 1;
    this.ratAt = d >= 2 && this.rng.next() < 0.4 ? this.duration * this.rng.range(0.45, 0.75) : 0;
    this.sitName = `${DAY_NAMES[d-1]} · ${THEMES[this.room.theme].name}`;
    this.sitDesc = this.mod ? `${this.mod.icon} ${this.mod.name}: ${this.mod.desc}` : NODE_INFO[node.kind].desc;
    this.set({ phase: 'intro', goal: this.dayGoal, duration: this.duration, day: d, mod: this.mod?.id ?? null, momFight: false, stage: 0, zones: [...this.zoneDone], node: null, choices: [], cap: null, toast: null, card: null, scan: false, report: null });
    this.sync();
    if (d === 1 && run.week === 1) intro(this);
    else dayIntro(this, NODE_INFO[node.kind].name + (this.mod ? ` · ${this.mod.name}` : ''), DAY_NAMES[d - 1].toUpperCase(), () => this.beginPlay());
    this.refreshMood();
  }

  private startMom() {
    const run = this.run!;
    this.mod = null; this.rival = null;
    this.setupRound(rngFor(run, 'mom').int(0, 1e9), { litter: 0.75, stain: 0.75, bunny: 0.35, dish: 1, dishes: 18, noBoss: true });
    grade(7);
    this.time = 150 + this.stats.time - (run.heat >= 4 ? 10 : 0) + run.timeNext; run.timeNext = 0;
    this.duration = this.time; this.dayGoal = 0; this.waveMax = 0; this.sitRage = 1;
    this.specialCharge = Math.min(2, run.special + 1);
    this.sitName = 'Chủ Nhật · TỔNG KIỂM TRA'; this.sitDesc = 'Hạ cơn giận của Mẹ: dọn dẹp, phản dép, tung tuyệt kỹ.';
    this.set({ phase: 'intro', goal: 0, duration: this.duration, day: 7, mod: null, momFight: true, stage: 0, zones: [...this.zoneDone], node: null, cap: null, toast: null, card: null, report: null });
    this.sync();
    momArrives(this, () => {
      this.boss.start((run.heat >= 8 ? 1.5 : 1) * (1 + 0.3 * (run.week - 1)) * (1 + run.heat * 0.05) * 1.85);
      this.beginPlay();
      this.interrogate();
    });
    this.refreshMood();
  }

  /** Sunday's opening dialogue. */
  private interrogate() {
    this.mom.setFace('rage');
    const b = this.boss;
    this.calls.confront('Con giải thích cái bãi chiến trường này sao đây?!', ['Con yêu mẹ nhất trên đời…', 'Tại con mèo đó mẹ!', 'Con dọn liền, mẹ ngồi uống nước nha!'], (pos) => {
      if (pos === 0) { b.anger = Math.round(b.max * 0.85); this.hero.setFace('happy'); this.snd.pick(); return { outcome: 1, reply: '…Nịnh hả? (mà mẹ mềm lòng rồi)', change: 'Cơn giận của Mẹ −15%' }; }
      if (pos === 1) { this.stats.ally = true; this.allyT = 0.5; this.snd.meow(); return { outcome: 0, reply: 'Con mèo?! Mèo, lại đây phụ dọn!', change: 'Mèo Phe Ta trong trận này' }; }
      if (pos === 2) { this.rage = 100; this.hero.setFace('rage'); this.snd.ready(); return { outcome: 0, reply: 'Dọn đi. Mẹ coi.', change: 'Nộ đầy: Ultimate sẵn sàng!' }; }
      b.max = b.anger = Math.round(b.max * 1.1); this.snd.womp();
      return { outcome: -1, reply: 'IM LẶNG LÀ NHẬN TỘI!', change: 'Cơn giận của Mẹ +10%' };
    });
  }

  beginPlay() {
    const run = this.run;
    this.clean();
    if (!this.boss.active) { this.mom.root.visible = false; this.mom.shadow.visible = false; }
    this.room.door.rotation.y = 0; this.room.hall.visible = false;
    // clear the intro card: calls and side events wait while any card is showing
    this.set({ phase: 'play', phone: null, cap: null, card: null, tip: true, momFight: this.boss.active });
    this.input.clear(); this.skippable = false; this.input.eatTab = true;
    this.hero.root.scale.setScalar(CHAR[this.heroId].scale);
    this.hero.step = 0; this.hero.prop('broom'); this.hero.go('idle', 0.2); this.vel.set(0, 0, 0);
    this.items.equip(run?.weapon ?? 'broom');
    this.companions.start(this.stats);this.fusion.start();
    this.calls.reset();
    this.extraEvents.reset();
    this.extraEvents.awardCoins = run ? (n) => this.addCoins(n) : null;
    if (run && this.mod?.id === 'cupdien') this.extraEvents.setBlackout(9999);
    if (run && this.node?.kind === 'boss' && this.node.boss) {
      const k = this.node.boss;
      this.enemyPort.spawn(k, this.hero.pos, Math.round(DEFAULT_HP[k] * (1 + run.heat * 0.08 + (run.week - 1) * 0.35)));
      this.toast('TRÙM XUẤT HIỆN!', BOSS_NAMES[k] + ' · dọn đạt mức sạch VÀ hạ trùm');
    } else if (this.boss.active) this.toast('MẸ VỀ SỚM!', 'Dọn dẹp & phản dép để hạ cơn giận');
    else this.toast(this.sitName, this.sitDesc);
    if (this.mod?.id === 'sanmoi') this.floorState(0.55, 1, -99);
    const fresh = !this.save.tutorial && this.save.total.runs <= 2 && !this.boss.active;
    this.set({ tutorial: fresh ? this.hud.s.tutorial ?? { move: false, sweep: false, dash: false, wash: false, ult: false } : null, quip: null });
    this.quipAt = 0;
    if (this.boss.active) this.quip('mom'); else if (this.node?.kind === 'boss') this.quip('boss'); else this.quip('start', 0.8);
    this.sync();
    this.refreshMood();
  }

  /* ------------------------------------------------------------------ end of rounds */

  private pct() { const t = this.mess.tally(); return clamp(100 * (1 - t.all / this.startAll), 0, 100); }

  private hideWorldFx() {
    this.calls.reset(); this.extraEvents.reset(); this.hazards.clear(); this.boss.clear();
    this.input.eatTab = false; this.input.clear();
  }

  /** Classic: the original single night. */
  private endRun() {
    this.hideWorldFx(); this.set({ phase: 'finale', tip: false, phone: null, toast: null });
    const pct = this.pct(); let win = pct >= NEED;
    if (this.reason === 'bowl') win = false;
    else if (win && this.stats.rug && this.rng.next() < 1 / 3) { win = false; this.reason = 'rug'; }
    finale(this, win, () => this.showClassicResult(win, pct));
    this.refreshMood();
  }

  private showClassicResult(win: boolean, pct: number) {
    const left = Math.max(0, Math.ceil(this.time)), score = Math.round(this.cleaned * 60 + this.maxCombo * 40 + this.fusion.styleScore + (win ? 3000 + left * 90 : 0) - this.broken * 250);
    const rank = !win ? 'DÉP' : pct >= 99.5 && left >= 25 && !this.broken ? 'S' : pct >= 99 || left >= 12 ? 'A' : 'B';
    const best = score > this.save.total.bestScore;
    if (best) this.save.total.bestScore = score;
    if (pct >= 99.9) this.ach('spotless');
    const banked = Math.round(this.cleaned / 3 + (win ? 60 : 0));
    this.save.bank += banked;
    this.logRun({ win, rank, days: win ? 1 : 0, score, mode: 'classic', char: 'ti', weapon: 'broom', week: 1, heat: 0 });
    this.refreshSave();
    const line = win ? (rank === 'S' ? 'Mẹ dụi mắt, tưởng vào nhầm nhà.' : 'Mẹ gật đầu. Bữa nay có sườn ram.') : this.reason === 'bowl' ? 'Cái chén con gà đó mẹ mua năm 1998.' : this.reason === 'rug' ? 'Mẹ đã sống đủ lâu để biết lật thảm.' : `Còn ${Math.max(1, Math.ceil(100 - pct))}% bừa bộn. Mẹ thấy hết.`;
    this.snd.release();
    this.set({ phase: 'result', cap: null, card: null, scan: false, result: { mode: 'classic', win, rank, line, pct: Math.floor(pct), left, combo: this.maxCombo, ults: this.usedUlts, broken: this.broken, cleaned: this.cleaned, ups: { ...this.classicUps }, relics: [], score, best, days: 1, kills: this.dayKills, banked, week: 1, heat: 0, parries: 0, hits: 0 } });
    this.refreshMood();
  }

  private logRun(entry: Omit<import('./rogue/save').RunLog, 'date'>) {
    this.save.history = [{ date: todayKey(), ...entry }, ...(this.save.history ?? [])].slice(0, 20);
  }

  /** Week mode: mum checks the flat. */
  endDay() {
    const run = this.run, node = this.node;
    if (!run || !node || this.hud.s.phase !== 'play') return;
    if(!this.broken)this.fusion.record("nobreak");if(this.time>=12)this.fusion.record("early");
    const d = node.row + 1;
    const early = this.time > 3;
    this.pickups.sweep();
    const pct = this.pct(), bossAlive = !!this.enemyPort.boss;
    let pass = pct >= this.dayGoal && !bossAlive;
    if (pass && this.stats.rug && this.rng.next() < 1 / 3) { pass = false; this.reason = 'rug'; }
    this.hideWorldFx();
    this.set({ phase: 'finale', tip: false, phone: null, toast: null, boss: null });
    const coinMul = this.stats.coin * (this.mod?.coin ?? 1);
    const breakdown: [string, number][] = [];
    if (pass) {
      breakdown.push(['Đạt yêu cầu', 16 + d * 4]);
      if (early) { breakdown.push([`Đón sớm ${Math.ceil(this.time)}s`, Math.floor(this.time * 0.5)]); this.total('early', 1); }
      if (pct >= 99) { breakdown.push(['Sạch bong kin kít', 15]); this.ach('spotless'); }
      if (node.kind === 'elite') breakdown.push(['Thưởng Tổng Vệ Sinh', 25]);
      if (node.kind === 'boss') breakdown.push(['Tiền chuộc nhà từ trùm', 35]);
    } else breakdown.push(['Tiền an ủi', 10]);
    if (this.rival && pct > this.rival.pct) breakdown.push(['Hơn con nhà người ta!', 35]);
    const coins = Math.round(breakdown.reduce((n, [, v]) => n + v, 0) * coinMul);
    breakdown.forEach((b) => (b[1] = Math.round(b[1] * coinMul)));
    run.coins += coins; run.earned += coins;
    let hpLost = 0;
    if (!pass) { hpLost = 2; run.hp -= hpLost; }
    if (pass && run.relics.includes('daugio') && (node.kind === 'elite' || node.kind === 'boss')) run.hp = Math.min(hpMaxOf(run, this.perks), run.hp + 2);
    if (pass && node.kind === 'boss') run.special = Math.min(2, this.specialCharge + 1); else run.special = this.specialCharge;
    (run.journal??=[]).push({day:d,kind:node.kind,pass,pct:Math.floor(pct)});
    run.days++; if (pass) run.daysWon++;
    run.cleaned += this.cleaned; run.kills += this.dayKills; run.ults += this.usedUlts; run.broken += this.broken; run.maxCombo = Math.max(run.maxCombo, this.maxCombo);
    run.score += Math.round(this.cleaned * 40 + this.maxCombo * 30 + this.fusion.styleScore + (pass ? 1500 + Math.max(0, this.time) * 40 : 0) + this.dayKills * 80);
    if (pass && d >= 4) this.ach('thu5');
    if (run.mode === 'daily' && run.daysWon >= 3) this.ach('daily');
    if (run.coins >= 350) this.ach('rich');
    this.save.total.bestDay = Math.max(this.save.total.bestDay, d);
    persist(this.save);
    const line = this.rng.pick(pass ? PASS_LINES : this.reason === 'bowl' ? ['Chén con gà của mẹ đâu?!'] : this.reason === 'rug' ? ['Dưới thảm cộm cộm cái gì vậy con?'] : bossAlive ? ['Còn con quái to đùng trong nhà kìa!'] : FAIL_LINES);
    const report: DayReport = { day: d, kind: node.kind, pass, pct: Math.floor(pct), goal: this.dayGoal, coins, breakdown, hpLost, rival: this.rival ? Math.floor(this.rival.pct) : null, line, early: pass && early, cleaned: this.cleaned, kills: this.dayKills, combo: this.maxCombo, reason: this.reason, bossAlive };
    for (let i = 0; i < this.pickQueue.length; i++) this.rewardQueue.push('upgrade');
    this.pickQueue = [];
    if (run.hp <= 0 && !this.revive()) {
      finale(this, false, () => this.finishRun(false));
    } else {
      quickCheck(this, pass, line, () => {
        this.lounge();
        this.set({ phase: 'report', report, cap: null, card: null, hp: run.hp, coins: run.coins });
        if (pass) this.snd.fanfare(); else this.snd.womp();
        this.refreshMood();
      });
    }
    this.refreshMood();
  }

  callMomEarly() { if (this.hud.s.phase === 'play' && this.hud.s.canEarly) { this.snd.message(); this.endDay(); } }

  continueReport() {
    const run = this.run, r = this.hud.s.report;
    if (!run || !r || this.hud.s.phase !== 'report') return;
    this.snd.ui();
    if (r.pass) {
      if (r.kind === 'elite' || r.kind === 'boss') this.rewardQueue.push('relic');
      this.rewardQueue.push('upgrade');
    }
    this.set({ report: null });
    this.nextReward();
  }

  private nextReward(): void {
    const run = this.run!;
    const next = this.rewardQueue.shift();
    if (!next) return this.openMap();
    if (next === 'relic') {
      const ids = draftRelics(run, this.rng, 3);
      if (!ids.length) return this.nextReward();
      this.pickOpenedAt = performance.now(); this.set({ phase: 'relic', relicChoices: ids });
      this.snd.levelUp();
    } else this.openPick('reward');
    this.refreshMood();
  }

  chooseRelic(i: number | null) {
    const run = this.run;
    if (!run || this.hud.s.phase !== 'relic') return;
    const id = i == null ? null : this.hud.s.relicChoices[i];
    if (id) {
      addRelic(run, id, this.rng);
      this.markSeen([id]);
      this.snd.fanfare();
      if (run.relics.length >= 5) this.ach('relics');
    } else { run.coins += 60; this.snd.cash(); }
    this.refreshBuild();
    this.set({ relicChoices: [], coins: run.coins });
    this.nextReward();
  }

  private finishRun(win: boolean) {
    const run = this.run!;
    if(this.node?.kind==='mom'&&!run.journal?.some(x=>x.day===7))(run.journal??=[]).push({day:7,kind:'mom',pass:win,pct:Math.floor(this.pct())});
    if (win) { run.daysWon++; run.days++; }
    const banked = Math.max(0, Math.round(run.coins * 0.3 + run.daysWon * 14 + (win ? 150 + run.heat * 35 : 0)));
    this.save.bank += banked;
    run.coins = 0;
    if (run.mode === 'daily') this.save.daily[run.dayKey] = Math.max(this.save.daily[run.dayKey] ?? 0, run.daysWon);
    if (run.mode === 'week') this.save.run = null;
    if (win) {
      this.save.total.wins++;
      this.ach('sunday');
      if (!run.broken) this.ach('hands');
      if (this.boss.untouched) this.ach('untouch');
      if (run.heat >= 3) this.ach('heat3');
      if (run.mode === 'week') this.save.heatMax = Math.max(this.save.heatMax, Math.min(8, run.heat + 1));
    }
    const score = run.score + (win ? 8000 + run.heat * 1500 + run.week * 2000 + Math.max(0, Math.ceil(this.time)) * 80 : 0);
    const best = score > this.save.total.bestScore;
    if (best) this.save.total.bestScore = score;
    const rank = !win ? (run.days >= 5 ? 'C' : 'DÉP') : run.hp >= hpMaxOf(run, this.perks) - 1 && !run.broken ? 'S' : run.hp >= 3 ? 'A' : 'B';
    const line = win ? (rank === 'S' ? 'Mẹ đăng Facebook khoe: "Con nhà tui đó!"' : 'Mẹ kho thịt, chiên trứng. Một tuần sống sót.') : this.reason === 'faint' ? 'Nằm ăn vạ giữa nhà. Mẹ vẫn đánh.' : this.reason === 'mom' ? 'Cơn tam bành của Mẹ là bất khả chiến bại... lần này.' : `Gục ngã vào ${DAY_NAMES[Math.min(6, this.day - 1)]}.`;
    this.boss.clear();
    this.logRun({ win, rank, days: run.daysWon, score, mode: run.mode, char: run.char, weapon: run.weapon, week: run.week, heat: run.heat });
    this.refreshSave();
    this.snd.release();
    if (win) this.snd.fanfare(); else this.snd.womp();
    this.lounge();
    this.set({ phase: 'result', cap: null, card: null, scan: false, momFight: false, boss: null, result: { mode: run.mode, win, rank, line, pct: Math.floor(this.pct()), left: Math.max(0, Math.ceil(this.time)), combo: Math.max(run.maxCombo, this.maxCombo), ults: run.ults + this.usedUlts, broken: run.broken, cleaned: run.cleaned, ups: { ...run.ups }, relics: [...run.relics], score, best, days: run.daysWon, kills: run.kills, banked, week: run.week, heat: run.heat, parries: run.parries, hits: run.hits } });
    this.refreshMood();
  }

  nextWeek() {
    const run = this.run;
    if (!run || !this.hud.s.result?.win || run.mode !== 'week') return;
    run.journal=[];run.week++; run.heat = Math.min(8, run.heat + 1);
    run.map = makeMap(rngFor(run, 'map'));
    run.at = null; run.path = []; run.days = 0; run.daysWon = 0;
    run.hp = hpMaxOf(run, this.perks);
    this.openMap();
    this.toast(`Tuần ${run.week}`, 'Mẹ khó tính hơn. Đồ nghề vẫn giữ nguyên.');
  }

  retry() {
    const r = this.hud.s.result;
    if (!r) return;
    if (r.mode === 'classic') this.startClassic();
    else this.startWeek(r.mode);
  }

  abandon() {
    const run = this.run;
    if (run) { this.save.bank += Math.round(run.coins * 0.35); if (run.mode === 'week') this.save.run = null; persist(this.save); }
    this.set({ paused: false }); this.snd.suspend(false);
    this.toTitle();
  }
  quitToTitle() { this.set({ paused: false }); this.snd.suspend(false); this.toTitle(); }
  discardSavedRun() { this.save.run = null; this.refreshSave(); }

  /* ------------------------------------------------------------------ nodes */

  private openShop() {
    this.bargainUsed=false;this.restocks=0;
    const run = this.run!;
    const stock = shopStock(run, rngFor(run, 'shop' + run.at), this.perks.van ?? 0);
    this.set({ phase: 'node', node: { kind: 'shop', shop: stock, outcome: null, quip: this.rng.pick(['"Mua đi con, rẻ nhất xóm!"', '"Bữa nay cô giảm giá tình cảm."', '"Đừng nói mẹ con là cô bán chịu nha."', '"Hàng xách tay từ chợ Bà Chiểu đó."']) } });
    this.snd.cash();
  }

  buyShop(key: string) {
    const run = this.run, node = this.hud.s.node;
    if (!run || !node?.shop || this.hud.s.phase !== 'node') return;
    const it = node.shop.find((x) => x.key === key);
    if (!it || it.sold || run.coins < it.price) { this.snd.womp(); return; }
    run.coins -= it.price;
    let outcome: string | null = null;
    if (it.kind === 'up') { addUpgrade(run, it.ref!); this.markSeen([it.ref!]); this.checkBuildAch(); }
    else if (it.kind === 'relic') { addRelic(run, it.ref!, this.rng); this.markSeen([it.ref!]); if (run.relics.length >= 5) this.ach('relics'); }
    else if (it.kind === 'heal') run.hp = Math.min(hpMaxOf(run, this.perks), run.hp + 3);
    else if (it.kind === 'level') outcome = levelRandom(run, this.rng);
    else if (it.kind === 'reroll') run.rerolls += 2;
    else if (it.kind === 'special') run.special = Math.min(2, run.special + 1);
    else if (it.kind === 'uncurse') { const id = Object.keys(run.ups).find((x) => UP[x]?.rarity === 'nguyen'); if (id) delete run.ups[id]; }
    this.snd.cash();
    this.refreshBuild();
    this.set({ node: { ...node, shop: node.shop.map((x) => (x.key === key ? { ...x, sold: true } : x)), outcome }, coins: run.coins, hp: run.hp, hpMax: hpMaxOf(run, this.perks), special: run.special });
  }

  private openEvent() {
    const run = this.run!;
    const r = rngFor(run, 'event' + run.at);
    const seen = run.events ?? (run.events = []);
    const pool = EVENTS.filter((e) => !seen.includes(e.id));
    const ev = r.pick(pool.length ? pool : EVENTS);
    seen.push(ev.id);
    this.set({ phase: 'node', node: { kind: 'event', event: ev, outcome: null } });
    this.snd.message();
  }

  eventCtx(): EventCtx {
    const run = this.run!, r = this.rng;
    const max = () => hpMaxOf(run, this.perks);
    return {
      get coins() { return run.coins; }, get hp() { return run.hp; }, get hpMax() { return max(); }, rng: r,
      gain: (c) => { run.coins += Math.round(c * this.stats.coin); },
      pay: (c) => { if (run.coins < c) return false; run.coins -= c; return true; },
      heal: (n) => { run.hp = Math.min(max(), run.hp + n); },
      hurt: (n) => { run.hp = Math.max(1, run.hp - n); this.snd.hurt(); },
      up: (rarity?: Rarity) => { const c = draft(run, r, 1, { curse: 0, rarity })[0]; if (!c) return 'kinh nghiệm sống'; addUpgrade(run, c.id); this.markSeen([c.id]); return `${UP[c.id].icon} ${UP[c.id].name}`; },
      relic: () => { const id = draftRelics(run, r, 1)[0]; if (!id) { run.coins += 80; return '80 xu'; } addRelic(run, id, r); this.markSeen([id]); return `${RELIC[id].icon} ${RELIC[id].name}`; },
      curse: () => { const list = ['tham', 'depme', 've', 'toptop'].filter((c) => !run.ups[c]); if (!list.length) return 'một cái ngáp dài'; const id = r.pick(list); addUpgrade(run, id); this.markSeen([id]); run.hp = Math.max(1, Math.min(run.hp, max())); return `${UP[id].icon} ${UP[id].name}`; },
      uncurse: () => { const id = Object.keys(run.ups).find((x) => UP[x]?.rarity === 'nguyen'); if (!id) return null; delete run.ups[id]; return UP[id].name; },
      timeNext: (s) => { run.timeNext += s; },
      rerolls: (n) => { run.rerolls += n; },
      levelUp: () => levelRandom(run, r),
      special: () => { run.special = Math.min(2, run.special + 1); },
      hpMaxUp: () => { run.hpBonus += 1; run.hp += 1; },
    };
  }

  chooseEvent(i: number) {
    const run = this.run, node = this.hud.s.node;
    if (!run || !node?.event || node.outcome || this.hud.s.phase !== 'node') return;
    const c = node.event.choices[i];
    if (!c || (c.cost && run.coins < c.cost)) return;
    const outcome = c.run(this.eventCtx());
    this.total('events', 1);
    this.snd.pick();
    this.refreshBuild();
    this.checkBuildAch();
    this.set({ node: { ...node, outcome }, coins: run.coins, hp: run.hp, hpMax: hpMaxOf(run, this.perks), special: run.special });
  }

  rest(kind: 'sleep' | 'piggy' | 'train', id?: string) {
    const run = this.run, node = this.hud.s.node;
    if (!run || !node || node.kind !== 'rest' || node.outcome) return;
    let outcome = '';
    if (kind === 'sleep') { const n = Math.max(3, Math.round(hpMaxOf(run, this.perks) * 0.5)); run.hp = Math.min(hpMaxOf(run, this.perks), run.hp + n); outcome = 'Ngủ một giấc tới chiều. Người khỏe re, mặt còn hằn chiếu.'; }
    else if (kind === 'piggy') { const c = 70 + this.rng.int(0, 30); run.coins += c; outcome = `Đập heo đất được ${c} xu. Con heo nhìn đầy ai oán.`; }
    else if (id && run.ups[id]) { addUpgrade(run, id); outcome = `Luyện công suốt trưa: ${UP[id].name} đạt cấp ${run.ups[id]}!`; }
    else return;
    this.snd.levelUp();
    this.refreshBuild();
    this.set({ node: { ...node, outcome }, coins: run.coins, hp: run.hp });
  }

  leaveNode() { if(this.hud.s.phase==='node'&&this.run&&this.node&&['shop','rest','event'].includes(this.node.kind)&&!this.run.journal?.some(p=>p.day===this.node!.row+1))(this.run.journal??=[]).push({day:this.node.row+1,kind:this.node.kind}); if (this.hud.s.phase === 'node') this.openMap(); }

  /* ------------------------------------------------------------------ input */

  pause(on = !this.hud.s.paused) {
    const p = this.hud.s.phase;
    if (p !== 'play' && p !== 'ult' && p !== 'intro' && p !== 'finale' && p !== 'call' && on) return;
    this.set({ paused: on }); this.input.clear(); this.snd.suspend(on); if (on) this.voice.stop();
  }
  setLive(v:boolean){ls.set('cod.live',v?'1':'0');this.set({liveOn:v});if(v&&this.fusion.active&&this.mode!=='daily'){this.fusion.livestream.reset();this.fusion.livestream.say('start',true);}}
  setReduce(v: boolean) { ls.set('cod.reduce', v ? '1' : '0'); this.set({ reduce: v }); }
  setVolume(v: number) { ls.set('cod.vol', String(v)); this.set({ volume: v }); this.snd.setVolume(v); this.voice.volume = v; }
  setVoice(v: boolean) { ls.set('cod.voice', v ? '1' : '0'); this.voice.enabled = v; if (v) this.voice.say('Mẹ đây. Dọn nhà đi con.'); else this.voice.stop(); this.set({ voiceOn: v }); }
  setMusic(v: number) { ls.set('cod.music', String(v)); this.set({ music: v }); this.music.setVolume(v); }
  setMono(v: boolean) { G.uMono.value = v ? 1 : 0; this.set({ mono: v }); }
  setShake(v: boolean) { ls.set('cod.shake', v ? '1' : '0'); this.rig.shakeScale = v ? 1 : 0.2; this.set({ shakeOn: v }); }
  setUlt(i: number) { if (this.hud.s.phase === 'play') { this.manual = true; this.snd.ui(); this.set({ ult: i }); } }

  skip() {
    if (this.skippable && this.seq && this.seq.t > 0.5) {
      this.skippable = false; const q = this.seq; this.seq = null; this.vfx.clear(); this.clearInk(); this.set({ card: null, cap: null, phone: null, scan: false }); this.snd.release(); q.done = true; q.onEnd();
    }
  }

  private onKey(b: Btn | 'any') {
    const s = this.hud.s;
    if (b === 'pause') { if (s.phase !== 'pick') this.pause(); return; }
    if (b === 'mono') { this.setMono(!s.mono); return; }
    if (s.paused) return;
    const num = ['u1', 'u2', 'u3', 'u4'].indexOf(b);
    if (s.phase === 'call') { if (num >= 0 && num < 3) this.calls.answer(num); return; }
    // swallow keys that were meant for the fight a split second ago
    const fresh = performance.now() - this.pickOpenedAt < 400;
    if (s.phase === 'pick') { if (fresh) return; if (num >= 0) this.choose(num); else if (b === 'ult') this.reroll(); return; }
    if (s.phase === 'relic') { if (!fresh && num >= 0 && num < 3) this.chooseRelic(num); return; }
    if (b === 'ok' && this.skippable) { this.skip(); return; }
    if (s.phase === 'report' && b === 'ok') { this.continueReport(); return; }
    if (s.phase === 'play') {
      if (b === 'u4' || b === 'u5') { this.fireSpecial(b === 'u4' ? 4 : 5); return; }
      if (b === 'early') { this.callMomEarly(); return; }
      if (b === 'pet') { this.petCat(); return; }
      if (num >= 0 && num < 3) this.setUlt(num);
      if (b === 'next') this.setUlt((s.ult + 1) % 3);
    }
  }

  /* ------------------------------------------------------------------ cinematics */

  /** Shared entry for every cinematic. */
  begin(dur: number, end: () => void) {
    this.fusion?.suspend();
    this.vfx.words.clear(); this.hero.step = 24; this.hero.setAura(0); this.barTo = 0.082; this.input.eatTab = false;
    this.hero.root.scale.setScalar(1);
    this.hero.pos.y = 0;
    const s = new Seq(dur, () => { this.clean(); end(); });
    return (this.seq = s);
  }
  /** Reset everything a cinematic may have touched. */
  clean() {
    this.room.setCeilingVisible(true);
    const { hero: h, pipe, ufx } = this, u = pipe.u;
    this.barTo = 0; this.spdTo = 0; this.darkTo = 0; G.uDark.value = 0; u.uRad.value = 0; u.uFade.value = 0; u.uSat.value = 1.12; u.uSpd.value = 0; u.uSpdC.value.set(0.5, 0.5); u.uSpdCol.value.set(1, 0.98, 0.94);
    pipe.panels = null; u.uPan.value.set(0, 0, 0); ufx.reset(); this.rig.hand = 0.35; this.vfx.puffs.attract = null; this.mess.orbit = null;
    h.show(true); h.step = 0; h.wind.set(0, 0, 0); h.light.set(-0.5, 0.55, 0.68).normalize(); h.board.visible = h.canister.visible = false; h.pos.y = 0; h.prop('broom'); h.setAura(0); h.each((m) => { m.uniforms.uAmb.value.set(1, 1, 1); m.uniforms.uFlash.value = 0; });
  }
  resumePlay() {
    this.fusion?.resume();
    this.set({ phase: 'play', card: null, cap: null }); this.input.clear(); this.input.eatTab = true; this.hero.go('idle', 0.18); this.vel.set(0, 0, 0); this.rig.resume(0.5); this.inv = 0.9;
    this.hero.root.scale.setScalar(CHAR[this.heroId].scale);
    if (this.boss.active) this.mom.root.visible = true;
    collide(this.hero.pos, 0.3);
    this.sync();
    this.refreshMood();
  }

  floorState(gloss: number, dirt: number, front: number) { const u = this.room.floorMat.uniforms; u.uGloss.value = gloss; u.uDirt.value = dirt; u.uFront.value = front; }

  /** Project a world point to uv for shader-space effects. */
  uv(p: THREE.Vector3): [number, number] { v2.copy(p).project(this.rig.cam); return [clamp(v2.x * 0.5 + 0.5, -0.2, 1.2), clamp(v2.y * 0.5 + 0.5, -0.2, 1.2)]; }
  /** Screen position in 0..1 (top-left origin) and whether it sits behind the camera. */
  project(x: number, y: number, z: number) { v2.set(x, y, z).project(this.rig.cam); return { x: v2.x * 0.5 + 0.5, y: 0.5 - v2.y * 0.5, behind: v2.z > 1 }; }
  hitstop(s: number) { this.stop = Math.max(this.stop, s); }
  flash(k = 0.8, d = 9, c: [number, number, number] = [1, 0.98, 0.93]) { if (this.hud.s.reduce) k *= 0.35; this.flashK = k; this.flashD = d; this.pipe.u.uFlash.value.set(...c, k); }

  /** Impact frame: black/white beats locked to a hitstop. */
  impact(at: THREE.Vector3 | [number, number], o: { b?: [number, number][]; inner?: number; hold?: number } = {}) {
    const c = Array.isArray(at) ? at : this.uv(at), u = this.pipe.u;
    if (this.hud.s.reduce) { this.hitstop(0.12); this.spdTo = 0; u.uSpd.value = 1; u.uSpdC.value.set(...c); u.uSat.value = 0; window.setTimeout(() => { u.uSat.value = 1.12; }, 130); return; }
    const b = o.b ?? [[1, 0.05], [2, 0.05], [1, 0.042]];
    this.imp = { i: 0, t: 0, b }; this.hitstop(b.reduce((s, x) => s + x[1], 0) + (o.hold ?? 0.05));
    G.uInk.value = 1; u.uImp.value = b[0][0]; u.uImpC.value.set(...c); u.uImpIn.value = o.inner ?? 0.3; u.uImpSeed.value = Math.random() * 20 + 1;
  }
  private clearInk() { this.imp = null; G.uInk.value = 0; if (this.pipe) this.pipe.u.uImp.value = 0; this.stop = 0; }

  /* ------------------------------------------------------------------ rules */

  sync() {
    const t = this.mess.tally(), s = this.hud.s, run = this.run;
    const pct = Math.floor(clamp(100 * (1 - t.all / this.startAll), 0, 100));
    const k = this.enemyPort.boss;
    let boss: Hud['boss'] = null;
    if (this.boss.active) boss = { name: 'MẸ · CƠN TAM BÀNH', hp: Math.ceil(this.boss.anger), max: this.boss.max, mom: true };
    else if (k) boss = { name: BOSS_NAMES[k.kind] ?? 'Trùm', hp: Math.max(0, Math.ceil(k.hp)), max: k.max, mom: false };
    const prev = s.boss;
    const hpMax = run ? hpMaxOf(run, this.perks) : 0;
    this.set({
      time: Math.max(0, Math.ceil(this.time)), rage: Math.floor(this.rage), pct,
      left: s.left[0] === t.nL && s.left[1] === t.nS && s.left[2] === t.nD ? s.left : [t.nL, t.nS, t.nD],
      combo: this.combo, comboK: Math.round(clamp(this.comboT / this.stats.comboWindow) * 16) / 16, ready: this.rage >= (this.fusion?.rageNeed??100), special: this.specialCharge,
      hp: run?.hp ?? 0, hpMax, coins: run?.coins ?? 0, dashes: this.dashLeft, dashMax: this.stats.dashes,
      xp: run ? Math.floor(run.xp) : 0, xpNext: run ? xpNeed(run.level) : 1, level: run?.level ?? 1, shield: this.companions.shieldReady,
      canEarly: !!run && !this.boss.active && pct >= this.dayGoal && !k && this.time > 3, rival: this.rival ? Math.floor(this.rival.pct) : null,
      boss: boss && prev && prev.hp === boss.hp && prev.name === boss.name && prev.max === boss.max ? prev : boss,
      rerolls: this.dayRerolls + (run?.rerolls ?? 0),
      lensCount:this.fusion?.lensCount??0,
      canPet: s.phase === 'play' && this.petCd <= 0 && !this.cat.running && Math.hypot(this.cat.pos.x - this.hero.pos.x, this.cat.pos.z - this.hero.pos.z) < 1.2,
    });
    return t;
  }
  gain(x: number) { this.rage = clamp(this.rage + x * this.stats.rage * this.sitRage * (this.extraEvents?.rageMultiplier ?? 1) * (this.stats.comboBoost && this.combo >= 15 ? 1.25 : 1), 0, 100); }

  /** Run a cleaning action that shouldn't feed the player's combo. */
  passive<T>(f: () => T): T { this.passiveDepth++; try { return f(); } finally { this.passiveDepth--; } }

  private credit(c: Cleaned) {
    if (!this.run && this.mode !== 'classic') return;
    const passive = this.passiveDepth > 0; if(!passive)this.fusion.clean(c.cat);
    this.calls.onClean(c);
    if (!passive) { this.combo++; this.fusion.comboMilestone(this.combo);if(this.combo%10===0)this.fusion.liveSay('combo'); this.comboT = this.stats.comboWindow; this.maxCombo = Math.max(this.maxCombo, this.combo); }
    if (this.combo >= 30) this.ach('combo30');
    if (!passive && (this.combo === 20 || this.combo === 45)) this.quip('combo');
    this.cleaned++;
    this.total('cleaned', 1);
    if (c.cat === 'dish') this.total('dishes', 1);
    this.gain((c.cat === 'dish' ? 2.5 : c.w * 3.0) * (1 + Math.min(this.combo, 30) * 0.013) * (passive ? 0.5 : 1) * (this.mode==="daily"?1:1+this.fusion.style.rank*.12));
    this.items.clean(1);
    if (this.boss.active) this.boss.onClean(c);
    this.companions.onClean();
    if (c.big) {
      if (this.run) { for (let i = 0; i < 5; i++) this.pickups.spawn('coin', c.p.clone().setY(0.4), 4); if (this.rng.next() < 0.5) this.pickups.spawn('heart', c.p.clone().setY(0.4)); this.toast('Hạ Vua Bụi', 'Rơi xu & bánh mì'); }
      else { this.grantSpecial(); this.time += 5; this.toast('Hạ trùm bụi', '+5 giây'); }
      this.gain(14);
    }
    if ((c.kind === 'shirt' || c.kind === 'sock') && this.stats.fold) this.shocks.push({ p: c.p.clone(), t: 0.06, r: this.stats.fold });
    if (this.run) {
      this.addXp(c.cat === 'dish' ? 0.35 : c.cat === 'stain' ? 1.6 : c.big ? 8 : 1);
      if (c.cat !== 'dish' && this.rng.next() < 0.07) this.pickups.spawn('coin', c.p.clone().setY(0.35), 2);
    }
  }

  addXp(n: number) {
    const run = this.run;
    if (!run || this.boss.active) return;
    run.xp += n*(this.mode==='week'&&this.save.hat==='ga'?1.1:1)*(this.fusion?.fever>0?1.2:1);
    while (run.xp >= xpNeed(run.level)) { run.xp -= xpNeed(run.level); run.level++; this.pickQueue.push('level'); if (this.pickQ <= 0) this.pickQ = 0.35; }
  }

  addCoins(n: number, at?: THREE.Vector3) {
    const run = this.run;
    if (!run) return;
    const got = Math.max(1, Math.round(n * this.stats.coin * (this.mod?.coin ?? 1)));
    run.coins += got; run.earned += got;
    this.snd.coin();
    if (at && Math.random() < 0.5) this.vfx.words.emit(`+${got} XU`, { x: at.x, y: 1.6, z: at.z }, { h: 0.22, fill: '#ffd426', life: 0.6 });
    if (run.coins >= 350) this.ach('rich');
    if (got >= 10) this.quip('rich', 0.5);
  }

  private collected(kind: PickupKind, value: number, p: THREE.Vector3) {
    if (kind === 'coin') this.addCoins(value);
    else if (kind === 'lixi') { this.addCoins(value, p); this.vfx.words.emit('LÌ XÌ!', { x: p.x, y: 1.4, z: p.z }, { h: 0.3, fill: '#ff6a5a', life: 0.7 }); }
    else if (kind === 'xp') { this.addXp(value); this.snd.xp(); }
    else if (kind === 'heart' && this.run) { this.run.hp = Math.min(hpMaxOf(this.run, this.perks), this.run.hp + 1); this.snd.levelUp(); this.vfx.words.emit('+1 MÁU', { x: p.x, y: 1.6, z: p.z }, { h: 0.34, fill: '#ff8fa0', life: 0.8 }); }
  }

  private enemyDied(e: Enemy) {
    this.vfx.puffs.emit(e.p, { n: e.king ? 16 : 6, size: e.king ? 0.35 : 0.16, life: 0.7 });
    this.snd.poof();
    this.gain(e.king ? 14 : 4);
    this.dayKills++; this.total('kills', 1);
    this.calls.onKill();
    if (this.boss.active) this.boss.onKill(e.king);
    if (e.kind === 'rat') {
      const p = e.p.clone().setY(0.5);
      for (let i = 0; i < 12; i++) this.pickups.spawn('coin', p, 5, 2);
      this.pickups.spawn('heart', p);
      this.toast('BẮT ĐƯỢC CHUỘT ĐẠI GIA!', 'Trúng mánh: xu văng tung toé'); this.snd.fanfare(); this.ach('rat');
    }
    if (this.run && !this.boss.active) {
      const p = e.p.clone().setY(0.5);
      for (let i = 0; i < (e.king ? 10 : 1); i++) this.pickups.spawn('coin', p, e.king ? 5 : 3, e.king ? 2 : 1);
      for (let i = 0; i < (e.king ? 8 : 2); i++) this.pickups.spawn('xp', p, e.king ? 3 : 1.5, 1.4);
      if (e.king || this.rng.next() < 0.07) this.pickups.spawn('heart', p);
    }
    this.combo++; this.fusion.comboMilestone(this.combo);if(this.combo%10===0)this.fusion.liveSay('combo'); this.comboT = this.stats.comboWindow; this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (this.stats.firework) this.booms.push(e.p.clone());
  }

  private bossDown(e: Enemy) {
    this.grantSpecial();
    this.toast('Hạ trùm!', `${BOSS_NAMES[e.kind] ?? 'Trùm'} đã bị dọn · +1 Tuyệt Kỹ`);
    this.snd.fanfare();
    this.rig.shake(1);
  }

  private paw(x: number, z: number, yaw: number) {
    if (this.hud.s.phase !== 'play') return;
    if (this.stats.ally) {
      for (const b of [...this.mess.bunnies]) if (Math.hypot(b.p.x - x, b.p.z - z) < 1.5) { this.vfx.words.emit('NGOẠM!', { x: b.p.x, y: 0.6, z: b.p.z }, { h: 0.34, fill: '#ffb03a' }); if (b.big) b.hp -= 2; if (!b.big || b.hp <= 0) this.mess.kill(b); }
      for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - x, e.p.z - z) < 1.4) this.enemyPort.hit(e, this.stats.damage, new THREE.Vector3(0, 0, -1));
      return;
    }
    void yaw; this.mess.stain(x, z, 0.15, 4);
  }

  /** Dust bunnies only shove you around. */
  private bump(p: THREE.Vector3, big: boolean) {
    const h = this.hero;
    if (this.inv > 0 || h.act === 'dash' || h.act === 'hurt' || (h.act === 'atk' && this.struck && h.t < ATTACKS[h.combo].cancel)) return;
    this.fusion.style.drop(38); this.knock(p, big);
  }
  private knock(p: THREE.Vector3, big: boolean) {
    const h = this.hero;
    const a = Math.atan2(h.pos.x - p.x, h.pos.z - p.z);
    h.yaw = a + Math.PI; h.go('hurt', 0.05); h.prop('broom'); h.setFace('sweat'); this.vel.set(Math.sin(a) * 5, 0, Math.cos(a) * 5); this.inv = 1.3; this.combo = 0; this.rage = Math.max(0, this.rage - (big ? 12 : 7));
    this.snd.hit(0.7); this.snd.poof(0.7); this.hitstop(0.06); this.rig.shake(0.5);
    this.vfx.words.emit('ÁCH!', { x: h.pos.x, y: 1.95, z: h.pos.z }, { h: 0.42, fill: '#c9b8ff' }); v1.set(p.x, 0.3, p.z); this.vfx.puffs.emit(v1, { n: 5, size: 0.17, pal: PAL.soot, life: 0.5 });
  }
  /** Real monsters (and mum) actually hurt in week mode. */
  private touched(p: THREE.Vector3, big: boolean) { if (this.run) this.hurt(p, 1, big); else this.bump(p, big); }

  hurt(p: THREE.Vector3, dmg: number, big = false, ranged = false) {
    const h = this.hero, run = this.run;
    if (this.hud.s.phase !== 'play' || this.inv > 0 || h.act === 'dash' || h.act === 'hurt') return;
    if (!ranged && h.act === 'atk' && this.struck && h.t < ATTACKS[h.combo].cancel) return;
    if (this.companions.absorb()) { this.inv = 1.1; return; }
    this.knock(p, big);
    if (!run) return;
    run.hp -= dmg; run.hits++; this.boss.noteHit();
    this.snd.hurt(); navigator.vibrate?.(70);
    this.set({ hurtId: ++this.hurtN });
    this.quip(run.hp <= 2 ? 'low' : 'hurt', run.hp <= 2 ? 1 : 0.35);
    // resolved at a safe point in play(): we may be inside an enemy update loop here
    if (run.hp <= 0 && !this.revive()) this.doomed = true;
  }

  private revive() {
    const run = this.run!;
    const h = this.hero.pos;
    const say = (w: string) => { this.vfx.words.emit(w, { x: h.x, y: 2.2, z: h.z }, { h: 0.45, fill: '#9df06a', life: 1.3 }); this.snd.levelUp(); };
    if (run.relics.includes('phich') && !run.revived.includes('phich')) { run.revived.push('phich'); run.hp = 3; this.inv = 2.5; say('PHÍCH CỨU MẠNG!'); return true; }
    if ((this.perks.ninh ?? 0) > 0 && !run.revived.includes('ninh')) { run.revived.push('ninh'); run.hp = 2; this.inv = 2.5; say('NỊNH MẸ THÀNH CÔNG!'); return true; }
    return false;
  }

  private faint() {
    const run = this.run!;
    run.hp = 0;
    this.reason = this.boss.active ? 'mom' : 'faint';
    run.cleaned += this.cleaned; run.kills += this.dayKills; run.broken += this.broken; run.maxCombo = Math.max(run.maxCombo, this.maxCombo);
    run.score += this.cleaned * 40 + this.maxCombo * 30 + this.fusion.styleScore + this.dayKills * 80;
    this.hideWorldFx(); this.enemyPort.clear(); this.pickups.clear(); this.companions.reset();
    this.set({ phase: 'finale', tip: false, phone: null, toast: null, boss: null });
    finale(this, false, () => this.finishRun(false));
    this.refreshMood();
  }

  momWin() {
    if (!this.boss.active || this.hud.s.phase !== 'play') return;
    this.hideWorldFx(); this.enemyPort.clear(); this.pickups.clear(); this.companions.reset();
    this.set({ phase: 'finale', tip: false, phone: null, toast: null, boss: null, card: null, cap: null });
    this.mom.root.visible = true;
    const run = this.run!;
    run.cleaned += this.cleaned; run.kills += this.dayKills; run.broken += this.broken; run.maxCombo = Math.max(run.maxCombo, this.maxCombo);
    momDefeated(this, () => this.finishRun(true));
    this.refreshMood();
  }

  onParry(n: number) {
    if(n>0){this.fusion?.contact('parry',42);this.fusion?.event('parry');}
    if (this.run) this.run.parries += n;
    this.total('parries', n);
    this.gain(8 * n);
  }
  onPerfectCall() { this.total('perfectCalls', 1); }

  /** Two or more bowls in reach means two or more chances to regret it. */
  private risk(r: number, half: number) {
    for (const b of this.mess.threaten(this.hero.pos, this.hero.yaw, r, half)) {
      this.mess.smashBowl(b); this.broken++; this.rig.shake(0.6); this.hitstop(0.08); this.hero.setFace('panic');
      this.quip('bowl');
      if (this.run) {
        if (this.broken % 2 === 1 && !this.stats.cursed) { this.rage = Math.max(0, this.rage - 10); this.toast('Vỡ chén con gà!', 'Mẹ chưa hay… vỡ cái nữa là ăn đòn'); this.snd.womp(); continue; }
        const dmg = this.stats.cursed ? 2 : 1;
        this.toast('Lại vỡ chén!', `Mẹ cảm ứng được: −${dmg} máu`);
        this.run.hp -= dmg; this.set({ hurtId: ++this.hurtN }); this.snd.womp();
        // broken bowls sting but never finish you off; the cursed sandals are another story
        if (this.run.hp <= 0 && !this.stats.cursed) this.run.hp = 1;
        if (this.run.hp <= 0 && !this.revive()) { this.reason = 'bowl'; this.faint(); return true; }
      } else if (this.stats.cursed) { this.reason = 'bowl'; this.time = Math.max(this.time, 0.01); this.toast('Vỡ chén rồi', 'Dép tổ ong đã thức tỉnh'); this.endRun(); return true; }
      else { this.rage = Math.max(0, this.rage - 10); this.toast('Vỡ chén', '-10 Nộ, thêm mảnh vỡ'); }
    }
    return false;
  }

  /* ------------------------------------------------------------------ actions */

  private attack(m: { x: number; y: number; l: number }) {
    const h = this.hero, st = this.stats, left = this.hud.s.left[2];
    if (left > 0 && Math.abs(h.pos.x - SINK.x) < 1.35 && h.pos.z < -2.5) {
      if (h.act !== 'wash') { h.go('wash', 0.06); h.prop('sponge'); this.washT = 0.05; }
      h.yaw = dampAng(h.yaw, Math.PI, 30, 0.05); h.t = Math.min(h.t, 0.05); this.hold = 0.26;
      return;
    }
    const next = h.act === 'atk' ? (h.combo + 1) % 3 : this.chainT > 0 ? (this.chain + 1) % 3 : 0;
    let yaw = m.l > 0.12 ? Math.atan2(m.x, m.y) : h.yaw;
    const target = this.nearestThreat(2.6 * Math.min(1.4, st.range), yaw) ?? this.mess.target(h.pos, yaw, 2.6 * Math.min(1.25, st.range));
    if (target) yaw = Math.atan2(target.x - h.pos.x, target.z - h.pos.z);
    h.yaw = yaw; h.combo = this.chain = next; h.go('atk', 0.045); h.prop('broom');
    if (++this.swings === 3) this.learn('sweep');
    const A = ATTACKS[next], d = target ? target.distanceTo(h.pos) : 9;
    this.lunge = (target ? clamp(d - 0.7, 0, A.lunge) : A.lunge * 0.55) / 0.13; this.struck = this.arced = false; this.chainT = 0.75;
    this.snd.sweep(next); h.setFace(next === 2 ? 'shout' : 'rage');
  }

  private nearestThreat(r: number, yaw: number) {
    let best: THREE.Vector3 | null = null, bs = 1e9;
    for (const e of this.enemyPort.active) {
      if(e===this.enemyPort.lens)continue;
      const dx = e.p.x - this.hero.pos.x, dz = e.p.z - this.hero.pos.z, d = Math.hypot(dx, dz);
      if (d > r + e.r) continue;
      const a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw)));
      if (a > 1.6) continue;
      const s = d + a * 0.5;
      if (s < bs) { bs = s; best = new THREE.Vector3(e.p.x, 0, e.p.z); }
    }
    return best as THREE.Vector3 | null;
  }

  private arc(i: number) {
    const h = this.hero, r = this.stats.range, c: [number, number, number] = [1.05, 0.78, 0.3];
    v1.set(h.pos.x, i === 2 ? 0.62 : 0.72, h.pos.z);
    if (i === 0) { q1.setFromEuler(new THREE.Euler(0.12, h.yaw, 0.1, 'YXZ')); this.vfx.arcs.emit(v1, q1, -2.4, 2.0, 0.55 * r, 1.62 * r, c, 0.3); }
    else if (i === 1) { q1.setFromEuler(new THREE.Euler(-0.14, h.yaw, 0.26, 'YXZ')); this.vfx.arcs.emit(v1, q1, 2.3, -2.0, 0.55 * r, 1.62 * r, c, 0.3); }
    else if (this.stats.spin) { q1.setFromEuler(new THREE.Euler(0, h.yaw, 0, 'YXZ')); this.vfx.arcs.emit(v1, q1, -3.14, 3.14, 0.55 * r, 1.75 * r, [1.15, 0.6, 0.2], 0.34); }
    else { q1.setFromEuler(new THREE.Euler(0, h.yaw, Math.PI / 2, 'YXZ')); this.vfx.arcs.emit(v1, q1, 2.7, -0.35, 0.6, 1.7 * r, [1.15, 0.6, 0.2], 0.34); }
  }

  private strike(i: number) {
    const h = this.hero, st = this.stats, f = i === 2 ? 0.62 : 0.12, sx = Math.sin(h.yaw), cz = Math.cos(h.yaw);
    const crit = this.rng.next() < st.crit || (st.sureCrit3 && i === 2);
    const boost = st.comboBoost && this.combo >= 15 ? 1.25 : 1;
    const range = (i === 2 ? 1.5 : 1.55) * st.range;
    const dmg = (i === 2 ? 2 : 1) * st.damage * boost * (crit ? st.critMul : 1);
    const half = i === 2 ? (st.spin ? Math.PI + 0.1 : 3.2 * Math.min(1, st.arc)) : Math.min(Math.PI, 1.85 * st.arc);
    v1.set(h.pos.x + sx * f, 0, h.pos.z + cz * f);
    const { hits, boss } = this.mess.strike(v1, h.yaw, range, half, dmg, (i === 2 ? 1 : 0.55) * st.scrub), n = hits.length;
    if (this.risk(i === 2 ? 1.2 : 0.98, 1.5)) return;
    const tip = new THREE.Vector3(h.pos.x + sx * (i === 2 ? 1.05 : 0.95), 0.1, h.pos.z + cz * (i === 2 ? 1.05 : 0.95));
    if (i === 2) { this.vfx.rings.emit(tip, 1.9 * st.range); this.vfx.puffs.emit(tip, { n: 9, size: 0.25, spread: 0.45, vel: 2.9, up: 0.5, life: 0.62 }); this.snd.smash(); this.rig.shake(0.55); }
    else this.vfx.puffs.emit(tip, { n: n ? 5 : 3, size: 0.15, spread: 0.3, vel: 1.4, up: 0.5, life: 0.45, dir: { x: sx * 2, y: 0, z: cz * 2 } });
    this.fusion.airStrike(i);this.fusion.webHit(h.yaw,range);this.fusion.kick(h.yaw,range,half,i===2?1.25:1);
    this.items.strike(h.pos, h.yaw, range, Math.max(1.85, half));
    const fwd = new THREE.Vector3(sx, 0, cz);
    const enemies = this.enemyPort.strike(h.pos, fwd, range, Math.max(1, Math.round(dmg)), Math.min(Math.PI, i === 2 ? Math.PI : half));
    if (i === 2 && st.stunThird) for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - tip.x, e.p.z - tip.z) < 1.6) e.t = -1.1;
    this.hazards.deflect(h.pos, 1.7 * st.range, this.enemyPort.boss);
    this.boss.parry(h.pos, h.yaw, range);
    this.boss.disrespect(h.pos, h.yaw);
    if (enemies) { this.snd.hit(); this.rig.shake(0.25); }
    if (st.chain && (n || enemies)) this.companions.chainFrom(n ? hits[0] : tip, st.chain);
    if (this.run?.weapon === 'vac') {
      let pulled = 0;
      for (const it of [...this.mess.items]) {
        if (pulled >= 4) break;
        const dx = it.p.x - h.pos.x, dz = it.p.z - h.pos.z, d = Math.hypot(dx, dz);
        if (d < 3.4 * st.range && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - h.yaw), Math.cos(Math.atan2(dx, dz) - h.yaw))) < 0.55 && this.mess.collect(it)) pulled++;
      }
    }
    if (st.blade && i === 2) {
      const spread = this.fusion.evos.has('rong')?[0,Math.PI*.5,Math.PI,Math.PI*1.5]:st.blade >= 5 ? [-0.62, -0.31, 0, 0.31, 0.62] : st.blade >= 3 ? [-0.38, 0, 0.38] : [0];
      for (const o of spread) this.blades.push({ p: tip.clone(), d: new THREE.Vector3(Math.sin(h.yaw + o), 0, Math.cos(h.yaw + o)), yaw: h.yaw + o, t: 0, a: 0 });
    }
    if (n || enemies) {
      this.fusion.contact(i===2?'slam':'sweep',i===2?36:22);if(this.fusion.evos.has('ynghi'))this.passive(()=>this.mess.wash(1));
      this.snd.hit(Math.min(1.15, 0.6 + n * 0.1)); this.hitstop(i === 2 ? 0.09 : Math.min(0.08, 0.044 + n * 0.007)); this.rig.shake(0.24 + Math.min(0.34, n * 0.05)); this.rig.punch(i === 2 ? -2.6 : -1.1);
      hits.slice(0, 4).forEach((p) => { p.y = 0.25; this.vfx.hitFx(p, i === 2 ? 1.2 : 0.9); });
      if (crit) this.vfx.words.emit('CHÍ MẠNG!', { x: tip.x, y: 1.35, z: tip.z }, { h: 0.34, fill: '#ff8a3a', life: 0.55 });
      else if (i === 2 || n >= 4) { const p = hits[0] ?? tip; this.vfx.words.emit(i === 2 ? 'RẦM!' : 'XOẸT!', { x: p.x, y: 1.15, z: p.z }, { h: i === 2 ? 0.62 : 0.5, fill: i === 2 ? '#ffd426' : '#ffffff', life: 0.55 }); }
    }
    if (crit && (n || enemies) && st.bubbleBomb) {
      const r = st.bubbleBomb >= 2 ? 2.2 : 1.5;
      this.vfx.bubbles(tip, 18, r * 0.5, 0.1); this.vfx.rings.emit(tip, r * 1.2, [0.6, 0.9, 1]);
      this.mess.strike(tip, 0, r, 4, st.damage, 1);
      for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - tip.x, e.p.z - tip.z) < r) this.enemyPort.hit(e, st.damage, e.p.clone().sub(tip).setY(0).normalize());
    }
    if ((boss || (i === 2 && n >= 5) || (crit && (n > 0 || enemies > 0))) && this.critCd <= 0) {
      this.critCd = 5; const p = boss ?? tip; p.y = 0.5;
      this.impact(p, { b: [[2, 0.045], [1, 0.045]], inner: 0.2, hold: 0.04 }); this.snd.impact(0.7); this.rig.shake(0.95);
    }
  }

  private dash(m: { x: number; y: number; l: number }) {
    const h = this.hero, yaw = m.l > 0.12 ? Math.atan2(m.x, m.y) : h.yaw;
    h.yaw = yaw; h.go('dash', 0.07); h.prop('rag'); h.setFace('fight'); this.dashD = 0.36 * Math.sqrt(this.stats.dash); this.dashLeft--;
    this.learn('dash');
    this.dashV.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(11.5 * Math.sqrt(this.stats.dash)); this.snd.dash(); this.rig.punch(3);
    v1.copy(h.pos); this.vfx.puffs.emit(v1, { n: 6, size: 0.19, vel: 1.2, up: 0.4, life: 0.45, dir: { x: -Math.sin(yaw) * 2.4, y: 0, z: -Math.cos(yaw) * 2.4 } });
  }

  private event() {
    const kind = this.mod?.id === 'meotang' && this.evN % 2 === 0 ? 0 : this.evN % 3; this.evN++;
    if (kind === 0) {
      if (this.stats.ally || this.duoSet.has('meorobot')) return;
      this.catRun(); this.snd.meow(); this.toast('Mèo chạy ngang', 'Dấu chân khắp sàn');
    } else if (kind === 1) this.gustNow();
    else { this.toast('Bụi sinh sôi', 'Dưới gầm sofa vẫn còn'); for (let i = 0; i < 3; i++) this.mess.bunny(-4.6, -1.2 + i * 0.75, false); v1.set(-4.8, 0.1, -0.1); this.vfx.puffs.emit(v1, { n: 9, size: 0.22, spread: 0.8, pal: PAL.soot }); }
  }
  private gustNow() {
    this.gust = 1.4; this.snd.gust(); this.toast('Gió lùa ban công', 'Giấy bay vào nhà'); this.vfx.words.emit('VÙÙÙ', { x: -2.6, y: 1.6, z: -3 }, { h: 0.7, fill: '#d9f3ff', life: 0.9 });
    for (let i = 0; i < 7; i++) { const it = this.mess.litter(i % 3 ? 'paper' : 'snack', rand(-4.2, -1.2), -3.5, rand(0.5, 1.3)); if (it) { it.st = 'kick'; it.v.set(rand(-1, 3.4), rand(2, 4), rand(3, 7.5)); } }
  }
  catRun() {this.fusion?.event('cat');
    const a = this.cat.at; let b = a; while (b === a) b = this.rng.int(0, PERCH.length - 1);
    const N: [number, number][] = [[-4.3, 2.1], [-1.6, 1.9], [0.9, 0.7], [2.2, -0.9], [5.3, -1.5]], x0 = PERCH[a][0], x1 = PERCH[b][0];
    let via = N.filter(([x]) => x > Math.min(x0, x1) && x < Math.max(x0, x1)); if (x1 < x0) via = via.reverse(); if (!via.length) via = [[x0 < 0 ? -4.3 : 2.2, x0 < 0 ? 2.1 : -0.9]];
    this.cat.runTo(b, via); this.vfx.words.emit('MEOOO!', { x: this.cat.pos.x, y: this.cat.pos.y + 0.8, z: this.cat.pos.z }, { h: 0.42, fill: '#ffb03a' });
  }

  private second(s: number) {
    const k = s / this.duration;
    const st = k <= 0.07 ? 4 : k <= 0.25 ? 3 : k <= 0.5 ? 2 : k <= 0.83 ? 1 : 0;
    if (!this.boss.active && st !== this.hud.s.stage) { this.set({ stage: st, phone: TEXTS[st] }); this.snd.message(); if (st === 4) this.snd.keys(0.14); window.clearTimeout(this.hideId); this.hideId = window.setTimeout(() => { if (this.hud.s.phase === 'play' || this.hud.s.phase === 'ult' || this.hud.s.phase === 'pick') this.set({ phone: null }); }, 3000); }
    if (s <= 15) { this.snd.tick(inv(15, 0, s)); this.snd.heart(inv(18, 0, s)); }
    if (s <= 30 && s > 8 && s % 3 === 0 && !this.boss.active) this.snd.momStep(inv(34, 6, s) * 0.45);
    if (s === 15) this.refreshMood();
  }

  private checkZones() {
    const t = this.sync();
    if (this.boss.active) return;
    for (let z = 0; z < 4; z++) if (!this.zoneDone[z] && t.zones[z] / this.mess.zoneTotal[z] <= 0.27) {
      this.zoneDone[z] = true; this.set({ zones: [...this.zoneDone] });
      if (this.run) {
        this.gain(12); this.addXp(9);
        for (let i = 0; i < 2; i++) this.pickups.spawn('coin', this.hero.pos.clone().setY(1.2), 2, 1.6);
        this.toast(`${ZONES[z]} sạch`, '+Nộ · +xu · +kinh nghiệm');
      } else {
        this.pickQueue.push('zone'); if (this.pickQ <= 0) this.pickQ = 0.55;
        this.toast(`${ZONES[z]} sạch`, 'Chọn một bản năng');
      }
      this.snd.zone();
    }
    if (t.all <= 0.001 && this.hud.s.phase === 'play') {
      if (!this.run) this.endRun();
      else if (!this.enemyPort.boss) this.endDay();
      else if (!this.bossNagged) { this.bossNagged = true; this.toast('Sạch rồi… còn con TRÙM!', 'Hạ nó trước khi mẹ về'); }
    }
  }

  private openPick(reason: 'zone' | 'level' | 'reward') {
    const run = this.run;
    const count = 3 + (run?.char === 'teo' ? 1 : 0);
    const choices = draft(run ?? { ups: this.classicUps }, this.rng, count, { luck: this.perks.van ?? 0, curse: run ? 0.16 : 0.45, classic: !run });
    if (!choices.length) { if (reason === 'reward') this.nextReward(); return; }
    this.input.eatTab = false; this.pickOpenedAt = performance.now();
    this.set({ phase: 'pick', choices, pickReason: reason, rerolls: this.dayRerolls + (run?.rerolls ?? 0), tip: false });
    this.snd.levelUp();
    this.markSeen(choices.map((c) => c.id));
  }

  reroll() {
    if (this.hud.s.phase !== 'pick') return;
    const run = this.run;
    if (this.dayRerolls > 0) this.dayRerolls--;
    else if (run && run.rerolls > 0) run.rerolls--;
    else return;
    const choices = draft(run ?? { ups: this.classicUps }, this.rng, this.hud.s.choices.length, { luck: this.perks.van ?? 0, curse: run ? 0.16 : 0.45, classic: !run });
    this.snd.pick();
    this.set({ choices, rerolls: this.dayRerolls + (run?.rerolls ?? 0) });
  }

  skipPick() {
    if (this.hud.s.phase !== 'pick') return;
    if (this.run) { this.run.coins += 20; this.snd.cash(); }
    this.afterPick();
  }

  private checkBuildAch() {
    const ups = this.run ? this.run.ups : this.classicUps;
    if (activeDuos(ups).length) this.ach('duo');
    if (Object.keys(ups).filter((id) => UP[id]?.rarity === 'nguyen').length >= 2) this.ach('curse');
  }

  choose(i: number) {
    const preEvos=new Set(this.fusion.evos);
    const c = this.hud.s.choices[i];
    if (!c || this.hud.s.phase !== 'pick') return;
    const u = UP[c.id], run = this.run;
    this.snd.pick();
    if (run) addUpgrade(run, c.id);
    else this.classicUps[c.id] = Math.min(u.max, (this.classicUps[c.id] ?? 0) + 1);
    const ups = run ? run.ups : this.classicUps;
    const hadDuos = new Set(this.duoSet);
    this.refreshBuild();
    if (run) run.hp = Math.min(run.hp, hpMaxOf(run, this.perks));
    const live = this.hud.s.pickReason !== 'reward';
    if (live) {
      if (u.id === 'rau') this.time += 10;
      if (u.id === 'tham') this.hideLitter(Math.ceil(this.mess.items.length * 0.18));
      if (u.id === 'sac') this.dashLeft = this.stats.dashes;
      if (u.id === 'robot' || u.id === 'khien') this.companions.start(this.stats);
    }
    const newDuo = DUOS.find((d) => this.duoSet.has(d.id) && !hadDuos.has(d.id));
    if (newDuo) { this.toast(`TUYỆT PHỐI: ${newDuo.name}`, newDuo.desc); this.snd.fanfare(); }
    else if (u.el !== 'nguyen') {
      const ult = ULTS.find((q) => q.group.includes(u.el));
      if (ult && c.isNew && elemCount(ups, ult.group) === 2) this.toast(`Cộng hưởng ${ELEM[u.el].name}`, `${ult.name} hoàn lại 40 Nộ sau khi tung`);
    }
    const unlocked=EVOS.find(e=>this.fusion.evos.has(e.id)&&!preEvos.has(e.id));if(unlocked){this.toast('Đột phá: '+unlocked.name,unlocked.desc);this.snd.glint();}
    this.checkBuildAch();
    this.afterPick();
  }

  private afterPick() {
    const reason = this.hud.s.pickReason;
    this.set({ choices: [] });
    if (reason === 'reward') { this.nextReward(); return; }
    if (this.pickQueue.length) { this.openPick(this.pickQueue.shift()!); return; }
    this.set({ phase: 'play' }); this.input.clear(); this.input.eatTab = true; this.inv = 0.8; this.flash(0.5, 8);
    this.refreshMood();
  }

  private hideLitter(n: number) {
    for (const it of [...this.mess.items]) {
      if (n <= 0) break;
      if (it.st !== 'idle') continue;
      n--; const p = it.p.clone(); this.vfx.puffs.emit(p, { n: 2, size: 0.12, life: 0.35 }); it.st = 'fly'; it.a.copy(p); it.t = 0; it.T = 0.5; it.dir.set(0, 0.5, 0);
    }
  }

  private resonates(i: number) { return elemCount(this.run ? this.run.ups : this.classicUps, ULTS[i].group) >= 2; }

  fire(i = this.hud.s.ult) {
    this.learn('ult');
    this.usedUlts++; this.total('ults', 1);
    this.rage = this.resonates(i) ? 40 : 0; this.manual = false; this.wasReady = false; this.combo += 5; this.comboT = 3;
    this.set({ phase: 'ult', phone: null, toast: null, tip: false }); this.sync();
    this.card(ULTS[i].kick, ULTS[i].name);
    // the cinematic wipes the board without per-item callbacks: credit the harvest up front
    const t = this.mess.tally(), n = [t.nL, t.nS, t.nD][i];
    this.cleaned += n; this.total('cleaned', n); if (i === 2) this.total('dishes', n);
    this.addXp(n * [0.7, 1.2, 0.25][i]);
    this.mom.root.visible = false;
    this.boss.interrupt();
    [vacuumUlt, floodUlt, plateUlt][i](this);
    for (const e of this.enemyPort.active) this.enemyPort.hit(e, (e.king ? 6 : 3) * (e.king ? this.stats.bossDmg : 1), new THREE.Vector3(0, 0, -1));
    if (this.boss.active) this.boss.damage(14 * this.stats.bossDmg);
    this.sync();
    this.refreshMood();
  }

  fireSpecial(k: 4 | 5) {
    if (this.hud.s.phase !== 'play' || this.hero.act === 'hurt' || this.specialCooldown > 0) return;
    if (!this.specialCharge) { this.toast('Chưa có Tuyệt Kỹ', 'Hạ trùm hoặc mua Vé ở chợ'); return; }
    if (k === 5 && !this.boss.active && !this.mess.bunnies.length && !this.enemyPort.active.length) { this.toast('Không còn quái để ném dép'); return; }
    this.specialCharge--; this.specialCooldown = 0.6; this.usedUlts++; this.total('ults', 1); this.input.clear(); this.set({ phase: 'ult', special: this.specialCharge, phone: null, toast: null, tip: false });
    const u = SPECIALS[k - 4]; this.card(u.kick, u.name);
    this.mom.root.visible = false;
    this.boss.interrupt();
    const hooks = { bossHit: (kind: 'cosmos' | 'slippers') => { for (const e of [...this.enemyPort.active]) { const damage = kind === 'cosmos' ? (e.king ? Math.ceil(e.max * 0.55 * this.stats.bossDmg) : e.hp) : (e.king ? 14 : 9); if (damage > 0) this.enemyPort.hit(e, damage, new THREE.Vector3(0, 0, -1)); } if (this.boss.active) this.boss.damage(22 * this.stats.bossDmg); } };
    (k === 4 ? cosmosUlt : slipperUlt)(this, hooks);
    this.sync();
    this.refreshMood();
  }
  grantSpecial() { this.specialCharge = Math.min(2, this.specialCharge + 1); if (this.run) this.run.special = this.specialCharge; this.toast('Tuyệt Kỹ sẵn sàng', 'Nhấn 4 (Vũ Trụ) hoặc 5 (Vạn Dép)'); }

  /* ------------------------------------------------------------------ play */

  private enemyTick(dt: number) {
    const run = this.run, st = this.stats;
    const speed = (1 + Math.min(0.5, (this.day - 1) * 0.04)) * (this.mod?.speed ?? 1) * (run && run.heat >= 5 ? 1.25 : 1) * (1 - st.enemySlow);
    const prev = st.stench ? this.enemyPort.active.map((e) => [e, e.p.x, e.p.z] as const) : null;
    this.enemyPort.step(dt, this.hero.pos, speed);
    if (prev) for (const [e, x, z] of prev) if (!e.king && Math.hypot(e.p.x - this.hero.pos.x, e.p.z - this.hero.pos.z) < 2.2) { e.p.x = x + (e.p.x - x) * 0.55; e.p.z = z + (e.p.z - z) * 0.55; }
    this.hazards.step(dt, this.hero.pos);
    while (this.booms.length) {
      const p = this.booms.pop()!;
      this.vfx.rings.emit(p, 1.8, [1, 0.6, 0.2]); this.vfx.puffs.emit(p, { n: 8, size: 0.22, vel: 2.6, life: 0.5, pal: PAL.gold }); this.snd.thud(0.5);
      this.passive(() => this.mess.magnet(p, 1.2, 5));
      for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - p.x, e.p.z - p.z) < 1.5) this.enemyPort.hit(e, 2, e.p.clone().sub(p).setY(0).normalize());
    }
    if (!run || this.boss.active) return;
    if (this.ratAt > 0 && this.time <= this.ratAt) {
      this.ratAt = 0;
      this.enemyPort.spawn('rat', this.hero.pos, 3 + Math.floor(this.day / 2));
      this.toast('CHUỘT ĐẠI GIA!', 'Nó vác bao xu. Đuổi theo trước khi nó trốn!'); this.snd.meow();
    }
    this.waveT -= dt;
    if (this.waveT <= 0 && this.time > 10 && this.waveN < this.waveMax) {
      this.waveN++; this.waveT = Math.max(11, this.duration / (this.waveMax + 1));
      const d = this.day;
      const pool: EnemyKind[] = d >= 4 ? ['roach', 'bunny', 'mosquito', 'sock'] : d >= 3 ? ['roach', 'bunny', 'mosquito'] : d >= 2 ? ['roach', 'bunny'] : ['roach', 'bunny'];
      const n = Math.min(6, 1 + Math.floor((d + 1) / 2) + (this.node?.kind === 'elite' ? 1 : 0) + (run.heat >= 2 ? 1 : 0) + (run.week - 1));
      for (let i = 0; i < n && this.enemyPort.active.length < 10; i++) {
        const k = i === 0 && d === 1 ? 'bunny' : this.rng.pick(pool);
        this.enemyPort.spawn(k, this.hero.pos, Math.max(1, Math.round(DEFAULT_HP[k] * (1 + (run.week - 1) * 0.4))));
      }
      this.vfx.words.emit('CÓ QUÁI!', { x: this.hero.pos.x, y: 2.3, z: this.hero.pos.z }, { h: 0.3, fill: '#c9b8ff', life: 0.8 });
    }
  }

  private modTick(dt: number) {
    const id = this.mod?.id;
    if (!id) return;
    this.modT -= dt;
    if (this.modT > 0) return;
    if (id === 'muadot') { this.modT = 4.5; const x = rand(-4.4, 5), z = rand(-2.6, 2.6); if (!blocked(x, z, 0.3)) { this.mess.stain(x, z, rand(0.26, 0.4), this.rng.int(0, 1)); this.vfx.words.emit('TỎNG!', { x, y: 0.9, z }, { h: 0.22, fill: '#c9f0ff', life: 0.5 }); this.snd.drop(); } }
    else if (id === 'tet') { this.modT = 9; const p = new THREE.Vector3(clamp(this.hero.pos.x + rand(-2, 2), -4.5, 5.5), 1.8, clamp(this.hero.pos.z + rand(-1.5, 1.5), -2.6, 2.8)); this.pickups.spawn('lixi', p, 12); this.snd.ding(); }
    else if (id === 'giomua') { this.modT = 11; this.gustNow(); }
    else this.modT = 99;
  }

  private play(dt: number) {
    const { hero: h, input: I, stats: st, mess } = this, s0 = Math.ceil(this.time), run = this.run;
    this.time -= dt * st.timeRate; const s1 = Math.ceil(this.time); if (s1 !== s0 && s1 >= 0) this.second(s1);
    if (!this.boss.active && !this.calls.playTick(dt, this.combo, (h.act === 'idle' || h.act === 'run') && this.pickQ <= 0)) return;
    this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    const danger = inv(60, 0, this.time);
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.chainT -= dt; this.inv -= dt; this.critCd -= dt; this.hold -= dt; this.gust = Math.max(0, this.gust - dt);
    if (this.dashLeft < st.dashes) { this.dashRegen += dt; if (this.dashRegen >= 0.62 * st.dashCd) { this.dashRegen = 0; this.dashLeft++; } } else this.dashRegen = 0;
    this.gain(dt * (0.55 + danger * 1.2));
    if (this.rival) this.rival.pct = Math.min(96, this.rival.pct + dt * this.rival.rate * (0.7 + Math.random() * 0.6));

    const m = I.move(), moving = m.l > 0.12;
    if (h.act === 'hurt' && h.t > 0.4) h.go(moving ? 'run' : 'idle', 0.12);
    if (h.act === 'dash') {
      const k = clamp(1 - (h.t / this.dashD) ** 3); h.pos.addScaledVector(this.dashV, k * dt); this.vel.copy(this.dashV).multiplyScalar(k * 0.45);
      this.fusion.kick(h.yaw,.78,Math.PI,1.25);
      const n = mess.slide(h.pos,this.fusion.evos.has('thuy')?1.3:.62,st.scoop);if(this.fusion.evos.has('thuy')&&Math.floor(h.t*12)!==Math.floor((h.t-dt)*12)){this.vfx.bubbles(h.pos,5,.8,.06);} if (n) { this.fusion.contact('slide',28);this.rig.shake(0.2); this.hitstop(0.022 * Math.min(2, n)); }
      if (Math.random() < dt * 40) this.vfx.bubbles({ x: h.pos.x, y: 0.12, z: h.pos.z }, 1, 0.2, 0.045);
      if (this.risk(0.5, 4)) return;
      if (h.t >= this.dashD) {
        h.go(moving ? 'run' : 'idle', 0.1); h.prop('broom');
        if (run?.relics.includes('dephuyenthoai')) this.shocks.push({ p: h.pos.clone(), t: 0.01, r: 1.3 });
      }
    }
    if (h.act === 'atk') {
      const A = ATTACKS[h.combo];
      if (h.t < 0.13) h.pos.addScaledVector(v1.set(Math.sin(h.yaw), 0, Math.cos(h.yaw)), this.lunge * dt);
      if (!this.arced && h.t >= A.hit - 0.045) { this.arced = true; this.arc(h.combo); }
      if (!this.struck && h.t >= A.hit) { this.struck = true; this.strike(h.combo); if (this.hud.s.phase !== 'play') return; }
      if (h.t >= A.dur || (h.t > A.cancel + 0.05 && moving && !I.peek('atk') && !I.isHeld('atk'))) h.go(moving ? 'run' : 'idle', 0.12);
    }
    if (h.act === 'wash') {
      this.washT -= dt;
      if (this.washT <= 0) { this.washT = 0.13; const n = mess.wash(st.wash >= 3 ? Math.min(6, Math.round(st.wash)) : 1); if (n) { this.learn('wash'); this.snd.scrub(); this.rig.shake(0.12); if (Math.random() < 0.25) this.vfx.words.emit('SOẠT!', { x: SINK.x + rand(-0.6, 0.6), y: 1.9, z: SINK.z + 0.5 }, { h: 0.32, fill: '#c9f0ff', life: 0.4 }); } else this.hold = 0; }
      if (this.hold <= 0 && !I.isHeld('atk')) { h.go(moving ? 'run' : 'idle', 0.12); h.prop('broom'); }
      if (this.hud.s.left[2] === 0) { h.go('idle', 0.15); h.prop('broom'); }
    }
    const free = h.act === 'idle' || h.act === 'run';
    const can = free || h.act === 'wash' || (h.act === 'atk' && h.t > ATTACKS[h.combo].cancel) || (h.act === 'dash' && h.t > this.dashD * 0.62);
    this.petCd -= dt;
    this.idleT = moving || h.act !== 'idle' ? 0 : this.idleT + dt;
    if (this.idleT > 6) { this.idleT = 0; this.quip('idle'); }
    if (moving) { this.moved += dt; if (this.moved > 0.8) this.learn('move'); }
    if(this.fusion.lensCount){if(I.take("atk")||I.take("jump")||I.take("dash"))this.fusion.flick();}
    else if (can) {
      if (this.rage >= (this.fusion?.rageNeed??100) && I.take('ult', 300)) { this.fire(); return; }
      if (I.peek('dash') && this.dashLeft > 0) { I.take('dash'); this.dash(m); }
      else if (I.peek('atk') || (I.isHeld('atk') && h.act !== 'wash' && h.act !== 'dash')) { I.take('atk'); this.attack(m); }
      else if (h.act === 'wash' && I.isHeld('atk')) this.hold = 0.2;
    }
    const sp = 5.0 * Math.min(1.9,st.speed)*(this.mode!=="daily"&&this.fusion.fever>0?1.14:1), running = h.act === 'idle' || h.act === 'run';
    if (running) {
      if (moving) { if (h.act !== 'run') h.go('run', 0.1); h.yaw = dampAng(h.yaw, Math.atan2(m.x, m.y), 16, dt); } else if (h.act !== 'idle') h.go('idle', 0.16);
      h.prop('broom');
    }
    const slippery = this.mod?.id === 'sanmoi';
    const tx = running && moving ? m.x * sp : 0, tz = running && moving ? m.y * sp : 0, ac = running ? (slippery ? 2.6 : 13) : h.act === 'hurt' ? 5 : 10;
    this.vel.x = damp(this.vel.x, tx, ac, dt); this.vel.z = damp(this.vel.z, tz, ac, dt);
    if (h.act !== 'dash') h.pos.addScaledVector(this.vel, dt);
    collide(h.pos, 0.27); this.fusion.update(dt,m); h.speed = Math.hypot(this.vel.x, this.vel.z);
    h.wind.set(-this.vel.x * 0.55, 0.3, -this.vel.z * 0.55 + this.gust * 9);
    if (h.act === 'run'&&h.motionPose==='ground') { const f = Math.floor(h.phase * 2); if (f !== this.foot) { this.foot = f; this.snd.step(0.8); if (h.speed > 3.6) { v1.set(h.pos.x, 0.03, h.pos.z); this.vfx.puffs.emit(v1, { n: 1, size: 0.1, spread: 0.08, vel: 0.4, up: 0.5, life: 0.38 }); } } }
    if (free) h.setFace(h.motionPose==='hang'?'panic':h.motionPose==='surf'?'happy':this.time < 15 ? 'sweat' : this.rage >= (this.fusion?.rageNeed??100) ? 'rage' : this.combo > 0 ? 'fight' : 'calm');
    // blink while invulnerable after a hit so the player can read it
    const blink = !!run && this.inv > 0 && this.inv < 1.3 && h.act !== 'dash' && Math.floor(this.inv * 13) % 2 === 0;
    if (blink !== this.blinkOn) { this.blinkOn = blink; h.each((m) => { if (m.uniforms.uFlash) m.uniforms.uFlash.value = blink ? 0.5 : 0; }); }
    this.spdTo = h.act === 'dash' ? 0.55 : st.speed > 1.3 && h.speed > 6.6 ? 0.35 : 0;

    for (let i = this.shocks.length - 1; i >= 0; i--) { const q = this.shocks[i]; q.t -= dt; if (q.t > 0) continue; this.shocks.splice(i, 1); this.vfx.rings.emit(q.p, q.r * 1.1, [0.5, 0.95, 0.85]); const r = mess.strike(q.p, 0, q.r, 4, st.damage, 0.5); r.hits.slice(0, 5).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7)); for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - q.p.x, e.p.z - q.p.z) < q.r) this.enemyPort.hit(e, st.damage, e.p.clone().sub(q.p).setY(0).normalize()); this.snd.poof(1); }
    const big = this.duoSet.has('cuongphong');
    for (let i = this.blades.length - 1; i >= 0; i--) {
      const b = this.blades[i]; b.t += dt; b.a -= dt; b.p.addScaledVector(b.d, 11 * dt);
      if (b.a <= 0) { b.a = 0.055; q1.setFromEuler(new THREE.Euler(0, b.yaw, 0)); this.vfx.arcs.emit(b.p.clone().addScaledVector(b.d, -0.9).setY(0.5), q1, -0.85, 0.85, 0.75, big ? 1.7 : 1.25, [0.45, 1, 0.9], 0.2, 0); }
      const r = mess.strike(b.p, b.yaw, big ? 1.25 : 0.85, 4, st.damage, 0.5); r.hits.slice(0, 2).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7));
      for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - b.p.x, e.p.z - b.p.z) < e.r + 0.45 && e.flash < 0.2) this.enemyPort.hit(e, st.damage, b.d);
      if (b.t > (big ? 1.05 : 0.75)) this.blades.splice(i, 1);
    }
    if (st.ally && !this.duoSet.has('meorobot')) { this.allyT -= dt; if (this.allyT <= 0 && !this.cat.running) { this.allyT = 3.2; this.catRun(); } }
    if (!this.boss.active) {
      this.evT -= dt; if (this.evT <= 0 && this.time > 14) { this.evT = rand(23, 30); this.event(); }
      this.extraEvents.update(dt);
      this.modTick(dt);
    }
    this.companions.update(dt, h.act === 'dash');
    this.pickups.update(dt, h.pos, st.magnet);
    this.boss.update(dt);
    if (this.hud.s.phase !== 'play') return;
    if (this.doomed) { this.doomed = false; this.faint(); return; }
    if (this.boss.active && this.boss.anger <= 0) { this.momWin(); return; }

    const ready = this.rage >= (this.fusion?.rageNeed??100);
    if (ready && !this.wasReady) {
      if (!this.manual) { const t = mess.tally(), w = [t.litter, t.stain, t.dish]; this.set({ ult: w.indexOf(Math.max(...w)) }); }
      this.snd.ready(); this.quip('ready', 0.6); this.vfx.rings.emit(h.pos, 1.6, [1, 0.8, 0.25]); this.vfx.words.emit('NỘ!', { x: h.pos.x, y: 2.15, z: h.pos.z }, { h: 0.6, fill: '#ffd426' });
      this.vfx.sparks.emit({ x: h.pos.x, y: 0.8, z: h.pos.z }, { n: 16, k: SP.streak, size: 0.05, vel: 3, up: 5, life: 0.5, c: [1.3, 1, 0.35] });
    }
    this.wasReady = ready;
    if(!this.fusion.fever&&this.fusion.style.rank<3)h.setAura(0);

    if (this.pickQ > 0) { this.pickQ -= dt; if (this.pickQ <= 0 && this.pickQueue.length) { this.openPick(this.pickQueue.shift()!); if (this.hud.s.phase !== 'play') return; } }
    this.enemyTick(dt);
    if (this.hud.s.phase !== 'play') return;
    if (this.doomed) { this.doomed = false; this.faint(); return; }
    this.checkZones();
    if (this.hud.s.phase === 'play' && this.time <= 0) {
      this.time = 0; this.sync();
      if (this.boss.active) { this.reason = 'mom'; this.faint(); }
      else if (this.run) this.endDay();
      else this.endRun();
    }
  }

  /* ------------------------------------------------------------------ frame */

  tick(rdt: number) {
    const s = this.hud.s;
    if (s.phase === 'load') return;
    if ((this.achQueue.length || this.achT > 0) && s.phase !== 'finale' && s.phase !== 'intro' && s.phase !== 'ult') {
      this.achT -= rdt;
      if (this.achT <= 0) { const id = this.achQueue.shift(); if (id && ACH[id]) { this.achT = 3.6; this.set({ achievement: { n: (s.achievement?.n ?? 0) + 1, id } }); this.snd.fanfare(); } else { this.achT = 0; this.set({ achievement: null }); } }
    }
    if (s.paused) return;
    const u = this.pipe.u;
    if (this.imp) { this.imp.t += rdt; const q = this.imp; if (q.t >= q.b[q.i][1]) { q.t = 0; q.i++; if (q.i >= q.b.length) { this.imp = null; G.uInk.value = 0; u.uImp.value = 0; } else { u.uImp.value = q.b[q.i][0]; u.uImpSeed.value += 3.7; } } }
    let dt = rdt;
    if (this.stop > 0) { this.stop -= rdt; dt = 0; }
    if (s.phase === 'pick' && s.pickReason !== 'reward') dt = 0;
    G.uTime.value += dt;

    if (s.phase === 'play') this.play(dt); else if (s.phase === 'call') this.calls.callTick(rdt); else if (this.seq) this.seq.update(dt);
    const p = this.hud.s.phase, h = this.hero;
    this.items.update(dt, p === 'play', (at) => { for (const e of this.enemyPort.active) if (Math.hypot(e.p.x - at.x, e.p.z - at.z) < 2.6) this.enemyPort.hit(e, 6, e.p.clone().sub(at).setY(0).normalize()); });
    h.update(h.act === 'atk' ? dt * this.stats.attackSpeed : dt); this.mom.update(dt); if (!this.duoSet.has('meorobot') || p !== 'play') this.cat.update(dt);
    this.mess.update(dt, h.pos, p === 'play', inv(60, 0, this.time));
    this.room.update(dt, G.uTime.value, this.time); this.room.rug.scale.y = damp(this.room.rug.scale.y, this.stats.rug && p !== 'title' ? 5 : 1, 5, dt);
    this.ufx.update(dt); this.vfx.update(dt, this.rig.cam);

    this.flashK *= Math.exp(-this.flashD * rdt); u.uFlash.value.w = this.flashK < 0.004 ? 0 : this.flashK;
    u.uBar.value = damp(u.uBar.value, this.barTo, 11, rdt); if (u.uBar.value < 0.001) u.uBar.value = 0;
    u.uSpd.value = damp(u.uSpd.value, this.spdTo, 14, rdt);
    if (this.darkTo >= 0) G.uDark.value = damp(G.uDark.value, this.darkTo, 9, dt);
    this.rig.update(rdt, h.pos, this.vel.x, this.vel.z, p === 'play' ? h.speed : 0);
  }
  render() {
    if (this.hud.s.phase === 'load') return;
    this.extraEvents?.visual();
    this.room.frameCinematicSky(this.rig.cam);
    this.pipe.render(this.scene, this.rig.cam, this.room.floorMat.uniforms.uGloss.value, [this.room.floor]);
  }

  /** Snapshot for the minimap. */
  radar() {
    return {
      hero: [this.hero.pos.x, this.hero.pos.z, this.hero.yaw] as const,
      items: this.mess.items.filter((i) => i.st !== 'fly').map((i) => [i.p.x, i.p.z] as const),
      bunnies: this.mess.bunnies.map((b) => [b.p.x, b.p.z, b.big] as const),
      stains: this.mess.stains.filter((s) => !s.done).map((s) => [s.x, s.z, s.r] as const),
      dishes: this.mess.tally().nD,
      enemies: this.enemyPort.active.map((e) => [e.p.x, e.p.z, e.king, e.hp / e.max, e.p.y + (e.king ? 1.6 : 0.75)] as const),
      mom: this.boss.active ? ([this.mom.pos.x, this.mom.pos.z] as const) : null,
      pickups: this.pickups.positions().map((p) => [p.x, p.z] as const),
    };
  }
}
