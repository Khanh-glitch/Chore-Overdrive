/** Hand-inked canvas textures. No gradients, no photo noise: flat fills plus brush lines. */
import * as THREE from 'three';
import { INK } from './toon';

export type Ctx = CanvasRenderingContext2D;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTex(w: number, h: number, draw: (c: Ctx, w: number, h: number) => void, repeat = false) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function loadTex(url: string, o: { flipY?: boolean; repeat?: boolean } = {}): Promise<THREE.Texture> {
  return new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      const t = new THREE.Texture(im);
      t.colorSpace = THREE.NoColorSpace;
      t.flipY = o.flipY ?? true;
      t.anisotropy = 8;
      if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.needsUpdate = true;
      ok(t);
    };
    im.onerror = no;
    im.src = url;
  });
}

/** tapered brush stroke through points */
export function stroke(c: Ctx, pts: [number, number][], w: number, color = INK, r: () => number = Math.random) {
  const L: [number, number][] = [], R: [number, number][] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const t = n > 1 ? i / (n - 1) : 0.5;
    const k = (w / 2) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.94 + 0.03)))) * (0.8 + r() * 0.4);
    L.push([pts[i][0] - (dy / l) * k, pts[i][1] + (dx / l) * k]);
    R.push([pts[i][0] + (dy / l) * k, pts[i][1] - (dx / l) * k]);
  }
  c.fillStyle = color;
  c.beginPath();
  L.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  R.reverse().forEach((p) => c.lineTo(...p));
  c.closePath();
  c.fill();
}
export const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color = INK, r: () => number = Math.random, wob = 1) => {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 26));
  const p: [number, number][] = [];
  for (let i = 0; i <= n; i++) p.push([x0 + ((x1 - x0) * i) / n + (r() - 0.5) * wob, y0 + ((y1 - y0) * i) / n + (r() - 0.5) * wob]);
  stroke(c, p, w, color, r);
};

export const woodFloor = () => canvasTex(1024, 1024, (c, W, H) => {
  const r = rng(7), cols = ['#bd7a4c', '#c58756', '#ae6d43', '#cf9462', '#b87447', '#c07f50'], n = 20, pw = W / n;
  for (let i = 0; i < n; i++) {
    const cuts = [r() * H * 0.33, H * 0.33 + r() * H * 0.3, H * 0.68 + r() * H * 0.28];
    for (let k = 0; k < 3; k++) {
      const y0 = cuts[k], y1 = k < 2 ? cuts[k + 1] : cuts[0] + H;
      const col = cols[Math.floor(r() * cols.length)];
      for (const o of [0, -H]) { c.fillStyle = col; c.fillRect(i * pw, y0 + o, pw + 1, y1 - y0); }
      for (let g = 0; g < 4; g++) {
        const gx = i * pw + 7 + r() * (pw - 14), gy = y0 + r() * (y1 - y0) * 0.6, gl = 60 + r() * 170;
        const p: [number, number][] = []; const a = (r() - 0.5) * 9;
        for (let s = 0; s <= 7; s++) p.push([gx + Math.sin((s / 7) * 3) * a, gy + (gl * s) / 7]);
        for (const o of [0, -H]) stroke(c, p.map(([x, y]) => [x, y + o]), 2.6, g % 3 ? '#8f5533' : '#dca673', r);
      }
      if (r() > 0.72) { const kx = i * pw + pw / 2, ky = y0 + (y1 - y0) * 0.5; c.fillStyle = '#8f5533'; c.beginPath(); c.ellipse(kx, ky % H, 5, 9, 0, 0, 7); c.fill(); }
      for (const o of [0, -H]) line(c, i * pw, y0 + o, (i + 1) * pw, y0 + o, 3.4, '#4d2a22', r, 0.8);
    }
  }
  for (let i = 0; i <= n; i++) { line(c, i * pw + 2.4, 0, i * pw + 2.4, H, 1.8, '#e0aa78', r, 0.6); line(c, i * pw, 0, i * pw, H, 3.6, '#4d2a22', r, 0.7); }
}, true);

