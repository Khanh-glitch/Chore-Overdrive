/**
 * Hyper-Foley. Every household sound is synthesised and exaggerated in layers
 * (transient + body + material + air), then routed through one bus that can be cut to
 * absolute silence for 0.1 s right before an Impact Frame.
 */
type Mat = 'metal' | 'paper' | 'plastic' | 'cloth' | 'dust' | 'dish';
interface NoiseO { d: number; t?: BiquadFilterType; f: number; f2?: number; f3?: number; q?: number; g: number; a?: number; at?: number; pan?: number; rev?: number; rate?: number }
interface ToneO { w?: OscillatorType; f: number; f2?: number; f3?: number; d: number; g: number; a?: number; at?: number; pan?: number; rev?: number; fm?: [number, number] }

export class Sfx {
  ctx: AudioContext | null = null;
  private master!: GainNode; private fx!: GainNode; private mus!: GainNode; private rev!: GainNode;
  private nb!: AudioBuffer; private last: Record<string, number> = {};
  music: Music | null = null; muted = false; musicVol = 1; sfxVol = 1;
  private loops: Record<string, { stop: () => void; set: (v: number) => void }> = {};

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.85;
      const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.002; cp.release.value = 0.12;
      this.fx = c.createGain(); this.fx.gain.value = this.sfxVol; this.mus = c.createGain(); this.mus.gain.value = 0.42 * this.musicVol; this.rev = c.createGain(); this.rev.gain.value = 0.5;
      const n = c.sampleRate * 2; this.nb = c.createBuffer(1, n, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const cv = c.createConvolver(), il = Math.round(c.sampleRate * 1.3), ib = c.createBuffer(2, il, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const b = ib.getChannelData(ch); for (let i = 0; i < il; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / il) ** 3.4; } cv.buffer = ib;
      this.rev.connect(cv).connect(this.fx); this.fx.connect(this.master); this.mus.connect(this.master); this.master.connect(cp).connect(c.destination);
      this.music = new Music(c, this.mus, this.nb);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }
  setMuted(m: boolean) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.02); }

  /** hard cut to nothing: the breath before the hit */
  silence(sec = 0.1) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    for (const [g, v] of [[this.fx.gain, this.sfxVol], [this.mus.gain, 0.42 * this.musicVol]] as const) { g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.setValueAtTime(v, t + sec); }
  }
  duck(to = 0.12, hold = 0.12, back = 0.35) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.mus.gain; g.cancelScheduledValues(t); g.setValueAtTime(to, t); g.setValueAtTime(to, t + hold); g.linearRampToValueAtTime(0.42 * this.musicVol, t + hold + back); }
  setVolume(music: number, sfx: number) { this.musicVol = music; this.sfxVol = sfx; if (!this.ctx) return; const t = this.ctx.currentTime; this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(0.42 * music, t, 0.03); this.fx.gain.cancelScheduledValues(t); this.fx.gain.setTargetAtTime(sfx, t, 0.03); }

  private out(n: AudioNode, pan = 0, rev = 0) { const c = this.ctx!, p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); p.connect(this.fx); if (rev > 0) { const r = c.createGain(); r.gain.value = rev; p.connect(r).connect(this.rev); } }
  private noise(o: NoiseO) {
    const c = this.ctx!, t = c.currentTime + (o.at ?? 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; s.loop = true; s.playbackRate.value = o.rate ?? 1; f.type = o.t ?? 'bandpass'; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d * (o.f3 ? 0.45 : 1)); if (o.f3) f.frequency.exponentialRampToValueAtTime(o.f3, t + o.d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.g, t + (o.a ?? 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    s.connect(f).connect(g); this.out(g, o.pan, o.rev); s.start(t, Math.random() * 1.5); s.stop(t + o.d + 0.03);
  }
  private tone(o: ToneO) {
    const c = this.ctx!, t = c.currentTime + (o.at ?? 0), s = c.createOscillator(), g = c.createGain(); s.type = o.w ?? 'sine'; s.frequency.setValueAtTime(o.f, t);
    if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + o.d * (o.f3 ? 0.4 : 1)); if (o.f3) s.frequency.exponentialRampToValueAtTime(o.f3, t + o.d);
    if (o.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = o.fm[0]; mg.gain.value = o.fm[1]; m.connect(mg).connect(s.frequency); m.start(t); m.stop(t + o.d); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.g, t + (o.a ?? 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.d); s.connect(g); this.out(g, o.pan, o.rev); s.start(t); s.stop(t + o.d + 0.03);
  }
  private modal(fs: number[], g: number, d: number, o: { at?: number; pan?: number; rev?: number } = {}) { fs.forEach((f, i) => this.tone({ f, d: d / (1 + i * 0.55), g: g / (1 + i * 0.8), at: o.at, pan: o.pan, rev: o.rev })); }
  private crackle(n: number, d: number, f: number, g: number, at = 0, pan = 0) { for (let i = 0; i < n; i++) this.noise({ d: 0.012 + Math.random() * 0.02, f: f * (0.7 + Math.random() * 0.9), q: 4, g: g * (0.4 + Math.random()), at: at + Math.random() * d, pan: pan + (Math.random() - 0.5) * 0.6 }); }
  /** true if `k` was allowed (rate limiter) */
  private ok(k: string, gap: number) { const t = this.ctx?.currentTime ?? 0; if (!this.ctx || t - (this.last[k] ?? -9) < gap) return false; this.last[k] = t; return true; }

  swish(heavy = 0, pan = 0) { if (!this.ctx) return; this.noise({ d: 0.17 + heavy * 0.1, f: 420, f2: 2900 - heavy * 900, f3: 700, q: 1.3, g: 0.5 + heavy * 0.3, a: 0.045, pan }); this.crackle(9 + heavy * 6, 0.13, 3600, 0.22, 0.02, pan); }
  hit(m: Mat, n = 1, pan = 0) {
    if (!this.ok('hit' + m, 0.028)) return; const p = Math.min(1, n / 7), r = 0.9 + Math.random() * 0.2;
    this.tone({ f: 190 * r, f2: 48, d: 0.13 + p * 0.09, g: 0.75 + p * 0.35, pan }); this.noise({ d: 0.045, t: 'highpass', f: 1800, g: 0.55 + p * 0.3, pan }); this.noise({ d: 0.11, f: 950 * r, q: 0.8, g: 0.6, pan });
    if (m === 'metal') this.modal([1720 * r, 2790 * r, 4310 * r, 5480 * r], 0.26, 0.34, { pan, rev: 0.25 });
    if (m === 'paper') { this.noise({ d: 0.12, f: 5200 * r, q: 1.6, g: 0.42, pan }); this.crackle(6, 0.12, 5000, 0.3, 0.01, pan); }
    if (m === 'plastic') { this.crackle(9, 0.1, 2300, 0.45, 0, pan); this.tone({ w: 'triangle', f: 620 * r, f2: 300, d: 0.07, g: 0.25, pan }); }
    if (m === 'cloth') this.noise({ d: 0.16, t: 'lowpass', f: 900, f2: 200, g: 0.7, pan });
    if (m === 'dust') this.noise({ d: 0.2, t: 'lowpass', f: 1500, f2: 260, g: 0.65, pan });
    if (m === 'dish') this.modal([2350 * r, 3720 * r, 6100 * r], 0.2, 0.22, { pan, rev: 0.3 });
  }
  poof(pan = 0) { if (!this.ok('poof', 0.035)) return; this.noise({ d: 0.17, t: 'lowpass', f: 1300, f2: 240, g: 0.26, a: 0.012, pan }); this.tone({ f: 900 + Math.random() * 500, f2: 1900, d: 0.06, g: 0.06, at: 0.02, pan }); }
  slam() { if (!this.ctx) return; this.tone({ f: 120, f2: 27, d: 0.55, g: 1.25 }); this.tone({ w: 'triangle', f: 72, f2: 40, d: 0.4, g: 0.6 }); this.noise({ d: 0.3, t: 'lowpass', f: 3200, f2: 160, g: 0.95, rev: 0.35 }); this.noise({ d: 0.05, t: 'highpass', f: 2500, g: 0.7 }); this.crackle(14, 0.35, 1300, 0.35, 0.03); }
  boom() { if (!this.ctx) return; this.duck(0.05, 0.25, 0.7); this.tone({ f: 95, f2: 20, d: 1.3, g: 1.5 }); this.noise({ d: 1.1, t: 'lowpass', f: 5200, f2: 90, g: 1.1, rev: 0.6 }); this.noise({ d: 0.09, t: 'highpass', f: 1600, g: 0.95 }); this.tone({ w: 'sawtooth', f: 60, f2: 28, d: 0.5, g: 0.35 }); }
  dash() { if (!this.ctx) return; this.noise({ d: 0.2, f: 700, f2: 3400, f3: 900, q: 1.1, g: 0.5, a: 0.02 }); this.noise({ d: 0.03, f: 1500, q: 2, g: 0.7 }); this.tone({ f: 240, f2: 90, d: 0.07, g: 0.3 }); }
  step(k = 0) { if (!this.ctx) return; this.noise({ d: 0.028, f: 1250 + k * 260, q: 2.2, g: 0.13 }); this.noise({ d: 0.024, f: 2300, q: 2, g: 0.075, at: 0.045 }); }
  mop() { if (!this.ctx) return; this.noise({ d: 0.42, t: 'lowpass', f: 700, f2: 2600, f3: 500, g: 0.5, a: 0.03 }); this.crackle(12, 0.36, 1100, 0.3); this.noise({ d: 0.3, f: 1900, q: 5, g: 0.18, a: 0.08 }); }
  /** KÍT! – rubber on a spotless floor */
  squeak(big = false) { if (!this.ok('sq', 0.09)) return; const r = 0.95 + Math.random() * 0.14; this.tone({ w: 'triangle', f: 1750 * r, f2: 3150 * r, f3: 2500 * r, d: big ? 0.42 : 0.15, g: big ? 0.42 : 0.2, a: 0.012, fm: [41, 210], rev: big ? 0.5 : 0.15 }); this.tone({ f: 3500 * r, f2: 6100 * r, d: big ? 0.3 : 0.1, g: 0.09, fm: [58, 380] }); }
  splash(big = 0) { if (!this.ctx) return; this.noise({ d: 0.45 + big * 0.8, t: 'lowpass', f: 3800, f2: 380, g: 0.7 + big * 0.4, rev: 0.3 }); this.crackle(16 + big * 20, 0.4 + big * 0.5, 1500, 0.3, 0.03); for (let i = 0; i < 6; i++) this.tone({ f: 380 + Math.random() * 700, f2: 1100 + Math.random() * 900, d: 0.05, g: 0.09, at: 0.05 + Math.random() * 0.35 }); }
  bubble() { if (!this.ok('bub', 0.05)) return; const f = 500 + Math.random() * 900; this.tone({ f, f2: f * 2.1, d: 0.055, g: 0.13, pan: Math.random() - 0.5 }); }
  /** rac rac – wringing a soaked rag */
  wring() { if (!this.ctx) return; for (let k = 0; k < 3; k++) { this.crackle(12, 0.13, 720, 0.85, k * 0.16); this.tone({ w: 'sawtooth', f: 130 + k * 26, f2: 190 + k * 40, d: 0.13, g: 0.13, at: k * 0.16, fm: [33, 60] }); } this.noise({ d: 0.5, t: 'lowpass', f: 2600, f2: 600, g: 0.35, at: 0.42 }); }
  /** PHAT! – rubber glove snap */
  glove() { if (!this.ctx) return; this.noise({ d: 0.02, t: 'highpass', f: 1700, g: 1.2, rev: 0.4 }); this.tone({ w: 'triangle', f: 1300, f2: 130, d: 0.065, g: 0.95, rev: 0.35 }); this.noise({ d: 0.09, f: 1100, q: 1.6, g: 0.7, at: 0.012 }); this.tone({ f: 260, f2: 90, d: 0.12, g: 0.5, at: 0.01 }); }
  stretch(d: number) { if (!this.ctx) return; this.tone({ w: 'sawtooth', f: 90, f2: 330, d, g: 0.13, a: d * 0.5, fm: [27, 34] }); this.noise({ d, f: 700, f2: 1900, q: 7, g: 0.22, a: d * 0.6 }); }
  clink(i = 0, pan = 0) { if (!this.ctx) return; const f = 2050 * 2 ** (((i * 2) % 12) / 12) * (0.985 + Math.random() * 0.03); this.modal([f, f * 1.61, f * 2.72], 0.2, 0.19, { pan, rev: 0.2 }); this.noise({ d: 0.012, t: 'highpass', f: 4000, g: 0.25, pan }); }
  ding() { if (!this.ctx) return; this.modal([2093, 4186, 5636, 8790], 0.5, 1.9, { rev: 0.7 }); this.modal([2100, 6270], 0.18, 1.4, { at: 0.004, pan: 0.3 }); this.noise({ d: 0.01, t: 'highpass', f: 5000, g: 0.4 }); }
  slice(i = 0) { if (!this.ctx) return; const pan = i % 2 ? 0.5 : -0.5; this.noise({ d: 0.15, t: 'highpass', f: 2200, f2: 8800, g: 0.45, a: 0.004, pan, rev: 0.25 }); this.modal([3150 + (i % 5) * 310, 5210], 0.12, 0.16, { pan }); }
  hurt() { if (!this.ctx) return; this.noise({ d: 0.13, f: 1900, f2: 3200, q: 1.3, g: 0.3, a: 0.07 }); this.noise({ d: 0.24, f: 2600, f2: 700, q: 0.8, g: 0.85, at: 0.14 }); this.tone({ w: 'square', f: 520, f2: 170, d: 0.17, g: 0.2, at: 0.14 }); }
  thud(pan = 0) { if (!this.ok('thud', 0.05)) return; this.tone({ f: 130, f2: 50, d: 0.11, g: 0.4, pan }); this.noise({ d: 0.05, t: 'lowpass', f: 900, g: 0.3, pan }); }
  ui(k: 'move' | 'ok' | 'pick' | 'no' = 'move') { if (!this.ctx) return; if (k === 'move') this.noise({ d: 0.03, f: 2600, q: 3, g: 0.22 }); if (k === 'ok') { this.modal([880, 1760], 0.2, 0.16); this.noise({ d: 0.05, f: 1400, g: 0.4 }); } if (k === 'pick') { [587, 784, 988, 1175].forEach((f, i) => this.modal([f, f * 2], 0.2, 0.3, { at: i * 0.055, rev: 0.4 })); this.slamLite(); } if (k === 'no') this.tone({ w: 'square', f: 170, f2: 120, d: 0.12, g: 0.18 }); }
  private slamLite() { this.tone({ f: 140, f2: 45, d: 0.25, g: 0.7 }); this.noise({ d: 0.12, f: 1100, g: 0.5 }); }
  buzz() { if (!this.ctx) return; for (let k = 0; k < 2; k++) this.tone({ w: 'square', f: 158, d: 0.26, g: 0.17, at: k * 0.34, a: 0.01, fm: [34, 60] }); this.modal([1318, 2637], 0.2, 0.5, { at: 0.02 }); }
  tick(hi = false) { if (!this.ctx) return; this.noise({ d: 0.02, f: hi ? 4200 : 2900, q: 7, g: 0.8 }); this.tone({ w: 'triangle', f: hi ? 1650 : 1150, d: 0.045, g: 0.24 }); }
  keys() { if (!this.ctx) return; for (let i = 0; i < 9; i++) this.modal([3900 + Math.random() * 2600, 7100 + Math.random() * 900], 0.12, 0.1, { at: i * 0.055 + Math.random() * 0.03, rev: 0.3 }); }
  lock() { if (!this.ctx) return; for (const at of [0, 0.13]) { this.noise({ d: 0.03, f: 1500, q: 3, g: 1, at, rev: 0.4 }); this.tone({ f: 210, f2: 95, d: 0.06, g: 0.6, at }); } }
  door() { if (!this.ctx) return; this.boom(); this.noise({ d: 0.09, f: 420, g: 1.2 }); this.modal([310, 512, 790], 0.4, 0.35, { rev: 0.5 }); this.noise({ d: 1.8, f: 500, f2: 1500, f3: 380, q: 0.7, g: 0.32, a: 0.35, at: 0.1 }); }
  slap(at = 0, g = 1) { if (!this.ctx) return; this.noise({ d: 0.035, f: 1400, q: 1.5, g: 0.55 * g, at, rev: 0.45 }); this.tone({ f: 190, f2: 75, d: 0.07, g: 0.35 * g, at }); this.noise({ d: 0.02, f: 2500, q: 2, g: 0.25 * g, at: at + 0.07 }); }
  whistle(d = 1) { if (!this.ctx) return; this.tone({ f: 2700, f2: 620, d, g: 0.2, a: 0.03, fm: [16, 60] }); this.noise({ d, f: 1500, f2: 420, q: 2.5, g: 0.5, a: 0.1 }); }
  smack() { if (!this.ctx) return; this.duck(0, 0.6, 1); this.noise({ d: 0.03, t: 'highpass', f: 900, g: 1.7, rev: 0.8 }); this.noise({ d: 0.2, f: 1500, f2: 420, q: 0.7, g: 1.3 }); this.boom(); }
  rise(d = 1.2) { if (!this.ctx) return; this.noise({ d, f: 240, f2: 5200, q: 1.7, g: 0.6, a: d * 0.92 }); this.tone({ w: 'sawtooth', f: 60, f2: 420, d, g: 0.14, a: d * 0.9 }); }
  choir(d = 1.8) { if (!this.ctx) return; for (const f of [293.7, 440, 587.3, 740]) this.tone({ w: 'triangle', f, f2: f * 1.003, d, g: 0.11, a: 0.25, rev: 0.7 }); }

  /* ---------------- the new cast ---------------- */
  meow() { if (!this.ctx) return; this.tone({ w: 'sawtooth', f: 520, f2: 930, f3: 430, d: 0.55, g: 0.16, a: 0.08, fm: [7, 18], rev: 0.3 }); this.tone({ w: 'triangle', f: 1040, f2: 1860, f3: 860, d: 0.5, g: 0.07, a: 0.08 }); }
  fart() { if (!this.ok('fart', 0.4)) return; this.tone({ w: 'sawtooth', f: 120, f2: 70, d: 0.42, g: 0.2, fm: [38, 45] }); this.noise({ d: 0.3, t: 'lowpass', f: 600, f2: 180, g: 0.3 }); }
  beep() { if (!this.ok('beep', 0.7)) return; this.tone({ w: 'square', f: 1480, d: 0.05, g: 0.04 }); this.tone({ w: 'square', f: 1960, d: 0.05, g: 0.04, at: 0.07 }); }
  spray() { if (!this.ctx) return; this.noise({ d: 0.55, t: 'highpass', f: 3200, f2: 6000, g: 0.34, a: 0.03 }); }
  smash() { if (!this.ok('smash', 0.06)) return; this.modal([2600, 3900, 5200], 0.16, 0.2, { rev: 0.3 }); this.crackle(12, 0.14, 4200, 0.3); this.noise({ d: 0.08, t: 'highpass', f: 2500, g: 0.5 }); }
  coin(i = 0) { if (!this.ok('coin', 0.04)) return; const f = 988 * 2 ** ((i % 8) / 12); this.tone({ w: 'square', f, d: 0.06, g: 0.07 }); this.tone({ w: 'square', f: f * 1.5, d: 0.22, g: 0.08, at: 0.06, rev: 0.2 }); }
  gulp() { if (!this.ctx) return; this.tone({ f: 300, f2: 620, d: 0.09, g: 0.3 }); this.tone({ f: 260, f2: 700, d: 0.1, g: 0.25, at: 0.11 }); }
  levelup() { if (!this.ctx) return; [523, 659, 784, 1046, 1318].forEach((f, i) => this.modal([f, f * 2], 0.16, 0.4, { at: i * 0.07, rev: 0.5 })); this.noise({ d: 0.4, f: 3000, f2: 8000, q: 2, g: 0.2, a: 0.3 }); }
  perfect() { if (!this.ctx) return; this.duck(0.1, 0.25, 0.4); this.tone({ f: 1800, f2: 220, d: 0.55, g: 0.22, rev: 0.7 }); this.modal([3136, 4699], 0.14, 0.7, { rev: 0.8 }); this.noise({ d: 0.35, f: 5000, f2: 600, q: 3, g: 0.35 }); }
  drum(i = 1) { if (!this.ctx) return; this.duck(0.02, 0.5, 0.6); this.tone({ f: 110 + i * 10, f2: 32, d: 0.9, g: 1.4, rev: 0.4 }); this.noise({ d: 0.25, t: 'lowpass', f: 1800, f2: 200, g: 0.8, rev: 0.6 }); this.tone({ w: 'sawtooth', f: 55 + i * 7, d: 0.7, g: 0.2, fm: [6, 8] }); }
  motorbike(d = 2) { if (!this.ctx) return; this.tone({ w: 'sawtooth', f: 62, f2: 120, f3: 70, d, g: 0.24, a: 0.2, fm: [31, 24] }); this.tone({ w: 'square', f: 31, f2: 60, f3: 35, d, g: 0.12, a: 0.2 }); this.noise({ d, t: 'lowpass', f: 700, f2: 1300, g: 0.22, a: 0.3 }); }
  horn() { if (!this.ctx) return; for (const at of [0, 0.22]) { this.tone({ w: 'square', f: 622, d: 0.16, g: 0.12, at }); this.tone({ w: 'square', f: 784, d: 0.16, g: 0.1, at }); } }
  sms() { if (!this.ctx) return; this.modal([1568, 2350], 0.2, 0.3, { rev: 0.3 }); this.modal([2093, 3140], 0.2, 0.45, { at: 0.12, rev: 0.3 }); }
  tada() { if (!this.ctx) return; [392, 523, 659, 784].forEach((f) => this.tone({ w: 'triangle', f, d: 0.9, g: 0.12, a: 0.02, rev: 0.6, at: 0.18 })); this.tone({ w: 'triangle', f: 523, d: 0.14, g: 0.16 }); }
  womp() { if (!this.ctx) return; [[233, 0], [220, 0.34], [207, 0.68]].forEach(([f, at]) => this.tone({ w: 'sawtooth', f, d: 0.32, g: 0.13, at, a: 0.02, fm: [5, 4] })); this.tone({ w: 'sawtooth', f: 196, f2: 140, d: 1, g: 0.16, at: 1.02, fm: [6, 7] }); }
  zap() { if (!this.ok('zap', 0.05)) return; this.noise({ d: 0.12, t: 'highpass', f: 3000, f2: 7000, g: 0.4 }); this.tone({ w: 'sawtooth', f: 1400, f2: 120, d: 0.14, g: 0.16, fm: [90, 600] }); }
  buzzBug() { if (!this.ok('bug', 0.35)) return; this.tone({ w: 'sawtooth', f: 540, f2: 720, f3: 500, d: 0.3, g: 0.05, fm: [44, 60] }); }

  /** jet-engine vacuum: pitch follows v (0..1) */
  jet(on: boolean, v = 0) {
    if (!this.ctx) return; const c = this.ctx;
    if (on && !this.loops.jet) {
      const g = c.createGain(); g.gain.value = 0; const s1 = c.createOscillator(), s2 = c.createOscillator(), n = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain(), ws = c.createWaveShaper(); const cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.6); ws.curve = cv;
      s1.type = 'sawtooth'; s2.type = 'square'; n.buffer = this.nb; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; ng.gain.value = 1.3; const og = c.createGain(); og.gain.value = 0.2; s1.connect(og); s2.connect(og); og.connect(ws); n.connect(f).connect(ng).connect(ws); ws.connect(g); this.out(g, 0, 0.2); s1.start(); s2.start(); n.start();
      const set = (x: number) => { const t = c.currentTime; s1.frequency.setTargetAtTime(48 + x * 330, t, 0.05); s2.frequency.setTargetAtTime(97 + x * 655, t, 0.05); f.frequency.setTargetAtTime(500 + x * 4200, t, 0.06); g.gain.setTargetAtTime(0.08 + x * 0.42, t, 0.05); }; set(v);
      this.loops.jet = { set, stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.03); setTimeout(() => { s1.stop(); s2.stop(); n.stop(); g.disconnect(); }, 250); } };
    } else if (on) this.loops.jet.set(v); else if (this.loops.jet) { this.loops.jet.stop(); delete this.loops.jet; }
  }
  mom(anger = 0.4) { if (!this.ctx) return; const n = 5 + Math.floor(Math.random() * 4); let at = 0; for (let i = 0; i < n; i++) { const f = (250 + anger * 190) * (0.8 + Math.random() * 0.5), d = 0.09 + Math.random() * 0.12; this.tone({ w: 'sawtooth', f, f2: f * (1.25 - anger * 0.1), f3: f * 0.75, d, g: 0.13 + anger * 0.14, at, a: 0.02, fm: [22 + anger * 30, 26 + anger * 60] }); this.noise({ d, f: 1200 + Math.random() * 900, q: 4, g: 0.16, at }); at += d * (1.05 - anger * 0.25); } }
  stopLoops() { this.jet(false); }
}

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
const LEAD: number[][] = [
  [74, 0, 72, 74, 77, 0, 74, 72, 69, 0, 72, 0, 74, 0, 0, 0], [69, 0, 72, 74, 72, 0, 69, 67, 65, 0, 67, 69, 67, 0, 0, 65],
  [70, 0, 74, 77, 79, 0, 77, 74, 77, 0, 74, 72, 70, 0, 72, 74], [72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 0, 0, 73, 0, 76, 0],
  [86, 0, 84, 86, 0, 81, 0, 79, 81, 0, 0, 79, 77, 0, 79, 0], [81, 0, 79, 77, 74, 0, 77, 0, 79, 0, 77, 74, 72, 0, 74, 0],
  [82, 0, 82, 0, 81, 0, 77, 0, 74, 0, 77, 0, 81, 0, 82, 0], [84, 0, 84, 0, 82, 0, 79, 0, 76, 0, 79, 0, 81, 0, 85, 0],
];
const ROOT = [38, 38, 34, 36, 38, 41, 34, 36];

