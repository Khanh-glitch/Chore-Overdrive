import * as THREE from 'three';
import { Cat, PERCH } from './actors/cat';
import { VIEW } from './actors/cloth';
import { ATTACKS, FACES, Hero } from './actors/hero';
import { Mom, MOM_FACES } from './actors/mom';
import { LINES, type Msg } from './chat';
import { Foley } from './core/audio';
import { Input, type Btn } from './core/input';
import { clamp, damp, dampAng, inv, rand, Rng } from './core/math';
import { CamRig, Seq } from './core/seq';
import { EVENTS } from './events';
import { BLAME, BOSS, type BossId, type Door, doorsFor, type Good, GOODS, type Lotto, messFor, MUTS, REWARDS, pace, rollLotto, THEMES, thrift, timeFor, TUNE, waves } from './floors';
import { Pipeline } from './gfx/post';
import { loadFonts, sfxTexture } from './gfx/textures';
import { G } from './gfx/toon';
import { UltFx } from './gfx/ultfx';
import { PAL, SP, Vfx } from './gfx/vfx';
import { HATS, Meta, PERKS, type Quest, type Save, type Stat, WEAPONS } from './meta';
import { clearShot, enter, finale, intro, titleShot } from './story';
import { floodUlt, plateUlt, vacuumUlt } from './ults';
import { baseStats, draw, type Elem, type Have, UP, type Upgrade } from './upgrades';
import { CK, type Critter, weigh } from './world/critters';
import { type DropK, Extras } from './world/extras';
import { Mess, type Cleaned, type MessMod } from './world/mess';
import { collide, Room, SINK } from './world/room';
import { LAYOUT } from './world/themes';

export type Phase = 'load' | 'title' | 'intro' | 'play' | 'ult' | 'pick' | 'clear' | 'stairs' | 'finale' | 'result';
/** Percent clean before the stairs unlock. */
export const NEED = 90;
export const TOP = 5;

export const ULTS: { kick: string; name: string; el: Elem; what: string }[] = [
  { kick: 'Hút Bụi', name: 'Địa Bạo Thiên Tinh', el: 'gio', what: 'rác và quái' },
  { kick: 'Thủy Độn', name: 'Đại Hồng Thủy Lau Sàn', el: 'nuoc', what: 'vết bẩn và quái' },
  { kick: 'Bí Thuật', name: 'Tốc Biến Rửa Bát', el: 'bot', what: 'chén đĩa' },
];
export const STAGES = ['Đầu ngõ', 'Đang gửi xe', 'Gặp cô Sáu', 'Lên cầu thang', 'Trước cửa'] as const;
export const RANKS = [
  { g: 'D', n: 'LƯỜI', c: '#c9c2d6' }, { g: 'C', n: 'TẠM TẠM', c: '#9fe8d6' }, { g: 'B', n: 'CŨNG ĐƯỢC', c: '#7fd1ff' }, { g: 'A', n: 'SIÊNG NĂNG', c: '#ffd426' },
  { g: 'S', n: 'ĐẢM ĐANG', c: '#ff9d1e' }, { g: 'SS', n: 'THÁNH LAU NHÀ', c: '#ff6fae' }, { g: 'SSS', n: 'CON NHÀ NGƯỜI TA', c: '#fff07a' },
];

export interface Result { win: boolean; rank: string; nick: string; line: string; floor: number; pct: number; combo: number; top: number; ults: number; broken: number; cleaned: number; foes: number; coins: number; have: Have; score: number; best: boolean; high: boolean; phieu: number; quests: Quest[] }
export type Menu = 'main' | 'gear' | 'shop' | 'quest';
export interface Hud {
  phase: Phase; paused: boolean; time: number; rage: number; ready: boolean; cool: boolean; ult: number; pct: number; left: [number, number, number]; zones: boolean[]; combo: number; stage: number;
  toast: { id: number; text: string; sub?: string } | null; card: { id: number; kick: string; title: string } | null; cap: { who: string; text: string } | null; phone: string | null; scan: boolean;
  choices: Upgrade[]; rare: boolean; rolls: number; result: Result | null; reduce: boolean; volume: number; music: number; mono: boolean; tip: boolean; error: string | null;
  floor: number; wave: number; waveN: number; door: Door; have: Have; coins: number; xp: number; lvl: number; style: number; rank: number; fever: boolean; shield: number; exit: boolean; mom: number;
  chat: Msg[]; delta: { id: number; v: number; why: string } | null; event: { id: number; name: string; sub: string; ic: string } | null; call: { id: number; s: 'ring' | 'watch' | 'ok' | 'bad' } | null;
  boss: { id: BossId; hp: number; max: number } | null; beat: { id: number; bpm: number; ph: number } | null;
  doors: Door[]; goods: Good[]; notes: string[]; ticket: Lotto | null; won: boolean; save: Save; menu: Menu;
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
const TITLE: MessMod = { litter: 1, stain: 1, bunny: 1, dish: 42 };
const HOME: Door = { theme: 'khach', mut: 'none', boss: null, reward: 'coin' };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();
type P2 = { x: number; z: number };
interface Shock { p: THREE.Vector3; t: number; r: number; dmg: number; col: [number, number, number]; fire?: boolean }

export class Game {
  hud: Store;
  meta = new Meta();
  pipe!: Pipeline;
  scene = new THREE.Scene();
  rig = new CamRig();
  hero!: Hero;
  mom!: Mom;
  cat!: Cat;
  room!: Room;
  mess!: Mess;
  ex!: Extras;
  vfx!: Vfx;
  ufx!: UltFx;
  snd = new Foley();
  input: Input;
  seq: Seq | null = null;
  stats = baseStats();
  have: Have = {};
  wp = WEAPONS[0];
  rng = new Rng();
  floor = 1;
  door: Door = HOME;
  time = 95;
  rage = 0;
  stop = 0;
  /** why mum is angry, when it is not the dust */
  reason: 'dirt' | 'bowl' | 'rug' = 'dirt';
  skippable = false;
  barTo = 0;
  spdTo = 0;
  darkTo = -1;
  /** body scale from the floor twist */
  size = 1;
  fever = false;
  /** set while an automatic helper is doing the hitting */
  passive = false;
  readonly tune = TUNE;
  /** seconds in which a swing also counts as a parry */
  parry = 0;
  gust = 0;
  dark = 0;
  kara = 0;
  call: 'ring' | 'watch' | 'ok' | 'bad' | null = null;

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
  private dashCd = 0;
  private dashV = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private inv = 0;
  private critCd = 0;
  private washT = 0;
  private hold = 0;
  private foot = 0;
  private zoneDone = [false, false, false, false];
  private manual = false;
  private wasReady = false;
  private evT = 0;
  private lastEv = '';
  private depT = 0;
  private shocks: Shock[] = [];
  private blades: { p: THREE.Vector3; d: THREE.Vector3; yaw: number; t: number; a: number }[] = [];
  private later: { t: number; f: () => void }[] = [];
  private startAll = 1;
  private toastId = 0;
  private allyT = 0;
  private loaT = 0;
  private slow = 0;
  private cool = 0;
  private dodgeCd = 0;
  private stink = 0;
  private quiet = 0;
  private callT = 0;
  private callG = 0;
  private style = 0;
  private rank = 0;
  private topRank = 0;
  private fevers = 0;
  private feverCd = 0;
  /** mess still waiting upstairs, and the size of the helping on the floor */
  private pending = 0;
  private helping = 1;
  private wave = 1;
  private waveN = 1;
  private mod!: MessMod;
  private bribes = 0;
  private calmT = 0;
  private xp = 0;
  private lvl = 1;
  private pickN = 0;
  private pickQ = 0;
  private back: Phase = 'play';
  private pickAt = 0;
  private queue: boolean[] = [];
  private rolls = 0;
  private coins = 0;
  private earned = 0;
  private coinK = 0;
  private coinT = 0;
  private shield = 0;
  private spare = 0;
  private fill = false;
  private spray = false;
  private quick = false;
  private wonRun = false;
  private wonQ: Quest[] = [];
  private sayT = 0;
  private lastSay = '';
  private faceI = 0;
  private faceT = 0;
  private n = { cleaned: 0, foes: 0, ults: 0, broken: 0, score: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    this.input = new Input(canvas);
    this.hud = new Store({
      phase: 'load', paused: false, time: 95, rage: 0, ready: false, cool: false, ult: 0, pct: 0, left: [0, 0, 0], zones: [false, false, false, false], combo: 0, stage: 0,
      toast: null, card: null, cap: null, phone: null, scan: false, choices: [], rare: false, rolls: 0, result: null, reduce: ls.get('cod.reduce') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches, volume: Number(ls.get('cod.vol') ?? 0.85), music: Number(ls.get('cod.music') ?? 1), mono: false, tip: true, error: null,
      floor: 1, wave: 1, waveN: 1, door: HOME, have: {}, coins: 0, xp: 0, lvl: 1, style: 0, rank: 0, fever: false, shield: 0, exit: false, mom: 0, chat: [], delta: null, event: null, call: null, boss: null, beat: null, doors: [], goods: [], notes: [], ticket: null, won: false, save: this.meta.s, menu: 'main',
    });
    this.input.onAny = (b) => this.onKey(b);
  }

