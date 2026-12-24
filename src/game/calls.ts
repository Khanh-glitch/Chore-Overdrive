import { CALLS, REPLY } from './data/lines';
import type { Game } from './game';
import type { Cleaned, Kind } from './world/mess';
import { blocked } from './world/room';

type Outcome = -1 | 0 | 1;
interface Verdict { outcome: Outcome; reply: string; change: string }
export interface MotherCallView { q: string; options: string[]; left: number; outcome: Outcome | null; reply: string | null; change: string | null; ringing: boolean; hint: number; title?: string; tag?: string }
export interface MotherJobView { kind: 'clean' | 'kill' | 'combo'; n: number; p: number; left: number; total: number; state: 'live' | 'won' | 'lost'; reward: number }
export const jobLabel = (j: MotherJobView) => (j.kind === 'clean' ? `Dọn ${j.n} món bất kỳ` : j.kind === 'kill' ? `Hạ ${j.n} con quái` : `Đạt liên hoàn ${j.n}`);

/** Phone calls from mum and the little jobs she texts in. */
export class Calls {
  private call: { data: MotherCallView; order: Outcome[]; elapsed: number; reaction: number; custom?: (pos: number) => Verdict } | null = null;
  private callAt = 47;
  private job: MotherJobView | null = null;
  private jobAt = 16;
  private jobResult = 0;
  private jobNumber = 0;
  private lastCall = -1;
  private shownCall = '';
  private shownJob = '';
  private perDay = 9;

  constructor(private g: Game) {}

  reset() {
    const week = this.g.mode !== 'classic';
    this.call = null; this.callAt = week ? 30 + Math.random() * 14 : 47; this.shownCall = ''; this.perDay = week ? 1 : 9;
    this.job = null; this.jobAt = week ? 12 : 16; this.jobResult = 0; this.shownJob = '';
    this.g.set({ motherCall: null, sideJob: null });
  }

  playTick(dt: number, combo: number, eligible: boolean): boolean {
    if (dt <= 0) return true;
    this.jobTick(dt, combo, eligible);
    if (this.g.mode === 'daily' || this.perDay <= 0) return true;
    this.callAt -= dt;
    if (this.callAt > 0 || this.g.time < 18 || !eligible || this.g.hud.s.phone || this.g.hud.s.card || this.job?.state === 'live') return true;
    return !this.startCall();
  }

  startCall(): boolean {
    const g = this.g;
    if (g.hud.s.phase !== 'play' || g.hud.s.phone || g.hud.s.card || this.call || g.hud.s.paused) return false;
    let n = g.rng.int(0, CALLS.length - 1);
    if (n === this.lastCall) n = (n + 1) % CALLS.length;
    this.lastCall = n; this.perDay--;
    const opts = g.rng.shuffle([...CALLS[n].options]);
    this.call = { data: { q: CALLS[n].q, options: opts.map((o) => o[0]), left: 7, outcome: null, reply: null, change: null, ringing: true, hint: g.stats.momHint ? opts.findIndex((o) => o[1] === 1) : -1 }, order: opts.map((o) => o[1]), elapsed: 0, reaction: 0 };
    this.callAt = 64 + g.rng.next() * 36;
    g.hero.go('idle', 0.12); g.hero.setFace('sweat'); g.hero.prop(null);
    g.input.clear(); g.input.eatTab = false; g.skippable = false;
    g.snd.buzz(); g.snd.message(); g.set({ phase: 'call', phone: null, toast: null });
    this.publishCall();
    return true;
  }

  /** A face-to-face interrogation (no phone): each answer bends the fight differently. */
  confront(q: string, options: string[], judge: (pos: number) => Verdict) {
    const g = this.g;
    this.call = { data: { q, options, left: 7, outcome: null, reply: null, change: null, ringing: true, hint: -1, title: 'MẸ HỎI TỘI!', tag: 'Đối chất trực tiếp' }, order: [0, 0, 0], elapsed: 0, reaction: 0, custom: judge };
    g.hero.go('idle', 0.12); g.hero.setFace('sweat'); g.hero.prop(null);
    g.input.clear(); g.input.eatTab = false; g.skippable = false;
    g.set({ phase: 'call', phone: null, toast: null, card: null, cap: null });
    this.publishCall();
  }

  callTick(dt: number) {
    const c = this.call;
    if (!c || dt <= 0) return;
    if (c.data.outcome !== null) {
      c.reaction -= dt;
      if (c.reaction <= 0) { this.call = null; this.shownCall = ''; this.g.set({ motherCall: null }); this.g.hero.prop('broom'); this.g.hero.setFace('calm'); this.g.resumePlay(); }
      return;
    }
    c.elapsed += dt;
    c.data.ringing = c.elapsed < 0.7;
    c.data.left = Math.max(0, 7 - Math.max(0, c.elapsed - 0.7));
    if (c.data.left <= 0) { this.answer(-1); return; }
    this.publishCall();
  }

