import type { MessMod } from '../world/mess';

export interface DayMod { id: string; name: string; icon: string; desc: string; mess?: (m: MessMod) => MessMod; time?: number; coin?: number; rage?: number; speed?: number }

const scale = (m: MessMod, k: Partial<Record<'litter' | 'stain' | 'bunny' | 'dish', number>>): MessMod => ({ ...m, litter: m.litter * (k.litter ?? 1), stain: m.stain * (k.stain ?? 1), bunny: m.bunny * (k.bunny ?? 1), dishes: Math.min(42, Math.round((m.dishes ?? 42) * (k.dish ?? 1))) });

export const MODS: DayMod[] = [
  { id: 'cupdien', name: 'Cúp Điện', icon: '🔦', desc: 'Tối thui, chỉ thấy quanh người. Xu +25%.', coin: 1.25 },
  { id: 'muadot', name: 'Mưa Dột', icon: '☔', desc: 'Trần dột, vết bẩn cứ mọc thêm.' },
  { id: 'damgio', name: 'Đám Giỗ', icon: '🍚', desc: 'Chén dĩa & rác ngập nhà. Xu +40%.', mess: (m) => scale(m, { litter: 1.2, dish: 1.8 }), coin: 1.4, time: 8 },
  { id: 'meotang', name: 'Mèo Tăng Động', icon: '🐈', desc: 'Con mèo chạy như điên, in dấu chân khắp nơi.' },
  { id: 'sanmoi', name: 'Sàn Mới Lau', icon: '🛝', desc: 'Trơn như sân băng! Nhưng ít vết bẩn hơn.', mess: (m) => scale(m, { stain: 0.45 }), time: 4 },
  { id: 'tet', name: 'Tết Đến Rồi', icon: '🧧', desc: 'Lì xì rơi liên tục. Mứt, hạt dưa vỏ đầy sàn.', mess: (m) => scale(m, { litter: 1.25 }), coin: 1.2 },
  { id: 'giomua', name: 'Gió Mùa Đông Bắc', icon: '🍃', desc: 'Gió lùa ban công, giấy bay tứ tung.' },
  { id: 'karaoke', name: 'Karaoke Hàng Xóm', icon: '🎤', desc: 'Nộ x1,5 nhưng quái cũng hăng hơn.', rage: 1.5, speed: 1.2 },
  { id: 'megat', name: 'Mẹ Đang Gắt', icon: '😤', desc: 'Ít hơn 12 giây. Xu +60%.', time: -12, coin: 1.6 },
  { id: 'dotbien', name: 'Bụi Đột Biến', icon: '👾', desc: 'Bụi chính quyền tự trị: nhiều gấp đôi, hung dữ.', mess: (m) => scale(m, { bunny: 1.8 }), coin: 1.3 },
  { id: 'connguoi', name: 'Con Nhà Người Ta', icon: '🏆', desc: 'Thi đua! Sạch hơn "con nhà người ta" được thưởng lớn.' },
];

export const MOD = Object.fromEntries(MODS.map((m) => [m.id, m])) as Record<string, DayMod>;
