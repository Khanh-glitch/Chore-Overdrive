export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const inv = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const fract = (x: number) => x - Math.floor(x);
/** Frame-rate independent smoothing. */
export const damp = (a: number, b: number, l: number, dt: number) => lerp(a, b, 1 - Math.exp(-l * dt));

export const wrapAng = (a: number) => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};
export const dampAng = (a: number, b: number, l: number, dt: number) =>
  a + wrapAng(b - a) * (1 - Math.exp(-l * dt));

export type Ease = (t: number) => number;
export const ease = {
  lin: (t: number) => t,
  in2: (t: number) => t * t,
  out2: (t: number) => 1 - (1 - t) * (1 - t),
  io2: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  in3: (t: number) => t * t * t,
  out3: (t: number) => 1 - (1 - t) ** 3,
  io3: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  in5: (t: number) => t ** 5,
  out5: (t: number) => 1 - (1 - t) ** 5,
  outBack: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  outEl: (t: number) =>
    t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1,
  hold: () => 1,
};

export class Rng {
  private s: number;
  constructor(seed = (Math.random() * 1e9) | 0) {
    this.s = seed | 0;
  }
  next() {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) {
    return a + (b - a) * this.next();
  }
  int(a: number, b: number) {
    return Math.floor(this.range(a, b + 1));
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)];
  }
  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

/** 1D smooth value noise in -1..1, used for handheld camera and jitter. */
const h1 = (n: number) => fract(Math.sin(n * 127.1) * 43758.5453) * 2 - 1;
export const noise1 = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(h1(i), h1(i + 1), f * f * (3 - 2 * f));
};

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
