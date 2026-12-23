/** Persistent meta-progression: coins, permanent perks, weapons, cosmetics, achievements, daily quests and records. */

export type Lang = 'vi' | 'en';
export type WeaponId = 'choi' | 'launha' | 'vot' | 'longga' | 'chao';
export type PermId = 'tim' | 'chan' | 'noky' | 'lixi' | 'hen' | 'doi' | 'gio' | 'ninh';
export type BandId = 'do' | 'vang' | 'ngoc' | 'hong' | 'den' | 'trang';
export type Quality = 'auto' | 'low' | 'high';

export interface Stats {
  runs: number; cleaned: number; kills: number; bosses: number; maxDay: number; maxCombo: number; ults: number; perfects: number;
  dishes: number; roaches: number; pets: number; wins: number; playSec: number; sms: number;
}
export interface Best { score: number; day: number; combo: number }
export interface QuestState { id: string; goal: number; prog: number; reward: number; done: boolean }
export interface Settings { lang: Lang; muted: boolean; shake: boolean; quality: Quality; music: number; sfx: number }

export interface Save {
  v: 2; coins: number;
  perm: Record<PermId, number>;
  weapons: WeaponId[]; weapon: WeaponId;
  bands: BandId[]; band: BandId;
  ach: Record<string, boolean>;
  seen: Record<string, number>;
  stats: Stats;
  best: Record<string, Best>;
  quests: { day: string; list: QuestState[] };
  settings: Settings;
  tutorial: boolean;
}

const KEY = 'mch-save-v2';
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const fresh = (): Save => ({
  v: 2, coins: 0,
  perm: { tim: 0, chan: 0, noky: 0, lixi: 0, hen: 0, doi: 0, gio: 0, ninh: 0 },
  weapons: ['choi'], weapon: 'choi', bands: ['do'], band: 'do',
  ach: {}, seen: {},
  stats: { runs: 0, cleaned: 0, kills: 0, bosses: 0, maxDay: 0, maxCombo: 0, ults: 0, perfects: 0, dishes: 0, roaches: 0, pets: 0, wins: 0, playSec: 0, sms: 0 },
  best: {},
  quests: { day: '', list: [] },
  settings: { lang: 'vi', muted: false, shake: true, quality: 'auto', music: 1, sfx: 1 },
  tutorial: false,
});

function load(): Save {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const s = JSON.parse(raw) as Partial<Save>;
    return {
      ...base, ...s,
      perm: { ...base.perm, ...s.perm }, stats: { ...base.stats, ...s.stats }, settings: { ...base.settings, ...s.settings },
      best: { ...s.best }, ach: { ...s.ach }, seen: { ...s.seen }, quests: s.quests ?? base.quests,
    } as Save;
  } catch { return base; }
}

export const meta: Save = load();
const listeners = new Set<() => void>();
export let metaVersion = 0;
export const onMeta = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function commit() {
  metaVersion++;
  try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* storage may be blocked */ }
  listeners.forEach((f) => f());
}
export function resetSave() { Object.assign(meta, fresh(), { settings: meta.settings }); rollQuests(true); commit(); }

