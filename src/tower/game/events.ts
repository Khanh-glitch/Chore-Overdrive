import { rand } from './core/math';
import type { Game } from './game';
import { PAL } from './gfx/vfx';

/** Things that happen to you while you are already busy. */
export interface Ev { id: string; name: string; sub: string; ic: string; min: number; w: number; say: string; ok?: (g: Game) => boolean; run: (g: Game) => void }

const spot = (): [number, number] => [rand(-3.6, 4.6), rand(-2.6, 2.7)];

export const EVENTS: Ev[] = [
  { id: 'cat', name: 'Mèo Chạy Ngang', sub: 'Dấu chân khắp sàn', ic: '🐈', min: 1, w: 5, say: 'cat', ok: (g) => !g.stats.ally, run: (g) => { g.catRun(); g.snd.meow(); } },
  {
    id: 'gust', name: 'Gió Lùa Ban Công', sub: 'Giấy bay vào nhà', ic: '🌬️', min: 1, w: 4, say: 'gust',
    run: (g) => { g.gust = 1.4; g.snd.gust(); g.vfx.words.emit('VÙÙÙ', { x: -2.6, y: 1.6, z: -3 }, { h: 0.7, fill: '#d9f3ff', life: 0.9 }); for (let i = 0; i < 6; i++) g.mess.toss(i % 3 ? 'paper' : 'snack', rand(-4.2, -1.2), rand(0.5, 1.3), -3.5, rand(-1, 3.4), rand(2, 4), rand(3, 7.5)); },
  },
  { id: 'dust', name: 'Bụi Sinh Sôi', sub: 'Dưới gầm vẫn còn', ic: '🟣', min: 1, w: 4, say: 'dust', run: (g) => { for (let i = 0; i < 4; i++) g.mess.spawn('bunny', -4.2, -1.2 + i * 0.75); g.vfx.puffs.emit({ x: -4.4, y: 0.1, z: -0.1 }, { n: 9, size: 0.22, spread: 0.8, pal: PAL.soot }); g.snd.poof(1); } },
  { id: 'call', name: 'Mẹ Gọi Video', sub: 'Chuẩn bị đứng yên làm bộ ngoan', ic: '📱', min: 1, w: 7, say: '', ok: (g) => !g.mess.boss() && !g.call, run: (g) => g.ring() },
  { id: 'ship', name: 'Shipper Tới', sub: 'Ra cửa nhận hàng trong 9 giây', ic: '📦', min: 1, w: 5, say: 'ship', run: (g) => { g.ex.courier(); g.snd.message(); } },
  { id: 'money', name: 'Ba Làm Rớt Ví', sub: 'Của trên trời rơi xuống', ic: '💸', min: 1, w: 2.5, say: 'money', run: (g) => { const [x, z] = spot(); for (let i = 0; i < 14; i++) g.ex.drop(i % 4 ? 'coin' : 'bill', x + rand(-0.8, 0.8), rand(1.6, 2.6), z + rand(-0.8, 0.8), 1, i % 4 ? 2 : 5); g.snd.ding(); } },
  { id: 'roach', name: 'GIÁN BAY!!!', sub: 'Tất cả mọi người bình tĩnh', ic: '🪳', min: 2, w: 6, say: 'roach', run: (g) => { const n = 3 + Math.floor(g.floor / 2); for (let i = 0; i < n; i++) g.mess.spawn('roach', 2.1 + rand(-0.6, 0.6), -2.9 + rand(0, 0.5)); g.snd.wings(1); g.hero.setFace('panic'); g.rig.shake(0.5); g.momFace(2, 2); } },
  { id: 'dark', name: 'Cúp Điện', sub: 'Tiền rơi gấp đôi trong bóng tối', ic: '🔦', min: 2, w: 4, say: 'dark', ok: (g) => g.door.mut !== 'toi', run: (g) => { g.dark = 9; g.snd.thud(1); g.snd.click(); } },
  { id: 'kara', name: 'Hàng Xóm Hát Karaoke', sub: 'Đánh đúng nhịp là chí mạng', ic: '🎤', min: 1, w: 4, say: 'kara', ok: (g) => g.door.mut !== 'kara', run: (g) => { g.kara = 14; g.snd.bass(1); } },
  { id: 'dep', name: 'Không Kích Dép', sub: 'Lướt né, hoặc quét để đỡ dép', ic: '🩴', min: 2, w: 6, say: 'dep', run: (g) => g.barrage(3 + Math.floor(g.floor / 2)) },
  { id: 'leak', name: 'Trần Dột', sub: 'Nước nhỏ khắp nơi', ic: '💧', min: 2, w: 3, say: 'leak', run: (g) => { for (let i = 0; i < 5; i++) { const [x, z] = spot(); window.setTimeout(() => { if (g.hud.s.phase !== 'play') return; g.mess.stain(x, z, rand(0.28, 0.42), 3); g.snd.drip(); g.vfx.bubbles({ x, y: 0.2, z }, 5, 0.2, 0.05); }, i * 260); } } },
  { id: 'mosq', name: 'Muỗi Đốt', sub: 'Mỗi phát chích mất hai giây', ic: '🦟', min: 3, w: 4, say: '', run: (g) => { for (let i = 0; i < 3; i++) g.mess.spawn('mosq', -2.6 + i * 0.4, -3.2); g.snd.whine(); } },
];
