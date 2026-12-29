import { Rng } from '../core/math';
import { CHAR, WEAPON } from '../data/loadout';
import { MODS } from '../data/modifiers';
import { RELIC, RELICS } from '../data/relics';
import { activeDuos, DUOS, RARITY, UP, UPGRADES, type Upgrade } from '../data/upgrades';
import { baseStats, type Stats } from './stats';
import type { Save } from './save';

export type NodeKind = 'clean' | 'elite' | 'boss' | 'shop' | 'event' | 'rest' | 'mom';
export type BossKind = 'golem' | 'washer' | 'queen' | 'cooker';
export interface MapNode { id: string; row: number; x: number; kind: NodeKind; next: string[]; mod?: string; boss?: BossKind }
export interface RunData {
  journal?: {day:number,kind:NodeKind,pass?:boolean,pct?:number}[];
  mode: 'week' | 'daily'; seed: number; dayKey: string; char: string; weapon: string; heat: number; week: number;
  map: MapNode[][]; at: string | null; path: string[];
  hp: number; coins: number; ups: Record<string, number>; relics: string[]; rerolls: number; xp: number; level: number; special: number;
  revived: string[]; hpBonus: number; timeNext: number; events: string[];
  cleaned: number; kills: number; broken: number; ults: number; days: number; daysWon: number; maxCombo: number; hits: number; parries: number; earned: number; score: number;
}
export interface Choice { id: string; lv: number; isNew: boolean; duo?: string }
export interface ShopItem { key: string; kind: 'up' | 'relic' | 'heal' | 'reroll' | 'uncurse' | 'special' | 'level'; ref?: string; name: string; desc: string; icon: string; price: number; sold: boolean; rarity?: string }

export const NODE_INFO: Record<NodeKind, { name: string; icon: string; desc: string; col: string }> = {
  clean: { name: 'Ngày Thường', icon: '🧹', desc: 'Dọn đạt mức sạch trước khi hết giờ. Thưởng 1 Bản Năng.', col: '#fff6e6' },
  elite: { name: 'Tổng Vệ Sinh', icon: '💀', desc: 'Bừa hơn, quái hơn. Thưởng Gia Bảo + Bản Năng.', col: '#ffb4a8' },
  boss: { name: 'Trùm Giữa Tuần', icon: '👹', desc: 'Một con trùm chiếm nhà. Thưởng Gia Bảo + Tuyệt Kỹ.', col: '#ff6b5e' },
  shop: { name: 'Chợ Bà Tám', icon: '🛒', desc: 'Mua Bản Năng, Gia Bảo, bánh mì.', col: '#ffd426' },
  event: { name: 'Chuyện Xóm', icon: '❓', desc: 'Chuyện gì đó sẽ xảy ra. Hên xui.', col: '#c9e7ff' },
  rest: { name: 'Ngủ Trưa', icon: '😴', desc: 'Hồi máu, hoặc luyện một Bản Năng.', col: '#cfeccf' },
  mom: { name: 'MẸ VỀ!', icon: '👩', desc: 'Tổng kiểm tra cuối tuần. Đối mặt cơn thịnh nộ của Mẹ.', col: '#ff2e3c' },
};

export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const rngFor = (run: { seed: number; week: number }, tag: string) => new Rng(hash(`${run.seed}|${run.week}|${tag}`) | 0);
export const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function makeMap(r: Rng): MapNode[][] {
  const rows: NodeKind[][] = [
    ['clean'],
    r.shuffle(['clean', 'event', r.next() < 0.5 ? 'elite' : 'clean'] as NodeKind[]),
    r.shuffle(['clean', 'shop', r.next() < 0.6 ? 'elite' : 'event'] as NodeKind[]),
    ['boss', 'boss'],
    r.shuffle(['clean', 'elite', r.next() < 0.5 ? 'rest' : 'event'] as NodeKind[]),
    r.shuffle(['shop', 'rest', 'elite'] as NodeKind[]),
    ['mom'],
  ];
  const bosses = r.shuffle(['golem', 'washer', 'queen', 'cooker'] as BossKind[]);
  const mods = r.shuffle(MODS.map((m) => m.id));
  let mi = 0;
  const map = rows.map((kinds, row) => kinds.map((kind, i): MapNode => {
    const n: MapNode = { id: `${row}-${i}`, row, x: kinds.length === 1 ? 0.5 : i / (kinds.length - 1), kind, next: [] };
    if (kind === 'boss') n.boss = bosses[i];
    if (kind === 'elite' || (kind === 'clean' && row > 0 && r.next() < 0.5)) n.mod = mods[mi++ % mods.length];
    return n;
  }));
  for (let row = 0; row < map.length - 1; row++) {
    const a = map[row], b = map[row + 1];
    for (const n of a) {
      const sorted = [...b].sort((p, q) => Math.abs(p.x - n.x) - Math.abs(q.x - n.x));
      n.next.push(sorted[0].id);
      if (sorted[1] && (r.next() < 0.6 || a.length === 1)) n.next.push(sorted[1].id);
      if (a.length === 1) b.forEach((q) => { if (!n.next.includes(q.id)) n.next.push(q.id); });
    }
    for (const q of b) if (!a.some((n) => n.next.includes(q.id))) [...a].sort((p, s) => Math.abs(p.x - q.x) - Math.abs(s.x - q.x))[0].next.push(q.id);
  }
  return map;
}

