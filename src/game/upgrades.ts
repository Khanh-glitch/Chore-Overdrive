import type { Rng } from './core/math';
import type { MessMod } from './world/mess';

export type Elem = 'gio' | 'nuoc' | 'bot';
export const ELEM: Record<Elem, { name: string; col: string }> = {
  gio: { name: 'Gió', col: '#1f9c8f' },
  nuoc: { name: 'Nước', col: '#2673d9' },
  bot: { name: 'Bọt', col: '#d9861a' },
};

export interface Stats {
  speed: number; range: number; rage: number; dash: number; scoop: boolean; blade: boolean; fold: boolean; crit: boolean; wash: number; cursed: boolean; rug: boolean; ally: boolean;
}
export const baseStats = (): Stats => ({ speed: 1, range: 1, rage: 1, dash: 1, scoop: false, blade: false, fold: false, crit: false, wash: 1, cursed: false, rug: false, ally: false });

export interface Upgrade { id: string; name: string; desc: string; el: Elem; curse?: boolean; time?: number; hide?: number; apply?: (s: Stats) => void }

export const UPGRADES: Upgrade[] = [
  { id: 'gap', name: 'Bản Năng Gấp Áo', desc: 'Quét trúng quần áo là nổ sóng gió, cuốn sạch rác xung quanh 2 mét.', el: 'gio', apply: (s) => (s.fold = true) },
  { id: 'choi', name: 'Chổi Đót Gia Truyền', desc: 'Tầm quét rộng thêm 40%. Bà ngoại từng dọn đình làng bằng cây này.', el: 'gio', apply: (s) => (s.range *= 1.4) },
  { id: 'khan', name: 'Khăn Rằn Cuồng Phong', desc: 'Đòn thứ ba phóng ra lưỡi gió bay xuyên căn phòng.', el: 'gio', apply: (s) => (s.blade = true) },
  { id: 'luot', name: 'Lướt Sàn Thần Tốc', desc: 'Lướt xa hơn 45% và cuốn luôn cả rác trên đường đi.', el: 'nuoc', apply: (s) => { s.dash *= 1.45; s.scoop = true; } },
  { id: 'trada', name: 'Trà Đá Vỉa Hè', desc: 'Nộ tích nhanh hơn 40%.', el: 'nuoc', apply: (s) => (s.rage *= 1.4) },
  { id: 'meo', name: 'Mèo Phe Ta', desc: 'Con mèo đổi phe: thôi phá, chuyển sang săn bụi giúp bạn.', el: 'nuoc', apply: (s) => (s.ally = true) },
  { id: 'chen', name: 'Nước Rửa Chén Cấp S', desc: 'Rửa nhanh gấp ba. Chén tự biết xếp hàng.', el: 'bot', apply: (s) => (s.wash *= 3) },
  { id: 'gang', name: 'Găng Tay Phặt', desc: 'Đòn thứ ba luôn chí mạng, đập trúng ít hay nhiều đều nổ.', el: 'bot', apply: (s) => (s.crit = true) },
  { id: 'cau', name: 'Mẹ Ơi Mua Hộ Bó Rau', desc: 'Câu giờ hợp pháp: thêm 20 giây.', el: 'bot', time: 20 },
  { id: 'tham', name: 'Giấu Dưới Thảm', desc: '12 món rác biến mất ngay. Mẹ có 1/3 khả năng lật thảm.', el: 'gio', curse: true, hide: 12, apply: (s) => (s.rug = true) },
  { id: 'dep', name: 'Dép Tổ Ong Của Mẹ', desc: 'Tốc độ x2. Làm vỡ một cái chén là thua ngay.', el: 'bot', curse: true, apply: (s) => { s.speed *= 2; s.cursed = true; } },
];

export const draw3 = (r: Rng, have: string[]) => {
  const pool = r.shuffle(UPGRADES.filter((u) => !have.includes(u.id)));
  const safe = pool.filter((u) => !u.curse), curse = pool.filter((u) => u.curse);
  const o = safe.slice(0, 3);
  if (curse.length && r.next() < 0.62) o[r.int(0, o.length - 1)] = curse[0];
  return o;
};

/** Each run rolls one situation, so the flat never starts the same way twice. */
export interface Situation { name: string; desc: string; mod: MessMod; time: number; rage: number; cat: number }
export const SITUATIONS: Situation[] = [
  { name: 'Sáng Chủ Nhật', desc: 'Bừa bộn tiêu chuẩn.', mod: { litter: 1, stain: 1, bunny: 1, dish: 1 }, time: 180, rage: 1, cat: 1 },
  { name: 'Tối Qua Liên Hoan', desc: 'Vỏ lon khắp nơi, nước ngọt đổ đầy sàn.', mod: { litter: 1.15, stain: 1.4, bunny: 0.6, dish: 1, cans: true }, time: 180, rage: 1.1, cat: 1 },
  { name: 'Ba Tuần Chưa Hút Bụi', desc: 'Bụi đã thành lập chính quyền riêng.', mod: { litter: 0.85, stain: 0.8, bunny: 2, dish: 1 }, time: 180, rage: 1.05, cat: 1 },
  { name: 'Mèo Đang Tăng Động', desc: 'Con mèo chạy nhiều gấp đôi.', mod: { litter: 0.9, stain: 0.9, bunny: 1, dish: 1 }, time: 180, rage: 1.1, cat: 2 },
  { name: 'Mẹ Đi Xe Ôm', desc: 'Mẹ về sớm 20 giây, nhưng Nộ tích nhanh hơn 35%.', mod: { litter: 1, stain: 1, bunny: 1, dish: 1 }, time: 160, rage: 1.35, cat: 1 },
];
