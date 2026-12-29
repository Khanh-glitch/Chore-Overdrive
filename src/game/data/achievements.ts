export interface Achievement { id: string; name: string; icon: string; desc: string; reward: number }

export const ACHIEVEMENTS: Achievement[] = [
  {id:'fusion_order',name:'Tổng Đài Con Ngoan',icon:'☎️',desc:'Xong hai lời nhờ riêng của Mẹ trong một lượt dọn.',reward:50},
  {id:'fusion_style',name:'Quét Có Gu',icon:'🎸',desc:'Lên hạng S Độ Cháy bằng nhiều cách dọn khác nhau.',reward:70},
  {id:'fusion_fan',name:'Đu Quạt Không Xin Phép',icon:'🌀',desc:'Nhảy lên và bám vào quạt trần.',reward:25},
  { id: 'first', name: 'Bé Tập Dọn', icon: '🧒', desc: 'Dọn tổng cộng 100 món.', reward: 50 },
  { id: 'combo30', name: 'Tay Chổi Thần', icon: '🔥', desc: 'Đạt liên hoàn 30. Mở Chổi Lông Gà.', reward: 80 },
  { id: 'thu5', name: 'Sống Tới Thứ Năm', icon: '📆', desc: 'Qua được Thứ Năm trong Tuần Lễ. Mở Anh Hai Bự.', reward: 80 },
  { id: 'sunday', name: 'Con Ngoan Của Năm', icon: '🏆', desc: 'Đánh thắng Mẹ. Mở Máy Hút Bụi.', reward: 300 },
  { id: 'kill80', name: 'Thợ Săn Bụi', icon: '🎯', desc: 'Hạ tổng 80 quái. Mở Vợt Muỗi.', reward: 80 },
  { id: 'spotless', name: 'Sạch Như Lau Như Ly', icon: '✨', desc: 'Dọn 100% một ngày (hoặc Classic).', reward: 120 },
  { id: 'hands', name: 'Đôi Tay Vàng', icon: '🙌', desc: 'Thắng Tuần Lễ mà không vỡ chén nào.', reward: 150 },
  { id: 'parry', name: 'Đá Cầu Bằng Dép', icon: '🏓', desc: 'Phản đòn 8 lần (tổng).', reward: 100 },
  { id: 'rich', name: 'Đại Gia Heo Đất', icon: '🤑', desc: 'Giữ 350 xu trong một tuần.', reward: 100 },
  { id: 'calls', name: 'Khéo Ăn Khéo Nói', icon: '📱', desc: '10 lần trả lời mẹ hoàn hảo (tổng).', reward: 100 },
  { id: 'untouch', name: 'Né Dép Đại Sư', icon: '🥷', desc: 'Thắng Mẹ mà không trúng dép nào.', reward: 250 },
  { id: 'events', name: 'Bà Tám Chính Hiệu', icon: '🗞️', desc: 'Trải qua 12 Chuyện Xóm (tổng).', reward: 80 },
  { id: 'relics', name: 'Bảo Tàng Gia Đình', icon: '🏛️', desc: 'Sở hữu 5 Gia Bảo trong một tuần.', reward: 150 },
  { id: 'duo', name: 'Song Kiếm Hợp Bích', icon: '🤝', desc: 'Mở khóa một Tuyệt Phối.', reward: 80 },
  { id: 'curse', name: 'Gan Cùng Mình', icon: '😈', desc: 'Mang 2 lời nguyền cùng lúc.', reward: 100 },
  { id: 'heat3', name: 'Mẹ Khó Cũng Chiều', icon: '🌶️', desc: 'Thắng Tuần Lễ ở độ khó 3+.', reward: 250 },
  { id: 'dishes', name: 'Máy Rửa Chén Sống', icon: '🍽️', desc: 'Rửa tổng 200 chén dĩa.', reward: 80 },
  { id: 'ults', name: 'Nội Công Thâm Hậu', icon: '💥', desc: 'Tung 25 Ultimate (tổng).', reward: 100 },
  { id: 'daily', name: 'Chăm Chỉ Mỗi Ngày', icon: '📅', desc: 'Thắng ít nhất 3 ngày trong Thử Thách.', reward: 100 },
  { id: 'early', name: 'Đón Mẹ Tận Ngõ', icon: '🛵', desc: 'Đón mẹ sớm 5 lần (tổng).', reward: 80 },
  { id: 'rat', name: 'Mèo Hai Chân', icon: '🐀', desc: 'Bắt được Chuột Đại Gia.', reward: 120 },
  { id: 'sen', name: 'Con Sen Chính Hiệu', icon: '🐾', desc: 'Vuốt mèo 10 lần (tổng).', reward: 80 },
];

export const ACH = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a])) as Record<string, Achievement>;