export function computeStats(ups: Record<string, number>, relics: string[], char: string, weapon: string, perks: Record<string, number>): Stats {
  const s = baseStats();
  CHAR[char]?.apply?.(s);
  WEAPON[weapon]?.apply?.(s);
  s.speed *= 1 + 0.05 * (perks.chan ?? 0);
  s.rage *= 1 + 0.1 * (perks.noky ?? 0);
  s.coin *= 1 + 0.15 * (perks.lixi ?? 0);
  s.reroll += perks.doi ?? 0;
  s.time += 5 * (perks.gio ?? 0);
  for (const [id, lv] of Object.entries(ups)) if (lv > 0) UP[id]?.apply(s, Math.min(lv, UP[id].max));
  for (const d of activeDuos(ups)) d.apply?.(s);
  for (const id of relics) RELIC[id]?.apply?.(s);
  return s;
}

export function hpMaxOf(run: RunData, perks: Record<string, number>) {
  const s = computeStats(run.ups, run.relics, run.char, run.weapon, perks);
  return Math.max(1, (CHAR[run.char]?.hp ?? 5) + (perks.mau ?? 0) + s.hpMax + run.hpBonus - (run.heat >= 6 ? 1 : 0));
}

export function newRun(mode: 'week' | 'daily', seed: number, char: string, weapon: string, heat: number, save: Save): RunData {
  const run: RunData = {
    mode, seed, dayKey: todayKey(), char, weapon, heat, week: 1, map: [], at: null, path: [],
    hp: 1, coins: 0, ups: {}, relics: [], rerolls: 0, xp: 0, level: 1, special: 0, revived: [], hpBonus: 0, timeNext: 0, events: [],
    cleaned: 0, kills: 0, broken: 0, ults: 0, days: 0, daysWon: 0, maxCombo: 0, hits: 0, parries: 0, earned: 0, score: 0,
  };
  run.map = makeMap(rngFor(run, 'map'));
  const perks = mode === 'daily' ? {} : save.perks;
  if ((perks.khoi ?? 0) > 0) {
    const r = rngFor(run, 'start');
    for (let i = 0; i < perks.khoi; i++) { const c = draft(run, r, 1, { curse: 0 })[0]; if (c) addUpgrade(run, c.id); }
  }
  if (mode === 'daily') { const r = rngFor(run, 'daily'); for (let i = 0; i < 2; i++) { const c = draft(run, r, 1, { curse: 0 })[0]; if (c) addUpgrade(run, c.id); } }
  run.hp = hpMaxOf(run, perks);
  return run;
}

const weightOf = (u: Upgrade, ups: Record<string, number>, luck: number) => {
  let w = RARITY[u.rarity].weight * (u.rarity === 'thuong' ? 1 : 1 + 0.3 * luck) / (u.rarity === 'thuong' ? 2 : 1);
  if (ups[u.id]) w *= 1.6;
  if (DUOS.some((d) => d.needs.includes(u.id) && d.needs.some((n) => n !== u.id && ups[n]))) w *= 1.8;
  return w;
};

const weighted = <T,>(r: Rng, pool: T[], w: (x: T) => number) => {
  const total = pool.reduce((n, x) => n + w(x), 0);
  let k = r.next() * total;
  for (const x of pool) { k -= w(x); if (k <= 0) return x; }
  return pool[pool.length - 1];
};

export function toChoice(ups: Record<string, number>, id: string): Choice {
  const lv = (ups[id] ?? 0) + 1;
  const duo = lv === 1 ? DUOS.find((d) => d.needs.includes(id) && d.needs.every((n) => n === id || (ups[n] ?? 0) > 0)) : undefined;
  return { id, lv, isNew: lv === 1, duo: duo?.name };
}