/** 16-step battle loop: plucked zither lead over drums, bass and a palm-muted power chord. */
export class Music {
  private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0; private bufs = new Map<number, AudioBuffer>();
  level = 0; bpm = 150; tr = 0; private bus: GainNode; private gtr: GainNode; private gl: BiquadFilterNode;
  constructor(private c: AudioContext, out: AudioNode, private nb: AudioBuffer) {
    this.bus = c.createGain(); this.bus.connect(out);
    const ws = c.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) cv[i] = Math.tanh((i / 256 - 1) * 9); ws.curve = cv; this.gtr = c.createGain(); this.gl = c.createBiquadFilter(); this.gl.type = 'lowpass'; this.gl.frequency.value = 2700; const g = c.createGain(); g.gain.value = 0.17; this.gtr.connect(ws).connect(this.gl).connect(g).connect(this.bus);
  }
  private pluck(m: number) {
    let b = this.bufs.get(m); if (b) return b; const sr = this.c.sampleRate, f = mtof(m), N = Math.round(sr / f), L = Math.round(sr * 1.1), ring = new Float32Array(N); for (let i = 0; i < N; i++) ring[i] = (Math.random() * 2 - 1) * (i < N * 0.5 ? 1 : 0.5);
    b = this.c.createBuffer(1, L, sr); const d = b.getChannelData(0); for (let i = 0; i < L; i++) { const k = i % N; d[i] = ring[k] * Math.min(1, (L - i) / 2000); ring[k] = (ring[k] * 0.62 + ring[(k + 1) % N] * 0.38) * 0.9962; } this.bufs.set(m, b); return b;
  }
  start(level: number) { this.level = level; if (this.timer) return; this.step = 0; this.next = this.c.currentTime + 0.06; this.bus.gain.cancelScheduledValues(0); this.bus.gain.value = 1; this.timer = setInterval(() => this.tick(), 28); }
  stop(fade = 0.05) { if (!this.timer) return; clearInterval(this.timer); this.timer = null; this.bus.gain.setTargetAtTime(0, this.c.currentTime, fade); }
  private env(t: number, g: number, d: number) { const n = this.c.createGain(); n.gain.setValueAtTime(g, t); n.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(this.bus); return n; }
  private play(m: number, t: number, g: number, bend = false) { const s = this.c.createBufferSource(); s.buffer = this.pluck(m); s.playbackRate.setValueAtTime(bend ? 0.93 : 1, t); if (bend) s.playbackRate.linearRampToValueAtTime(1, t + 0.055); const n = this.env(t, g, 0.9); s.connect(n); s.start(t); s.stop(t + 1); }
  private nz(t: number, f: number, g: number, d: number, type: BiquadFilterType = 'highpass') { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(); s.buffer = this.nb; b.type = type; b.frequency.value = f; const n = this.env(t, g, d); s.connect(b).connect(n); s.start(t, Math.random()); s.stop(t + d + 0.02); }
  private osc(t: number, f: number, f2: number, g: number, d: number, w: OscillatorType = 'sine', to?: AudioNode) { const o = this.c.createOscillator(); o.type = w; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.7); const n = this.c.createGain(); n.gain.setValueAtTime(g, t); n.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(n).connect(to ?? this.bus); o.start(t); o.stop(t + d + 0.02); }
  private tick() {
    const calm = this.level === 0, bpm = calm ? 84 : this.bpm, d = 60 / bpm / 4;
    if (this.next < this.c.currentTime - 0.5) this.next = this.c.currentTime + 0.05;
    while (this.next < this.c.currentTime + 0.13) {
      const t = this.next, i = this.step % 16, bar = Math.floor(this.step / 16) % 8, r = ROOT[bar] + this.tr, n = LEAD[bar][i] ? LEAD[bar][i] + this.tr : 0, sw = calm && i % 2 ? d * 0.22 : 0;
      if (calm) { if (n && (i % 4 === 0 || i % 8 === 3 || i % 8 === 6)) this.play(n - 12, t + sw, 0.5, i % 8 === 0); if (i % 8 === 0) this.osc(t, mtof(r + 12), mtof(r + 12), 0.2, d * 7, 'triangle'); if (i % 8 === 4) this.nz(t, 5200, 0.05, 0.08); if (i === 0) this.osc(t, 110, 45, 0.45, 0.2); }
      else {
        const hot = this.level >= 2;
        if ([0, 3, 6, 10].includes(i) || (hot && i === 13)) { this.osc(t, 165, 42, 1.05, 0.19); this.nz(t, 3000, 0.12, 0.012); }
        if (i === 4 || i === 12) { this.nz(t, 1500, 0.55, 0.15); this.osc(t, 235, 140, 0.42, 0.09, 'triangle'); }
        if (i % 2 === 0 || hot) this.nz(t, 8200, i % 4 === 2 ? 0.17 : 0.085, i % 4 === 2 ? 0.075 : 0.03);
        if (bar % 4 === 3 && i >= 12) this.osc(t, 150 - (i - 12) * 18, 60, 0.8, 0.2);
        this.osc(t, mtof(r), mtof(r), i % 4 === 0 ? 0.4 : 0.26, d * 0.9, 'sawtooth', this.lp());
        if (i % 4 === 0 || i % 4 === 3 || (hot && i % 4 === 2)) for (const k of [12, 19, 24]) this.osc(t, mtof(r + k), mtof(r + k), 0.24, i % 8 === 0 ? d * 3.2 : d * 0.75, 'sawtooth', this.gtr);
        if (n) { this.play(n, t, hot ? 0.62 : 0.46, i % 4 === 0); if (hot && i % 4 === 0) this.play(n - 12, t, 0.3); }
      }
      this.next += d; this.step++;
    }
  }
  private lpN: BiquadFilterNode | null = null;
  private lp() { if (!this.lpN) { this.lpN = this.c.createBiquadFilter(); this.lpN.type = 'lowpass'; this.lpN.frequency.value = 620; const g = this.c.createGain(); g.gain.value = 1.05; this.lpN.connect(g).connect(this.bus); } return this.lpN; }
}
