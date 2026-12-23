/** One-way bridge from the game loop to React. The HUD never drives the simulation. */
import { useSyncExternalStore } from 'react';
import type { Lang } from './meta';
import type { UpId } from './upgrades';
import type { MotherCallUi } from './mother-extra';

export type { Lang };
export type Phase = 'loading' | 'title' | 'intro' | 'call' | 'play' | 'pick' | 'cut' | 'pause' | 'shop' | 'mom' | 'win' | 'lose' | 'over';
export type Mode = 'endless' | 'classic' | 'daily';

export interface Banner { id: number; title: string; sub?: string; tone: 'jutsu' | 'wave' | 'king' | 'mom' | 'good' }
export interface Result {
  mode: Mode; win: boolean; score: number; best: number; record: boolean; time: number; cleaned: number; left: number;
  combo: number; ults: number; kills: number; bosses: number; perfects: number; day: number; rank: string; minutes: number;
  coins: number; level: number; upgrades: Partial<Record<UpId, number>>;
}
export interface DayReport { day: number; pass: boolean; clean: number; goal: number; counts: number; coins: number; early: number; perfect: boolean; quote: string }
export interface Sms { id: number; text: string; options: [string, string]; good: 0 | 1; left: number }
export interface SideJob { kind:'clean'|'kill'|'combo'; n:number; p:number; left:number; total:number; state:'live'|'won'|'lost' }
export interface Toast { id: number; icon: string; title: string; sub: string }
export interface ShopItem { id: string; icon: string; name: string; desc: string; cost: number; bought: boolean; up?: UpId }
export interface TitleCard { id: number; kicker: string; name: string; sub: string; tone: 'boss' | 'mom' | 'evo' | 'day' }
export interface Comic { id: number; kind: 'neighbor' | 'csi' | 'count' | 'cat' | 'jojo' | 'report'; title: string; lines: string[]; face?: string }

export interface Hud {
  phase: Phase; mode: Mode; progress: number; lang: Lang; muted: boolean;
  minutes: number; time: number; total: number; clean: number; goal: number;
  trash: number; stain: number; dish: number; wave: number; waves: number; day: number;
  flow: number; cosmos: number; combo: number; comboLeft: number; rank: number;
  upgrades: Partial<Record<UpId, number>>; picks: UpId[]; rerolls: number;
  boss: { name: string; k: number } | null;
  near: '' | 'sink' | 'cat'; banner: Banner | null; caption: string; phone: boolean; skip: boolean;
  result: Result | null; fps: number; hint: number;
  hp: number; maxHp: number; counts: number; coins: number; score: number; level: number; xp: number;
  dashes: number; maxDashes: number; charge: number;
  buffs: { id: string; icon: string; k: number }[];
  sms: Sms | null; call: MotherCallUi | null; callOutcome: -1 | 0 | 1 | null; job: SideJob | null; tracker: { text: string; k: number };
  report: DayReport | null; shop: ShopItem[]; toasts: Toast[]; card: TitleCard | null; comic: Comic | null;
  portraits: Record<string, string>; hurtT: number;
}

const initial: Hud = {
  phase: 'loading', mode: 'endless', progress: 0, lang: 'vi', muted: false,
  minutes: 3, time: 180, total: 180, clean: 0, goal: 0.7, trash: 0, stain: 0, dish: 0, wave: 1, waves: 3, day: 1,
  flow: 0, cosmos: 0, combo: 0, comboLeft: 0, rank: 0, upgrades: {}, picks: [], rerolls: 0, boss: null,
  near: '', banner: null, caption: '', phone: false, skip: false, result: null, fps: 60, hint: 0,
  hp: 5, maxHp: 5, counts: 0, coins: 0, score: 0, level: 1, xp: 0, dashes: 2, maxDashes: 2, charge: 0,
  buffs: [], sms: null, call: null, callOutcome: null, job: null, tracker: { text: '', k: 0 }, report: null, shop: [], toasts: [], card: null, comic: null, portraits: {}, hurtT: 0,
};

class Store {
  s: Hud = initial;
  private l = new Set<() => void>();
  sub = (f: () => void) => { this.l.add(f); return () => { this.l.delete(f); }; };
  set(p: Partial<Hud>) {
    let ch = false;
    for (const k in p) if ((p as Record<string, unknown>)[k] !== (this.s as unknown as Record<string, unknown>)[k]) { ch = true; break; }
    if (!ch) return;
    this.s = { ...this.s, ...p };
    this.l.forEach((f) => f());
  }
}
export const hud = new Store();
export function useHud<T>(sel: (s: Hud) => T): T { return useSyncExternalStore(hud.sub, () => sel(hud.s)); }
