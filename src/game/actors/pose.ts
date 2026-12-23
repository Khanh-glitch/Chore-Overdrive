/**
 * Pose language. A pose is a flat list of numbers in character space
 * (+Z forward, +X the character's left, +Y up), so any two poses can be blended with a lerp.
 * Hands and feet are IK targets and the weapon is authored directly, which keeps both
 * gloves welded to the broom through every swing.
 */
export type V3 = [number, number, number];
export interface P {
  hp?: V3; // hips offset (m)
  hr?: V3; // hips rotation, deg: pitch(+ forward) yaw(+ left) roll
  sp?: V3; // spine total rotation
  hd?: V3; // head total rotation
  fl?: [number, number, number, number, number]; // left ankle offset from rest + pitch, yaw
  fr?: [number, number, number, number, number];
  w?: [number, number, number, number, number, number, number]; // weapon grip point, direction to business end, roll
  lh?: [number, number, number, number, number]; // free target in chest space, grip weight, grip offset along weapon
  rh?: [number, number, number, number, number];
  le?: V3; // elbow poles in chest space
  re?: V3;
  cu?: [number, number]; // finger curl
}
export const O = { hp: 0, hr: 3, sp: 6, hd: 9, fl: 12, fr: 17, w: 22, lh: 29, rh: 34, le: 39, re: 42, cu: 45 } as const;
export const N = 47;
export type Pose = Float32Array;

export const BASE: Required<P> = {
  hp: [0, -0.03, 0], hr: [0, 0, 0], sp: [0, 0, 0], hd: [0, 0, 0],
  fl: [0.05, 0, 0.02, 0, 12], fr: [-0.05, 0, -0.03, 0, -14],
  w: [-0.24, 0.86, 0.2, 0.1, 0.92, 0.35, 0], lh: [0.26, -0.5, 0.06, 0, 0.3], rh: [-0.26, -0.46, 0.12, 1, 0],
  le: [0.5, -0.6, -0.6], re: [-0.5, -0.6, -0.6], cu: [0.35, 0.95],
};

export function flat(p: P, base: P = BASE): Pose {
  const o = new Float32Array(N);
  for (const k of Object.keys(O) as (keyof typeof O)[]) o.set((p[k] ?? base[k] ?? BASE[k]) as number[], O[k]);
  return o;
}

export type Ease = 'lin' | 'in' | 'out' | 'io' | 'snap' | 'back' | 'hold';
export const EASE: Record<Ease, (t: number) => number> = {
  lin: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - (1 - t) ** 3,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  snap: (t) => 1 - 2 ** (-11 * t),
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  hold: () => 0,
};

export type Key = [time: number, pose: P, ease?: Ease];
export interface Clip { dur: number; loop?: boolean; keys?: { t: number; p: Pose; e: Ease }[]; fn?: (t: number, out: Pose) => void }

/** Keys inherit everything they do not mention from the previous key, like exposing a hold on an x-sheet. */
export function clip(keys: Key[], loop = false): Clip {
  let acc: P = { ...BASE };
  const ks = keys.map(([t, p, e]) => { acc = { ...acc, ...p }; return { t, p: flat(acc), e: e ?? ('io' as Ease) }; });
  return { dur: ks[ks.length - 1].t, loop, keys: ks };
}

export function sample(c: Clip, t: number, out: Pose) {
  if (c.loop) t %= c.dur; else t = Math.min(t, c.dur);
  if (c.fn) { c.fn(t, out); return; }
  const k = c.keys!;
  let i = 0;
  while (i < k.length - 1 && k[i + 1].t <= t) i++;
  if (i >= k.length - 1) { out.set(k[k.length - 1].p); return; }
  const a = k[i], b = k[i + 1], u = EASE[b.e]((t - a.t) / Math.max(1e-5, b.t - a.t));
  for (let j = 0; j < N; j++) out[j] = a.p[j] + (b.p[j] - a.p[j]) * u;
}

export class Animator {
  cur: Pose = flat({});
  private from: Pose = flat({});
  private tmp: Pose = flat({});
  clip: Clip | null = null;
  t = 0; speed = 1;
  private fade = 0; private fadeT = 0;
  play(c: Clip, fade = 0.08, speed = 1) {
    this.from.set(this.cur);
    this.clip = c; this.t = 0; this.fade = fade; this.fadeT = 0; this.speed = speed;
  }
  /** continuous clips (locomotion) are swapped without restarting */
  loop(c: Clip, fade = 0.12) { if (this.clip !== c) this.play(c, fade); }
  get done() { return !!this.clip && !this.clip.loop && this.t >= this.clip.dur; }
  update(dt: number) {
    if (!this.clip) return;
    this.t += dt * this.speed; this.fadeT += dt;
    sample(this.clip, this.t, this.tmp);
    const u = this.fade > 0 ? Math.min(1, this.fadeT / this.fade) : 1, k = u * u * (3 - 2 * u);
    for (let i = 0; i < N; i++) this.cur[i] = this.from[i] + (this.tmp[i] - this.from[i]) * k;
  }
}