/* ------------------------------------------------------------------ permanent perks */
export interface PermDef { id: PermId; icon: string; max: number; cost: number[]; vi: [string, string]; en: [string, string] }
export const PERMS: PermDef[] = [
  { id: 'tim', icon: '❤️', max: 3, cost: [120, 320, 700], vi: ['Cơm Mẹ Nấu', '+1 Tim tối đa'], en: ["Mum's Cooking", '+1 max heart'] },
  { id: 'chan', icon: '🦵', max: 3, cost: [100, 260, 560], vi: ['Chân Thoăn Thoắt', '+6% tốc độ chạy'], en: ['Quick Feet', '+6% move speed'] },
  { id: 'noky', icon: '🔥', max: 3, cost: [150, 340, 720], vi: ['Máu Dọn Dẹp', '+12% nộ khí nhận được'], en: ['Cleaning Spirit', '+12% gauge gain'] },
  { id: 'lixi', icon: '🧧', max: 3, cost: [140, 360, 800], vi: ['Lì Xì Đầu Năm', '+15% xu nhận được'], en: ['Lucky Money', '+15% coins'] },
  { id: 'hen', icon: '🍀', max: 3, cost: [180, 420, 900], vi: ['Vía Thần Tài', 'Thẻ xịn xuất hiện nhiều hơn'], en: ['Lucky Charm', 'Better card rarity'] },
  { id: 'doi', icon: '🔁', max: 3, cost: [90, 220, 480], vi: ['Cãi Lý', '+1 lượt đổi thẻ mỗi ván'], en: ['Back-talk', '+1 card reroll per run'] },
  { id: 'gio', icon: '⏰', max: 3, cost: [160, 380, 760], vi: ['Mẹ Tám Chuyện', 'Mẹ về trễ thêm 4 giây/ngày'], en: ['Gossiping Mum', 'Mum arrives 4s later/day'] },
  { id: 'ninh', icon: '🥺', max: 1, cost: [900], vi: ['Nịnh Mẹ Tuyệt Kỹ', 'Xoá 1 lần Mẹ đếm, mỗi ván một lần'], en: ['Sweet Talk', 'Undo one count per run'] },
];
export function buyPerm(id: PermId) {
  const d = PERMS.find((p) => p.id === id)!; const lv = meta.perm[id];
  if (lv >= d.max || meta.coins < d.cost[lv]) return false;
  meta.coins -= d.cost[lv]; meta.perm[id]++; commit(); return true;
}

/* ------------------------------------------------------------------ weapons and headbands */
export interface WeaponDef { id: WeaponId; icon: string; cost: number; unlockDay?: number; vi: [string, string]; en: [string, string] }
export const WEAPONS: WeaponDef[] = [
  { id: 'chao', icon: '🍳', cost: 700, vi: ['Chảo Chống Dính', 'Đòn chậm hơn 12%, tầm +4%, sát thương đòn chảo x2.'], en: ['Non-stick Pan', '12% slower, +4% reach, double pan-hit damage.'] },
  { id: 'choi', icon: '🧹', cost: 0, vi: ['Chổi Đót Gia Truyền', 'Cân bằng. Combo 4 đòn kinh điển.'], en: ['Heirloom Grass Broom', 'Balanced. The classic 4-hit combo.'] },
  { id: 'launha', icon: '🪣', cost: 450, vi: ['Cây Lau Đại Đao', 'Tầm rộng +15%, mỗi đòn lau luôn vết bẩn. Đánh chậm hơn.'], en: ['Great Mop', '+15% range, every swing wipes stains. Slower.'] },
  { id: 'vot', icon: '🏸', cost: 650, vi: ['Vợt Muỗi Điện', 'Tia điện lan giữa kẻ địch. Sát thương +1 lên côn trùng.'], en: ['Electric Swatter', 'Chain lightning. +1 damage to bugs.'] },
  { id: 'longga', icon: '🪶', cost: 900, unlockDay: 5, vi: ['Chổi Lông Gà Của Mẹ', 'Siêu nhanh +25%, 20% chí mạng. Vũ khí từng đánh bạn…'], en: ["Mum's Feather Duster", '+25% speed, 20% crits. It once hit YOU…'] },
];
export interface BandDef { id: BandId; color: string; cost: number; vi: string; en: string }
export const BANDS: BandDef[] = [
  { id: 'do', color: '#e3262e', cost: 0, vi: 'Đỏ Chiến Binh', en: 'Warrior Red' },
  { id: 'trang', color: '#f6f1e6', cost: 120, vi: 'Trắng Tinh Khôi', en: 'Clean White' },
  { id: 'ngoc', color: '#2fb3a8', cost: 180, vi: 'Ngọc Lam', en: 'Jade' },
  { id: 'hong', color: '#ff6fae', cost: 240, vi: 'Hồng Chị Đại', en: 'Boss Pink' },
  { id: 'den', color: '#1c1828', cost: 320, vi: 'Đen Ninja', en: 'Ninja Black' },
  { id: 'vang', color: '#ffc928', cost: 800, vi: 'Vàng Hoàng Gia', en: 'Royal Gold' },
];
export function buyWeapon(id: WeaponId) {
  if (meta.weapons.includes(id)) { meta.weapon = id; commit(); return true; }
  const d = WEAPONS.find((w) => w.id === id)!;
  if (meta.coins < d.cost || (d.unlockDay && meta.stats.maxDay < d.unlockDay)) return false;
  meta.coins -= d.cost; meta.weapons.push(id); meta.weapon = id; commit(); return true;
}
export function buyBand(id: BandId) {
  if (meta.bands.includes(id)) { meta.band = id; commit(); return true; }
  const d = BANDS.find((w) => w.id === id)!;
  if (meta.coins < d.cost) return false;
  meta.coins -= d.cost; meta.bands.push(id); meta.band = id; commit(); return true;
}

