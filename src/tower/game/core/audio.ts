import { clamp, lerp, rand } from './math';
import { Music } from './music';

/** 'Kìa con bướm vàng', every Vietnamese kindergarten's first banger. The broom plays it, one note per item. */
const BUTTERFLY = [523.25, 587.33, 659.25, 523.25, 523.25, 587.33, 659.25, 523.25, 659.25, 698.46, 783.99, 659.25, 698.46, 783.99, 783.99, 880, 783.99, 698.46, 659.25, 523.25, 783.99, 880, 783.99, 698.46, 659.25, 523.25, 523.25, 392, 523.25, 523.25, 392, 523.25];

/**
 * Hyper-Foley. Every sound is synthesised at runtime: filtered noise, modal partials, stick-slip pulses.
 * Three buses: world (can be hushed before an impact), hit (never hushed), send -> room reverb.
 */
interface NoiseOpt { d: number; g: number; f: number[]; q?: number; type?: BiquadFilterType; a?: number; t?: number; brown?: boolean; hit?: boolean; pan?: number; rev?: number; rate?: number }
interface ToneOpt { d: number; g: number; f: number[]; w?: OscillatorType; a?: number; t?: number; hit?: boolean; pan?: number; rev?: number; vib?: [number, number] }

export interface Loop { set(k: number): void; stop(d?: number): void }

export class Foley {
  ctx: AudioContext | null = null;
  volume = 0.85;
  music: Music | null = null;
  private tune = 0;
  private noteT = 0;
  private out!: GainNode;
  private world!: GainNode;
  private hitBus!: GainNode;
  private send!: GainNode;
  private white!: AudioBuffer;
  private brown!: AudioBuffer;
  private last: Record<string, number> = {};
  private ambient = false;

