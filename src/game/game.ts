/** Game director: modes, days, waves, combat, progression, and the hand-over to cutscenes. */
import * as THREE from 'three';
import { ultCosmos } from './cosmos';
import { ultSlippers } from './vault';
import { CALLS, callSeq, hangUp, hideMotherExtras, momGate, momOrbit, type MotherCallUi } from './mother-extra';
import { pan as wok, durianGeo } from './world/chores-extra';
import type { SideJob } from './store';
import { Stage } from './stage';
import { U } from './render/toon';
import { FX, Vfx } from './render/vfx';
import { Typo } from './render/typo';
import { Sfx } from './audio';
import { Input, type Action } from './input';
import { hud, type Banner, type Comic, type Mode, type Phase, type ShopItem, type Sms, type Toast } from './store';
import { CamRig } from './camera';
import { Field, type Item } from './world/field';
import { Enemies, BOSSES, type Enemy, type Kind } from './actors/enemies';
import { HeroCtl, ATK } from './hero';
import * as C from './actors/clips';
import { broom, bucket, foldedShirt, mop, slipper, vacuum } from './world/props';
import { dusterMesh, swatterMesh, type PickupKind } from './world/extra';
import { toonMesh } from './render/builder';
import { intro, momArrives, Seq, ultFlood, ultPlates, ultVacuum } from './cutscenes';
import { bossIntro, card, catVase, doomFinale, inspection, type Entrance } from './cinematics';
import { BIN, SINK } from './world/apartment';
import { Powers } from './powers';
import { RARITY, rollChoices, UPS, type Owned, type UpId } from './upgrades';
import { BANDS, checkAchievements, commit, meta, questProgress, rollQuests, today, type QuestKey } from './meta';

export type { UpId };
interface Wave { ev?: EvId; trash: number; stain: number; dish: number; bunny: number; roach?: number; mosq?: number; sock?: number; boss?: Kind; bossHp?: number }
type EvId = 'fan' | 'boba' | 'closet' | 'party' | 'delivery' | 'blackout' | 'karaoke' | 'tet' | 'boss' | 'gian';
const W = (trash: number, stain: number, dish: number, bunny: number, ev?: EvId, o: Partial<Wave> = {}): Wave => ({ trash, stain, dish, bunny, ev, ...o });
const PLANS: Record<number, Wave[]> = {
  3: [W(42, 8, 18, 3), W(32, 4, 0, 2, 'gian', { roach: 3 }), W(24, 5, 12, 2, 'boss', { boss: 'king', bossHp: 14 })],
  5: [W(44, 8, 18, 3), W(34, 4, 0, 3, 'fan', { roach: 2 }), W(18, 11, 10, 2, 'boba', { mosq: 2 }), W(42, 3, 0, 3, 'closet', { sock: 1 }), W(28, 6, 12, 2, 'boss', { boss: 'golem', bossHp: 34 })],
  10: [W(44, 8, 18, 3), W(34, 4, 0, 3, 'fan', { roach: 2 }), W(18, 11, 10, 3, 'boba', { mosq: 2 }), W(42, 3, 0, 3, 'closet', { sock: 1 }), W(26, 6, 10, 2, 'boss', { boss: 'king', bossHp: 20 }), W(40, 8, 20, 4, 'party', { roach: 3 }), W(40, 5, 0, 3, 'karaoke', { mosq: 2, sock: 1 }), W(24, 13, 12, 3, 'blackout', { roach: 3 }), W(34, 8, 16, 3, 'boss', { boss: 'washer', bossHp: 50 })],
};
export const RANKS = [0, 10, 25, 45, 75, 120, 200];
export const RANK_NAMES = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
const BOSS_ORDER: Kind[] = ['king', 'golem', 'washer', 'queen'];
const BOSS_HP: Record<string, number> = { king: 16, golem: 36, washer: 44, queen: 40 };
const BOSS_NAME: Record<string, [string, string, string, string]> = {
  king: ['VUA BỤI', 'Trùm cuối gầm giường, 3 năm chưa quét', 'THE DUST KING', 'Lord of under-the-bed, unswept since 2022'],
  golem: ['BÁT ĐĨA YÊU QUÁI', '“Để đấy tí con rửa” – đã 4 ngày', 'THE DISH GOLEM', '"I\'ll wash it later" — 4 days ago'],
  washer: ['MÁY GIẶT QUỶ', 'Nuốt một chiếc tất, muốn thêm chiếc nữa', 'WASHER DEMON', 'Ate one sock. Wants the other.'],
  queen: ['GIÁN CHÚA', 'VÀ NÓ BIẾT BAY.', 'ROACH QUEEN', 'AND IT CAN FLY.'],
};
type SmsDef = [string, string, string, string, string, string];
const SMS: SmsDef[] = [
  ['Con cắm cơm chưa?', 'Rồi ạ mẹ yêu!', 'Cơm nào cơ ạ?', 'Did you start the rice?', 'Yes, dear Mum!', 'What rice?'],
  ['Con đang làm gì đấy?', 'Đang học bài ạ', 'Đang leo rank ạ', 'What are you doing?', 'Studying!', 'Ranked match'],
  ['Mẹ mua trà sữa nhé?', 'Thôi mẹ giữ tiền ạ', 'MUA LIỀN FULL TOPPING', 'Want bubble tea?', 'Save your money, Mum', 'FULL TOPPINGS NOW'],
  ['Phơi quần áo chưa?', 'Dạ đang phơi!', 'Trời mưa mà mẹ', 'Hung the laundry?', 'Doing it now!', "But it's raining"],
  ['Tắt bếp chưa con?', 'Con tắt rồi ạ', 'Bếp nào???', 'Is the stove off?', 'Turned it off!', 'What stove???'],
  ['Gặp cô Tư, tí mẹ về', 'Mẹ cứ tám thoải mái ạ 😇', 'Mẹ về lẹ đi', 'Met Auntie, back soon', 'Take your time! 😇', 'Hurry home'],
  ['Ba mày đâu?', 'Ba đi công chuyện ạ', 'Ba trốn gầm giường', "Where's your dad?", 'Out on errands', 'Hiding under the bed'],
  ['Điểm thi bao nhiêu rồi?', 'Mẹ ơi sóng yếu quá…', 'Dạ 3 điểm ạ', "How was the exam?", 'Bad signal, Mum…', 'I got a 3'],
  ['Nhà có sạch không đấy?', 'Sạch bong kin kít ạ', 'Định nghĩa "sạch" đi mẹ', 'Is the house clean?', 'Squeaky clean!', 'Define "clean"'],
];
const TRACK: [string, string][][] = [
  [['Mẹ đang ở chợ Bà Chiểu', 'Mum is at the market'], ['Mẹ đang đổ xăng', 'Mum is getting gas'], ['Mẹ đang ở tiệm làm tóc', "Mum's at the salon"]],
  [['Đang trả giá 2 ngàn rau muống', 'Haggling over 2 cents of greens'], ['Đang chọn cá, bấm thử cả chợ', 'Poking every fish'], ['Ăn thử 7 loại xoài', 'Sampling 7 mangoes']],
  [['Gặp cô Tư… bắt đầu tám', 'Met Auntie… gossip begins'], ['Kể chuyện con nhà bác Năm', 'Praising a neighbour kid']],
  [['Đang dắt xe đầu hẻm', 'Wheeling into the alley']],
  [['ĐÃ VÀO HẺM!', 'IN THE ALLEY!']],
  [['ĐANG LÊN CẦU THANG!!', 'ON THE STAIRS!!']],
  [['TIẾNG CHÌA KHOÁ…', 'JINGLING KEYS…']],
];
const QUOTES: [string, string][] = [
  ['“Hôm nay ngoan thế, làm hỏng cái gì rồi đúng không?”', '"So helpful today… what did you break?"'],
  ['“Cũng được. Mai nhớ lau cả trần nhà.”', '"Fine. Tomorrow, do the ceiling."'],
  ['“Sạch đấy. Thế cơm đâu?”', '"Clean. So where is the rice?"'],
  ['“Mẹ tự hào quá, quay video gửi cả họ!”', '"So proud. Sending this to the family group!"'],
  ['“Sao bình thường không làm thế?!”', '"Why don\'t you ALWAYS do this?!"'],
];

const FAIL_QUOTES: [string,string][] = [
  ['“MỘT! Mẹ đếm đến BA đấy!”','“ONE! I count to THREE!”'],
  ['“HAI! HAI RƯỠI...”','“TWO! TWO AND A HALF...”'],
  ['“BA!!!”','“THREE!!!”'],
];

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V(), _d = V();
const clamp = THREE.MathUtils.clamp;

