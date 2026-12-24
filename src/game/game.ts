import * as THREE from 'three';
import { Cat, PERCH } from './actors/cat';
import { VIEW } from './actors/cloth';
import { ATTACKS, FACES, Hero } from './actors/hero';
import { Mom, MOM_FACES } from './actors/mom';
import { Foley } from './core/audio';
import { Input, type Btn } from './core/input';
import { clamp, damp, dampAng, inv, rand, Rng } from './core/math';
import { CamRig, Seq } from './core/seq';
import { Pipeline } from './gfx/post';
import { loadFonts, sfxTexture } from './gfx/textures';
import { G } from './gfx/toon';
import { UltFx } from './gfx/ultfx';
import { PAL, SP, Vfx } from './gfx/vfx';
import { finale, intro, titleShot } from './story';
import { floodUlt, plateUlt, vacuumUlt } from './ults';
import { baseStats, draw3, SITUATIONS, UPGRADES, type Elem, type Situation, type Upgrade } from './upgrades';
import { Mess, ZONES, type Cleaned } from './world/mess';
import { blocked, collide, Room, SINK, RX0, RX1, RZ0, RZ1 } from './world/room';
import { ChoreMeta, type MetaReport } from './meta';
import { FunnyItems } from './meta-items';
import { MotherExtras, MOTHER_EXTRA_INIT, type MotherExtraHud } from './mother-extra';
import { EnemyPort, DEFAULT_HP, type Kind as EnemyKind } from './actors/enemyPort';
import { EnemyHazards } from './actors/enemyHazards';
import { cosmosUlt, slipperUlt, prewarmExtraUlts } from './new-ults';
import { ExtraEvents } from './extra-events';

export type Phase = 'load' | 'title' | 'intro' | 'play' | 'ult' | 'pick' | 'finale' | 'result' | 'shop' | 'call';
export type ClassicMode = 'classic' | 'endless' | 'daily';
export const SPECIALS = [{key:4,kick:'Thiên Vệ Sinh',name:'Tổng Vệ Sinh Vũ Trụ'},{key:5,kick:'Mẹ Truyền Nhân',name:'Vạn Dép'}] as const;
export const NEED = 95;

export const ULTS: { kick: string; name: string; el: Elem; what: string }[] = [
  { kick: 'Hút Bụi', name: 'Địa Bạo Thiên Tinh', el: 'gio', what: 'rác và bụi' },
  { kick: 'Thủy Độn', name: 'Đại Hồng Thủy Lau Sàn', el: 'nuoc', what: 'vết bẩn' },
  { kick: 'Bí Thuật', name: 'Tốc Biến Rửa Bát', el: 'bot', what: 'chén đĩa' },
];
export const STAGES = ['Đầu ngõ', 'Đang gửi xe', 'Gặp cô Sáu', 'Lên cầu thang', 'Trước cửa'] as const;
const TEXTS = ['', 'Mẹ đang gửi xe.', 'Gặp cô Sáu, đứng nói chuyện chút.', 'Mẹ lên cầu thang rồi nghen.', 'Tới cửa rồi. Mở cho mẹ.'];

