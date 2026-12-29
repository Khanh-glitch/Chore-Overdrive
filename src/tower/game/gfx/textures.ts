import * as THREE from 'three';
import { Rng, TAU } from '../core/math';
import { ATLAS } from './geo';

export const DISPLAY = '"Dela Gothic One"';
const INK = '#120c1a';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
};

const tex = (c: HTMLCanvasElement, repeat = false) => {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/* ------------------------------------------------------------------ atlas */

export const CELL = {
  white: 0, scarf: 1, daisy: 2, comb: 3, floral: 4, rooster: 5, snack: 6, can: 7,
  noodle: 8, pizza: 9, sock: 10, tea: 11, parcel: 12, calendar: 13, screen: 14, note: 15,
} as const;

let atlasTex: THREE.CanvasTexture | null = null;

export function atlas() {
  if (atlasTex) return atlasTex;
  const S = 512, [c, g] = canvas(S * ATLAS, S * ATLAS);
  const rng = new Rng(7);
  const cell = (id: number, f: () => void) => {
    g.save();
    g.translate((id % ATLAS) * S, Math.floor(id / ATLAS) * S);
    g.beginPath(); g.rect(0, 0, S, S); g.clip();
    f();
    g.restore();
  };
  const fill = (s: string) => { g.fillStyle = s; g.fillRect(0, 0, S, S); };
  const disc = (x: number, y: number, r: number, s: string, ry = r) => {
    g.fillStyle = s; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill();
  };
  const text = (s: string, x: number, y: number, px: number, col: string, stroke?: string, sw = 0, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.font = `${px}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = sw; g.strokeText(s, 0, 0); }
    g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
  };

  cell(CELL.white, () => fill('#fff'));

  cell(CELL.scarf, () => {
    fill('#fdf4ea');
    const n = 24, p = S / n;
    g.fillStyle = 'rgba(214,32,54,.82)';
    for (let i = 0; i < n; i++) g.fillRect(i * p, 0, p * 0.52, S);
    g.fillStyle = 'rgba(200,18,44,.62)';
    for (let i = 0; i < n; i++) g.fillRect(0, i * p, S, p * 0.52);
  });

  const flower = (x: number, y: number, r: number, petal: string, core: string, n = 5, rot = 0) => {
    for (let k = 0; k < n; k++) {
      const a = rot + (k / n) * TAU;
      g.save(); g.translate(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); g.rotate(a);
      g.fillStyle = petal; g.beginPath(); g.ellipse(0, 0, r * 0.52, r * 0.36, 0, 0, TAU); g.fill();
      g.restore();
    }
    disc(x, y, r * 0.3, core);
  };
  const scatter = (gap: number, f: (x: number, y: number) => void) => {
    const n = Math.round(S / gap);
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++)
      f((i + 0.5 + (j % 2 ? 0.5 : 0)) * gap + rng.range(-7, 7), (j + 0.5) * gap + rng.range(-7, 7));
  };

  cell(CELL.daisy, () => {
    fill('#23b0a6');
    scatter(74, (x, y) => flower(x, y, 24, '#fffaf0', '#ffc928', 6, rng.next() * 3));
    scatter(74, (x, y) => disc(x + 37, y + 26, 4, '#8fe3d6'));
  });

  cell(CELL.comb, () => {
    fill('#f3e3b4');
    const r = 25, h = r * Math.sqrt(3);
    for (let j = -1; j < 14; j++) for (let i = -1; i < 14; i++) {
      const x = i * r * 1.9 + 8, y = j * h * 1.08 + (i % 2 ? h * 0.54 : 0);
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); }
      g.closePath(); g.fillStyle = '#7d5a35'; g.fill();
    }
  });

  cell(CELL.floral, () => {
    fill('#8a3a86');
    scatter(100, (x, y) => {
      g.save(); g.translate(x + 30, y + 24); g.rotate(rng.next() * 6);
      g.fillStyle = '#3f8f63'; g.beginPath(); g.ellipse(0, 0, 26, 9, 0, 0, TAU); g.fill(); g.restore();
      flower(x, y, 34, rng.next() > 0.45 ? '#ff9ab8' : '#ffd66b', '#fff3d6', 5, rng.next() * 3);
    });
  });

  cell(CELL.rooster, () => {
    fill('#fbf8f0');
    g.fillStyle = '#2b57b8'; g.fillRect(0, 26, S, 14); g.fillRect(0, 50, S, 5); g.fillRect(0, S - 40, S, 10);
    for (const ox of [60, 316]) {
      g.save(); g.translate(ox, 150); g.scale(1.25, 1.25);
      g.fillStyle = '#1b2430'; g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(-30, 0, 10, -20); g.quadraticCurveTo(0, 25, 45, 40); g.fill();
      g.fillStyle = '#d9402b'; g.beginPath(); g.ellipse(60, 66, 42, 30, -0.3, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(78, 60); g.lineTo(96, 8); g.lineTo(112, 20); g.lineTo(104, 66); g.fill();
      disc(104, 12, 14, '#e8a03a'); g.fillStyle = '#d9402b'; g.fillRect(94, -10, 20, 12); disc(108, 11, 3, INK);
      g.strokeStyle = '#1b2430'; g.lineWidth = 5; g.beginPath(); g.moveTo(54, 92); g.lineTo(52, 122); g.moveTo(70, 92); g.lineTo(74, 122); g.stroke();
      g.fillStyle = '#3f8f4d'; g.beginPath(); g.ellipse(140, 90, 12, 46, 0.5, 0, TAU); g.fill();
      g.restore();
    }
  });

  cell(CELL.snack, () => {
    fill('#ffc21f');
    g.fillStyle = '#ef3b2d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(S, 150); g.lineTo(0, 230); g.fill();
    for (let k = 0; k < 9; k++) { g.save(); g.translate(256, 350); g.rotate((k / 9) * TAU); g.fillStyle = 'rgba(255,240,150,.7)'; g.fillRect(40, -10, 240, 20); g.restore(); }
    disc(256, 350, 92, '#f28a1c'); disc(236, 330, 60, '#ffd873');
    text('BIM BIM', 256, 170, 104, '#fff', INK, 26, -0.13);
    g.fillStyle = '#e9e4da'; g.fillRect(0, 0, S, 26); g.fillRect(0, S - 26, S, 26);
  });

  cell(CELL.can, () => {
    fill('#1f6fe0');
    g.fillStyle = '#d7dde8'; g.fillRect(0, 0, S, 44); g.fillRect(0, S - 40, S, 40);
    for (const x of [128, 384]) {
      g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(x + 26, 80); g.lineTo(x - 54, 270); g.lineTo(x - 4, 262); g.lineTo(x - 34, 430); g.lineTo(x + 62, 220); g.lineTo(x + 8, 228); g.closePath(); g.fill();
      text('SUNG', x, 390, 62, '#fff', INK, 14);
    }
  });

  cell(CELL.noodle, () => {
    fill('#fff6e8');
    g.fillStyle = '#e2322f'; g.fillRect(0, 0, S, 150); g.fillRect(0, S - 70, S, 70);
    for (const x of [128, 384]) { text('MÌ LY', x, 84, 78, '#fff', '#8c1220', 14); disc(x, 290, 78, '#ffb03a'); disc(x - 16, 276, 46, '#fff3c4'); disc(x + 24, 300, 18, '#d9402b'); }
  });

  cell(CELL.pizza, () => {
    fill('#f1e2c4');
    g.strokeStyle = '#d2342c'; g.lineWidth = 34; g.strokeRect(24, 24, S - 48, S - 48);
    disc(256, 290, 130, '#e0912f'); disc(256, 290, 108, '#ffd061');
    for (const [x, y] of [[210, 250], [300, 240], [250, 330], [320, 320], [200, 330]]) disc(x, y, 22, '#cf3b2c');
    text('PIZZA', 256, 112, 92, '#d2342c', '#fff6e0', 20);
  });

  cell(CELL.sock, () => {
    fill('#f6f1e6');
    g.fillStyle = '#3a63c9'; for (let k = 0; k < 6; k++) g.fillRect(0, k * 86 + 20, S, 34);
  });

  cell(CELL.tea, () => {
    fill('#d9a878');
    g.fillStyle = '#c48a58'; g.fillRect(0, 250, S, 262);
    g.fillStyle = '#f7ead6'; g.fillRect(0, 0, S, 70);
    for (let k = 0; k < 46; k++) disc(rng.range(0, S), rng.range(380, 500), 21, '#2a1713');
    text('TRÀ SỮA', 256, 200, 74, '#fff', '#7a3f22', 16);
  });

  cell(CELL.parcel, () => {
    fill('#c9955a');
    g.fillStyle = '#e9cf9c'; g.fillRect(200, 0, 112, S);
    text('DỄ VỠ', 256, 380, 96, '#b7302a', '#e9cf9c', 14, -0.08);
  });

  cell(CELL.calendar, () => {
    fill('#fffaf0');
    g.fillStyle = '#d2262f'; g.fillRect(0, 0, S, 120);
    text('THỨ BẢY', 256, 64, 72, '#fff');
    text('28', 256, 300, 270, '#d2262f');
    text('TỔNG VỆ SINH', 256, 462, 46, INK);
  });

  cell(CELL.screen, () => {
    const l = g.createLinearGradient(0, 0, 0, S); l.addColorStop(0, '#2b3bd6'); l.addColorStop(0.62, '#ff6fa3'); l.addColorStop(0.63, '#3a2370');
    g.fillStyle = l; g.fillRect(0, 0, S, S);
    disc(256, 300, 90, '#ffd66b');
    g.fillStyle = '#3a2370'; g.fillRect(0, 322, S, 200);
    g.fillStyle = '#fff'; g.fillRect(30, 40, 190, 22); g.fillRect(292, 40, 190, 22); g.fillStyle = '#ff2e3c'; g.fillRect(30, 40, 60, 22);
    g.fillStyle = '#ffd21f'; g.fillRect(320, 40, 162, 22);
    text('TẠM DỪNG', 256, 220, 82, '#fff', INK, 22);
  });

  cell(CELL.note, () => {
    fill('#ffe27a');
    text('NHỚ', 256, 100, 110, '#d2262f'); text('RỬA', 256, 220, 110, '#d2262f'); text('CHÉN!!!', 256, 340, 104, '#d2262f'); text('— MẸ', 330, 452, 66, INK);
  });

  return (atlasTex = tex(c));
}

/* ------------------------------------------------------------------ faces */

export interface FaceOpt {
  open?: number; bi?: number; bo?: number; by?: number; pupil?: number; lx?: number; ly?: number;
  eyes?: 'normal' | 'closed' | 'happy' | 'white' | 'glow';
  mouth?: 'line' | 'grit' | 'shout' | 'smirk' | 'smile' | 'o' | 'wavy' | 'flat';
  sweat?: boolean; gloom?: boolean; blush?: boolean; mom?: boolean;
}

/** Planar face sheet: x -64..64 mm, y 8..118 mm above the chin line. */
export const FACE = { x0: -0.064, w: 0.128, y0: 0.008, h: 0.11 };

export function faceTexture(o: FaceOpt) {
  const W = 1280, H = 1100, [c, g] = canvas(W, H);
  g.setTransform(W / 128, 0, 0, -H / 110, W / 2, (H * 118) / 110);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const { open = 1, bi = 0, bo = 0, by = 0, pupil = 1, lx = 0, ly = 0, eyes = 'normal', mouth = 'line', mom = false } = o;
  const lash = mom ? '#1c1018' : '#160d1b', skinLine = mom ? '#a8604c' : '#b8655a', shade = mom ? '#d98a70' : '#e58f7d';
  const cy = 77;
  const Y = (y: number) => cy + (y - cy) * open;
  const path = (f: () => void, fill?: string, stroke?: string, lw = 1) => {
    g.beginPath(); f();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  };

  // drawn hair shadow across the forehead
  if (!mom) path(() => {
    g.moveTo(-64, 118); g.lineTo(-64, 104);
    for (const [x, y] of [[-54, 111], [-44, 107], [-33, 113], [-20, 108], [-8, 113.5], [6, 109], [17, 113.5], [30, 107.5], [42, 113], [53, 107], [64, 104]] as const) g.lineTo(x, y);
    g.lineTo(64, 118);
  }, shade);

  for (const sd of [1, -1]) {
    g.save();
    g.scale(sd, 1);
    const k = mom ? 0.9 : 1.17;
    g.translate(33, 78); g.scale(k, k); g.translate(-33, -78);
    const L = lx * sd;
    if (eyes === 'closed' || eyes === 'happy') {
      const u = eyes === 'happy' ? 1 : -1;
      path(() => { g.moveTo(17, 76 - u * 2); g.bezierCurveTo(25, 76 + u * 11, 41, 76 + u * 12, 52, 77 - u * 1); g.lineTo(54, 79 - u); g.bezierCurveTo(42, 76 + u * 16, 24, 76 + u * 15, 15, 76 - u * 2); }, lash);
      if (eyes === 'closed') for (const q of [40, 46, 51]) path(() => { g.moveTo(q, 70); g.lineTo(q + 3.5, 66.5); }, undefined, lash, 1.3);
    } else {
      const eye = () => {
        g.moveTo(16.5, Y(74)); g.bezierCurveTo(20, Y(88), 36, Y(95), 52, Y(82));
        g.bezierCurveTo(51, Y(72), 44, Y(64.5), 34, Y(64)); g.bezierCurveTo(24, Y(64), 18, Y(69), 16.5, Y(74));
      };
      g.save();
      g.beginPath(); eye(); g.clip();
      g.fillStyle = eyes === 'glow' ? '#fff7c9' : '#fffdf7'; g.fillRect(0, 40, 64, 70);
      if (eyes === 'normal') {
        const px = 34 + L, py = 78 + ly, rx = 10 * pupil, ry = 13.2 * pupil;
        const el = (x: number, y: number, a: number, b: number, s: string) => { g.fillStyle = s; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
        el(px, py, rx, ry, mom ? '#20100f' : '#3b1408');
        if (pupil > 0.5) {
          el(px, py, rx - 1.7, ry - 1.7, mom ? '#5b2a1c' : '#c4611c');
          g.save(); g.beginPath(); g.ellipse(px, py, rx - 1.7, ry - 1.7, 0, 0, TAU); g.clip();
          g.fillStyle = mom ? '#3a1712' : '#6b2a0e'; g.fillRect(px - 20, py + 0.5, 40, 30);
          el(px, py - ry * 0.72, rx * 0.72, ry * 0.42, mom ? '#8a4a30' : '#ffb845');
          g.restore();
          el(px, py, 3.9 * pupil, 5.6 * pupil, '#160a08');
          el(px - 4.2 * sd, py + 5.6, 3.1, 3.9, '#fff'); el(px + 4.4 * sd, py - 5.8, 1.6, 1.9, '#fff');
        }
      } else if (eyes === 'glow') { g.fillStyle = '#ffe14d'; g.beginPath(); g.ellipse(34 + L, 78, 9, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(34 + L, 78, 5, 7.5, 0, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(126,104,160,.45)';
      g.beginPath(); g.moveTo(10, 110); g.lineTo(60, 110); g.lineTo(54, Y(79)); g.bezierCurveTo(37, Y(90), 23, Y(84), 16, Y(71)); g.fill();
      g.restore();
      path(() => {
        g.moveTo(13.8, Y(72.5)); g.bezierCurveTo(18, Y(91), 36, Y(100.5), 55, Y(86)); g.lineTo(59.5, Y(79.5)); g.lineTo(52.4, Y(81.5));
        g.bezierCurveTo(37, Y(93), 22.5, Y(86.5), 17, Y(74.5)); g.closePath();
      }, lash);
      path(() => { g.moveTo(51.5, Y(75)); g.bezierCurveTo(49, Y(69), 44, Y(65), 36, Y(63.6)); }, undefined, lash, 1.25);
      if (open > 0.6) path(() => { g.moveTo(24, Y(97)); g.bezierCurveTo(33, Y(101.5), 44, Y(100.5), 52, Y(94)); }, undefined, skinLine, 0.8);
    }
    // brow
    const y0 = (mom ? 99 : 98) + by, a = y0 + bi, b = y0 + 3 + bo, t = mom ? 1.9 : 3.3;
    path(() => {
      g.moveTo(10.5, a - t); g.bezierCurveTo(24, a + 3.5 - t * 0.7, 40, b + 2 - t * 0.4, 58, b - 3);
      g.bezierCurveTo(42, b + 6.2, 24, a + 6.4, 10, a + t); g.closePath();
    }, lash);
    if (mom) {
      path(() => { g.moveTo(56, 72); g.lineTo(62, 69); g.moveTo(56, 76); g.lineTo(63, 76); }, undefined, skinLine, 0.8);
      path(() => { g.moveTo(17, 47); g.bezierCurveTo(24, 41, 26, 34, 25, 28); }, undefined, skinLine, 1);
      path(() => { g.moveTo(22, 64); g.bezierCurveTo(30, 60, 40, 61, 46, 65); }, undefined, skinLine, 0.7);
    }
    if (o.blush) for (let q = 0; q < 3; q++) path(() => { g.moveTo(38 + q * 5, 55); g.lineTo(41 + q * 5, 60); }, undefined, '#e8665f', 1.1);
    g.restore();
  }

  // nose: one drawn wedge, no geometry line
  path(() => { g.moveTo(2.5, 60); g.lineTo(7.4, 51.2); g.lineTo(0.5, 49.6); g.lineTo(3.6, 52.5); g.closePath(); }, shade);
  path(() => { g.moveTo(-1.4, 49.6); g.lineTo(3.4, 49.2); }, undefined, skinLine, 1);

  const lip = mom ? '#b8404e' : '#7a2430', mk = mom ? 1.15 : 1.3;
  g.translate(0, 28); g.scale(mk, mk); g.translate(0, -28);
  if (mouth === 'line' || mouth === 'flat') {
    path(() => { g.moveTo(-10, 30); g.bezierCurveTo(-4, mouth === 'flat' ? 30 : 31.5, 5, 30.4, 11, 31.6); }, undefined, lash, 1.5);
    path(() => { g.moveTo(-3.5, 23.5); g.lineTo(4, 23.5); }, undefined, skinLine, 1);
    if (mom) path(() => { g.moveTo(-10, 30); g.bezierCurveTo(-5, 34.5, 5, 34.5, 11, 31); g.bezierCurveTo(5, 25, -5, 25, -10, 30); }, lip, lash, 0.8);
  } else if (mouth === 'smirk') {
    path(() => { g.moveTo(-9, 29.6); g.bezierCurveTo(0, 27.5, 9, 29, 16, 35.5); }, undefined, lash, 1.7);
    path(() => { g.moveTo(15.5, 38); g.lineTo(18.5, 34); }, undefined, lash, 1.1);
    path(() => { g.moveTo(-2, 22.5); g.lineTo(5, 23); }, undefined, skinLine, 1);
  } else if (mouth === 'grit') {
    path(() => { g.moveTo(-18, 34); g.bezierCurveTo(-8, 39, 8, 39, 18, 34); g.bezierCurveTo(17, 24, 12, 20, 0, 20.5); g.bezierCurveTo(-12, 20, -17, 24, -18, 34); }, '#fffdf5', lash, 1.7);
    path(() => { g.moveTo(-17, 29); g.lineTo(17, 29); for (const x of [-11, -5.5, 0, 5.5, 11]) { g.moveTo(x, 36); g.lineTo(x * 0.95, 22); } }, undefined, '#6d5663', 0.7);
  } else if (mouth === 'shout') {
    g.save(); g.beginPath(); g.moveTo(-15, 37); g.bezierCurveTo(-6, 40, 7, 40, 16, 37); g.bezierCurveTo(17, 20, 10, 9, 0, 9); g.bezierCurveTo(-10, 9, -16, 20, -15, 37); g.closePath();
    g.fillStyle = '#6b1524'; g.fill(); g.save(); g.clip();
    g.fillStyle = '#fffdf5'; g.fillRect(-20, 33.5, 40, 10); g.fillStyle = '#ef7d80'; g.beginPath(); g.ellipse(0, 10, 10, 8, 0, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = lash; g.lineWidth = 1.7; g.stroke(); g.restore();
  } else if (mouth === 'smile') {
    path(() => { g.moveTo(-15, 36); g.bezierCurveTo(-6, 33.5, 6, 33.5, 15, 36); g.bezierCurveTo(13, 23, 6, 19.5, 0, 19.5); g.bezierCurveTo(-6, 19.5, -13, 23, -15, 36); }, mom ? '#9c2736' : '#6b1524', lash, 1.5);
    path(() => { g.moveTo(-13.4, 34.6); g.bezierCurveTo(-5, 33, 5, 33, 13.4, 34.6); g.lineTo(11.6, 30.5); g.lineTo(-11.6, 30.5); g.closePath(); }, '#fffdf5');
  } else if (mouth === 'o') {
    path(() => { g.ellipse(1, 25, 7, 9.5, 0, 0, TAU); }, '#6b1524', lash, 1.6);
  } else {
    path(() => { g.moveTo(-15, 27); for (let k = 0; k < 5; k++) g.quadraticCurveTo(-12 + k * 6, k % 2 ? 22 : 34, -9 + k * 6, 28); }, undefined, lash, 1.6);
  }

  g.translate(0, 28); g.scale(1 / mk, 1 / mk); g.translate(0, -28);

  if (o.sweat) for (const [x, y, s] of [[-52, 88, 1], [56, 62, 0.75], [-44, 50, 0.6]] as const)
    path(() => { g.moveTo(x, y + 9 * s); g.bezierCurveTo(x + 5 * s, y, x + 4.5 * s, y - 6 * s, x, y - 6 * s); g.bezierCurveTo(x - 4.5 * s, y - 6 * s, x - 5 * s, y, x, y + 9 * s); }, '#d3f1ff', '#3d6f9c', 0.9);
  if (o.gloom) {
    const l = g.createLinearGradient(0, 118, 0, 62); l.addColorStop(0, 'rgba(38,40,92,.85)'); l.addColorStop(1, 'rgba(38,40,92,0)');
    g.fillStyle = l; g.fillRect(-64, 62, 128, 56);
    for (let x = -58; x < 60; x += 7) path(() => { g.moveTo(x, 118); g.lineTo(x, 84 + ((x * 13) % 17)); }, undefined, 'rgba(20,18,58,.8)', 0.8);
  }
  return tex(c);
}

/* ------------------------------------------------------------------ surfaces */

export function woodTexture() {
  const S = 1024, [c, g] = canvas(S, S), r = new Rng(11);
  const rows = 16, h = S / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r.range(0, 500);
    while (x < S) {
      const w = r.range(420, 700), v = r.range(-9, 9), b = [201 + v, 142 + v * 0.8, 88 + v * 0.5];
      g.fillStyle = `rgb(${b.map((q) => q | 0).join(',')})`;
      g.fillRect(x, j * h, w, h);
      for (let k = 0; k < 5; k++) {
        g.strokeStyle = `rgba(140,86,48,${r.range(0.10, 0.30)})`; g.lineWidth = r.range(1, 3);
        const y = j * h + r.range(6, h - 6), q = r.range(-5, 5);
        g.beginPath(); g.moveTo(x + r.range(0, 90), y); g.bezierCurveTo(x + w * 0.3, y + q, x + w * 0.6, y - q, x + w - r.range(0, 120), y); g.stroke();
      }
      g.fillStyle = 'rgba(255,222,164,.30)'; g.fillRect(x + 4, j * h + 3, w - 8, 3);
      g.fillStyle = '#7f4d30'; g.fillRect(x + w - 2, j * h, 3, h);
      x += w;
    }
    g.fillStyle = '#7f4d30'; g.fillRect(0, j * h, S, 3);
  }
  return tex(c, true);
}

export function tileTexture() {
  const S = 512, [c, g] = canvas(S, S), r = new Rng(3), n = 6, p = S / n;
  g.fillStyle = '#c9b9a4'; g.fillRect(0, 0, S, S);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = r.range(-6, 6);
    g.fillStyle = `rgb(${238 + v},${232 + v},${216 + v})`; g.fillRect(i * p + 3, j * p + 3, p - 6, p - 6);
    if (r.next() > 0.8) { g.fillStyle = '#86b9b0'; g.fillRect(i * p + 3, j * p + 3, p - 6, p - 6); }
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(i * p + 10, j * p + 9, p * 0.34, 5);
  }
  return tex(c, true);
}

export function wallTexture(base = '#f3e2c2', light = '255,240,210', dark = '222,196,160') {
  const S = 512, [c, g] = canvas(S, S), r = new Rng(5);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 60; k++) {
    g.fillStyle = `rgba(${r.next() > 0.5 ? light : dark},.07)`;
    g.save(); g.translate(r.range(0, S), r.range(0, S)); g.rotate(-0.5); g.fillRect(-90, -16, r.range(90, 260), r.range(12, 40)); g.restore();
  }
  return tex(c, true);
}

/** Gạch bông: the floor of every grandparent. */
export function gachTexture() {
  const S = 1024, [c, g] = canvas(S, S), n = 4, p = S / n, r = new Rng(13);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = r.range(-5, 5);
    g.save(); g.translate(i * p + p / 2, j * p + p / 2); g.beginPath(); g.rect(-p / 2, -p / 2, p, p); g.clip();
    g.fillStyle = `rgb(${234 + v},${216 + v},${182 + v})`; g.fillRect(-p / 2, -p / 2, p, p);
    for (let q = 0; q < 4; q++) { g.save(); g.rotate((q * Math.PI) / 2); for (const [R, col] of [[0.4, '#3a8a84'], [0.31, '#ead8b6'], [0.21, '#d98a3a'], [0.1, '#ead8b6']] as const) { g.fillStyle = col; g.beginPath(); g.arc(p / 2, p / 2, R * p, 0, TAU); g.fill(); } g.restore(); }
    for (let q = 0; q < 8; q++) { g.save(); g.rotate((q * Math.PI) / 4); g.fillStyle = q % 2 ? '#c05a3c' : '#3a8a84'; g.beginPath(); g.moveTo(0, 0); g.lineTo(p * 0.06, -p * 0.13); g.lineTo(0, -p * (q % 2 ? 0.24 : 0.32)); g.lineTo(-p * 0.06, -p * 0.13); g.fill(); g.restore(); }
    g.fillStyle = '#f0c04a'; g.beginPath(); g.arc(0, 0, p * 0.05, 0, TAU); g.fill();
    g.fillStyle = 'rgba(236,216,182,.42)'; g.fillRect(-p / 2, -p / 2, p, p); g.strokeStyle = 'rgba(130,96,66,.6)'; g.lineWidth = 5; g.strokeRect(-p / 2, -p / 2, p, p); g.restore();
  }
  return tex(c, true);
}

export function caroTexture() {
  const S = 1024, [c, g] = canvas(S, S), n = 8, p = S / n, r = new Rng(17);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = r.range(-6, 6), d = (i + j) % 2;
    g.fillStyle = d ? `rgb(${112 + v},${100 + v},${150 + v})` : `rgb(${196 + v},${188 + v},${220 + v})`; g.fillRect(i * p, j * p, p, p);
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(i * p + 8, j * p + 8, p * 0.5, 5);
    g.strokeStyle = 'rgba(40,30,70,.6)'; g.lineWidth = 3; g.strokeRect(i * p, j * p, p, p);
  }
  return tex(c, true);
}

export function xamTexture() {
  const S = 1024, [c, g] = canvas(S, S), r = new Rng(23);
  g.fillStyle = '#b9b6a4'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 90; k++) { g.fillStyle = r.next() > 0.5 ? 'rgba(224,222,204,.12)' : 'rgba(110,108,96,.12)'; g.beginPath(); g.ellipse(r.range(0, S), r.range(0, S), r.range(30, 150), r.range(20, 80), r.range(0, 3), 0, TAU); g.fill(); }
  for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(70,64,58,.75)'; g.lineWidth = r.range(2, 4); let x = r.range(60, S - 60), y = r.range(60, S - 60), a = r.range(0, TAU); g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { a += r.range(-0.7, 0.7); x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(90,84,76,.6)'; g.lineWidth = 6; g.strokeRect(0, 0, S, S);
  return tex(c, true);
}

export function rugTexture() {
  const [c, g] = canvas(1024, 720);
  g.fillStyle = '#a93a36'; g.fillRect(0, 0, 1024, 720);
  g.strokeStyle = '#f0c987'; g.lineWidth = 14; g.strokeRect(34, 34, 956, 652); g.lineWidth = 5; g.strokeRect(62, 62, 900, 596);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const x = 124 + i * 97, y = 116 + j * 98;
    g.save(); g.translate(x, y); g.rotate(Math.PI / 4);
    g.fillStyle = (i + j) % 2 ? '#e7a85c' : '#7d2430'; g.fillRect(-25, -25, 50, 50); g.fillStyle = (i + j) % 2 ? '#7d2430' : '#f0c987'; g.fillRect(-10, -10, 20, 20); g.restore();
  }
  return tex(c);
}

/* ------------------------------------------------------------------ manga lettering */

export interface SfxStyle { fill?: string; edge?: string; ink?: string; skew?: number; jitter?: number }
const sfxCache = new Map<string, { tex: THREE.Texture; aspect: number }>();

export function sfxTexture(s: string, o: SfxStyle = {}) {
  const key = s + JSON.stringify(o);
  const hit = sfxCache.get(key);
  if (hit) return hit;
  const { fill = '#ffffff', edge = '#ffffff', ink = INK, skew = -0.16, jitter = 1 } = o;
  const px = 230, H = 440, [, m] = canvas(8, 8), r = new Rng(s.length * 97 + s.charCodeAt(0));
  m.font = `${px}px ${DISPLAY}`;
  const L = [...s].map((ch, i) => ({ ch, w: m.measureText(ch).width * 0.95, k: 1 + (i % 2 ? -0.07 : 0.09) * jitter, a: r.range(-0.1, 0.1) * jitter, dy: r.range(-15, 15) * jitter }));
  const W = Math.ceil(L.reduce((q, l) => q + l.w * l.k, 0) + 190);
  const [c, g] = canvas(W, H);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${px}px ${DISPLAY}`; g.lineJoin = 'round';
  const each = (f: (ch: string) => void) => {
    let x = 95;
    for (const l of L) {
      g.save(); g.transform(1, 0, skew, 1, 0, 0); g.translate(x + (l.w * l.k) / 2 - skew * 310, 318 + l.dy); g.rotate(l.a); g.scale(l.k, l.k * 1.12);
      f(l.ch); g.restore(); x += l.w * l.k;
    }
  };
  if (edge !== fill) each((ch) => { g.strokeStyle = edge; g.lineWidth = 62; g.strokeText(ch, 0, 0); });
  each((ch) => { g.strokeStyle = ink; g.lineWidth = 38; g.strokeText(ch, 0, 0); });
  each((ch) => { g.fillStyle = ink; g.fillText(ch, 9, 11); g.fillStyle = fill; g.fillText(ch, 0, 0); });
  const e = { tex: tex(c), aspect: W / H };
  sfxCache.set(key, e);
  return e;
}

export async function loadFonts() {
  const probe = 'MẸ ĐẾN KÉT SÁNG RÚT XOẸT ẠẢẤẦẨẪẬẮẰẲẴẶỀỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰ';
  await Promise.all([
    document.fonts.load(`40px ${DISPLAY}`, probe),
    document.fonts.load('500 16px "Be Vietnam Pro"', probe),
    document.fonts.load('800 16px "Be Vietnam Pro"', probe),
  ]).catch(() => undefined);
}
