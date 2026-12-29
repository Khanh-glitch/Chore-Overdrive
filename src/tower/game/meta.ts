import { loadSave, persist } from '../../game/rogue/save';
import type { PropName } from './actors/hero';
import type { Stats } from './upgrades';

/** Everything that survives a slipper to the face. Currency: phiếu bé ngoan, the only one that ever mattered. */

export interface Weapon { id: string; name: string; ic: string; desc: string; prop: PropName; cost: number; spd: number; range: number; arc: number; dmg: number; scrub: number; chain: number; col: [number, number, number]; word: string }
export const WEAPONS: Weapon[] = [
  { id: 'choi', name: 'Chổi Đót', ic: '🧹', desc: 'Cân bằng. Đáng tin. Hơi rụng.', prop: 'broom', cost: 0, spd: 1, range: 1, arc: 1, dmg: 1, scrub: 1, chain: 0, col: [1.05, 0.78, 0.3], word: 'RẦM!' },
  { id: 'lau', name: 'Cây Lau Nhà', ic: '🪣', desc: 'Quét rộng, vết bẩn sạch trong một nhát. Đánh quái hơi mềm lòng.', prop: 'mop', cost: 8, spd: 0.92, range: 1.12, arc: 1.3, dmg: 0.8, scrub: 2, chain: 0, col: [0.45, 0.85, 1.1], word: 'OẠCH!' },
  { id: 'vot', name: 'Vợt Muỗi Điện', ic: '🏸', desc: 'Nhanh như điện. Trúng một giật hai. Có mùi khét.', prop: 'racket', cost: 14, spd: 1.28, range: 0.9, arc: 1, dmg: 0.8, scrub: 0.8, chain: 2, col: [0.55, 1.05, 1.25], word: 'RẸT!' },
  { id: 'chao', name: 'Chảo Chống Dính', ic: '🍳', desc: 'Chậm mà đau. Đòn ba dội chuông, quái bay như bóng chuyền. Còn dính quả trứng.', prop: 'pan', cost: 20, spd: 0.8, range: 0.98, arc: 1.1, dmg: 2, scrub: 1, chain: 0, col: [1.2, 0.5, 0.25], word: 'BENG!' },
  { id: 'dep', name: 'Dép Tổ Ong Của Mẹ', ic: '🩴', desc: 'Báu vật gia truyền. Mỗi đòn phóng dép đi xa, dép tự về. Mẹ chưa biết bạn lấy.', prop: 'dep', cost: 40, spd: 1.08, range: 0.85, arc: 0.9, dmg: 1, scrub: 0.8, chain: 0, col: [1.1, 0.95, 0.6], word: 'BỐP!' },
];

export interface Hat { id: string; name: string; ic: string; desc: string; cost: number; apply?: (s: Stats) => void }
export const HATS: Hat[] = [
  { id: 'none', name: 'Tóc Tự Nhiên', ic: '💇', desc: 'Ngủ dậy là vậy.', cost: 0 },
  { id: 'nonla', name: 'Nón Lá', ic: '👒', desc: 'Tiền rơi +10%. Che nắng trong nhà.', cost: 5, apply: (s) => (s.coin *= 1.1) },
  { id: 'thau', name: 'Thau Nhựa Đỏ', ic: '🪣', desc: 'Lướt hồi nhanh hơn 20%.', cost: 8, apply: (s) => (s.dashCd *= 0.8) },
  { id: 'noi', name: 'Nồi Cơm Điện', ic: '🍚', desc: 'Mỗi tầng chặn một cú va. Còn cơm cháy.', cost: 12, apply: (s) => (s.shield += 1) },
  { id: 'ga', name: 'Mũ Gà Trống', ic: '🐓', desc: 'Kinh nghiệm +10%. Dậy sớm hơn người ta.', cost: 16, apply: (s) => (s.xp *= 1.1) },
  { id: 'vuong', name: 'Vương Miện Vỏ Lon', ic: '👑', desc: 'Phong độ tụt chậm hơn 25%.', cost: 28, apply: (s) => (s.calm *= 0.75) },
];

