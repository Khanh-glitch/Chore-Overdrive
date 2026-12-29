import type { Rng } from './core/math';

export type Elem = 'gio' | 'nuoc' | 'bot';
export const ELEM: Record<Elem, { name: string; col: string }> = {
  gio: { name: 'Gió', col: '#1f9c8f' },
  nuoc: { name: 'Nước', col: '#2673d9' },
  bot: { name: 'Bọt', col: '#d9861a' },
};

export interface Stats {
  speed: number; range: number; rage: number; dash: number; scoop: boolean; blade: number; fold: boolean; crit: boolean; wash: number; cursed: boolean; rug: boolean; ally: boolean;
  /** attack speed, flat damage, crit chance */
  atk: number; dmg: number; luck: number;
  coin: number; magnet: number; xp: number;
  /** self-running helpers, value = level or count */
  dep: number; robo: number; loa: number; bom: number; chain: number; mam: number; phao: number;
  zoneT: number; shield: number; keep: number; roach: number; dashCd: number; calm: number;
}
export const baseStats = (): Stats => ({
  speed: 1, range: 1, rage: 1, dash: 1, scoop: false, blade: 0, fold: false, crit: false, wash: 1, cursed: false, rug: false, ally: false,
  atk: 1, dmg: 0, luck: 0.03, coin: 1, magnet: 1, xp: 1, dep: 0, robo: 0, loa: 0, bom: 0, chain: 0, mam: 0, phao: 0, zoneT: 2, shield: 0, keep: 0, roach: 1, dashCd: 1, calm: 1,
});

/** Levels owned, by id. */
export type Have = Record<string, number>;
export interface Upgrade {
  id: string; name: string; ic: string; el: Elem; max: number; tier: 0 | 1 | 2; desc: (lv: number) => string;
  curse?: boolean; time?: number; hide?: number; coins?: number;
  /** evolution recipe: [upgrade, level] x 2 */
  evo?: [[string, number], [string, number]];
  apply?: (s: Stats, lv: number) => void;
}