  /** Must be called from a user gesture. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const c = (this.ctx = new C({ latencyHint: 'interactive' }));
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.16;
    this.out = c.createGain(); this.out.gain.value = this.volume;
    this.world = c.createGain(); this.hitBus = c.createGain(); this.send = c.createGain();
    comp.connect(this.out).connect(c.destination);
    this.world.connect(comp); this.hitBus.connect(comp);
    const N = c.sampleRate * 2, mk = () => c.createBuffer(1, N, c.sampleRate);
    this.white = mk(); this.brown = mk();
    const w = this.white.getChannelData(0), b = this.brown.getChannelData(0);
    let l = 0;
    for (let i = 0; i < N; i++) { w[i] = Math.random() * 2 - 1; l = (l + 0.02 * w[i]) / 1.02; b[i] = l * 3.4; }
    const ir = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate);
    for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); let y = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; y = lerp(y, Math.random() * 2 - 1, lerp(0.9, 0.16, k)); d[i] = y * (1 - k) ** 3.2; } }
    const rv = c.createConvolver(); rv.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.55;
    this.send.connect(rv).connect(wet).connect(comp);
    this.ambience();
    this.music = new Music(c);
  }
  setVolume(v: number) { this.volume = v; if (this.ctx) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); }
  suspend(on: boolean) { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }

  private gate(k: string, ms: number) {
    const n = performance.now();
    if (n - (this.last[k] ?? -1e9) < ms) return false;
    this.last[k] = n;
    return true;
  }
  private to(n: AudioNode, o: { hit?: boolean; pan?: number; rev?: number }) {
    const c = this.ctx!;
    let e = n;
    if (o.pan) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); n.connect(p); e = p; }
    e.connect(o.hit ? this.hitBus : this.world);
    if (o.rev) { const g = c.createGain(); g.gain.value = o.rev; e.connect(g).connect(this.send); }
  }
  private ramp(p: AudioParam, f: number[], t: number, d: number) {
    p.setValueAtTime(Math.max(1, f[0]), t);
    for (let i = 1; i < f.length; i++) p.exponentialRampToValueAtTime(Math.max(1, f[i]), t + (d * i) / (f.length - 1));
  }
  private env(t: number, g: number, a: number, d: number) {
    const n = this.ctx!.createGain();
    n.gain.setValueAtTime(0.0001, t);
    n.gain.linearRampToValueAtTime(g, t + a);
    n.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.01));
    return n;
  }
  private n(o: NoiseOpt) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.t ?? 0), s = c.createBufferSource(), f = c.createBiquadFilter();
    s.buffer = o.brown ? this.brown : this.white; s.loop = true; s.playbackRate.value = o.rate ?? 1;
    f.type = o.type ?? 'bandpass'; f.Q.value = o.q ?? 1; this.ramp(f.frequency, o.f, t, o.d);
    const g = this.env(t, o.g, o.a ?? 0.003, o.d);
    s.connect(f).connect(g); this.to(g, o);
    s.start(t, Math.random() * 1.8); s.stop(t + o.d + 0.03);
  }
  private o(o: ToneOpt) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.t ?? 0), s = c.createOscillator();
    s.type = o.w ?? 'sine'; this.ramp(s.frequency, o.f, t, o.d);
    if (o.vib) { const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = o.vib[0]; vg.gain.value = o.vib[1]; v.connect(vg).connect(s.frequency); v.start(t); v.stop(t + o.d + 0.03); }
    const g = this.env(t, o.g, o.a ?? 0.002, o.d);
    s.connect(g); this.to(g, o);
    s.start(t); s.stop(t + o.d + 0.03);
  }
  private modal(base: number, parts: [number, number, number][], g: number, o: { t?: number; hit?: boolean; pan?: number; rev?: number } = {}) {
    for (const [r, a, d] of parts) this.o({ f: [base * r * 1.004, base * r], d, g: g * a, a: 0.0012, ...o });
  }

  /** The held breath before an impact frame. */
  hush(d = 0.3) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, g = this.world.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.0, t, 0.018); g.setTargetAtTime(1, t + d, 0.05); this.music?.duck(d);
  }
  release() { if (this.ctx) { const t = this.ctx.currentTime; this.world.gain.cancelScheduledValues(t); this.world.gain.setTargetAtTime(1, t, 0.01); } }

  /* ---------- everyday foley ---------- */
  step(k = 1) {
    if (!this.gate('step', 90)) return;
    this.n({ d: 0.05, g: 0.16 * k, f: [900, 420], type: 'lowpass' });
    this.n({ d: 0.03, g: 0.12 * k, f: [2600, 1900], q: 2.2, t: 0.035 }); // the slap of a loose sandal
  }
  sweep(i: number) {
    const u = [1, 1.18, 0.8][i];
    this.n({ d: 0.22, g: 0.5, f: [700 * u, 3400 * u, 900 * u], q: 0.8, a: 0.03 });
    this.n({ d: 0.17, g: 0.3, f: [5200, 7800, 4200], q: 1.6, a: 0.02, t: 0.02 });
    for (let k = 0; k < 7; k++) this.n({ d: 0.014, g: 0.2, f: [rand(3500, 7600)], q: 5, t: 0.03 + k * 0.016 + rand(0, 0.008) });
  }
  hit(k = 1) {
    this.n({ d: 0.07, g: 0.6 * k, f: [2600, 700], type: 'lowpass', hit: true });
    this.o({ d: 0.13, g: 0.65 * k, f: [210, 62], hit: true });
    this.n({ d: 0.02, g: 0.4 * k, f: [4200], q: 1.2, hit: true });
  }
  smash() {
    this.o({ d: 0.34, g: 1, f: [160, 38], hit: true, rev: 0.25 });
    this.n({ d: 0.2, g: 0.8, f: [3800, 320], type: 'lowpass', hit: true, rev: 0.25 });
    this.n({ d: 0.3, g: 0.34, f: [900, 260], brown: true, type: 'lowpass', t: 0.02 });
    for (let k = 0; k < 5; k++) this.n({ d: 0.03, g: 0.2, f: [rand(700, 1700)], q: 6, t: 0.04 + k * 0.028 });
  }
  clank() {
    if (!this.gate('clank', 45)) return;
    this.modal(rand(300, 380), [[1, 1, 0.14], [1.72, 0.6, 0.11], [2.61, 0.4, 0.08], [4.2, 0.25, 0.05]], 0.22, { pan: 0.2 });
    this.n({ d: 0.05, g: 0.22, f: [1500, 500], type: 'lowpass' });
  }
  poof(k = 1) { this.n({ d: 0.26, g: 0.7 * k, f: [1300, 210], type: 'lowpass', brown: true, a: 0.008 }); this.n({ d: 0.12, g: 0.16 * k, f: [2400, 900], q: 0.8 }); }
  /** Rubber on clean glass: the sound of victory over grime. */
  squeak(big = false) {
    if (!big && !this.gate('squeak', 70)) return;
    const f = big ? 1500 : rand(1700, 2400), d = big ? 0.3 : 0.13, g = big ? 0.32 : 0.13;
    this.o({ w: 'triangle', d, g, f: [f, f * 1.75, f * 1.42, f * 1.9], a: 0.012, vib: [44, f * 0.035], rev: big ? 0.5 : 0.08, hit: big });
    this.o({ w: 'sine', d: d * 0.9, g: g * 0.6, f: [f * 2.02, f * 3.4, f * 2.8], a: 0.012, vib: [61, f * 0.05], hit: big });
    this.n({ d: d * 0.8, g: g * 0.45, f: [f * 1.5, f * 2.4], q: 9, a: 0.01, hit: big });
  }
  dash() { this.n({ d: 0.36, g: 0.5, f: [380, 2300, 700], q: 0.8, a: 0.02 }); this.o({ w: 'triangle', d: 0.2, g: 0.07, f: [900, 1700, 1300], vib: [36, 60], t: 0.03 }); }
  plate(i = 0, g = 0.2, t = 0) {
    this.modal(rand(1900, 2300) * (1 + (i % 9) * 0.045), [[1, 0.8, 0.2], [1.48, 0.6, 0.16], [2.09, 0.55, 0.24], [2.92, 0.32, 0.12], [4.1, 0.2, 0.08]], g, { pan: rand(-0.4, 0.4), rev: 0.12, t });
    this.n({ d: 0.012, g: g * 0.9, f: [6200], q: 1, t });
  }
  scrub() { if (this.gate('scrub', 60)) { this.n({ d: 0.07, g: 0.26, f: [2200, 4600], q: 1.4, a: 0.012 }); this.bubble(); } }
  bubble() { const f = rand(500, 1300); this.o({ d: 0.05, g: 0.1, f: [f, f * 1.9], t: rand(0, 0.05) }); }
  shatter() {
    this.n({ d: 0.3, g: 0.6, f: [7800, 3000], type: 'highpass', hit: true });
    this.o({ d: 0.1, g: 0.4, f: [320, 120], hit: true });
    for (let k = 0; k < 14; k++) this.plate(k, 0.17, rand(0, 0.32));
  }
  ding() {
    this.modal(1864, [[1, 0.9, 2.2], [2.003, 0.55, 1.7], [3.01, 0.32, 1.1], [4.17, 0.2, 0.7], [5.43, 0.12, 0.4]], 0.34, { hit: true, rev: 0.6 });
    this.n({ d: 0.01, g: 0.4, f: [8200], q: 0.8, hit: true });
  }
  drop() { this.o({ d: 0.09, g: 0.32, f: [620, 1500], rev: 0.8, hit: true }); this.o({ d: 0.05, g: 0.12, f: [1500, 2300], t: 0.06, rev: 0.8, hit: true }); }

  /* ---------- ultimates ---------- */
  click() { this.n({ d: 0.012, g: 0.7, f: [3200], q: 1.4, hit: true }); this.o({ d: 0.03, g: 0.3, f: [900, 300], hit: true }); this.n({ d: 0.016, g: 0.5, f: [2000], q: 2, t: 0.05, hit: true }); }
  thud(k = 1) { this.o({ d: 0.2, g: 0.9 * k, f: [130, 44], hit: true }); this.n({ d: 0.13, g: 0.6 * k, f: [900, 200], type: 'lowpass', brown: true, hit: true, rev: 0.15 }); }
  /** Household vacuum that believes it is a jet engine. */
  vacuum(): Loop {
    const c = this.ctx;
    if (!c) return { set() {}, stop() {} };
    const g = c.createGain(); g.gain.value = 0; g.connect(this.world);
    const rs = c.createGain(); rs.gain.value = 0.25; g.connect(rs).connect(this.send);
    const mk = (w: OscillatorType, v: number) => { const s = c.createOscillator(), q = c.createGain(); s.type = w; q.gain.value = v; s.connect(q).connect(g); s.start(); return s; };
    const a = mk('sawtooth', 0.1), b = mk('sawtooth', 0.09), w = mk('triangle', 0.1), w2 = mk('sine', 0.07);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain(); s.buffer = this.white; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; ng.gain.value = 0.5; s.connect(f).connect(ng).connect(g); s.start();
    const r = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); r.buffer = this.brown; r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 160; rg.gain.value = 1.1; r.connect(rf).connect(rg).connect(g); r.start();
    const all = [a, b, w, w2, s, r];
    const set = (k: number) => {
      const t = c.currentTime, e = k * k;
      g.gain.setTargetAtTime(0.1 + 0.62 * k, t, 0.05);
      a.frequency.setTargetAtTime(48 + 170 * k, t, 0.06); b.frequency.setTargetAtTime(49.6 + 176 * k, t, 0.06);
      w.frequency.setTargetAtTime(420 + 3900 * e, t, 0.06); w2.frequency.setTargetAtTime(630 + 5900 * e, t, 0.06);
      f.frequency.setTargetAtTime(400 + 3600 * e, t, 0.06);
    };
    set(0);
    return { set, stop: (d = 0.06) => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, d); a.frequency.setTargetAtTime(30, t, d); w.frequency.setTargetAtTime(200, t, d); all.forEach((n) => n.stop(t + d * 8)); } };
  }
  wave(): Loop {
    const c = this.ctx;
    if (!c) return { set() {}, stop() {} };
    const g = c.createGain(); g.gain.value = 0; g.connect(this.world);
    const rs = c.createGain(); rs.gain.value = 0.3; g.connect(rs).connect(this.send);
    const mk = (b: AudioBuffer, type: BiquadFilterType, v: number) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), q = c.createGain(); s.buffer = b; s.loop = true; f.type = type; q.gain.value = v; s.connect(f).connect(q).connect(g); s.start(); return [s, f] as const; };
    const [s1, f1] = mk(this.brown, 'lowpass', 1.5), [s2, f2] = mk(this.white, 'bandpass', 0.32);
    f2.Q.value = 0.5;
    const set = (k: number) => { const t = c.currentTime; g.gain.setTargetAtTime(0.1 + 0.75 * k, t, 0.06); f1.frequency.setTargetAtTime(120 + 900 * k, t, 0.06); f2.frequency.setTargetAtTime(500 + 3600 * k * k, t, 0.06); };
    set(0);
    return { set, stop: (d = 0.05) => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, d); s1.stop(t + d * 8); s2.stop(t + d * 8); } };
  }
  /** Wringing a mop: stick-slip cracks + dribble. */
  wring() {
    for (let k = 0; k < 7; k++) { const t = k * 0.026 + rand(0, 0.012); this.n({ d: 0.03, g: 0.55, f: [rand(500, 1500)], q: 5, t, hit: true }); this.o({ w: 'sawtooth', d: 0.024, g: 0.12, f: [rand(80, 140), 60], t, hit: true }); }
    for (let k = 0; k < 6; k++) this.o({ d: 0.05, g: 0.1, f: [rand(500, 900), rand(1200, 2100)], t: 0.1 + k * 0.035 });
    this.n({ d: 0.3, g: 0.34, f: [900, 2600, 700], q: 0.7, t: 0.03, a: 0.05 });
  }
  gloveStretch(d: number) {
    const N = Math.floor(d * 34);
    for (let k = 0; k < N; k++) { const u = k / N; this.o({ w: 'sawtooth', d: 0.02, g: 0.05 + 0.08 * u, f: [lerp(240, 760, u * u), lerp(200, 620, u * u)], t: u * d + rand(0, 0.006), hit: true }); this.n({ d: 0.02, g: 0.12 + 0.12 * u, f: [lerp(800, 2300, u)], q: 7, t: u * d, hit: true }); }
  }
  gloveSnap() {
    this.n({ d: 0.02, g: 1, f: [3000], q: 0.6, hit: true }); this.n({ d: 0.07, g: 0.9, f: [2200, 700], q: 1.1, hit: true, rev: 0.4 });
    this.o({ d: 0.12, g: 0.8, f: [420, 90], hit: true }); this.o({ w: 'triangle', d: 0.16, g: 0.16, f: [900, 240], vib: [38, 90], t: 0.02, hit: true });
  }
  slash(i: number) { this.n({ d: 0.09, g: 0.42, f: [5200 + i * 60, 1500], q: 1.3, hit: true, pan: rand(-0.7, 0.7) }); this.n({ d: 0.03, g: 0.24, f: [8000], q: 0.8, hit: true }); this.plate(i, 0.15); }
  gust() { this.n({ d: 0.7, g: 0.5, f: [200, 1100, 300], q: 0.6, a: 0.2 }); }

  /** The hit itself: crack on the flash frame, sub right behind it. */
  impact(k = 1) {
    this.release();
    this.n({ d: 0.05, g: 1 * k, f: [5200, 1600], q: 0.5, hit: true });
    this.o({ d: 1.1, g: 1.1 * k, f: [140, 30], hit: true, rev: 0.3, a: 0.001 });
    this.o({ w: 'square', d: 0.09, g: 0.3 * k, f: [180, 46], hit: true });
    this.n({ d: 0.9, g: 0.85 * k, f: [4200, 180], type: 'lowpass', brown: true, hit: true, rev: 0.6 });
  }
  boom() { this.n({ d: 1.5, g: 1.1, f: [2400, 90], type: 'lowpass', brown: true, hit: true, rev: 0.7 }); this.o({ d: 1.2, g: 0.8, f: [74, 26], hit: true }); for (let k = 0; k < 9; k++) this.n({ d: 0.05, g: 0.2, f: [rand(400, 1800)], q: 3, t: 0.05 + rand(0, 0.5) }); }

  /* ---------- mother ---------- */
  buzz() { for (let k = 0; k < 2; k++) { this.o({ w: 'square', d: 0.3, g: 0.12, f: [154, 150], t: k * 0.42, a: 0.01, vib: [27, 26] }); this.n({ d: 0.3, g: 0.12, f: [320], q: 3, t: k * 0.42, a: 0.01 }); } }
  message() { this.o({ d: 0.3, g: 0.22, f: [988, 988], rev: 0.2 }); this.o({ d: 0.4, g: 0.22, f: [1319, 1319], t: 0.1, rev: 0.2 }); }
  tick(k: number) { if (this.ctx) { this.n({ d: 0.014, g: 0.1 + 0.3 * k, f: [2600], q: 4 }); this.o({ d: 0.03, g: 0.05 + 0.18 * k, f: [1250, 760] }); } }
  heart(k: number) { this.o({ d: 0.15, g: 0.6 * k, f: [64, 40] }); this.o({ d: 0.18, g: 0.46 * k, f: [56, 36], t: 0.2 }); }
  keys(g = 0.2) { for (let k = 0; k < 9; k++) this.modal(rand(3300, 6400), [[1, 1, 0.09], [1.51, 0.6, 0.07], [2.3, 0.35, 0.04]], g * rand(0.5, 1), { t: rand(0, 0.5), rev: 0.25, pan: 0.5 }); }
  lock() { this.click(); this.o({ d: 0.1, g: 0.6, f: [220, 90], t: 0.16, hit: true }); this.n({ d: 0.05, g: 0.7, f: [1400, 500], q: 1.5, t: 0.16, hit: true, rev: 0.4 }); }
  door() { this.n({ d: 0.18, g: 1, f: [1900, 200], type: 'lowpass', hit: true, rev: 0.7 }); this.o({ d: 0.36, g: 1, f: [120, 36], hit: true, rev: 0.4 }); for (let k = 0; k < 4; k++) this.n({ d: 0.05, g: 0.4, f: [rand(240, 700)], q: 5, t: 0.05 + k * 0.05, hit: true }); }
  momStep(k = 1) { this.o({ d: 0.26, g: 0.9 * k, f: [88, 34], hit: true, rev: 0.5 }); this.n({ d: 0.06, g: 0.34 * k, f: [2300, 1100], q: 1.4, t: 0.05, rev: 0.4 }); }
  glint() { this.modal(3300, [[1, 0.6, 0.6], [1.5, 0.5, 0.5], [2.25, 0.3, 0.3]], 0.24, { hit: true, rev: 0.7 }); }
  scan() { this.o({ w: 'triangle', d: 1.5, g: 0.09, f: [420, 1150, 520], a: 0.2, vib: [7, 16], rev: 0.4 }); }
  alarm() { for (let k = 0; k < 2; k++) this.o({ w: 'square', d: 0.09, g: 0.14, f: [1480, 1480], t: k * 0.13, hit: true }); }
  charge(d: number) { this.o({ w: 'sawtooth', d, g: 0.2, f: [50, 90, 420], a: d * 0.8 }); this.n({ d, g: 0.6, f: [200, 700, 5200], q: 0.7, a: d * 0.85 }); for (let k = 0; k < 12; k++) this.n({ d: 0.03, g: 0.3, f: [rand(2500, 7000)], q: 2, t: d * Math.sqrt(k / 12) }); }
  throwIt() { this.n({ d: 0.6, g: 1, f: [420, 3600, 240], q: 0.9, a: 0.14, hit: true }); for (let k = 0; k < 9; k++) this.n({ d: 0.04, g: 0.4, f: [lerp(700, 2400, k / 9)], q: 2.4, t: 0.06 + k * 0.05, hit: true }); }
  slap() { this.n({ d: 0.03, g: 1.2, f: [2600], q: 0.5, hit: true }); this.n({ d: 0.12, g: 1, f: [1500, 400], q: 0.9, hit: true, rev: 0.6 }); }

  /* ---------- arcade ---------- */
  /** Next note of the song. Simultaneous hits are strummed instead of stacked. */
  sing(fever = false) {
    const c = this.ctx; if (!c) return;
    const now = c.currentTime; this.noteT = Math.max(now, this.noteT); if (this.noteT > now + 0.42) { this.tune++; return; }
    const f = BUTTERFLY[this.tune++ % BUTTERFLY.length] * (fever ? 2 : 1), t = this.noteT - now; this.noteT += 0.062;
    this.modal(f, [[1, 1, 0.34], [3.93, 0.3, 0.09], [9.2, 0.12, 0.035]], 0.17, { t, rev: 0.3 }); this.n({ d: 0.012, g: 0.09, f: [2600], q: 2, t });
  }
  hushTune() { this.tune = 0; }
  coin(k = 0) { if (!this.gate('coin', 34)) return; const f = 1318 * 2 ** (Math.min(k, 14) / 24); this.o({ w: 'square', d: 0.05, g: 0.045, f: [f, f] }); this.o({ w: 'square', d: 0.16, g: 0.045, f: [f * 1.335, f * 1.335], t: 0.045 }); }
  level() { [0, 4, 7, 12, 16].forEach((s, i) => this.modal(523.25 * 2 ** (s / 12), [[1, 0.8, 0.5], [2, 0.4, 0.3], [3, 0.2, 0.2]], 0.16, { t: i * 0.055, rev: 0.4 })); }
  rank(i: number) { const f = 392 * 2 ** (i / 12 * 2); for (const [k, t] of [[1, 0], [1.25, 0.05], [1.5, 0.1]] as const) this.o({ w: 'sawtooth', d: 0.22, g: 0.06 + i * 0.008, f: [f * k, f * k * 1.01], t, rev: 0.3, hit: true }); this.n({ d: 0.16, g: 0.24, f: [2400, 6400], q: 0.8 }); }
  timeUp() { this.o({ w: 'triangle', d: 0.1, g: 0.16, f: [880, 880] }); this.o({ w: 'triangle', d: 0.2, g: 0.16, f: [1318, 1318], t: 0.07, rev: 0.2 }); }
  timeDown() { this.o({ w: 'square', d: 0.12, g: 0.1, f: [330, 300] }); this.o({ w: 'square', d: 0.24, g: 0.1, f: [220, 150], t: 0.1 }); }
  dodge() { this.n({ d: 0.5, g: 0.5, f: [5200, 420], q: 0.7, a: 0.004, hit: true }); this.o({ d: 0.55, g: 0.26, f: [700, 120], hit: true, rev: 0.6 }); this.glint(); }
  parry() { this.modal(740, [[1, 1, 0.5], [1.51, 0.8, 0.45], [2.74, 0.6, 0.3], [4.1, 0.4, 0.16]], 0.4, { hit: true, rev: 0.6 }); this.slap(); this.o({ d: 0.4, g: 0.9, f: [150, 36], hit: true }); }
  pan(k = 1) { this.modal(388, [[1, 1, 0.95], [1.49, 0.75, 0.8], [2.31, 0.5, 0.55], [3.2, 0.3, 0.36], [5.1, 0.18, 0.16]], 0.3 * k, { hit: true, rev: 0.35 }); this.n({ d: 0.03, g: 0.6 * k, f: [3000, 1500], q: 0.8, hit: true }); }
  zap() { if (!this.gate('zap', 60)) return; for (let k = 0; k < 5; k++) { this.o({ w: 'square', d: 0.022, g: 0.12, f: [rand(900, 3200), rand(300, 900)], t: k * 0.022 }); this.n({ d: 0.02, g: 0.3, f: [rand(3000, 7800)], q: 1.4, t: k * 0.02 }); } }
  wings(d: number) { if (!this.gate('wings', 180)) return; this.o({ w: 'sawtooth', d, g: 0.12, f: [118, 172, 128], a: 0.03, vib: [38, 44] }); this.n({ d, g: 0.2, f: [900, 1700, 1000], q: 1.2, a: 0.03 }); }
  whine() { if (!this.gate('whine', 300)) return; this.o({ w: 'sawtooth', d: 0.5, g: 0.05, f: [560, 720, 640], a: 0.08, vib: [9, 34], pan: rand(-0.6, 0.6) }); }
  squish(k = 1) { this.n({ d: 0.09, g: 0.6 * k, f: [1500, 300], type: 'lowpass', hit: true }); this.n({ d: 0.05, g: 0.4 * k, f: [900, 2400], q: 3, t: 0.02, hit: true }); this.o({ d: 0.12, g: 0.4 * k, f: [260, 70], hit: true }); }
  bass(k = 1) { this.o({ d: 0.42, g: 0.9 * k, f: [96, 34], hit: true }); this.o({ w: 'square', d: 0.12, g: 0.12 * k, f: [120, 60], hit: true }); this.n({ d: 0.14, g: 0.3 * k, f: [1200, 240], type: 'lowpass' }); }
  pop() { if (this.gate('pop', 120)) this.o({ d: 0.07, g: 0.13, f: [520, 980] }); }
  phone() { for (let k = 0; k < 2; k++) for (const [f, t] of [[1046, 0], [1318, 0.09], [1568, 0.18], [1318, 0.27]] as const) this.o({ w: 'triangle', d: 0.1, g: 0.2, f: [f, f], t: t + k * 0.5 }); this.buzz(); }
  rooster() { const c = this.ctx; if (!c) return; [[0, 0.14, 520, 640], [0.2, 0.16, 600, 760], [0.4, 0.75, 700, 980]].forEach(([t, d, a, b]) => { this.o({ w: 'sawtooth', d, g: 0.12, f: [a, b, b * 0.82, a * 0.8], t, a: 0.02, vib: [28, 26], rev: 0.35 }); this.o({ w: 'square', d, g: 0.04, f: [a * 2, b * 2, a * 1.6], t, a: 0.02 }); }); }
  drip() { this.drop(); this.n({ d: 0.1, g: 0.2, f: [900, 300], type: 'lowpass', t: 0.05 }); }
  fever() { this.n({ d: 0.7, g: 0.8, f: [200, 6800], q: 0.7, a: 0.4 }); [0, 4, 7, 11, 14].forEach((s, i) => this.o({ w: 'sawtooth', d: 0.9, g: 0.07, f: [261.6 * 2 ** (s / 12), 523.2 * 2 ** (s / 12)], a: 0.05, t: i * 0.03, hit: true, rev: 0.4 })); this.ding(); }
  scratch() { if (this.gate('scratch', 50)) this.n({ d: 0.06, g: 0.2, f: [rand(3200, 5200), 2400], q: 1.6 }); }

  /* ---------- interface ---------- */
  ui() { this.n({ d: 0.035, g: 0.2, f: [3600, 2200], q: 1.6 }); }
  pick() { this.o({ d: 0.12, g: 0.5, f: [240, 80], hit: true }); this.n({ d: 0.05, g: 0.5, f: [2400, 800], q: 1, hit: true }); this.modal(1244, [[1, 0.5, 0.5], [1.5, 0.4, 0.5], [2, 0.3, 0.4]], 0.2, { t: 0.05, rev: 0.3 }); }
  zone() { this.squeak(true); this.modal(932, [[1, 0.6, 0.6], [1.26, 0.6, 0.6], [1.5, 0.6, 0.8], [2, 0.4, 0.9]], 0.16, { t: 0.1, rev: 0.4 }); }
  ready() { this.n({ d: 0.5, g: 0.5, f: [300, 4200], q: 0.8, a: 0.2 }); this.modal(622, [[1, 0.7, 0.5], [1.5, 0.6, 0.5], [2, 0.5, 0.6]], 0.2, { t: 0.18, rev: 0.4 }); }
  meow() {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime, s = c.createOscillator(), f = c.createBiquadFilter(), g = this.env(t, 0.34, 0.06, 0.55);
    s.type = 'sawtooth'; this.ramp(s.frequency, [430, 780, 690, 400], t, 0.52); f.type = 'bandpass'; f.Q.value = 3.4; this.ramp(f.frequency, [800, 2100, 1500, 700], t, 0.52);
    s.connect(f).connect(g); this.to(g, { rev: 0.2 }); s.start(t); s.stop(t + 0.6);
  }

  /** Late afternoon: cicadas, fridge hum, a motorbike somewhere down the alley. No music. */
  private ambience() {
    const c = this.ctx!;
    if (this.ambient) return;
    this.ambient = true;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), am = c.createGain(), l = c.createOscillator(), lg = c.createGain(), sw = c.createOscillator(), sg = c.createGain();
    s.buffer = this.white; s.loop = true; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 7; g.gain.value = 0.028; am.gain.value = 0.5;
    l.frequency.value = 47; lg.gain.value = 0.5; l.connect(lg).connect(am.gain); sw.frequency.value = 0.09; sg.gain.value = 0.016; sw.connect(sg).connect(g.gain);
    s.connect(f).connect(am).connect(g).connect(this.world); s.start(); l.start(); sw.start();
    const h = c.createOscillator(), hg = c.createGain(); h.type = 'triangle'; h.frequency.value = 100; hg.gain.value = 0.007; h.connect(hg).connect(this.world); h.start();
    const bike = () => {
      if (this.ctx?.state === 'running') { const p = rand(-0.7, 0.7); this.o({ w: 'sawtooth', d: 3.4, g: 0.011, f: [58, 92, 64], a: 1.3, pan: p, vib: [23, 6] }); if (Math.random() > 0.5) this.o({ w: 'square', d: 0.16, g: 0.006, f: [470, 470], t: 1.4, pan: p }); }
      window.setTimeout(bike, rand(9000, 17000));
    };
    window.setTimeout(bike, 5000);
  }
}