/* ------------------------------------------------------------------ achievements */
export interface AchDef { id: string; icon: string; reward: number; vi: [string, string]; en: [string, string]; test: (s: Stats) => boolean; prog: (s: Stats) => [number, number] }
const A = (id: string, icon: string, reward: number, vi: [string, string], en: [string, string], key: keyof Stats, goal: number): AchDef => ({ id, icon, reward, vi, en, test: (s) => s[key] >= goal, prog: (s) => [Math.min(goal, s[key]), goal] });
export const ACHIEVEMENTS: AchDef[] = [
  A('tapsu', '🧹', 30, ['Tay Chổi Tập Sự', 'Dọn 100 món đồ'], ['Rookie Sweeper', 'Clean 100 messes'], 'cleaned', 100),
  A('chuyennghiep', '🧽', 150, ['Osin Chuyên Nghiệp', 'Dọn 1.500 món'], ['Pro Housekeeper', 'Clean 1,500 messes'], 'cleaned', 1500),
  A('huyenthoai', '👑', 500, ['Huyền Thoại Dọn Nhà', 'Dọn 8.000 món'], ['Cleaning Legend', 'Clean 8,000 messes'], 'cleaned', 8000),
  A('combo50', '⚡', 40, ['Tay Nhanh Hơn Não', 'Combo 50'], ['Fast Hands', '50 combo'], 'maxCombo', 50),
  A('combo200', '🌪️', 200, ['Lốc Xoáy Sạch Sẽ', 'Combo 200'], ['Cleanado', '200 combo'], 'maxCombo', 200),
  A('ngay3', '📅', 60, ['Sống Sót 3 Ngày', 'Đến ngày thứ 3 (vô tận)'], ['Day 3 Survivor', 'Reach day 3 (endless)'], 'maxDay', 3),
  A('ngay7', '🗓️', 200, ['Một Tuần Ngoan', 'Đến ngày thứ 7'], ['Good Week', 'Reach day 7'], 'maxDay', 7),
  A('ngay15', '🏆', 600, ['Con Nhà Người Ta', 'Đến ngày thứ 15'], ['The Perfect Child', 'Reach day 15'], 'maxDay', 15),
  A('boss1', '🐲', 50, ['Diệt Vua Bụi', 'Hạ 1 trùm'], ['Boss Down', 'Beat a boss'], 'bosses', 1),
  A('boss12', '⚔️', 300, ['Thợ Săn Trùm', 'Hạ 12 trùm'], ['Boss Hunter', 'Beat 12 bosses'], 'bosses', 12),
  A('gian', '🪳', 120, ['Khắc Tinh Gián Bay', 'Hạ 60 con gián'], ['Roach Slayer', 'Squash 60 roaches'], 'roaches', 60),
  A('ne', '💨', 150, ['Né Dép Thượng Thừa', 'Né hoàn hảo 30 lần'], ['Matrix Dodge', '30 perfect dodges'], 'perfects', 30),
  A('ulti', '✨', 100, ['Nhẫn Giả Việc Nhà', 'Dùng 15 bí thuật'], ['Chore Ninja', 'Use 15 ultimates'], 'ults', 15),
  A('bat', '🍽️', 120, ['Vua Rửa Bát', 'Rửa 250 bát đĩa'], ['Dish King', 'Wash 250 dishes'], 'dishes', 250),
  A('sen', '🐈', 80, ['Con Sen Của Mèo', 'Vuốt mèo 10 lần'], ['Cat Servant', 'Pet the cat 10 times'], 'pets', 10),
  A('sms', '📱', 80, ['Trả Lời Mẹ Ngay', 'Trả lời đúng 10 tin nhắn'], ['Reply Fast', 'Answer 10 texts right'], 'sms', 10),
  A('wins', '🌟', 150, ['Ca Trực Hoàn Hảo', 'Thắng 5 ca cổ điển'], ['Perfect Shifts', 'Win 5 classic shifts'], 'wins', 5),
];
/** returns achievements unlocked just now, coins already granted */
export function checkAchievements(): AchDef[] {
  const out: AchDef[] = [];
  for (const a of ACHIEVEMENTS) if (!meta.ach[a.id] && a.test(meta.stats)) { meta.ach[a.id] = true; meta.coins += a.reward; out.push(a); }
  if (out.length) commit();
  return out;
}

