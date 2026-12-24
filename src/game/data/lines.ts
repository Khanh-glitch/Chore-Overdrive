type Outcome = -1 | 0 | 1;
export interface Question { q: string; options: [string, Outcome][] }

export const CALLS: Question[] = [
  { q: 'Con đang làm gì đó?', options: [['Dạ con đang học bài', 1], ['Dạ… thở', 0], ['Đang leo rank mẹ ơi', -1]] },
  { q: 'Sao ồn vậy con?', options: [['Hàng xóm khoan tường ạ', 1], ['Con đang hát', 0], ['Con đánh nhau với cục bụi', -1]] },
  { q: 'Nồi cơm cắm chưa?', options: [['Cắm rồi, thơm lắm mẹ', 1], ['Nồi cơm nào ạ?', 0], ['Con cắm sạc điện thoại', -1]] },
  { q: 'Áo quần rút vô chưa?', options: [['Con gấp gọn rồi ạ', 1], ['Trời có mưa đâu mẹ', 0], ['Nó tự bay vô rồi', -1]] },
  { q: 'Mẹ nghe tiếng bát vỡ?', options: [['Phim ma đó mẹ', 1], ['Bát nhựa mà mẹ', 0], ['Còn đúng một cái thôi', -1]] },
  { q: 'Dép tổ ong của mẹ đâu?', options: [['Con cất trên kệ rồi', 1], ['Mẹ đang mang mà?', 0], ['Con đang dùng làm vũ khí', -1]] },
  { q: 'Mẹ về tới đầu hẻm rồi nha', options: [['Mẹ mua giúp con ly chè!', 1], ['Dạ… từ từ thôi mẹ', 0], ['Khoan! Đừng về!', -1]] },
  { q: 'Cô giáo mới gọi cho mẹ', options: [['Cô khen con đó mẹ', 1], ['Cô nào ạ?', 0], ['Cô nói gì cũng xạo', -1]] },
  { q: 'Ăn cơm chưa?', options: [['Con đợi mẹ về ăn chung', 1], ['Con ăn mì gói rồi', 0], ['Con ăn hết hộp bánh Tết', -1]] },
  { q: 'Con mèo đâu rồi?', options: [['Đang ngủ ngoan trên kệ', 1], ['Nó đi dạo ạ', 0], ['Nó đang đấu võ với con', -1]] },
  { q: 'Bài tập làm chưa?', options: [['Xong hết, còn làm thêm', 1], ['Mai nộp mà mẹ', 0], ['Cô cho nghỉ… vĩnh viễn', -1]] },
  { q: 'Tiền điện sao cao dữ?', options: [['Do tủ lạnh cũ đó mẹ', 1], ['Chắc do trời nóng', 0], ['Con mở máy lạnh 16 độ', -1]] },
  { q: 'Con nhà cô Sáu đậu đại học rồi đó', options: [['Con sẽ cố gắng như anh ấy', 1], ['Dạ hay quá', 0], ['Kệ người ta đi mẹ', -1]] },
  { q: 'Mẹ mua trái cây, thích ăn gì?', options: [['Mẹ thích gì con ăn đó', 1], ['Gì cũng được ạ', 0], ['Trà sữa full topping', -1]] },
  { q: 'Sao thở dữ vậy con?', options: [['Con tập thể dục ạ', 1], ['Nóng quá mẹ ơi', 0], ['Con vừa dọn xong bãi chiến', -1]] },
  { q: 'Cái remote đâu rồi?', options: [['Trên bàn, bọc nilon đàng hoàng', 1], ['Con tìm sau', 0], ['Robot hút bụi ăn rồi', -1]] },
];

export const REPLY: Record<Outcome, string[]> = {
  1: ['Ừ, ngoan. Mẹ ghé chợ thêm chút nha.', 'Giỏi! Mẹ mua thêm bịch chè.', 'Thiệt hông? Được, mẹ tin.'],
  0: ['…Ừ. Mẹ nghi lắm à nha.', 'Trả lời kiểu gì đó con?', 'Hừm. Để mẹ về coi.'],
  [-1]: ['MẸ VỀ LIỀN!!!', 'CÁI GÌ CƠ?! Đứng yên đó!', 'Được lắm. MẸ TĂNG GA!'],
};