export interface Result { win: boolean; rank: string; line: string; pct: number; left: number; combo: number; ults: number; broken: number; cleaned: number; ups: string[]; score: number; best: boolean }
export interface Hud extends MotherExtraHud {
  mode: ClassicMode; day: number; strikes: number; coins: number; goal: number; duration: number; special: number; report: MetaReport | null; weapon: 'broom'|'pan'; bank:number;rerolls:number;boss:{name:string,hp:number,max:number}|null;
  phase: Phase; paused: boolean; time: number; rage: number; ready: boolean; ult: number; pct: number; left: [number, number, number]; zones: boolean[]; combo: number; ups: string[]; stage: number;
  toast: { id: number; text: string; sub?: string } | null; card: { id: number; kick: string; title: string } | null; cap: { who: string; text: string } | null; phone: string | null; scan: boolean;
  choices: Upgrade[]; result: Result | null; sit: Situation; reduce: boolean; volume: number; mono: boolean; tip: boolean; error: string | null;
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

const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();

export class Game {
  hud: Store;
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
  input: Input;
  seq: Seq | null = null;
  stats = baseStats();
  rng = new Rng();
  time = 180;
  meta = new ChoreMeta();
  items!: FunnyItems;
  motherExtra!: MotherExtras;
  extraEvents!: ExtraEvents;
  enemyPort!: EnemyPort;
  hazards!: EnemyHazards;
  private enemyWaveT=0;
  private enemyWave=0;
  specialCharge = 0;
  specialCooldown = 0;
  private duration = 180;
  private dayGoal = NEED;
  rage = 0;
  stop = 0;
  broken = 0;
  usedUlts = 0;
  /** why mum is angry, when it is not the dust */
  reason: 'dirt' | 'bowl' | 'rug' = 'dirt';
  skippable = false;
  barTo = 0;
  spdTo = 0;
  darkTo = -1;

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
  private foot = 0;
  private zoneDone = [false, false, false, false];
  private picks = 0;
  private pickQ = 0;
  private manual = false;
  private wasReady = false;
  private evN = 0;
  private evT = 0;
  private gust = 0;
  private shocks: { p: THREE.Vector3; t: number }[] = [];
  private blades: { p: THREE.Vector3; d: THREE.Vector3; yaw: number; t: number; a: number }[] = [];
  private cleaned = 0;
  private startAll = 1;
  private toastId = 0;
  private allyT = 0;
  private hideId = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.input = new Input(canvas);
    this.hud = new Store({
      ...MOTHER_EXTRA_INIT,
      mode:'classic',day:1,strikes:0,coins:0,goal:NEED,duration:180,special:0,report:null,weapon:'broom',bank:0,rerolls:0,boss:null,
      phase: 'load', paused: false, time: 180, rage: 0, ready: false, ult: 0, pct: 0, left: [0, 0, 0], zones: [false, false, false, false], combo: 0, ups: [], stage: 0,
      toast: null, card: null, cap: null, phone: null, scan: false, choices: [], result: null, sit: SITUATIONS[0], reduce: ls.get('cod.reduce') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches, volume: Number(ls.get('cod.vol') ?? 0.85), mono: false, tip: true, error: null,
    });
    this.input.onAny = (b) => this.onKey(b);
    this.motherExtra = new MotherExtras(this,n=>{this.meta.addCoins(n);this.syncMeta();},()=>({mode:this.meta.mode,day:this.meta.day}));
  }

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
    this.items = new FunnyItems(scene,this.hero,this.mess,this.vfx,this.snd);
    this.hazards=new EnemyHazards(scene,{
      damage:(p,big)=>this.bump(p,big),parry:p=>{this.snd.hit();this.vfx.words.emit('PHẢN ĐÒN!',p.clone().setY(.9),{h:.4,fill:'#ffd426'});},
      impact:p=>this.vfx.hitFx(p,.7),bossHit:(e,dir,dmg)=>this.enemyPort.hit(e,dmg,dir)
    });
    this.enemyPort=new EnemyPort(scene,{
      bounds:[RX0,RX1,RZ0,RZ1],blocked,spot:(r)=>{for(let i=0;i<80;i++){const x=this.rng.range(RX0+r,RX1-r),z=this.rng.range(RZ0+r,RZ1-r);if(!blocked(x,z,r))return [x,z];}return [0,1];}
    },{
      shed:e=>{const p=e.p;this.mess.litter('paper',p.x,p.z,.2);},touch:e=>this.bump(e.p,e.king),slam:e=>{this.vfx.rings.emit(e.p,1.7);this.rig.shake(.5);if(Math.hypot(e.p.x-this.hero.pos.x,e.p.z-this.hero.pos.z)<1.4)this.bump(e.p,true);},
      tell:e=>this.hazards.tell(e.aim.clone().setY(0),e.king?1.4:.7,.65),die:e=>{this.vfx.puffs.emit(e.p,{n:e.king?16:6,size:e.king?.35:.16,life:.7});this.snd.poof();this.gain(e.king?14:4);this.meta.addCoins(e.king?24:3);this.motherExtra.onClean({cat:'litter',w:1,p:e.p.clone(),big:e.king});this.syncMeta();},
      bossDefeated:()=>{this.grantSpecial();this.toast('Hạ trùm!', '+1 lượt đặc biệt');},plate:(p,to)=>this.hazards.plate(p,to),stink:p=>this.hazards.stink(p),
      brood:e=>{if(this.enemyPort.active.length<10)this.enemyPort.spawn('roach',this.hero.pos,2,e.p.clone());},
      suck:(e,dt)=>{if(Math.hypot(e.p.x-this.hero.pos.x,e.p.z-this.hero.pos.z)<4){const v=e.p.clone().sub(this.hero.pos).setY(0);if(v.lengthSq()>.01){this.hero.pos.addScaledVector(v.normalize(),dt*2.25);collide(this.hero.pos,.27);}}},
      crash:e=>{this.vfx.rings.emit(e.p,2);this.rig.shake(.7);if(Math.hypot(e.p.x-this.hero.pos.x,e.p.z-this.hero.pos.z)<1.5)this.bump(e.p,true);}
    });
    this.mess.onClean = (c) => this.credit(c);
    this.mess.onBump = (b) => this.bump(b.p, b.big);
    this.cat.onPaw = (x, z, yaw) => this.paw(x, z, yaw);
    this.cat.onArrive = () => { if (this.hud.s.phase === 'play' && !this.stats.ally) { const p = this.cat.pos; for (let i = 0; i < 2; i++) this.mess.litter(this.rng.pick(['paper', 'can', 'tea'] as const), clamp(p.x + rand(-0.6, 0.6), -4.6, 5.7), clamp(p.z + rand(0.7, 1.2), -2.9, 3), 1); } };
    this.extraEvents=new ExtraEvents(this);
    VIEW.cam = this.rig.cam;
    this.snd.volume = this.hud.s.volume;
    this.resize();
    this.warm(); this.prewarmPort();prewarmExtraUlts(this);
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
  private prewarmPort(){
    // Compile extra procedural enemies and hazards with original world, then clear without rewarding.
    const names:EnemyKind[]=['bunny','roach','mosquito','sock','king','golem','washer','queen'];
    names.forEach((k,i)=>this.enemyPort.spawn(k,this.hero.pos,DEFAULT_HP[k],new THREE.Vector3(-3+(i%4)*1.6,0,-1+(i>>2)*1.6)));
    this.hazards.plate(new THREE.Vector3(0,1,0),new THREE.Vector3(1,0,0));this.hazards.stink(new THREE.Vector3(-1,0,0));this.hazards.step(.016,this.hero.pos.clone().setX(99));
    this.pipe.render(this.scene,this.rig.cam,.5,[this.room.floor]);this.enemyPort.clear();this.hazards.clear();
  }
  dispose() {
    this.enemyPort?.dispose();this.hazards?.dispose();this.extraEvents?.dispose();
    this.dead = true; cancelAnimationFrame(this.raf); window.clearTimeout(this.hideId);
    window.removeEventListener('resize', this.resize); document.removeEventListener('visibilitychange', this.onVis);
    this.input.dispose(); void this.snd.ctx?.close(); this.pipe?.r.dispose();
  }
  private onVis = () => { if (document.hidden && (this.hud.s.phase === 'play'||this.hud.s.phase==='call')) this.pause(true); this.snd.suspend(document.hidden || this.hud.s.paused); };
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

  /* ------------------------------------------------------------------ flow */

  set(p: Partial<Hud>) { this.hud.set(p); }
  toast(text: string, sub?: string) { this.set({ toast: { id: ++this.toastId, text, sub } }); }
  card(kick: string, title: string) { this.set({ card: { id: ++this.toastId, kick, title } }); }

