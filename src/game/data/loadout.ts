import type { Stats } from '../rogue/stats';

export type Unlock = { kind: 'free' } | { kind: 'xu'; cost: number } | { kind: 'ach'; ach: string; hint: string };

export interface Character {
  id: string; name: string; title: string; desc: string; hp: number; scale: number; unlock: Unlock;
  /** [shirt, shirtShade, shorts, shortsShade, glove, gloveShade] */
  colors: [number, number, number, number, number, number];
  hair: string;
  apply?: (s: Stats) => void;
}

export const CHARS: Character[] = [
  { id: 'ti', name: 'Tí', title: 'Con trai cưng', desc: 'Cân bằng. Được mẹ tin tưởng giao nhà (sai lầm của mẹ).', hp: 5, scale: 1, unlock: { kind: 'free' }, colors: [0xfffaf0, 0xb4abd2, 0x2f45b0, 0x1d2468, 0xffd426, 0xe58a14], hair: '#2e2438' },
  { id: 'na', name: 'Bé Na', title: 'Út cưng', desc: 'Nhanh như sóc, +1 lượt lướt. Máu mỏng vì được cưng quá.', hp: 4, scale: 0.86, unlock: { kind: 'xu', cost: 180 }, colors: [0xffa9c4, 0xc96a9c, 0xe5486c, 0x9c2350, 0x8fe3ff, 0x3b9fd0], hair: '#5a2a1c', apply: (s) => { s.speed *= 1.14; s.dashes += 1; } },
  { id: 'beo', name: 'Anh Hai Bự', title: 'Ăn khỏe làm khỏe', desc: 'Trâu bò, tầm quét & sát thương cao. Hơi ì.', hp: 7, scale: 1.1, unlock: { kind: 'ach', ach: 'thu5', hint: 'Sống sót tới Thứ Năm' }, colors: [0x93d36c, 0x4f8a50, 0x6a5040, 0x3c2a26, 0xff8a3a, 0xc4521c], hair: '#1d1a22', apply: (s) => { s.speed *= 0.92; s.range *= 1.18; s.damage *= 1.25; } },
  { id: 'teo', name: 'Tèo Hàng Xóm', title: 'Qua chơi, bị dọn ké', desc: 'Xu +60%, thêm 1 lựa chọn Bản Năng. Khôn lỏi.', hp: 4, scale: 0.97, unlock: { kind: 'xu', cost: 450 }, colors: [0xff9242, 0xc0511f, 0x3b3a48, 0x1f1d2a, 0x9df06a, 0x4aa836], hair: '#3a2412', apply: (s) => (s.coin *= 1.6) },
];

export interface WeaponDef { id: string; name: string; icon: string; desc: string; unlock: Unlock; apply?: (s: Stats) => void }

export const WEAPONS: WeaponDef[] = [
  { id: 'broom', name: 'Chổi Đót', icon: '🧹', desc: 'Huyền thoại cân bằng. Không có gì phải chê.', unlock: { kind: 'free' } },
  { id: 'mop', name: 'Cây Lau Nhà', icon: '🧽', desc: 'Lau vết bẩn gấp đôi, góc quét rộng. Đánh hơi chậm.', unlock: { kind: 'xu', cost: 200 }, apply: (s) => { s.scrub *= 2; s.arc *= 1.25; s.attackSpeed *= 0.92; } },
  { id: 'pan', name: 'Chảo Chống Dính', icon: '🍳', desc: 'Sát thương x2, đòn 3 làm choáng. BENG!', unlock: { kind: 'xu', cost: 350 }, apply: (s) => { s.damage *= 2; s.attackSpeed *= 0.86; s.stunThird = true; s.range *= 1.04; } },
  { id: 'duster', name: 'Chổi Lông Gà', icon: '🪶', desc: 'Quét cực nhanh, chí mạng cao. Lông bay đầy nhà.', unlock: { kind: 'ach', ach: 'combo30', hint: 'Đạt liên hoàn 30' }, apply: (s) => { s.attackSpeed *= 1.38; s.damage *= 0.75; s.crit += 0.15; s.range *= 0.94; } },
  { id: 'racket', name: 'Vợt Muỗi Điện', icon: '🏸', desc: 'Đánh trúng là phóng điện lan sang xung quanh.', unlock: { kind: 'ach', ach: 'kill80', hint: 'Hạ tổng 80 quái' }, apply: (s) => { s.chain += 2; s.damage *= 0.9; } },
  { id: 'vac', name: 'Máy Hút Bụi Cầm Tay', icon: '🌪️', desc: 'Hút rác từ xa trước mặt. Kêu to như máy bay.', unlock: { kind: 'ach', ach: 'sunday', hint: 'Đánh thắng Mẹ' }, apply: (s) => { s.magnet += 0.6; s.range *= 1.1; s.damage *= 0.85; } },
];