export const UPGRADES: Upgrade[] = [
  /* gió */
  { id: 'choi', name: 'Chổi Đót Gia Truyền', ic: '🧹', el: 'gio', max: 3, tier: 0, desc: () => 'Tầm quét +20%. Bà ngoại từng dọn cả đình làng bằng cây này.', apply: (s) => (s.range *= 1.2) },
  { id: 'khan', name: 'Khăn Rằn Cuồng Phong', ic: '🧣', el: 'gio', max: 2, tier: 1, desc: (l) => (l > 1 ? 'Đòn thứ ba phóng thêm một lưỡi gió.' : 'Đòn thứ ba phóng lưỡi gió bay xuyên căn phòng.'), apply: (s) => (s.blade += 1) },
  { id: 'gap', name: 'Bản Năng Gấp Áo', ic: '👕', el: 'gio', max: 1, tier: 1, desc: () => 'Quét trúng quần áo là nổ sóng gió, cuốn rác quanh 2 mét.', apply: (s) => (s.fold = true) },
  { id: 'vong', name: 'Vòng Dép Hộ Thân', ic: '🩴', el: 'gio', max: 4, tier: 0, desc: (l) => `${l} chiếc dép bay vòng quanh người, đập mọi thứ lại gần.`, apply: (s) => (s.dep += 1) },
  { id: 'loa', name: 'Loa Kẹo Kéo', ic: '🔊', el: 'gio', max: 3, tier: 0, desc: (l) => `Cứ ${[3.4, 2.7, 2][l - 1]} giây dội một vòng bass, hất văng rác lẫn quái.`, apply: (s) => (s.loa += 1) },
  { id: 'giay', name: 'Dép Lào Trợ Lực', ic: '👟', el: 'gio', max: 3, tier: 0, desc: () => 'Chạy nhanh hơn 11%. Tiếng loẹt quẹt cũng to hơn 11%.', apply: (s) => (s.speed *= 1.11) },
  { id: 'phao', name: 'Pháo Tép', ic: '🧨', el: 'gio', max: 2, tier: 1, desc: (l) => (l > 1 ? 'Pháo nổ to gấp rưỡi.' : 'Quái chết là nổ lép bép, nổ lây sang con kế bên.'), apply: (s) => (s.phao += 1) },
  /* nước */
  { id: 'luot', name: 'Lướt Sàn Thần Tốc', ic: '🏄', el: 'nuoc', max: 2, tier: 0, desc: (l) => (l > 1 ? 'Lướt xa thêm 25%.' : 'Lướt xa hơn 30% và cuốn luôn rác trên đường đi.'), apply: (s, l) => { s.dash *= l > 1 ? 1.25 : 1.3; s.scoop = true; } },
  { id: 'trada', name: 'Trà Đá Vỉa Hè', ic: '🧋', el: 'nuoc', max: 3, tier: 0, desc: () => 'Nộ tích nhanh hơn 25%.', apply: (s) => (s.rage *= 1.25) },
  { id: 'meo', name: 'Mèo Phe Ta', ic: '🐈', el: 'nuoc', max: 1, tier: 1, desc: () => 'Con mèo đổi phe: thôi phá, chuyển sang săn quái giúp bạn.', apply: (s) => (s.ally = true) },
  { id: 'bom', name: 'Bong Bóng Nước Xả', ic: '🫧', el: 'nuoc', max: 3, tier: 0, desc: (l) => (l > 1 ? 'Thả thêm một quả mỗi lần lướt.' : 'Lướt là thả bom bong bóng. Thơm hương hoa sứ.'), apply: (s) => (s.bom += 1) },
  { id: 'cafe', name: 'Cà Phê Sữa Đá', ic: '☕', el: 'nuoc', max: 3, tier: 0, desc: () => 'Vung tay nhanh hơn 14%. Tim đập nhanh hơn 40%.', apply: (s) => (s.atk *= 1.14) },
  { id: 'mam', name: 'Nước Mắm Nhĩ', ic: '🐟', el: 'nuoc', max: 2, tier: 1, desc: (l) => (l > 1 ? 'Sóng mặn lan xa gấp rưỡi.' : 'Lau sạch một vết là sóng mặn lan ra, lau luôn vết kế bên.'), apply: (s) => (s.mam += 1) },
  { id: 'kinh', name: 'Kính Lão Của Bà', ic: '👓', el: 'nuoc', max: 3, tier: 1, desc: () => '+12% tỉ lệ chí mạng. Đòn chí mạng gấp đôi sát thương, rơi thêm tiền.', apply: (s) => (s.luck += 0.12) },
  { id: 'hoc', name: 'Học Bá Lớp Chọn', ic: '📚', el: 'nuoc', max: 2, tier: 1, desc: () => 'Kinh nghiệm nhận được +25%.', apply: (s) => (s.xp *= 1.25) },
  { id: 'mua', name: 'Áo Mưa Giấy', ic: '🧥', el: 'nuoc', max: 2, tier: 1, desc: () => 'Mỗi tầng chặn thêm một cú va đầu tiên.', apply: (s) => (s.shield += 1) },
  /* bọt */
  { id: 'chen', name: 'Nước Rửa Chén Cấp S', ic: '🧼', el: 'bot', max: 1, tier: 0, desc: () => 'Rửa nhanh gấp ba. Chén tự biết xếp hàng.', apply: (s) => (s.wash = 3) },
  { id: 'gang', name: 'Găng Tay Phặt', ic: '🧤', el: 'bot', max: 1, tier: 1, desc: () => 'Đòn thứ ba luôn chí mạng, đập trúng ít hay nhiều đều nổ.', apply: (s) => (s.crit = true) },
  { id: 'set', name: 'Vợt Muỗi Quá Tải', ic: '⚡', el: 'bot', max: 3, tier: 0, desc: (l) => `Đòn trúng giật điện lan thêm ${l + 1} mục tiêu.`, apply: (s, l) => (s.chain += l > 1 ? 1 : 2) },
  { id: 'robo', name: 'Robot Út Cưng', ic: '🤖', el: 'bot', max: 3, tier: 0, desc: (l) => `${l} robot hút bụi con chạy theo dọn rác. Nó gọi bạn là ba.`, apply: (s) => (s.robo += 1) },
  { id: 'nam', name: 'Nam Châm Tiền Lẻ', ic: '🧲', el: 'bot', max: 2, tier: 0, desc: () => 'Hút tiền xa gấp đôi, tiền nhặt được +30%.', apply: (s) => { s.magnet *= 2; s.coin *= 1.3; } },
  { id: 'mi', name: 'Bánh Mì Thịt', ic: '🥖', el: 'bot', max: 2, tier: 1, desc: () => 'Mỗi góc dọn xong thêm 1,5 giây. No bụng làm việc khoẻ.', apply: (s) => (s.zoneT += 1.5) },
  { id: 'che', name: 'Chè Ba Màu', ic: '🍧', el: 'bot', max: 2, tier: 2, desc: () => 'Tung Ultimate xong giữ lại 14 Nộ.', apply: (s) => (s.keep += 14) },
  { id: 'cau', name: 'Mẹ Ơi Mua Hộ Bó Rau', ic: '🥬', el: 'bot', max: 9, tier: 0, time: 14, desc: () => 'Câu giờ hợp pháp: thêm 14 giây ngay bây giờ.' },
  /* đánh cược */
  { id: 'tham', name: 'Giấu Dưới Thảm', ic: '🙈', el: 'gio', max: 1, tier: 1, curse: true, hide: 14, desc: () => '14 món rác biến mất ngay. Mỗi lần lên lầu có 1/3 khả năng mẹ lật thảm: mất 12 giây.', apply: (s) => (s.rug = true) },
  { id: 'dep', name: 'Dép Tổ Ong Của Mẹ', ic: '👺', el: 'bot', max: 1, tier: 2, curse: true, desc: () => 'Tốc độ x1,6. Làm vỡ một cái chén là thua ngay.', apply: (s) => { s.speed *= 1.6; s.cursed = true; } },
  { id: 'vay', name: 'Vay Nóng Cô Sáu', ic: '💸', el: 'bot', max: 1, tier: 1, curse: true, coins: 80, time: -12, desc: () => '+80k ngay lập tức. Đổi lại mất 12 giây nghe kể chuyện.' },
  { id: 'nuoi', name: 'Nuôi Gián Lấy Trứng', ic: '🥚', el: 'gio', max: 1, tier: 1, curse: true, desc: () => 'Tiền rơi gấp đôi. Gián cũng gấp đôi.', apply: (s) => { s.coin *= 2; s.roach *= 2; } },
  /* hợp thể */
  { id: 'e_vong', name: 'Vạn Dép Quy Tông', ic: '🌀', el: 'gio', max: 1, tier: 2, evo: [['vong', 3], ['giay', 1]], desc: () => 'Tám chiếc dép khổng lồ xoay tít. Mẹ mà thấy chắc rưng rưng.', apply: (s) => (s.dep = 8) },
  { id: 'e_loa', name: 'Karaoke Xuyên Lục Địa', ic: '📢', el: 'gio', max: 1, tier: 2, evo: [['loa', 2], ['trada', 1]], desc: () => 'Vòng bass to gấp đôi, dội liên tục. Hàng xóm đã gọi phường.', apply: (s) => (s.loa = 5) },
  { id: 'e_choi', name: 'Chổi Phù Đổng', ic: '🎋', el: 'gio', max: 1, tier: 2, evo: [['choi', 2], ['khan', 1]], desc: () => 'Đòn nào cũng phóng lưỡi gió. Đòn ba phóng năm lưỡi.', apply: (s) => (s.blade = 5) },
  { id: 'e_bom', name: 'Bom Nước Xả Nguyên Tử', ic: '💣', el: 'nuoc', max: 1, tier: 2, evo: [['bom', 2], ['luot', 1]], desc: () => 'Mỗi cú lướt là một vụ nổ hương hoa, sạch bán kính 3 mét.', apply: (s) => (s.bom = 6) },
  { id: 'e_meo', name: 'Mèo Thần Tài', ic: '🐱', el: 'nuoc', max: 1, tier: 2, evo: [['meo', 1], ['nam', 1]], desc: () => 'Mèo chạy không nghỉ, cắn trúng con nào là nhả ra tiền.', apply: (s) => (s.coin *= 1.2) },
  { id: 'e_set', name: 'Nhà Máy Điện Tại Gia', ic: '🌩️', el: 'bot', max: 1, tier: 2, evo: [['set', 2], ['gang', 1]], desc: () => 'Đòn ba gọi sét đánh mọi quái trong phòng. Hoá đơn tính sau.', apply: (s) => (s.chain += 3) },
  { id: 'e_robo', name: 'Quân Đoàn Út Cưng', ic: '🦾', el: 'bot', max: 1, tier: 2, evo: [['robo', 2], ['chen', 1]], desc: () => 'Sáu robot con, tự quét, tự rửa chén, tự hát ru nhau.', apply: (s) => (s.robo = 6) },
];
export const UP = (id: string) => UPGRADES.find((u) => u.id === id)!;
export const EVOS = UPGRADES.filter((u) => u.evo);