  toTitle() {
    if(this.hud.s.phase!=='load'&&this.hud.s.phase!=='title'&&this.meta.mode!=='classic')this.meta.finish();
    this.seq = null; this.extraEvents?.reset();this.enemyPort?.clear();this.hazards?.clear();this.motherExtra.reset(); this.items?.reset(); this.specialCharge=0; this.specialCooldown=0; this.clean(); this.mom.root.visible = false; this.mom.shadow.visible = false;
    this.mess.reset(4, SITUATIONS[0].mod); this.floorState(0, 1, -99); this.cat.sit(0);
    this.time = 180; this.set({ phase: 'title',bank:this.meta.view().bank,rerolls:0,boss:null,special:0,report:null,mode:'classic',duration:180,goal:NEED, weapon:'broom', day:1,strikes:0,coins:0, result: null, paused: false, choices: [], ups: [], cap: null, phone: null, card: null, toast: null });
    titleShot(this);
  }
  startRun(mode: ClassicMode = this.hud.s.mode) {
    this.snd.start(); this.snd.setVolume(this.hud.s.volume);
    this.clean();
    const seed = (Math.random() * 1e9) | 0, first = !ls.get('cod.runs');
    this.meta.begin(mode);this.extraEvents.reset();this.extraEvents.awardCoins=mode==='classic'?null:n=>{this.meta.addCoins(n);this.syncMeta();};this.enemyPort.clear();this.hazards.clear();this.enemyWaveT=16;this.enemyWave=0;
    this.motherExtra.reset(); this.items.reset(); this.specialCharge=0; this.specialCooldown=0;
    const plan=mode==='classic'?null:this.meta.plan();
    const runSeed=plan?.seed??seed; this.rng = new Rng(runSeed);
    const sit = plan ? {...SITUATIONS[0], mod:plan.mod,time:plan.time} : first ? SITUATIONS[0] : this.rng.pick(SITUATIONS);
    ls.set('cod.runs', String(Number(ls.get('cod.runs') ?? 0) + 1));
    this.stats = baseStats(); if(mode!=='classic'){this.stats.speed=1+this.meta.perks.chan*.06;this.stats.rage=1+this.meta.perks.noky*.12;} this.time = sit.time; this.duration=sit.time; this.dayGoal=plan?.goal??NEED; this.rage = 0; this.combo = this.comboT = this.maxCombo = this.broken = this.usedUlts = this.cleaned = 0;
    this.zoneDone = [false, false, false, false]; this.picks = this.pickQ = 0; this.manual = this.wasReady = false; this.evN = 0; this.evT = 21; this.gust = 0; this.shocks = []; this.blades = []; this.reason = 'dirt';
    this.inv = this.critCd = this.dashCd = this.washT = 0; this.allyT = 3;
    this.mess.reset(runSeed, sit.mod); this.startAll = this.mess.total; this.cat.sit(this.rng.int(0, 3));
    this.floorState(0, 1, -99); this.vfx.clear(); this.ufx.reset(); this.mom.root.visible = false; this.mom.shadow.visible = false; this.room.door.rotation.y = 0; this.room.hall.visible = false;
    this.set({ phase: 'intro', result: null,mode,day:this.meta.day,strikes:this.meta.strikes,coins:this.meta.coins,goal:this.dayGoal,duration:this.duration,special:0,report:null,weapon:this.meta.weapon, paused: false, choices: [], ups: [], sit, stage: 0, zones: [...this.zoneDone], time: Math.ceil(this.time), rage: 0, ready: false, combo: 0, pct: 0, toast: null, card: null, cap: null, scan: false });
    this.sync();
    intro(this);
  }
  beginPlay() {
    this.set({ phase: 'play', phone: null, cap: null, tip: true }); this.input.clear(); this.skippable = false; this.input.eatTab = true;
    this.hero.step = 0; this.hero.prop('broom'); this.hero.go('idle', 0.2); this.vel.set(0, 0, 0);
    this.items.equip(this.meta.weapon);this.items.setDurian(this.meta.durian);this.syncMeta();
    this.toast(this.hud.s.sit.name, this.hud.s.sit.desc);
  }
  private endRun() {
    this.input.eatTab = false; this.motherExtra.reset();this.extraEvents.reset(); this.set({ phase: 'finale', tip: false, phone: null, toast: null });
    const pct = this.pct(); let win = pct >= NEED;
    if (this.reason === 'bowl') win = false;
    else if (win && this.stats.rug && this.rng.next() < 1 / 3) { win = false; this.reason = 'rug'; }
    if(this.meta.mode!=='classic'){
      const rep=this.meta.inspect(pct,this.anyBossAlive(),this.time,this.reason==='bowl');
      this.syncMeta(); this.set({report:rep});
      finale(this,rep.pass,()=>{if(rep.done){this.meta.finish();this.showResult(rep.pass,pct);}else {this.set({phase:'shop',card:null,cap:null,scan:false});this.input.clear();this.input.eatTab=false;this.snd.release();}});
    }else {finale(this, win, () => this.showResult(win, pct));}
  }
  private showResult(win: boolean, pct: number) {
    const left = Math.max(0, Math.ceil(this.time)), score = Math.round(this.cleaned * 60 + this.maxCombo * 40 + (win ? 3000 + left * 90 : 0) - this.broken * 250);
    const rank = !win ? 'DÉP' : pct >= 99.5 && left >= 25 && !this.broken ? 'S' : pct >= 99 || left >= 12 ? 'A' : 'B';
    const best = score > Number(ls.get('cod.best') ?? 0); if (best) ls.set('cod.best', String(score));
    const line = win ? (rank === 'S' ? 'Mẹ dụi mắt, tưởng vào nhầm nhà.' : 'Mẹ gật đầu. Bữa nay có sườn ram.') : this.reason === 'bowl' ? 'Cái chén con gà đó mẹ mua năm 1998.' : this.reason === 'rug' ? 'Mẹ đã sống đủ lâu để biết lật thảm.' : `Còn ${Math.max(1, Math.ceil(100 - pct))}% bừa bộn. Mẹ thấy hết.`;
    this.snd.release();
    this.set({ phase: 'result', cap: null, card: null, scan: false, result: { win, rank, line, pct: Math.floor(pct), left, combo: this.maxCombo, ults: this.usedUlts, broken: this.broken, cleaned: this.cleaned, ups: this.hud.s.ups, score, best } });
  }
  private anyBossAlive(){return !!this.enemyPort?.boss || (this.meta.mode!=='classic'&&this.meta.day%12===3&&this.mess.bunnies.some(b=>b.big));}
  private enemyTick(dt:number){
    this.enemyPort.step(dt,this.hero.pos,1+Math.min(.7,(this.meta.day-1)*.035));
    this.hazards.step(dt,this.hero.pos);
    if(this.meta.mode!=='classic'){
      this.enemyWaveT-=dt;
      if(this.enemyWaveT<=0&&this.time>8&&this.enemyWave<3){
        this.enemyWave++;this.enemyWaveT=18;
        if(this.meta.day>=2)this.enemyPort.spawn('roach',this.hero.pos,2+Math.floor(this.meta.day/8));
        if(this.meta.day>=3)this.enemyPort.spawn('mosquito',this.hero.pos,2);
        if(this.meta.day>=4)this.enemyPort.spawn('sock',this.hero.pos,3);
        if(this.meta.day%3===0&&this.meta.day%12!==3&&this.enemyWave===1){
          const k:EnemyKind=this.meta.day%12===6?'golem':this.meta.day%12===9?'washer':'queen';
          this.enemyPort.spawn(k,this.hero.pos,DEFAULT_HP[k]);this.toast('TRÙM XUẤT HIỆN!',k==='golem'?'Chồng bát đĩa':k==='washer'?'Máy giặt': 'Gián chúa');
        }
      }
    }
    const b=this.enemyPort.boss;
    const prior=this.hud.s.boss;
    if(b){const names={king:'Vua bụi',golem:'Chồng bát đĩa',washer:'Máy giặt',queen:'Gián chúa'} as Record<string,string>;if(!prior||prior.hp!==b.hp||prior.name!==names[b.kind])this.set({boss:{name:names[b.kind],hp:Math.max(0,b.hp),max:b.max}});}else if(prior)this.set({boss:null});
  }
  syncMeta(){const v=this.meta.view();this.set({day:v.day,strikes:v.strikes,coins:v.coins,weapon:v.weapon,special:this.specialCharge,bank:v.bank,rerolls:v.rerolls});}
  buyPerk(id:import('./meta').Perk){if(this.hud.s.phase!=='title')return;if(this.meta.buyPerk(id)){this.syncMeta();this.snd.pick();}}
  unlockPan(){if(this.hud.s.phase==='title'&&this.meta.unlockPan())this.syncMeta();}
  rerollPick(){if(this.hud.s.phase!=='pick'||!this.meta.spendReroll())return;this.set({choices:draw3(new Rng((this.rng.next()*1e9)|0),this.hud.s.ups)});this.syncMeta();}
  fireSpecial(k:4|5){
    if(this.hud.s.phase!=='play'||this.hero.act==='hurt'||this.specialCooldown>0)return;
    if(!this.specialCharge){this.toast('Chưa có lượt đặc biệt','Hạ trùm bụi để nạp 1 lượt');return;}
    if(k===5&&!this.mess.bunnies.length&&!this.enemyPort.active.length){this.toast('Không còn quái để ném dép');return;}
    this.specialCharge=0;this.specialCooldown=.6;this.usedUlts++;this.input.clear();this.set({phase:'ult',special:0,phone:null,toast:null,tip:false});
    const u=SPECIALS[k-4];this.card(u.kick,u.name);
    const hooks={bossHit:(kind:'cosmos'|'slippers')=>{for(const e of [...this.enemyPort.active]){const damage=kind==='cosmos'?(e.king?e.hp-Math.max(1,Math.round(e.hp*.45)):e.hp):(e.king?11:9);if(damage>0)this.enemyPort.hit(e,damage,new THREE.Vector3(0,0,-1));}}};
    (k===4?cosmosUlt:slipperUlt)(this,hooks);
  }
  grantSpecial(){this.specialCharge=1;this.syncMeta();this.toast('Đặc biệt đã sẵn sàng','Nhấn 4 hoặc 5 để tung tuyệt kỹ.');}
  shopItems(){return this.meta.shop(this.hud.s.ups);}
  buyShop(id:string){
    if(this.hud.s.phase!=='shop')return;
    const r=this.meta.buy(id); if(!r)return;
    if(r.upgrade){r.upgrade.apply?.(this.stats);this.set({ups:[...this.hud.s.ups,r.upgrade.id]});}
    if(r.durian)this.items.setDurian(r.durian);
    this.items.equip(this.meta.weapon);this.items.setDurian(this.meta.durian);this.syncMeta();this.snd.pick();this.toast('Đã mua vật phẩm');
  }
  nextDay(){
    if(this.hud.s.phase!=='shop')return;
    if(!this.meta.advance())return;this.extraEvents.reset();this.enemyPort.clear();this.hazards.clear();this.enemyWaveT=16;this.enemyWave=0;this.set({boss:null});const plan=this.meta.plan();this.rng=new Rng(plan.seed);this.motherExtra.reset();this.items.reset();
    this.clean();this.seq=null;this.time=plan.time;this.duration=this.time;this.dayGoal=plan.goal;
    this.rage=0;this.zoneDone=[false,false,false,false];this.pickQ=0;this.combo=0;this.comboT=0;this.reason='dirt';this.manual=false;this.wasReady=false;this.evT=21;this.evN=0;this.shocks=[];this.blades=[];this.inv=1;this.dashCd=0;this.mess.reset(plan.seed,plan.mod);this.startAll=this.mess.total;
    this.floorState(0,1,-99);this.room.door.rotation.y=0;this.room.hall.visible=false;this.mom.root.visible=false;this.mom.shadow.visible=false;
    this.hero.pos.set(0,0,2);this.hero.yaw=Math.PI;this.cat.sit(0);this.rig.snap(this.hero.pos);this.rig.resume(.5);
    this.set({phase:'play',mode:this.meta.mode,report:null,goal:this.dayGoal,duration:this.duration,stage:0,phone:null,toast:null,card:null,cap:null,scan:false,zones:[...this.zoneDone],sit:{...SITUATIONS[0],mod:plan.mod,time:plan.time}});
    this.beginPlay();this.syncMeta();this.toast('Ngày '+this.meta.day,'Mẹ lại sắp về.');
  }
  pause(on = !this.hud.s.paused) {
    const p = this.hud.s.phase;
    if (p !== 'play' && p !== 'ult' && p !== 'intro' && p !== 'finale' && p !== 'call' && on) return;
    this.set({ paused: on }); this.input.clear(); this.snd.suspend(on);
  }
  setReduce(v: boolean) { ls.set('cod.reduce', v ? '1' : '0'); this.set({ reduce: v }); }
  setVolume(v: number) { ls.set('cod.vol', String(v)); this.set({ volume: v }); this.snd.setVolume(v); }
  setMono(v: boolean) { G.uMono.value = v ? 1 : 0; this.set({ mono: v }); }

