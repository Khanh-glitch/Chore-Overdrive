/** Run upgrades: the roguelite deck, rarities and evolutions. */

export type Rarity = 'common' | 'rare' | 'epic' | 'legend';
export type UpId =
  | 'gapao' | 'nuocrua' | 'dep' | 'choidai' | 'nuoctang' | 'tam' | 'soma' | 'namcham' | 'gang'
  | 'boomerang' | 'quat' | 'robot' | 'vot' | 'xit' | 'bua' | 'long' | 'noicom' | 'banhmi' | 'lixi'
  | 'caphe' | 'phatdat' | 'chimang' | 'hoiphuc' | 'netran' | 'maylockk' | 'tre' | 'hutxa'
  | 'saurieng' | 'giam' | 'traCombo'
  | 'thienloi' | 'vandep' | 'baoquanao' | 'songthan' | 'bao' | 'robotmk2';

export interface UpDef { id: UpId; icon: string; rarity: Rarity; max: number; vi: [string, string]; en: [string, string]; req?: [UpId, UpId] }

const U = (id: UpId, icon: string, rarity: Rarity, max: number, vi: [string, string], en: [string, string], req?: [UpId, UpId]): UpDef => ({ id, icon, rarity, max, vi, en, req });

export const UPS: Record<UpId, UpDef> = Object.fromEntries([
  U('gapao', '👕', 'common', 3, ['Gấp Áo Thần Tốc', 'Đánh trúng quần áo → áo gấp thành phi tiêu nảy liên tục'], ['Speed Folding', 'Hit laundry → it folds into a bouncing shuriken']),
  U('nuocrua', '🫧', 'common', 3, ['Nước Rửa Chén Đậm Đặc', 'Đánh trúng nhiều món → bọt nổ lau vết bẩn; rửa bát nhanh hơn'], ['Concentrated Soap', 'Multi-hits burst into bubbles; faster dishes']),
  U('dep', '🩴', 'common', 2, ['Dép Tổ Ong', 'Chạy nhanh hơn; lướt đập văng rác'], ['Honeycomb Slippers', 'Faster; dashing bashes trash']),
  U('choidai', '📏', 'common', 3, ['Chổi Nối Cán', 'Tầm quét +18%'], ['Extended Handle', '+18% sweep range']),
  U('nuoctang', '🥤', 'common', 3, ['Nước Tăng Lực Bò Húc', 'Tốc đánh +15%'], ['Energy Drink', '+15% attack speed']),
  U('tam', '⏳', 'common', 3, ['Xin Mẹ Thêm 5 Phút', '+15 giây (và +3s mỗi ngày sau)'], ['Five More Minutes', '+15s now (+3s each later day)']),
  U('soma', '😤', 'common', 2, ['Sợ Mẹ', 'Nộ khí +30%; gấp đôi khi sắp hết giờ'], ['Fear of Mum', '+30% gauge; more when time is low']),
  U('namcham', '🧲', 'common', 2, ['Nam Châm Tủ Lạnh', 'Hút rác và vật phẩm về phía bạn'], ['Fridge Magnet', 'Pulls trash and pickups to you']),
  U('gang', '🧤', 'common', 2, ['Găng Cao Su Bọc Thép', 'Đòn giáng +25% rộng, +sát thương trùm'], ['Armoured Gloves', 'Slam +25% radius and boss damage']),
  U('boomerang', '🪃', 'rare', 3, ['Dép Hồi Chuyển', 'Tự ném dép bay vòng rồi quay về. Học từ Mẹ.'], ['Boomerang Slipper', 'Auto-throws a returning slipper. Learned from Mum.']),
  U('quat', '🌀', 'rare', 3, ['Cánh Quạt Hộ Thân', 'Cánh quạt xoay quanh người chém sạch mọi thứ'], ['Fan Blade Orbit', 'Spinning blades orbit you']),
  U('robot', '🤖', 'rare', 3, ['Robot Hút Bụi Giá Rẻ', 'Một em robot bò khắp nhà hút rác hộ'], ['Budget Roomba', 'A little bot vacuums trash for you']),
  U('vot', '⚡', 'rare', 3, ['Điện Giật Vợt Muỗi', 'Đòn đánh phóng tia điện lan sang địch gần đó'], ['Bug Zapper', 'Hits arc lightning to nearby foes']),
  U('xit', '🧴', 'rare', 3, ['Bình Xịt Côn Trùng', 'Định kỳ phun sương diệt côn trùng quanh mình'], ['Bug Spray', 'Periodic toxic mist around you']),
  U('bua', '🛝', 'rare', 2, ['Vệt Xà Phòng', 'Lướt để lại vệt xà phòng lau sạch vết bẩn'], ['Soap Trail', 'Dashing leaves a cleaning trail']),
  U('noicom', '🍚', 'rare', 2, ['Nón Nồi Cơm', 'Chặn 1 đòn mỗi 14/9 giây'], ['Rice-cooker Helmet', 'Blocks a hit every 14/9s']),
  U('banhmi', '🥖', 'common', 3, ['Bánh Mì Thịt', '+1 tim tối đa và hồi 1 tim'], ['Banh Mi', '+1 max heart and heal 1']),
  U('lixi', '🧧', 'common', 3, ['Xin Lì Xì', 'Xu nhận được +30%'], ['Lucky Envelope', '+30% coins']),
  U('caphe', '☕', 'rare', 2, ['Cà Phê Sữa Đá', 'Tốc chạy & đánh +12%. Tim đập thình thịch'], ['Iced Milk Coffee', '+12% move & attack speed']),
  U('phatdat', '📈', 'rare', 2, ['Sổ Đỏ Công Lao', 'Điểm +25%'], ['Ledger of Merit', '+25% score']),
  U('chimang', '🎯', 'epic', 2, ['Mắt Thần Soi Bẩn', '15% chí mạng: sát thương x3 + rung màn hình'], ['Dirt-Seeing Eye', '15% crit: triple damage']),
  U('hoiphuc', '🍲', 'rare', 2, ['Mì Tôm Hai Trứng', 'Hồi 1 tim sau mỗi 45/30 giây'], ['Noodles with 2 Eggs', 'Heal 1 heart every 45/30s']),
  U('netran', '🕺', 'rare', 2, ['Bước Chân Vũ Công', '+1 lượt lướt'], ['Dancer Steps', '+1 dash charge']),
  U('maylockk', '🌬️', 'rare', 2, ['Máy Lọc Không Khí', 'Kẻ địch chậm đi 18%'], ['Air Purifier', 'Enemies 18% slower']),
  U('tre', '📞', 'epic', 2, ['Gọi Mẹ Tám Với Dì Ba', 'Thời gian trôi chậm hơn 8%'], ['Auntie Phone Call', 'Time flows 8% slower']),
  U('hutxa', '🌪️', 'epic', 1, ['Xoáy Lông Gà', 'Đòn giáng tạo lốc xoáy lang thang'], ['Feather Tornado', 'Slams spawn a wandering tornado']),
  U('long', '🪶', 'epic', 1, ['Lông Gà Hộ Mệnh', 'Chặn mất combo khi bị đánh trúng'], ['Lucky Feather', 'Getting hit no longer breaks combo']),
  U('saurieng', '🍈', 'epic', 3, ['Sầu Riêng Gửi Quê', 'Dọn đủ 34 / 25 / 17 món để sầu riêng rơi xuống. Quét quả để phóng nổ.'], ['Durian Delivery', 'Clean 34 / 25 / 17 items to drop a durian. Bat it to make it burst.']),
  U('giam', '🍶', 'common', 2, ['Giấm Đậm Đặc', 'Mỗi cấp mở rộng cây lau 40% và gây thêm một sát thương khi lướt lau.'], ['Pure Vinegar', '+40% mop reach and +1 mop damage per level.']),
  U('traCombo', '🧊', 'common', 2, ['Trà Đá Vỉa Hè', 'Mỗi cấp giữ combo thêm 45%. Không thay vật phẩm Trà Đá.'], ['Street-side Iced Tea', 'Combo lasts 45% longer per level. Separate from the tea pickup.']),
  U('thienloi', '🌩️', 'legend', 1, ['CHỔI THIÊN LÔI', 'TIẾN HOÁ: mỗi cú quét giáng sét xuống kẻ địch'], ['THUNDER BROOM', 'EVOLVED: every swing calls lightning'], ['choidai', 'vot']),
  U('vandep', '🩴', 'legend', 1, ['VẠN DÉP QUY TÔNG', 'TIẾN HOÁ: ném 7 chiếc dép toả mọi hướng'], ['TEN THOUSAND SLIPPERS', 'EVOLVED: 7 slippers in all directions'], ['boomerang', 'dep']),
  U('baoquanao', '🌀', 'legend', 1, ['BÃO QUẦN ÁO', 'TIẾN HOÁ: tự động tung bão áo gấp mỗi 5 giây'], ['LAUNDRY STORM', 'EVOLVED: a folded-shirt storm every 5s'], ['gapao', 'namcham']),
  U('songthan', '🌊', 'legend', 1, ['SÓNG THẦN XÀ PHÒNG', 'TIẾN HOÁ: sóng lau sạch vết bẩn quanh bạn mỗi 6 giây'], ['SOAP TSUNAMI', 'EVOLVED: a cleaning wave every 6s'], ['nuocrua', 'bua']),
  U('bao', '🌬️', 'legend', 1, ['QUẠT TRẦN THỊNH NỘ', 'TIẾN HOÁ: 8 cánh quạt, quỹ đạo khổng lồ'], ['CEILING FAN WRATH', 'EVOLVED: 8 blades, giant orbit'], ['quat', 'nuoctang']),
  U('robotmk2', '🦾', 'legend', 1, ['ĐẠI ĐỘI ROBOT', 'TIẾN HOÁ: 3 robot, hút cả vết bẩn'], ['ROBO SQUAD', 'EVOLVED: 3 bots that also mop'], ['robot', 'xit']),
].map((u) => [u.id, u])) as Record<UpId, UpDef>;