const ripe = (u: Upgrade, have: Have) => !!u.evo && !have[u.id] && u.evo.every(([id, n]) => (have[id] ?? 0) >= n);
/** What this card could fuse into, so a build has something to aim for. */
export const fusion = (id: string) => EVOS.find((u) => u.evo!.some(([q]) => q === id));

export function draw(r: Rng, have: Have, n = 3, rare = false): Upgrade[] {
  const out = r.shuffle(UPGRADES.filter((u) => ripe(u, have))).slice(0, 1);
  const pool = UPGRADES.filter((u) => !u.evo && !u.curse && (have[u.id] ?? 0) < u.max);
  const w = (u: Upgrade) => {
    const f = fusion(u.id), near = f && !have[f.id] && f.evo!.some(([q]) => q !== u.id && have[q]);
    return [10, 6, 3][u.tier] * (have[u.id] ? 1.5 : 1) * (near ? 1.6 : 1) * (rare && u.tier === 0 ? 0.08 : 1) * (u.id === 'cau' ? 0.5 : 1);
  };
  while (out.length < n && pool.length) {
    let q = r.next() * pool.reduce((s, u) => s + w(u), 0), k = 0;
    for (; k < pool.length - 1; k++) { q -= w(pool[k]); if (q <= 0) break; }
    out.push(...pool.splice(k, 1));
  }
  const curse = r.shuffle(UPGRADES.filter((u) => u.curse && !have[u.id]));
  if (curse.length && out.length > 1 && r.next() < 0.28) out[out.length - 1] = curse[0];
  return out;
}