export const NAMES: Record<string, string> = { ti: 'NGUYỄN VĂN TÍ', na: 'TRẦN THỊ BÉ NA', beo: 'LÊ HOÀNG BỰ', teo: 'PHẠM TÈO' };

export const MOM_SHOUTS = ['CÁI NHÀ HAY CÁI CHỢ?!', 'NUÔI CON TỐN CƠM!', 'MẸ NÓI BAO NHIÊU LẦN RỒI?!', 'NHÌN CON NHÀ NGƯỜI TA KÌA!', 'ĐỂ MẸ ĐẾM TỚI BA!', 'CÒN CÃI HẢ?!', 'CÁI ÁO NÀY CỦA AI?!'];

export const COMBO_WORDS: [number, string][] = [[50, 'THẦN CHỔI!!'], [30, 'BÁ ĐẠO!'], [18, 'ĐỈNH CHÓP'], [10, 'NGON LÀNH'], [4, 'ĐƯỢC À']];

export const TIPS = [
  'Lướt (Space) qua vết bẩn là lau được luôn.',
  'Lướt đúng lúc dép bay tới thì né được. Quét đúng lúc thì phản đòn!',
  'Đứng gần bồn rửa và bấm quét để rửa chén.',
  'Đừng quét trúng chén con gà. Mẹ mua năm 1998 đó.',
  'Đạt đủ mức sạch rồi có thể bấm E đón mẹ sớm để lấy thêm xu.',
  'Hai Bản Năng hợp nhau sẽ mở khóa Tuyệt Phối.',
  'Hai Bản Năng cùng hệ giúp Ultimate hệ đó hoàn lại Nộ.',
  'Con mèo không có lỗi. (Có lỗi.)',
  'Đánh mẹ bằng chổi là HỖN. Đừng thử. (Ai cũng thử.)',
];

export const QUIPS = {
  start: ['Dọn lẹ còn coi Doraemon!', 'Mẹ ơi, con đâu có làm gì đâu…', 'Nhà này do con mèo bày chứ bộ!', 'Hôm nay con quyết tâm (5 phút).', 'Chổi ơi, cứu tao!', 'Ai ăn pizza mà hổng rủ?'],
  combo: ['Tay mình có phép!', 'Chụp hình gửi mẹ đi!', 'Con nhà người ta là đây!', 'Chổi đang nóng!'],
  hurt: ['Ái da!', 'Con này láo!', 'Mẹ ơi nó đánh con!', 'Đau mà ngầu!'],
  bowl: ['…Chén này tự rớt á.', 'Con mèo làm đó mẹ!', 'Keo 502 đâu rồi?!'],
  low: ['Chắc con xỉu…', 'Cho con xin ly trà đá…', 'Còn thở là còn dọn.'],
  boss: ['Cái gì to chà bá vậy?!', 'Máy giặt mà cũng làm loạn?!', 'Trùm hả? Lại đây!'],
  ready: ['Nộ khí xung thiên!', 'Tới công chuyện!', 'Đến giờ biểu diễn!'],
  mom: ['Mẹ… mẹ về sớm dữ…', 'Con yêu mẹ nhất trên đời!', 'Chạy đâu bây giờ?!'],
  rich: ['Lộc tới, lộc tới!', 'Heo đất sẽ no!'],
  idle: ['Chổi đâu rồi ta…', 'Nằm xíu thôi…', 'Wifi sao chậm dữ.', 'F5 cuộc đời…'],
  pet: ['Con là con sen mà.', 'Mèo cưng quá đi!', 'Lương pate nha sếp.'],
};

export const DAY_NAMES = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];

export const PASS_LINES = ['Ừ, coi được. Vô ăn cơm.', 'Sạch đó. Thế còn phòng ngủ?', 'Hôm nay mẹ tha. Hôm nay thôi.', 'Trời ơi, ai dọn nhà tui vậy?', 'Được. Mai tiếp tục phát huy.'];
export const FAIL_LINES = ['Đi xa có chút xíu mà nhà thành bãi rác!', 'Con dọn bằng mắt hả?', 'Lại đây. Mẹ không đánh đâu (nói dối).', 'Cái này mà gọi là dọn?', 'Mai mà vậy nữa là khỏi wifi.'];
