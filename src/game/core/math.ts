import * as THREE from 'three';

export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const inv = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const smooth = (a: number, b: number, x: number) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
/** Frame-rate independent smoothing. */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dampV = (a: THREE.Vector3, b: THREE.Vector3, k: number, dt: number) => a.lerp(b, 1 - Math.exp(-k * dt));
export const dampAngle = (a: number, b: number, k: number, dt: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-k * dt));
};
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
export const shuffle = <T,>(l: T[]) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export type Ease = (t: number) => number;
export const ease = {
  lin: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  outQ: (t: number) => 1 - Math.pow(1 - t, 5),
  inQ: (t: number) => Math.pow(t, 5),
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2),
  hold: (t: number) => (t < 1 ? 0 : 1),
  elastic: (t: number) => (t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * 2.094) + 1),
} satisfies Record<string, Ease>;
