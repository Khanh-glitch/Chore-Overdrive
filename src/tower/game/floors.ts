import type { Rng } from './core/math';
import type { Kind, MessMod } from './world/mess';

/**
 * The tube house. Vertical axis: floors, bosses, a clock that carries over.
 * Horizontal axis: every landing offers three doors, each one a room x twist x reward.
 */
export type ThemeId = 'khach' | 'ngu' | 'net' | 'nhau' | 'kho' | 'tet';
export type BossId = 'robo' | 'queen' | 'pile';
export type MutId = 'none' | 'toi' | 'gian' | 'muoi' | 'tron' | 'nhanh' | 'trang' | 'titan' | 'tihon' | 'kara' | 'lixi' | 'dep';
export type Reward = 'time' | 'coin' | 'pick' | 'rare' | 'ticket';

export interface ThemeInfo { name: string; note: string; ic: string; col: string; bag: Kind[]; mod: Partial<Record<'litter' | 'stain' | 'bunny' | 'roach' | 'sock' | 'mosq', number>> }
export const THEMES: Record<ThemeId, ThemeInfo> = {
  khach: { name: 'Phòng Khách', note: 'Con mèo tự nhận là chủ hộ.', ic: '🛋️', col: '#c96a3f', bag: ['paper', 'paper', 'paper', 'can', 'can', 'snack', 'snack', 'noodle', 'noodle', 'sock', 'shirt', 'tea', 'tea', 'pizza'], mod: {} },
  ngu: { name: 'Phòng Ngủ Của Út', note: 'Có bảng cấm vào. Vẫn phải vào.', ic: '🧸', col: '#5b7fe0', bag: ['shirt', 'shirt', 'shirt', 'sock', 'sock', 'sock', 'paper', 'paper', 'paper', 'snack', 'snack', 'tea'], mod: { sock: 2, bunny: 1.2, stain: 0.8 } },
  net: { name: 'Tiệm Net Anh Hai', note: 'Mì tôm trứng và 47 tab chưa tắt.', ic: '🎮', col: '#a23fd6', bag: ['can', 'can', 'can', 'noodle', 'noodle', 'noodle', 'snack', 'snack', 'tea', 'pizza', 'paper'], mod: { roach: 1.5, mosq: 1.4 } },
  nhau: { name: 'Tiệc Nhậu Của Ba', note: 'Ba nói uống một lon. Có 62 lon.', ic: '🍻', col: '#d98a1a', bag: ['can', 'can', 'can', 'can', 'snack', 'snack', 'pizza', 'noodle', 'paper', 'paper'], mod: { stain: 1.4, litter: 1.08, bunny: 0.7 } },
  kho: { name: 'Nhà Kho Bí Ẩn', note: 'Không ai dám vào từ năm 2009.', ic: '📦', col: '#6f8a4a', bag: ['paper', 'paper', 'paper', 'can', 'sock', 'shirt', 'snack', 'paper'], mod: { bunny: 2, roach: 1.4, stain: 0.8, litter: 0.9 } },
  tet: { name: 'Mùng Hai Còn Hột Dưa', note: 'Khách về hết, để lại lì xì.', ic: '🧧', col: '#e0263a', bag: ['paper', 'paper', 'snack', 'snack', 'can', 'can', 'tea', 'noodle', 'pizza'], mod: { bunny: 0.8 } },
};