export const RARITY: Record<Rarity, { w: number; color: string; vi: string; en: string }> = {
  common: { w: 62, color: '#8fd0e6', vi: 'Thường', en: 'Common' },
  rare: { w: 29, color: '#b58cff', vi: 'Hiếm', en: 'Rare' },
  epic: { w: 9, color: '#ff7a2a', vi: 'Sử Thi', en: 'Epic' },
  legend: { w: 0, color: '#ffc928', vi: 'Tiến Hoá', en: 'Evolution' },
};

export type Owned = Partial<Record<UpId, number>>;

export function evolutions(owned: Owned): UpId[] {
  return Object.values(UPS).filter((u) => u.req && !owned[u.id] && u.req.every((r) => (owned[r] ?? 0) >= 1 && (owned[r] ?? 0) >= Math.min(2, UPS[r].max))).map((u) => u.id);
}

/** draw `n` distinct cards. Ready evolutions are guaranteed a slot. */
export function rollChoices(owned: Owned, n: number, luck: number, rnd: () => number): UpId[] {
  const out: UpId[] = [];
  const evo = evolutions(owned);
  if (evo.length) out.push(evo[Math.floor(rnd() * evo.length)]);
  const pool = Object.values(UPS).filter((u) => !u.req && (owned[u.id] ?? 0) < u.max);
  while (out.length < n && pool.length) {
    const weights = pool.map((u) => RARITY[u.rarity].w * (u.rarity === 'common' ? 1 : 1 + luck * 0.35) * ((owned[u.id] ?? 0) > 0 ? 1.35 : 1));
    let r = rnd() * weights.reduce((a, b) => a + b, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= weights[i]; if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0].id);
  }
  return out;
}