export function draft(run: { ups: Record<string, number> }, r: Rng, n: number, o: { luck?: number; curse?: number; classic?: boolean; rarity?: string } = {}): Choice[] {
  const ok = (u: Upgrade) => (run.ups[u.id] ?? 0) < u.max && !(o.classic && u.weekOnly);
  let pool = UPGRADES.filter((u) => u.rarity !== 'nguyen' && ok(u) && (!o.rarity || u.rarity === o.rarity));
  if (!pool.length) pool = UPGRADES.filter((u) => u.rarity !== 'nguyen' && ok(u));
  const out: Upgrade[] = [];
  while (out.length < n && pool.length) {
    const u = weighted(r, pool, (x) => weightOf(x, run.ups, o.luck ?? 0));
    out.push(u); pool = pool.filter((x) => x !== u);
  }
  const curses = UPGRADES.filter((u) => u.rarity === 'nguyen' && ok(u));
  if (out.length > 1 && curses.length && r.next() < (o.curse ?? 0.22)) out[r.int(0, out.length - 1)] = r.pick(curses);
  return out.map((u) => toChoice(run.ups, u.id));
}

export function draftRelics(run: { relics: string[] }, r: Rng, n: number) {
  return r.shuffle(RELICS.filter((x) => !run.relics.includes(x.id))).slice(0, n).map((x) => x.id);
}

export function addUpgrade(run: RunData, id: string) {
  const u = UP[id];
  if (!u) return;
  run.ups[id] = Math.min(u.max, (run.ups[id] ?? 0) + 1);
  if (id === 'banhmi') run.hp += 1;
}

/** Level an existing instinct (or learn a new one if nothing can level). Returns its name. */
export function levelRandom(run: RunData, r: Rng) {
  const own = Object.keys(run.ups).filter((id) => UP[id] && run.ups[id] < UP[id].max);
  if (own.length) { const id = r.pick(own); addUpgrade(run, id); return `${UP[id].name} lên cấp ${run.ups[id]}`; }
  const c = draft(run, r, 1, { curse: 0 })[0];
  if (!c) return 'Đã tối đa mọi thứ';
  addUpgrade(run, c.id);
  return UP[c.id].name;
}

export function addRelic(run: RunData, id: string, r: Rng) {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'kimchi') { levelRandom(run, r); levelRandom(run, r); }
}

export function shopStock(run: RunData, r: Rng, luck: number): ShopItem[] {
  const sale = (run.relics.includes('lixi') ? 0.7 : 1) * (run.heat >= 3 ? 1.3 : 1);
  const price = (p: number) => Math.round((p * sale) / 5) * 5;
  const items: ShopItem[] = draft(run, r, 3, { luck: luck + 1, curse: 0 }).map((c) => {
    const u = UP[c.id];
    return { key: 'up-' + c.id, kind: 'up', ref: c.id, name: u.name + (c.lv > 1 ? ` Lv${c.lv}` : ''), desc: u.desc(c.lv), icon: u.icon, price: price(RARITY[u.rarity].price), sold: false, rarity: u.rarity };
  });
  for (const id of draftRelics(run, r, 2)) { const x = RELIC[id]; items.push({ key: 'relic-' + id, kind: 'relic', ref: id, name: x.name, desc: x.desc, icon: x.icon, price: price(x.price), sold: false }); }
  items.push({ key: 'heal', kind: 'heal', name: 'Bánh Mì Đầy Đủ', desc: 'Hồi 3 máu.', icon: '🥖', price: price(40), sold: false });
  items.push({ key: 'level', kind: 'level', name: 'Lớp Học Thêm', desc: 'Một Bản Năng ngẫu nhiên lên cấp.', icon: '📚', price: price(60), sold: false });
  items.push({ key: 'reroll', kind: 'reroll', name: 'Thẻ Đổi Bài', desc: '+2 lượt đổi thẻ.', icon: '🔁', price: price(30), sold: false });
  items.push({ key: 'special', kind: 'special', name: 'Vé Tuyệt Kỹ', desc: 'Một lần Tổng Vệ Sinh Vũ Trụ hoặc Vạn Dép (phím 4/5).', icon: '🎫', price: price(75), sold: false });
  if (Object.keys(run.ups).some((id) => UP[id]?.rarity === 'nguyen')) items.push({ key: 'uncurse', kind: 'uncurse', name: 'Bó Hoa Xin Lỗi', desc: 'Xóa 1 lời nguyền.', icon: '💐', price: price(80), sold: false });
  return items;
}