export const CHAR = Object.fromEntries(CHARS.map((c) => [c.id, c])) as Record<string, Character>;
export const WEAPON = Object.fromEntries(WEAPONS.map((w) => [w.id, w])) as Record<string, WeaponDef>;

export interface Perk { id: string; name: string; icon: string; desc: string; cost: number[] }
export const PERKS: Perk[] = [
  { id: 'mau', name: 'Máu Trâu', icon: '❤️', desc: '+1 máu tối đa mỗi cấp', cost: [180, 520] },
  { id: 'chan', name: 'Chân Thoăn Thoắt', icon: '🦵', desc: '+5% tốc độ chạy', cost: [100, 260, 560] },
  { id: 'noky', name: 'Máu Dọn Dẹp', icon: '💢', desc: '+10% Nộ nhận', cost: [150, 340, 720] },
  { id: 'lixi', name: 'Lì Xì Đầu Năm', icon: '🧧', desc: '+15% xu nhận', cost: [140, 360, 800] },
  { id: 'doi', name: 'Cãi Lý', icon: '🗣️', desc: '+1 lượt đổi thẻ mỗi ngày', cost: [90, 220, 480] },
  { id: 'gio', name: 'Mẹ Tám Chuyện', icon: '👄', desc: '+5 giây mỗi ngày', cost: [160, 380, 760] },
  { id: 'kheo', name: 'Khéo Miệng', icon: '📞', desc: 'Mẹ gọi thưởng thêm 50%', cost: [200, 450] },
  { id: 'khoi', name: 'Có Chuẩn Bị', icon: '🎒', desc: 'Đầu tuần nhận 1 Bản Năng ngẫu nhiên', cost: [250, 650] },
  { id: 'van', name: 'Khôn Vặt', icon: '🧠', desc: 'Dễ gặp thẻ Hiếm & Huyền Thoại hơn', cost: [220, 480, 900] },
  { id: 'ninh', name: 'Nịnh Mẹ Tuyệt Kỹ', icon: '🥺', desc: 'Một lần mỗi tuần: hết máu vẫn được tha', cost: [900] },
];

export const HEAT: { name: string; desc: string }[] = [
  { name: 'Mẹ Đang Vui', desc: 'Độ khó chuẩn.' },
  { name: 'Mẹ Để Ý', desc: 'Yêu cầu sạch +3%.' },
  { name: 'Mẹ Càm Ràm', desc: 'Mỗi đợt quái thêm 1 con.' },
  { name: 'Chợ Tăng Giá', desc: 'Chợ bán đắt hơn 30%.' },
  { name: 'Mẹ Về Sớm', desc: 'Mỗi ngày bớt 10 giây.' },
  { name: 'Bụi Đột Biến', desc: 'Quái nhanh hơn 25%.' },
  { name: 'Không Được Ỷ Lại', desc: 'Máu tối đa −1.' },
  { name: 'Soi Từng Ngóc Ngách', desc: 'Yêu cầu sạch thêm +5%.' },
  { name: 'Thương Cho Roi', desc: 'Trùm Mẹ trâu hơn 50% và hung hơn.' },
];