  private onKey(b: Btn | 'any') {
    const s = this.hud.s;
    if (b === 'pause') { if (s.phase !== 'pick') this.pause(); return; }
    if (b === 'mono') { this.setMono(!s.mono); return; }
    if (s.paused) return;
    if(s.phase==='call'){const i=['u1','u2','u3'].indexOf(b);if(i>=0)this.motherExtra.answer(i);else if(b==='ok')return;return;}
    if (s.phase === 'pick') { const i = ['u1', 'u2', 'u3'].indexOf(b); if (i >= 0) this.choose(i); return; }
    if (s.phase === 'title' && (b === 'ok' || b === 'atk')) { this.startRun(); return; }
    if (s.phase === 'result' && b === 'ok') { this.startRun(); return; }
    if (b === 'ok' && this.skippable && this.seq && this.seq.t > 0.6) { this.skippable = false; const q = this.seq; this.seq = null; this.vfx.clear(); this.clearInk(); q.done = true; q.onEnd(); return; }
    if (s.phase === 'play') {
      if(b==='u4'||b==='u5'){this.fireSpecial(b==='u4'?4:5);return;}
      const i = ['u1', 'u2', 'u3'].indexOf(b);
      if (i >= 0) { this.manual = true; this.snd.ui(); this.set({ ult: i }); }
      if (b === 'next') { this.manual = true; this.snd.ui(); this.set({ ult: (s.ult + 1) % 3 }); }
    }
  }

