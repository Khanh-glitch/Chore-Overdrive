import type { Foley } from './audio';
import { Rng } from './math';

export type Mood = 'off' | 'title' | 'map' | 'play' | 'hot' | 'boss';

/** A tiny step sequencer: pentatonic zither plucks, wooden "mõ" blocks and a silly bass. */
export class Music {
  volume = 0.55;
  private gain: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer = 0;
  private next = 0;
  private step = 0;
  private mood: Mood = 'off';
  private melody: (number | null)[] = [];
  private seed = 7;

  constructor(private foley: Pick<Foley,'ctx'>) {}

  /** Phase from the existing sequencer, not a second clock. */
  beat() { const c=this.foley.ctx;if(!c||c.state!=='running'||!this.gain||this.mood==='off')return null;
    const q=60/({off:100,title:88,map:100,play:116,hot:144,boss:134}[this.mood]);
    const step=this.step+(c.currentTime-this.next)/(q/4);const beat=step/4, phase=beat-Math.floor(beat);
    return {phase,index:Math.round(beat),off:Math.min(phase,1-phase)*q}; }
  private ensure() {
    const c = this.foley.ctx;
    if (!c) return null;
    if (!this.gain) {
      this.gain = c.createGain(); this.gain.gain.value = this.volume * 0.32; this.gain.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.next = c.currentTime + 0.1;
      this.timer = window.setInterval(() => this.schedule(), 40);
    }
    return c;
  }

  setVolume(v: number) { this.volume = v; if (this.gain && this.foley.ctx) this.gain.gain.setTargetAtTime(v * 0.32, this.foley.ctx.currentTime, 0.05); }

  duck(d:number){const c=this.foley.ctx,a=this.gain?.gain;if(!c||!a)return;const t=c.currentTime;a.cancelScheduledValues(t);a.setTargetAtTime(0,t,.015);a.setTargetAtTime(this.volume*.32,t+d,.05);}
  setMood(m: Mood) {
    this.ensure();
    if (m === this.mood) return;
    this.mood = m;
    this.step = 0;
    this.compose();
  }

  private compose() {
    const r = new Rng(this.seed++ * 31 + this.mood.length);
    let deg = 5;
    const dense = this.mood === 'title' || this.mood === 'map' ? 0.34 : this.mood === 'boss' ? 0.48 : 0.56;
    this.melody = Array.from({ length: 64 }, (_, i) => {
      const strong = i % 4 === 0;
      if (r.next() > (strong ? dense + 0.3 : dense * (i % 2 ? 0.35 : 0.8))) return null;
      deg = Math.max(0, Math.min(10, deg + r.pick([-2, -1, -1, 1, 1, 2, 0])));
      return deg;
    });
    // answer phrase repeats the question with a different tail
    for (let i = 0; i < 24; i++) this.melody[32 + i] = this.melody[i];
  }

  private note(scaleDeg: number, root: number) {
    const scale = this.mood === 'boss' ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    const o = Math.floor(scaleDeg / 5), d = scaleDeg % 5;
    return root * 2 ** ((scale[d] + o * 12) / 12);
  }

  private tone(t: number, f: number, d: number, g: number, w: OscillatorType, cut = 3000, bend = 1) {
    const c = this.foley.ctx!, o = c.createOscillator(), a = c.createGain(), lp = c.createBiquadFilter();
    o.type = w; o.frequency.setValueAtTime(f * bend, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.3), t + d);
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp).connect(a).connect(this.gain!); o.start(t); o.stop(t + d + 0.02);
  }
  private hat(t: number, g: number, f = 7000, d = 0.04) {
    const c = this.foley.ctx!, s = c.createBufferSource(), h = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.noise; h.type = 'highpass'; h.frequency.value = f;
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(h).connect(a).connect(this.gain!); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }

  private schedule() {
    const c = this.foley.ctx;
    if (!c || c.state !== 'running' || !this.gain) return;
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    const bpm = { off: 100, title: 88, map: 100, play: 116, hot: 144, boss: 134 }[this.mood];
    const dur = 60 / bpm / 4;
    while (this.next < c.currentTime + 0.16) {
      if (this.mood !== 'off') this.play(this.step, this.next, dur);
      this.next += dur;
      this.step++;
      if (this.step % 128 === 0) this.compose();
    }
  }

  private play(s: number, t: number, dur: number) {
    const m = this.mood, bar = Math.floor(s / 16) % 4, i = s % 16;
    const root = m === 'boss' ? 220 : 293.66;
    const prog = m === 'boss' ? [0, 0, -4, -2] : [0, -3, 5, -5];
    const bassF = (root / 4) * 2 ** (prog[bar] / 12);
    const swing = i % 2 ? dur * 0.18 : 0;
    const n = this.melody[s % 64];
    const calm = m === 'title' || m === 'map';
    if (n != null) {
      this.tone(t + swing, this.note(n, root), calm ? 0.55 : 0.28, calm ? 0.16 : 0.13, 'triangle', 4200, 1.03);
      this.tone(t + swing, this.note(n, root) * 2.001, 0.12, 0.035, 'square', 2600);
    }
    if (calm) {
      if (i === 0) this.tone(t, bassF, 1.4, 0.24, 'triangle', 900);
      if (i === 8) this.tone(t, bassF * 1.5, 0.8, 0.12, 'triangle', 900);
      if (m === 'map' && (i === 6 || i === 14)) this.tone(t, 880, 0.07, 0.12, 'sine', 3000, 1.25);
      return;
    }
    const bassPat = m === 'boss' ? [0, 3, 6, 8, 10, 12, 14] : [0, 3, 8, 11, 14];
    if (bassPat.includes(i)) this.tone(t, bassF * (i === 14 ? 1.5 : 1), 0.22, m === 'boss' ? 0.22 : 0.28, m === 'boss' ? 'sawtooth' : 'triangle', m === 'boss' ? 700 : 900);
    if (i % 8 === 0 || (m === 'boss' && i % 4 === 0)) this.tone(t, 52, 0.18, 0.55, 'sine', 500, 2.6);
    if (i === 4 || i === 12) this.hat(t, 0.16, 2200, 0.09);
    if (i % 2 === 0 || m === 'hot') this.hat(t + swing, i % 4 === 2 ? 0.09 : 0.045);
    if (i === 6 || i === 7 || i === 13) this.tone(t + swing, i === 13 ? 1180 : 920, 0.06, 0.11, 'sine', 4000, 1.3);
    if (m === 'boss' && i === 0 && bar === 0) { this.tone(t, 110, 1.6, 0.2, 'square', 600); this.tone(t, 155.6, 1.6, 0.12, 'sine', 900); }
  }

  dispose() { window.clearInterval(this.timer); this.gain?.disconnect(); this.gain = null; }
}
