/** Cô Sáu is livestreaming your flat. This is what the building thinks about it. */
export interface Msg { id: number; u: string; t: string; c: string; gift?: boolean }

const USERS: [string, string][] = [
  ['cô Sáu tạp hóa', '#ffb84d'], ['chú Bảy xe ôm', '#7fd8ff'], ['bé Na lớp 2', '#ff9ab8'], ['ba đang trốn việc', '#ffd66b'], ['anh shipper', '#8fe3a0'],
  ['karaoke nhà bên', '#d9a6ff'], ['hội người sợ mẹ', '#ff9a86'], ['con nhà người ta', '#fff3b0'], ['ông tổ trưởng', '#a8c7ff'], ['chị lầu 3', '#ffc2e0'],
];

export type Say =
  | 'idle' | 'start' | 'combo' | 'rank' | 'fever' | 'hurt' | 'bowl' | 'robot' | 'ride' | 'stomp' | 'sofa' | 'slam' | 'fan' | 'web' | 'mozz' | 'roach' | 'roachfly' | 'roachdead'
  | 'king' | 'wave' | 'late' | 'enough' | 'peek' | 'caught' | 'good' | 'dark' | 'light' | 'parcel' | 'ult' | 'pet' | 'cat' | 'gold' | 'ba' | 'leak' | 'karaoke' | 'savior' | 'pass';

const SAY: Record<Say, string[]> = {
  idle: ['nhà số 7 làm gì ồn vậy', 'đầu tóc nó nhìn y cây chổi', 'ủa cái tạp dề đó của mẹ nó mà', 'có ai thấy mẹ nó chưa', 'cho hỏi sofa mua ở đâu', 'tui vô coi con mèo thôi', 'nó dọn như bị ai đuổi', 'mới 5 phút trước còn ngủ', 'hàng xóm lầu 2 điểm danh', 'nhà tui còn bừa hơn mà tui không nói', 'ai mua rau ghé tạp hóa cô Sáu nha', 'xem chùa mà vui quá'],
  start: ['bà con ơi nó bắt đầu dọn rồi', 'lại nữa hả', 'hóng', 'cược 1 dép nó không kịp', 'tập trung nha con'],
  combo: ['tay nhanh hơn não', 'dữ dội vậy', 'thuê thằng này dọn nhà tui bao nhiêu', 'nó khai mở rồi', 'quét như múa lân', 'chổi có gắn động cơ hả'],
  rank: ['á à', 'cái này phải lên tivi', 'tui bắt đầu nể rồi đó', 'con ai mà giỏi vậy', 'mẹ nó coi chắc khóc'],
  fever: ['QUẨY LÊNNN', 'nhạc nhà ai căng vậy', 'bass đập rớt ly nhà tui rồi', 'ông tổ trưởng cũng đang nhún', 'cho xin tên bài'],
  hurt: ['ui da', 'bụi nó đánh lại kìa', 'thua cục bụi luôn trời', 'cười xỉu', 'đau dùm'],
  bowl: ['thôi xong', 'chén con gà 1998 đó', 'mẹ nó nghe tiếng rồi nha', 'xin chia buồn cùng gia đình', 'đặt cọc 1 dép'],
  robot: ['cú đó là bi-a rồi', 'con robot làm gì nên tội', 'bảo hành không nhận vụ này đâu', 'ba băng đẹp', 'tội nghiệp Bảy Rô'],
  ride: ['nó cưỡi robot thiệt kìa', 'xe điện đời mới', 'có bằng lái chưa', 'cho tui đi ké'],
  stomp: ['đạp đầu kìa', 'chơi điện tử nhiều quá rồi', 'tội cục bụi', 'một hai ba bốn'],
  sofa: ['sofa trả góp đó con ơi', 'mẹ cấm nhún rồi mà', 'tiền rơi kìa lượm lẹ', 'lò xo tốt ghê'],
  slam: ['nhà dưới nứt trần rồi', 'động đất hả bà con', 'nhẹ tay tui đang ru em', 'cú đó 9 điểm'],
  fan: ['TRỜI ƠI QUẠT TRẦN', 'cái quạt đó lắp từ 1987', 'nó bay được luôn', 'ai gọi cứu hỏa đi'],
  web: ['nhện cũng phải dọn nhà', 'quét trần là có hiếu', 'con nhện nhìn buồn'],
  mozz: ['muỗi nhà nó to bằng chim sẻ', 'có ai có nhang muỗi không', 'ngứa dùm luôn'],
  roach: ['GIÁN', 'gián kìa gián kìa gián kìa', 'đừng để nó bay', 'tui rút chân lên ghế rồi'],
  roachfly: ['NÓ BAYYYYY', 'TẮT LIVE ĐÂY', 'chạy đi con ơi', 'bỏ nhà đi, tặng nó luôn'],
  roachdead: ['nhẹ cả người', 'phong thần cho nó', 'dũng sĩ diệt gián', 'giờ tui mới dám thở'],
  king: ['cục bụi đó có hộ khẩu rồi', 'to hơn con tui', 'nó là tổ tiên bụi', 'cúng nó đi con'],
  wave: ['trời ơi lại nữa', 'nhà này là cái chợ hả', 'dọn xong lại bừa, đời là vậy', 'tui cười đau bụng', 'ai làm rớt gì mà rầm rầm vậy', 'nhìn mà thương'],
  late: ['mẹ nó tới cầu thang rồi', 'tui thấy bả rồi nha', 'bả đang xách dép trên tay', 'lẹ lên lẹ lên', 'tui nghe tiếng dép'],
  enough: ['đủ điểm rồi mở cửa đi', 'tham thì thâm nha con', 'chốt đi', 'ráng 100 phần trăm coi'],
  peek: ['cô Sáu zoom kìa đứng im', 'giả bộ ngoan lẹ', 'đừng nhúc nhích'],
  caught: ['quay được rồi nha', 'gửi mẹ con coi liền', 'lên hình rồi con ơi', 'mặt nó lúc bị bắt kìa'],
  good: ['diễn sâu dữ', 'thằng nhỏ ngoan ghê', 'Oscar của chung cư', 'tui suýt tin'],
  dark: ['cúp điện rồi', 'điện lực ơi', 'tối thui sao coi', 'nó quét bằng niềm tin'],
  light: ['có điện rồi', 'vỗ tay bà con'],
  parcel: ['shipper ném hàng như ném đĩa', 'khui đi khui đi', 'chắc lại dép', 'nhớ quay clip khui hàng'],
  ult: ['chiêu gì mà đọc tên dài vậy', 'hồi nhỏ tui cũng làm được', 'camera quay đẹp ghê', 'cái này là phim rồi'],
  pet: ['vuốt nữa đi', 'vô đây chỉ chờ khúc này', 'mèo 10 điểm', 'cho xem bụng mèo'],
  cat: ['mèo phá như con tui', 'mèo là trùm cuối', 'nó cố tình đó'],
  gold: ['cục bụi VÀNG', 'bắt nó bắt nó', 'vàng kìa trời'],
  ba: ['ủa quần tui đâu', 'đừng nói mẹ là ba ở quán cà phê nha', 'con ráng giúp ba'],
  leak: ['nhà lầu trên giặt đồ đó', 'dột rồi lấy thau', 'chung cư cao cấp mà'],
  karaoke: ['một hai ba dô', 'xin phép hát tặng bà con', 'nốt cao tới rồi bịt tai lại'],
  savior: ['TRỜI ƠI NÓ TỚI', 'con nhà người ta thiệt hả', 'sáng quá chói mắt', 'mẹ nó sẽ nhắc tới năm 50 tuổi'],
  pass: ['vượt mặt rồi', 'ủa con tui mà', 'gia đình bên kia hơi quê'],
};

