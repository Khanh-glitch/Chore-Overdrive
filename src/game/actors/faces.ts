import * as THREE from 'three';

/**
 * Vector-drawn anime faces. UV space matches the Blender head: x centred on the nose, y = 0 crown .. 1 chin.
 * Alpha channel doubles as an "eye glow" key (alpha 0 = stays lit when the actor is a silhouette).
 */
export type HeroFace = 'calm' | 'fierce' | 'shout' | 'grin' | 'shock' | 'blink' | 'cry' | 'focus' | 'dizzy';
export type MomFace = 'stern' | 'glow' | 'rage' | 'smile' | 'suspicious';

type C2 = CanvasRenderingContext2D;
const INK = '#140d1c';

interface Eye { open: number; slant: number; iris: [string, string, string]; irisR: number; look?: [number, number]; white?: string; lash?: number; brow: [number, number, number, number, number]; browCol: string; glow?: boolean; shadow?: string }

function mirrorDraw(c: C2, cx: number, cy: number, side: number, rot: number, fn: () => void) {
  c.save();
  c.translate(cx, cy);
  c.scale(side, 1);
  c.rotate(-rot);
  fn();
  c.restore();
}

function lidPath(c: C2, o: number) {
  c.beginPath();
  c.moveTo(-0.078, 0.014);
  c.bezierCurveTo(-0.056, -0.036 * o, 0.016, -0.066 * o, 0.09, -0.016 * o);
  c.bezierCurveTo(0.086, 0.03 * o, 0.05, 0.05 * o, 0.012, 0.052 * o);
  c.bezierCurveTo(-0.03, 0.052 * o, -0.062, 0.036 * o, -0.078, 0.014);
  c.closePath();
}