export interface Perk { id: string; name: string; ic: string; desc: string; max: number; cost: (lv: number) => number; apply?: (s: Stats, lv: number) => void }
export const PERKS: Perk[] = [
  { id: 'gio', name: 'Báo Thức Sớm Hơn', ic: '⏰', desc: '+5 giây khi bắt đầu, mẹ cũng tụt lại xa hơn 5 giây.', max: 5, cost: (l) => 3 + l * 3 },
  { id: 'tay', name: 'Tay Dài Như Tiền Điện', ic: '💪', desc: '+5% tầm quét.', max: 4, cost: (l) => 4 + l * 4, apply: (s, l) => (s.range *= 1 + l * 0.05) },
  { id: 'chan', name: 'Chân Quen Chạy Trốn', ic: '🏃', desc: '+4% tốc độ chạy.', max: 4, cost: (l) => 4 + l * 4, apply: (s, l) => (s.speed *= 1 + l * 0.04) },
  { id: 'no', name: 'Dồn Nén Nhiều Năm', ic: '😤', desc: 'Vào mỗi tầng với +15 Nộ.', max: 3, cost: (l) => 5 + l * 5 },
  { id: 'xe', name: 'Bàn Tay Nhám', ic: '🤏', desc: '+1 lượt xé lại tờ rơi mỗi ván.', max: 3, cost: (l) => 4 + l * 5 },
  { id: 'gia', name: 'Mặt Dày Trả Giá', ic: '😏', desc: 'Cô Sáu bớt 10%.', max: 3, cost: (l) => 5 + l * 5 },
  { id: 'khen', name: 'Giấy Khen Lớp Một', ic: '🏅', desc: 'Bắt đầu ván với một bản năng tự chọn.', max: 2, cost: (l) => 12 + l * 14 },
];

export type Stat = 'clean' | 'roach' | 'parry' | 'dodge' | 'ult' | 'floor' | 'boss' | 'combo' | 'rank' | 'coin' | 'evo' | 'call' | 'perfect' | 'lotto' | 'foe';
export interface Quest { id: string; text: string; key: Stat; n: number; pay: number; peak?: boolean }
export const QUESTS: Quest[] = [
  { id: 'clean', text: 'Dọn 150 món', key: 'clean', n: 150, pay: 3 }, { id: 'floor3', text: 'Lên tới tầng 3', key: 'floor', n: 3, pay: 4, peak: true },
  { id: 'dodge', text: 'Né sát nút 5 lần', key: 'dodge', n: 5, pay: 4 }, { id: 'roach', text: 'Đập 15 con gián', key: 'roach', n: 15, pay: 3 },
  { id: 'ult', text: 'Tung 4 Ultimate', key: 'ult', n: 4, pay: 3 }, { id: 'combo', text: 'Liên hoàn 45', key: 'combo', n: 45, pay: 4, peak: true },
  { id: 'call', text: 'Qua mặt mẹ 3 cuộc gọi video', key: 'call', n: 3, pay: 4 }, { id: 'boss', text: 'Hạ 2 trùm', key: 'boss', n: 2, pay: 5 },
  { id: 'coin', text: 'Nhặt 200k tiền lẻ', key: 'coin', n: 200, pay: 3 }, { id: 'parry', text: 'Đỡ 3 chiếc dép bằng đồ nghề', key: 'parry', n: 3, pay: 5 },
  { id: 'evo', text: 'Hợp thể một bản năng', key: 'evo', n: 1, pay: 6 }, { id: 'perfect', text: 'Dọn sạch 100% một tầng', key: 'perfect', n: 1, pay: 5 },
  { id: 'lotto', text: 'Cào 3 tờ vé số', key: 'lotto', n: 3, pay: 3 }, { id: 'floor5', text: 'Lên tới tầng 5', key: 'floor', n: 5, pay: 7, peak: true },
  { id: 'rank', text: 'Đạt hạng CON NHÀ NGƯỜI TA', key: 'rank', n: 6, pay: 6, peak: true }, { id: 'foe', text: 'Đập 80 con quái', key: 'foe', n: 80, pay: 4 },
  { id: 'floor8', text: 'Lên tới tầng 8', key: 'floor', n: 8, pay: 12, peak: true },
];
export const QUEST = (id: string) => QUESTS.find((q) => q.id === id)!;

export interface Save {
  phieu: number; best: number; floor: number; runs: number; wins: number; seen: boolean; ults: number[];
  perks: Record<string, number>; weapons: string[]; weapon: string; hats: string[]; hat: string; evo: string[]; quests: { id: string; p: number }[]; qi: number;
}
const fresh = (): Save => ({ phieu: 0, best: 0, floor: 0, runs: 0, wins: 0, seen: false, ults: [], perks: {}, weapons: ['choi'], weapon: 'choi', hats: ['none'], hat: 'none', evo: [], quests: QUESTS.slice(0, 3).map((q) => ({ id: q.id, p: 0 })), qi: 3 });