export class Chat {
  msgs: Msg[] = [];
  viewers = 12;
  private id = 0;
  private cd = 0;
  private idle = 2;
  private last = '';

  reset() { this.msgs = []; this.viewers = 12 + Math.floor(Math.random() * 20); this.idle = 1.2; this.cd = 0; }
  /** Returns true when a line actually went out. */
  say(k: Say, force = false) {
    if (this.cd > 0 && !force) return false;
    const L = SAY[k]; let t = L[Math.floor(Math.random() * L.length)]; if (t === this.last) t = L[(L.indexOf(t) + 1) % L.length];
    const u = k === 'ba' ? USERS[3] : k === 'karaoke' ? USERS[5] : k === 'caught' ? USERS[0] : USERS[Math.floor(Math.random() * USERS.length)];
    this.push(u[0], t, u[1]); this.last = t; this.cd = 0.85; this.idle = 3.4 + Math.random() * 3;
    return true;
  }
  push(u: string, t: string, c: string, gift = false) { this.msgs = [...this.msgs.slice(-4), { id: ++this.id, u, t, c, gift }]; }
  gift(k: number) { const u = USERS[Math.floor(Math.random() * USERS.length)]; this.push(u[0], `tặng ${k}k`, u[1], true); this.cd = 1; }
  /** true when the log changed */
  tick(dt: number, rank: number, combo: number, fever: boolean) {
    this.cd -= dt; this.idle -= dt;
    const goal = 24 + rank * rank * 58 + combo * 9 + (fever ? 2600 : 0);
    this.viewers += (goal - this.viewers) * Math.min(1, dt * 0.5) + (Math.random() - 0.5) * dt * 30;
    this.viewers = Math.max(7, this.viewers);
    return this.idle <= 0 ? this.say(fever ? 'fever' : rank >= 4 ? 'combo' : 'idle') : false;
  }
}