  /** Shared entry for every cinematic. */
  begin(dur: number, end: () => void) {
    this.vfx.words.clear(); this.hero.step = 24; this.hero.setAura(0); this.barTo = 0.082; this.input.eatTab = false;
    const s = new Seq(dur, () => { this.clean(); end(); });
    return (this.seq = s);
  }
  /** Reset everything a cinematic may have touched. */
  clean() {
    this.room.setCeilingVisible(true); // restore any cinematic-only roof cutaway
    const { hero: h, pipe, ufx } = this, u = pipe.u;
    this.barTo = 0; this.spdTo = 0; this.darkTo = 0; G.uDark.value = 0; u.uRad.value = 0; u.uFade.value = 0; u.uSat.value = 1.12; u.uSpd.value = 0; u.uSpdC.value.set(0.5, 0.5); u.uSpdCol.value.set(1, 0.98, 0.94);
    pipe.panels = null; u.uPan.value.set(0, 0, 0); ufx.reset(); this.rig.hand = 0.35; this.vfx.puffs.attract = null; this.mess.orbit = null;
    h.show(true); h.step = 0; h.wind.set(0, 0, 0); h.light.set(-0.5, 0.55, 0.68).normalize(); h.board.visible = h.canister.visible = false; h.pos.y = 0; h.prop('broom'); h.setAura(0); h.each((m) => { m.uniforms.uAmb.value.set(1, 1, 1); m.uniforms.uFlash.value = 0; });
  }
  resumePlay() { this.set({ phase: 'play', card: null }); this.input.clear(); this.input.eatTab = true; this.hero.go('idle', 0.18); this.vel.set(0, 0, 0); this.rig.resume(0.5); this.inv = 0.8; this.sync(); }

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

  private pct() { const t = this.mess.tally(); return clamp(100 * (1 - t.all / this.startAll), 0, 100); }
  sync() {
    const t = this.mess.tally();
    this.set({ time: Math.max(0, Math.ceil(this.time)), rage: Math.floor(this.rage), pct: Math.floor(clamp(100 * (1 - t.all / this.startAll), 0, 100)), left: this.hud.s.left[0] === t.nL && this.hud.s.left[1] === t.nS && this.hud.s.left[2] === t.nD ? this.hud.s.left : [t.nL, t.nS, t.nD], combo: this.combo, ready: this.rage >= 100,special:this.specialCharge });
    return t;
  }
  gain(x: number) { this.rage = clamp(this.rage + x * this.stats.rage * this.hud.s.sit.rage * (this.extraEvents?.rageMultiplier??1), 0, 100); }

  private credit(c: Cleaned) {
    this.meta.recordClean(c);if(this.meta.mode!=='classic')this.items?.clean(1);this.motherExtra.onClean(c);
    this.combo++; this.comboT = 2.6; this.maxCombo = Math.max(this.maxCombo, this.combo); this.cleaned++;
    this.gain((c.cat === 'dish' ? 2.5 : c.w * 3.0) * (1 + Math.min(this.combo, 30) * 0.013));
    if (c.big) { this.grantSpecial(); this.time += 5; this.toast('Hạ trùm bụi', '+5 giây'); this.gain(14); }
    if (c.kind === 'shirt' && this.stats.fold) this.shocks.push({ p: c.p.clone(), t: 0.06 });
  }
  private paw(x: number, z: number, yaw: number) {
    if (this.hud.s.phase !== 'play') return;
    if (this.stats.ally) { for (const b of [...this.mess.bunnies]) if (Math.hypot(b.p.x - x, b.p.z - z) < 1.5) { this.vfx.words.emit('NGOẠM!', { x: b.p.x, y: 0.6, z: b.p.z }, { h: 0.34, fill: '#ffb03a' }); if (b.big) b.hp -= 2; if (!b.big || b.hp <= 0) this.mess.kill(b); } return; }
    void yaw; this.mess.stain(x, z, 0.15, 4);
  }
  private bump(p: THREE.Vector3, big: boolean) {
    const h = this.hero;
    if (this.inv > 0 || h.act === 'dash' || h.act === 'hurt' || (h.act === 'atk' && this.struck && h.t < ATTACKS[h.combo].cancel)) return;
    const a = Math.atan2(h.pos.x - p.x, h.pos.z - p.z);
    h.yaw = a + Math.PI; h.go('hurt', 0.05); h.prop('broom'); h.setFace('sweat'); this.vel.set(Math.sin(a) * 5, 0, Math.cos(a) * 5); this.inv = 1.3; this.combo = 0; this.rage = Math.max(0, this.rage - (big ? 12 : 7));
    this.snd.hit(0.7); this.snd.poof(0.7); this.hitstop(0.06); this.rig.shake(0.5);
    this.vfx.words.emit('ÁCH!', { x: h.pos.x, y: 1.95, z: h.pos.z }, { h: 0.42, fill: '#c9b8ff' }); v1.set(p.x, 0.3, p.z); this.vfx.puffs.emit(v1, { n: 5, size: 0.17, pal: PAL.soot, life: 0.5 });
  }
  /** Two or more bowls in reach means two or more chances to regret it. */
  private risk(r: number, half: number) {
    for (const b of this.mess.threaten(this.hero.pos, this.hero.yaw, r, half)) {
      this.mess.smashBowl(b); this.broken++; this.rig.shake(0.6); this.hitstop(0.08); this.hero.setFace('panic');
      if (this.stats.cursed) { this.reason = 'bowl'; this.time = Math.max(this.time, 0.01); this.toast('Vỡ chén rồi', 'Dép tổ ong đã thức tỉnh'); this.endRun(); return true; }
      this.rage = Math.max(0, this.rage - 10); this.toast('Vỡ chén', '-10 Nộ, thêm mảnh vỡ');
    }
    return false;
  }

  private attack(m: { x: number; y: number; l: number }) {
    const h = this.hero, st = this.stats, left = this.hud.s.left[2];
    if (left > 0 && Math.abs(h.pos.x - SINK.x) < 1.35 && h.pos.z < -2.5) {
      if (h.act !== 'wash') { h.go('wash', 0.06); h.prop('sponge'); this.washT = 0.05; }
      h.yaw = dampAng(h.yaw, Math.PI, 30, 0.05); h.t = Math.min(h.t, 0.05); this.hold = 0.26;
      return;
    }
    const next = h.act === 'atk' ? (h.combo + 1) % 3 : this.chainT > 0 ? (this.chain + 1) % 3 : 0;
    let yaw = m.l > 0.12 ? Math.atan2(m.x, m.y) : h.yaw;
    const t = this.mess.target(h.pos, yaw, 2.6 * Math.min(1.25, st.range));
    if (t) yaw = Math.atan2(t.x - h.pos.x, t.z - h.pos.z);
    h.yaw = yaw; h.combo = this.chain = next; h.go('atk', 0.045); h.prop('broom');
    const A = ATTACKS[next], d = t ? t.distanceTo(h.pos) : 9;
    this.lunge = (t ? clamp(d - 0.7, 0, A.lunge) : A.lunge * 0.55) / 0.13; this.struck = this.arced = false; this.chainT = 0.75;
    this.snd.sweep(next); h.setFace(next === 2 ? 'shout' : 'rage');
  }
  private hold = 0;