export class Meta {
  s: Save;private previous!:Save;
  constructor() {
    let q: Partial<Save> = {};
    const master=loadSave(); q={...master.tower,phieu:master.bank,hat:master.hat??'none',hats:master.hats??['none']};
    this.s = { ...fresh(), ...q };
    this.s.quests = this.s.quests.filter((x) => QUESTS.some((y) => y.id === x.id));
    this.previous=structuredClone(this.s);
  }
  put(p: Partial<Save>) { this.s = { ...this.s, ...p }; this.flush(); return this.s; }
  flush() {const master=loadSave();const prev=this.previous,local=this.s;
    master.bank=Math.max(0,master.bank+local.phieu-prev.phieu);
    master.hats=[...new Set([...(master.hats??['none']),...local.hats])];
    if(local.hat!==prev.hat)master.hat=local.hat;
    const {phieu:_p,hat:_h,hats:_hs,...fields}=local;
    const updated={...master.tower};for(const k of Object.keys(fields) as (keyof typeof fields)[]){
      if(JSON.stringify(local[k])!==JSON.stringify(prev[k]))Object.assign(updated,{[k]:fields[k]});}
    master.tower=updated;persist(master);
    Object.assign(this.s,{...master.tower,phieu:master.bank,hat:master.hat??'none',hats:master.hats});this.previous=structuredClone(this.s);}
  private syncWallet(){const m=loadSave();this.s.phieu=m.bank;this.previous.phieu=m.bank;this.s.hats=this.previous.hats=[...(m.hats??['none'])];this.s.hat=this.previous.hat=m.hat??'none';}


  perk(id: string) { return this.s.perks[id] ?? 0; }
  buyPerk(id: string) { this.syncWallet();const p = PERKS.find((x) => x.id === id)!, l = this.perk(id), c = p.cost(l); if (l >= p.max || this.s.phieu < c) return false; this.put({ phieu: this.s.phieu - c, perks: { ...this.s.perks, [id]: l + 1 } }); return true; }
  /** Owned: equip. Not owned: pay, then equip. */
  gear(k: 'weapon' | 'hat', id: string) {this.syncWallet();
    const own = k === 'weapon' ? this.s.weapons : this.s.hats, cost = (k === 'weapon' ? WEAPONS : HATS).find((x) => x.id === id)!.cost;
    if (own.includes(id)) { this.put({ [k]: id }); return true; }
    if (this.s.phieu < cost) return false;
    this.put({ phieu: this.s.phieu - cost, [k]: id, [k === 'weapon' ? 'weapons' : 'hats']: [...own, id] });
    return true;
  }
  /** The nearest thing worth one more run. */
  carrot() {
    const s = this.s, L = [...WEAPONS.filter((w) => !s.weapons.includes(w.id)), ...HATS.filter((h) => !s.hats.includes(h.id)), ...PERKS.filter((p) => this.perk(p.id) < p.max).map((p) => ({ name: p.name, ic: p.ic, cost: p.cost(this.perk(p.id)) }))].sort((a, b) => a.cost - b.cost);
    const next = L.find((x) => x.cost > s.phieu), now = L.filter((x) => x.cost <= s.phieu).pop();
    return { now: now ? `${now.ic} ${now.name}` : null, next: next ? { name: `${next.ic} ${next.name}`, lack: next.cost - s.phieu } : null };
  }
  /** Advance quests. Finished ones pay out at once and are swapped for the next in line. */
  track(key: Stat, n = 1): Quest[] {
    const won: Quest[] = [];
    for (const q of this.s.quests) {
      const d = QUEST(q.id); if (d.key !== key || q.p >= d.n) continue;
      q.p = Math.min(d.n, d.peak ? Math.max(q.p, n) : q.p + n);
      if (q.p >= d.n) won.push(d);
    }
    if (won.length) this.put({ phieu: this.s.phieu + won.reduce((a, q) => a + q.pay, 0) });
    return won;
  }
  /** Between runs: retire finished quests. */
  deal() {
    let qi = this.s.qi; const live = this.s.quests.filter((q) => q.p < QUEST(q.id).n);
    for (let g = 0; live.length < 3 && g < QUESTS.length * 2; g++) { const q = QUESTS[qi++ % QUESTS.length]; if (!live.some((x) => x.id === q.id)) live.push({ id: q.id, p: 0 }); }
    this.put({ quests: live, qi });
  }
}