/** gach bong – Vietnamese cement tile */
export const cementTile = () => canvasTex(512, 512, (c, W) => {
  const h = W / 2;
  c.fillStyle = '#ecdcbc'; c.fillRect(0, 0, W, W);
  const ringAt = (x: number, y: number) => {
    c.fillStyle = '#2f7780'; c.beginPath(); c.arc(x, y, h * 0.62, 0, 7); c.fill();
    c.fillStyle = '#ecdcbc'; c.beginPath(); c.arc(x, y, h * 0.5, 0, 7); c.fill();
    c.strokeStyle = '#3a2430'; c.lineWidth = 4; for (const k of [0.62, 0.5]) { c.beginPath(); c.arc(x, y, h * k, 0, 7); c.stroke(); }
    for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate((i * Math.PI) / 2); c.fillStyle = '#c8573c'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(h * 0.26, h * 0.16, h * 0.44, 0); c.quadraticCurveTo(h * 0.26, -h * 0.16, 0, 0); c.fill(); c.stroke(); c.restore(); }
  };
  for (const [x, y] of [[0, 0], [W, 0], [0, W], [W, W]]) ringAt(x, y);
  c.save(); c.translate(h, h);
  for (let i = 0; i < 8; i++) {
    c.save(); c.rotate((i * Math.PI) / 4);
    c.fillStyle = i % 2 ? '#e6a93f' : '#2f7780'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(h * 0.22, h * 0.2, h * 0.34, h * 0.12, h * 0.52, 0); c.bezierCurveTo(h * 0.34, -h * 0.12, h * 0.22, -h * 0.2, 0, 0); c.fill();
    c.strokeStyle = '#3a2430'; c.lineWidth = 4; c.stroke(); c.restore();
  }
  c.fillStyle = '#c8573c'; c.beginPath(); c.arc(0, 0, h * 0.13, 0, 7); c.fill(); c.stroke(); c.restore();
  c.strokeStyle = '#5b3c3a'; c.lineWidth = 7; c.strokeRect(0, 0, W, W);
}, true);

export const wallTile = () => canvasTex(256, 256, (c, W) => {
  const r = rng(3); c.fillStyle = '#f0ead8'; c.fillRect(0, 0, W, W);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) if (r() > 0.6) { c.fillStyle = '#e2dccb'; c.fillRect(x * 128 + (y % 2) * 64, y * 64, 128, 64); }
  for (let y = 0; y <= 4; y++) line(c, 0, y * 64, W, y * 64, 3, '#8b7a86', r, 0.4);
  for (let y = 0; y < 4; y++) for (let x = 0; x <= 2; x++) { const X = x * 128 + (y % 2) * 64; line(c, X, y * 64, X, y * 64 + 64, 3, '#8b7a86', r, 0.4); }
}, true);

export const rug = () => canvasTex(1024, 768, (c, W, H) => {
  const r = rng(21);
  c.fillStyle = '#f0dcb4'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#a5333a'; c.fillRect(34, 34, W - 68, H - 68);
  c.fillStyle = '#2c4f63'; c.fillRect(74, 74, W - 148, H - 148);
  c.fillStyle = '#c4473f'; c.fillRect(96, 96, W - 192, H - 192);
  for (let x = 54; x < W - 30; x += 44) for (const y of [54, H - 54]) { c.fillStyle = '#f0c25a'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x, y - 12); c.lineTo(x + 12, y); c.lineTo(x, y + 12); c.fill(); }
  for (let y = 54; y < H - 30; y += 44) for (const x of [54, W - 54]) { c.fillStyle = '#f0c25a'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x, y - 12); c.lineTo(x + 12, y); c.lineTo(x, y + 12); c.fill(); }
  const cx = W / 2, cy = H / 2;
  const rings: [number, string][] = [[232, '#f0dcb4'], [214, '#2c4f63'], [176, '#f0c25a'], [160, '#a5333a'], [96, '#f0dcb4'], [80, '#2c4f63']];
  for (const [R, col] of rings) { c.fillStyle = col; c.beginPath(); for (let a = 0; a <= 64; a++) { const t = (a / 64) * Math.PI * 2, k = R * (1 + 0.045 * Math.cos(t * 16)); c.lineTo(cx + Math.cos(t) * k * 1.25, cy + Math.sin(t) * k); } c.fill(); }
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.fillStyle = '#f0dcb4'; c.beginPath(); c.arc(cx + sx * 370, cy + sy * 240, 46, 0, 7); c.fill(); c.fillStyle = '#2c4f63'; c.beginPath(); c.arc(cx + sx * 370, cy + sy * 240, 28, 0, 7); c.fill(); }
  for (const k of [34, 74, 96]) { line(c, k, k, W - k, k, 4, '#3a1622', r); line(c, k, H - k, W - k, H - k, 4, '#3a1622', r); line(c, k, k, k, H - k, 4, '#3a1622', r); line(c, W - k, k, W - k, H - k, 4, '#3a1622', r); }
});

const DISPLAY = '"Dela Gothic One", "Be Vietnam Pro", sans-serif';
const TEXT = '"Be Vietnam Pro", sans-serif';

export const tvScreen = () => canvasTex(512, 288, (c, W, H) => {
  c.fillStyle = '#1b1740'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#e5532f'; c.beginPath(); c.arc(W * 0.7, H * 0.55, 92, 0, 7); c.fill();
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; c.fillStyle = i % 2 ? '#2b2460' : '#241e55'; c.beginPath(); c.moveTo(W * 0.7, H * 0.55); c.arc(W * 0.7, H * 0.55, 480, a, a + 0.24); c.fill(); }
  c.fillStyle = '#ff7a3a'; c.beginPath(); c.arc(W * 0.7, H * 0.55, 78, 0, 7); c.fill();
  c.fillStyle = '#0d0a14'; c.beginPath(); c.moveTo(300, 288); c.lineTo(330, 190); c.lineTo(352, 176); c.lineTo(350, 140); c.lineTo(372, 118); c.lineTo(396, 138); c.lineTo(394, 172); c.lineTo(440, 150); c.lineTo(446, 162); c.lineTo(404, 200); c.lineTo(420, 288); c.fill();
  c.fillStyle = '#ffc928'; c.fillRect(20, 20, 190, 12); c.fillStyle = '#e8322b'; c.fillRect(20, 20, 122, 12);
  c.fillStyle = '#fff6e3'; c.font = `46px ${DISPLAY}`; c.fillText('TẠM DỪNG', 22, 214);
  c.font = `700 19px ${TEXT}`; c.fillText('Mẹ gọi 3 cuộc nhỡ', 24, 246);
});

