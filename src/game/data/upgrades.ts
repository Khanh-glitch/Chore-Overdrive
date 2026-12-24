import type { Stats } from '../rogue/stats';

export type Elem = 'gio' | 'nuoc' | 'bot' | 'lua' | 'dien' | 'nha' | 'nguyen';
export const ELEM: Record<Elem, { name: string; col: string; icon: string }> = {
  gio: { name: 'Gió', col: '#1f9c8f', icon: '🌀' },
  nuoc: { name: 'Nước', col: '#2673d9', icon: '💧' },
  bot: { name: 'Bọt', col: '#d9861a', icon: '🫧' },
  lua: { name: 'Lửa', col: '#e2482f', icon: '🔥' },
  dien: { name: 'Điện', col: '#7b4fd6', icon: '⚡' },
  nha: { name: 'Gia Đình', col: '#3f8f46', icon: '🏠' },
  nguyen: { name: 'Lời Nguyền', col: '#b3122b', icon: '💀' },
};

export type Rarity = 'thuong' | 'hiem' | 'huyenthoai' | 'nguyen';
export const RARITY: Record<Rarity, { name: string; col: string; price: number; weight: number }> = {
  thuong: { name: 'Thường', col: '#8a7f74', price: 40, weight: 62 },
  hiem: { name: 'Hiếm', col: '#2673d9', price: 65, weight: 30 },
  huyenthoai: { name: 'Huyền Thoại', col: '#d9940f', price: 110, weight: 8 },
  nguyen: { name: 'Nguyền', col: '#b3122b', price: 0, weight: 0 },
};

export interface Upgrade {
  id: string; name: string; icon: string; el: Elem; rarity: Rarity; max: number;
  desc: (lv: number) => string;
  apply: (s: Stats, lv: number) => void;
  /** only offered in the weekly roguelite */
  weekOnly?: boolean;
}

const pick = <T,>(a: T[], lv: number) => a[Math.min(a.length, lv) - 1];