export const MUTS: Record<MutId, { name: string; desc: string; ic: string; min: number; w: number; hard: 0 | 1 | 2 }> = {
  none: { name: 'Bừa bộn tiêu chuẩn', desc: 'Không có gì lạ. Vậy mới đáng ngờ.', ic: '🙂', min: 1, w: 9, hard: 0 },
  toi: { name: 'Cúp Điện', desc: 'Tối thui. Tiền rơi gấp đôi vì không ai thấy bạn nhặt.', ic: '🔦', min: 2, w: 5, hard: 1 },
  gian: { name: 'Đại Hội Gián', desc: 'Gián toàn phường về họp. Có biên bản.', ic: '🪳', min: 2, w: 5, hard: 2 },
  muoi: { name: 'Mùa Muỗi', desc: 'Mỗi phát chích hút mất hai giây cuộc đời.', ic: '🦟', min: 3, w: 4, hard: 2 },
  tron: { name: 'Sàn Mới Lau', desc: 'Trơn như miệng cô Sáu. Lướt xa hơn 35%.', ic: '🧊', min: 2, w: 5, hard: 1 },
  nhanh: { name: 'Mẹ Đi Xe Ôm', desc: 'Đồng hồ chạy nhanh hơn 30%.', ic: '🛵', min: 3, w: 4, hard: 2 },
  trang: { name: 'Trọng Lực Cung Trăng', desc: 'Rác bay lơ lửng. Gián cũng vậy. Xin chia buồn.', ic: '🌙', min: 2, w: 4, hard: 1 },
  titan: { name: 'Uống Nhầm Sữa Tăng Chiều Cao', desc: 'Bạn to gấp rưỡi, quét rộng hơn. Chén vẫn nhỏ, coi chừng.', ic: '🥛', min: 2, w: 4, hard: 0 },
  tihon: { name: 'Giặt Nhầm Nước Nóng', desc: 'Bạn bị co rút còn 60%. Nhanh hơn, khó trúng hơn.', ic: '🧦', min: 2, w: 4, hard: 1 },
  kara: { name: 'Karaoke Suốt Đêm', desc: 'Đánh trúng nhịp là chí mạng. Hàng xóm không nghỉ.', ic: '🎤', min: 2, w: 4, hard: 0 },
  lixi: { name: 'Lì Xì Đầy Nhà', desc: 'Tiền rơi gấp ba. Không có bẫy. Thề.', ic: '🧧', min: 2, w: 1.6, hard: 0 },
  dep: { name: 'Không Kích Dép', desc: 'Mẹ ném từ xa. Dẫn đường bằng linh cảm.', ic: '🩴', min: 3, w: 4, hard: 2 },
};

export const REWARDS: Record<Reward, { name: string; ic: string }> = {
  time: { name: '+12 giây', ic: '⏰' }, coin: { name: '+35k tiền lẻ', ic: '💵' }, pick: { name: 'Thêm 1 bản năng', ic: '📄' }, rare: { name: 'Bản năng hàng xịn', ic: '🌟' }, ticket: { name: '+3 phiếu bé ngoan', ic: '🎫' },
};

export const BOSS: Record<BossId, { name: string; sub: string; ic: string; down: string }> = {
  robo: { name: 'Robot Hút Bụi Phản Chủ', sub: 'Có gắn dao. Không ai nhận là đã gắn.', ic: '🤖', down: 'Đã rút phích cắm' },
  queen: { name: 'Gián Chúa Biết Bay', sub: 'Vương miện thật. Vàng mười tám.', ic: '👑', down: 'Chế độ quân chủ sụp đổ' },
  pile: { name: 'Núi Đồ Chưa Giặt', sub: 'Tích từ Tết năm ngoái. Đã có ý thức.', ic: '👕', down: 'Đã phân loại trắng màu' },
};
export const bossOf = (f: number): BossId | null => (f < 3 ? null : ({ 3: 'robo', 5: 'queen', 8: 'pile', 0: 'queen' } as Record<number, BossId>)[f % 10] ?? null);

export interface Door { theme: ThemeId; mut: MutId; boss: BossId | null; reward: Reward }

const PRIZE: Reward[][] = [['coin', 'time', 'coin'], ['pick', 'time', 'ticket'], ['rare', 'pick', 'ticket', 'rare']];
export function doorsFor(r: Rng, floor: number, last: ThemeId): Door[] {
  const th = r.shuffle((['khach', 'ngu', 'net', 'nhau', 'kho'] as ThemeId[]).filter((t) => t !== last)), boss = bossOf(floor);
  const pool = (Object.keys(MUTS) as MutId[]).filter((m) => MUTS[m].min <= floor), out: Door[] = [];
  for (let i = 0; i < 3; i++) {
    const free = pool.filter((m) => !out.some((d) => d.mut === m)), sum = free.reduce((s, m) => s + MUTS[m].w, 0);
    let q = r.next() * sum, mut = free[0]; for (const m of free) { q -= MUTS[m].w; if (q <= 0) { mut = m; break; } }
    // three doors, three different bribes
    const fresh = (L: Reward[]) => L.filter((x) => !out.some((d) => d.reward === x)), a = fresh(PRIZE[MUTS[mut].hard]), b = fresh(['pick', 'time', 'coin', 'ticket']);
    out.push({ theme: mut === 'lixi' ? 'tet' : th[i], mut, boss, reward: r.pick(a.length ? a : b) });
  }
  return out;
}