export const fridgeNote = () => canvasTex(256, 256, (c, W) => {
  c.fillStyle = '#ffe27a'; c.fillRect(0, 0, W, W); c.fillStyle = '#f2c94a'; c.fillRect(0, 0, W, 34);
  c.fillStyle = '#c9261f'; c.font = `46px ${DISPLAY}`; c.fillText('MẸ VỀ', 24, 96); c.fillText('17:30!', 24, 146);
  c.fillStyle = INK; c.font = `800 25px ${TEXT}`; c.fillText('Nhớ dọn nhà', 24, 192); c.fillText('nghe con!!!', 24, 224);
});

export const calendar = () => canvasTex(256, 340, (c, W, H) => {
  c.fillStyle = '#fff8ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#d8281f'; c.fillRect(0, 0, W, 76);
  c.fillStyle = '#fff8ea'; c.font = `34px ${DISPLAY}`; c.textAlign = 'center'; c.fillText('CHỦ NHẬT', W / 2, 52);
  c.fillStyle = '#d8281f'; c.font = `168px ${DISPLAY}`; c.fillText('30', W / 2, 238); c.fillStyle = INK; c.font = `700 24px ${TEXT}`; c.fillText('Ngày tổng vệ sinh', W / 2, 300);
});

export const doormat = () => canvasTex(512, 300, (c, W, H) => {
  const r = rng(4); c.fillStyle = '#8a5a34'; c.fillRect(0, 0, W, H); c.fillStyle = '#b9834c'; c.fillRect(20, 20, W - 40, H - 40);
  for (let i = 0; i < 300; i++) { const x = r() * W, y = r() * H; line(c, x, y, x + 9, y + 3, 2, '#7a4c2a', r, 0); }
  c.fillStyle = '#3a1c18'; c.font = `68px ${DISPLAY}`; c.textAlign = 'center'; c.fillText('LAU CHÂN', W / 2, 142); c.font = `800 38px ${TEXT}`; c.fillText('rồi hẵng vào', W / 2, 205);
});

export const straw = () => canvasTex(512, 256, (c, W, H) => {
  const r = rng(9); c.fillStyle = '#f2ddaa'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { const x = r() * W; line(c, x, 0, x + (r() - 0.5) * 8, H, 2.4, i % 3 ? '#d9b873' : '#fbeccb', r, 1); }
  for (let y = 10; y < H; y += 17) line(c, 0, y, W, y, 3, '#9a713b', r, 0.6);
}, true);

export const clockFace = () => canvasTex(256, 256, (c, W) => {
  const h = W / 2; c.fillStyle = '#fff6e3'; c.beginPath(); c.arc(h, h, h, 0, 7); c.fill();
  c.fillStyle = '#ffcfbf'; c.beginPath(); c.moveTo(h, h); c.arc(h, h, h - 18, -Math.PI / 2 - 0.62, -Math.PI / 2); c.fill();
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.save(); c.translate(h, h); c.rotate(a); c.fillStyle = INK; c.fillRect(-4, -h + 14, 8, i % 3 ? 14 : 30); c.restore(); }
});

export const familyPhoto = () => canvasTex(384, 288, (c, W, H) => {
  c.fillStyle = '#f7c873'; c.fillRect(0, 0, W, H); c.fillStyle = '#e88f4a'; c.fillRect(0, 190, W, 98);
  const head = (x: number, y: number, s: number, hair: string, body: string) => { c.fillStyle = body; c.beginPath(); c.ellipse(x, y + s * 2.6, s * 1.5, s * 1.9, 0, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.arc(x, y - s * 0.12, s * 1.16, 0, 7); c.fill(); c.fillStyle = '#f9dcc0'; c.beginPath(); c.ellipse(x, y + s * 0.22, s * 0.86, s * 0.92, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; for (const k of [-0.36, 0.36]) { c.beginPath(); c.arc(x + s * k, y + s * 0.2, s * 0.17, Math.PI, 0); c.stroke(); } c.beginPath(); c.arc(x, y + s * 0.44, s * 0.28, 0.2, 2.9); c.stroke(); };
  head(130, 112, 40, '#2a1520', '#5b2a6e'); head(246, 128, 34, '#1b1630', '#fdf8f0');
});