  private arc(i: number) {
    const h = this.hero, r = this.stats.range, c: [number, number, number] = [1.05, 0.78, 0.3];
    v1.set(h.pos.x, i === 2 ? 0.62 : 0.72, h.pos.z);
    if (i === 0) { q1.setFromEuler(new THREE.Euler(0.12, h.yaw, 0.1, 'YXZ')); this.vfx.arcs.emit(v1, q1, -2.4, 2.0, 0.55 * r, 1.62 * r, c, 0.3); }
    else if (i === 1) { q1.setFromEuler(new THREE.Euler(-0.14, h.yaw, 0.26, 'YXZ')); this.vfx.arcs.emit(v1, q1, 2.3, -2.0, 0.55 * r, 1.62 * r, c, 0.3); }
    else { q1.setFromEuler(new THREE.Euler(0, h.yaw, Math.PI / 2, 'YXZ')); this.vfx.arcs.emit(v1, q1, 2.7, -0.35, 0.6, 1.7 * r, [1.15, 0.6, 0.2], 0.34); }
  }
  private strike(i: number) {
    const h = this.hero, st = this.stats, f = i === 2 ? 0.62 : 0.12, sx = Math.sin(h.yaw), cz = Math.cos(h.yaw);
    v1.set(h.pos.x + sx * f, 0, h.pos.z + cz * f);
    const { hits, boss } = this.mess.strike(v1, h.yaw, (i === 2 ? 1.5 : 1.55) * st.range * this.items.range, i === 2 ? 3.2 : 1.85, (i === 2 ? 2 : 1)*this.items.damage, i === 2 ? 1 : 0.55), n = hits.length;
    if (this.risk(i === 2 ? 1.2 : 0.98, 1.5)) return;
    const tip = new THREE.Vector3(h.pos.x + sx * (i === 2 ? 1.05 : 0.95), 0.1, h.pos.z + cz * (i === 2 ? 1.05 : 0.95));
    if (i === 2) { this.vfx.rings.emit(tip, 1.9 * st.range); this.vfx.puffs.emit(tip, { n: 9, size: 0.25, spread: 0.45, vel: 2.9, up: 0.5, life: 0.62 }); this.snd.smash(); this.rig.shake(0.55); }
    else this.vfx.puffs.emit(tip, { n: n ? 5 : 3, size: 0.15, spread: 0.3, vel: 1.4, up: 0.5, life: 0.45, dir: { x: sx * 2, y: 0, z: cz * 2 } });
    this.items.strike(h.pos,h.yaw,(i===2?1.5:1.55)*st.range,i===2?3.2:1.85);
    const fwd=new THREE.Vector3(sx,0,cz);const en=this.enemyPort.strike(h.pos,fwd,(i===2?1.5:1.55)*st.range*this.items.range,(i===2?2:1)*this.items.damage,i===2?Math.PI:1.85);
    this.hazards.deflect(h.pos,1.7*st.range,this.enemyPort.boss);if(en){this.snd.hit();this.rig.shake(.25);}
    if (st.blade && i === 2) this.blades.push({ p: tip.clone(), d: new THREE.Vector3(sx, 0, cz), yaw: h.yaw, t: 0, a: 0 });
    if (n) {
      this.snd.hit(Math.min(1.15, 0.6 + n * 0.1)); this.hitstop(i === 2 ? 0.09 : Math.min(0.08, 0.044 + n * 0.007)); this.rig.shake(0.24 + Math.min(0.34, n * 0.05)); this.rig.punch(i === 2 ? -2.6 : -1.1);
      hits.slice(0, 4).forEach((p) => { p.y = 0.25; this.vfx.hitFx(p, i === 2 ? 1.2 : 0.9); });
      if (i === 2 || n >= 4) { const p = hits[0]; this.vfx.words.emit(i === 2 ? 'RẦM!' : 'XOẸT!', { x: p.x, y: 1.15, z: p.z }, { h: i === 2 ? 0.62 : 0.5, fill: i === 2 ? '#ffd426' : '#ffffff', life: 0.55 }); }
    }
    if ((boss || (i === 2 && (n >= 5 || (st.crit && n > 0)))) && this.critCd <= 0) {
      this.critCd = 6; const p = boss ?? tip; p.y = 0.5;
      this.impact(p, { b: [[2, 0.045], [1, 0.045]], inner: 0.2, hold: 0.04 }); this.snd.impact(0.7); this.rig.shake(0.95); if (st.crit) { this.gain(6); this.shocks.push({ p: tip.clone(), t: 0.02 }); }
    }
  }

  private dash(m: { x: number; y: number; l: number }) {
    const h = this.hero, yaw = m.l > 0.12 ? Math.atan2(m.x, m.y) : h.yaw;
    h.yaw = yaw; h.go('dash', 0.07); h.prop('rag'); h.setFace('fight'); this.dashD = 0.36 * Math.sqrt(this.stats.dash); this.dashCd = this.dashD + 0.22;
    this.dashV.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(11.5 * Math.sqrt(this.stats.dash)); this.snd.dash(); this.rig.punch(3);
    v1.copy(h.pos); this.vfx.puffs.emit(v1, { n: 6, size: 0.19, vel: 1.2, up: 0.4, life: 0.45, dir: { x: -Math.sin(yaw) * 2.4, y: 0, z: -Math.cos(yaw) * 2.4 } });
  }

  private event() {
    const kind = this.hud.s.sit.cat > 1 && this.evN % 2 === 0 ? 0 : this.evN % 3; this.evN++;
    if (kind === 0) {
      if (this.stats.ally) return;
      this.catRun(); this.snd.meow(); this.toast('Mèo chạy ngang', 'Dấu chân khắp sàn');
    } else if (kind === 1) {
      this.gust = 1.4; this.snd.gust(); this.toast('Gió lùa ban công', 'Giấy bay vào nhà'); this.vfx.words.emit('VÙÙÙ', { x: -2.6, y: 1.6, z: -3 }, { h: 0.7, fill: '#d9f3ff', life: 0.9 });
      for (let i = 0; i < 7; i++) { const it = this.mess.litter(i % 3 ? 'paper' : 'snack', rand(-4.2, -1.2), -3.5, rand(0.5, 1.3)); if (it) { it.st = 'kick'; it.v.set(rand(-1, 3.4), rand(2, 4), rand(3, 7.5)); } }
    } else { this.toast('Bụi sinh sôi', 'Dưới gầm sofa vẫn còn'); for (let i = 0; i < 4; i++) this.mess.bunny(-4.6, -1.2 + i * 0.75, false); v1.set(-4.8, 0.1, -0.1); this.vfx.puffs.emit(v1, { n: 9, size: 0.22, spread: 0.8, pal: PAL.soot }); }
  }
  catRun() {
    const a = this.cat.at; let b = a; while (b === a) b = this.rng.int(0, PERCH.length - 1);
    const N: [number, number][] = [[-4.3, 2.1], [-1.6, 1.9], [0.9, 0.7], [2.2, -0.9], [5.3, -1.5]], x0 = PERCH[a][0], x1 = PERCH[b][0];
    let via = N.filter(([x]) => x > Math.min(x0, x1) && x < Math.max(x0, x1)); if (x1 < x0) via = via.reverse(); if (!via.length) via = [[x0 < 0 ? -4.3 : 2.2, x0 < 0 ? 2.1 : -0.9]];
    this.cat.runTo(b, via); this.vfx.words.emit('MEOOO!', { x: this.cat.pos.x, y: this.cat.pos.y + 0.8, z: this.cat.pos.z }, { h: 0.42, fill: '#ffb03a' });
  }

