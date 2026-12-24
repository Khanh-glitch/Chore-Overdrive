import type { Rng } from '../core/math';
import type { Rarity } from './upgrades';

export interface EventCtx {
  coins: number; hp: number; hpMax: number; rng: Rng;
  gain(c: number): void; pay(c: number): boolean; heal(n: number): void; hurt(n: number): void;
  up(rarity?: Rarity): string; relic(): string; curse(): string; uncurse(): string | null;
  timeNext(s: number): void; rerolls(n: number): void; levelUp(): string; special(): void; hpMaxUp(): void;
}
export interface EventChoice { label: string; hint: string; cost?: number; run: (c: EventCtx) => string }
export interface ChuyenXom { id: string; title: string; face: string; who: string; text: string; choices: EventChoice[] }

export const EVENTS: ChuyenXom[] = [
  {
    id: 'cosau', title: 'Cô Sáu Mượn Nước Mắm', face: '👵', who: 'Cô Sáu', text: '"Cho cô mượn chai nước mắm nghen. Mà nhà con bữa nay... bừa dữ hen?"',
    choices: [
      { label: 'Cho mượn cả chai', hint: 'Cô Sáu nói đỡ với mẹ (+2 máu)', run: (c) => { c.heal(2); return 'Cô Sáu gật gù: "Con ngoan. Cô nói đỡ cho."'; } },
      { label: 'Bán 40 xu', hint: '+40 xu, 50% bị mách mẹ (−1 máu)', run: (c) => { c.gain(40); if (c.rng.next() < 0.5) { c.hurt(1); return 'Cô mua... rồi mách mẹ là con buôn nước mắm. Ăn một dép.'; } return 'Cô trả tiền vui vẻ. Kinh doanh gia đình thành công!'; } },
      { label: 'Giả vờ không có nhà', hint: 'Ngồi im 5 phút (hôm sau −8 giây)', run: (c) => { c.timeNext(-8); c.up(); return 'Trong lúc trốn, con ngộ ra chân lý dọn dẹp mới!'; } },
    ],
  },
  {
    id: 'to500', title: 'Tờ 500k Dưới Nệm', face: '💵', who: 'Nội tâm', text: 'Lật nệm ra, một tờ 500 ngàn thơm phức. Chắc chắn là quỹ đen của ai đó.',
    choices: [
      { label: 'Bỏ túi', hint: '+120 xu, nhận 1 lời nguyền', run: (c) => { c.gain(120); return `Tiền vào túi, nghiệp vào người: ${c.curse()}.`; } },
      { label: 'Đưa lại cho mẹ', hint: 'Hồi đầy máu', run: (c) => { c.heal(99); return 'Mẹ cảm động rơi nước mắt. "Con tui lớn thiệt rồi."'; } },
      { label: 'Đưa lại cho ba', hint: '+60 xu "tiền im lặng"', run: (c) => { c.gain(60); return 'Ba nhét thêm 60 xu vào tay: "Coi như chưa thấy gì nha."'; } },
    ],
  },
  {
    id: 'teonet', title: 'Thằng Tèo Rủ Đi Net', face: '🎮', who: 'Tèo', text: '"Ê! Làm trận đi. Một trận thôi. Mẹ mày còn lâu mới về!"',
    choices: [
      { label: 'Đi một trận (40 xu)', hint: 'Nhận Bản Năng Huyền Thoại, −2 máu', cost: 40, run: (c) => { if (!c.pay(40)) return 'Không đủ tiền net. Tèo bỏ về.'; c.hurt(2); return `"Một trận" thành 3 tiếng. Ăn đòn nhưng ngộ ra: ${c.up('huyenthoai')}!`; } },
      { label: 'Bảo Tèo phụ dọn', hint: 'Được +1 lượt đổi thẻ & 1 Bản Năng', run: (c) => { c.rerolls(1); return `Tèo phụ 5 phút rồi ngủ. Nhưng chỉ cho con: ${c.up()}.`; } },
      { label: 'Từ chối, con ngoan', hint: '+1 máu', run: (c) => { c.heal(1); return 'Tự thấy mình trưởng thành ghê gớm.'; } },
    ],
  },
  {
    id: 'shipper', title: 'Shipper COD Của Mẹ', face: '📦', who: 'Shipper', text: '"Đơn hàng chị Hai, 90 ngàn nha em! Chị dặn là... đồ bí mật."',
    choices: [
      { label: 'Trả giúp mẹ (60 xu)', hint: 'Nhận 1 Gia Bảo ngẫu nhiên', cost: 60, run: (c) => (c.pay(60) ? `Mẹ đặt trên Sốp-pi: ${c.relic()}. Mẹ tặng luôn!` : 'Em không đủ tiền. Shipper lắc đầu bỏ đi.') },
      { label: '"Nhà này không ai tên Hai"', hint: '50% mẹ giận (−2 máu), 50% +1 Bản Năng', run: (c) => { if (c.rng.next() < 0.5) { c.hurt(2); return 'Mẹ hủy đơn bị khóa tài khoản. Trận đòn lịch sử.'; } return `Mẹ không biết gì. Con rảnh tay luyện được: ${c.up('hiem')}.`; } },
    ],
  },
  {
    id: 'vechai', title: 'Ve Chai Đầu Hẻm', face: '🛺', who: 'Cô ve chai', text: '"Ai dép đứt, đồng nát, nhôm nhựa bán hôngggg?"',
    choices: [
      { label: 'Bán đống vỏ lon', hint: '+70 xu', run: (c) => { c.gain(70); return 'Cô ve chai khen: "Lon nhôm xịn, nhà uống nước ngọt dữ."'; } },
      { label: 'Đổi 1 lời nguyền lấy kẹo kéo', hint: 'Xóa 1 lời nguyền', run: (c) => { const u = c.uncurse(); if (u) return `Đã vứt ${u} cho ve chai. Nhẹ cả người!`; c.heal(1); return 'Không có gì để bỏ. Cô cho cục kẹo kéo (+1 máu).'; } },
      { label: 'Mua đồ cổ (80 xu)', hint: 'Nhận 1 Gia Bảo', cost: 80, run: (c) => (c.pay(80) ? `Trong đống ve chai lấp lánh: ${c.relic()}!` : 'Cô ve chai nhìn cái ví rỗng, thở dài.') },
    ],
  },
  {
    id: 'thayboi', title: 'Thầy Bói Đầu Ngõ', face: '🔮', who: 'Thầy Bảy', text: '"Cậu có tướng ăn đòn. Đưa thầy 30 xu, thầy giải hạn cho."',
    choices: [
      { label: 'Giải hạn (30 xu)', hint: '+1 máu tối đa', cost: 30, run: (c) => { if (!c.pay(30)) return '"Không có tiền thì hạn kệ cậu."'; c.hpMaxUp(); return 'Thầy vẽ bùa lên mông. Mông cứng cáp hơn hẳn!'; } },
      { label: 'Xin một quẻ miễn phí', hint: 'Hên xui cực mạnh', run: (c) => { const r = c.rng.next(); if (r < 0.34) { c.gain(100); return 'QUẺ ĐẠI CÁT! Lượm được 100 xu.'; } if (r < 0.67) return `Quẻ trung bình: ${c.up('hiem')}.`; c.hurt(1); return 'QUẺ ĐẠI HUNG! Vừa ra khỏi quán vấp cục đá.'; } },
    ],
  },
  {
    id: 'ngoai', title: 'Bà Ngoại Gửi Đồ Quê', face: '🧺', who: 'Bà Ngoại', text: '"Ngoại gửi xe đò lên nải chuối, chục trứng, với ít đồ bổ cho con đó."',
    choices: [
      { label: 'Ăn hết liền', hint: 'Hồi đầy máu', run: (c) => { c.heal(99); return 'Ăn xong nấc cụt. Máu đầy, bụng cũng đầy.'; } },
      { label: 'Để dành', hint: '+1 máu tối đa, hồi 1', run: (c) => { c.hpMaxUp(); c.heal(1); return 'Trứng gà ta bổ lắm. Xương cốt cứng cáp.'; } },
      { label: 'Gọi video cảm ơn ngoại', hint: 'Tăng 1 cấp ngay', run: (c) => `Ngoại kể chuyện hồi xưa dọn đình làng. Ngộ ra: ${c.levelUp()}!` },
    ],
  },
  {
    id: 'bave', title: 'Ba Về Sớm', face: '👨', who: 'Ba', text: '"Suỵt. Ba quên chìa khóa. Đừng nói mẹ là ba đi nhậu nha."',
    choices: [
      { label: 'Giữ bí mật', hint: '+90 xu', run: (c) => { c.gain(90); return 'Ba dúi 90 xu: "Đồng minh tốt."'; } },
      { label: 'Nhờ ba phụ dọn', hint: 'Hôm sau +20 giây', run: (c) => { c.timeNext(20); return 'Ba quét được đúng một đường rồi nằm coi đá banh. Vẫn có ích.'; } },
      { label: 'Méc mẹ', hint: 'Gia Bảo, −1 máu (ba giận)', run: (c) => { c.hurt(1); return `Mẹ thưởng: ${c.relic()}. Ba nhìn con với ánh mắt phản bội.`; } },
    ],
  },
  {
    id: 'doraemon', title: 'TV Đang Chiếu Doraemon', face: '📺', who: 'TV', text: 'Tập đặc biệt! Nobita cũng đang bị mẹ bắt dọn nhà...',
    choices: [
      { label: 'Coi hết tập', hint: 'Lên 1 cấp, hôm sau −12 giây', run: (c) => { c.timeNext(-12); return `Học từ Doraemon: ${c.levelUp()}.`; } },
      { label: 'Tắt TV, con quyết tâm', hint: 'Nhận 1 Vé Tuyệt Kỹ', run: (c) => { c.special(); return 'Ý chí bùng nổ! Nhấn 4 hoặc 5 để tung Tuyệt Kỹ.'; } },
    ],
  },
  {
    id: 'noicom', title: 'Nồi Cơm Chưa Cắm!', face: '🍚', who: 'Cái nồi cơm', text: 'Đèn "Warm" không sáng. Gạo còn nguyên. Mẹ sắp về và đói.',
    choices: [
      { label: 'Vo gạo cẩn thận', hint: '+2 máu, hôm sau −5 giây', run: (c) => { c.heal(2); c.timeNext(-5); return 'Cơm thơm phức. Mẹ về chắc đỡ giận.'; } },
      { label: 'Đổ nước theo cảm tính', hint: '50% +80 xu / 50% −1 máu', run: (c) => { if (c.rng.next() < 0.5) { c.gain(80); return 'CƠM HOÀN HẢO! Mẹ thưởng 80 xu vì tài năng bẩm sinh.'; } c.hurt(1); return 'Nhão như cháo. "Con nấu cháo cho ai ăn?!"'; } },
    ],
  },
  {
    id: 'meooi', title: 'Mèo Ói Trên Thảm', face: '🙀', who: 'Con mèo', text: '*Ọc ọc* ... Con mèo nhìn bạn đầy tự hào.',
    choices: [
      { label: 'Dọn ngay, đừng hỏi', hint: '+1 Bản Năng hiếm, −1 máu (buồn nôn)', run: (c) => { c.hurt(1); return `Sau thử thách kinh hoàng: ${c.up('hiem')}.`; } },
      { label: 'Lật úp tấm thảm lại', hint: '+40 xu, nhận lời nguyền', run: (c) => { c.gain(40); return `Giải pháp thiên tài! ...hay không: ${c.curse()}.`; } },
      { label: 'Cho mèo uống thuốc', hint: 'Mèo mang quà (+xu)', run: (c) => { const g = c.rng.int(20, 90); c.gain(g); return `Mèo khỏe lại, tha về ${g} xu lượm ngoài hẻm.`; } },
    ],
  },
  {
    id: 'wifi', title: 'Rớt Mạng', face: '📡', who: 'Modem', text: 'Đèn modem nhấp nháy đỏ. Cả thế giới sụp đổ.',
    choices: [
      { label: 'Rút ra cắm lại', hint: 'Lên 1 cấp', run: (c) => `Thần chú "tắt đi bật lại" hiệu nghiệm: ${c.levelUp()}.` },
      { label: 'Không mạng thì đi dọn', hint: '+25 giây hôm sau', run: (c) => { c.timeNext(25); return 'Không có TikTok, con dọn như một cỗ máy.'; } },
    ],
  },
  {
    id: 'damcuoi', title: 'Đám Cưới Hàng Xóm', face: '💒', who: 'MC đám cưới', text: '"Một! Hai! Ba! DÔ!!!" Loa rung cả nhà.',
    choices: [
      { label: 'Qua ăn ké', hint: 'Hồi đầy máu, hôm sau −15 giây', run: (c) => { c.heal(99); c.timeNext(-15); return 'No căng bụng. Đi không nổi.'; } },
      { label: 'Lên hát một bài', hint: '+100 xu hoặc bị ném dép', run: (c) => { if (c.rng.next() < 0.55) { c.gain(100); return '"Hay quá!" Cô dâu bo 100 xu.'; } c.hurt(1); return 'Bị ném dép khỏi sân khấu. Mẹ ném. Mẹ cũng đang đi đám.'; } },
    ],
  },
  {
    id: 'tume', title: 'Tủ Đồ Bí Mật Của Mẹ', face: '🗄️', who: 'Cái tủ', text: 'Cái tủ mẹ khóa 20 năm nay bỗng... hé mở.',
    choices: [
      { label: 'Mở ra xem', hint: 'Gia Bảo + lời nguyền', run: (c) => `Bên trong: ${c.relic()}. Kèm theo cơn rùng mình: ${c.curse()}.` },
      { label: 'Đóng lại, không biết gì', hint: '+1 lượt đổi thẻ, +1 máu', run: (c) => { c.rerolls(1); c.heal(1); return 'Người khôn biết lúc nào nên mù.'; } },
    ],
  },
];