  async load() {
    await loadFonts();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    if (this.dead) return;
    try { this.pipe = new Pipeline(this.canvas, location.hash.includes('qa')); } catch { this.hud.set({ error: 'Trình duyệt này chưa bật WebGL 2 nên game không chạy được. Hãy thử Chrome, Edge hoặc Firefox bản mới.' }); return; }
    const { scene } = this;
    this.room = new Room(scene);
    this.vfx = new Vfx(scene);
    this.ufx = new UltFx(scene, this.pipe.overlay);
    this.hero = new Hero(scene);
    this.mom = new Mom(scene);
    this.cat = new Cat(scene);
    this.mess = new Mess(scene, this.room, this.vfx, this.snd);
    this.ex = new Extras(this);
    this.mess.onClean = (c) => this.credit(c);
    this.mess.onBump = (b) => this.bump(b);
    this.mess.onSlam = (x, z, r, b) => { if (r) this.stomp(x, z, r, CK[b.kind].sec, 'BẸP!'); else this.rig.shake(0.7); };
    this.mess.onMark = (o) => this.ex.mark(o);
    this.mess.onSteal = (b) => { if (this.fever || this.shield > 0) { b.n = 0; return; } this.addTime(-2, 'Muỗi chích'); this.mess.tintFoe(b, 1.6, 0.5, 0.5); const h = this.hero.pos; this.vfx.words.emit('CHÍCH!', { x: h.x, y: 1.9, z: h.z }, { h: 0.36, fill: '#ff6b78' }); };
    this.mess.onStink = () => { this.stink = 1.4; this.addStyle(-12); };
    this.mess.onWipe = (s) => { if (this.stats.mam) this.shocks.push({ p: new THREE.Vector3(s.x, 0, s.z), t: 0.09, r: [0.95, 1.45][this.stats.mam - 1], dmg: 1, col: [0.9, 0.6, 0.3] }); };
    this.cat.onPaw = (x, z) => this.paw(x, z);
    this.cat.onArrive = () => { if (this.hud.s.phase === 'play' && !this.stats.ally && !this.ex.exit) { const p = this.cat.pos; for (let i = 0; i < 2; i++) this.mess.litter(this.rng.pick(['paper', 'can', 'tea'] as const), clamp(p.x + rand(-0.6, 0.6), -4.6, 5.7), clamp(p.z + rand(0.7, 1.2), -2.9, 3), 1); } };
    VIEW.cam = this.rig.cam;
    this.snd.volume = this.hud.s.volume;
    this.resize();
    this.warm();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVis);
    this.toTitle();
    if (!location.hash.includes('qa')) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); }
    else (window as unknown as { game: Game }).game = this;
  }
  /** Compile every shader and upload every texture up front: cinematics must not hitch. */
  private warm() {
    const { ufx, hero: h, mom: m, room, pipe } = this, on: THREE.Object3D[] = [ufx.core, ufx.bag, ufx.bucket, ufx.wave, ufx.flood, h.board, h.canister, m.root, m.shadow, m.slipper, room.hall], was = on.map((o) => o.visible);
    for (const s of ['RÚT!', 'BỊCH!', 'RẮC!', 'KÍT!', 'PHẶT!', 'ĐING!', 'XOẸT!', 'RẦM!', 'MẸ VỀ?!', 'DỌN!', 'NGOAN!', 'BỐP!!!']) sfxTexture(s, s === 'RẦM!' || s === 'PHẶT!' || s === 'ĐING!' || s === 'DỌN!' || s === 'NGOAN!' ? { fill: '#ffd426' } : {});
    for (const [s, fill] of [['ÁCH!', '#c9b8ff'], ['DÉP!', '#c9b8ff'], ['NÉ!', '#7fe0ff'], ['CHÍ MẠNG!', '#ff5a4a'], ['ĐỠ DÉP!', '#ffd426'], ['ÀO ÀO!', '#ffe9b0'], ['NỘ!', '#ffd426'], ['CON NHÀ NGƯỜI TA!', '#fff07a'], ['BẸP!', '#b6ff7a'], ['PHỤT!', '#c9b8ff'], ['LÊN LẦU!', '#ffd426'], ['!', '#ff3b46']]) pipe.r.initTexture(sfxTexture(s, { fill }).tex);
    on.forEach((o) => (o.visible = true)); this.ex.warm(true); ufx.vortexAt(new THREE.Vector3(0, 1, 0), 1, 1); h.setAura(1); this.vfx.puffs.emit({ x: 0, y: 1, z: 0 }, { n: 1 }); this.vfx.hitFx({ x: 0, y: 1, z: 0 }); this.vfx.rings.emit({ x: 0, y: 0, z: 0 }, 1); this.vfx.arcs.emit({ x: 0, y: 1, z: 0 }, q1.identity(), 0, 1, 1, 2, [1, 1, 1]); this.vfx.words.emit('RÚT!', { x: 0, y: 1, z: 0 });
    this.rig.shot({ p: [0, 2, 5], l: [0, 1, 0], f: 60 }); this.rig.update(0.016, h.pos, 0, 0, 0); this.vfx.update(0.016, this.rig.cam); h.update(0.016);
    for (const n of Object.keys(FACES)) { h.setFace(n); pipe.r.initTexture(h.head.uniforms.uFace.value); }
    for (const n of Object.keys(MOM_FACES)) pipe.r.initTexture(m.setFace(n));
    pipe.render(this.scene, this.rig.cam, 0.5, [room.floor]); pipe.u.uImp.value = 1; pipe.render(this.scene, this.rig.cam); pipe.u.uImp.value = 0;
    on.forEach((o, i) => (o.visible = was[i])); this.ex.warm(false); this.vfx.clear(); ufx.reset(); h.setAura(0); m.setFace('cold');
  }
  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); this.meta.flush();
    window.removeEventListener('resize', this.resize); document.removeEventListener('visibilitychange', this.onVis);
    this.input.dispose(); this.snd.music?.dispose(); void this.snd.ctx?.close(); this.pipe?.r.dispose();
  }
  private onVis = () => { if (document.hidden && this.hud.s.phase === 'play') this.pause(true); this.snd.suspend(document.hidden || this.hud.s.paused); };
  resize = () => {
    const w = innerWidth, h = innerHeight;
    this.maxDpr = Math.min(devicePixelRatio || 1, Math.sqrt(3.4e6 / Math.max(1, w * h)), 2);
    this.dpr = Math.min(this.dpr, this.maxDpr) || this.maxDpr;
    if (location.hash.includes('qa')) this.dpr = 1;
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

  /* ------------------------------------------------------------------ little helpers */

  set(p: Partial<Hud>) { this.hud.set(p); }
  toast(text: string, sub?: string) { this.set({ toast: { id: ++this.toastId, text, sub } }); }
  card(kick: string, title: string) { this.set({ card: { id: ++this.toastId, kick, title } }); }
  /** The group chat reacts. Rate-limited, or grandma would never stop. */
  say(key: string, force = false) {
    const L = LINES[key]; if (!L || (!force && this.sayT > 0)) return;
    let k = Math.floor(Math.random() * L.length); if (L[k][1] === this.lastSay) k = (k + 1) % L.length;
    const [who, text] = L[k]; this.lastSay = text; this.sayT = 2.4;
    this.set({ chat: [...this.hud.s.chat.slice(-3), { id: ++this.toastId, who, text }] }); this.snd.pop();
  }
  momFace(i: number, d: number) { this.faceI = i; this.faceT = d; }
  private mood() { return this.faceT > 0 ? this.faceI : this.time <= 14 ? 1 : this.fever ? 5 : this.ex.exit || this.rank >= 4 ? 3 : this.call ? 4 : 0; }
  addTime(v: number, why = '', full = false) { if (v > 0 && !full) v = Math.max(1, Math.round(v * thrift(this.floor))); this.time = clamp(this.time + v, 0, this.cap()); this.set({ delta: { id: ++this.toastId, v, why } }); if (v > 0) this.snd.timeUp(); else this.snd.timeDown(); }
  private track(k: Stat, n = 1) { for (const q of this.meta.track(k, n)) { this.wonQ.push(q); this.toast('Xong nhiệm vụ', `${q.text}: +${q.pay} phiếu bé ngoan`); this.snd.level(); } }
  private need() { const [a, b, c] = TUNE.xp, l = this.lvl; return a + b * l + c * l * l; }
  /** Pests get bolder as the clock runs down and as the house gets taller. */
  /** The furthest she can ever fall behind. */
  private cap() { return TUNE.cap + this.meta.perk('gio') * 5; }
  private danger() { return Math.max(inv(45, 0, this.time), inv(3, 14, this.floor)); }
  private reach() { return this.stats.range * this.wp.range * (this.fever ? 1.22 : 1) * (this.size > 1 ? 1.32 : this.size < 1 ? 0.86 : 1); }
  private onBeat() { if (this.kara <= 0 && this.door.mut !== 'kara') return false; const p = this.beatPhase(); return p < 0.24 || p > 0.84; }
  private beatPhase() { const m = this.snd.music; return m && this.hud.s.music > 0 ? m.phase() : (G.uTime.value * 2.1) % 1; }

  /* ------------------------------------------------------------------ menus */

  /** Browsers only allow sound after a click, so every menu button knocks first. */
  wake() { this.snd.start(); this.snd.setVolume(this.hud.s.volume); this.snd.music?.setLevel(this.hud.s.music); if (this.hud.s.phase === 'title') this.snd.music?.set('menu'); }
  menu(m: Menu) { this.wake(); this.snd.ui(); this.set({ menu: m, save: this.meta.s }); }
  buyPerk(id: string) { this.wake(); if (this.meta.buyPerk(id)) this.snd.pick(); else this.snd.timeDown(); this.set({ save: this.meta.s }); }
  gear(k: 'weapon' | 'hat', id: string) { this.wake(); if (this.meta.gear(k, id)) { this.snd.pick(); this.equip(); if (this.hud.s.phase === 'title') { this.hero.prop('broom'); this.flash(0.35, 9); } } else this.snd.timeDown(); this.set({ save: this.meta.s }); }
  private equip() { const s = this.meta.s; this.wp = WEAPONS.find((w) => w.id === s.weapon) ?? WEAPONS[0]; this.hero.main = this.wp.prop; this.hero.hat(s.hat); this.hero.prop('broom'); }

  toTitle() {
    this.seq = null; this.clean(); this.hideMom(); this.meta.deal(); this.door = HOME; this.size = this.hero.rig.size = 1; this.rig.zoom = 1; this.fever = false; this.dark = this.kara = 0; this.stats = baseStats(); this.have = {};
    this.dress('khach'); this.mess.reset(4, TITLE, LAYOUT.khach.bowls); this.mess.shoo(-1, 0.4, 2.6); for (const [x, z, y] of [[-0.42, -0.95, 0.5], [-2.35, -0.55, 0.9], [0.5, -2.1, 0]] as const) { const b = this.mess.spawn('bunny', x, z); if (b) b.yaw = y; } this.ex.reset(); this.floorState(0, 1, -99); this.cat.sit(0); this.equip();
    this.time = 180; this.set({ phase: 'title', menu: 'main', save: this.meta.s, result: null, paused: false, choices: [], have: {}, cap: null, phone: null, card: null, toast: null, chat: [], delta: null, event: null, call: null, boss: null, beat: null, ticket: null, fever: false, exit: false });
    this.snd.music?.set('menu'); titleShot(this);
  }
  private hideMom() { this.mom.root.visible = this.mom.shadow.visible = false; this.room.door.rotation.y = 0; this.room.hall.visible = false; }
  private dress(t: Door['theme']) { this.room.setTheme(t); this.pipe.staticDirty = true; this.pipe.u.uWarm.value = LAYOUT[t].warm; }

  /* ------------------------------------------------------------------ run */

  startRun() {
    this.wake(); this.clean(); this.meta.deal();
    const s = this.meta.s, first = !s.seen, seed = (Math.random() * 1e9) | 0;
    this.rng = new Rng(seed); this.meta.put({ runs: s.runs + 1, seen: true });
    this.stats = baseStats(); this.have = {}; this.equip(); HATS.find((h) => h.id === s.hat)?.apply?.(this.stats); for (const p of PERKS) if (this.meta.perk(p.id)) p.apply?.(this.stats, this.meta.perk(p.id));
    this.time = TUNE.start + this.meta.perk('gio') * 5; this.rage = 0; this.combo = this.comboT = this.maxCombo = 0; this.style = this.rank = this.topRank = 0; this.fever = false; this.xp = 0; this.lvl = 1; this.pickN = this.meta.perk('khen'); this.queue = []; this.rolls = 1 + this.meta.perk('xe');
    this.coins = this.earned = 0; this.spare = 0; this.fill = this.spray = this.wonRun = false; this.wonQ = []; this.n = { cleaned: 0, foes: 0, ults: 0, broken: 0, score: 0 }; this.lastEv = ''; this.reason = 'dirt'; this.fevers = this.bribes = this.feverCd = 0;
    this.floor = 1; this.door = { ...HOME, theme: first ? 'khach' : this.rng.pick(['khach', 'khach', 'ngu', 'nhau', 'net'] as const) };
    this.set({ result: null, choices: [], have: {}, chat: [], won: false, ticket: null, tip: s.runs < 3 });
    this.setup();
    if (first) intro(this); else { this.card('Tầng 1', THEMES[this.door.theme].name); enter(this); }
  }
  private setup() {
    const d = this.door, m = d.mut, seed = this.rng.int(1, 1e9); this.hideMom(); this.clean(); this.dress(d.theme);
    this.mod = messFor(this.floor, d, this.stats.roach * (this.spray ? 0.3 : 1)); this.mess.reset(seed, this.mod, LAYOUT[d.theme].bowls); const b = this.mess.boss();
    this.wave = 1; this.waveN = waves(this.floor); this.helping = this.mess.total - (b ? weigh(b) : 0); this.pending = this.helping * TUNE.wave * (this.waveN - 1); this.startAll = this.mess.total + this.pending; this.cat.sit(this.rng.int(0, PERCH.length - 1));
    this.size = this.hero.rig.size = m === 'titan' ? 1.5 : m === 'tihon' ? 0.62 : 1; this.rig.zoom = m === 'titan' ? 1.1 : m === 'tihon' ? 0.86 : 1;
    this.floorState(m === 'tron' ? 0.5 : 0, m === 'tron' ? 0 : 1, m === 'tron' ? 99 : -99); this.vfx.clear(); this.ufx.reset(); this.ex.reset();
    this.zoneDone = [false, false, false, false]; this.manual = this.wasReady = false; this.evT = this.floor === 1 ? 13 : 9; this.depT = 5; this.gust = this.dark = this.kara = this.stink = this.slow = this.parry = 0; this.call = null; this.shocks = []; this.blades = []; this.later = []; this.pickQ = 0;
    this.cool = 0; this.inv = this.critCd = this.dashCd = this.washT = this.dodgeCd = this.quiet = 0; this.allyT = 3; this.loaT = 1.5; this.combo = 0; this.shield = this.stats.shield + this.spare; this.rage = Math.min(100, Math.max(this.rage, this.meta.perk('no') * 15)); if (this.fill) this.rage = 100; this.fill = this.spray = false;
    this.set({ phase: 'intro', floor: this.floor, door: d, paused: false, stage: 0, zones: [...this.zoneDone], toast: null, cap: null, scan: false, event: null, call: null, delta: null, beat: null, ticket: null, notes: [], doors: [], goods: [] });
    this.sync(); this.track('floor', this.floor);
  }
  beginPlay() {
    this.set({ phase: 'play', phone: null, cap: null }); this.vfx.puffs.scale = 0.5 * Math.min(1, this.size); this.input.clear(); this.skippable = false; this.input.eatTab = true;
    this.hero.step = 0; this.hero.prop('broom'); this.hero.go('idle', 0.2); this.vel.set(0, 0, 0);
    const d = this.door, b = this.mess.boss(); this.snd.music?.set(b ? 'boss' : 'play');
    if (b) { const B = BOSS[b.kind as BossId]; this.toast(B.name, B.sub); this.say(b.kind, true); } else if (d.mut !== 'none') this.toast(MUTS[d.mut].name, MUTS[d.mut].desc); else this.toast(THEMES[d.theme].name, THEMES[d.theme].note);
    if (!b) this.say(this.floor === 1 ? 'start' : 'floor', true);
    if (d.mut === 'kara') this.beatOn(); if (this.pickN) this.pickQ = 0.5;
  }
  private beatOn() { const m = this.snd.music; this.set({ beat: { id: ++this.toastId, bpm: m && this.hud.s.music > 0 ? m.bpm : 126, ph: this.beatPhase() } }); }

  /** Clean enough. Whether to leave now or get greedy is the player's problem. */
  private openExit() {
    this.ex.exit = true; this.room.hall.visible = true; this.snd.door(); this.snd.zone(); this.say('exit', true); this.momFace(3, 3);
    this.vfx.rings.emit({ x: 5.62, y: 0, z: 0.63 }, 2.4, [1, 0.8, 0.25]); this.vfx.words.emit('LÊN LẦU!', { x: 5.2, y: 2.2, z: 0.63 }, { h: 0.5, fill: '#ffd426', life: 1.4 });
    this.toast('Đủ sạch rồi!', 'Chạy ra cửa để lên lầu, hoặc ở lại dọn 100% lấy thưởng');
  }
  private leave(perfect: boolean) {
    if (perfect) { this.addTime(6, 'Không tì vết'); this.coins += 20; this.earned += 20; this.addStyle(60); this.track('perfect'); this.say('perfect', true); }
    this.ex.cashIn(); this.endFever(true); this.n.score += 800 + this.floor * 200; this.call = null; this.dark = this.kara = 0;
    this.sync(); this.input.eatTab = false; this.set({ phase: 'clear', toast: null, event: null, call: null, beat: null, boss: null, tip: false }); this.snd.music?.set('stairs');
    clearShot(this, perfect, () => this.landing());
  }
  /** Pay the door's promise, then either the mid-run ending or the stairs. */
  private landing() {
    const notes: string[] = [], r = this.door.reward, up = timeFor(this.floor + 1);
    notes.push(`${REWARDS[r].ic} Thưởng cửa: ${REWARDS[r].name}`);
    if (r === 'time') this.time += 12; else if (r === 'coin') { this.coins += 35; this.earned += 35; } else if (r === 'pick') this.queue.push(false); else if (r === 'rare') this.queue.push(true); else this.meta.put({ phieu: this.meta.s.phieu + 3 });
    if (this.stats.rug && this.rng.next() < 1 / 3) { this.time = Math.max(5, this.time - 12); notes.push('🙈 Mẹ lật thảm: mất 12 giây'); }
    this.time = Math.min(this.cap(), this.time + up); notes.push(`🪜 Leo lên tầng ${this.floor + 1}: +${up} giây`);
    if (this.floor === TOP && !this.wonRun) {
      this.wonRun = true; this.meta.put({ wins: this.meta.s.wins + 1 }); this.hero.rig.size = 1; this.reason = 'dirt'; this.set({ phase: 'finale' });
      finale(this, true, () => this.stairs(notes, false)); return;
    }
    this.stairs(notes, true);
  }
  private stairs(notes: string[], shot: boolean) {
    const k = (1 + (this.floor - 1) * 0.24) * (1 - this.meta.perk('gia') * 0.1), rest = this.rng.shuffle(GOODS.filter((g) => g.id !== 'cau' && g.id !== 'so')).slice(0, 2);
    const goods = [GOODS[0], GOODS.find((g) => g.id === 'so')!, ...rest].map((g) => ({ ...g, price: Math.max(1, Math.round(g.price * k * (g.id === 'cau' ? 1 + this.bribes * 0.5 : 1))) }));
    this.meta.flush(); this.pickAt = performance.now(); this.set({ phase: 'stairs', cap: null, card: null, scan: false, notes, goods, doors: doorsFor(this.rng, this.floor + 1, this.door.theme), won: this.wonRun && this.floor === TOP, time: Math.ceil(this.time), coins: this.coins, save: this.meta.s, ticket: null, chat: [] });
    this.snd.music?.set('stairs'); if (shot) { this.hero.rig.size = 1; titleShot(this); }
    this.hud.s.doors.forEach((d, i) => window.setTimeout(() => { if (!this.dead) this.room.prime(d.theme); }, 500 + i * 260));
    if (this.queue.length) this.openPick(this.queue.shift()!, 'stairs');
  }
  go(i: number) {
    const d = this.hud.s.doors[i]; if (!d || this.hud.s.phase !== 'stairs' || this.hud.s.ticket || performance.now() - this.pickAt < 500) return;
    this.snd.door(); this.floor++; this.door = d; this.setup(); this.card(`Tầng ${this.floor}`, d.boss ? BOSS[d.boss].name : THEMES[d.theme].name); enter(this);
  }
  buy(i: number) {
    const s = this.hud.s, g = s.goods[i]; if (!g || g.sold || s.phase !== 'stairs' || s.ticket) return;
    if (this.coins < g.price) { this.snd.timeDown(); return; }
    this.coins -= g.price; this.snd.coin(4); this.snd.pick();
    const goods = s.goods.map((x, k) => (k === i ? (x.id === 'so' ? { ...x, price: x.price + 4 } : { ...x, sold: true }) : x));
    this.set({ goods, coins: this.coins });
    if (g.id === 'cau') { this.bribes++; this.addTime(15, 'Cô Sáu ra tay', true); this.set({ time: Math.ceil(this.time) }); } else if (g.id === 'tra') this.fill = true; else if (g.id === 'xe') this.openPick(false, 'stairs'); else if (g.id === 'mua') this.spare++; else if (g.id === 'xit') this.spray = true; else if (g.id === 'loi') { this.lvl++; this.openPick(false, 'stairs'); }
    else { this.track('lotto'); this.set({ ticket: rollLotto(this.rng, ++this.toastId) }); }
  }
  /** Called once the silver has been scratched off. */
  claim() {
    const t = this.hud.s.ticket; if (!t) return;
    if (t.kind === 'coin') { this.coins += t.v; this.earned += t.v; this.snd.coin(9); } else if (t.kind === 'time') this.addTime(t.v, 'Trúng số', true);
    this.set({ ticket: null, coins: this.coins, time: Math.ceil(this.time) }); if (t.kind === 'pick') this.openPick(false, 'stairs');
  }
  /** Bank the run at the landing. */
  retire() { if (this.hud.s.phase === 'stairs') this.showResult(true); }

  private endRun() {
    this.input.eatTab = false; this.endFever(true); this.call = null; this.hero.rig.size = 1; this.rig.zoom = 1; this.snd.music?.set('off'); this.set({ phase: 'finale', tip: false, phone: null, toast: null, event: null, call: null, beat: null, boss: null, delta: null });
    finale(this, false, () => this.showResult(false));
  }
  private showResult(win: boolean) {
    const s = this.meta.s, n = this.n, done = win ? this.floor : this.floor - 1, pct = win ? 100 : Math.floor(this.pct()), top = this.topRank;
    const score = Math.max(0, Math.round(n.score + this.maxCombo * 25 + this.earned * 4 + (this.wonRun ? 3000 : 0) - n.broken * 150)), phieu = 1 + done * 2 + (this.wonRun ? 6 : 0) + Math.floor(top / 2);
    const rank = done < 1 ? 'DÉP' : done < 2 ? 'D' : done < 3 ? 'C' : done < 5 ? 'B' : done < 7 ? 'A' : done < 10 ? 'S' : 'SSS';
    const nick = done >= 8 ? 'Con Nhà Người Ta (Hàng Thật)' : n.broken >= 4 ? 'Kẻ Huỷ Diệt Chén Con Gà' : n.foes >= 45 ? 'Hung Thần Của Loài Gián' : this.maxCombo >= 60 ? 'Tay Chổi Vô Ảnh' : this.earned >= 180 ? 'Triệu Phú Gầm Giường' : n.ults >= 6 ? 'Lò Nộ Di Động' : done < 1 ? 'Thực Tập Sinh Quét Nhà' : 'Ô Sin Có Bằng Cấp';
    const line = win ? 'Mẹ gật đầu. Bữa nay có sườn ram.' : this.reason === 'bowl' ? 'Cái chén con gà đó mẹ mua năm 1998.' : pct >= 80 ? `Còn ${NEED - pct}% nữa thôi. Mẹ tiếc giùm con.` : done >= 4 ? 'Cũng ráng rồi. Nhưng lầu này thì chưa.' : `Còn ${100 - pct}% bừa bộn. Mẹ thấy hết.`;
    const best = score > s.best, high = this.floor > s.floor;
    this.snd.release(); this.snd.music?.set('menu');
    this.meta.put({ phieu: s.phieu + phieu, best: Math.max(s.best, score), floor: Math.max(s.floor, this.floor) });
    this.set({ phase: 'result', cap: null, card: null, scan: false, ticket: null, save: this.meta.s, result: { win, rank, nick, line, floor: this.floor, pct, combo: this.maxCombo, top, ults: n.ults, broken: n.broken, cleaned: n.cleaned, foes: n.foes, coins: this.earned, have: this.have, score, best, high, phieu, quests: this.wonQ } });
  }
  pause(on = !this.hud.s.paused) {
    const p = this.hud.s.phase;
    if (p !== 'play' && p !== 'ult' && p !== 'intro' && p !== 'finale' && on) return;
    this.set({ paused: on }); this.input.clear(); this.snd.suspend(on);
  }
  setReduce(v: boolean) { ls.set('cod.reduce', v ? '1' : '0'); this.set({ reduce: v }); }
  setVolume(v: number) { ls.set('cod.vol', String(v)); this.set({ volume: v }); this.snd.setVolume(v); }
  setMusic(v: number) { ls.set('cod.music', String(v)); this.set({ music: v }); this.snd.music?.setLevel(v); }
  setMono(v: boolean) { G.uMono.value = v ? 1 : 0; this.set({ mono: v }); }

  private onKey(b: Btn | 'any') {
    const s = this.hud.s, i = ['u1', 'u2', 'u3'].indexOf(b);
    if (b === 'pause') { if (s.phase === 'title') this.set({ menu: 'main' }); else if (s.phase !== 'pick' && s.phase !== 'stairs') this.pause(); return; }
    if (b === 'mono') { this.setMono(!s.mono); return; }
    if (s.paused) return;
    if (s.phase === 'pick') { if (i >= 0) this.choose(i); else if (b === 'next') this.reroll(); else if (b === 'drop') this.skipPick(); return; }
    if (s.phase === 'stairs') { if (i >= 0) this.go(i); return; }
    if (s.phase === 'title') { if (s.menu === 'main' && (b === 'ok' || b === 'atk')) this.startRun(); return; }
    if (s.phase === 'result') { if (b === 'ok') this.startRun(); return; }
    if (this.skippable && this.seq && this.seq.t > 0.5) { this.skippable = false; const q = this.seq; this.seq = null; this.vfx.clear(); this.clearInk(); q.done = true; q.onEnd(); return; }
    if (s.phase === 'play') {
      if (i >= 0) { this.manual = true; this.snd.ui(); this.set({ ult: i }); }
      if (b === 'next') { this.manual = true; this.snd.ui(); this.set({ ult: (s.ult + 1) % 3 }); }
    }
  }

  /** Shared entry for every cinematic. */
  begin(dur: number, end: () => void) {
    this.vfx.words.clear(); this.vfx.puffs.scale = 0.44; this.hero.step = 24; this.hero.setAura(0); this.barTo = 0.082; this.input.eatTab = false;
    const s = new Seq(dur, () => { this.clean(); end(); });
    return (this.seq = s);
  }
  /** Reset everything a cinematic may have touched. */
  clean() {
    const { hero: h, pipe, ufx } = this, u = pipe.u;
    this.barTo = 0; this.spdTo = 0; this.darkTo = 0; G.uDark.value = 0; u.uRad.value = 0; u.uFade.value = 0; u.uSat.value = 1.12; u.uSpd.value = 0; u.uSpdC.value.set(0.5, 0.5); u.uSpdCol.value.set(1, 0.98, 0.94);
    pipe.panels = null; u.uPan.value.set(0, 0, 0); ufx.reset(); this.rig.hand = 0.35; this.vfx.puffs.attract = null; this.mess.orbit = null;
    h.show(true); h.step = 0; h.wind.set(0, 0, 0); h.light.set(-0.5, 0.55, 0.68).normalize(); h.board.visible = h.canister.visible = false; h.pos.y = 0; h.prop('broom'); h.setAura(0); h.each((m) => { m.uniforms.uAmb.value.set(1, 1, 1); m.uniforms.uFlash.value = 0; });
  }
  resumePlay() {
    this.skippable = false; this.vfx.puffs.scale = 0.5 * Math.min(1, this.size); this.set({ phase: 'play', card: null }); this.input.clear(); this.input.eatTab = true; this.hero.go('idle', 0.18); this.vel.set(0, 0, 0); this.rig.resume(0.5); this.inv = 0.9;
    const b = this.mess.boss(), w = this.mess.bulk; this.mess.bulk = 0; if (b) { this.vfx.hitFx({ x: b.p.x, y: 0.6, z: b.p.z }, 1.8); this.mess.hurtBunny(b, 8, this.hero.pos); }
    if (w) { this.xp += w * this.stats.xp * 0.8; this.n.score += Math.round(w * 14); this.addStyle(20 + w * 1.2); const p = this.hero.pos; this.ex.drop('coin', p.x, 1.4, p.z, Math.min(24, Math.ceil(w * 0.35)), 1); }
    this.sync();
  }

  floorState(gloss: number, dirt: number, front: number) { const u = this.room.floorMat.uniforms; u.uGloss.value = gloss; u.uDirt.value = dirt; u.uFront.value = front; }

  /* ------------------------------------------------------------------ screen punctuation */

  /** Project a world point to uv for shader-space effects. */
  uv(p: THREE.Vector3): [number, number] { v2.copy(p).project(this.rig.cam); return [clamp(v2.x * 0.5 + 0.5, -0.2, 1.2), clamp(v2.y * 0.5 + 0.5, -0.2, 1.2)]; }
  hitstop(s: number) { this.stop = Math.max(this.stop, s); }
  flash(k = 0.8, d = 9, c: [number, number, number] = [1, 0.98, 0.93]) { if (this.hud.s.reduce) k *= 0.35; this.flashK = k; this.flashD = d; this.pipe.u.uFlash.value.set(...c, k); }
  /** Impact frame: black/white beats (one beat = 1-2 frames at 24 fps) locked to a hitstop. */
  impact(at: THREE.Vector3 | [number, number], o: { b?: [number, number][]; inner?: number; hold?: number } = {}) {
    const c = Array.isArray(at) ? at : this.uv(at), u = this.pipe.u;
    if (this.hud.s.reduce) { this.hitstop(0.12); this.spdTo = 0; u.uSpd.value = 1; u.uSpdC.value.set(...c); u.uSat.value = 0; window.setTimeout(() => { u.uSat.value = 1.12; }, 130); return; }
    const b = o.b ?? [[1, 0.05], [2, 0.05], [1, 0.042]];
    this.imp = { i: 0, t: 0, b }; this.hitstop(b.reduce((s, x) => s + x[1], 0) + (o.hold ?? 0.05));
    G.uInk.value = 1; u.uImp.value = b[0][0]; u.uImpC.value.set(...c); u.uImpIn.value = o.inner ?? 0.3; u.uImpSeed.value = Math.random() * 20 + 1;
  }
  private clearInk() { this.imp = null; G.uInk.value = 0; this.pipe.u.uImp.value = 0; this.stop = 0; }

  /* ------------------------------------------------------------------ rules */

  private pct() { return clamp(100 * (1 - (this.mess.tally().all + this.pending) / this.startAll), 0, 100); }
  /** The house notices you are winning. */
  private nextWave() {
    const est = this.pending / (this.waveN - this.wave); this.wave++; const got = this.mess.rainDown(this.mod, TUNE.wave); this.pending = Math.max(0, this.pending - est); this.startAll += got - est; this.helping = got;
    this.snd.gust(); this.snd.message(); this.rig.shake(0.5); this.addTime(4, `Đợt ${this.wave}/${this.waveN}`); this.toast(`Đợt ${this.wave}/${this.waveN}`, this.rng.pick(BLAME)); this.vfx.words.emit('ÀO ÀO!', { x: this.hero.pos.x, y: 2.5, z: this.hero.pos.z - 1 }, { h: 0.6, fill: '#ffe9b0', life: 0.9 });
  }
  sync() {
    const t = this.mess.tally(), o = this.hud.s, b = this.mess.boss(), hp = b ? Math.max(0, Math.ceil(b.hp)) : 0;
    this.set({
      time: Math.max(0, Math.ceil(this.time)), rage: Math.floor(this.rage), pct: Math.floor(clamp(100 * (1 - (t.all + this.pending) / this.startAll), 0, 100)), wave: this.wave, waveN: this.waveN, left: o.left[0] === t.nL && o.left[1] === t.nS && o.left[2] === t.nD ? o.left : [t.nL, t.nS, t.nD], combo: this.combo, ready: this.rage >= 100, cool: this.cool > 0,
      coins: this.coins, xp: Math.floor(Math.min(1, this.xp / this.need()) * 40) / 40, lvl: this.lvl, rank: this.rank, fever: this.fever, style: Math.round((this.fever ? (this.style - 600) / 100 : (this.style % 100) / 100) * 20) / 20, shield: this.shield, exit: this.ex.exit, mom: this.mood(), have: this.have,
      boss: b ? (o.boss && o.boss.hp === hp && o.boss.id === b.kind ? o.boss : { id: b.kind as BossId, hp, max: b.max }) : null,
    });
    return t;
  }
  gain(x: number) { if (this.cool > 0) x *= TUNE.cool[1]; this.rage = clamp(this.rage + (x * this.stats.rage) / (1 + (this.floor - 1) * TUNE.rage), 0, 100); }

  /** Style: variety and nerve push it up, standing around drags it down. At the top you become somebody else's perfect child. */
  addStyle(v: number) {
    if (v < 0) { if (!this.fever) this.style = Math.max(0, this.style + v); return; }
    if (this.fever) { this.style = Math.min(700, this.style + v * 0.11); return; }
    this.calmT = 1.7; this.style = Math.min(600, this.style + v / ((1 + this.rank * 0.32) * (1 + this.fevers * TUNE.fever)));
  }
  private styleTick(dt: number) {
    if (this.fever) { this.style -= dt * 11.5; if (this.style <= 600) this.endFever(); }
    else { this.calmT -= dt; if (this.calmT <= 0) this.style = Math.max(0, this.style - dt * (8 + this.rank * 6) * this.stats.calm); this.feverCd -= dt; if (this.style >= 600 && this.feverCd <= 0) this.startFever(); }
    const r = this.fever ? 6 : Math.min(5, Math.floor(this.style / 100));
    if (r > this.rank) { this.snd.rank(r); if (r >= 3 && r < 6) this.say('rank'); } if (r !== this.rank && this.snd.music) this.snd.music.heat = r >= 4 ? 3 : r >= 2 ? 2 : r; this.rank = r; this.topRank = Math.max(this.topRank, r);
  }
  private startFever() {
    const h = this.hero.pos; this.fevers++; this.fever = true; this.style = 700; this.rank = this.topRank = 6; this.snd.fever(); this.snd.music?.set('fever'); this.track('rank', 6); this.say('top', true);
    this.impact(v1.set(h.x, 1, h.z).clone(), { b: [[2, 0.05], [1, 0.05], [2, 0.045]], inner: 0.16, hold: 0.05 }); this.flash(0.8, 5, [1, 0.9, 0.45]); this.rig.shake(1);
    this.vfx.words.emit('CON NHÀ NGƯỜI TA!', { x: h.x, y: 2.4, z: h.z }, { h: 0.42, fill: '#fff07a', life: 1.7, vy: 0.1, roll: -0.05 }); this.shocks.push({ p: h.clone(), t: 0.12, r: 3, dmg: 3, col: [1.3, 1, 0.3] });
  }
  private endFever(quiet = false) { if (!this.fever) return; this.fever = false; this.feverCd = 16; this.style = 280; this.rank = 2; this.snd.music?.set(this.mess.boss() ? 'boss' : 'play'); if (!quiet) this.toast('Hết ngoan rồi', 'Trở lại làm con mình'); }

  private credit(c: Cleaned) {
    const st = this.stats, foe = !!c.foe, boss = foe && c.foe !== 'bunny' && !!c.big;
    this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.n.cleaned++; this.quiet = 0; this.snd.sing(this.fever); if (this.combo === 25 || this.combo === 60) this.say('combo'); this.track('combo', this.combo); this.track('clean');
    this.gain((c.cat === 'dish' ? 1.3 : c.w * 1.75) * (1 + Math.min(this.combo, 30) * 0.012)); this.xp += c.w * st.xp * (1 + this.rank * 0.07); this.n.score += Math.round(c.w * (10 + this.rank * 5));
    this.addStyle((c.cat === 'dish' ? 3 : foe ? (c.big ? 60 : 14) : c.cat === 'stain' ? 9 : 6.5) * (this.passive ? 0.3 : 1));
    const m = this.door.mut, k = st.coin * (this.fever ? 2 : 1) * (m === 'lixi' ? 3 : m === 'toi' || this.dark > 0 ? 2 : 1), f = (foe ? 0.62 : c.cat === 'dish' ? 0.1 : 0.24) * k, n = Math.floor(f) + (Math.random() < f % 1 ? 1 : 0);
    if (n) this.ex.drop('coin', c.p.x, c.p.y, c.p.z, n, 2);
    if (foe) {
      this.n.foes++; this.track('foe'); if (c.foe === 'roach') { this.track('roach'); if (Math.random() < 0.16) this.say('splat'); }
      if (c.stole) this.addTime(3, 'Đòi lại máu'); if (Math.random() < 0.035) this.ex.drop('clock', c.p.x, 0.3, c.p.z); else if (Math.random() < 0.03) this.ex.drop('tea', c.p.x, 0.3, c.p.z);
      if (st.phao && !c.big) this.shocks.push({ p: c.p.clone().setY(0), t: 0.07, r: 0.95 + st.phao * 0.3, dmg: 1, col: [1.4, 0.6, 0.25], fire: true });
    }
    if (boss) {
      this.addTime(8, 'Hạ trùm'); this.gain(30); this.track('boss'); this.n.score += 1500; this.slow = 1.1; this.snd.boom(); this.rig.shake(1.4); this.impact(c.p.clone().setY(0.6), { b: [[2, 0.06], [1, 0.055], [2, 0.05]], inner: 0.2, hold: 0.08 }); this.flash(0.8, 5);
      this.ex.drop('bill', c.p.x, 0.6, c.p.z, 7, 5); this.ex.drop('lixi', c.p.x, 0.8, c.p.z, 1, 20); this.toast(BOSS[c.foe as BossId].down, 'Lì xì rơi đầy sàn'); this.say('down', true); this.momFace(5, 3); this.snd.music?.set(this.fever ? 'fever' : 'play');
    } else if (c.big) { this.addTime(3, 'Hạ trùm bụi'); this.gain(12); this.ex.drop('coin', c.p.x, 0.5, c.p.z, 4, 2); }
    if (c.kind === 'shirt' && st.fold) this.shocks.push({ p: c.p.clone(), t: 0.06, r: 2.05, dmg: 1, col: [0.5, 0.95, 0.85] });
  }
  loot(k: DropK, val: number, quiet = false) {
    const h = this.hero.pos;
    if (k === 'clock') { this.addTime(2, 'Nhặt đồng hồ'); return; }
    if (k === 'tea') { this.gain(24); this.snd.drop(); this.vfx.words.emit('+NỘ', { x: h.x, y: 1.9, z: h.z }, { h: 0.34, fill: '#ffb03a' }); return; }
    this.coins += val; this.earned += val; this.track('coin', val); if (quiet) return;
    this.coinK = this.coinT > 0 ? this.coinK + 1 : 0; this.coinT = 0.7; this.snd.coin(this.coinK); if (k === 'lixi') { this.snd.ding(); this.vfx.words.emit(`+${val}K`, { x: h.x, y: 1.9, z: h.z }, { h: 0.44, fill: '#ffd426' }); }
  }
  unbox(p: THREE.Vector3) {
    const r = this.rng.next(); this.snd.pick(); this.snd.ding(); this.vfx.puffs.emit(p, { n: 10, size: 0.24, spread: 0.3, vel: 2.4, pal: PAL.gold }); this.rig.shake(0.3); this.addStyle(20);
    if (r < 0.36) { this.ex.drop('bill', p.x, 0.5, p.z, 5, 5); this.toast('Hàng của ba', 'Tiền giấu trong hộp dụng cụ'); } else if (r < 0.52) { this.ex.drop('lixi', p.x, 0.6, p.z, 2, 15); this.toast('Quà của bà ngoại', 'Lì xì sớm'); }
    else if (r < 0.68) { this.ex.drop('clock', p.x, 0.5, p.z, 2); this.toast('Đồng hồ báo thức', 'Đặt mua lúc 2 giờ sáng'); } else if (r < 0.8) { this.pickN++; this.pickQ ||= 0.4; this.toast('Sách dạy làm người', 'Một bản năng miễn phí'); }
    else { for (let i = 0; i < 4; i++) this.mess.spawn('roach', p.x - 0.3 + i * 0.2, p.z); this.snd.wings(1); this.hero.setFace('panic'); this.toast('BỊ BOM HÀNG', 'Bên trong là gián giống'); this.say('roach', true); this.momFace(2, 2); }
  }
  private paw(x: number, z: number) {
    if (this.hud.s.phase !== 'play') return;
    if (!this.stats.ally) { this.mess.stain(x, z, 0.15, 4); return; }
    for (const b of [...this.mess.bunnies]) if (Math.hypot(b.p.x - x, b.p.z - z) < 1.5) { this.vfx.words.emit('NGOẠM!', { x: b.p.x, y: 0.6, z: b.p.z }, { h: 0.34, fill: '#ffb03a' }); if (this.have.e_meo) this.ex.drop('coin', b.p.x, 0.3, b.p.z, 2, 2); this.mess.hurtBunny(b, 2, v1.set(x, 0, z)); }
  }

  /* ---------- getting hit, or very nearly ---------- */
  private bump(b: Critter) {
    const h = this.hero, attack = (b.kind === 'roach' && b.mode === 2) || (b.kind === 'robo' && b.mode === 2);
    if (this.inv > 0 || h.act === 'hurt' || this.fever) return;
    if (h.act === 'dash') { if (attack) this.perfect(); return; }
    if (h.act === 'atk' && this.struck && h.t < ATTACKS[h.combo].cancel) return;
    this.hurt(b.p, CK[b.kind].sec * (b.kind === 'bunny' && b.big ? 1.5 : 1), b.big);
  }
  hurt(p: P2, sec: number, big = false, word = 'ÁCH!') {
    const h = this.hero; if (this.inv > 0 || this.fever || this.hud.s.phase !== 'play') return;
    if (this.shield > 0) { this.shield--; if (this.spare > 0) this.spare--; this.inv = 1.2; this.snd.gloveSnap(); this.rig.shake(0.4); this.vfx.words.emit('RÁCH ÁO MƯA!', { x: h.pos.x, y: 1.95, z: h.pos.z }, { h: 0.38, fill: '#9fe8ff' }); this.vfx.rings.emit(h.pos, 1.4, [0.6, 1, 1.2]); return; }
    const a = Math.atan2(h.pos.x - p.x, h.pos.z - p.z);
    h.yaw = a + Math.PI; h.go('hurt', 0.05); h.prop('broom'); h.setFace('sweat'); this.vel.set(Math.sin(a) * 5, 0, Math.cos(a) * 5); this.inv = 1.3; this.combo = 0; this.snd.hushTune(); this.rage = Math.max(0, this.rage - (big ? 10 : 6)); this.addStyle(-85); this.addTime(-Math.round(sec), 'La oai oái'); if (Math.random() < 0.6) this.say('hurt');
    this.snd.hit(0.7); this.snd.poof(0.7); this.hitstop(0.06); this.rig.shake(big ? 0.9 : 0.5);
    this.vfx.words.emit(word, { x: h.pos.x, y: 1.95, z: h.pos.z }, { h: 0.42, fill: '#c9b8ff' }); v1.set(p.x, 0.3, p.z); this.vfx.puffs.emit(v1, { n: 5, size: 0.17, pal: PAL.soot, life: 0.5 });
  }
  /** Something heavy lands. Used by bosses and by footwear. */
  stomp(x: number, z: number, r: number, sec: number, word: string) {
    const h = this.hero; this.vfx.rings.emit({ x, y: 0, z }, r * 1.4, [1.1, 0.5, 0.35]); this.vfx.puffs.emit({ x, y: 0.05, z }, { n: 9, size: 0.26, spread: r * 0.5, vel: 2.6, up: 0.5, life: 0.6 }); this.snd.smash(); this.rig.shake(0.55);
    if (Math.hypot(h.pos.x - x, h.pos.z - z) < r + 0.12) { if (h.act === 'dash') this.perfect(); else this.hurt({ x, z }, sec, true, word); }
  }
  /** Dodged on the last frame: time itself is impressed. */
  perfect() {
    if (this.dodgeCd > 0) return; const h = this.hero.pos; this.dodgeCd = 0.9; this.slow = 0.55; this.inv = Math.max(this.inv, 0.7); this.gain(14); this.addStyle(48); this.addTime(1, 'Né sát nút'); this.track('dodge'); this.snd.dodge();
    this.vfx.words.emit('NÉ!', { x: h.x, y: 2.1, z: h.z }, { h: 0.6, fill: '#7fe0ff', life: 0.6 }); this.vfx.rings.emit(h, 1.8, [0.5, 1, 1.3]);
  }
  parried(p: THREE.Vector3) {
    this.parry = 0; this.inv = Math.max(this.inv, 0.6); this.gain(18); this.addStyle(75); this.addTime(2, 'Đỡ dép'); this.track('parry'); this.snd.parry(); this.say('parry', true); this.momFace(2, 2); this.rig.shake(1);
    this.impact(p.clone(), { b: [[2, 0.05], [1, 0.05]], inner: 0.18, hold: 0.06 }); this.vfx.words.emit('ĐỠ DÉP!', { x: p.x, y: p.y + 0.7, z: p.z }, { h: 0.66, fill: '#ffd426', life: 0.8 }); this.vfx.hitFx(p, 1.8);
  }
  /** Rooster bowls: the one thing in this flat you must not hit. */
  private risk(r: number, half: number) {
    if (this.fever) return false;
    for (const b of this.mess.threaten(this.hero.pos, this.hero.yaw, r, half)) {
      this.mess.smashBowl(b); this.n.broken++; this.rig.shake(0.6); this.hitstop(0.08); this.hero.setFace('panic'); this.momFace(2, 2.5); this.say('smash', true);
      if (this.stats.cursed) { this.reason = 'bowl'; this.time = Math.max(this.time, 0.01); this.toast('Vỡ chén rồi', 'Dép tổ ong đã thức tỉnh'); this.endRun(); return true; }
      this.rage = Math.max(0, this.rage - 10); this.addStyle(-50); this.addTime(-2, 'Vỡ chén con gà');
    }
    return false;
  }

  /* ---------- mum calls ---------- */
  ring() { this.call = 'ring'; this.callT = 1.7; this.callG = 0; this.snd.phone(); this.momFace(4, 1.7); this.set({ call: { id: ++this.toastId, s: 'ring' }, event: null }); }
  /** A few seconds of incoming footwear, half of it aimed at where you are about to be. */
  barrage(n: number) {
    this.momFace(4, n * 0.5);
    for (let i = 0; i < n; i++) this.later.push({ t: i * 0.48, f: () => { const h = this.hero.pos, k = i % 2; if (this.floor >= 3 && i % 3 === 2) this.ex.snipe(); else this.ex.rain(clamp(h.x + this.vel.x * 0.5 * (1 - k) + rand(-1.6, 1.6) * k, -4.4, 5.4), clamp(h.z + this.vel.z * 0.5 * (1 - k) + rand(-1.4, 1.4) * k, -2.8, 3)); } });
  }
  private phone(dt: number) {
    if (!this.call) return; this.callT -= dt; const h = this.hero;
    if (this.call === 'ring') { if (this.callT <= 0) { this.call = 'watch'; this.callT = 2.4; this.snd.scan(); this.set({ call: { id: this.toastId, s: 'watch' } }); } return; }
    if (this.call === 'watch') {
      if (this.callT < 2.15 && (h.speed > 1 || h.act === 'atk' || h.act === 'dash' || h.act === 'wash')) this.callG += dt;
      if (this.callG > 0.14) { this.call = 'bad'; this.callT = 1.3; this.snd.alarm(); this.addTime(-5, 'Bị bắt quả tang'); this.addStyle(-60); this.momFace(1, 3); this.say('callbad', true); this.rig.shake(0.7); this.set({ call: { id: this.toastId, s: 'bad' } }); this.later.push({ t: 0.5, f: () => this.ex.snipe() }); }
      else if (this.callT <= 0) { this.call = 'ok'; this.callT = 1.2; this.snd.zone(); this.addTime(5, 'Diễn xuất đỉnh cao'); this.gain(25); this.addStyle(35); this.momFace(3, 3); this.say('callok', true); this.track('call'); this.set({ call: { id: this.toastId, s: 'ok' } }); }
      return;
    }
    if (this.callT <= 0) { this.call = null; this.set({ call: null }); }
  }

  /* ---------- swinging ---------- */
  private attack(m: { x: number; y: number; l: number }) {
    const h = this.hero, st = this.stats, left = this.hud.s.left[2];
    if (left > 0 && Math.abs(h.pos.x - SINK.x) < 1.35 && h.pos.z < -2.5) {
      if (h.act !== 'wash') { h.go('wash', 0.06); h.prop('sponge'); this.washT = 0.05; }
      h.yaw = dampAng(h.yaw, Math.PI, 30, 0.05); h.t = Math.min(h.t, 0.05); this.hold = 0.26;
      return;
    }
    const next = h.act === 'atk' ? (h.combo + 1) % 3 : this.chainT > 0 ? (this.chain + 1) % 3 : 0;
    let yaw = m.l > 0.12 ? Math.atan2(m.x, m.y) : h.yaw;
    const t = this.mess.target(h.pos, yaw, 2.6 * Math.min(1.35, this.reach()));
    if (t) yaw = Math.atan2(t.x - h.pos.x, t.z - h.pos.z);
    h.yaw = yaw; h.combo = this.chain = next; h.rate = this.wp.spd * st.atk * (this.fever ? 1.35 : 1); h.go('atk', 0.045); h.prop('broom');
    const A = ATTACKS[next], d = t ? t.distanceTo(h.pos) : 9;
    this.lunge = ((t ? clamp(d - 0.7 * this.size, 0, A.lunge) : A.lunge * 0.55) / 0.13) * h.rate; this.struck = this.arced = false; this.chainT = 0.75;
    this.snd.sweep(next); h.setFace(this.fever ? 'glow' : next === 2 ? 'shout' : 'rage');
  }
  private arc(i: number) {
    const h = this.hero, r = this.reach(), c = this.fever ? ([1.3, 1.1, 0.35] as [number, number, number]) : this.wp.col, y = this.size;
    v1.set(h.pos.x, (i === 2 ? 0.62 : 0.72) * y, h.pos.z);
    if (i === 0) { q1.setFromEuler(new THREE.Euler(0.12, h.yaw, 0.1, 'YXZ')); this.vfx.arcs.emit(v1, q1, -2.4, 2.0, 0.55 * r, 1.62 * r, c, 0.3); }
    else if (i === 1) { q1.setFromEuler(new THREE.Euler(-0.14, h.yaw, 0.26, 'YXZ')); this.vfx.arcs.emit(v1, q1, 2.3, -2.0, 0.55 * r, 1.62 * r, c, 0.3); }
    else { q1.setFromEuler(new THREE.Euler(0, h.yaw, Math.PI / 2, 'YXZ')); this.vfx.arcs.emit(v1, q1, 2.7, -0.35, 0.6, 1.7 * r, [c[0] * 1.1, c[1] * 0.78, c[2] * 0.7], 0.34); }
  }
  private strike(i: number) {
    const h = this.hero, st = this.stats, W = this.wp, heavy = i === 2, R = this.reach(), f = (heavy ? 0.62 : 0.12) * this.size, sx = Math.sin(h.yaw), cz = Math.cos(h.yaw);
    const beat = this.onBeat(), crit = beat || Math.random() < st.luck, dmg = ((heavy ? 2 : 1) * W.dmg + st.dmg + (this.fever ? 1 : 0)) * (crit ? 2 : 1); this.parry = 0.19;
    v1.set(h.pos.x + sx * f, 0, h.pos.z + cz * f);
    const { hits, boss, foes } = this.mess.strike(v1, h.yaw, (heavy ? 1.5 : 1.55) * R, heavy ? 3.2 : 1.85 * W.arc, dmg, W.scrub * (heavy ? 1 : 0.55), W.id === 'chao' ? 1.9 : 1), n = hits.length;
    if (this.risk((heavy ? 1.2 : 0.98) * Math.max(1, this.size), 1.5)) return;
    const tip = new THREE.Vector3(h.pos.x + sx * (heavy ? 1.05 : 0.95) * this.size, 0.1, h.pos.z + cz * (heavy ? 1.05 : 0.95) * this.size);
    if (heavy) { this.vfx.rings.emit(tip, 1.9 * R); this.vfx.puffs.emit(tip, { n: 9, size: 0.25, spread: 0.45, vel: 2.9, up: 0.5, life: 0.62 }); this.snd.smash(); this.rig.shake(0.55); }
    else this.vfx.puffs.emit(tip, { n: n ? 5 : 3, size: 0.15, spread: 0.3, vel: 1.4, up: 0.5, life: 0.45, dir: { x: sx * 2, y: 0, z: cz * 2 } });
    const bl = this.have.e_choi ? (heavy ? 5 : 1) : heavy ? st.blade : 0;
    for (let k = 0; k < bl; k++) { const a = h.yaw + (k - (bl - 1) / 2) * 0.42; this.blades.push({ p: tip.clone(), d: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), yaw: a, t: 0, a: 0 }); }
    if (W.id === 'dep') for (const a of heavy ? [-0.35, 0, 0.35] : [0]) this.ex.hurl(h.pos, h.yaw + a, 3.5 * R);
    if (W.id === 'chao') { this.snd.pan(heavy ? 1.2 : 0.6); if (heavy) { this.vfx.rings.emit(tip, 3 * R, [1.3, 0.5, 0.3]); this.mess.strike(tip, 0, 2.2 * R, 4, 1, 0.6, 1.6); } }
    if (n) {
      this.snd.hit(Math.min(1.15, 0.6 + n * 0.1)); this.hitstop(heavy ? 0.085 : Math.min(0.075, 0.04 + n * 0.007)); this.rig.shake(0.24 + Math.min(0.34, n * 0.05)); this.rig.punch(heavy ? -2.6 : -1.1);
      hits.slice(0, 4).forEach((p) => { p.y = 0.25; this.vfx.hitFx(p, heavy ? 1.2 : 0.9); }); if (n >= 4) this.addStyle(n * 3);
      const p = hits[0], jolt = st.chain + W.chain;
      if (crit && foes) { this.vfx.words.emit(beat ? 'ĐÚNG NHỊP!' : 'CHÍ MẠNG!', { x: p.x, y: 1.3, z: p.z }, { h: 0.44, fill: beat ? '#ff8fd0' : '#ff5a4a', life: 0.55 }); this.addStyle(9); this.ex.drop('coin', p.x, 0.4, p.z, 1, 2); if (beat) this.snd.bass(0.6); } else if (heavy || n >= 4) this.vfx.words.emit(heavy ? W.word : 'XOẸT!', { x: p.x, y: 1.15, z: p.z }, { h: heavy ? 0.62 : 0.5, fill: heavy ? '#ffd426' : '#ffffff', life: 0.55 });
      if (jolt) this.jolt(v2.set(p.x, 0.5, p.z).clone(), jolt, 2.7);
    }
    if (heavy && this.have.e_set) { for (const b of [...this.mess.bunnies].slice(0, 12)) { const q = new THREE.Vector3(b.p.x, b.p.y + 0.3, b.p.z); this.ex.bolt(new THREE.Vector3(q.x + rand(-0.5, 0.5), 2.8, q.z + rand(-0.5, 0.5)), q, 0.04); this.vfx.hitFx(q, 0.8); this.mess.hurtBunny(b, 2, tip, 0.4); } if (this.mess.bunnies.length) this.snd.zap(); }
    if ((boss || (heavy && (n >= 5 || (st.crit && n > 0)))) && this.critCd <= 0) {
      this.critCd = 6; const p = boss ?? tip; p.y = 0.5;
      this.impact(p, { b: [[2, 0.045], [1, 0.045]], inner: 0.2, hold: 0.04 }); this.snd.impact(0.7); this.rig.shake(0.95); if (st.crit) { this.gain(6); this.shocks.push({ p: tip.clone(), t: 0.02, r: 2.05, dmg: 2, col: [1.3, 0.9, 0.3] }); }
    }
  }
  private jolt(from: THREE.Vector3, n: number, r: number) { let p = from; const pts = this.mess.zap(from, n, r); for (const q of pts) { this.ex.bolt(p, q); this.ex.spark(q); p = q; } if (pts.length) this.snd.zap(); }
  private dash(m: { x: number; y: number; l: number }) {
    const h = this.hero, st = this.stats, yaw = m.l > 0.12 ? Math.atan2(m.x, m.y) : h.yaw, k = Math.sqrt(st.dash * (this.door.mut === 'tron' ? 1.35 : 1) * (this.wp.id === 'lau' ? 1.12 : 1));
    h.yaw = yaw; h.go('dash', 0.07); h.prop('rag'); h.setFace('fight'); this.dashD = 0.36 * k; this.dashCd = this.dashD + 0.24 * st.dashCd;
    this.dashV.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(11.5 * k); this.snd.dash(); this.rig.punch(3);
    v1.copy(h.pos); this.vfx.puffs.emit(v1, { n: 6, size: 0.19, vel: 1.2, up: 0.4, life: 0.45, dir: { x: -Math.sin(yaw) * 2.4, y: 0, z: -Math.cos(yaw) * 2.4 } });
    if (st.bom) { const nuke = st.bom >= 6; for (let i = 0; i < (nuke ? 1 : st.bom); i++) this.later.push({ t: 0.02 + i * 0.12, f: () => this.ex.mine(h.pos.x, h.pos.z, nuke ? 3 : 1.15) }); }
  }

  private event() {
    const T = this.door.theme, pool = EVENTS.filter((e) => e.min <= this.floor && e.id !== this.lastEv && (!e.ok || e.ok(this))), w = (id: string, k: number) => k * ((T === 'nhau' && id === 'kara') || (T === 'net' && id === 'roach') || (T === 'kho' && id === 'dark') ? 2.2 : 1);
    let q = this.rng.next() * pool.reduce((s, e) => s + w(e.id, e.w), 0), e = pool[0]; for (const x of pool) { q -= w(x.id, x.w); if (q <= 0) { e = x; break; } }
    if (!e) return; this.lastEv = e.id; if (e.id !== 'call') this.set({ event: { id: ++this.toastId, name: e.name, sub: e.sub, ic: e.ic } }); e.run(this); if (e.say) this.say(e.say, true); if (e.id === 'kara') this.beatOn();
  }
  catRun() {
    const a = this.cat.at; let b = a; while (b === a) b = this.rng.int(0, PERCH.length - 1);
    const N = LAYOUT[this.room.theme].via, x0 = PERCH[a][0], x1 = PERCH[b][0];
    let via = N.filter(([x]) => x > Math.min(x0, x1) && x < Math.max(x0, x1)); if (x1 < x0) via = via.reverse(); if (!via.length) via = [N[x0 < 0 ? 0 : 3]];
    this.cat.runTo(b, via); this.vfx.words.emit('MEOOO!', { x: this.cat.pos.x, y: this.cat.pos.y + 0.8, z: this.cat.pos.z }, { h: 0.42, fill: '#ffb03a' });
  }
  private second(s: number) {
    const st = s <= 8 ? 4 : s <= 22 ? 3 : s <= 40 ? 2 : s <= 65 ? 1 : 0, was = this.hud.s.stage;
    if (st !== was) { this.set({ stage: st }); if (st > was) { this.say(`st${st}`, true); if (st === 4) this.snd.keys(0.14); } }
    if (s === 10) this.snd.rooster(); if (s <= 25) this.snd.tick(inv(25, 0, s)); if (s <= 13) this.snd.heart(inv(16, 0, s)); if (s <= 32 && s > 8 && s % 3 === 0) this.snd.momStep(inv(36, 8, s) * 0.45);
  }

  /** Zones, stairs, and the end of the clock. */
  private progress() {
    const t = this.sync(), boss = this.mess.boss();
    if (!this.ex.exit) for (let z = 0; z < 4; z++) if (!this.zoneDone[z] && t.zones[z] / this.mess.zoneTotal[z] <= 0.27) {
      this.zoneDone[z] = true; this.set({ zones: [...this.zoneDone] }); this.addTime(Math.round(this.stats.zoneT), `${['Góc trong', 'Góc giữa', 'Góc bếp', 'Góc cửa'][z]} sạch`); this.xp += 5 * this.stats.xp; this.gain(10); this.addStyle(24); this.snd.zone(); if (z % 2) this.say('zone');
    }
    if (this.wave < this.waveN && t.all - (boss ? weigh(boss) : 0) <= this.helping * 0.34) this.nextWave();
    else if (!boss && t.all <= 0.001) { this.leave(true); return; }
    if (!boss && !this.ex.exit && 100 * (1 - (t.all + this.pending) / this.startAll) >= NEED) this.openExit();
    if (this.ex.exit && Math.hypot(this.hero.pos.x - 5.62, this.hero.pos.z - 0.63) < 0.8) { this.leave(false); return; }
    if (this.xp >= this.need()) { this.xp -= this.need(); this.lvl++; this.pickN++; this.snd.level(); this.pickQ ||= 0.42; this.vfx.rings.emit(this.hero.pos, 1.7, [0.6, 1.2, 0.7]); if (this.lvl % 3 === 0) this.say('level'); }
    if (this.time <= 0) { this.time = 0; this.sync(); this.endRun(); }
  }
  private openPick(rare = false, back: Phase = 'play') {
    const c = draw(new Rng((this.rng.next() * 1e9) | 0), this.have, 3, rare); if (!c.length) { this.coins += 25; this.earned += 25; this.snd.coin(6); this.set({ coins: this.coins }); return; }
    this.back = back; this.pickAt = performance.now(); this.input.eatTab = false; this.set({ phase: 'pick', choices: c, rare, rolls: this.rolls });
  }
  reroll() { const s = this.hud.s; if (s.phase !== 'pick' || this.rolls <= 0) return; this.rolls--; this.snd.sweep(1); this.set({ rolls: this.rolls, choices: draw(new Rng((this.rng.next() * 1e9) | 0), this.have, 3, s.rare) }); }
  skipPick() { if (this.hud.s.phase !== 'pick' || performance.now() - this.pickAt < 420) return; this.coins += 12; this.earned += 12; this.snd.coin(6); this.closePick(); }
  private closePick() {
    this.input.clear(); this.set({ phase: this.back, choices: [], have: this.have, coins: this.coins, time: Math.ceil(this.time) });
    if (this.back === 'play') { this.input.eatTab = true; this.inv = Math.max(this.inv, 0.7); this.flash(0.5, 8); if (this.pickN > 0) this.pickQ = 0.3; } else if (this.queue.length) this.openPick(this.queue.shift()!, this.back);
  }
  choose(i: number) {
    const u = this.hud.s.choices[i]; if (!u || this.hud.s.phase !== 'pick' || performance.now() - this.pickAt < 420) return;
    const lv = (this.have[u.id] ?? 0) + 1; this.snd.pick(); u.apply?.(this.stats, lv); if (u.time) this.addTime(u.time, u.name, true); if (u.coins) { this.coins += u.coins; this.earned += u.coins; }
    if (u.id === 'mua') this.shield++;
    if (u.hide) { let n = u.hide; for (const it of [...this.mess.items]) if (n > 0 && it.st === 'idle') { n--; const p = it.p.clone(); this.vfx.puffs.emit(p, { n: 2, size: 0.12, life: 0.35 }); it.st = 'fly'; it.a.copy(p); it.t = 0; it.T = 0.5; it.dir.set(0, 0.5, 0); } this.room.rug.scale.y = 7; }
    const el = (h: Have) => Object.keys(h).filter((q) => UP(q).el === u.el).length, was = el(this.have); this.have = { ...this.have, [u.id]: lv };
    if (u.evo) { this.snd.fever(); this.track('evo'); this.say('evo', true); if (!this.meta.s.evo.includes(u.id)) this.meta.put({ evo: [...this.meta.s.evo, u.id] }); this.toast('HỢP THỂ!', u.name); }
    else if (was < 3 && el(this.have) >= 3) this.toast('Cộng hưởng', `Sau khi tung, ${ULTS.find((q) => q.el === u.el)!.name} hoàn lại 25 Nộ`);
    this.closePick();
  }
  private resonates(e: Elem) { return Object.keys(this.have).filter((q) => UP(q).el === e).length >= 3; }

  fire(i = this.hud.s.ult) {
    const seen = this.meta.s.ults.includes(i); this.n.ults++; this.track('ult'); this.rage = Math.min(60, (this.resonates(ULTS[i].el) ? 25 : 0) + this.stats.keep); this.cool = TUNE.cool[0]; this.manual = false; this.wasReady = false; this.combo += 5; this.comboT = 3; this.quick = seen;
    this.set({ phase: 'ult', phone: null, toast: null, event: null, tip: false }); this.sync(); this.say('ult', true); this.momFace(2, 4);
    this.card(ULTS[i].kick, ULTS[i].name); this.hero.rig.size = 1;
    [vacuumUlt, floodUlt, plateUlt][i](this); this.skippable = seen; if (!seen) this.meta.put({ ults: [...this.meta.s.ults, i] });
  }

  /* ------------------------------------------------------------------ play */

  private play(dt: number) {
    const { hero: h, input: I, stats: st, mess, ex } = this, mut = this.door.mut, watch = this.call === 'watch', s0 = Math.ceil(this.time);
    this.time -= dt * (watch ? 0 : (this.fever ? 0.5 : 1) * (mut === 'nhanh' ? 1.3 : 1) * pace(this.floor)); const s1 = Math.ceil(this.time); if (s1 !== s0 && s1 >= 0) this.second(s1);
    const danger = this.danger(); h.rig.size = this.size;
    this.comboT -= dt; if (this.comboT <= 0 && this.combo) { this.combo = 0; this.snd.hushTune(); }
    this.chainT -= dt; this.dashCd -= dt; this.inv -= dt; this.critCd -= dt; this.hold -= dt; this.dodgeCd -= dt; this.coinT -= dt; this.parry = Math.max(0, this.parry - dt); this.gust = Math.max(0, this.gust - dt); this.stink = Math.max(0, this.stink - dt); this.dark = Math.max(0, this.dark - dt); this.cool = Math.max(0, this.cool - dt);
    if (this.kara > 0) { this.kara -= dt; if (this.kara <= 0) this.set({ beat: null }); }
    this.quiet += dt; if (this.quiet > 7 && !watch) { this.quiet = 1; this.say('idle'); }
    this.gain(dt * (0.4 + danger)); this.styleTick(dt); this.phone(dt);
    for (let i = this.later.length - 1; i >= 0; i--) { const q = this.later[i]; q.t -= dt; if (q.t <= 0) { this.later.splice(i, 1); q.f(); } }

    const m = I.move(), moving = m.l > 0.12;
    if (h.act === 'hurt' && h.t > 0.4) h.go(moving ? 'run' : 'idle', 0.12);
    if (h.act === 'dash') {
      const k = clamp(1 - (h.t / this.dashD) ** 3); h.pos.addScaledVector(this.dashV, k * dt); this.vel.copy(this.dashV).multiplyScalar(k * 0.45);
      const n = mess.slide(h.pos, 0.62 * Math.max(0.85, this.size), st.scoop); if (n) { this.rig.shake(0.2); this.hitstop(0.022 * Math.min(2, n)); }
      if (Math.random() < dt * 40) this.vfx.bubbles({ x: h.pos.x, y: 0.12, z: h.pos.z }, 1, 0.2, 0.045);
      if (this.risk(0.5, 4)) return;
      if (h.t >= this.dashD) { h.go(moving ? 'run' : 'idle', 0.1); h.prop('broom'); }
    }
    if (h.act === 'atk') {
      const A = ATTACKS[h.combo];
      if (h.t < 0.13) h.pos.addScaledVector(v1.set(Math.sin(h.yaw), 0, Math.cos(h.yaw)), this.lunge * dt);
      if (!this.arced && h.t >= A.hit - 0.045) { this.arced = true; this.arc(h.combo); }
      if (!this.struck && h.t >= A.hit) { this.struck = true; this.strike(h.combo); if (this.hud.s.phase !== 'play') return; }
      if (h.t >= A.dur || (h.t > A.cancel + 0.05 && moving && !I.peek('atk'))) h.go(moving ? 'run' : 'idle', 0.12);
    }
    if (h.act === 'wash') {
      this.washT -= dt;
      if (this.washT <= 0) { this.washT = 0.13; const n = mess.wash(st.wash >= 3 ? 3 : 1); if (n) { this.snd.scrub(); this.rig.shake(0.12); if (Math.random() < 0.25) this.vfx.words.emit('SOẠT!', { x: SINK.x + rand(-0.6, 0.6), y: 1.9, z: SINK.z + 0.5 }, { h: 0.32, fill: '#c9f0ff', life: 0.4 }); } else this.hold = 0; }
      if (this.hold <= 0 && !I.isHeld('atk')) { h.go(moving ? 'run' : 'idle', 0.12); h.prop('broom'); }
      if (this.hud.s.left[2] === 0) { h.go('idle', 0.15); h.prop('broom'); }
    }
    const free = h.act === 'idle' || h.act === 'run', can = free || h.act === 'wash' || (h.act === 'atk' && h.t > ATTACKS[h.combo].cancel) || (h.act === 'dash' && h.t > this.dashD * 0.62);
    if (can) {
      if (this.rage >= 100 && !this.call && I.take('ult', 300)) { this.fire(); return; }
      if (I.peek('dash') && this.dashCd <= 0) { I.take('dash'); this.dash(m); }
      else if (I.peek('atk') || (I.isHeld('atk') && free)) { I.take('atk'); this.attack(m); }
      else if (h.act === 'wash' && I.isHeld('atk')) this.hold = 0.2;
    }
    const sp = 5.0 * Math.min(2.1, st.speed) * (this.size < 1 ? 1.18 : 1) * (this.stink > 0 ? 0.62 : 1) * (this.fever ? 1.18 : 1), run = h.act === 'idle' || h.act === 'run', ice = mut === 'tron';
    if (run) {
      if (moving) { if (h.act !== 'run') h.go('run', 0.1); h.yaw = dampAng(h.yaw, Math.atan2(m.x, m.y), 16, dt); } else if (h.act !== 'idle') h.go('idle', 0.16);
      h.prop('broom');
    }
    const tx = run && moving ? m.x * sp : 0, tz = run && moving ? m.y * sp : 0, ac = run ? (ice ? 2.7 : 13) : h.act === 'hurt' ? 5 : ice ? 3 : 10;
    this.vel.x = damp(this.vel.x, tx, ac, dt); this.vel.z = damp(this.vel.z, tz, ac, dt);
    if (h.act !== 'dash') h.pos.addScaledVector(this.vel, dt);
    collide(h.pos, 0.27 * Math.max(0.8, Math.min(1.2, this.size))); h.speed = Math.hypot(this.vel.x, this.vel.z);
    h.wind.set(-this.vel.x * 0.55, 0.3, -this.vel.z * 0.55 + this.gust * 9);
    if (h.act === 'run') { const f = Math.floor(h.phase * 2); if (f !== this.foot) { this.foot = f; this.snd.step(0.8); if (h.speed > 3.6) { v1.set(h.pos.x, 0.03, h.pos.z); this.vfx.puffs.emit(v1, { n: 1, size: 0.1, spread: 0.08, vel: 0.4, up: 0.5, life: 0.38 }); } } }
    if (free) h.setFace(watch ? 'happy' : this.fever ? 'glow' : this.time < 14 ? 'panic' : this.time < 28 ? 'sweat' : this.rage >= 100 ? 'rage' : ex.exit ? 'happy' : this.combo > 0 ? 'fight' : 'calm');
    this.spdTo = h.act === 'dash' ? 0.55 : this.slow > 0 ? 0.5 : st.speed > 1.7 && h.speed > 7 ? 0.35 : 0;

    for (let i = this.shocks.length - 1; i >= 0; i--) { const q = this.shocks[i]; q.t -= dt; if (q.t > 0) continue; this.shocks.splice(i, 1); this.vfx.rings.emit(q.p, q.r * 1.15, q.col); if (q.fire) { this.vfx.sparks.emit({ x: q.p.x, y: 0.3, z: q.p.z }, { n: 12, k: SP.streak, size: 0.05, vel: 6, up: 4, life: 0.3, c: [[1.5, 0.8, 0.3], [1.5, 1.3, 0.5]] }); this.snd.hit(0.8); } const r = mess.strike(q.p, 0, q.r, 4, q.dmg, 0.6); r.hits.slice(0, 5).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7)); this.snd.poof(1); }
    for (let i = this.blades.length - 1; i >= 0; i--) {
      const b = this.blades[i]; b.t += dt; b.a -= dt; b.p.addScaledVector(b.d, 11 * dt);
      if (b.a <= 0) { b.a = 0.07; q1.setFromEuler(new THREE.Euler(0, b.yaw, 0)); this.vfx.arcs.emit(b.p.clone().addScaledVector(b.d, -0.9).setY(0.5), q1, -0.85, 0.85, 0.75, 1.25, [0.45, 1, 0.9], 0.2, 0); }
      const r = mess.strike(b.p, b.yaw, 0.85, 4, 1, 0.5); r.hits.slice(0, 2).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7));
      if (b.t > 0.7) this.blades.splice(i, 1);
    }
    if (st.loa) { this.loaT -= dt; if (this.loaT <= 0) { const big = st.loa >= 5, r = big ? 2.9 : 1.5 + st.loa * 0.17; this.loaT = big ? 0.95 : [3.4, 2.7, 2][st.loa - 1]; this.snd.bass(big ? 0.8 : 1); this.vfx.rings.emit(h.pos, r * 1.15, [0.75, 0.5, 1.25]); this.passive = true; const q = mess.strike(h.pos, 0, r, 4, big ? 2 : 1, 0.5); this.passive = false; q.hits.slice(0, 5).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7)); if (big && q.hits.length) this.rig.shake(0.25); } }
    if (st.ally) { this.allyT -= dt; if (this.allyT <= 0 && !this.cat.running) { this.allyT = this.have.e_meo ? 0.4 : 3; this.catRun(); } }
    if (!ex.exit && !watch) { this.evT -= dt; if (this.evT <= 0 && this.time > 9 && !this.call) { this.evT = rand(12, 16) - Math.min(7, this.floor * 0.6); this.event(); } }
    if (mut === 'dep' && !ex.exit) { this.depT -= dt; if (this.depT <= 0) { this.depT = rand(4.5, 6.5); this.barrage(2); } }

    const ready = this.rage >= 100;
    if (ready && !this.wasReady) {
      if (!this.manual) { const t = mess.tally(), w = [t.litter, t.stain * 1.15, t.dish]; this.set({ ult: w.indexOf(Math.max(...w)) }); }
      this.snd.ready(); this.vfx.rings.emit(h.pos, 1.6, [1, 0.8, 0.25]); this.vfx.words.emit('NỘ!', { x: h.pos.x, y: 2.15, z: h.pos.z }, { h: 0.6, fill: '#ffd426' });
      this.vfx.sparks.emit({ x: h.pos.x, y: 0.8, z: h.pos.z }, { n: 16, k: SP.streak, size: 0.05, vel: 3, up: 5, life: 0.5, c: [1.3, 1, 0.35] });
    }
    this.wasReady = ready;
    h.setAura(damp(h.aura.uniforms.uK.value, this.fever ? 1.1 : ready ? 1 : 0, 9, dt), this.fever ? [1, 0.82, 0.22] : [1, 0.5, 0.12]);
    if (this.fever && Math.random() < dt * 26) this.vfx.glints({ x: h.pos.x + rand(-0.6, 0.6), y: rand(0.2, 1.9), z: h.pos.z + rand(-0.4, 0.4) }, 1, 0.1, 0.16);

    if (this.pickN > 0 && !this.call) { this.pickQ -= dt; if (this.pickQ <= 0) { this.pickN--; this.pickQ = 0; this.openPick(); if (this.hud.s.phase !== 'play') { this.sync(); return; } } }
    this.progress();
  }

  /* ------------------------------------------------------------------ frame */

  tick(rdt: number) {
    const s = this.hud.s;
    if (s.phase === 'load' || s.paused) return;
    const u = this.pipe.u;
    if (this.imp) { this.imp.t += rdt; const q = this.imp; if (q.t >= q.b[q.i][1]) { q.t = 0; q.i++; if (q.i >= q.b.length) { this.imp = null; G.uInk.value = 0; u.uImp.value = 0; } else { u.uImp.value = q.b[q.i][0]; u.uImpSeed.value += 3.7; } } }
    let dt = rdt;
    if (this.stop > 0) { this.stop -= rdt; dt = 0; }
    if (this.slow > 0 && s.phase === 'play') { this.slow -= rdt; dt *= 0.34; }
    if (s.phase === 'pick') dt = 0;
    if (s.phase === 'ult' && this.quick) dt *= 1.5;
    G.uTime.value += dt; this.sayT -= rdt; this.faceT -= rdt;

    if (s.phase === 'play') this.play(dt); else if (this.seq) this.seq.update(dt);
    const p = this.hud.s.phase, h = this.hero;
    h.update(dt); this.mom.update(dt); this.cat.update(dt);
    this.mess.update(dt, h.pos, p === 'play' && this.call !== 'watch', this.danger()); this.ex.update(dt);
    this.room.update(dt, G.uTime.value, this.time); this.room.rug.scale.y = damp(this.room.rug.scale.y, this.stats.rug && p !== 'title' ? 5 : 1, 5, dt);
    if (p === 'play') {
      this.room.door.rotation.y = damp(this.room.door.rotation.y, this.ex.exit ? -1.78 : 0, 9, dt); this.darkTo = this.dark > 0 || this.door.mut === 'toi' ? 0.62 : this.call === 'watch' ? 0.35 : 0;
      u.uSat.value = damp(u.uSat.value, this.slow > 0 ? 0.35 : this.call === 'watch' ? 0.55 : this.fever ? 1.24 : 1.12, 12, rdt); u.uSpdCol.value.set(1, this.fever ? 0.9 : 0.98, this.fever ? 0.5 : 0.94);
    }
    this.ufx.update(dt); this.vfx.update(dt, this.rig.cam);

    this.flashK *= Math.exp(-this.flashD * rdt); u.uFlash.value.w = this.flashK < 0.004 ? 0 : this.flashK;
    u.uBar.value = damp(u.uBar.value, this.barTo, 11, rdt); if (u.uBar.value < 0.001) u.uBar.value = 0;
    u.uSpd.value = damp(u.uSpd.value, this.spdTo, 14, rdt);
    if (this.darkTo >= 0) G.uDark.value = damp(G.uDark.value, this.darkTo, 9, dt);
    this.rig.update(rdt, h.pos, this.vel.x, this.vel.z, p === 'play' ? h.speed : 0);
  }
  render() {
    if (this.hud.s.phase === 'load') return;
    this.pipe.render(this.scene, this.rig.cam, this.room.floorMat.uniforms.uGloss.value, [this.room.floor]);
  }
}