export const UPGRADES: Upgrade[] = [
  /* ---------- Gió ---------- */
  { id: 'choi', name: 'Chổi Đót Gia Truyền', icon: '🧹', el: 'gio', rarity: 'thuong', max: 3, desc: (l) => `Tầm quét +${l * 20}%. Bà ngoại từng dọn đình làng bằng cây này.`, apply: (s, l) => (s.range *= 1 + 0.2 * l) },
  { id: 'khan', name: 'Khăn Rằn Cuồng Phong', icon: '🌪️', el: 'gio', rarity: 'hiem', max: 3, desc: (l) => `Đòn thứ ba phóng ${pick([1, 3, 5], l)} lưỡi gió xuyên căn phòng.`, apply: (s, l) => (s.blade = pick([1, 3, 5], l)) },
  { id: 'gap', name: 'Bản Năng Gấp Áo', icon: '👕', el: 'gio', rarity: 'hiem', max: 2, desc: (l) => `Quét trúng quần áo, vớ là nổ sóng gió bán kính ${pick([2, 3], l)}m.`, apply: (s, l) => (s.fold = pick([2.05, 3], l)) },
  { id: 'quat', name: 'Quạt Máy Phụ Tử', icon: '🪭', el: 'gio', rarity: 'hiem', max: 3, desc: (l) => `Mỗi ${pick([6, 4.5, 3], l)}s quạt thổi ${pick([2, 3, 5], l)} món rác bay thẳng vào thùng.`, apply: (s, l) => (s.fan = l) },
  { id: 'xoay', name: 'Xoáy Chổi 360°', icon: '💫', el: 'gio', rarity: 'hiem', max: 1, desc: () => 'Đòn thứ ba quét trọn một vòng tròn, không sót góc nào.', apply: (s) => (s.spin = true) },
  { id: 'nhanh', name: 'Dép Xỏ Ngón Xịn', icon: '🩴', el: 'gio', rarity: 'thuong', max: 3, desc: (l) => `Tốc độ chạy +${l * 9}%. Kêu lẹp kẹp rất khí thế.`, apply: (s, l) => (s.speed *= 1 + 0.09 * l) },

  /* ---------- Nước ---------- */
  { id: 'luot', name: 'Lướt Sàn Thần Tốc', icon: '💨', el: 'nuoc', rarity: 'thuong', max: 3, desc: (l) => `Lướt xa +${l * 18}%, hồi nhanh +${l * 10}%, cuốn luôn rác trên đường.`, apply: (s, l) => { s.dash *= 1 + 0.18 * l; s.dashCd *= 1 - 0.1 * l; s.scoop = true; } },
  { id: 'trada', name: 'Trà Đá Vỉa Hè', icon: '🧋', el: 'nuoc', rarity: 'thuong', max: 3, desc: (l) => `Nộ tích nhanh +${l * 25}%. Mát tới não.`, apply: (s, l) => (s.rage *= 1 + 0.25 * l) },
  { id: 'lau', name: 'Lau Sàn Hương Chanh', icon: '🍋', el: 'nuoc', rarity: 'thuong', max: 2, desc: (l) => (l === 1 ? 'Chà vết bẩn mạnh gấp rưỡi.' : 'Vết bẩn nào cũng bay trong một nhát.'), apply: (s, l) => (s.scrub *= pick([1.6, 2.4], l)) },
  { id: 'mua', name: 'Mái Dột Có Ích', icon: '☔', el: 'nuoc', rarity: 'hiem', max: 3, desc: (l) => `Mỗi ${pick([5, 3.5, 2.4], l)}s một giọt nước từ trần rơi xuống lau sạch một vết bẩn.`, apply: (s, l) => (s.rain = l) },
  { id: 'song', name: 'Sóng Lau Sàn Mini', icon: '🌊', el: 'nuoc', rarity: 'hiem', max: 2, desc: (l) => `Lướt để lại vệt nước ${l === 2 ? 'rộng ' : ''}lau sạch mọi vết bẩn đi qua.`, apply: (s, l) => (s.waterTrail = l) },
  { id: 'meo', name: 'Mèo Phe Ta', icon: '🐱', el: 'nuoc', rarity: 'hiem', max: 1, desc: () => 'Con mèo đổi phe: thôi phá, đi săn bụi giúp bạn. Lương: pate.', apply: (s) => (s.ally = true) },

  /* ---------- Bọt ---------- */
  { id: 'chen', name: 'Nước Rửa Chén Cấp S', icon: '🍽️', el: 'bot', rarity: 'thuong', max: 2, desc: (l) => `Rửa chén nhanh gấp ${pick([3, 6], l)}. Chén tự biết xếp hàng.`, apply: (s, l) => (s.wash *= pick([3, 6], l)) },
  { id: 'gang', name: 'Găng Tay Phặt', icon: '🧤', el: 'bot', rarity: 'thuong', max: 3, desc: (l) => (l < 3 ? `Tỉ lệ chí mạng +${l * 12}%.` : 'Chí mạng +36%, đòn thứ ba LUÔN chí mạng.'), apply: (s, l) => { s.crit += 0.12 * l; if (l >= 3) s.sureCrit3 = true; } },
  { id: 'nobot', name: 'Bom Bọt Xà Phòng', icon: '🫧', el: 'bot', rarity: 'hiem', max: 2, desc: (l) => `Đòn chí mạng nổ bong bóng ${l === 2 ? 'siêu to' : 'xà phòng'}, quét sạch xung quanh.`, apply: (s, l) => { s.bubbleBomb = l; s.crit += 0.06; } },
  { id: 'khien', name: 'Bong Bóng Hộ Thân', icon: '🛡️', el: 'bot', rarity: 'hiem', max: 2, weekOnly: true, desc: (l) => `Khiên bong bóng đỡ 1 đòn, hồi sau ${pick([22, 13], l)}s.`, apply: (s, l) => (s.shield = pick([22, 13], l)) },
  { id: 'robot', name: 'Robot Hút Bụi Tàu', icon: '🤖', el: 'bot', rarity: 'huyenthoai', max: 3, desc: (l) => pick(['Robot giá rẻ tự đi hút rác. Đôi khi húc tường.', 'Robot chạy nhanh hơn, biết lau cả vết bẩn.', 'HAI con robot! Cả hai đều ngơ.'], l), apply: (s, l) => (s.robot = l) },
  { id: 'rau', name: 'Mẹ Ơi Mua Hộ Bó Rau', icon: '🥬', el: 'bot', rarity: 'thuong', max: 3, desc: (l) => `Câu giờ hợp pháp: mỗi ngày +${l * 10} giây.`, apply: (s, l) => (s.time += 10 * l) },

  /* ---------- Lửa ---------- */
  { id: 'bep', name: 'Bếp Ga Mini', icon: '🔥', el: 'lua', rarity: 'hiem', max: 3, desc: (l) => `Lướt để lại vệt lửa ${pick([1.2, 1.8, 2.6], l)}s: quái cháy, rác hóa tro.`, apply: (s, l) => (s.fireTrail = l) },
  { id: 'ot', name: 'Ớt Hiểm Chỉ Thiên', icon: '🌶️', el: 'lua', rarity: 'thuong', max: 3, desc: (l) => `Sát thương +${l * 35}%, quét nhanh +${l * 7}%. Cay xè mắt.`, apply: (s, l) => { s.damage *= 1 + 0.35 * l; s.attackSpeed *= 1 + 0.07 * l; } },
  { id: 'noi', name: 'Nồi Áp Suất', icon: '🍲', el: 'lua', rarity: 'hiem', max: 3, desc: (l) => `Cứ dọn ${pick([14, 11, 8], l)} món là XÌ... BÙM quanh bạn.`, apply: (s, l) => (s.pressure = pick([14, 11, 8], l)) },
  { id: 'phao', name: 'Pháo Tết Cấm Đốt', icon: '🧨', el: 'lua', rarity: 'huyenthoai', max: 1, desc: () => 'Quái chết là nổ, nổ dây chuyền. Nhớ đừng để Công An thấy.', apply: (s) => (s.firework = true) },

  /* ---------- Điện ---------- */
  { id: 'vot', name: 'Sét Vợt Muỗi', icon: '⚡', el: 'dien', rarity: 'hiem', max: 3, desc: (l) => `Mỗi ${pick([3.6, 2.6, 1.8], l)}s giật sét con quái gần nhất (hoặc hút 1 món rác).`, apply: (s, l) => (s.zap = l) },
  { id: 'chap', name: 'Ổ Cắm Lỏng', icon: '🔌', el: 'dien', rarity: 'hiem', max: 2, desc: (l) => `Đánh trúng phóng điện sang ${pick([2, 4], l)} mục tiêu gần đó.`, apply: (s, l) => (s.chain = pick([2, 4], l)) },
  { id: 'sac', name: 'Sạc Dự Phòng 20.000mAh', icon: '🔋', el: 'dien', rarity: 'hiem', max: 2, desc: (l) => `+${l} lượt lướt. Đầy pin mãi mãi (không).`, apply: (s, l) => (s.dashes += l) },
  { id: 'wifi', name: 'Wifi Chùa Nhà Bên', icon: '📶', el: 'dien', rarity: 'thuong', max: 3, desc: (l) => `Rác trong tầm ${pick([1.1, 1.6, 2.2], l)}m tự động bay vào thùng.`, apply: (s, l) => (s.magnet = pick([1.1, 1.6, 2.2], l)) },

  /* ---------- Gia đình ---------- */
  { id: 'dep', name: 'Dép Bay Hộ Vệ', icon: '🥿', el: 'nha', rarity: 'hiem', max: 3, desc: (l) => `${l + 1} chiếc dép quay quanh người, quét rác & vả quái.`, apply: (s, l) => (s.orbit = l + 1) },
  { id: 'la', name: 'Tiếng Gọi Của Mẹ', icon: '📢', el: 'nha', rarity: 'huyenthoai', max: 2, desc: (l) => `Mỗi ${pick([11, 7.5], l)}s hét "DỌN ĐI!": lau vết bẩn quanh đó, choáng quái.`, apply: (s, l) => (s.shout = l) },
  { id: 'banhmi', name: 'Bánh Mì Thịt', icon: '🥖', el: 'nha', rarity: 'thuong', max: 3, weekOnly: true, desc: (l) => `Máu tối đa +${l}, hồi 1 máu khi nhặt. Thêm pate thêm ớt.`, apply: (s, l) => (s.hpMax += l) },
  { id: 'heo', name: 'Heo Đất Biết Đi', icon: '🐷', el: 'nha', rarity: 'thuong', max: 3, weekOnly: true, desc: (l) => `Xu nhận được +${l * 25}%. Ụt ụt.`, apply: (s, l) => (s.coin *= 1 + 0.25 * l) },
  { id: 'nhip', name: 'Nhịp Chổi Rap Diễn', icon: '🎤', el: 'nha', rarity: 'thuong', max: 2, desc: (l) => `Liên hoàn giữ lâu +${l}s. Liên hoàn 15+: sát thương & Nộ +25%.`, apply: (s, l) => { s.comboWindow += l; s.comboBoost = true; } },
  { id: 'ngoan', name: 'Mặt Ngoan Bẩm Sinh', icon: '😇', el: 'nha', rarity: 'hiem', max: 1, desc: () => 'Mẹ gọi: đáp án khéo nhất được gợi ý. Diễn sâu lên!', apply: (s) => (s.momHint = true) },

  /* ---------- Lời nguyền ---------- */
  { id: 'tham', name: 'Giấu Dưới Thảm', icon: '🕳️', el: 'nguyen', rarity: 'nguyen', max: 1, desc: () => '18% rác biến mất ngay. Cuối ngày Mẹ có 1/3 khả năng lật thảm.', apply: (s) => (s.rug = true) },
  { id: 'depme', name: 'Dép Tổ Ong Của Mẹ', icon: '💢', el: 'nguyen', rarity: 'nguyen', max: 1, desc: () => 'Tốc độ +45%, lướt hồi nhanh. Làm vỡ chén = ăn đòn cực nặng.', apply: (s) => { s.speed *= 1.45; s.dashCd *= 0.7; s.cursed = true; } },
  { id: 've', name: 'Vé Số Chiều Nay', icon: '🎟️', el: 'nguyen', rarity: 'nguyen', max: 1, weekOnly: true, desc: () => 'Xu x2 nhưng máu tối đa −2. Trúng độc đắc thì ai thèm dọn.', apply: (s) => { s.coin *= 2; s.hpMax -= 2; } },
  { id: 'toptop', name: 'Lướt Tóp Tóp', icon: '📱', el: 'nguyen', rarity: 'nguyen', max: 1, desc: () => 'Nộ x2 nhưng thời gian trôi nhanh hơn 12%. "Xem nốt cái này thôi".', apply: (s) => { s.rage *= 2; s.timeRate *= 1.12; } },
];

