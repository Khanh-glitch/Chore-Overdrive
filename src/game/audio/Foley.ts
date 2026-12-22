/**
 * Hyper-Foley: every sound is a household noise blown out of proportion, synthesised at runtime.
 * No samples, no background music. Everything is scheduled on the audio clock so hits land on the frame.
 */
type Curve = number | [number, number][];
interface NoiseOpt { type?: BiquadFilterType; f: Curve; q?: number; g: number; a?: number; wet?: number; pan?: number; at?: number; raw?: boolean; pink?: boolean; am?: number }
interface ToneOpt { f: Curve; type?: OscillatorType; g: number; a?: number; wet?: number; pan?: number; at?: number; raw?: boolean; drive?: boolean; vib?: [number, number] }
export interface Loop { set(v: number): void; stop(fade?: number): void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const NIL: Loop = { set() {}, stop() {} };

export class Foley {
  ctx: BaseAudioContext | null = null;
  private main!: GainNode;
  private duck!: GainNode;
  private front!: GainNode;
  private rev!: GainNode;
  private white!: AudioBuffer;
  private pinkB!: AudioBuffer;
  private shaper!: Float32Array<ArrayBuffer>;
  private ambNodes: { stop(): void } | null = null;
  volume = 0.9;

  init(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -9; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.14; lim.knee.value = 4;
    this.main = ctx.createGain();
    this.main.gain.value = this.volume;
    lim.connect(this.main).connect(ctx.destination);
    this.duck = ctx.createGain();
    this.duck.connect(lim);
    this.front = ctx.createGain();
    this.front.connect(lim);
    const sr = ctx.sampleRate;
    this.white = ctx.createBuffer(1, sr * 2, sr);
    this.pinkB = ctx.createBuffer(1, sr * 4, sr);
    const w = this.white.getChannelData(0), p = this.pinkB.getChannelData(0);
    for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < p.length; i++) {
      const x = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + x * 0.099; b1 = 0.963 * b1 + x * 0.2965; b2 = 0.57 * b2 + x * 1.0527;
      p[i] = (b0 + b1 + b2 + x * 0.1848) * 0.22;
    }
    const ir = ctx.createBuffer(2, sr * 1.5, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 4.6) * (t < 0.004 ? t / 0.004 : 1); }
    }
    const cv = ctx.createConvolver();
    cv.buffer = ir;
    this.rev = ctx.createGain();
    this.rev.gain.value = 0.55;
    this.rev.connect(cv).connect(lim);
    this.shaper = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 512 - 1) * 3; this.shaper[i] = Math.tanh(x); }
  }

  setVolume(v: number) { this.volume = v; if (this.ctx) this.main.gain.value = v; }

  /** The held breath right before an impact frame: everything except the impact itself drops to zero. */
  hush(sec: number, lead = 0.03) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, g = this.duck.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.0001, t + lead);
    g.setValueAtTime(0.0001, t + sec);
    g.linearRampToValueAtTime(1, t + sec + 0.02);
  }

  private route(node: AudioNode, wet: number, pan: number, raw?: boolean) {
    const c = this.ctx!;
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-0.9, Math.min(0.9, pan));
    node.connect(p);
    p.connect(raw ? this.front : this.duck);
    if (wet > 0) { const s = c.createGain(); s.gain.value = wet; p.connect(s).connect(this.rev); }
  }

  private curve(p: AudioParam, f: Curve, t: number, dur: number) {
    if (typeof f === 'number') { p.setValueAtTime(f, t); return; }
    f.forEach(([k, v], i) => (i ? p.exponentialRampToValueAtTime(Math.max(v, 0.001), t + k * dur) : p.setValueAtTime(Math.max(v, 0.001), t)));
  }

  private n(dur: number, o: NoiseOpt) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.at ?? 0);
    const s = c.createBufferSource();
    s.buffer = o.pink ? this.pinkB : this.white;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type ?? 'bandpass';
    f.Q.value = o.q ?? 1;
    this.curve(f.frequency, o.f, t, dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.g, t + (o.a ?? 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last: AudioNode = s.connect(f).connect(g);
    if (o.am) {
      const am = c.createGain(), lfo = c.createOscillator(), dg = c.createGain();
      lfo.type = 'square'; lfo.frequency.value = o.am; dg.gain.value = 0.5; am.gain.value = 0.5;
      lfo.connect(dg).connect(am.gain); lfo.start(t); lfo.stop(t + dur);
      last = last.connect(am);
    }
    this.route(last, o.wet ?? 0, o.pan ?? 0, o.raw);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.02);
  }

  private o(dur: number, o: ToneOpt) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + (o.at ?? 0);
    const s = c.createOscillator();
    s.type = o.type ?? 'sine';
    this.curve(s.frequency, o.f, t, dur);
    if (o.vib) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = o.vib[0]; d.gain.value = o.vib[1]; l.connect(d).connect(s.frequency); l.start(t); l.stop(t + dur); }
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.g, t + (o.a ?? 0.002));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last: AudioNode = s.connect(g);
    if (o.drive) { const w = c.createWaveShaper(); w.curve = this.shaper; last = last.connect(w); }
    this.route(last, o.wet ?? 0, o.pan ?? 0, o.raw);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  private modal(base: number, ratios: number[], dec: number, g: number, o: { at?: number; wet?: number; pan?: number; raw?: boolean } = {}) {
    ratios.forEach((r, i) => this.o(dec / (1 + i * 0.75), { f: base * r, g: g / (1 + i * 0.7), ...o }));
  }

  // ------------------------------------------------------------- cleaning ---------------------------------------
  /** Broom: straw rasp + air. p = 0 light, 1 finisher. */
  swish(p = 0, pan = 0) {
    const d = 0.17 + p * 0.1, k = rnd(0.88, 1.14);
    this.n(d, { f: [[0, 700 * k], [0.35, 3900 * k], [1, 1200 * k]], q: 0.9, g: 0.5 + p * 0.3, a: 0.018, pan, wet: 0.08 + p * 0.2 });
    this.n(d * 0.9, { type: 'highpass', f: 5200, q: 0.4, g: 0.2, a: 0.02, pan, am: rnd(70, 120) });
    this.n(d * 1.5, { type: 'lowpass', f: [[0, 160], [0.4, 620 + p * 500], [1, 120]], g: 0.55 + p * 0.5, a: 0.04, pan });
  }

  hit(p = 0.4, pan = 0) {
    this.o(0.13 + p * 0.12, { f: [[0, 190 + p * 60], [1, 46]], g: 0.55 + p * 0.45, pan, drive: p > 0.7 });
    this.n(0.05, { f: 1700, q: 0.7, g: 0.42 + p * 0.3, a: 0.001, pan });
  }

  can(pan = 0) { this.modal(rnd(980, 1500), [1, 1.58, 2.41, 3.36, 4.7], 0.16, 0.2, { pan, wet: 0.12 }); this.n(0.03, { f: 3200, g: 0.35, a: 0.001, pan }); }
  paper(pan = 0) { for (let i = 0; i < 5; i++) this.n(rnd(0.015, 0.04), { type: 'highpass', f: rnd(1800, 4600), g: rnd(0.12, 0.34), a: 0.001, at: i * rnd(0.012, 0.03), pan }); }
  plastic(pan = 0) { this.n(0.05, { f: rnd(900, 1500), q: 5, g: 0.8, a: 0.001, pan }); this.o(0.06, { f: [[0, 420], [1, 210]], type: 'triangle', g: 0.35, pan }); }
  sock(pan = 0) { this.o(0.1, { f: [[0, 130], [1, 62]], g: 0.6, pan }); this.n(0.09, { type: 'lowpass', f: 700, g: 0.4, a: 0.004, pan }); }
  puff(p = 0.4, pan = 0) { this.n(0.24 + p * 0.3, { type: 'lowpass', f: [[0, 1300 + p * 900], [1, 160]], g: 0.4 + p * 0.45, a: 0.006, pan, pink: true, wet: 0.12 }); }

  /** Trash landing in the bin: hollow plastic drum. */
  bin(pan = 0) {
    this.o(0.2, { f: [[0, 210], [1, 96]], type: 'triangle', g: 0.5, pan, wet: 0.1 });
    this.n(0.06, { f: 640, q: 3, g: 0.7, a: 0.001, pan });
    this.n(0.1, { f: 1500, q: 2, g: 0.18, a: 0.001, at: 0.05, pan });
  }

  /** Scrubbing a stain: wet rubber stick-slip. */
  scrub(pan = 0) {
    const k = rnd(0.9, 1.15);
    this.o(0.1, { f: [[0, 620 * k], [0.5, 1150 * k], [1, 760 * k]], type: 'sawtooth', g: 0.07, a: 0.012, pan, vib: [85, 90] });
    this.n(0.12, { f: [[0, 900], [1, 2300]], q: 1.4, g: 0.4, a: 0.012, pan, am: 46 });
  }

  /** Floor gone clean: "KIT!" */
  squeak(p = 0.6, pan = 0) {
    const k = rnd(0.94, 1.08);
    this.o(0.17, { f: [[0, 1500 * k], [0.45, 2950 * k], [1, 2300 * k]], type: 'triangle', g: 0.16 + p * 0.2, a: 0.01, vib: [112, 210], pan, wet: 0.25 });
    this.o(0.13, { f: [[0, 3000 * k], [1, 5200 * k]], type: 'sine', g: 0.05 + p * 0.08, a: 0.014, at: 0.02, vib: [96, 320], pan, wet: 0.3 });
  }

  dish(pan = 0, pitch = 1, g = 0.24, at = 0) {
    this.modal(rnd(1650, 2500) * pitch, [1, 2.32, 4.25, 6.63], 0.26, g, { pan, wet: 0.16, at });
    this.n(0.012, { type: 'highpass', f: 3800, g: g * 1.6, a: 0.0008, pan, at });
  }

  /** N dishes in a machine-gun run. */
  dishRun(n: number, dur: number, up = 0.9) {
    for (let i = 0; i < n; i++) { const k = i / n; this.dish(rnd(-0.6, 0.6), 0.75 + k * up, 0.12 + 0.12 * k, dur * Math.pow(k, 0.82)); }
  }

  crash() {
    for (let i = 0; i < 13; i++) this.modal(rnd(1300, 5200), [1, 1.47, 2.9], rnd(0.08, 0.5), rnd(0.08, 0.26), { at: Math.pow(Math.random(), 2) * 0.35, pan: rnd(-0.5, 0.5), wet: 0.25 });
    this.n(0.3, { type: 'highpass', f: 3000, g: 0.75, a: 0.001, wet: 0.2 });
    this.o(0.14, { f: [[0, 220], [1, 70]], g: 0.7 });
  }

  // ------------------------------------------------------------- body --------------------------------------------
  /** Flip-flop: lep-xep. */
  step(pan = 0) {
    this.n(0.028, { f: rnd(760, 1000), q: 1.2, g: 0.26, a: 0.001, pan });
    this.n(0.02, { f: rnd(1500, 2100), q: 1.5, g: 0.13, a: 0.001, at: 0.05, pan });
  }

  dash(pan = 0) {
    this.n(0.32, { type: 'bandpass', f: [[0, 380], [0.25, 2400], [1, 300]], q: 0.7, g: 0.85, a: 0.012, pan, wet: 0.15 });
    for (let i = 0; i < 4; i++) this.n(0.04, { type: 'lowpass', f: 900, g: 0.4 - i * 0.07, a: 0.004, at: 0.03 + i * 0.045, pan });
  }

  cloth() { for (let i = 0; i < 3; i++) this.n(0.05, { type: 'lowpass', f: rnd(700, 1400), g: 0.4, a: 0.004, at: i * 0.055 }); }

  gloveStretch(dur = 0.8) {
    for (let i = 0; i < 26; i++) {
      const k = i / 26, at = dur * (1 - Math.pow(1 - k, 1.5));
      this.o(0.045, { f: [[0, 190 + k * 620], [1, 250 + k * 820]], type: 'sawtooth', g: 0.05 + k * 0.1, a: 0.004, at, wet: 0.1 });
      this.n(0.03, { f: 900 + k * 2600, q: 9, g: 0.5 * (0.3 + k), a: 0.002, at });
    }
  }

  /** Rubber glove: "PHAT!" */
  snap(p = 1) {
    this.n(0.035, { type: 'highpass', f: 2200, g: 1.1 * p, a: 0.0006, raw: true, wet: 0.35 });
    this.n(0.09, { f: [[0, 2400], [1, 500]], q: 0.8, g: 1.1 * p, a: 0.001, raw: true, wet: 0.2 });
    this.o(0.09, { f: [[0, 520], [1, 95]], type: 'triangle', g: 0.8 * p, raw: true });
    this.o(0.2, { f: [[0, 240], [1, 180]], type: 'sawtooth', g: 0.06, at: 0.04, vib: [38, 60], raw: true });
  }

  // ------------------------------------------------------------- machines ----------------------------------------
  private loop(build: (c: BaseAudioContext, g: GainNode, t: number) => { set(v: number, t: number): void; nodes: AudioScheduledSourceNode[] }, wet = 0.15): Loop {
    const c = this.ctx;
    if (!c) return NIL;
    const g = c.createGain();
    g.gain.value = 0.0001;
    this.route(g, wet, 0);
    const b = build(c, g, c.currentTime);
    b.nodes.forEach((n) => n.start());
    return {
      set: (v) => b.set(v, c.currentTime),
      stop: (fade = 0.12) => {
        const t = c.currentTime;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fade);
        b.nodes.forEach((n) => n.stop(t + fade + 0.05));
      },
    };
  }

  /** Vacuum cleaner -> afterburner. set(0..1) spools the turbine. */
  turbine(): Loop {
    return this.loop((c, g) => {
      const oscs = [1, 1.012, 0.502, 2.01].map((m, i) => { const o = c.createOscillator(); o.type = i === 3 ? 'square' : 'sawtooth'; o.frequency.value = 60 * m; return o; });
      const whine = c.createOscillator(); whine.type = 'triangle'; whine.frequency.value = 900;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.Q.value = 3;
      const og = c.createGain(); og.gain.value = 0.16;
      oscs.forEach((o) => o.connect(og)); og.connect(lp).connect(g);
      const wg = c.createGain(); wg.gain.value = 0.0; whine.connect(wg).connect(g);
      const air = c.createBufferSource(); air.buffer = this.white; air.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.6; bp.frequency.value = 500;
      const ag = c.createGain(); ag.gain.value = 0.3; air.connect(bp).connect(ag).connect(g);
      const mul = [1, 1.012, 0.502, 2.01];
      return {
        nodes: [...oscs, whine, air],
        set: (v, t) => {
          const f = 62 + v * v * 330;
          oscs.forEach((o, i) => o.frequency.setTargetAtTime(f * mul[i], t, 0.05));
          whine.frequency.setTargetAtTime(700 + v * v * 5200, t, 0.06);
          wg.gain.setTargetAtTime(v * 0.055, t, 0.05);
          lp.frequency.setTargetAtTime(300 + v * 3600, t, 0.05);
          bp.frequency.setTargetAtTime(420 + v * 3400, t, 0.05);
          ag.gain.setTargetAtTime(0.2 + v * 1.1, t, 0.05);
          g.gain.setTargetAtTime(0.12 + v * 0.55, t, 0.05);
        },
      };
    });
  }

  /** Rushing water, 0..1 from tap to tsunami. */
  flood(): Loop {
    return this.loop((c, g) => {
      const mk = (type: BiquadFilterType, f: number, q: number, gain: number) => {
        const s = c.createBufferSource(); s.buffer = this.pinkB; s.loop = true;
        const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q;
        const a = c.createGain(); a.gain.value = gain; s.connect(b).connect(a).connect(g); return { s, b, a };
      };
      const lo = mk('lowpass', 200, 0.7, 1.6), mid = mk('bandpass', 900, 0.8, 0.9), hi = mk('highpass', 4200, 0.4, 0.35);
      const l = c.createOscillator(), d = c.createGain(); l.frequency.value = 5.3; d.gain.value = 240; l.connect(d).connect(mid.b.frequency);
      return {
        nodes: [lo.s, mid.s, hi.s, l],
        set: (v, t) => {
          lo.b.frequency.setTargetAtTime(120 + v * 520, t, 0.08);
          mid.b.frequency.setTargetAtTime(500 + v * 1700, t, 0.08);
          hi.a.gain.setTargetAtTime(0.1 + v * 0.7, t, 0.08);
          g.gain.setTargetAtTime(0.05 + v * 0.95, t, 0.07);
        },
      };
    }, 0.25);
  }

  /** Mom's pressure: sub drone that makes the furniture buzz. */
  aura(): Loop {
    return this.loop((c, g) => {
      const a = c.createOscillator(), b = c.createOscillator(); a.type = b.type = 'sawtooth'; a.frequency.value = 41; b.frequency.value = 41.7;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 150; lp.Q.value = 5;
      const tr = c.createOscillator(), td = c.createGain(), tg = c.createGain(); tr.frequency.value = 7.5; td.gain.value = 0.3; tg.gain.value = 0.7; tr.connect(td).connect(tg.gain);
      a.connect(lp); b.connect(lp); lp.connect(tg).connect(g);
      return { nodes: [a, b, tr], set: (v, t) => { lp.frequency.setTargetAtTime(90 + v * 420, t, 0.1); g.gain.setTargetAtTime(v * 0.75, t, 0.1); } };
    });
  }

  cord() { for (let i = 0; i < 12; i++) this.n(0.018, { f: 1500 + i * 130, q: 6, g: 0.75, a: 0.001, at: i * 0.013 }); this.n(0.2, { f: [[0, 600], [1, 2600]], g: 0.4, a: 0.02 }); }

  /** Wringing the mop: "RAC RAC RAC" */
  wring(n = 9, dur = 0.5) {
    for (let i = 0; i < n; i++) {
      const at = (i / n) * dur + rnd(0, 0.012);
      this.n(0.034, { f: rnd(620, 2300), q: 7, g: 1.5, a: 0.0008, at, wet: 0.12, pan: rnd(-0.2, 0.2) });
      this.o(0.03, { f: [[0, rnd(300, 520)], [1, 120]], type: 'square', g: 0.12, at });
    }
    this.o(dur, { f: [[0, 260], [1, 760]], type: 'sawtooth', g: 0.05, a: 0.05, vib: [58, 70] });
  }

  stomp() {
    this.o(0.24, { f: [[0, 170], [1, 40]], g: 1, drive: true });
    this.modal(310, [1, 2.76, 5.1], 0.35, 0.3, { wet: 0.25 });
    this.n(0.07, { f: 1300, q: 1, g: 0.8, a: 0.001 });
  }

  splash(p = 0.7, pan = 0) {
    this.n(0.55 + p * 0.5, { f: [[0, 2600], [0.2, 1500], [1, 420]], q: 0.5, g: 0.7 * p + 0.2, a: 0.012, wet: 0.25, pan });
    for (let i = 0; i < 9; i++) this.o(0.06, { f: [[0, rnd(420, 900)], [1, rnd(1000, 2100)]], g: 0.08, at: rnd(0.08, 0.55), pan: pan + rnd(-0.3, 0.3) });
  }

  // ------------------------------------------------------------- impact ------------------------------------------
  /** Lands exactly on the impact frame. Bypasses the hush bus. */
  boom(p = 1) {
    this.n(0.03, { type: 'highpass', f: 1500, g: 1.2 * p, a: 0.0006, raw: true, wet: 0.3 });
    this.o(0.95 * p + 0.2, { f: [[0, 118], [0.25, 52], [1, 27]], g: 1.25 * p, raw: true, drive: true });
    this.n(1.1 * p + 0.2, { type: 'lowpass', f: [[0, 2600], [0.2, 700], [1, 70]], g: 0.95 * p, a: 0.002, raw: true, pink: true, wet: 0.5 });
    this.n(0.16, { f: [[0, 900], [1, 260]], q: 0.8, g: 0.9 * p, a: 0.001, raw: true });
  }

  /** Reverse suck leading into a hit. */
  suck(dur = 0.4) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime, s = c.createBufferSource(); s.buffer = this.white; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(5200, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + dur * 0.97); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g); this.route(g, 0.1, 0, true); s.start(t); s.stop(t + dur + 0.02);
  }

  slash(pan = 0, pitch = 1, at = 0) {
    this.n(0.11, { f: [[0, 5200 * pitch], [0.3, 8200 * pitch], [1, 1800]], q: 1.1, g: 0.75, a: 0.002, pan, at, wet: 0.2 });
    this.o(0.07, { f: [[0, 2600 * pitch], [1, 900]], type: 'sawtooth', g: 0.05, pan, at });
  }

  /** "DING!" */
  ding() {
    this.modal(2093, [1, 2.003, 2.76, 5.41, 8.1], 2.6, 0.42, { raw: true, wet: 0.6 });
    this.modal(1046.5, [1], 1.6, 0.16, { raw: true, wet: 0.4 });
    this.n(0.01, { type: 'highpass', f: 5000, g: 0.7, a: 0.0006, raw: true });
  }

  sparkle(n = 6, at = 0) { [0, 4, 7, 11, 12, 16, 19, 23].slice(0, n).forEach((s, i) => this.o(0.34, { f: 2349 * Math.pow(2, s / 12), g: 0.07, at: at + i * 0.045, wet: 0.5, pan: rnd(-0.5, 0.5) })); }

  bag() {
    this.o(0.22, { f: [[0, 120], [1, 38]], g: 1, drive: true });
    for (let i = 0; i < 12; i++) this.n(rnd(0.015, 0.05), { type: 'highpass', f: rnd(1500, 5000), g: rnd(0.08, 0.4), a: 0.001, at: Math.random() * 0.2 });
  }

  // ------------------------------------------------------------- clock + Mom --------------------------------------
  tick(hard = 0) { this.n(0.014, { f: 2500, q: 7, g: 0.8 + hard, a: 0.0006, wet: hard * 0.2 }); this.o(0.03, { f: 1150, g: 0.05 + hard * 0.12 }); }
  tock(hard = 0) { this.n(0.016, { f: 1750, q: 7, g: 0.7 + hard, a: 0.0006 }); this.o(0.03, { f: 820, g: 0.05 + hard * 0.12 }); }
  heart(p = 1) { this.o(0.17, { f: [[0, 78], [1, 40]], g: 0.95 * p }); this.o(0.2, { f: [[0, 66], [1, 36]], g: 0.75 * p, at: 0.17 }); }

  phone() {
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) this.o(0.03, { f: 165, type: 'square', g: 0.09, at: k * 0.42 + i * 0.03 });
    this.modal(1318, [1, 2, 3], 0.5, 0.14, { wet: 0.2 });
    this.modal(1760, [1, 2, 3], 0.7, 0.14, { at: 0.12, wet: 0.2 });
  }

  keys(n = 16, dur = 0.9) { for (let i = 0; i < n; i++) this.modal(rnd(3100, 7400), [1, 1.41, 2.2], rnd(0.04, 0.14), rnd(0.05, 0.16), { at: Math.random() * dur, wet: 0.35, pan: rnd(-0.15, 0.15) }); }
  lock() { for (const a of [0, 0.16]) { this.n(0.02, { f: 2100, q: 5, g: 1.2, a: 0.0006, at: a, wet: 0.3 }); this.o(0.05, { f: [[0, 340], [1, 160]], type: 'square', g: 0.16, at: a }); } }

  door() {
    this.boom(0.85);
    this.modal(148, [1, 1.7, 2.9, 4.3], 0.6, 0.4, { raw: true, wet: 0.4 });
    this.n(0.8, { f: [[0, 300], [1, 1500]], q: 0.7, g: 0.5, a: 0.12, raw: true });
  }

  momStep() {
    this.o(0.36, { f: [[0, 105], [1, 30]], g: 1.1, drive: true, wet: 0.35 });
    this.n(0.05, { f: 850, q: 1, g: 0.95, a: 0.0008, wet: 0.4 });
    this.n(0.03, { f: 1900, q: 1.4, g: 0.35, a: 0.0008, at: 0.075, wet: 0.4 });
  }

  slipperCharge(dur = 1) {
    this.o(dur, { f: [[0, 70], [1, 620]], type: 'sawtooth', g: 0.18, a: dur * 0.7, vib: [22, 24], wet: 0.2 });
    this.n(dur, { f: [[0, 300], [1, 4200]], q: 1, g: 0.5, a: dur * 0.85 });
  }

  slipperFly(dur = 0.9) {
    this.n(dur, { f: [[0, 700], [0.55, 3600], [1, 500]], q: 1.2, g: 1.1, a: dur * 0.45, wet: 0.25 });
    this.o(dur, { f: [[0, 90], [0.6, 210], [1, 60]], type: 'sawtooth', g: 0.3, a: 0.1, drive: true });
    for (let i = 0; i < 14; i++) this.n(0.03, { type: 'lowpass', f: 1200, g: 0.5, a: 0.002, at: (i / 14) * dur });
  }

  /** Slipper meets destiny. */
  slap() { this.snap(1.2); this.boom(1.15); this.n(0.4, { f: [[0, 1700], [1, 300]], q: 0.6, g: 0.9, a: 0.001, raw: true, wet: 0.7 }); }

  roach() { for (let i = 0; i < 3; i++) this.n(0.3, { f: 2400, q: 2, g: 0.35, a: 0.03, at: i * 0.12, am: 145, pan: -0.4 + i * 0.4 }); }

  // ------------------------------------------------------------- UI (still foley) ---------------------------------
  uiMove() { this.n(0.014, { f: 2900, q: 6, g: 0.4, a: 0.0006 }); }
  uiPick() { this.snap(0.55); this.dish(0, 1.2, 0.14, 0.03); }

  /** Late-afternoon apartment: room tone, a scooter far below, a couple of sparrows. */
  ambience(on: boolean) {
    this.ambNodes?.stop();
    this.ambNodes = null;
    const c = this.ctx;
    if (!on || !c) return;
    const s = c.createBufferSource(); s.buffer = this.pinkB; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = c.createGain(); g.gain.value = 0.05;
    s.connect(f).connect(g).connect(this.duck); s.start();
    const id = setInterval(() => {
      if (Math.random() < 0.3) this.o(3.4, { f: [[0, 74], [0.45, 132], [1, 60]], type: 'sawtooth', g: 0.014, a: 1.5, pan: rnd(-0.8, 0.8), wet: 0.6 });
      if (Math.random() < 0.45) for (let i = 0; i < 4; i++) this.o(0.07, { f: [[0, rnd(3400, 4300)], [0.5, rnd(4700, 5600)], [1, 3700]], g: 0.012, a: 0.012, at: i * rnd(0.09, 0.16), pan: -0.7, wet: 0.5 });
    }, 2300);
    this.ambNodes = { stop: () => { clearInterval(id); s.stop(); } };
  }
}

export const foley = new Foley();