function eye(c: C2, side: number, e: Eye) {
  const cx = 0.5 + side * 0.172;
  const cy = 0.565;
  const o = e.open;
  if (e.shadow) {
    mirrorDraw(c, cx, cy, side, e.slant, () => {
      c.fillStyle = e.shadow!;
      c.beginPath();
      c.moveTo(-0.085, 0.01);
      c.bezierCurveTo(-0.06, -0.1, 0.05, -0.12, 0.125, -0.05);
      c.bezierCurveTo(0.1, 0.0, 0.05, -0.02, -0.085, 0.01);
      c.fill();
    });
  }
  mirrorDraw(c, cx, cy, side, e.slant, () => {
    lidPath(c, o);
    c.fillStyle = e.white ?? '#fffdfb';
    c.fill();
    c.save();
    c.clip();
    const [lx, ly] = e.look ?? [0, 0];
    const ix = 0.004 + lx * side;
    const iy = -0.002 + ly;
    const r = e.irisR;
    if (r > 0.012) {
      const g = c.createLinearGradient(0, iy - r * 1.25, 0, iy + r * 1.25);
      g.addColorStop(0, e.iris[0]);
      g.addColorStop(0.46, e.iris[1]);
      g.addColorStop(1, e.iris[2]);
      c.fillStyle = INK;
      c.beginPath(); c.ellipse(ix, iy, r * 1.09, r * 1.34, 0, 0, 7); c.fill();
      c.fillStyle = g;
      c.beginPath(); c.ellipse(ix, iy, r * 0.94, r * 1.2, 0, 0, 7); c.fill();
      c.fillStyle = INK;
      c.beginPath(); c.ellipse(ix, iy - r * 0.05, r * 0.4, r * 0.56, 0, 0, 7); c.fill();
      c.strokeStyle = e.iris[2];
      c.lineWidth = r * 0.12;
      c.beginPath(); c.ellipse(ix, iy + r * 0.2, r * 0.6, r * 0.72, 0, 0.5, 2.64); c.stroke();
    } else {
      c.fillStyle = INK;
      c.beginPath(); c.arc(ix, iy, r, 0, 7); c.fill();
    }
    // lid shadow on the eyeball
    c.fillStyle = 'rgba(70,52,120,.34)';
    c.beginPath();
    c.moveTo(-0.09, 0.02);
    c.bezierCurveTo(-0.056, -0.02 * o, 0.016, -0.046 * o, 0.1, 0.002);
    c.lineTo(0.12, -0.12); c.lineTo(-0.12, -0.12);
    c.fill();
    c.restore();
    // upper lash: thick outer, needle-thin inner corner
    const k = e.lash ?? 1;
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(-0.084, 0.02);
    c.bezierCurveTo(-0.056, -0.038 * o, 0.016, -0.067 * o, 0.09, -0.015 * o);
    c.lineTo(0.094 + 0.012 * k, 0.004 * o);
    c.lineTo(0.1 + 0.022 * k, -0.034 * o - 0.006 * k);
    c.bezierCurveTo(0.05, -0.084 * o - 0.01 * k, -0.044, -0.068 * o - 0.006 * k, -0.084, 0.02);
    c.fill();
    // lower lash
    c.strokeStyle = INK;
    c.lineCap = 'round';
    c.lineWidth = 0.0065;
    c.beginPath(); c.moveTo(-0.018, 0.054 * o); c.bezierCurveTo(0.02, 0.058 * o, 0.06, 0.048 * o, 0.082, 0.02 * o); c.stroke();
    // lid crease
    c.lineWidth = 0.0045;
    c.strokeStyle = 'rgba(120,50,60,.8)';
    c.beginPath(); c.moveTo(-0.05, -0.052 * o - 0.012); c.bezierCurveTo(0, -0.09 * o - 0.01, 0.05, -0.086 * o - 0.008, 0.09, -0.056 * o - 0.006); c.stroke();
  });
  if (e.irisR > 0.012 && o > 0.35) {
    // highlights keep one global light direction, so they are not mirrored
    const lx = cx + (e.look?.[0] ?? 0), ly = cy + (e.look?.[1] ?? 0);
    c.fillStyle = '#fff';
    c.beginPath(); c.ellipse(lx - 0.014, ly - 0.02 * o, 0.0125, 0.0145, -0.3, 0, 7); c.fill();
    c.beginPath(); c.arc(lx + 0.017, ly + 0.02, 0.0062, 0, 7); c.fill();
  }
  // brow
  const [ix, iy, ox, oy, w] = e.brow;
  c.save();
  c.translate(cx, cy);
  c.scale(side, 1);
  c.fillStyle = e.browCol;
  c.beginPath();
  c.moveTo(ix, iy + w * 0.5);
  c.quadraticCurveTo((ix + ox) / 2, (iy + oy) / 2 - 0.022 + w * 0.42, ox, oy);
  c.quadraticCurveTo((ix + ox) / 2 - 0.005, (iy + oy) / 2 - 0.026 - w * 0.62, ix - 0.004, iy - w * 0.55);
  c.closePath();
  c.fill();
  c.restore();
}

function line(c: C2, w: number, col: string, pts: number[], quad = true) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  if (quad && pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}

function teethMouth(c: C2, w: number, up: number, down: number, y: number, skew = 0) {
  c.beginPath();
  c.moveTo(0.5 - w, y - up + skew);
  c.quadraticCurveTo(0.5, y - up * 0.1, 0.5 + w * 1.05, y - up * 1.25 - skew);
  c.quadraticCurveTo(0.5 + w * 0.72, y + down, 0.5, y + down);
  c.quadraticCurveTo(0.5 - w * 0.72, y + down, 0.5 - w, y - up + skew);
  c.closePath();
}