/**
 * Every number that decides how long a run lasts, in one place. Measured with bots:
 * a clumsy one should meet the slipper around floor 5, a perfect one somewhere past 12.
 */
export const TUNE = {
  /** seconds on the clock at the front door, and the most she can ever fall behind */
  start: 90, cap: 95,
  /** seconds for climbing: base, loss per floor, floor */
  climb: [27, 2, 6],
  /** clock speed-up past the second floor: linear and quadratic */
  pace: [0.19, 0.034],
  /** small time gains shrink by this much per floor */
  thrift: 0.075,
  /** amount of mess: base, growth per floor, ceiling */
  litter: [0.74, 0.1, 2], stain: [0.66, 0.08, 1.8], bunny: [0.55, 0.12, 2], dish: [12, 3],
  /** rage and style get harder to impress */
  rage: 0.12, fever: 0.35,
  /** a pressure cooker that was just opened needs to cool: seconds, and how much rage still gets in */
  cool: [11, 0.22],
  /** the mess arrives in waves: one more every n floors, each this big compared to the first */
  every: 3, wave: 0.72,
  /** experience for the next level: a + b*level + c*level^2. About ten picks by floor five */
  xp: [30, 14, 0.9],
};
export const timeFor = (f: number) => Math.round(Math.max(TUNE.climb[2], TUNE.climb[0] + TUNE.climb[1] - f * TUNE.climb[1]));
export const pace = (f: number) => { const k = Math.max(0, f - 2); return 1 + k * TUNE.pace[0] + k * k * TUNE.pace[1]; };
export const GAIT = (p: number) => (p < 1.35 ? 'Mẹ leo nhanh' : p < 1.9 ? 'Mẹ chạy bộ' : p < 2.7 ? 'Mẹ phi xe máy' : p < 4.2 ? 'Mẹ gọi trực thăng' : 'Mẹ dịch chuyển');
export const waves = (f: number) => 1 + Math.floor(f / TUNE.every);
/** Who to blame for the next helping. */
export const BLAME = ['Tầng trên giũ chiếu xuống', 'Út mở hộp đồ chơi', 'Hàng xóm quét rác qua nhà mình', 'Ba tìm đồ trong tủ', 'Mèo lật thùng rác', 'Đám cưới đối diện bắn pháo giấy', 'Bà Ngoại soạn đồ cũ gửi lên'];
export const thrift = (f: number) => Math.max(0.3, 1 - (f - 1) * TUNE.thrift);

export function messFor(f: number, d: Door, roachK = 1): MessMod {
  const k = f - 1, T = THEMES[d.theme], m = T.mod, up = ([a, b, cap]: number[]) => Math.min(cap, a + k * b);
  return {
    litter: up(TUNE.litter) * (m.litter ?? 1), stain: up(TUNE.stain) * (m.stain ?? 1), bunny: up(TUNE.bunny) * (m.bunny ?? 1),
    dish: Math.min(42, TUNE.dish[0] + k * TUNE.dish[1]), big: d.boss ? 0 : f === 1 ? 1 : 1 + Math.floor(f / 6),
    roach: f < 2 && d.theme !== 'net' ? 0 : Math.round((1 + k * 0.7) * (m.roach ?? 1) * (d.mut === 'gian' ? 3 : 1) * roachK),
    sock: f < 2 ? 0 : Math.round((0.6 + k * 0.4) * (m.sock ?? 1)), mosq: d.mut === 'muoi' ? 4 + k : f < 3 ? 0 : Math.round((k * 0.45) * (m.mosq ?? 1)),
    boss: d.boss, hp: 1 + k * 0.18, tough: Math.floor(k / 5), bag: T.bag, grav: d.mut === 'trang' ? 0.3 : 1,
  };
}

/* ------------------------------------------------------------------ the landing shop */

