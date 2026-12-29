import type {Kind} from '../game/world/mess';
import type {MapNode,RunData} from '../game/rogue/run';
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


export interface OrderDef { id: string; ask: string; done: string; tag: string; x: number; z: number; hold: number; box?: boolean; rain?: boolean }
export const ORDERS: OrderDef[] = [
  { id: 'com', ask: 'Cắm cơm chưa con?', done: 'Dạ cắm rồi mẹ!', tag: 'CẮM CƠM', x: 4.95, z: -2.8, hold: 0.8 },
  { id: 'mua', ask: 'Mưa kìa! Rút đồ vô!', done: 'Dạ rút hết rồi!', tag: 'RÚT ĐỒ', x: -2.7, z: -3.25, hold: 0.9, rain: true },
  { id: 'thit', ask: 'Lấy thịt ra rã đông chưa?', done: 'Dạ... rồi ạ.', tag: 'RÃ ĐÔNG', x: 5.8, z: -2.7, hold: 0.8 },
  { id: 'quat', ask: 'Tắt quạt chưa? Tốn điện!', done: 'Dạ tắt rồi!', tag: 'TẮT QUẠT', x: -0.36, z: -2.85, hold: 0.7 },
  { id: 'tivi', ask: 'Tắt ti vi đi. Mẹ biết con đang bật.', done: 'Sao mẹ biết hay vậy...', tag: 'TẮT TI VI', x: 0.95, z: -2.95, hold: 0.7 },
  { id: 'ship', ask: 'Có shipper, ra nhận giùm mẹ.', done: 'Dạ nhận rồi!', tag: 'NHẬN HÀNG', x: 5.55, z: 0.63, hold: 0.8, box: true },
  { id: 'cay', ask: 'Tưới cây giùm mẹ coi.', done: 'Dạ, cây cảm ơn mẹ.', tag: 'TƯỚI CÂY', x: -5.0, z: -2.55, hold: 0.8 },
  { id: 'rac', ask: 'Đổ rác chưa con?', done: 'Dạ đổ rồi!', tag: 'ĐỔ RÁC', x: 2.12, z: -2.65, hold: 0.8 },
  { id: 'remote', ask: 'Kiếm cái remote dưới nệm coi.', done: 'Dạ thấy rồi! Và 5 ngàn.', tag: 'TÌM REMOTE', x: -4.55, z: -0.2, hold: 1.1 },
  { id: 'meo', ask: 'Cho mèo ăn chưa?', done: 'Dạ, nó ăn nhiều hơn con.', tag: 'CHO MÈO ĂN', x: -4.95, z: 2.35, hold: 0.8 },
  { id: 'sau', ask: 'Cô Sáu qua mượn chén kìa.', done: 'Dạ đưa cô rồi!', tag: 'MỞ CỬA', x: 5.55, z: 0.63, hold: 0.8 },
];

export const themeIds=Object.keys(THEMES) as ThemeId[];
export function roomFor(node:MapNode|null,run:Pick<RunData,'seed'|'week'>|null):ThemeId {
 if(!node||!run||node.row===0||node.kind==='mom')return 'khach';
 const lane=Number(node.id.split('-')[1])||0;
 return themeIds[1+((Math.abs(run.seed%5)+run.week-1+node.row-1+lane)%5)];
}