/* ------------------------------------------------------------------ daily quests */
export type QuestKey = 'clean' | 'kill' | 'boss' | 'ult' | 'perfect' | 'combo' | 'day' | 'dish' | 'roach' | 'pet';
export interface QuestDef { id: string; key: QuestKey; goals: number[]; reward: number; max?: boolean; vi: (n: number) => string; en: (n: number) => string }
export const QUESTS: QuestDef[] = [
  { id: 'clean', key: 'clean', goals: [150, 250, 400], reward: 60, vi: (n) => `Dọn ${n} món đồ`, en: (n) => `Clean ${n} messes` },
  { id: 'kill', key: 'kill', goals: [30, 60], reward: 60, vi: (n) => `Hạ ${n} yêu quái nhà`, en: (n) => `Defeat ${n} house monsters` },
  { id: 'boss', key: 'boss', goals: [1, 2], reward: 90, vi: (n) => `Hạ ${n} trùm`, en: (n) => `Beat ${n} bosses` },
  { id: 'ult', key: 'ult', goals: [2, 4], reward: 70, vi: (n) => `Tung ${n} bí thuật`, en: (n) => `Cast ${n} ultimates` },
  { id: 'perfect', key: 'perfect', goals: [3, 8], reward: 80, vi: (n) => `Né hoàn hảo ${n} lần`, en: (n) => `${n} perfect dodges` },
  { id: 'combo', key: 'combo', goals: [40, 80, 120], reward: 80, max: true, vi: (n) => `Đạt combo ${n}`, en: (n) => `Reach ${n} combo` },
  { id: 'day', key: 'day', goals: [3, 4, 5], reward: 100, max: true, vi: (n) => `Trụ đến ngày ${n}`, en: (n) => `Reach day ${n}` },
  { id: 'dish', key: 'dish', goals: [30, 60], reward: 60, vi: (n) => `Rửa ${n} bát đĩa`, en: (n) => `Wash ${n} dishes` },
  { id: 'roach', key: 'roach', goals: [8, 15], reward: 70, vi: (n) => `Đập ${n} con gián`, en: (n) => `Swat ${n} roaches` },
  { id: 'pet', key: 'pet', goals: [1, 3], reward: 40, vi: (n) => `Vuốt mèo ${n} lần`, en: (n) => `Pet the cat ${n}×` },
];
export function rollQuests(force = false) {
  const day = today();
  if (!force && meta.quests.day === day && meta.quests.list.length) return;
  const pool = [...QUESTS], list: QuestState[] = [];
  while (list.length < 3 && pool.length) {
    const q = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], i = Math.floor(Math.random() * q.goals.length);
    list.push({ id: q.id, goal: q.goals[i], prog: 0, reward: Math.round(q.reward * (1 + i * 0.6)), done: false });
  }
  meta.quests = { day, list };
  commit();
}
/** bump a quest metric; returns quests completed by this bump */
export function questProgress(key: QuestKey, amount: number): QuestState[] {
  const done: QuestState[] = [];
  for (const q of meta.quests.list) {
    const d = QUESTS.find((x) => x.id === q.id);
    if (!d || d.key !== key || q.done) continue;
    q.prog = Math.min(q.goal, d.max ? Math.max(q.prog, amount) : q.prog + amount);
    if (q.prog >= q.goal) { q.done = true; meta.coins += q.reward; done.push(q); }
  }
  return done;
}

rollQuests();