function noseAndBase(c: C2, skin: string, blush: string, shade: string, male: boolean) {
  c.fillStyle = skin;
  c.fillRect(0, 0, 1, 1);
  // cast shadow of bangs + headband, painted like a cel layer
  c.fillStyle = shade;
  c.beginPath();
  c.moveTo(-0.05, 0.2); c.lineTo(1.05, 0.2); c.lineTo(1.05, 0.52);
  const z = male ? [0.94, 0.47, 0.88, 0.415, 0.82, 0.47, 0.74, 0.402, 0.66, 0.448, 0.58, 0.398, 0.525, 0.47, 0.47, 0.398, 0.4, 0.44, 0.32, 0.4, 0.24, 0.462, 0.15, 0.41, 0.08, 0.475]
    : [0.95, 0.42, 0.85, 0.345, 0.7, 0.325, 0.5, 0.315, 0.3, 0.325, 0.15, 0.345, 0.05, 0.42];
  for (let i = 0; i < z.length; i += 2) c.lineTo(z[i], z[i + 1]);
  c.lineTo(-0.05, 0.52);
  c.closePath();
  c.fill();
  // nose: one tick + a wedge of shadow, never an outline across the bridge
  c.fillStyle = shade;
  c.beginPath(); c.moveTo(0.504, 0.70); c.lineTo(0.532, 0.728); c.lineTo(0.500, 0.735); c.fill();
  line(c, 0.0062, INK, [0.488, 0.733, 0.5, 0.741, 0.512, 0.735]);
  c.strokeStyle = blush;
  c.lineWidth = 0.007;
  c.lineCap = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = 0.5 + s * (0.2 + i * 0.026);
    c.beginPath(); c.moveTo(x + 0.008, 0.676); c.lineTo(x - 0.008, 0.704); c.stroke();
  }
}

