import { shuffle } from './core/math';
import type { Pick } from './core/store';

export interface Stats {
  speed: number; range: number; rage: number; atk: number;
  /** damage vs stains / dishes */
  scrub: number; foam: number;
  fold: boolean; wind: number; oneStain: boolean; crit: boolean; sixth: boolean; fragile: boolean;
}
export const baseStats = (): Stats => ({ speed: 1, range: 1, rage: 1, atk: 1, scrub: 1, foam: 0, fold: false, wind: 0, oneStain: false, crit: false, sixth: false, fragile: false });

interface Perk extends Pick { apply(s: Stats): void; bonus?: number }

/** "Survival instincts": one is chosen after each cleaned corner. */
export const PERKS: Perk[] = [
  { id: 'fold', name: 'Bản Năng Gấp Áo', desc: 'Đòn thứ 3 quét trọn 360° và rộng thêm 35%.', tag: 'ĐÒN KẾT', hue: '#ff5f7e', apply: (s) => { s.fold = true; } },
  { id: 'soap', name: 'Nước Rửa Chén Cấp S', desc: 'Bọt văng theo nhát chổi: vết bẩn và chén bát sạch nhanh gấp đôi.', tag: 'BỌT', hue: '#2f9be8', apply: (s) => { s.scrub *= 2; s.foam = Math.max(s.foam, 1); } },
  { id: 'slipper', name: 'Dép Tổ Ong Của Mẹ', desc: 'Tốc độ x2. Vỡ một cái chén là thua ngay.', tag: 'NGUY HIỂM', hue: '#ff2a3c', apply: (s) => { s.speed *= 1.75; s.fragile = true; } },
  { id: 'feather', name: 'Chổi Lông Gà', desc: 'Tầm quét +40%. Ngày xưa mẹ dùng nó vào việc khác.', tag: 'TẦM ĐÁNH', hue: '#ff9d1f', apply: (s) => { s.range *= 1.4; } },
  { id: 'coffee', name: 'Cà Phê Sữa Đá', desc: 'Thêm 20 giây và quét nhanh hơn 15%. Tay hơi run.', tag: 'THỜI GIAN', hue: '#a9683a', bonus: 20, apply: (s) => { s.atk *= 1.15; } },
  { id: 'fan', name: 'Quạt Con Cóc', desc: 'Lướt tạo gió xoáy, hất bay mọi thứ trên đường chạy.', tag: 'LƯỚT', hue: '#14a89a', apply: (s) => { s.wind = Math.max(s.wind, 1); } },
  { id: 'lemon', name: 'Nước Lau Sàn Hương Sả', desc: 'Mọi vết bẩn biến mất chỉ sau một nhát.', tag: 'VẾT BẨN', hue: '#5aa63a', apply: (s) => { s.oneStain = true; } },
  { id: 'moto', name: 'Tiếng Xe Máy Của Mẹ', desc: 'Nghe thấy từ đầu hẻm. Nộ tăng nhanh hơn 60%.', tag: 'NỘ', hue: '#8a55e0', apply: (s) => { s.rage *= 1.6; } },
  { id: 'glove', name: 'Găng Tay Vàng', desc: 'Quét trúng 3 món trở lên luôn là chí mạng, thưởng thêm 6 nộ.', tag: 'CHÍ MẠNG', hue: '#e8b400', apply: (s) => { s.crit = true; } },
];

export const PAIRS: { a: string; b: string; name: string; desc: string; apply(s: Stats): void }[] = [
  { a: 'slipper', b: 'fan', name: 'BÃO DÉP', desc: 'Gió lướt rộng gấp đôi', apply: (s) => { s.wind = 2; } },
  { a: 'soap', b: 'lemon', name: 'BONG BÓNG TỐI THƯỢNG', desc: 'Đòn kết nổ bọt quanh người', apply: (s) => { s.foam = 2; } },
  { a: 'fold', b: 'feather', name: 'VŨ ĐIỆU NỘI TRỢ', desc: 'Tốc độ quét +30%', apply: (s) => { s.atk *= 1.3; } },
  { a: 'moto', b: 'glove', name: 'LINH CẢM NGƯỜI CON', desc: 'Chí mạng cộng thêm 12 nộ', apply: (s) => { s.sixth = true; } },
];

export function rollPerks(owned: string[]): Pick[] {
  const pool = shuffle(PERKS.filter((p) => !owned.includes(p.id)));
  // nudge resonance: if one half of a pair is owned, make sure the other half shows up half of the time
  const want = PAIRS.map((p) => (owned.includes(p.a) && !owned.includes(p.b) ? p.b : owned.includes(p.b) && !owned.includes(p.a) ? p.a : null)).find((x) => x && Math.random() < 0.6);
  if (want) pool.sort((x, y) => Number(y.id === want) - Number(x.id === want));
  return shuffle(pool.slice(0, 3)).map(({ id, name, desc, tag, hue }) => {
    const q = PAIRS.find((p) => (p.a === id && owned.includes(p.b)) || (p.b === id && owned.includes(p.a)));
    return { id, name, desc, tag, hue, pair: q?.name };
  });
}