  private second(s: number) {
    const st = s <= 12 ? 4 : s <= 45 ? 3 : s <= 90 ? 2 : s <= 150 ? 1 : 0;
    if (st !== this.hud.s.stage) { this.set({ stage: st, phone: TEXTS[st] }); this.snd.message(); if (st === 4) this.snd.keys(0.14); window.clearTimeout(this.hideId); this.hideId = window.setTimeout(() => { if (this.hud.s.phase === 'play' || this.hud.s.phase === 'ult' || this.hud.s.phase === 'pick') this.set({ phone: null }); }, 3400); }
    if (s <= 30) this.snd.tick(inv(30, 0, s)); if (s <= 15) this.snd.heart(inv(18, 0, s)); if (s <= 45 && s > 12 && s % 3 === 0) this.snd.momStep(inv(50, 10, s) * 0.45);
  }

  private checkZones() {
    const t = this.sync();
    for (let z = 0; z < 4; z++) if (!this.zoneDone[z] && t.zones[z] / this.mess.zoneTotal[z] <= 0.27) {
      this.zoneDone[z] = true; this.set({ zones: [...this.zoneDone] });
      if (this.pickQ) { this.gain(22); this.toast(`${ZONES[z]} sạch`, 'Liên hoàn: +22 Nộ'); } else { this.pickQ = 0.55; this.toast(`${ZONES[z]} sạch`, 'Chọn một bản năng'); }
      this.snd.zone();
    }
    if (t.all <= 0.001 && this.meta.mode==='classic') this.endRun();
  }
  private openPick() {
    const c = draw3(new Rng((this.rng.next() * 1e9) | 0), this.hud.s.ups); this.pickQ = 0; this.picks++;
    if (!c.length) return;
    this.input.eatTab = false; this.set({ phase: 'pick', choices: c });
  }
  choose(i: number) {
    const u = this.hud.s.choices[i]; if (!u || this.hud.s.phase !== 'pick') return;
    this.snd.pick(); u.apply?.(this.stats); if (u.time) this.time += u.time;
    if (u.hide) { let n = u.hide; for (const it of [...this.mess.items]) if (n > 0 && it.st === 'idle') { n--; const p = it.p.clone(); this.vfx.puffs.emit(p, { n: 2, size: 0.12, life: 0.35 }); it.st = 'fly'; it.a.copy(p); it.t = 0; it.T = 0.5; it.dir.set(0, 0.5, 0); } this.room.rug.scale.y = 7; }
    const ups = [...this.hud.s.ups, u.id], same = ups.filter((q) => UPGRADES.find((x) => x.id === q)!.el === u.el).length;
    this.set({ phase: 'play', choices: [], ups }); this.input.clear(); this.input.eatTab = true; this.inv = 0.7; this.flash(0.5, 8);
    if (same === 2) this.toast('Cộng hưởng', `Sau khi tung, ${ULTS.find((q) => q.el === u.el)!.name} hoàn lại 40 Nộ`);
  }
  private resonates(el: Elem) { return this.hud.s.ups.filter((q) => UPGRADES.find((x) => x.id === q)!.el === el).length >= 2; }

  fire(i = this.hud.s.ult) {
    this.usedUlts++; this.rage = this.resonates(ULTS[i].el) ? 40 : 0; this.manual = false; this.wasReady = false; this.combo += 5; this.comboT = 3;
    this.set({ phase: 'ult', phone: null, toast: null, tip: false }); this.sync();
    this.card(ULTS[i].kick, ULTS[i].name);
    [vacuumUlt, floodUlt, plateUlt][i](this);
    for(const e of this.enemyPort.active)this.enemyPort.hit(e,e.king?6:3,new THREE.Vector3(0,0,-1));
  }

  /* ------------------------------------------------------------------ play */

