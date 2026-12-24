import type { Stats } from '../rogue/stats';

export interface Relic { id: string; name: string; icon: string; desc: string; flavor: string; price: number; apply?: (s: Stats) => void }

export const RELICS: Relic[] = [
  { id: 'dephuyenthoai', name: 'Dép Tổ Ong Huyền Thoại', icon: '🩴', desc: 'Tốc độ +15%. Kết thúc cú lướt nổ sóng xung kích.', flavor: 'Đã đập chết 4.212 con gián.', price: 150, apply: (s) => (s.speed *= 1.15) },
  { id: 'noicom', name: 'Nồi Cơm Điện 1998', icon: '🍚', desc: 'Đầu mỗi ngày dọn hồi 1 máu.', flavor: 'Vẫn chạy tốt. Đời cũ bền thiệt.', price: 140 },
  { id: 'phich', name: 'Phích Rạng Đông', icon: '🫖', desc: 'Lần đầu hết máu: hồi sinh với 3 máu.', flavor: 'Nước sôi từ hôm qua vẫn nóng.', price: 160 },
  { id: 'remote', name: 'Remote Bọc Nilon', icon: '📺', desc: 'Xu nhận được +35%.', flavor: 'Lớp nilon bất khả xâm phạm.', price: 130, apply: (s) => (s.coin *= 1.35) },
  { id: 'lich', name: 'Lịch Âm Treo Tường', icon: '📅', desc: 'Mỗi ngày thêm 14 giây.', flavor: 'Hôm nay: nên dọn nhà, kỵ lười.', price: 130, apply: (s) => (s.time += 14) },
  { id: 'daugio', name: 'Chai Dầu Gió Xanh', icon: '🧴', desc: 'Sau trận Elite/Trùm hồi 2 máu. Nộ +15%.', flavor: 'Trị bách bệnh, kể cả bệnh lười.', price: 140, apply: (s) => (s.rage *= 1.15) },
  { id: 'mamtom', name: 'Hũ Mắm Tôm Chúa', icon: '🫙', desc: 'Quái ở gần bị chậm 45% vì... mùi.', flavor: 'Mở nắp là hàng xóm gõ cửa.', price: 135, apply: (s) => (s.stench = true) },
  { id: 'tambong', name: 'Tăm Bông Vàng 24K', icon: '🪥', desc: 'Chí mạng +15%, sát thương chí mạng +100%.', flavor: 'Ngoáy tai sướng tới nóc.', price: 150, apply: (s) => { s.crit += 0.15; s.critMul += 1; } },
  { id: 'kimchi', name: 'Hộp Bánh Quy Kim Chỉ', icon: '🍪', desc: 'Nhận là được tăng cấp 2 Bản Năng ngẫu nhiên.', flavor: 'Mở ra... toàn kim chỉ. Lừa đảo!', price: 160 },
  { id: 'loa', name: 'Loa Kẹo Kéo', icon: '🔊', desc: 'Nộ +20%. Ultimate đánh trùm mạnh hơn 60%.', flavor: 'Một trăm bài Bolero không nghỉ.', price: 150, apply: (s) => { s.rage *= 1.2; s.bossDmg *= 1.6; } },
  { id: 'gayphoi', name: 'Cây Phơi Đồ Như Ý', icon: '🥢', desc: 'Tầm quét +22%, góc quét +30%.', flavor: 'Kéo dài vô tận, chọc tới trần.', price: 145, apply: (s) => { s.range *= 1.22; s.arc *= 1.3; } },
  { id: 'lixi', name: 'Bao Lì Xì Thần Tài', icon: '🧧', desc: 'Chợ giảm giá 30%.', flavor: 'Bên trong có 10 ngàn. Vẫn quý.', price: 120 },
  { id: 'giaykhen', name: 'Giấy Khen Tiểu Học', icon: '📜', desc: '+1 lượt đổi thẻ mỗi ngày. Mẹ gọi thưởng gấp đôi.', flavor: 'Học sinh tiên tiến năm lớp 2.', price: 130, apply: (s) => (s.reroll += 1) },
  { id: 'aomua', name: 'Áo Mưa Tiện Lợi', icon: '🧥', desc: 'Đòn đầu tiên mỗi ngày bị chặn hoàn toàn.', flavor: 'Dùng một lần, mà xài 3 năm.', price: 110, apply: (s) => (s.startShield = true) },
  { id: 'maylanh', name: 'Điều Hòa 16 Độ', icon: '❄️', desc: 'Quái chậm 20%, mỗi ngày +6 giây.', flavor: 'Tiền điện tháng này mẹ sẽ biết.', price: 135, apply: (s) => { s.enemySlow += 0.2; s.time += 6; } },
  { id: 'dua', name: 'Đũa Cả Xới Cơm', icon: '🥄', desc: 'Sát thương +60%. Đòn thứ ba làm choáng.', flavor: 'Vũ khí tối thượng của mọi bà mẹ.', price: 160, apply: (s) => { s.damage *= 1.6; s.stunThird = true; } },
  { id: 'saurieng', name: 'Sầu Riêng Phi Thiên', icon: '🍈', desc: 'Dọn đủ rác là sầu riêng rơi xuống; quét cho bay và nổ THÚI!', flavor: 'Vũ khí sinh học cấp quốc gia.', price: 120, apply: (s) => (s.durian += 2) },
];

export const RELIC = Object.fromEntries(RELICS.map((r) => [r.id, r])) as Record<string, Relic>;