function make(size: number, fn: (c: C2) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  c.scale(size, size);
  fn(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  t.premultiplyAlpha = false;
  t.flipY = false; // glTF UV convention: v = 0 is the first canvas row
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

const AMBER: [string, string, string] = ['#5a1a10', '#d8571a', '#ffc53d'];
const BROW = '#20213f';

export function heroFace(k: HeroFace, size = 1024): THREE.CanvasTexture {
  return make(size, (c) => {
    noseAndBase(c, '#ffd9b6', 'rgba(240,110,100,.55)', '#ef a78c'.replace(' ', ''), true);
    const E = (p: Partial<Eye>): Eye => ({ open: 1, slant: 0.06, iris: AMBER, irisR: 0.039, brow: [-0.076, -0.088, 0.1, -0.118, 0.024], browCol: BROW, ...p });
    const both = (e: Eye) => { eye(c, -1, e); eye(c, 1, e); };
    switch (k) {
      case 'calm':
        both(E({}));
        line(c, 0.0085, INK, [0.455, 0.838, 0.5, 0.848, 0.545, 0.834]);
        break;
      case 'focus':
        both(E({ open: 0.72, slant: 0.12, irisR: 0.036, brow: [-0.082, -0.05, 0.106, -0.098, 0.027] }));
        line(c, 0.0085, INK, [0.45, 0.842, 0.5, 0.836, 0.55, 0.842]);
        break;
      case 'fierce':
        both(E({ open: 0.94, slant: 0.17, irisR: 0.034, brow: [-0.09, -0.044, 0.112, -0.122, 0.031] }));
        teethMouth(c, 0.082, 0.02, 0.036, 0.838, 0.004);
        c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.0095; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
        line(c, 0.005, INK, [0.43, 0.842, 0.5, 0.856, 0.572, 0.834]);
        for (const x of [0.462, 0.5, 0.538]) line(c, 0.004, INK, [x, 0.836, x, 0.868], false);
        line(c, 0.006, 'rgba(150,60,60,.8)', [0.47, 0.5, 0.478, 0.52, 0.474, 0.54]);
        line(c, 0.006, 'rgba(150,60,60,.8)', [0.53, 0.5, 0.522, 0.52, 0.526, 0.54]);
        break;
      case 'grin':
        both(E({ open: 0.86, slant: 0.1, irisR: 0.036, brow: [-0.086, -0.062, 0.108, -0.124, 0.027] }));
        teethMouth(c, 0.094, 0.03, 0.044, 0.836, 0.01);
        c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.0095; c.strokeStyle = INK; c.stroke();
        line(c, 0.0045, INK, [0.415, 0.838, 0.5, 0.866, 0.594, 0.826]);
        break;
      case 'shout':
        both(E({ open: 1.12, slant: 0.17, irisR: 0.031, brow: [-0.092, -0.052, 0.114, -0.138, 0.033] }));
        c.beginPath();
        c.moveTo(0.418, 0.806); c.quadraticCurveTo(0.5, 0.79, 0.588, 0.802);
        c.quadraticCurveTo(0.6, 0.87, 0.548, 0.918); c.quadraticCurveTo(0.5, 0.94, 0.452, 0.918); c.quadraticCurveTo(0.404, 0.87, 0.418, 0.806);
        c.closePath(); c.fillStyle = '#5c1022'; c.fill();
        c.save(); c.clip();
        c.fillStyle = '#ef6a6f'; c.beginPath(); c.ellipse(0.502, 0.925, 0.05, 0.036, 0, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.fillRect(0.4, 0.78, 0.2, 0.042);
        c.beginPath(); c.moveTo(0.432, 0.82); c.lineTo(0.446, 0.842); c.lineTo(0.46, 0.82); c.moveTo(0.544, 0.82); c.lineTo(0.558, 0.842); c.lineTo(0.572, 0.82); c.fill();
        c.restore();
        c.lineWidth = 0.0105; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
        break;
      case 'shock':
        for (const s of [-1, 1]) {
          c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 0.011;
          c.beginPath(); c.ellipse(0.5 + s * 0.17, 0.565, 0.082, 0.082, 0, 0, 7); c.fill(); c.stroke();
          c.fillStyle = INK; c.beginPath(); c.arc(0.5 + s * 0.158, 0.57, 0.011, 0, 7); c.fill();
          line(c, 0.017, BROW, [0.5 + s * 0.09, 0.438, 0.5 + s * 0.17, 0.41, 0.5 + s * 0.255, 0.446]);
        }
        c.beginPath(); c.moveTo(0.436, 0.81); c.lineTo(0.564, 0.81); c.lineTo(0.578, 0.925); c.lineTo(0.422, 0.925); c.closePath();
        c.fillStyle = '#5c1022'; c.fill(); c.lineWidth = 0.011; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
        c.fillStyle = '#fff'; c.fillRect(0.442, 0.815, 0.116, 0.022);
        c.strokeStyle = 'rgba(70,60,140,.7)'; c.lineWidth = 0.006;
        for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(0.24 + i * 0.022, 0.425); c.lineTo(0.24 + i * 0.022, 0.468 + (i % 2) * 0.014); c.stroke(); }
        c.fillStyle = '#9fdcff'; c.strokeStyle = INK; c.lineWidth = 0.006;
        c.beginPath(); c.moveTo(0.79, 0.45); c.bezierCurveTo(0.835, 0.52, 0.825, 0.56, 0.79, 0.56); c.bezierCurveTo(0.755, 0.56, 0.75, 0.52, 0.79, 0.45); c.fill(); c.stroke();
        break;
      case 'blink':
        for (const s of [-1, 1]) {
          line(c, 0.014, INK, [0.5 + s * 0.095, 0.572, 0.5 + s * 0.175, 0.602, 0.5 + s * 0.262, 0.566]);
          line(c, 0.02, BROW, [0.5 + s * 0.1, 0.482, 0.5 + s * 0.18, 0.448, 0.5 + s * 0.27, 0.47]);
        }
        line(c, 0.0085, INK, [0.455, 0.838, 0.5, 0.848, 0.545, 0.834]);
        break;
      case 'cry':
        for (const s of [-1, 1]) {
          c.fillStyle = '#8fd4ff';
          c.beginPath(); c.moveTo(0.5 + s * 0.11, 0.59); c.lineTo(0.5 + s * 0.235, 0.585); c.lineTo(0.5 + s * 0.25, 1); c.lineTo(0.5 + s * 0.13, 1); c.fill();
          c.fillStyle = '#e4f6ff'; c.fillRect(0.5 + s * 0.18 - 0.012, 0.6, 0.024, 0.4);
          line(c, 0.016, INK, [0.5 + s * 0.085, 0.565, 0.5 + s * 0.175, 0.615, 0.5 + s * 0.268, 0.56]);
          line(c, 0.02, BROW, [0.5 + s * 0.09, 0.452, 0.5 + s * 0.18, 0.462, 0.5 + s * 0.27, 0.51]);
        }
        c.beginPath(); c.moveTo(0.42, 0.88); c.bezierCurveTo(0.44, 0.79, 0.56, 0.79, 0.58, 0.88); c.bezierCurveTo(0.55, 0.862, 0.45, 0.862, 0.42, 0.88); c.closePath();
        c.fillStyle = '#5c1022'; c.fill(); c.lineWidth = 0.0095; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
        break;
      case 'dizzy':
        for (const s of [-1, 1]) {
          c.strokeStyle = INK; c.lineWidth = 0.013; c.lineCap = 'round';
          const x = 0.5 + s * 0.172;
          c.beginPath(); c.moveTo(x - 0.05, 0.52); c.lineTo(x + 0.05, 0.61); c.moveTo(x + 0.05, 0.52); c.lineTo(x - 0.05, 0.61); c.stroke();
        }
        line(c, 0.009, INK, [0.43, 0.85, 0.455, 0.835, 0.48, 0.852, 0.505, 0.836, 0.53, 0.852, 0.56, 0.838], false);
        break;
    }
    // plaster on the cheek: shounen protagonist certificate
    c.save();
    c.translate(0.262, 0.742); c.rotate(-0.32);
    c.fillStyle = '#fff3d6'; c.strokeStyle = INK; c.lineWidth = 0.0055;
    c.beginPath(); c.roundRect(-0.058, -0.019, 0.116, 0.038, 0.017); c.fill(); c.stroke();
    c.fillStyle = '#f2cf9a'; c.fillRect(-0.02, -0.016, 0.04, 0.032);
    c.restore();
  });
}

export function momFace(k: MomFace, size = 1024): THREE.CanvasTexture {
  return make(size, (c) => {
    noseAndBase(c, '#ffd3ad', 'rgba(225,80,90,.42)', '#e59a80', false);
    const iris: [string, string, string] = k === 'glow' || k === 'rage' ? ['#6b0010', '#ff1e2d', '#ffb03d'] : ['#2a0d14', '#6b2b22', '#b9653a'];
    const base: Eye = { open: 0.72, slant: 0.2, iris, irisR: 0.029, lash: 1.9, brow: [-0.09, -0.05, 0.118, -0.128, 0.016], browCol: '#2a0f1c', shadow: 'rgba(130,60,170,.62)' };
    const both = (p: Partial<Eye>) => { eye(c, -1, { ...base, ...p }); eye(c, 1, { ...base, ...p }); };
    const lips = (y: number, w: number, curve: number) => {
      c.fillStyle = '#d3203f'; c.strokeStyle = INK; c.lineWidth = 0.007;
      c.beginPath();
      c.moveTo(0.5 - w, y + curve); c.quadraticCurveTo(0.5 - w * 0.4, y - 0.026, 0.5, y - 0.014); c.quadraticCurveTo(0.5 + w * 0.4, y - 0.026, 0.5 + w, y + curve);
      c.quadraticCurveTo(0.5, y + 0.036 - curve * 0.4, 0.5 - w, y + curve); c.fill(); c.stroke();
      line(c, 0.006, INK, [0.5 - w, y + curve, 0.5, y - curve * 0.5 + 0.002, 0.5 + w, y + curve]);
    };
    const wrinkles = () => {
      for (const s of [-1, 1]) line(c, 0.0065, 'rgba(150,60,60,.85)', [0.5 + s * 0.095, 0.755, 0.5 + s * 0.135, 0.79, 0.5 + s * 0.135, 0.845]);
      line(c, 0.0075, 'rgba(120,40,50,.95)', [0.472, 0.486, 0.482, 0.51, 0.476, 0.542]);
      line(c, 0.0075, 'rgba(120,40,50,.95)', [0.528, 0.486, 0.518, 0.51, 0.524, 0.542]);
    };
    if (k === 'smile') {
      for (const s of [-1, 1]) {
        c.fillStyle = 'rgba(130,60,170,.5)'; c.beginPath(); c.ellipse(0.5 + s * 0.175, 0.535, 0.09, 0.04, 0, 0, 7); c.fill();
        line(c, 0.017, INK, [0.5 + s * 0.088, 0.585, 0.5 + s * 0.175, 0.52, 0.5 + s * 0.268, 0.58]);
        line(c, 0.013, '#2a0f1c', [0.5 + s * 0.09, 0.462, 0.5 + s * 0.18, 0.415, 0.5 + s * 0.28, 0.452]);
      }
      lips(0.842, 0.085, -0.02);
      line(c, 0.0065, 'rgba(150,60,60,.7)', [0.39, 0.77, 0.36, 0.8, 0.375, 0.84]);
      line(c, 0.0065, 'rgba(150,60,60,.7)', [0.61, 0.77, 0.64, 0.8, 0.625, 0.84]);
    } else if (k === 'suspicious') {
      both({ open: 0.42, slant: 0.1, irisR: 0.026, brow: [-0.09, -0.052, 0.118, -0.1, 0.016] });
      wrinkles(); lips(0.846, 0.062, 0.012);
    } else if (k === 'rage') {
      both({ open: 1.05, slant: 0.24, irisR: 0.024, white: '#fff2d8', brow: [-0.094, -0.046, 0.124, -0.158, 0.02] });
      wrinkles();
      c.beginPath(); c.moveTo(0.4, 0.8); c.quadraticCurveTo(0.5, 0.768, 0.6, 0.8); c.quadraticCurveTo(0.625, 0.9, 0.56, 0.95); c.quadraticCurveTo(0.5, 0.97, 0.44, 0.95); c.quadraticCurveTo(0.375, 0.9, 0.4, 0.8); c.closePath();
      c.fillStyle = '#4b0a18'; c.fill(); c.save(); c.clip();
      c.fillStyle = '#fff'; c.fillRect(0.38, 0.76, 0.24, 0.05); c.fillRect(0.42, 0.925, 0.16, 0.04);
      c.beginPath(); c.moveTo(0.42, 0.808); c.lineTo(0.436, 0.846); c.lineTo(0.454, 0.808); c.moveTo(0.546, 0.808); c.lineTo(0.564, 0.846); c.lineTo(0.58, 0.808); c.fill();
      c.fillStyle = '#ef6a6f'; c.beginPath(); c.ellipse(0.5, 0.93, 0.05, 0.03, 0, 0, 7); c.fill(); c.restore();
      c.lineWidth = 0.018; c.strokeStyle = '#d3203f'; c.stroke(); c.lineWidth = 0.007; c.strokeStyle = INK; c.stroke();
    } else {
      both({});
      wrinkles(); lips(0.85, 0.07, 0.02);
    }
    // beauty mark
    c.fillStyle = INK; c.beginPath(); c.arc(0.632, 0.822, 0.0095, 0, 7); c.fill();
    if (k === 'glow' || k === 'rage') {
      // punch alpha to 0 exactly where the eyes are: the toon shader keeps those texels burning in silhouette
      const im = c.getImageData(0, 0, size, size);
      const g = document.createElement('canvas'); g.width = g.height = size;
      const q = g.getContext('2d')!; q.scale(size, size); q.fillStyle = '#fff';
      for (const s of [-1, 1]) mirrorDraw(q, 0.5 + s * 0.172, 0.565, s, k === 'rage' ? 0.24 : 0.2, () => { lidPath(q, k === 'rage' ? 1.05 : 0.72); q.fill(); });
      const mk = q.getImageData(0, 0, size, size).data;
      for (let i = 0; i < mk.length; i += 4) if (mk[i + 3] > 100) im.data[i + 3] = 1;
      c.putImageData(im, 0, 0);
    }
  });
}

/** Printed cotton for Mom's "do bo" pyjama set. */
export function floralCloth(): THREE.CanvasTexture {
  const t = make(512, (c) => {
    c.fillStyle = '#7b3fbf'; c.fillRect(0, 0, 1, 1);
    const flower = (x: number, y: number, r: number, col: string, mid: string) => {
      for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        c.save(); c.translate(x + dx, y + dy); c.rotate(x * 9);
        c.fillStyle = col;
        for (let i = 0; i < 5; i++) { c.rotate((Math.PI * 2) / 5); c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.42, r * 0.55, 0, 0, 7); c.fill(); }
        c.fillStyle = mid; c.beginPath(); c.arc(0, 0, r * 0.32, 0, 7); c.fill(); c.restore();
      }
    };
    c.strokeStyle = '#3fae7a'; c.lineWidth = 0.018;
    for (const [x, y, a] of [[0.35, 0.3, 0.6], [0.78, 0.55, 2.4], [0.2, 0.78, 4], [0.6, 0.95, 5]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 0.08, y + Math.sin(a) * 0.02, x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15); c.stroke(); }
    flower(0.24, 0.24, 0.16, '#ff7db0', '#ffe26b'); flower(0.74, 0.7, 0.17, '#ffd34d', '#ff6a3d');
    flower(0.72, 0.2, 0.09, '#fff4ff', '#ffb03d'); flower(0.26, 0.74, 0.1, '#fff4ff', '#ff7db0'); flower(0.02, 0.5, 0.075, '#ff9ed0', '#fff');
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  return t;
}

export function shortsMap(): THREE.CanvasTexture {
  return make(256, (c) => {
    c.fillStyle = '#3a54c4'; c.fillRect(0, 0, 1, 1);
    c.fillStyle = '#fff6e4'; c.fillRect(0.462, 0, 0.026, 1); c.fillRect(0.512, 0, 0.026, 1);
  });
}

/** Apron print: a deadly serious cat above a heart pocket. */
export function apronMap(): THREE.CanvasTexture {
  return make(1024, (c) => {
    c.fillStyle = '#ff6486'; c.fillRect(0, 0, 1, 1);
    // hem lace dots
    c.fillStyle = '#fff1f3';
    for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(0.06 + i * 0.0226, 0.905, 0.0062, 0, 7); c.fill(); }
    c.fillRect(0.05, 0.878, 0.9, 0.006);
    // cat face on the bib
    c.save(); c.translate(0.5, 0.165); c.scale(1.32, 1.02);
    c.fillStyle = '#fff6ea'; c.strokeStyle = '#7a1838'; c.lineWidth = 0.006; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-0.055, -0.012); c.lineTo(-0.05, -0.066); c.lineTo(-0.018, -0.04); c.lineTo(0.018, -0.04); c.lineTo(0.05, -0.066); c.lineTo(0.055, -0.012);
    c.bezierCurveTo(0.064, 0.05, -0.064, 0.05, -0.055, -0.012); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#7a1838';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.04, -0.016); c.lineTo(s * 0.012, -0.006); c.lineTo(s * 0.03, 0.004); c.fill(); }
    c.lineWidth = 0.0045; c.beginPath(); c.moveTo(-0.012, 0.016); c.quadraticCurveTo(-0.006, 0.024, 0, 0.016); c.quadraticCurveTo(0.006, 0.024, 0.012, 0.016); c.stroke();
    c.restore();
    // heart pocket
    c.save(); c.translate(0.5, 0.585);
    c.fillStyle = '#ff8fa6'; c.strokeStyle = '#a82450'; c.lineWidth = 0.007;
    c.beginPath(); c.moveTo(0, 0.075); c.bezierCurveTo(-0.16, -0.02, -0.075, -0.1, 0, -0.04); c.bezierCurveTo(0.075, -0.1, 0.16, -0.02, 0, 0.075); c.closePath(); c.fill(); c.stroke();
    c.setLineDash([0.012, 0.008]); c.strokeStyle = '#fff1f3'; c.lineWidth = 0.004; c.scale(0.84, 0.84); c.stroke();
    c.restore();
  });
}