  private play(dt: number) {
    const { hero: h, input: I, stats: st, mess } = this, s0 = Math.ceil(this.time);
    this.time -= dt; const s1 = Math.ceil(this.time); if (s1 !== s0 && s1 >= 0) this.second(s1);
    if(!this.motherExtra.playTick(dt,this.combo,(h.act==='idle'||h.act==='run')&&!this.pickQ))return;
    this.specialCooldown=Math.max(0,this.specialCooldown-dt);this.syncMeta();
    const danger = inv(60, 0, this.time);
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.chainT -= dt; this.dashCd -= dt; this.inv -= dt; this.critCd -= dt; this.hold -= dt; this.gust = Math.max(0, this.gust - dt);
    this.gain(dt * (0.55 + danger * 1.5));

    const m = I.move(), moving = m.l > 0.12;
    if (h.act === 'hurt' && h.t > 0.4) h.go(moving ? 'run' : 'idle', 0.12);
    if (h.act === 'dash') {
      const k = clamp(1 - (h.t / this.dashD) ** 3); h.pos.addScaledVector(this.dashV, k * dt); this.vel.copy(this.dashV).multiplyScalar(k * 0.45);
      const n = mess.slide(h.pos, 0.62, st.scoop); if (n) { this.rig.shake(0.2); this.hitstop(0.022 * Math.min(2, n)); }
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
      this.washT -= dt; h.t += 0;
      if (this.washT <= 0) { this.washT = 0.13; const n = mess.wash(st.wash >= 3 ? 3 : 1); if (n) { this.snd.scrub(); this.rig.shake(0.12); if (Math.random() < 0.25) this.vfx.words.emit('SOẠT!', { x: SINK.x + rand(-0.6, 0.6), y: 1.9, z: SINK.z + 0.5 }, { h: 0.32, fill: '#c9f0ff', life: 0.4 }); } else this.hold = 0; }
      if (this.hold <= 0 && !I.isHeld('atk')) { h.go(moving ? 'run' : 'idle', 0.12); h.prop('broom'); }
      if (this.hud.s.left[2] === 0) { h.go('idle', 0.15); h.prop('broom'); }
    }
    const free = h.act === 'idle' || h.act === 'run', can = free || h.act === 'wash' || (h.act === 'atk' && h.t > ATTACKS[h.combo].cancel) || (h.act === 'dash' && h.t > this.dashD * 0.62);
    if (can) {
      if (this.rage >= 100 && I.take('ult', 300)) { this.fire(); return; }
      if (I.peek('dash') && this.dashCd <= 0) { I.take('dash'); this.dash(m); }
      else if (I.peek('atk')) { I.take('atk'); this.attack(m); }
      else if (h.act === 'wash' && I.isHeld('atk')) this.hold = 0.2;
    }
    const sp = 5.0 * (this.meta.mode==='classic'?(st.speed>1?1.9:1):st.speed), run = h.act === 'idle' || h.act === 'run';
    if (run) {
      if (moving) { if (h.act !== 'run') h.go('run', 0.1); h.yaw = dampAng(h.yaw, Math.atan2(m.x, m.y), 16, dt); } else if (h.act !== 'idle') h.go('idle', 0.16);
      h.prop('broom');
    }
    const tx = run && moving ? m.x * sp : 0, tz = run && moving ? m.y * sp : 0, ac = run ? 13 : h.act === 'hurt' ? 5 : 10;
    this.vel.x = damp(this.vel.x, tx, ac, dt); this.vel.z = damp(this.vel.z, tz, ac, dt);
    if (h.act !== 'dash') h.pos.addScaledVector(this.vel, dt);
    collide(h.pos, 0.27); h.speed = Math.hypot(this.vel.x, this.vel.z);
    h.wind.set(-this.vel.x * 0.55, 0.3, -this.vel.z * 0.55 + this.gust * 9);
    if (h.act === 'run') { const f = Math.floor(h.phase * 2); if (f !== this.foot) { this.foot = f; this.snd.step(0.8); if (h.speed > 3.6) { v1.set(h.pos.x, 0.03, h.pos.z); this.vfx.puffs.emit(v1, { n: 1, size: 0.1, spread: 0.08, vel: 0.4, up: 0.5, life: 0.38 }); } } }
    if (free) h.setFace(this.time < 25 ? 'sweat' : this.rage >= 100 ? 'rage' : this.combo > 0 ? 'fight' : 'calm');
    this.spdTo = h.act === 'dash' ? 0.55 : st.speed > 1 && h.speed > 7 ? 0.4 : 0;

    for (let i = this.shocks.length - 1; i >= 0; i--) { const q = this.shocks[i]; q.t -= dt; if (q.t > 0) continue; this.shocks.splice(i, 1); this.vfx.rings.emit(q.p, 2.3, [0.5, 0.95, 0.85]); const r = mess.strike(q.p, 0, 2.05, 4, 1, 0.5); r.hits.slice(0, 5).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7)); this.snd.poof(1); }
    for (let i = this.blades.length - 1; i >= 0; i--) {
      const b = this.blades[i]; b.t += dt; b.a -= dt; b.p.addScaledVector(b.d, 11 * dt);
      if (b.a <= 0) { b.a = 0.055; q1.setFromEuler(new THREE.Euler(0, b.yaw, 0)); this.vfx.arcs.emit(b.p.clone().addScaledVector(b.d, -0.9).setY(0.5), q1, -0.85, 0.85, 0.75, 1.25, [0.45, 1, 0.9], 0.2, 0); }
      const r = mess.strike(b.p, b.yaw, 0.85, 4, 1, 0.5); r.hits.slice(0, 2).forEach((p) => this.vfx.hitFx(p.setY(0.25), 0.7));
      if (b.t > 0.75) this.blades.splice(i, 1);
    }
    if (st.ally) { this.allyT -= dt; if (this.allyT <= 0 && !this.cat.running) { this.allyT = 3.2; this.catRun(); } }
    this.evT -= dt; if (this.evT <= 0 && this.time > 14) { this.evT = rand(23, 28); this.event(); }
    this.extraEvents.update(dt);

    // rage state
    const ready = this.rage >= 100;
    if (ready && !this.wasReady) {
      if (!this.manual) { const t = mess.tally(), w = [t.litter, t.stain, t.dish]; this.set({ ult: w.indexOf(Math.max(...w)) }); }
      this.snd.ready(); this.vfx.rings.emit(h.pos, 1.6, [1, 0.8, 0.25]); this.vfx.words.emit('NỘ!', { x: h.pos.x, y: 2.15, z: h.pos.z }, { h: 0.6, fill: '#ffd426' });
      this.vfx.sparks.emit({ x: h.pos.x, y: 0.8, z: h.pos.z }, { n: 16, k: SP.streak, size: 0.05, vel: 3, up: 5, life: 0.5, c: [1.3, 1, 0.35] });
    }
    this.wasReady = ready;
    // Preserve the original playable look: one-shot NỘ ring/sparks and the HUD are sufficient.
    // Its dormant additive hull saturates the toon post-process and flashes cyan/black.
    h.setAura(0);

    if (this.pickQ > 0) { this.pickQ -= dt; if (this.pickQ <= 0) { this.openPick(); if (this.hud.s.phase !== 'play') return; } }
    this.enemyTick(dt);this.checkZones();
    if (this.hud.s.phase === 'play' && this.time <= 0) { this.time = 0; this.sync(); this.endRun(); }
  }

  /* ------------------------------------------------------------------ frame */

  tick(rdt: number) {
    const s = this.hud.s;
    if (s.phase === 'load' || s.paused) return;
    const u = this.pipe.u;
    if (this.imp) { this.imp.t += rdt; const q = this.imp; if (q.t >= q.b[q.i][1]) { q.t = 0; q.i++; if (q.i >= q.b.length) { this.imp = null; G.uInk.value = 0; u.uImp.value = 0; } else { u.uImp.value = q.b[q.i][0]; u.uImpSeed.value += 3.7; } } }
    let dt = rdt;
    if (this.stop > 0) { this.stop -= rdt; dt = 0; }
    if (s.phase === 'pick' || s.phase==='shop') dt = 0;
    G.uTime.value += dt;

    if (s.phase === 'play') this.play(dt); else if (s.phase==='call') this.motherExtra.callTick(rdt); else if (this.seq) this.seq.update(dt);
    this.items?.update(dt,this.hud.s.phase==='play');
    const p = this.hud.s.phase, h = this.hero;
    h.update(h.act==='atk'?dt*this.items.attackSpeed:dt); this.mom.update(dt); this.cat.update(dt);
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
}