function seeded(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

export class Game {
  stage: Stage; sfx = new Sfx(); vfx = new Vfx(); typo = new Typo(); input: Input; cam: CamRig;
  field!: Field; enemies!: Enemies; hero!: HeroCtl; powers!: Powers;
  phase: Phase = 'loading'; mode: Mode = 'endless'; now = 0; time = 180; total = 180; hitstop = 0; private slow = 1; private slowT = 0; seq: Seq | null = null;
  up: Owned = {}; stat = { speed: 5.4, aspd: 1, range: 1, flow: 1, enemy: 1, clock: 1, coin: 1, score: 1 };
  private tools: Record<string, THREE.Object3D> = {}; private timers: { t: number; f: () => void }[] = []; private wave = 0; private plan: Wave[] = PLANS[3]; private waveLock = 0;
  cosmos = 0;
  private durian = { mesh: null as THREE.Mesh|null, mode: 'idle' as 'idle'|'fall'|'rest'|'fly', t: 0, progress: 0, velocity: new THREE.Vector3() };
  private job: SideJob|null = null;
  private jobAt = 16;
  private jobResult = 0;
  private jobNumber = 0;
  private callAt = 46;
  private callData: MotherCallUi|null=null;
  private callReturn: {p:THREE.Vector3; yaw:number}|null=null;
  private callElapsed=0;
  private callReact=0;
  private planned = 1; private done = 0; cleaned = 0; day = 1; minutes = 3;
  hp = 5; maxHp = 5; counts = 0; coins = 0; score = 0; level = 1; xp = 0; private pendingPicks = 0; private rerolls = 0; private revived = false;
  private combo = 0; private comboT = 0; private best = 0; flow = 0; private impactCd = 0; private ults = 0; private kills = 0; private bosses = 0; private perfects = 0; private dishes = 0; private roachKills = 0; private playSec = 0;
  private bid = 0; private tid = 0; private tickS = 99; private gloss = 0; private glossTo = 0; private hudT = 0; private mapT = 0; private achT = 4; private raf = 0; private last = 0; private ms = 16; private msN = 0;
  private folds: { m: THREE.Object3D; to: Item | null; hops: number; on: boolean; t: number }[] = [];
  private buffs: Record<string, number> = {}; private smsT = 18; private smsId = 0; private trackPick = 0;
  private enemyCd = new WeakMap<Enemy, number>(); private sinceFlow = 0; private karaT = 0; private rnd: () => number = Math.random; private mutator = '';
  bucket!: THREE.Object3D; momSlipper!: THREE.Object3D; private disposed = false; auto = true; private cleanS = 0; private w = 1280; private h = 720; private pr = 1;
  /** DOM overlay for floating numbers and off-screen arrows, plus the radar canvas */
  layer: HTMLElement | null = null; radar: HTMLCanvasElement | null = null; private marks: HTMLElement[] = []; private shopStock: ShopItem[] = []; private lastPortraitHurt = 0;

  constructor(public canvas: HTMLCanvasElement, root: HTMLElement) {
    this.stage = new Stage(canvas); this.input = new Input(root); this.cam = new CamRig(this.stage.camera);
    this.input.onPress = (a) => this.press(a); this.input.anyKey = () => this.unlockAudio();
  }

  private unlockAudio() {
    const first = !this.sfx.ctx;
    this.sfx.musicVol = meta.settings.music; this.sfx.sfxVol = meta.settings.sfx; this.sfx.muted = meta.settings.muted;
    this.sfx.unlock();
    if (first && this.sfx.ctx && this.phase === 'title') this.sfx.music?.start(0);
  }
  applySettings() {
    const s = meta.settings;
    this.sfx.setMuted(s.muted); this.sfx.setVolume(s.music, s.sfx); this.cam.shakeOn = s.shake;
    hud.set({ lang: s.lang, muted: s.muted });
    if (this.stage.post) {
      if (s.quality === 'low') { this.stage.scale = 0.66; this.stage.post.samples = 0; this.resize(); }
      else if (s.quality === 'high') { this.stage.scale = 1; this.stage.post.samples = 4; this.resize(); }
    }
  }
  tr(vi: string, en: string) { return meta.settings.lang === 'vi' ? vi : en; }
  has(id: UpId) { return this.up[id] ?? 0; }

  async init() {
    rollQuests();
    await this.stage.load((v) => hud.set({ progress: v })); if (this.disposed) return;
    const s = this.stage.scene;
    this.field = new Field(this.stage.apt.colliders); this.enemies = new Enemies(this.field); this.hero = new HeroCtl(this); this.powers = new Powers(this);
    s.add(this.field.group, this.enemies.group, this.powers.group, this.vfx.group, this.typo.group);
    this.tools = { choi: broom(), launha: mop(), vot: swatterMesh(), longga: dusterMesh(), chao: wok(), mop: mop(), vacuum: vacuum() };
    this.tools.launha.scale.setScalar(1.14);
    for (const k in this.tools) this.stage.hero.weapon.add(this.tools[k]); this.useTool('broom');
    this.bucket = bucket(); this.bucket.visible = false; this.momSlipper = toonMesh(slipper(true, '#f4e7bb', 1), { layer: 2, outline: 2.2 }); this.momSlipper.visible = false; s.add(this.bucket, this.momSlipper);
    for (let i = 0; i < 12; i++) { const m = foldedShirt(i); m.visible = false; s.add(m); this.folds.push({ m, to: null, hops: 0, on: false, t: 0 }); }
    this.typo.prewarm([['XOẸT!', '#ffc928', '#ff7a2a'], ['RÚT!', '#ffffff', '#b9a4ff'], ['KÉT... SÁNG!', '#8ff0ff', '#2fa8d8'], ['ĐING!', '#fff6c9', '#ffc928'], ['BỐP!', '#ff6a3c', '#d8281f'], ['RẦM!', '#ff6a3c', '#d8281f'], ['3 ĐIỂM!', '#fff6c9', '#ffc928']]);
    this.stage.noReflect.push(this.vfx.group, this.typo.group, this.field.group.children[this.field.group.children.length - 1]);
    this.resize(); this.applySettings(); this.wear();
    this.makePortraits();
    this.title();
  }
  dispose() { this.disposed = true; cancelAnimationFrame(this.raf); this.sfx.stopLoops(); this.sfx.music?.stop(); this.input.dispose(); this.stage.renderer.dispose(); }
  run() {
    this.last = performance.now();
    // rAF timestamps can lag performance.now() after a stall: never let time run backwards
    const f = (t: number) => { this.raf = requestAnimationFrame(f); const d = Math.max(0, (t - this.last) / 1000); this.last = Math.max(t, this.last); if (!this.auto || document.hidden) return; this.frame(Math.min(d, 0.05)); this.draw(); this.perf(d * 1000); };
    this.raf = requestAnimationFrame(f);
  }
  resize(w = this.w, h = this.h, pr = this.pr) { this.w = w; this.h = h; this.pr = pr; this.stage.resize(w, h, pr); }
  private perf(ms: number) { if (ms > 200) return; this.ms += (ms - this.ms) * 0.06; if (++this.msN < 70) return; const s = this.stage; if (meta.settings.quality === 'auto') { if (this.ms > 23 && s.scale > 0.5) { s.scale = Math.max(0.5, s.scale * 0.84); if (s.scale < 0.8) s.post.samples = 2; this.resize(); this.msN = 0; } else if (this.ms < 10.5 && s.scale < 1) { s.scale = Math.min(1, s.scale * 1.12); this.resize(); this.msN = -500; } } if (this.msN > 90) { this.msN = 70; hud.set({ fps: Math.round(1000 / this.ms) }); } }

  /** headband colour from the wardrobe */
  wear() {
    const col = BANDS.find((b) => b.id === meta.band)!.color;
    const band = this.stage.hero.parts.band?.material as THREE.ShaderMaterial | undefined;
    band?.uniforms.uColor.value.set(col);
    for (const r of this.stage.ribbons) (r.mesh.material as THREE.ShaderMaterial).uniforms.uColor.value.set(col);
  }

  /** little face shots of the real 3D actors for the UI, so the art never drifts */
  private makePortraits() {
    const st = this.stage, out: Record<string, string> = {};
    const cv = document.createElement('canvas'); cv.width = cv.height = 192; const c = cv.getContext('2d');
    if (!c) return;
    const shoot = (key: string, who: 'hero' | 'mom', face: Record<string, number>) => {
      const r = who === 'hero' ? st.hero : st.mom;
      r.root.visible = true; (who === 'hero' ? st.mom : st.hero).root.visible = false;
      r.root.position.set(-4.4, 0, 0.9); r.root.rotation.set(0, 0, 0); r.autoBlink = false;
      r.anim.play(who === 'hero' ? C.idle : C.momStand, 0); r.setFace(face, true);
      r.update(0.001, 0.8); r.update(0.3, 0.8);
      const head = r.bonePos('head', V());
      st.camera.position.set(head.x + 0.12, head.y + (who === 'mom' ? -0.12 : 0.08), head.z + 1.02); st.camera.lookAt(head.x, head.y + (who === 'mom' ? 0.035 : 0.05), head.z); st.camera.fov = who === 'mom' ? 25 : 23; st.camera.updateProjectionMatrix(); st.camera.updateMatrixWorld();
      st.shadowFocus.copy(r.root.position); st.apt.update(0, st.camera); st.updateRibbons(1 / 60, U.uTime.value); st.post.update(0); st.render();
      const S = Math.min(this.canvas.width, this.canvas.height);
      c.clearRect(0, 0, 192, 192); c.drawImage(this.canvas, (this.canvas.width - S) / 2, (this.canvas.height - S) / 2, S, S, 0, 0, 192, 192);
      out[key] = cv.toDataURL('image/jpeg', 0.86); r.autoBlink = true;
    };
    st.ribbons.forEach((r) => (r.mesh.visible = true));
    shoot('heroNormal', 'hero', { BRW_Angry: 0.5, MTH_Fun: 0.5 });
    shoot('heroHappy', 'hero', { EYE_Joy: 1, MTH_Joy: 1 });
    shoot('heroWorry', 'hero', { BRW_Sorrow: 1, MTH_O: 0.7, EYE_Surprised: 0.6 });
    shoot('heroHurt', 'hero', { EYE_Close: 1, MTH_A: 1, BRW_Sorrow: 1 });
    shoot('heroFire', 'hero', { BRW_Angry: 1, EYE_Angry: 0.6, MTH_A: 0.5 });
    st.ribbons.forEach((r) => (r.mesh.visible = false));
    shoot('momCalm', 'mom', { MTH_Fun: 0.4 });
    shoot('momAngry', 'mom', { BRW_Angry: 1, EYE_Angry: 0.9, MTH_Angry: 1 });
    shoot('momJoy', 'mom', { EYE_Joy: 1, MTH_Joy: 1 });
    st.ribbons.forEach((r) => (r.mesh.visible = true));
    st.mom.root.visible = false; st.hero.root.visible = true;
    hud.set({ portraits: out });
  }

  setPhase(p: Phase) { this.phase = p; hud.set({ phase: p }); }
  after(t: number, f: () => void) { this.timers.push({ t, f }); }
  slowmo(k: number, t: number) { this.slow = k; this.slowT = t; }
  /** 0.1 s of dead silence and a frozen frame, then the hit lands */
  beat(f: () => void, pre = 0.1, hold = 0.1) { this.sfx.silence(pre); this.hitstop = Math.max(this.hitstop, pre + hold); this.after(pre, f); }
  focus(p: THREE.Vector3) { const v = _d.copy(p).project(this.stage.camera); (this.stage.post.u.uFocus.value as THREE.Vector2).set(clamp(v.x * 0.5 + 0.5, 0.1, 0.9), clamp(v.y * 0.5 + 0.5, 0.1, 0.9)); }
  banner(title: string, sub: string, tone: Banner['tone']) { hud.set({ banner: { id: ++this.bid, title, sub, tone } }); }
  useTool(k: 'broom' | 'mop' | 'vacuum' | 'none') { const key = k === 'broom' ? meta.weapon : k; for (const n in this.tools) this.tools[n].visible = n === key; }
  toast(icon: string, title: string, sub: string) {
    const t: Toast = { id: ++this.tid, icon, title, sub };
    hud.set({ toasts: [...hud.s.toasts.slice(-3), t] });
    setTimeout(() => hud.set({ toasts: hud.s.toasts.filter((x) => x.id !== t.id) }), 3800);
  }
  private quest(k: QuestKey, n: number) { for (const q of questProgress(k, n)) { this.sfx.tada(); this.toast('📋', this.tr('Hoàn thành nhiệm vụ!', 'Quest complete!'), `+${q.reward} 🪙`); commit(); } }
  private achievements() { for (const a of checkAchievements()) { this.sfx.levelup(); this.toast(a.icon, meta.settings.lang === 'vi' ? a.vi[0] : a.en[0], `${this.tr('Huy hiệu mới', 'Achievement')} · +${a.reward} 🪙`); } }

  /* ------------------------------------------------------------------ floating numbers */
  popup(text: string, at: THREE.Vector3, cls = '') {
    const l = this.layer; if (!l || l.childElementCount > 40) return;
    const v = _d.copy(at).project(this.stage.camera); if (v.z > 1) return;
    const el = document.createElement('div'); el.className = 'pop ' + cls; el.textContent = text;
    el.style.left = `${(v.x * 0.5 + 0.5) * 100 + (Math.random() - 0.5) * 2}%`; el.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
    l.appendChild(el); setTimeout(() => el.remove(), 850);
  }

  /* ------------------------------------------------------------------ flow */
  private clearWorld() {
    hideMotherExtras(this);
    this.callAt=42+this.rnd()*18;this.callData=null;this.callReturn=null;this.callElapsed=0;this.callReact=0;
    hud.set({call:null,callOutcome:null});
    if (this.durian.mesh) this.durian.mesh.visible=false;
    this.durian.mode='idle'; this.durian.t=0; this.durian.progress=0;
    this.job=null; this.jobAt=16; this.jobResult=0; this.jobNumber=0;
    hud.set({job:null});
    this.enemies.clear(); this.field.clear(); this.vfx.clear(); this.typo.clear(); this.powers.reset(); this.folds.forEach((f) => { f.on = false; f.m.visible = false; });
    this.stage.mom.root.visible = false; if (this.stage.apt.setDoor(0)) this.stage.shadows.staticDirty = true; this.stage.shadows.staticDirty = true;
    this.enemies.group.visible = true; this.powers.group.visible = true;
  }
  private heroReset() {
    const r = this.stage.hero; r.silhouette(0); r.parts.extra.visible = false; r.root.visible = true; r.autoBlink = true; r.drawings = 0; r.parts.gloveL?.position.set(0, 0, 0);
    for (const n of ['iris', 'hilite', 'white', 'line', 'lash']) if (r.parts[n]) r.parts[n].visible = true;
  }
  title() {
    this.setPhase('title'); this.seq = null; this.timers = []; this.hitstop = 0; this.slowT = 0; this.up = {}; this.buffs = {}; this.mutator = '';
    this.clearWorld(); this.resetPost(); this.heroReset(); this.glossTo = this.gloss = 0; U.uWash.value.w = -1; this.cleanS = 0; U.uClean.value = 0; this.recalc();
    for (let i = 0; i < 6; i++) this.field.scatter(9); for (let i = 0; i < 9; i++) this.field.addStain(); this.field.addDishes(18); for (const it of this.field.items) if (Math.hypot(it.p.x + 1.2, it.p.z - 1.9) < 0.6) it.p.x += 1.3;
    this.hero.reset(); this.hero.p.set(-1.2, 0, 1.9); this.hero.yaw = 0.42; this.hero.st = 'lock'; this.useTool('broom'); this.stage.hero.anim.play(C.idle, 0); this.stage.hero.setFace({ BRW_Angry: 0.7, MTH_Fun: 0.7 }, true); this.stage.apt.setClock(3); this.hero.sync();
    this.powers.catP.set(-0.55, 0, 2.05); this.powers.cat.position.copy(this.powers.catP); this.powers.cat.rotation.y = -0.4;
    if (this.sfx.ctx) { this.sfx.stopLoops(); this.sfx.music?.stop(); if (this.sfx.music) this.sfx.music.tr = 0; this.sfx.music?.start(0); }
    hud.set({ result: null, upgrades: {}, combo: 0, banner: null, caption: '', phone: false, skip: false, boss: null, near: '', sms: null, card: null, comic: null, report: null, shop: [], toasts: [], buffs: [] });
    this.marks.forEach((m) => (m.style.display = 'none'));
  }

  start(mode: Mode, minutes = 3, withIntro = true) {
    this.unlockAudio(); rollQuests();
    this.mode = mode; this.minutes = minutes; this.day = 1; this.wave = 0; this.up = {}; this.buffs = {}; this.mutator = '';
    this.rnd = mode === 'daily' ? seeded('daily-' + today()) : Math.random;
    this.cosmos = 0; this.cleaned = 0; this.done = 0; this.planned = 1; this.combo = this.best = this.ults = this.kills = this.bosses = this.perfects = this.dishes = this.roachKills = 0; this.playSec = 0;
    this.flow = 0; this.coins = 0; this.score = 0; this.level = 1; this.xp = 0; this.pendingPicks = 0; this.counts = 0; this.revived = false; this.rerolls = 1 + meta.perm.doi;
    this.waveLock = 0; this.impactCd = 0; this.timers = []; this.hitstop = 0; this.slowT = 0; this.tickS = 99; this.glossTo = this.gloss = 0; U.uWash.value.w = -1; this.cleanS = 0; this.smsT = 20;
    meta.stats.runs++; commit();
    this.clearWorld(); this.resetPost(); this.heroReset(); this.wear(); this.recalc(); this.maxHp = 5 + meta.perm.tim; this.hp = this.maxHp;
    if (mode === 'classic') { this.total = this.time = minutes * 60; this.plan = PLANS[minutes]; this.planned = this.plan.reduce((a, w) => a + w.trash + w.stain + w.dish, 0); this.spawnWave(this.plan[0], false); }
    else this.setupDay();
    this.hero.reset(); this.useTool('broom'); this.stage.honeySlippers.forEach((s) => (s.visible = false)); this.stage.heroSlippers.forEach((s) => (s.visible = true));
    hud.set({ mode, minutes, upgrades: {}, result: null, waves: this.plan.length, wave: 1, day: 1, boss: null, combo: 0, flow: 0, hint: 0, caption: '', counts: 0, coins: 0, score: 0, level: 1, xp: 0, cosmos: 0, report: null, shop: [], sms: null });
    this.sfx.music?.stop();
    if (withIntro) { this.setPhase('intro'); this.play(intro(this), 'intro'); } else this.go();
  }
  /** intro finished: hand control to the player */
  go() {
    this.seq = null; this.useTool('broom'); this.hero.st = 'free'; this.hero.p.set(-1.4, 0, 1.7); this.hero.yaw = 0.3; this.resetPost(); this.stage.hero.anim.play(C.idle, 0.1); this.hero.sync(); this.setPhase('play'); this.cam.leaveCut();
    this.sfx.music?.stop(); this.sfx.music?.start(1); this.input.clear(); hud.set({ skip: false, hint: 1 });
    if (this.mode !== 'classic') this.dayCard();
  }
  play(s: Seq, phase: Phase = 'cut') { this.seq = s; this.hero.st = 'lock'; this.setPhase(phase); hud.set({ skip: s.skippable, sms: null, banner: null }); this.marks.forEach((m) => (m.style.display = 'none')); }
  skip() { if(this.phase==='call'){this.answerCall(-1,true);return;} if (this.seq?.skippable && this.seq.t > 0.35) { this.timers = []; this.hitstop = 0; this.stage.post.impact([]); this.seq.skip(); } }

  private press(a: Action) {
    this.unlockAudio();
    if(this.phase==='call'){
      if(a==='u1'||a==='u2'||a==='u3')this.answerCall(+a[1]-1);
      else if(a==='pause'||a==='skip')this.answerCall(-1,true);
      return;
    }
    if (a === 'pause') { if (this.phase === 'play') this.pause(true); else if (this.phase === 'pause') this.pause(false); else if (this.seq) this.skip(); }
    // mashing attack from the fight must not eat the cutscene that follows it
    if (this.seq && a === 'skip') this.skip();
    if (this.phase === 'pick' && (a === 'u1' || a === 'u2' || a === 'u3')) this.choose(hud.s.picks[+a[1] - 1]);
    if (this.phase === 'play' && (a === 'sms1' || a === 'sms2')) this.answer(a === 'sms1' ? 0 : 1);
  }
  pause(on: boolean) {
    if (on && this.phase === 'play') { this.setPhase('pause'); this.sfx.music?.stop(0.02); this.input.reset(); }
    else if (!on && this.phase === 'pause') { this.setPhase('play'); this.sfx.music?.start(this.time < 20 ? 3 : 1); this.input.clear(); }
  }
  quit() { if (this.phase === 'play' || this.phase === 'pause' || this.phase === 'shop') { this.bankRun(false); } this.title(); }
  resetPost() { const u = this.stage.post.u; u.uLetter.value = 0; u.uSpeed.value = 0; u.uRB.value = 0; u.uCA.value = 0; u.uDof.value.y = 0; u.uPanels.value = 0; u.uCut.value = 0; u.uDanger.value = 0; u.uVig.value = 0.34; u.uGray.value = 0; u.uDark.value=0; (u.uMood.value as THREE.Vector4).set(1,1,1,0); this.stage.post.impact([]); (u.uFade.value as THREE.Vector4).set(0.05, 0.04, 0.08, 0); }

  /* ------------------------------------------------------------------ days (endless) */
  private dayLength() { return Math.min(96, 58 + this.day * 3.5) + meta.perm.gio * 4 + this.has('tam') * 3 - (this.mutator === 'early' ? 12 : 0); }
  private goal() { return this.mode === 'classic' ? 1 : Math.min(0.9, 0.6 + (this.day - 1) * 0.025); }
  /** later days: monsters move faster */
  private heat() { return this.mode === 'classic' ? 1 : 1 + Math.min(0.7, Math.max(0, this.day - 4) * 0.06); }
  private setupDay() {
    const d = this.day, r = this.rnd;
    this.mutator = d >= 4 && r() < 0.55 ? ['gian', 'double', 'early', 'tet'][Math.floor(r() * 4)] : '';
    this.total = this.time = this.dayLength(); this.wave = 0; this.done = 0; this.tickS = 99; this.trackPick = Math.floor(r() * 6);
    const nw = d === 1 ? 2 : d < 8 ? 3 : d < 14 ? 4 : 5, dbl = this.mutator === 'double' ? 1.3 : 1;
    const events: EvId[] = ['fan', 'boba', 'closet', 'party', 'delivery', 'blackout', 'karaoke', 'tet', 'gian', 'fan', 'closet'];
    const bossDay = d % 3 === 0, bossIdx = Math.floor(d / 3) - 1, cyc = Math.floor(bossIdx / 4);
    this.plan = Array.from({ length: nw }, (_, i) => {
      const ev = i === 0 ? undefined : bossDay && i === nw - 1 ? 'boss' as const : events.splice(Math.floor(r() * events.length), 1)[0];
      const w: Wave = W(Math.round(Math.min(56, 16 + d * 3.4) * dbl), Math.min(12, 2 + Math.floor(d * 0.8)), i === 0 || d % 2 === 0 ? Math.min(24, 5 + Math.round(d * 1.5)) : 0, Math.min(5, 1 + Math.floor(d / 3)), ev, {
        roach: d >= 2 ? Math.min(6, Math.floor(d / 2)) + (this.mutator === 'gian' ? 2 : 0) : 0,
        mosq: d >= 3 ? Math.min(4, Math.floor((d - 1) / 3)) : 0,
        sock: d >= 4 && i > 0 ? Math.min(3, Math.floor((d - 1) / 4)) : 0,
      });
      if (ev === 'boss') { w.boss = BOSS_ORDER[bossIdx % 4]; w.bossHp = Math.round(BOSS_HP[w.boss] * (1 + cyc * 0.8 + Math.max(0, d - 6) * 0.1)); w.trash = Math.round(w.trash * 0.6); }
      return w;
    });
    this.planned = this.plan.reduce((a, w) => a + w.trash + w.stain + w.dish, 0);
    this.spawnWave(this.plan[0], false);
    hud.set({ day: d, waves: nw, wave: 1, goal: this.goal() });
  }
  private dayCard() {
    const boss = this.plan.find((w) => w.boss);
    const mut: Record<string, [string, string]> = { gian: ['Đại dịch gián!', 'Roach plague!'], double: ['Rác nhân đôi, điểm nhân đôi', 'Double mess'], early: ['Mẹ về sớm! Điểm x1.5', 'Mum early! Score x1.5'], tet: ['Tết đến: xu x2', 'Lunar New Year: coins x2'] };
    const sub = this.mutator ? this.tr(...mut[this.mutator]) : boss ? this.tr('Cảnh báo: hôm nay có TRÙM', 'Warning: BOSS today') : this.tr(`Đạt ${Math.round(this.goal() * 100)}% sạch trước khi mẹ về`, `Reach ${Math.round(this.goal() * 100)}% clean before Mum`);
    card(this.mode === 'daily' ? this.tr('THỬ THÁCH HÔM NAY', 'DAILY CHALLENGE') : this.tr('CHỦ NHẬT VÔ TẬN', 'ENDLESS SUNDAY'), this.tr(`NGÀY ${this.day}`, `DAY ${this.day}`), sub, 'day');
    const id = hud.s.card?.id;
    this.after(2.2, () => { if (hud.s.card?.id === id) hud.set({ card: null }); });
    this.sfx.drum(1);
  }

  private spawnWave(w: Wave, rain: boolean) {
    this.field.scatter(w.trash, rain); for (let i = 0; i < w.stain; i++) this.field.addStain(); if (w.dish && this.field.dishLeft + w.dish < 40) this.field.addDishes(w.dish); else this.planned -= w.dish;
    const day = this.mode === 'classic' ? this.wave + 1 : this.day;
    const add = (k: Kind, n: number, hp: number) => { for (let i = 0; i < n; i++) if (this.enemies.list.length < Math.min(22, 12 + day)) { this.enemies.spawn(k, this.hero?.p ?? V(), hp); this.planned++; } };
    add('bunny', w.bunny, 2 + Math.floor(day / 5));
    add('roach', w.roach ?? 0, 1 + Math.floor(day / 8));
    add('mosquito', w.mosq ?? 0, 1);
    add('sock', w.sock ?? 0, 3 + Math.floor(day / 5));
  }
  private nextWave() {
    this.wave++; const w = this.plan[this.wave];
    const T: Record<EvId, [string, string, string, string]> = {
      fan: ['GIÓ LỐC TỪ QUẠT!', 'Rác cả xóm bay vào nhà', 'FAN TORNADO!', "The whole block's trash blows in"],
      boba: ['TRÀ SỮA VỠ ĐÊ!', 'Lau sàn ngay, dính lắm', 'BOBA FLOOD!', 'Mop before it sets'],
      closet: ['TỦ ĐỒ SẬP!', 'Quần áo rơi như mưa', 'CLOSET COLLAPSE!', "It's raining laundry"],
      party: ['ĐÁM BẠN GHÉ CHƠI!', 'Ăn xong… không ai dọn', 'FRIENDS DROPPED BY!', 'They ate. They left.'],
      delivery: ['SHIPPER TỚI!', '“Chị ơi ra lấy hàng”: hộp bay, đồ rơi', 'DELIVERY!', 'Boxes everywhere, goodies too'],
      blackout: ['CÚP ĐIỆN!', 'Dọn trong bóng tối, lũ gián thích lắm', 'BLACKOUT!', 'The roaches love the dark'],
      karaoke: ['HÀNG XÓM HÁT KARAOKE!', '♪ Nộ khí tăng x1.5 theo nhịp bolero ♪', 'KARAOKE NEIGHBOUR!', '♪ Gauge x1.5 to the beat ♪'],
      tet: ['LÌ XÌ TỪ TRÊN TRỜI!', 'Nhặt xu lẹ kẻo mẹ tịch thu', 'RAINING RED ENVELOPES!', 'Grab coins before Mum does'],
      gian: ['GIÁN!!! NÓ BIẾT BAY!!!', 'Bình tĩnh. BÌNH TĨNH!!!', 'ROACHES!!! THEY FLY!!!', 'Stay calm. STAY CALM!!!'],
      boss: ['CÓ BIẾN!', 'Thứ gì đó đang tới…', 'UH OH!', 'Something is coming…'],
    };
    const ev = w.ev ?? 'fan', [a, b, c, d] = T[ev];
    hud.set({ wave: this.wave + 1 }); this.waveLock = 4;
    if (w.boss) { this.spawnWave(w, true); this.summonBoss(w.boss, w.bossHp ?? 16); return; }
    this.banner(this.tr(a, c), this.tr(b, d), 'wave'); this.sfx.rise(0.7);
    this.after(0.7, () => {
      this.sfx.slam(); this.cam.shake(0.75); this.spawnWave(w, true);
      if (ev === 'delivery') for (let i = 0; i < 4; i++) this.powers.drop((['banhmi', 'trada', 'dongho', 'com', 'namcham', 'depvang'] as PickupKind[])[Math.floor(Math.random() * 6)], _a.set(...this.spotXYZ()));
      if (ev === 'tet') for (let i = 0; i < 16; i++) this.powers.drop('xu', _a.set(...this.spotXYZ()), 3);
      if (ev === 'blackout') this.buffs.blackout = 11;
      if (ev === 'karaoke') this.buffs.karaoke = 12;
      if (ev === 'gian') this.typo.say(this.tr('AAAAA!!!', 'AAAAA!!!'), V(this.hero.p.x, 2.2, this.hero.p.z), { size: 0.6, fill: '#ffffff', fill2: '#ff6a3c', front: true });
    });
  }
  private spotXYZ(): [number, number, number] { const [x, z] = this.field.spot(0.4); return [x, 0.5, z]; }
  private summonBoss(kind: Kind, hp: number) {
    const e = this.enemies.spawn(kind, this.hero.p, hp); this.planned += 6;
    const [vn, vs, en, es] = BOSS_NAME[kind];
    this.after(0.35, () => { if (this.phase === 'play' && e.st !== 'dead') { this.input.clear(); this.play(bossIntro(this, e, this.tr(vn, en), this.tr(vs, es), () => { this.after(0.1, () => { this.banner(this.tr('HẠ NÓ ĐI!', 'TAKE IT DOWN!'), this.tr('Đòn giáng và đĩa phản đòn cực đau', 'Slams and parries hurt it most'), 'king'); }); })); } });
  }

  /* ------------------------------------------------------------------ progression */
  private recalc() {
    const u = (k: UpId) => this.has(k), p = meta.perm, w = meta.weapon;
    const boost = this.buffs.trada > 0 ? 1 : 0;
    this.stat = {
      speed: 5.4 * (1 + 0.15 * u('dep')) * (1 + 0.06 * p.chan) * (1 + 0.12 * u('caphe')) * (1 + 0.28 * boost),
      aspd: (1 + 0.15 * u('nuoctang')) * (1 + 0.12 * u('caphe')) * (w === 'longga' ? 1.25 : w === 'launha' ? 0.86 : w === 'chao' ? .88 : 1) * (1 + 0.2 * boost),
      range: (1 + 0.18 * u('choidai')) * (w === 'launha' ? 1.15 : w === 'vot' ? 0.94 : w === 'chao' ? 1.04 : 1),
      flow: (1 + 0.3 * u('soma')) * (1 + 0.12 * p.noky),
      enemy: 1 - 0.18 * u('maylockk'),
      clock: 1 - 0.08 * u('tre'),
      coin: (1 + 0.15 * p.lixi) * (1 + 0.3 * u('lixi')) * (this.mutator === 'tet' ? 2 : 1),
      score: (1 + 0.25 * u('phatdat')) * (this.mutator === 'early' ? 1.5 : this.mutator === 'double' ? 1.4 : 1),
    };
    if (this.tools[meta.weapon]) this.tools[meta.weapon].scale.setScalar((meta.weapon === 'launha' ? 1.14 : 1) * (1 + 0.1 * u('choidai')));
    if (this.hero) this.hero.maxDashes = 2 + u('netran');
  }
  private xpNeed() { return 16 + (this.level - 1) * 8; }
  addScore(n: number) { this.score += Math.round(n * this.stat.score * (1 + (this.day - 1) * 0.08)); }
  addFlow(n: number) {
    const f0 = this.flow;
    const drag = this.mode === 'classic' ? 1 : 1 + Math.min(1.2, (this.day - 1) * 0.07);
    this.flow = Math.min(100, this.flow + (n * this.stat.flow * (this.buffs.karaoke > 0 ? 1.5 : 1) * (this.time < 30 && this.has('soma') ? 1.5 : 1)) / drag);
    if (f0 < 100 && this.flow >= 100) { this.sfx.choir(1.1); this.sfx.ding(); this.vfx.ground(this.hero.p, 2.6, '#ffb52e', 0.7); this.cam.punch(4); hud.set({ hint: 4 }); }
  }
  gain(n: number, k = 2.2, mess = true) {
    const r = this.rank; this.combo += n; this.best = Math.max(this.best, this.combo); this.comboT = 3.4 * (1 + .45 * this.has('traCombo'));
    if (mess) { this.jobGain('clean',n); this.durianCount(n); }
    if (mess) { this.cleaned += n; this.done += n; this.quest('clean', n); this.xp += n; while (this.xp >= this.xpNeed()) { this.xp -= this.xpNeed(); this.level++; this.pendingPicks++; } }
    this.addScore(n * 10 * (1 + r * 0.22));
    this.addFlow(n * k * (1 + r * 0.1) * 0.8);
    if (this.rank > r && this.rank >= 2) { this.sfx.levelup(); this.popup(`${RANK_NAMES[this.rank]}!`, _a.copy(this.hero.p).setY(2.3), 'rank'); }
    if (this.combo >= 20) this.quest('combo', this.combo);
  }
  get rank() { let r = 0; for (let i = 0; i < RANKS.length; i++) if (this.combo >= RANKS[i]) r = i; return r; }
  private pan(x: number) { return clamp((x - this.hero.p.x) * 0.22, -0.8, 0.8); }

  private openPick() {
    const first: UpId[] = ['boomerang', 'gapao', 'quat'];
    const p = this.level === 2 && !Object.keys(this.up).length ? first : rollChoices(this.up, 3, meta.perm.hen, this.rnd);
    this.pendingPicks--; if (!p.length) { this.coins += 20; return; }
    this.setPhase('pick'); this.sfx.silence(0.06); this.sfx.duck(0.12, 0.2, 0.4); this.sfx.levelup(); hud.set({ picks: p, rerolls: this.rerolls, level: this.level, sms: null }); this.input.reset();
  }
  reroll() { if (this.phase !== 'pick' || this.rerolls <= 0) return; this.rerolls--; this.sfx.ui('ok'); hud.set({ picks: rollChoices(this.up, 3, meta.perm.hen, this.rnd), rerolls: this.rerolls }); }
  skipPick() { if (this.phase !== 'pick') return; this.coins += Math.round(15 * this.stat.coin); this.sfx.coin(); this.setPhase('play'); hud.set({ picks: [] }); this.input.clear(); }
  private apply(id: UpId) {
    this.up = { ...this.up, [id]: this.has(id) + 1 }; this.recalc();
    if (id === 'tam') { this.time += 15; this.total = Math.max(this.total, this.time); }
    if (id === 'banhmi') { this.maxHp++; this.hp = Math.min(this.maxHp, this.hp + 1); }
    if (id === 'netran') this.hero.dashes = this.hero.maxDashes;
    if (id === 'dep') { this.stage.heroSlippers.forEach((s) => (s.visible = false)); this.stage.honeySlippers.forEach((s) => (s.visible = true)); }
    hud.set({ upgrades: { ...this.up } });
  }
  choose(id: UpId | undefined) {
    if (this.phase !== 'pick' || !id) return;
    this.apply(id); this.sfx.ui('pick'); this.setPhase('play'); hud.set({ picks: [] }); this.input.clear();
    const p = _a.copy(this.hero.p).setY(1).clone(); this.vfx.glints(p, 14, 0.9, 0.24); this.vfx.ground(this.hero.p, 2.2, RARITY[UPS[id].rarity].color, 0.6); this.cam.punch(6, 0, 0.12);
    this.stage.hero.flash('#fff3c4', 0.85); this.after(0.09, () => this.stage.hero.flash('#fff', 0)); this.hero.inv = 0.8;
    if (UPS[id].rarity === 'legend') {
      const name = meta.settings.lang === 'vi' ? UPS[id].vi[0] : UPS[id].en[0];
      card(this.tr('⚡ TIẾN HOÁ TỐI THƯỢNG ⚡', '⚡ ULTIMATE EVOLUTION ⚡'), name, this.tr('Sức mạnh việc nhà đã thức tỉnh!', 'Your chore power has awakened!'), 'evo');
      const cid = hud.s.card?.id; this.after(2.2, () => { if (hud.s.card?.id === cid) hud.set({ card: null }); });
      this.sfx.boom(); this.sfx.choir(2); this.slowmo(0.3, 1.2); this.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5);
      for (let i = 0; i < 24; i++) this.vfx.add({ t: FX.STREAK, p: _a.copy(this.hero.p).setY(0.2), v: _b.set(Math.cos(i * 0.26) * 8, 3 + Math.random() * 6, Math.sin(i * 0.26) * 8), s: 0.2, life: 0.5, c: i % 2 ? '#ffc928' : '#ffffff' });
    }
  }

  /* ------------------------------------------------------------------ combat */
  private zap(from: THREE.Vector3, to: THREE.Vector3) {
    const n = 9, d = _b.copy(to).sub(from);
    for (let i = 0; i < n; i++) { const p = _a.copy(from).addScaledVector(d, i / n); p.x += (Math.random() - 0.5) * 0.35; p.y += (Math.random() - 0.5) * 0.35 + 0.5; this.vfx.add({ t: FX.STREAK, p, v: V(d.x * 3, (Math.random() - 0.5) * 6, d.z * 3), s: 0.14, life: 0.16, c: i % 2 ? '#fff6a0' : '#8fe9ff' }); }
    this.sfx.zap();
  }
  private chain(origin: Enemy | null, from: THREE.Vector3, n: number) {
    let cur = from.clone(); const used = new Set<Enemy>(origin ? [origin] : []);
    for (let i = 0; i < n; i++) {
      let best = 3.2, t: Enemy | null = null;
      for (const e of this.enemies.list) { if (used.has(e) || e.st === 'dead') continue; const d = e.p.distanceTo(cur); if (d < best) { best = d; t = e; } }
      if (!t) break;
      this.zap(cur, t.p); used.add(t); cur = t.p.clone(); this.hurtEnemy(t, V(0, 0, 1), 1);
    }
  }
  private thunder() {
    const targets = [...this.enemies.list].filter((e) => e.st !== 'dead' && e.p.distanceTo(this.hero.p) < 5.5).slice(0, 3).map((e) => e.p.clone());
    if (targets.length < 3) for (const it of this.field.items) { if (targets.length >= 3) break; if (it.st === 'rest' && it.p.distanceTo(this.hero.p) < 5) targets.push(it.p.clone()); }
    for (const p of targets) { this.zap(V(p.x, 4.5, p.z), p); this.vfx.ground(p, 1.1, '#fff6a0', 0.3); this.blast(p, 0.7, 2, { quiet: true, color: '#fff6a0' }); }
    if (targets.length) { this.cam.shake(0.35); this.stage.post.u.uCA.value = 0.008; }
  }
  hurtEnemy(e: Enemy, dir: THREE.Vector3, dmg: number) {
    if (e.st === 'dead') return false;
    let crit = false;
    const bug = e.kind === 'roach' || e.kind === 'mosquito' || e.kind === 'queen';
    if (meta.weapon === 'vot' && bug) dmg += 1;
    if (e.king) dmg += this.has('gang');
    const cc = 0.15 * this.has('chimang') + (meta.weapon === 'longga' ? 0.2 : 0);
    if (cc && Math.random() < cc) { dmg *= 3; crit = true; }
    const top = _a.set(e.p.x, e.p.y + (e.king ? 1.9 : 0.8), e.p.z).clone();
    const was = e.hp;
    if (!this.enemies.hit(e, dir, dmg, this.eev)) return false;
    this.popup(`${Math.min(was, dmg)}${crit ? '!!' : ''}`, top, crit ? 'crit' : 'dmg');
    if (crit) { this.cam.shake(0.5); this.sfx.slam(); this.vfx.add({ t: FX.STAR, p: top, s: 0.9, grow: 2, life: 0.25, c: '#ff6a3c' }); }
    this.vfx.impact(_b.set(e.p.x, e.p.y + (e.king ? 0.9 : 0.3), e.p.z), dir, e.king ? 1.1 : 0.7, '#cbb8ff');
    this.sfx.hit('dust', 4, this.pan(e.p.x));
    if (e.king) this.gain(1, 1.4, false);
    this.addScore(dmg * 15);
    return true;
  }
  /** an area hit from something other than the broom */
  blast(c: THREE.Vector3, r: number, dmg: number, o: { cd?: Map<object, number>; color?: string; quiet?: boolean; wipe?: boolean; enemyCd?: number } = {}) {
    let n = 0;
    for (const it of this.field.query(c, r)) { this.field.hitItem(it, V(it.p.x - c.x, 0, it.p.z - c.z).normalize(), 6); this.vfx.impact(_b.copy(it.p).setY(0.2), _a.set(0, 1, 0), 0.3, o.color ?? '#ffc928'); if (!o.quiet) this.sfx.hit(this.field.types[it.ty].sfx, 2, this.pan(it.p.x)); n++; }
    if (n) this.gain(n, 1.4);
    if (o.wipe) { const k = this.field.wipe(c.x, c.z, r); if (k) { this.gain(k, 2); this.sfx.squeak(); n += k; } }
    if (dmg > 0) for (const e of [...this.enemies.list]) {
      if (e.st === 'dead' || e.p.y > 2.2 || Math.hypot(e.p.x - c.x, e.p.z - c.z) > r + e.r) continue;
      if (o.cd) { if ((o.cd.get(e) ?? -9) > this.now - 0.45) continue; o.cd.set(e, this.now); }
      if (o.enemyCd) { if ((this.enemyCd.get(e) ?? -9) > this.now - o.enemyCd) continue; this.enemyCd.set(e, this.now); }
      if (this.hurtEnemy(e, V(e.p.x - c.x, 0, e.p.z - c.z).normalize(), dmg)) n++;
    }
    return n;
  }

  strike(i: number) {
    const h = this.hero, a = ATK[i], f = h.fwd().clone(), gl = this.has('gang'), R = a.r * this.stat.range * (i === 3 ? 1 + gl * 0.25 : 1), c = h.p.clone(); if (i === 3) c.addScaledVector(f, 1.1 * this.stat.range);
    this.powers.deflect(c, R + 0.3);
    const dr = this.durian, dpos=dr.mesh?.position;
    if (dr.mode==='rest' && dpos && Math.hypot(dpos.x-c.x,dpos.z-c.z)<R+.35) { dr.mode='fly';dr.t=0;dr.velocity.set(f.x*9,4.7,f.z*9);this.sfx.hit('plastic',5);this.vfx.impact(dpos,f,1,'#d7e06a'); }
    const items = this.field.query(c, R, i < 2 ? f : undefined, a.cos), side = i === 1 ? -1 : 1, mid = V(); let n = 0; const mats = new Set<string>();
    for (const it of items) { const d = V(it.p.x - h.p.x, 0, it.p.z - h.p.z); const l = d.length() || 1; d.divideScalar(l); if (i < 3) { d.multiplyScalar(0.62); d.x += (f.z * side) * 0.55 + f.x * 0.35; d.z += (-f.x * side) * 0.55 + f.z * 0.35; d.normalize(); } this.field.hitItem(it, d, 7.5 + i * 1.1); mid.add(it.p); if (n < 6) this.vfx.impact(_a.copy(it.p).setY(0.22), d, i === 3 ? 0.9 : 0.55, i === 3 ? '#ff9a3c' : '#ffc928'); const m = this.field.types[it.ty].sfx; if (!mats.has(m) && mats.size < 3) { mats.add(m); this.sfx.hit(m, items.length, this.pan(it.p.x)); } if (this.field.types[it.ty].cloth && this.has('gapao')) this.fold(it.p); n++; }
    let bn = 0; let zapped: Enemy | null = null;
    for (const b of [...this.enemies.list]) {
      const dx = b.p.x - c.x, dz = b.p.z - c.z, d = Math.hypot(dx, dz);
      if (b.st === 'dead' || d > R + b.r || b.p.y > 1.9 || (i < 2 && d > 0.6 && (dx * f.x + dz * f.z) / d < a.cos)) continue;
      if (this.hurtEnemy(b, V(dx / (d || 1), 0, dz / (d || 1)), (i === 3 ? 2 : 1) * (meta.weapon === 'chao' ? 2 : 1))) { bn++; mid.add(b.p); zapped = b; }
    }
    const zapLv = this.has('vot') + (meta.weapon === 'vot' ? 1 : 0);
    if (zapLv && zapped) this.chain(zapped, zapped.p, zapLv);
    if (this.has('thienloi')) this.thunder();
    if (meta.weapon === 'launha') { const k = this.field.wipe(c.x, c.z, R * 0.6); if (k) { this.gain(k, 2.4); this.sfx.squeak(); } this.vfx.bubbles(_a.copy(c).addScaledVector(f, 0.8).setY(0.15), 4, 0.6, 0.08); }
    const N = n + bn; if (n) this.gain(n);
    if (N && meta.weapon==='chao') this.sfx.hit('metal',Math.max(3,N),this.pan(c.x));
    const soap = this.has('nuocrua'); if (soap && N >= 2) { const r = 1.3 + 0.35 * soap, k = this.field.wipe(c.x, c.z, r); this.vfx.bubbles(_a.copy(c).setY(0.2), 8 + n, r * 0.7, 0.1); this.sfx.bubble(); if (k) { this.gain(k, 2.6); this.sfx.squeak(); } }
    if (i === 3) { this.vfx.ground(c, R * 1.25, '#ffe2ab', 0.46); this.vfx.puff(_a.copy(c).setY(0.05), 9, 1.2, 0.3); if (this.has('hutxa')) this.powers.spawnTwister(); }
    if (!N) { if (i === 3) { this.sfx.slam(); this.cam.shake(0.4); this.hitstop = 0.05; } return; }
    mid.divideScalar(N).setY(1.05); const big = (N >= 8 || (i === 3 && N >= 4)) && this.impactCd <= 0; const w = meta.weapon === 'chao' ? (i === 3 ? 'BOOONG!' : 'BENG!') : i === 3 ? 'RẦM!' : N >= 7 ? 'VÚT!' : i === 2 ? 'BỐP!' : 'XOẸT!';
    const hit = () => { if (i === 3) this.sfx.slam(); this.cam.shake(Math.min(0.85, 0.3 + N * 0.05 + (i === 3 ? 0.25 : 0))); this.cam.punch(Math.min(9, 2.4 + N * 0.55 + (i === 3 ? 2 : 0)), (i === 1 ? 1 : -1) * Math.min(0.05, 0.012 + N * 0.004), i === 3 ? 0.13 : Math.min(0.1, N * 0.012)); if (N >= 3 || i === 3) this.typo.say(w, mid, { size: 0.5 + Math.min(0.42, N * 0.04), fill: i === 3 ? '#ff6a3c' : '#ffc928', fill2: i === 3 ? '#d8281f' : '#ff7a2a', yaw: i === 1 ? 0.28 : -0.28, roll: i === 1 ? -0.13 : 0.13, vel: _b.set(f.x * 0.9, 0.9, f.z * 0.4).clone() }); if (n >= 3) this.popup(`+${Math.round(n * 10 * this.stat.score * (1 + this.rank * 0.22))}`, mid, 'score'); };
    if (big) { this.impactCd = 3.5; this.focus(mid); this.beat(() => { hit(); this.sfx.slam(); this.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }], 0.46); }, 0.07, 0.085); } else { this.hitstop = Math.min(0.08, 0.042 + N * 0.007) + (i === 3 ? 0.02 : 0); hit(); }
  }
  mopTick(p: THREE.Vector3, f: THREE.Vector3) {
    const hx = p.x + f.x * 0.95, hz = p.z + f.z * 0.95, acid = this.has('giam'), widen = 1 + .4*acid; const k = this.field.wipe(hx, hz, 0.55*widen) + this.field.wipe(p.x, p.z, 0.4*widen); if (k) { this.gain(k, 2.9); this.sfx.squeak(); this.hitstop = 0.035; this.vfx.glints(_a.set(hx, 0.15, hz), 3, 0.5, 0.2, '#bff6ff'); this.cam.shake(0.22); }
    let n = 0; for (const it of this.field.query(_a.set(hx, 0, hz), 0.62*widen)) { this.field.hitItem(it, V(f.x + (Math.random() - 0.5) * 0.8, 0, f.z + (Math.random() - 0.5) * 0.8).normalize(), 8); this.sfx.hit(this.field.types[it.ty].sfx, 2, this.pan(it.p.x)); this.vfx.impact(_b.copy(it.p).setY(0.2), f, 0.35, '#8fe9ff'); n++; } if (n) this.gain(n);
    this.powers.deflect(_a.set(hx, 0, hz), 0.9);
    for (const b of [...this.enemies.list]) if (Math.hypot(b.p.x - hx, b.p.z - hz) < 0.6*widen + b.r && b.flash <= 0 && b.p.y < 1.4) this.hurtEnemy(b, f.clone(), 1+acid);
    return k;
  }
  mopEnd(k: number) { this.sfx.squeak(true); this.typo.say(k >= 3 ? 'KÉTTT!' : 'KÍT!', _a.copy(this.hero.p).addScaledVector(this.hero.fwd(), 0.9).setY(1.0), { size: 0.36 + k * 0.08, fill: '#8ff0ff', fill2: '#2fa8d8', yaw: 0.22 }); this.vfx.glints(_a.copy(this.hero.p).addScaledVector(this.hero.fwd(), 0.8).setY(0.1), 5, 0.8, 0.22, '#d8fbff'); }
  onDash() { if (this.has('dep')) { this.vfx.ground(this.hero.p, 1.3, '#fff0cf', 0.3); this.sfx.slap(0, 0.9); } }
  dashTick(p: THREE.Vector3) { const lv = this.has('dep'); if (!lv) return; if (this.blast(p, 0.6 + 0.25 * lv, lv > 1 ? 1 : 0, { color: '#ffe9b0', enemyCd: 0.4 })) { this.hitstop = 0.03; this.cam.shake(0.25); } }
  washTick() { const n = this.field.washDish(1 + 2 * this.has('nuocrua')); if (!n) return; this.gain(n, 1.5); this.dishes += n; this.quest('dish', n); const p = _a.set(SINK.x + (Math.random() - 0.5) * 0.5, 1.05, -4.1); this.vfx.bubbles(p, 3, 0.35, 0.075); this.vfx.drops(p, 4, _b.set(0, 0, 0.5), 2.4); this.sfx.clink(this.combo); this.sfx.bubble(); this.cam.shake(0.14); this.hitstop = 0.022; if (this.field.dishLeft === 0) { this.sfx.ding(); this.typo.say('ĐING!', V(6.4, 1.55, -3.8), { size: 0.5, fill: '#fff6c9', fill2: '#ffc928' }); if (Math.random() < 0.6) this.powers.drop('com', V(SINK.x, 0, -3.2)); } }
  fold(p: THREE.Vector3) { const f = this.folds.find((x) => !x.on); if (!f) return; f.on = true; f.m.visible = true; f.m.position.copy(p).setY(0.6); f.hops = 1 + 2 * Math.max(1, this.has('gapao')); f.to = null; f.t = 0; }
  private foldTick(dt: number) { if (dt <= 0) return; for (const f of this.folds) { if (!f.on) continue; f.t += dt; if (!f.to || f.to.st !== 'rest') { let b = 5.2; f.to = null; for (const it of this.field.items) if (it.st === 'rest') { const d = Math.hypot(it.p.x - f.m.position.x, it.p.z - f.m.position.z); if (d < b) { b = d; f.to = it; } } } if (!f.to || f.hops <= 0 || f.t > 2.4) { f.on = false; f.m.visible = false; this.vfx.puff(f.m.position, 2, 0.2, 0.15); continue; } _a.copy(f.to.p).setY(0.25).sub(f.m.position); const d = _a.length(); _a.normalize(); f.m.position.addScaledVector(_a, Math.min(d, dt * 13)); f.m.rotation.y += dt * 30; this.vfx.add({ t: FX.STREAK, p: f.m.position, v: _b.copy(_a).multiplyScalar(5), s: 0.11, life: 0.12, c: '#ffffff' }); this.blast(f.m.position, 0.2, 1, { quiet: true, enemyCd: 0.6 }); if (d < 0.3 && f.to && f.to.st === 'rest') { const it = f.to; this.field.hitItem(it, _a.clone().setY(0), 8); this.vfx.impact(_b.copy(it.p).setY(0.2), _a, 0.5, '#fff1c4'); this.sfx.hit('cloth', 3, this.pan(it.p.x)); this.sfx.slice(f.hops); this.gain(1); f.hops--; f.to = null; } } }

  /** trash flying near the bin gets a little help, and a swish scores */
  private binTick(dt: number) {
    if (dt <= 0) return;
    for (const it of this.field.items) {
      if (it.st !== 'fly') continue;
      const dx = BIN.x - it.p.x, dz = BIN.z - it.p.z, d = Math.hypot(dx, dz);
      if (d > 2.2) continue;
      const toward = it.v.x * dx + it.v.z * dz > 0;
      if (toward) { it.v.x += (dx / (d || 1)) * dt * 14; it.v.z += (dz / (d || 1)) * dt * 14; }
      if (d < 0.3 && it.p.y < 1.25 && it.v.y < 0) {
        it.st = 'gone'; it.p.y = -5; it.life = 0;
        this.addScore(120); this.addFlow(3); this.coins += 1; this.sfx.ding(); this.sfx.coin(this.combo);
        this.typo.say('3 ĐIỂM!', V(BIN.x, 1.4, BIN.z), { size: 0.34, fill: '#fff6c9', fill2: '#ffc928', life: 0.8 });
        this.vfx.glints(_a.set(BIN.x, 0.7, BIN.z), 8, 0.4, 0.2, '#ffe08a'); this.popup('+1🪙', _a.set(BIN.x, 0.9, BIN.z), 'coin');
      }
    }
  }

  private fev = {
    pop: (it: Item) => { this.sfx.poof(this.pan(it.p.x)); this.vfx.puff(it.p, 2, 0.35, 0.19, '#fbf1df', 0.8, 0.45); this.vfx.glints(it.p, 1, 0.1, 0.2); const t = this.field.types[it.ty].sfx; if (t === 'paper') this.vfx.scraps(it.p, 3, ['#fdf6e6', '#e9dcc4']); if (this.phase === 'play' && Math.random() < 0.02) this.powers.drop('xu', it.p, 2); },
    chain: (it: Item) => { this.gain(1); this.sfx.hit(this.field.types[it.ty].sfx, 2, this.pan(it.p.x)); this.vfx.impact(_b.copy(it.p).setY(0.2), _a.copy(it.v).normalize(), 0.3); this.cam.shake(0.2); },
    land: (it: Item) => { this.sfx.thud(this.pan(it.p.x)); this.vfx.puff(it.p, 1, 0.2, 0.13, '#efe0cb', 0.4, 0.3); },
    dishLand: (i: number, p: THREE.Vector3) => { this.sfx.clink(i, 0.2); this.vfx.glints(_a.copy(p).setY(p.y + 0.05), 1, 0.05, 0.14, '#ffffff'); },
  };

  private eev = {
    shed: (b: Enemy) => { if (this.phase !== 'play' || this.field.trashLeft > 80 || this.wave >= this.plan.length - 1) return; if (Math.random() < 0.7) { this.field.addTrash(b.p.x, b.p.z); this.planned++; } else { this.field.addStain(b.p.x, b.p.z); this.planned++; } this.vfx.puff(b.p, 2, 0.2, 0.15, '#b9adc9'); },
    touch: (b: Enemy) => { this.damageHero(b.p, b.kind === 'washer' ? 2 : 1); },
    tell: (b: Enemy) => {
      if (b.kind === 'mosquito') { this.sfx.buzzBug(); this.popup('❗', _a.copy(b.p).setY(b.p.y + 0.4), 'warn'); return; }
      if (b.kind === 'roach') { this.sfx.buzzBug(); this.typo.say(this.tr('BAY!!', 'FLY!!'), _a.copy(b.p).setY(0.9), { size: 0.3, fill: '#ffffff', fill2: '#ff6a3c', life: 0.7 }); return; }
      if (b.kind === 'washer' && b.st === 'suck') { this.sfx.rise(1.4); this.typo.say(this.tr('HÚTTT!', 'SUCK!'), _a.copy(b.p).setY(2), { size: 0.45, fill: '#d9f0ff', fill2: '#6fb4d6', life: 1 }); return; }
      if (b.kind === 'washer') { for (let k = 1; k < 8; k++) this.vfx.ground(_a.set(b.p.x + (b.aim.x - b.p.x) * k / 5, 0, b.p.z + (b.aim.z - b.p.z) * k / 5), 0.45, '#ff5a3c', 0.75); this.sfx.stretch(0.7); return; }
      this.vfx.add({ t: FX.RING, p: _a.set(b.aim.x, 0.2, b.aim.z), s: 1.3, life: 0.6, c: '#ff4a2e' }); this.vfx.ground(b.aim, 2.3, '#ff5a3c', 1.25); this.sfx.stretch(0.5);
    },
    slam: (b: Enemy) => {
      this.sfx.slam(); this.cam.shake(0.8); this.vfx.ground(b.p, 3.2, '#d7c8f2', 0.5); this.vfx.puff(_a.copy(b.p).setY(0.1), 14, 1.8, 0.42, '#cfc3df');
      const d = Math.hypot(this.hero.p.x - b.p.x, this.hero.p.z - b.p.z);
      if (d < 2.15) this.damageHero(b.p, 1); else if (d < 3.6 && this.hero.st === 'dash' && !this.hero.perfectUsed) this.perfectDodge();
      if (b.kind === 'king' && this.field.trashLeft < 70 && this.wave >= this.plan.length - 1) for (let k = 0; k < 2; k++) { const [x, z] = this.field.spot(0.2, b.p, 1.6); this.field.addTrash(x, z, true); this.planned++; }
    },
    die: (b: Enemy) => {
      const boss = b.king, at = b.p.clone();
      this.vfx.puff(_a.copy(at).setY(at.y + 0.3), boss ? 26 : 6, boss ? 2.4 : 0.6, boss ? 0.6 : 0.26, b.kind === 'sock' ? '#c9d4aa' : '#cfc3df', 1.4, boss ? 1 : 0.6); this.vfx.glints(at, boss ? 14 : 3, boss ? 1.6 : 0.5, 0.24);
      this.kills++; this.jobGain('kill',1); this.quest('kill', 1);
      if (b.kind === 'roach' || b.kind === 'queen') { this.roachKills++; this.quest('roach', 1); if (!boss && Math.random() < 0.3) this.typo.say(this.tr('BẸP!', 'SPLAT!'), _a.copy(at).setY(0.7), { size: 0.3, fill: '#d9f0c0', fill2: '#6fa85a', life: 0.6 }); }
      this.gain(boss ? 6 : 1, boss ? 0 : 4);
      if (!boss) {
        const r = Math.random();
        if (r < 0.28) this.powers.drop('xu', at, 2 + Math.floor(Math.random() * 3));
        else if (r < 0.34) this.powers.drop('banhmi', at);
        else if (r < 0.38) this.powers.drop((['trada', 'dongho', 'com', 'namcham', 'depvang'] as PickupKind[])[Math.floor(Math.random() * 5)], at);
        return;
      }
      this.bosses++; this.cosmos = 1; this.quest('boss', 1); this.flow = 100; this.addScore(3000);
      for (let i = 0; i < 10; i++) this.powers.drop('xu', at, 4); this.powers.drop('banhmi', at); this.powers.drop((['trada', 'dongho', 'depvang'] as PickupKind[])[Math.floor(Math.random() * 3)], at);
      this.pendingPicks++;
      const p = at.clone().setY(1.5); this.focus(p);
      this.beat(() => { this.sfx.boom(); this.stage.post.impact([{ mode: 1, frames: 1 }, { mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); this.typo.say('BÙMMM!', p, { size: 1.1, fill: '#d9c8ff', fill2: '#7b5ad0', life: 1.1 }); this.cam.shake(1); this.cam.punch(12, 0.05, 0.16); }, 0.1, 0.12);
      this.slowmo(0.3, 1.1); hud.set({ boss: null });
      this.banner(this.tr('TRÙM ĐÃ BỊ ĐẬP!', 'BOSS DOWN!'), this.tr('+3000 · Nộ khí đầy · Chọn 4 hoặc 5', '+3000 · Full gauge · Choose 4 or 5'), 'good');
    },
    plate: (from: THREE.Vector3, to: THREE.Vector3) => { this.powers.plate(from, to); this.sfx.swish(0); },
    stink: (p: THREE.Vector3) => this.powers.stink(p),
    brood: (b: Enemy) => { for (let i = 0; i < 2; i++) if (this.enemies.list.length < 12) { this.enemies.spawn('roach', this.hero.p, 1, _a.set(clamp(b.p.x + (i ? 0.8 : -0.8), -7, 7), 0, clamp(b.p.z, -3, 3.5))); this.planned++; } this.typo.say(this.tr('ĐẺ!', 'HATCH!'), _a.copy(b.p).setY(2), { size: 0.4, fill: '#d9f0c0', fill2: '#6fa85a' }); },
    suck: (b: Enemy, dt: number) => {
      const h = this.hero.p, dx = b.p.x - h.x, dz = b.p.z - h.z, d = Math.hypot(dx, dz) || 1;
      if (this.hero.st !== 'dash' && d > 0.8) { h.x += (dx / d) * dt * 2.6; h.z += (dz / d) * dt * 2.6; }
      if (d < 0.95) this.damageHero(b.p, 1);
      for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, q = 1.5 + Math.random() * 2; _a.set(b.p.x + Math.cos(a) * q, 0.4 + Math.random(), b.p.z + Math.sin(a) * q); this.vfx.add({ t: FX.STREAK, p: _a, v: _b.set(b.p.x - _a.x, 0.6 - _a.y, b.p.z - _a.z).multiplyScalar(3), s: 0.1, life: 0.25, c: '#d9f0ff' }); }
    },
    crash: (b: Enemy) => { this.cam.shake(1); this.sfx.slam(); this.sfx.smash(); this.vfx.ground(b.p, 2.4, '#fff6e3', 0.4); this.typo.say('CẠCH!!', _a.copy(b.p).setY(2), { size: 0.55, fill: '#ff6a3c', fill2: '#d8281f' }); },
  };

  private perfectDodge() {
    this.hero.perfectUsed = true; this.perfects++; this.quest('perfect', 1);
    this.slowmo(0.32, 0.7); this.sfx.perfect(); this.cam.punch(7, 0.03, 0.08); this.stage.post.u.uCA.value = 0.014;
    this.typo.say(this.tr('NÉ ĐẸP!', 'PERFECT!'), _a.copy(this.hero.p).setY(2.2), { size: 0.55, fill: '#d9f0ff', fill2: '#48b9d8', life: 0.9, front: true });
    this.vfx.glints(_a.copy(this.hero.p).setY(1), 10, 0.8, 0.22, '#d8fbff'); this.addScore(400); this.addFlow(16); this.comboT = 3.4; this.hero.dashes = Math.min(this.hero.maxDashes, this.hero.dashes + 1);
  }
  damageHero(from: THREE.Vector3, power = 1) {
    if (this.phase !== 'play') return;
    const h = this.hero;
    if (h.st === 'dash' && h.t < 0.28) { if (!h.perfectUsed) this.perfectDodge(); return; }
    if (h.inv > 0 || h.st === 'lock') return;
    if (this.powers.blockHit()) { h.inv = 1; return; }
    if (!h.hurt(from, power > 1 ? 1.6 : 1)) return;
    this.hp -= power; this.flow = Math.max(0, this.flow - 8);
    if (!this.has('long')) { this.combo = 0; this.comboT = 0; }
    this.sfx.hurt(); this.hitstop = 0.09; this.cam.shake(0.6); this.stage.post.u.uCA.value = 0.012; this.lastPortraitHurt = this.now;
    this.typo.say(this.tr(Math.random() < 0.5 ? 'HẮT XÌ!' : 'ÁI DA!', Math.random() < 0.5 ? 'ACHOO!' : 'OUCH!'), _a.copy(h.p).setY(1.9), { size: 0.55, fill: '#d9f0c0', fill2: '#6fa85a' });
    this.vfx.puff(_a.copy(h.p).setY(1.2), 5, 0.5, 0.22, '#d9cfe6'); this.stage.hero.flash('#ff5040', 0.8); this.after(0.08, () => this.stage.hero.flash('#fff', 0));
    if (this.hp <= 0) this.faint();
  }
  private faint() {
    if (this.mode === 'classic') { this.hp = Math.ceil(this.maxHp / 2); this.time = Math.max(5, this.time - 12); this.banner(this.tr('XỈU NGANG!', 'PASSED OUT!'), this.tr('Ngất mất 12 giây…', 'Lost 12 seconds…'), 'mom'); this.sfx.womp(); return; }
    this.counts++; this.hp = this.maxHp; this.hero.inv = 2.5; this.sfx.drum(this.counts); this.cam.shake(1); this.stage.post.impact([{ mode: 3, frames: 1 }, { mode: 4, frames: 1 }], 0.5);
    const words = [this.tr('MỘT!', 'ONE!'), this.tr('HAI!', 'TWO!'), this.tr('BA!!!', 'THREE!!!')];
    this.typo.say(words[Math.min(2, this.counts - 1)], _a.copy(this.hero.p).setY(2.5), { size: 1, fill: '#ff4a2e', fill2: '#a81a12', life: 1.4, front: true });
    this.banner(this.tr('MẸ ĐẾM QUA ĐIỆN THOẠI!', 'MUM COUNTS OVER THE PHONE!'), this.tr(`Xỉu là bị đếm · ${this.counts}/3`, `Fainting counts · ${this.counts}/3`), 'mom');
    hud.set({ counts: this.counts });
    if (this.counts >= 3) this.after(0.6, () => this.gameOver());
  }
  heal(n: number) { if (this.hp >= this.maxHp) { this.addScore(100 * n); return; } this.hp = Math.min(this.maxHp, this.hp + n); this.popup('+❤️', _a.copy(this.hero.p).setY(2), 'heal'); }
  plannedAdd(n: number) { this.planned += n; }
  collect(kind: PickupKind, val: number, at: THREE.Vector3) {
    this.vfx.glints(_a.copy(at).setY(0.6), 6, 0.4, 0.18, '#fff3c4');
    if (kind === 'xu') { const c = Math.max(1, Math.round(val * this.stat.coin)); this.coins += c; this.sfx.coin(this.combo); this.popup(`+${c}🪙`, _a.copy(at).setY(1), 'coin'); return; }
    this.sfx.gulp();
    const label: Record<Exclude<PickupKind, 'xu'>, [string, string]> = { banhmi: ['BÁNH MÌ!', 'BANH MI!'], trada: ['TRÀ ĐÁ!', 'ICED TEA!'], dongho: ['+8 GIÂY!', '+8 SECONDS!'], namcham: ['HÚT HẾT!', 'MAGNET!'], depvang: ['DÉP VÀNG!', 'GOLD SLIPPER!'], com: ['CƠM TẤM!', 'BROKEN RICE!'] };
    this.typo.say(this.tr(...label[kind]), _a.copy(this.hero.p).setY(2.1), { size: 0.4, fill: '#fff6c9', fill2: '#ffc928', life: 0.8 });
    if (kind === 'banhmi') this.heal(1);
    if (kind === 'trada') { this.buffs.trada = 9; this.recalc(); }
    if (kind === 'dongho') { this.time += 8; this.total = Math.max(this.total, this.time); }
    if (kind === 'com') this.addFlow(45);
    if (kind === 'depvang') { this.buffs.depvang = 5; this.sfx.boom(); this.stage.post.impact([{ mode: 2, frames: 1 }, { mode: 1, frames: 1 }], 0.5); this.typo.say(this.tr('ĐỨNG YÊN!', 'FREEZE!'), _a.copy(this.hero.p).setY(2.7), { size: 0.55, fill: '#ffe08a', fill2: '#ff9a3c', front: true }); }
    if (kind === 'namcham') { this.powers.vacuumPickups(); this.buffs.magnet = 3; this.vfx.ground(this.hero.p, 5, '#ff8a8a', 0.6); }
  }
  useAction() {
    if (this.powers.nearCat) {
      this.powers.pet(); meta.stats.pets++; this.quest('pet', 1); this.addFlow(12); this.addScore(100); this.buffs.cat = 10; commit();
      this.toast('🐈', this.tr('Mèo phù hộ!', 'Cat blessing!'), this.tr('Rác tự lăn về phía bạn', 'Trash rolls toward you'));
    }
  }
  catKnock(at: THREE.Vector3) {
    if (this.phase !== 'play' || this.hero.st !== 'free' || this.time < 18 || this.timers.length || this.enemies.boss || meta.seen.cat && Math.random() < 0.5) return;
    void at;
    meta.seen.cat = (meta.seen.cat ?? 0) + 1; commit();
    this.input.clear(); this.play(catVase(this, () => this.banner(this.tr('CẢM ƠN NHA, MÈO.', 'THANKS A LOT, CAT.'), this.tr('+2 vết bẩn, +9 rác', '+2 stains, +9 trash'), 'wave')));
  }

  /* ------------------------------------------------------------------ mum's texts */
  private smsTick(dt: number) {
    const s = hud.s.sms;
    if (s) { const left = s.left - dt; if (left <= 0) { hud.set({ sms: null }); this.time = Math.max(3, this.time - 4); this.sfx.womp(); this.banner(this.tr('MẸ: “SEEN KHÔNG REP À?!”', 'MUM: "LEFT ON READ?!"'), this.tr('Mẹ tăng tốc · -4 giây', 'She speeds up · -4s'), 'mom'); } else hud.set({ sms: { ...s, left } }); return; }
    this.smsT -= dt;
    if (this.smsT <= 0 && this.time > 16 && !this.enemies.boss) {
      this.smsT = 30 + Math.random() * 18;
      const d = SMS[Math.floor(Math.random() * SMS.length)], vi = meta.settings.lang === 'vi', flip = Math.random() < 0.5;
      const good = vi ? d[1] : d[4], bad = vi ? d[2] : d[5];
      const sms: Sms = { id: ++this.smsId, text: vi ? d[0] : d[3], options: flip ? [bad, good] : [good, bad], good: flip ? 1 : 0, left: 8 };
      this.sfx.sms(); hud.set({ sms });
    }
  }
  answer(i: 0 | 1) {
    const s = hud.s.sms; if (!s || this.phase !== 'play') return;
    hud.set({ sms: null });
    if (i === s.good) {
      meta.stats.sms++; commit();
      const r = Math.floor(Math.random() * 3);
      if (r === 0) { this.time += 8; this.total = Math.max(this.total, this.time); this.toast('💬', this.tr('Mẹ: “Ngoan quá!”', 'Mum: "Good kid!"'), this.tr('Mẹ về trễ thêm +8 giây', '+8 seconds')); }
      else if (r === 1) { this.addFlow(40); this.toast('💬', this.tr('Mẹ: “Giỏi!”', 'Mum: "Nice!"'), this.tr('+40 nộ khí', '+40 gauge')); }
      else { const c = Math.round(20 * this.stat.coin); this.coins += c; this.toast('💸', this.tr('Mẹ chuyển khoản!', 'Mum sent money!'), `+${c} 🪙`); }
      this.sfx.tada();
    } else { this.time = Math.max(3, this.time - 6); this.sfx.womp(); this.cam.shake(0.5); this.banner(this.tr('MẸ: “Ơ CÁI THẰNG NÀY!”', 'MUM: "EXCUSE ME?!"'), this.tr('Mẹ phóng xe nhanh hơn · -6 giây', 'She floors it · -6s'), 'mom'); }
  }

  tryUlt(k: 1 | 2 | 3 | 4 | 5) {
    if (this.phase !== 'play' || this.hero.st === 'hurt') return;
    const deny = (m: string) => { this.sfx.ui('no'); hud.set({ caption: m }); this.after(1.4, () => { if (hud.s.caption === m) hud.set({ caption: '' }); }); };
    if (k === 4 || k === 5) {
      if (!this.cosmos) return deny(this.tr('Hạ trùm để nạp bí thuật đặc biệt', 'Defeat a boss for one special charge'));
      if (k === 5 && !this.enemies.list.some((e) => e.st !== 'dead')) return deny(this.tr('Không còn quái để ném dép', 'No enemies for Slipper Vault'));
      if (k === 4 && !(this.field.trashLeft + this.field.stainLeft + this.field.dishLeft) && !this.enemies.list.some((e) => e.st !== 'dead')) return deny(this.tr('Phòng đã sạch rồi!', 'Room already clean!'));
      this.cosmos = 0; this.ults++; this.quest('ult', 1); this.input.clear();
      this.powers.group.visible = false; this.stage.post.u.uFade.value.w = 0;
      this.play(k === 4 ? ultCosmos(this) : ultSlippers(this)); hud.set({ cosmos: 0, hint: 5 }); return;
    }
    if (this.flow < 100) return deny(this.tr('Nộ khí chưa đầy!', 'Gauge not full yet!'));
    if (k === 2 && !this.field.stainLeft) return deny(this.tr('Sàn đã sạch vết bẩn', 'No stains left'));
    if (k === 3 && !this.field.dishLeft) return deny(this.tr('Bát đĩa đã rửa hết', 'No dishes left'));
    if (k === 1 && !this.field.trashLeft) return deny(this.tr('Không còn rác để hút', 'No trash left'));
    this.flow = 0; this.ults++; this.quest('ult', 1); this.input.clear(); this.powers.group.visible = false; this.stage.post.u.uFade.value.w = 0; this.stage.post.u.uVig.value = 0.34;
    this.play(k === 1 ? ultVacuum(this) : k === 2 ? ultFlood(this) : ultPlates(this)); hud.set({ hint: 5 });
    for (const e of [...this.enemies.list]) { if (e.king) { this.enemies.hit(e, V(0, 0, -1), 6, this.eev); } else if (e.p.distanceTo(this.hero.p) < 9) this.enemies.hit(e, V(0, 0, -1), 3, this.eev); }
  }
  /** called by a cutscene when its category has been annihilated */
  vaultHit(e: Enemy, d: THREE.Vector3, dmg: number) { return this.enemies.hit(e,d,dmg,this.eev); }
  vaultRoll() { return this.rnd(); }
  cosmosDamage() {
    for (const e of [...this.enemies.list]) {
      if (e.st === 'dead') continue;
      // Preserve base loot/score/progression callbacks; the donor leaves bosses alive.
      const dmg = e.king ? e.hp - Math.max(1, Math.round(e.hp * 0.45)) : e.hp;
      if (dmg > 0) this.enemies.hit(e, V(0, 0, -1), dmg, this.eev);
    }
  }
  credit(n: number) { this.cleaned += n; this.done += n; this.combo += n; this.best = Math.max(this.best, this.combo); this.comboT = 4; this.addScore(n * 14); this.quest('clean', n); this.xp += Math.ceil(n * 0.6); while (this.xp >= this.xpNeed()) { this.xp -= this.xpNeed(); this.level++; this.pendingPicks++; } }
  shine(v: number) { this.glossTo = v; this.gloss = Math.max(this.gloss, v); }
  /** cutscene over, back to the player */
  resume(p?: THREE.Vector3, yaw?: number) { this.seq = null; this.powers.group.visible = true; this.resetPost(); this.useTool('broom'); this.hero.st = 'free'; if (p) this.hero.p.copy(p); if (yaw !== undefined) this.hero.yaw = yaw; this.hero.inv = 1; this.stage.hero.drawings = 0; this.stage.hero.anim.play(C.idle, 0.1); this.hero.sync(); this.setPhase('play'); this.cam.leaveCut(); this.input.clear(); this.waveLock = Math.max(this.waveLock, 0.5); hud.set({ skip: false, caption: '' }); this.sfx.music?.start(this.time < 20 ? 3 : 1); }

  /* ------------------------------------------------------------------ end of day / run */
  private leftovers() { return this.field.trashLeft + this.field.stainLeft + this.field.dishLeft + this.enemies.list.filter((e) => e.st !== 'dead').length; }
  private finish() {
    if (this.mode !== 'classic') return this.endDay();
    const left = this.field.trashLeft + this.field.stainLeft + this.field.dishLeft + (this.enemies.boss ? 1 : 0), win = left === 0;
    this.sfx.music?.stop(0.02); this.timers = []; this.hitstop = 0; this.slowT = 0; this.setPhase('mom'); hud.set({ banner: null, near: '', sms: null, card: null }); this.powers.group.visible = false; const n=meta.seen.classicFail??0;
    if(!win){meta.seen.classicFail=n+1;commit();}
    const seq=win||n%3===0?momArrives(this,win,left):n%3===1?momGate(this,left):momOrbit(this,left);
    this.play(seq,'mom');
  }
  private endDay() {
    const clean = Math.min(1, this.done / Math.max(1, this.planned)), goal = this.goal(), boss = !!this.enemies.boss;
    const early = Math.max(0, Math.floor(this.time)), perfect = this.leftovers() === 0;
    for (const p of this.powers.picks) if (p.kind === 'xu') this.coins += Math.max(1, Math.round(p.val * this.stat.coin));
    const pass = !boss && (clean >= goal || perfect);
    const coins = Math.round((pass ? 20 + this.day * 6 + Math.floor(early * 1.2) + (perfect ? 30 : 0) : 6) * this.stat.coin);
    if (!pass) this.counts++;
    this.coins += coins; if (pass) this.addScore(1000 * this.day + early * 40 + (perfect ? 2000 : 0));
    const q = pass ? QUOTES[Math.floor(Math.random() * QUOTES.length)] : FAIL_QUOTES[Math.min(3, this.counts)-1];
    const report = { day: this.day, pass, clean: Math.round(clean * 100), goal: Math.round(goal * 100), counts: this.counts, coins, early, perfect, quote: this.tr(q[0], q[1]) };
    this.job=null; hud.set({ banner: null, near: '', sms: null, job: null, card: null, counts: this.counts, boss: null });
    this.timers = []; this.hitstop = 0; this.slowT = 0; this.sfx.music?.stop(0.02); this.buffs = {}; this.recalc();
    const entrances: Entrance[] = ['door', 'bike', 'ninja', 'giant'];
    const entrance = this.day === 1 ? 'door' : entrances[Math.floor(Math.random() * entrances.length)];
    meta.seen[entrance] = (meta.seen[entrance] ?? 0) + 1; commit();
    this.enemies.clear();
    this.play(inspection(this, { pass, entrance, day: this.day, counts: this.counts, clean: report.clean, quote: report.quote, gag: Math.floor(Math.random() * 6) }, () => {
      this.seq = null; this.resetPost(); hud.set({ skip: false, report });
      if (this.counts >= 3) { if (meta.perm.ninh && !this.revived) { this.revived = true; this.counts = 2; hud.set({ counts: 2 }); this.toast('🥺', this.tr('NỊNH MẸ TUYỆT KỸ!', 'SWEET TALK!'), this.tr('“Mẹ đẹp nhất!” Mẹ tha lần này.', '"Prettiest mum ever!" Forgiven.')); this.openShop(); } else this.gameOver(); return; }
      if (pass) this.day++;
      this.quest('day', this.day);
      meta.stats.maxDay = Math.max(meta.stats.maxDay, this.day); commit(); this.achievements();
      this.openShop();
    }), 'mom');
  }
  private openShop() {
    this.setPhase('shop'); this.hero.st = 'lock'; this.input.reset();
    const vi = meta.settings.lang === 'vi';
    const picks = rollChoices(this.up, 3, meta.perm.hen + 1, Math.random).slice(0, 3);
    this.shopStock = [
      { id: 'heal', icon: '🥖', name: this.tr('Bánh mì đầy đủ', 'Loaded banh mi'), desc: this.tr('Hồi 2 tim', 'Heal 2 hearts'), cost: 25, bought: false },
      ...picks.map((u) => ({ id: 'up-' + u, icon: UPS[u].icon, name: vi ? UPS[u].vi[0] : UPS[u].en[0], desc: vi ? UPS[u].vi[1] : UPS[u].en[1], cost: UPS[u].rarity === 'common' ? 45 : UPS[u].rarity === 'rare' ? 70 : UPS[u].rarity === 'epic' ? 110 : 150, bought: false, up: u })),
      { id: 'reroll', icon: '🔁', name: this.tr('Thẻ đổi bài', 'Reroll ticket'), desc: this.tr('+2 lượt đổi thẻ', '+2 card rerolls'), cost: 30, bought: false },
      ...(this.counts > 0 ? [{ id: 'sorry', icon: '💐', name: this.tr('Bó hoa xin lỗi', 'Apology bouquet'), desc: this.tr('Xoá 1 lần Mẹ đếm', 'Remove 1 count'), cost: 120, bought: false }] : []),
    ];
    hud.set({ shop: this.shopStock, coins: this.coins });
    this.sfx.music?.start(0);
  }
  buy(id: string) {
    if (this.phase !== 'shop') return;
    const it = this.shopStock.find((x) => x.id === id);
    if (!it || it.bought || this.coins < it.cost || (id === 'heal' && this.hp >= this.maxHp)) { this.sfx.ui('no'); return; }
    this.coins -= it.cost; this.sfx.ui('pick'); this.sfx.coin(5);
    if (id === 'heal') this.hp = Math.min(this.maxHp, this.hp + 2);
    else if (id === 'reroll') this.rerolls += 2;
    else if (id === 'sorry') { this.counts = Math.max(0, this.counts - 1); }
    else if (it.up) this.apply(it.up);
    this.shopStock = this.shopStock.map((x) => (x.id === id ? { ...x, bought: true } : x));
    hud.set({ shop: this.shopStock, coins: this.coins, hp: this.hp, maxHp: this.maxHp, counts: this.counts });
  }
  nextDay() {
    if (this.phase !== 'shop') return;
    this.clearWorld(); this.heroReset(); this.wear(); this.recalc(); this.glossTo = this.gloss = 0; this.cleanS = 0; U.uWash.value.w = -1;
    this.hero.reset(); this.setupDay(); this.useTool('broom'); this.smsT = 14 + Math.random() * 10; this.waveLock = 3;
    if (this.sfx.music) this.sfx.music.tr = [0, 2, -3, 3, -2, 5][(this.day - 1) % 6];
    this.stage.hero.anim.play(C.idle, 0); hud.set({ report: null, shop: [] });
    this.stage.camera.position.set(0, 4.4, 8); this.cam.snap(this.hero.p); this.resume(); this.sfx.music?.stop(); this.sfx.music?.start(1); this.dayCard();
  }

  gameOver() {
    if (this.phase === 'over' || this.phase === 'title') return;
    this.timers = []; this.hitstop = 0; this.slowT = 0; this.sfx.music?.stop(0.02); this.buffs = {}; this.recalc();
    hud.set({ banner: null, sms: null, card: null, report: null, shop: [], near: '', boss: null });
    meta.seen.doom = (meta.seen.doom ?? 0) + 1; commit();
    this.play(doomFinale(this, () => this.showResult(false, this.field.trashLeft + this.field.stainLeft + this.field.dishLeft)), 'mom');
  }
  /** classic finale: called by momArrives */
  result(win: boolean, left: number) { if (win) { this.addScore(5000 + this.time * 60); meta.stats.wins++; } this.coins += Math.round((win ? 60 + this.minutes * 15 : 15) * this.stat.coin); this.powers.group.visible = true; this.showResult(win, left); }
  private bankRun(win: boolean) {
    const s = meta.stats;
    s.cleaned += this.cleaned; s.kills += this.kills; s.bosses += this.bosses; s.maxCombo = Math.max(s.maxCombo, this.best); s.ults += this.ults; s.perfects += this.perfects; s.dishes += this.dishes; s.roaches += this.roachKills; s.playSec += Math.round(this.playSec);
    if (this.mode !== 'classic') s.maxDay = Math.max(s.maxDay, this.day);
    meta.coins += this.coins;
    const key = this.mode === 'classic' ? 'c' + this.minutes : this.mode === 'daily' ? 'd' + today() : 'endless';
    const prev = meta.best[key], record = !!prev && this.score > prev.score;
    meta.best[key] = { score: Math.max(this.score, prev?.score ?? 0), day: Math.max(this.day, prev?.day ?? 0), combo: Math.max(this.best, prev?.combo ?? 0) };
    commit(); this.achievements();
    const coins = this.coins; this.coins = 0; this.cleaned = this.kills = this.bosses = this.ults = this.perfects = this.dishes = this.roachKills = 0; this.playSec = 0;
    void win;
    return { key, record, coins };
  }
  private showResult(win: boolean, left: number) {
    this.seq = null;
    const rank = this.mode === 'classic'
      ? (!win ? 'DÉP' : this.time / this.total > 0.28 && this.best >= 60 ? 'S' : this.time / this.total > 0.12 ? 'A' : 'B')
      : this.day >= 15 ? 'SSS' : this.day >= 10 ? 'SS' : this.day >= 7 ? 'S' : this.day >= 5 ? 'A' : this.day >= 3 ? 'B' : this.day >= 2 ? 'C' : 'DÉP';
    const info = { mode: this.mode, win, score: this.score, time: this.time, cleaned: this.mode === 'classic' ? Math.min(1, this.cleaned / this.planned) * 100 : this.cleaned, left, combo: this.best, ults: this.ults, kills: this.kills, bosses: this.bosses, perfects: this.perfects, day: this.day, rank, minutes: this.minutes, level: this.level, upgrades: { ...this.up } };
    const bank = this.bankRun(win);
    hud.set({ skip: false, caption: '', card: null, result: { ...info, coins: bank.coins, best: meta.best[bank.key].score, record: bank.record } });
    this.setPhase(this.mode === 'classic' ? (win ? 'win' : 'lose') : 'over'); this.sfx.music?.start(0);
    if (bank.record) this.sfx.tada();
  }

  /* ------------------------------------------------------------------ loop */
  frame(raw: number) {
    if(this.phase==='call') this.updateCall(raw);
    this.now += raw; U.uTime.value += raw; U.uBoil.value = Math.floor(U.uTime.value * 9) / 9; const st = this.stage, u = st.post.u, frozen = this.phase === 'pause' || this.phase === 'pick' || this.phase === 'loading' || this.phase === 'shop';
    if (this.phase === 'loading') return;
    if (!frozen) for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; if (!t) continue; t.t -= raw; if (t.t <= 0) { this.timers.splice(i, 1); t.f(); } }
    let dt = frozen ? 0 : raw; if (!frozen) { if (this.hitstop > 0) { this.hitstop -= raw; dt = 0; } else if (this.slowT > 0) { this.slowT -= raw; dt = raw * this.slow; } }
    st.post.update(raw); this.impactCd = Math.max(0, this.impactCd - dt);
    if (this.phase === 'play') this.playTick(dt, raw);
    if (!frozen) { this.field.update(dt, this.fev); this.foldTick(dt); if (this.phase === 'play') { this.binTick(dt); this.enemies.update(dt, this.hero.p, this.eev, this.buffs.depvang > 0 ? 0 : this.stat.enemy * this.heat()); this.powers.update(dt); } }
    if (this.seq) { const s = this.seq; s.step(dt); if (this.seq === s) this.cam.shot(s.shots, s.t, raw); this.hero.sync(); }
    else if (this.phase === 'title') { const t = this.now * 0.1; this.cam.shot([{ t: 0, d: 1, p: [[1.05 + Math.sin(t) * 0.35, 1.02 + Math.sin(t * 1.7) * 0.07, 4.75], [1.05 + Math.sin(t) * 0.35, 1.02 + Math.sin(t * 1.7) * 0.07, 4.75]], l: [[-2.35, 1.22, 0.1], [-2.35, 1.22, 0.1]], f: [37, 37] }], 0, raw); }
    else if (this.phase === 'play') this.cam.follow(this.hero.p, this.hero.v, raw);
    if (this.phase === 'pick') { this.stage.camera.fov += (this.cam.baseFov - 5 - this.stage.camera.fov) * raw * 3; this.stage.camera.updateProjectionMatrix(); }
    const live = this.hitstop > 0 ? raw * 0.3 : dt; st.hero.update(dt); if (st.mom.root.visible) st.mom.update(dt, this.phase === 'mom' || this.phase === 'win' || this.phase === 'lose' || this.phase === 'over' ? 0.55 : undefined);
    if (this.hitstop > 0 && this.phase === 'play' && this.hero.st !== 'free') { const j = Math.sin(this.now * 190) * 0.014; st.hero.root.position.x = this.hero.p.x + j; }
    st.hero.root.visible = !(this.phase === 'play' && this.hero.blink); st.updateRibbons(dt, U.uTime.value); this.vfx.update(live); this.typo.update(frozen ? 0 : raw, st.camera); st.apt.update(raw, st.camera);
    const cl = Math.min(1, this.done / Math.max(1, this.planned)); this.cleanS += ((this.phase === 'title' ? 0 : cl) - this.cleanS) * Math.min(1, raw * 2); U.uClean.value = this.cleanS; this.gloss += (this.glossTo - this.gloss) * Math.min(1, raw * 0.7); U.uGloss.value = this.gloss; if (this.phase === 'play' && this.glossTo > 0.14) this.glossTo = Math.max(0.14, this.glossTo - raw * 0.05);
    u.uCA.value *= Math.exp(-raw * 6); st.shadowFocus.copy(this.seq?.focus ?? this.hero.p);
    this.hudT -= raw; if (this.hudT <= 0) { this.hudT = 0.06; this.pushHud(); }
  }
  private playTick(dt: number, raw: number) {
    const u = this.stage.post.u; this.playSec += dt; this.hero.update(dt);
    this.time = Math.max(0, this.time - dt * this.stat.clock); this.waveLock = Math.max(0, this.waveLock - dt); this.stage.apt.setClock(this.time / 60 * (3 / Math.max(3, this.total / 60)));
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    // buffs
    let changed = false;
    for (const k in this.buffs) { if (this.buffs[k] > 0) { this.buffs[k] -= dt; if (this.buffs[k] <= 0) { delete this.buffs[k]; changed = true; } } }
    if (changed) this.recalc();
    u.uVig.value += (.34-u.uVig.value)*Math.min(1,raw*5);
    u.uDark.value+=((this.buffs.blackout>0?.94:0)-u.uDark.value)*Math.min(1,raw*5);
    u.uGray.value += ((this.buffs.depvang > 0 ? 0.55 : 0) - u.uGray.value) * Math.min(1, raw * 8);
    if (this.buffs.karaoke > 0) { this.karaT -= dt; if (this.karaT <= 0) { this.karaT = 0.8; this.cam.shake(0.18); this.typo.say(Math.random() < 0.5 ? '♪ ♫' : this.tr('♪ Ờ ơ… ♪', '♪ Laaa ♪'), V(-7.4 + Math.random(), 2.2 + Math.random() * 0.4, -2 + Math.random() * 3), { size: 0.3, fill: '#ffd1e6', fill2: '#ff6fae', life: 0.8 }); } }
    const pull = (this.has('namcham') ? 1.7 + 0.7 * this.has('namcham') : 0) + (this.buffs.cat > 0 ? 3 : 0) + (this.buffs.magnet > 0 ? 9 : 0);
    if (pull && dt > 0) for (const it of this.field.items) if (it.st === 'rest') { const dx = this.hero.p.x - it.p.x, dz = this.hero.p.z - it.p.z, d = Math.hypot(dx, dz); if (d < pull && d > 0.85) { const sp = this.buffs.magnet > 0 ? 6 : 1.5; it.p.x += (dx / d) * dt * sp; it.p.z += (dz / d) * dt * sp; } }
    for (const k of [1, 2, 3, 4, 5] as const) if (this.input.take(('u' + k) as Action)) this.tryUlt(k); if (this.phase !== 'play') return;
    const v = Math.hypot(this.hero.v.x, this.hero.v.z), sp = this.hero.st === 'dash' ? 0.55 : this.hero.st === 'slide' ? 0.32 : 0; u.uSpeed.value += (sp - u.uSpeed.value) * Math.min(1, raw * 16); u.uSpeedR.value = 0.44; (u.uSpeedCol.value as THREE.Color).set('#ffffff'); u.uRB.value += ((v > 9 ? 0.5 : 0) - u.uRB.value) * Math.min(1, raw * 12); this.focus(_a.copy(this.hero.p).setY(1));
    if (this.flow >= 100) { this.sinceFlow -= raw; if (this.sinceFlow <= 0) { this.sinceFlow = 0.05; const a = Math.random() * 6.283; this.vfx.add({ t: FX.STREAK, p: _a.set(this.hero.p.x + Math.cos(a) * 0.42, 0.1 + Math.random() * 0.5, this.hero.p.z + Math.sin(a) * 0.42), v: _b.set(0, 3.6 + Math.random() * 2, 0), s: 0.1, life: 0.32, c: Math.random() < 0.5 ? '#ffc928' : '#ff6a2c' }); } }
    const left = this.time, dang = left < 20 ? 0.4 + 0.35 * Math.sin(this.now * 6.5) * (left < 10 ? 1 : 0.4) : this.hp <= 1 ? 0.35 + 0.15 * Math.sin(this.now * 8) : 0; u.uDanger.value += (Math.max(0, dang) - u.uDanger.value) * Math.min(1, raw * 6);
    const sec = Math.ceil(left); if (sec !== this.tickS) { this.tickS = sec; if (sec <= 10 && sec > 0) { this.sfx.tick(sec <= 5); this.cam.shake(0.14); } if (sec === 20 || (sec === 30 && this.total > 100)) { this.banner(this.tr(`CÒN ${sec} GIÂY!`, `${sec} SECONDS!`), this.tr('Có tiếng dép ngoài hành lang…', 'Slippers in the hallway…'), 'mom'); for (let i = 0; i < 4; i++) this.sfx.slap(i * 0.45, 0.8); } }
    if (this.sfx.music) { this.sfx.music.level = left < 20 ? 3 : this.combo >= 25 || this.enemies.boss ? 2 : 1; this.sfx.music.bpm = left < 20 ? 172 : this.enemies.boss ? 162 : 150; }
    this.smsTick(dt); this.durianTick(dt); this.jobTick(dt);this.motherCallTick(dt);if(this.phase!=='play')return;
    this.achT -= raw; if (this.achT <= 0) { this.achT = 3; const s = meta.stats; const bc = s.cleaned, bm = s.maxCombo, bk = s.kills; void bc; void bk; if (this.best > bm) { s.maxCombo = this.best; this.achievements(); } }
    const mess = this.field.trashLeft + this.field.stainLeft + this.field.dishLeft, boss = this.enemies.boss, more = this.wave < this.plan.length - 1;
    if (this.pendingPicks > 0 && this.hero.st === 'free' && this.waveLock <= 0 && this.hitstop <= 0 && !this.timers.length) { this.openPick(); return; }
    if (more && this.waveLock <= 0 && (mess <= 4 || this.total - left > (this.total * 0.8 * (this.wave + 1)) / this.plan.length)) this.nextWave();
    else if (!more && this.waveLock <= 0 && mess === 0 && !boss && !this.timers.length) {
      for (const b of [...this.enemies.list]) { this.vfx.puff(b.p, 5, 0.4, 0.25, '#cfc3df'); this.done++; }
      this.enemies.clear(); this.sfx.ding(); this.sfx.tada(); this.typo.say(this.tr('SẠCH BÓNG!', 'SPOTLESS!'), _a.copy(this.hero.p).setY(2.4), { size: 0.8, fill: '#ffe08a', fill2: '#ff9a3c', front: true, life: 1 });
      this.waveLock = 99; this.after(0.9, () => { if (this.phase === 'play') this.finish(); }); return;
    }
    if (left <= 0) this.finish();
  }
  // Donor (2)'s timed side chores, isolated from the single day clock and persistent Daily quests.
  private jobGain(kind:'clean'|'kill',n:number) { if(this.job?.state==='live'&&this.job.kind===kind)this.job.p+=n; }
  private jobTick(dt:number) {
    if(!dt || this.mode==='classic')return;
    if(this.job?.state==='live') {
      const j=this.job;j.left=Math.max(0,j.left-dt);if(j.kind==='combo')j.p=Math.max(j.p,this.combo);
      if(j.p>=j.n || !j.left) {
        j.state=j.p>=j.n?'won':'lost';this.jobResult=2.8;this.jobAt=19;
        if(j.state==='won'){const c=8+this.day*2;this.coins+=c;this.time+=4;this.total=Math.max(this.total,this.time);this.addScore(450+this.day*35);this.sfx.coin(8);}
      }
      hud.set({job:{...j}});return;
    }
    if(this.job){this.jobResult-=dt;if(this.jobResult<=0){this.job=null;hud.set({job:null});}return;}
    this.jobAt-=dt;
    if(this.jobAt>0||this.time<22||this.enemies.boss||hud.s.sms||this.hero.st==='hurt')return;
    const kinds=['clean','kill','combo'] as const, kind=kinds[(this.jobNumber++ + this.day-1)%kinds.length];
    this.job={kind,n:kind==='clean'?12:kind==='kill'?2:18,p:0,left:14,total:14,state:'live'};
    hud.set({job:{...this.job}});this.sfx.sms();
  }
  private durianCount(n:number) {
    const lv=this.has('saurieng'), d=this.durian;if(!lv||this.phase!=='play')return;
    d.progress+=n;const need=[0,34,25,17][Math.min(3,lv)];
    if(d.progress>=need&&d.mode==='idle') {
      d.progress%=need;
      if(!d.mesh){d.mesh=toonMesh(durianGeo(),{layer:2,outline:2.4});this.stage.scene.add(d.mesh);}
      const [x,z]=this.field.spot(.4,this.hero.p,2.2);d.mesh.position.set(x,5,z);d.mesh.visible=true;d.mesh.rotation.set(0,0,0);d.velocity.set(0,0,0);d.mode='fall';d.t=0;
    }
  }
  private durianTick(dt:number) {
    const d=this.durian,m=d.mesh;if(!m||d.mode==='idle'||!dt)return;d.t+=dt;
    if(d.mode==='rest'){m.rotation.z=Math.sin(d.t*5)*.05;if(d.t>22){m.visible=false;d.mode='idle';}return;}
    d.velocity.y-=17*dt;m.position.addScaledVector(d.velocity,dt);m.rotation.x+=dt*(d.mode==='fly'?13:1.2);
    if(d.mode==='fall'&&m.position.y<=0){m.position.y=0;m.rotation.x=0;d.mode='rest';d.t=0;this.sfx.thud();this.cam.shake(.22);this.vfx.puff(m.position,5,.6,.2);return;}
    if(d.mode==='fly'&&(d.t>.55||(d.t>.08&&this.enemies.list.some(e=>e.st!=='dead'&&Math.hypot(e.p.x-m.position.x,e.p.z-m.position.z)<e.r+.35)))) {
      const p=m.position.clone().setY(.15);m.visible=false;d.mode='idle';this.sfx.boom();this.cam.shake(.55);this.vfx.ground(p,3.2,'#e8f08a',.5);this.vfx.puff(p,18,2.2,.48,'#cfd96a');this.vfx.scraps(p,12,['#a8b548','#ffd95e','#fff6e3'],7);
      this.typo.say('THÚÚÚI!',p.clone().setY(1.3),{size:.77,fill:'#f4ff9a',fill2:'#7a9a2a'});this.blast(p,2.7,3,{wipe:true,color:'#d7e06a'});
    }
  }
  private motherCallTick(dt:number) {
    if(this.mode==='daily'||!dt)return;
    this.callAt-=dt;
    if(this.callAt>0||this.time<18||this.enemies.boss||this.hero.st!=='free'||this.hitstop>0||this.pendingPicks>0||this.timers.length||hud.s.sms||hud.s.card)return;
    this.startMotherCall();
  }
  startMotherCall() {
    if(this.phase!=='play')return false;
    this.callReturn={p:this.hero.p.clone(),yaw:this.hero.yaw};this.callElapsed=0;this.callReact=0;
    const order=[0,1,2];for(let i=2;i>0;i--){const j=Math.floor(this.rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    this.callData={i:Math.floor(this.rnd()*CALLS.length),order,picked:-1,left:7};
    this.callAt=64+this.rnd()*36;this.sfx.duck(.17,.9,.3);this.input.reset();this.play(callSeq(this,a=>this.sfx.mom(a)),'call');
    hud.set({sms:null,call:null,callOutcome:null});return true;
  }
  private updateCall(dt:number) {
    const c=this.callData;if(!c)return;this.callElapsed+=dt;
    if(c.picked<0&&this.callElapsed>=.7){
      c.left=Math.max(0,7-(this.callElapsed-.7));
      if(!c.left){this.answerCall(-1,false);return;}
      hud.set({call:{...c,left:Math.ceil(c.left*10)/10}});
    } else if(c.picked>=0){
      this.callReact-=dt;if(this.callReact<=0&&this.callReturn){
        const q=this.callReturn;this.callData=null;this.callReturn=null;
        hangUp();hud.set({call:null,callOutcome:null});this.resume(q.p,q.yaw);
      }
    }
  }
  answerCall(pos:number,skip=false) {
    const c=this.callData;
    if(this.phase!=='call'||!c||c.picked>=0||(!skip&&this.callElapsed<.7))return;
    const value: -1|0|1 = skip ? 0 : pos>=0&&pos<3 ? CALLS[c.i].o[c.order[pos]][1] : -1;
    c.picked=pos>=0&&pos<3?pos:3;
    if(value===1){this.time+=12;this.addFlow(30);meta.stats.sms++;commit();}
    else if(value===0&&!skip)this.time+=3;
    else if(value===-1){this.time=Math.max(3,this.time-9);this.field.scatter(9,true);this.planned+=9;}
    this.total=Math.max(this.total,this.time);
    this.callReact=skip?.18:2.1;this.sfx.mom(value<0?.95:value>0?.25:.42);
    if(!skip){
      const r=this.stage.hero;
      if(value===1){r.setFace({EYE_Joy:1,MTH_Fun:1},true);this.sfx.ding();}
      else if(value===0){r.setFace({BRW_Sorrow:.7,MTH_I:.7},true);}
      else{r.setFace({EYE_Surprised:1,MTH_O:1},true);this.cam.shake(.65);this.stage.post.impact([{mode:3,frames:1},{mode:4,frames:1}],.5);this.after(.12,()=>this.sfx.smack());}
    }
    hud.set({call:{...c},callOutcome:value,caption:''});
  }
  private trackText(k: number) {
    const i = k < 0.18 ? 0 : k < 0.38 ? 1 : k < 0.56 ? 2 : k < 0.7 ? 3 : k < 0.84 ? 4 : k < 0.94 ? 5 : 6;
    const list = TRACK[i], t = list[this.trackPick % list.length];
    return this.tr(t[0], t[1]);
  }
  private pushHud() {
    const h = this.hero, k = this.enemies.boss, elapsed = clamp(1 - this.time / Math.max(1, this.total), 0, 1);
    const icons: Record<string, [string, number]> = { trada: ['🧋', 9], depvang: ['🩴', 5], cat: ['🐈', 10], karaoke: ['🎤', 12], blackout: ['🔦', 11], magnet: ['🧲', 3] };
    const buffs = Object.entries(this.buffs).filter(([, t]) => t > 0).map(([id, t]) => ({ id, icon: icons[id]?.[0] ?? '✨', k: Math.round((t / (icons[id]?.[1] ?? 10)) * 20) / 20 }));
    if (this.powers.shield) buffs.push({ id: 'shield', icon: '🍚', k: 1 });
    const name = k ? this.tr(BOSS_NAME[k.kind][0], BOSS_NAME[k.kind][2]) : '';
    const near = this.phase === 'play' && this.powers.nearCat ? 'cat' : this.phase === 'play' && h.nearSink && this.field.dishLeft > 0 ? 'sink' : '';
    hud.set({
      time: Math.ceil(this.time * 10) / 10, total: this.total, clean: Math.min(1, this.done / Math.max(1, this.planned)), goal: this.goal(), trash: this.field.trashLeft, stain: this.field.stainLeft, dish: this.field.dishLeft,
      flow: Math.round(this.flow), cosmos: this.cosmos, combo: this.combo, comboLeft: Math.round(Math.max(0, this.comboT / 3.4) * 20) / 20, rank: this.rank, boss: k ? { name, k: Math.round(Math.max(0, k.hp / k.max) * 100) / 100 } : null, near,
      hp: this.hp, maxHp: this.maxHp, coins: this.coins, score: this.score, level: this.level, xp: Math.round((this.xp / this.xpNeed()) * 50) / 50, dashes: h.dashes, maxDashes: h.maxDashes, counts: this.counts,
      buffs: hud.s.buffs.length === buffs.length && buffs.every((b, i) => hud.s.buffs[i].id === b.id && hud.s.buffs[i].k === b.k) ? hud.s.buffs : buffs,
      tracker: hud.s.tracker.text === this.trackText(elapsed) && Math.abs(hud.s.tracker.k - elapsed) < 0.004 ? hud.s.tracker : { text: this.trackText(elapsed), k: elapsed },
      hurtT: this.now - this.lastPortraitHurt < 0.9 ? 1 : 0,
    });
    this.drawRadar(); this.drawMarks();
  }
  private drawRadar() {
    const cv = this.radar; if (!cv || this.phase !== 'play') return;
    this.mapT += 1; if (this.mapT % 2) return;
    const c = cv.getContext('2d'); if (!c) return;
    const W2 = cv.width, H2 = cv.height, X = (x: number) => ((x + 8.4) / 16.8) * W2, Y = (z: number) => ((z + 4.6) / 9.4) * H2;
    c.clearRect(0, 0, W2, H2);
    c.fillStyle = '#c58756'; c.fillRect(0, 0, X(3.2), H2); c.fillStyle = '#ecdcbc'; c.fillRect(X(3.2), 0, W2 - X(3.2), H2);
    c.fillStyle = 'rgba(13,10,20,.35)'; for (const r of this.stage.apt.colliders) c.fillRect(X(r.x0), Y(r.z0), X(r.x1) - X(r.x0), Y(r.z1) - Y(r.z0));
    const dot = (x: number, z: number, r: number, f: string) => { c.beginPath(); c.arc(X(x), Y(z), r, 0, 7); c.fillStyle = f; c.fill(); };
    for (const s of this.field.stains) if (!s.dead) dot(s.p.x, s.p.y, 3.4, '#7b2a66');
    for (const it of this.field.items) if (it.st !== 'gone') dot(it.p.x, it.p.z, 2.2, '#fff6e3');
    if (this.field.dishLeft) { c.fillStyle = '#2fa8d8'; c.fillRect(X(SINK.x) - 6, Y(SINK.z), 12, 6); }
    for (const p of this.powers.picks) dot(p.p.x, p.p.z, 2.6, '#ffc928');
    for (const e of this.enemies.list) if (e.st !== 'dead') { dot(e.p.x, e.p.z, e.king ? 8 : 3.6, '#0d0a14'); dot(e.p.x, e.p.z, e.king ? 6 : 2.4, '#ff3a2c'); }
    dot(this.powers.catP.x, this.powers.catP.z, 3.6, '#2a1f3a'); dot(this.powers.catP.x, this.powers.catP.z, 1.4, '#ff9ac8');
    const h = this.hero, f = h.fwd();
    c.beginPath(); c.moveTo(X(h.p.x) + f.x * 9, Y(h.p.z) + f.z * 9); c.lineTo(X(h.p.x) - f.z * 5 - f.x * 4, Y(h.p.z) + f.x * 5 - f.z * 4); c.lineTo(X(h.p.x) + f.z * 5 - f.x * 4, Y(h.p.z) - f.x * 5 - f.z * 4); c.closePath(); c.fillStyle = '#ffc928'; c.strokeStyle = '#0d0a14'; c.lineWidth = 2.5; c.stroke(); c.fill();
  }
  /** arrows toward the last few messes, so no one hunts for a single sock */
  private drawMarks() {
    const l = this.layer; if (!l) return;
    const list: THREE.Vector3[] = [];
    if (this.phase === 'play') {
      const mess = this.field.trashLeft + this.field.stainLeft;
      if (mess > 0 && mess <= 6 && this.wave >= this.plan.length - 1) { for (const it of this.field.items) if (it.st === 'rest') list.push(it.p); for (const s of this.field.stains) if (!s.dead) list.push(V(s.p.x, 0, s.p.y)); }
      const b = this.enemies.boss; if (b) list.push(b.p);
    }
    while (this.marks.length < 8) { const el = document.createElement('div'); el.className = 'mark'; el.style.display = 'none'; l.appendChild(el); this.marks.push(el); }
    this.marks.forEach((el, i) => {
      const p = list[i]; if (!p) { el.style.display = 'none'; return; }
      const v = _d.copy(p).setY(p.y + 0.7).project(this.stage.camera);
      const off = Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.86 || v.z > 1;
      const sx = v.z > 1 ? -v.x : v.x, sy = v.z > 1 ? -1 : v.y;
      el.style.display = 'block';
      el.style.left = `${(clamp(sx, -0.93, 0.93) * 0.5 + 0.5) * 100}%`; el.style.top = `${(-clamp(sy, -0.82, 0.82) * 0.5 + 0.5) * 100}%`;
      el.style.transform = `translate(-50%,-100%) rotate(${off ? Math.atan2(sx, sy) * (180 / Math.PI) + 180 : 0}deg)`;
    });
  }
  /** replay a cinematic from the title screen */
  theater(id: Entrance | 'doom' | 'cat' | 'fail') {
    if (this.phase !== 'title') return;
    this.unlockAudio(); this.title(); this.mode = 'endless';
    if (id === 'doom') this.play(doomFinale(this, () => this.title()), 'cut');
    else if (id === 'cat') this.play(catVase(this, () => this.title()), 'cut');
    else {
      const pass = id !== 'fail', q = pass ? QUOTES[Math.floor(Math.random() * QUOTES.length)] : FAIL_QUOTES[2];
      this.play(inspection(this, { pass, entrance: id === 'fail' ? 'door' : id, day: meta.stats.maxDay || 1, counts: 3, clean: pass ? 99 : 12, quote: this.tr(q[0], q[1]), gag: Math.floor(Math.random() * 6) }, () => this.title()), 'cut');
    }
  }
  draw() { this.stage.render(this.seq?.panels); }
  /** deterministic stepping for tests and captures */
  sim(sec: number, step = 1 / 60) { for (let t = 0; t < sec - 1e-6; t += step) this.frame(step); }
}

export const BOSS_KINDS = BOSSES;
export type { Comic };