export const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<string, Upgrade>;

export interface Duo { id: string; name: string; icon: string; desc: string; needs: [string, string]; apply?: (s: Stats) => void }
export const DUOS: Duo[] = [
  { id: 'cuongphong', name: 'Cuồng Phong Gia Truyền', icon: '🌬️', desc: 'Lưỡi gió bay xa và to gấp rưỡi.', needs: ['choi', 'khan'] },
  { id: 'lauthai', name: 'Lẩu Thái Lau Nhà', icon: '🍜', desc: 'Vệt lửa lau luôn cả vết bẩn.', needs: ['bep', 'lau'] },
  { id: 'dandien', name: 'Nước Dẫn Điện', icon: '💦', desc: 'Sét vợt muỗi lan thêm 3 mục tiêu.', needs: ['vot', 'mua'], apply: (s) => (s.chain += 3) },
  { id: 'meorobot', name: 'Mèo Cưỡi Robot', icon: '😼', desc: 'Con mèo leo lên robot làm tài xế. Robot chạy nhanh gấp rưỡi.', needs: ['meo', 'robot'] },
  { id: 'daquang', name: 'Dép Dạ Quang', icon: '✨', desc: 'Dép hộ vệ sát thương x2 và quay nhanh hơn.', needs: ['dep', 'gang'] },
  { id: 'vechai', name: 'Đại Gia Ve Chai', icon: '♻️', desc: 'Rác hút bằng wifi đôi khi bán được xu.', needs: ['wifi', 'heo'] },
];

export const activeDuos = (ups: Record<string, number>) => DUOS.filter((d) => d.needs.every((n) => (ups[n] ?? 0) > 0));
export const elemCount = (ups: Record<string, number>, els: Elem[]) => Object.keys(ups).filter((id) => ups[id] > 0 && els.includes(UP[id]?.el)).length;