export interface Good { id: string; name: string; desc: string; ic: string; price: number; sold?: boolean }
export const GOODS: Good[] = [
  { id: 'cau', name: 'Thuê Cô Sáu Tám Chuyện', desc: 'Giữ chân mẹ: +15 giây.', ic: '🗣️', price: 24 },
  { id: 'tra', name: 'Trà Đá Đậm Đặc', desc: 'Vào tầng tới với đầy Nộ.', ic: '🧋', price: 16 },
  { id: 'xe', name: 'Tờ Rơi Bí Ẩn', desc: 'Chọn thêm một bản năng.', ic: '📄', price: 38 },
  { id: 'so', name: 'Vé Số Cào', desc: 'Trúng thì giàu. Trật thì quen.', ic: '🎟️', price: 9 },
  { id: 'mua', name: 'Áo Mưa Giấy', desc: 'Chặn một cú va. Dùng xong rách.', ic: '🧥', price: 18 },
  { id: 'xit', name: 'Bình Xịt Gián', desc: 'Tầng tới bớt 70% gián.', ic: '🧴', price: 14 },
  { id: 'loi', name: 'Sổ Đầu Bài', desc: 'Lên ngay một cấp.', ic: '📓', price: 30 },
];
export const SAU = [
  'Mẹ con đang nói chuyện với cô nè. Mua đi rồi cô nói tiếp.', 'Nhà cô không bán chịu. Nhà con thì càng không.', 'Con cô giờ này là ngủ rồi. Nhà sạch từ hôm qua.',
  'Vé số này cô nằm mơ thấy số á.', 'Trả giá hả? Ừ, cô tăng lên hai ngàn.', 'Cô không có nhiều chuyện. Cô chỉ kể lại thôi.', 'Con gián hồi nãy là khách quen của cô đó.',
];

export const TIPS = [
  'Lướt xuyên qua con gián đang bay sẽ được NÉ SÁT NÚT: thời gian chậm lại, cộng giờ, cộng Nộ.', 'Vung đồ nghề đúng lúc dép sắp chạm đất để ĐỠ DÉP. Dép bay ngược lại, nổ to.', 'Mẹ gọi video thì buông hết phím ra. Thở cũng nhẹ thôi.', 'Robot phản chủ đâm vào tường là choáng. Lúc đó đánh đau hơn 60%.',
  'Vòng Dép cấp 3 ghép với Dép Lào ra Vạn Dép Quy Tông. Xem công thức ở mục Nhiệm vụ.', 'Muỗi chích xong là bay chậm. Đập nó để đòi lại ba giây.', 'Đủ 90% là cửa mở. Dọn tới 100% có thưởng, nhưng mẹ không chờ.', 'Đánh đều tay, đừng để đứt liên hoàn: bài Kìa Con Bướm Vàng sẽ tự chơi hết.',
  'Tránh vung gần chén con gà. Mỗi cái vỡ mất hai giây và một phần tuổi thọ.', 'Xả nồi xong cần nguội một lúc. Để dành cho đợt rác đông.', 'Ultimate Rửa Bát dọn sạch bồn rửa. Đừng quên nó khi còn mấy chục cái chén.', 'Cửa khó thưởng tờ rơi hàng xịn. Cửa dễ thưởng tiền.',
];

export interface Lotto { id: number; win: boolean; text: string; sub: string; kind: 'none' | 'coin' | 'pick' | 'time'; v: number }
export function rollLotto(r: Rng, id: number): Lotto {
  const x = r.next();
  if (x < 0.04) return { id, win: true, text: 'ĐỘC ĐẮC', sub: '+150k. Đừng nói cô Sáu.', kind: 'coin', v: 150 };
  if (x < 0.13) return { id, win: true, text: 'TỜ RƠI', sub: 'Một bản năng miễn phí', kind: 'pick', v: 1 };
  if (x < 0.27) return { id, win: true, text: '+10 GIÂY', sub: 'Mẹ quên chìa khoá', kind: 'time', v: 10 };
  if (x < 0.58) { const v = r.pick([12, 18, 25, 40]); return { id, win: true, text: `+${v}K`, sub: 'Có lời là vui rồi', kind: 'coin', v }; }
  return { id, win: false, text: r.pick(['HÊN XUI', 'TRẬT RỒI', 'CHÚC MAY MẮN', 'GẦN TRÚNG']), sub: r.pick(['Cô Sáu cười mỉm chi', 'Lệch đúng một số', 'Giữ lại làm kỷ niệm']), kind: 'none', v: 0 };
}