  answer(pos: number) {
    const c = this.call, g = this.g;
    if (!c || g.hud.s.phase !== 'call' || g.hud.s.paused || c.data.outcome !== null || c.data.ringing) return;
    if (c.custom) {
      const v = c.custom(pos);
      c.data.outcome = v.outcome; c.data.reply = v.reply; c.data.change = v.change; c.reaction = 2.3;
      g.input.clear(); g.sync(); this.publishCall();
      return;
    }
    const value: Outcome = pos >= 0 && pos < 3 ? c.order[pos] : -1;
    const mult = (1 + 0.5 * (g.perks.kheo ?? 0)) * (g.run?.relics.includes('giaykhen') ? 2 : 1);
    const week = g.mode !== 'classic';
    c.data.outcome = value; c.data.reply = g.rng.pick(REPLY[value]); c.reaction = 2.1;
    if (value === 1) {
      const t = Math.round(10 * Math.min(2, mult)), coins = week ? Math.round(18 * mult) : 0;
      g.time += t; g.rage = Math.min(100, g.rage + 30); g.snd.pick(); g.hero.setFace('happy');
      if (coins) g.addCoins(coins);
      g.onPerfectCall();
      c.data.change = `+${t} giây · +30 NỘ${coins ? ` · +${coins} xu` : ''}`;
    } else if (value === 0) {
      g.time += 3; g.snd.ui(); g.hero.setFace('sweat'); c.data.change = '+3 giây';
    } else {
      g.time = Math.max(3, g.time - 9);
      let count = 0;
      const kinds: Kind[] = ['paper', 'can', 'tea', 'shirt', 'snack'];
      for (let i = 0; i < 220 && count < 9; i++) {
        const x = g.rng.range(-4.5, 5.5), z = g.rng.range(-2.9, 2.8);
        if (blocked(x, z, 0.25)) continue;
        if (g.mess.litter(kinds[count % kinds.length], x, z, 0.7)) count++;
      }
      g.hero.setFace('panic'); g.snd.womp(); g.flash(0.55, 8);
      c.data.change = `−9 giây · +${count} rác`;
    }
    g.input.clear(); g.sync(); this.publishCall();
  }

  onClean(c: Cleaned) {
    const j = this.job;
    if (j?.state !== 'live') return;
    if (j.kind === 'clean') j.p++;
    if (j.kind === 'kill' && c.cat === 'litter' && !c.kind) j.p++;
  }
  onKill() { if (this.job?.state === 'live' && this.job.kind === 'kill') this.job.p++; }

  private jobTick(dt: number, combo: number, eligible: boolean) {
    const g = this.g;
    if (g.mode === 'classic') return;
    const j = this.job;
    if (j?.state === 'live') {
      j.left = Math.max(0, j.left - dt);
      if (j.kind === 'combo') j.p = Math.max(j.p, combo);
      if (j.p >= j.n || !j.left) {
        j.state = j.p >= j.n ? 'won' : 'lost'; this.jobResult = 2.8; this.jobAt = 24;
        if (j.state === 'won') { g.addCoins(j.reward); g.time += 4; g.snd.cash(); g.sync(); }
        else g.snd.womp();
      }
      this.publishJob(); return;
    }
    if (j) { this.jobResult -= dt; if (this.jobResult <= 0) { this.job = null; this.shownJob = ''; g.set({ sideJob: null }); } return; }
    this.jobAt -= dt;
    if (this.jobAt > 0 || g.time < 22 || g.hud.s.phone || !eligible) return;
    const kinds = ['clean', 'kill', 'combo'] as const;
    let kind = kinds[this.jobNumber++ % 3];
    if (kind === 'kill' && !g.enemyPort.active.length) kind = 'clean';
    this.job = { kind, n: kind === 'clean' ? 12 : kind === 'kill' ? 2 : 15, p: 0, left: 16, total: 16, state: 'live', reward: 20 + g.day * 3 };
    this.publishJob(); g.snd.message();
  }

  private publishCall() { if (!this.call) return; const d = { ...this.call.data, left: Math.ceil(this.call.data.left * 10) / 10 }; const k = JSON.stringify(d); if (k !== this.shownCall) { this.shownCall = k; this.g.set({ motherCall: d }); } }
  private publishJob() { if (!this.job) return; const j = { ...this.job, p: Math.min(this.job.p, this.job.n), left: Math.ceil(this.job.left * 10) / 10 }; const k = JSON.stringify(j); if (k !== this.shownJob) { this.shownJob = k; this.g.set({ sideJob: j }); } }
}
