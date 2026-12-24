import { ACH, type Achievement } from '../data/achievements';
import { CHARS, PERKS, WEAPONS, type Unlock } from '../data/loadout';
import type { RunData } from './run';

export interface RunLog { date: string; mode: string; win: boolean; rank: string; days: number; score: number; char: string; weapon: string; week: number; heat: number }
export interface Totals { cleaned: number; kills: number; dishes: number; ults: number; runs: number; wins: number; bestDay: number; bestScore: number; perfectCalls: number; parries: number; early: number; events: number; pets: number }
export interface Save {
  v: 3; bank: number; perks: Record<string, number>; chars: string[]; weapons: string[]; char: string; weapon: string;
  heat: number; heatMax: number; ach: string[]; total: Totals; daily: Record<string, number>; seen: string[]; helped: boolean; run: RunData | null; tutorial: boolean; history: RunLog[];
}

const KEY = 'mch-overdrive-v3';
const fresh = (): Save => ({
  v: 3, bank: 0, perks: Object.fromEntries(PERKS.map((p) => [p.id, 0])), chars: ['ti'], weapons: ['broom'], char: 'ti', weapon: 'broom',
  heat: 0, heatMax: 0, ach: [], total: { cleaned: 0, kills: 0, dishes: 0, ults: 0, runs: 0, wins: 0, bestDay: 0, bestScore: 0, perfectCalls: 0, parries: 0, early: 0, events: 0, pets: 0 },
  daily: {}, seen: [], helped: false, run: null, tutorial: false, history: [],
});

const num = (x: unknown) => Math.max(0, Math.floor(Number(x) || 0));

export function loadSave(): Save {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<Save>;
      return { ...base, ...d, perks: { ...base.perks, ...(d.perks ?? {}) }, total: { ...base.total, ...(d.total ?? {}) }, bank: num(d.bank) };
    }
    // carry over the piggy bank from the previous release
    const old = JSON.parse(localStorage.getItem('mch-funny-meta-v1') || 'null');
    if (old) {
      base.bank = num(old.coins);
      for (const p of PERKS) if (old.perks?.[p.id]) base.perks[p.id] = Math.min(p.cost.length, num(old.perks[p.id]));
      if (old.pan) base.weapons.push('pan');
      base.total.bestDay = num(old.bestDay);
    }
  } catch { /* private mode */ }
  return base;
}

export function persist(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }

export const isUnlocked = (s: Save, kind: 'char' | 'weapon', id: string, u: Unlock) =>
  u.kind === 'free' || (u.kind === 'ach' ? s.ach.includes(u.ach) : (kind === 'char' ? s.chars : s.weapons).includes(id));

export function buyUnlock(s: Save, kind: 'char' | 'weapon', id: string) {
  const def = (kind === 'char' ? CHARS : WEAPONS).find((x) => x.id === id);
  if (!def || def.unlock.kind !== 'xu' || s.bank < def.unlock.cost || isUnlocked(s, kind, id, def.unlock)) return false;
  s.bank -= def.unlock.cost;
  (kind === 'char' ? s.chars : s.weapons).push(id);
  persist(s);
  return true;
}

export function buyPerk(s: Save, id: string) {
  const p = PERKS.find((x) => x.id === id), lv = s.perks[id] ?? 0;
  if (!p || lv >= p.cost.length || s.bank < p.cost[lv]) return false;
  s.bank -= p.cost[lv];
  s.perks[id] = lv + 1;
  persist(s);
  return true;
}

export function award(s: Save, id: string): Achievement | null {
  const a = ACH[id];
  if (!a || s.ach.includes(id)) return null;
  s.ach.push(id);
  s.bank += a.reward;
  persist(s);
  return a;
}
