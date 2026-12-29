import { ACH, type Achievement } from '../data/achievements';
import { CHARS, PERKS, WEAPONS, type Unlock } from '../data/loadout';
import type { RunData } from './run';

export interface RunLog { date: string; mode: string; win: boolean; rank: string; days: number; score: number; char: string; weapon: string; week: number; heat: number }
export interface Totals { cleaned: number; kills: number; dishes: number; ults: number; runs: number; wins: number; bestDay: number; bestScore: number; perfectCalls: number; parries: number; early: number; events: number; pets: number }
export interface Save {
  tower?: Partial<import('../../tower/game/meta').Save>; hat?: string; hats?: string[]; v: 3; bank: number; perks: Record<string, number>; chars: string[]; weapons: string[]; char: string; weapon: string;
  heat: number; heatMax: number; ach: string[]; total: Totals; daily: Record<string, number>; seen: string[]; helped: boolean; run: RunData | null; tutorial: boolean; history: RunLog[];
}

export const FUSION_KEY = 'mch-fusion-v1';
const KEY = FUSION_KEY;
const fresh = (): Save => ({
  v: 3, bank: 0, perks: Object.fromEntries(PERKS.map((p) => [p.id, 0])), chars: ['ti'], weapons: ['broom'], char: 'ti', weapon: 'broom',
  heat: 0, heatMax: 0, ach: [], total: { cleaned: 0, kills: 0, dishes: 0, ults: 0, runs: 0, wins: 0, bestDay: 0, bestScore: 0, perfectCalls: 0, parries: 0, early: 0, events: 0, pets: 0 },
  daily: {}, seen: [], helped: false, run: null, tutorial: false, history: [],
});

const num = (x: unknown) => Math.max(0, Math.floor(Number(x) || 0));

// A save object owns only fields it changed. Never clobber another mode's checkpoint
// or wallet merely because a stale tab updates an unrelated achievement.
const bases=new WeakMap<Save,Save>();
const dup=<T,>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
const eql=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const remember=(s:Save)=>{bases.set(s,dup(s));return s;};
export function loadSave(): Save {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem('mch-overdrive-v3');
    if (raw) {
      const d = JSON.parse(raw) as Partial<Save>;
      return remember({ ...base, ...d, perks: { ...base.perks, ...(d.perks ?? {}) }, total: { ...base.total, ...(d.total ?? {}) }, bank: num(d.bank) });
    }
  } catch { /* private mode */ }
  return remember(base);
}

export function persist(s: Save) {try{
 const base=bases.get(s)??fresh(),raw=localStorage.getItem(KEY),remote=raw?({...fresh(),...JSON.parse(raw)} as Save):base;
 if(!eql(remote,base)){
  // Three-way: untouched local fields always follow disk. The hot path has no storage event loop.
  const merged={...remote} as Save;
  for(const k of Object.keys(s) as (keyof Save)[]){if(!eql(s[k],base[k]))(merged as unknown as Record<string,unknown>)[k]=s[k];}
  merged.bank=Math.max(0,remote.bank+s.bank-base.bank);
  for(const k of ['seen','chars','weapons','hats','ach'] as const)merged[k]=[...new Set([...(remote[k]??[]),...(s[k]??[])])];
  merged.perks={...remote.perks};for(const [id,lv] of Object.entries(s.perks))merged.perks[id]=Math.max(merged.perks[id]??0,lv);
  merged.daily={...remote.daily};for(const [id,score] of Object.entries(s.daily))merged.daily[id]=Math.max(merged.daily[id]??0,score);
  merged.total={...remote.total};for(const k of Object.keys(s.total) as (keyof Totals)[])merged.total[k]=k==='bestDay'||k==='bestScore'?Math.max(s.total[k],remote.total[k]):remote.total[k]+Math.max(0,s.total[k]-base.total[k]);
  merged.heatMax=Math.max(s.heatMax,remote.heatMax);
  if(!eql(remote.history,base.history)&&!eql(s.history,base.history)){let common=s.history.findIndex(h=>base.history.some(old=>eql(h,old)));if(common<0)common=s.history.length;merged.history=[...s.history.slice(0,common),...remote.history].slice(0,20);}
  if(!eql(remote.run,base.run)&&base.run&&(!s.run||s.run.seed===base.run.seed)){
   // An old Daily/menu/Week must not clear a new Week or restore a run finished elsewhere.
   if(!remote.run||remote.run.seed!==base.run.seed||eql(s.run,base.run)||!s.run||s.run.week<remote.run.week||s.run.week===remote.run.week&&s.run.path.length<remote.run.path.length)merged.run=remote.run;}
  Object.assign(s,merged);
 }
 localStorage.setItem(KEY,JSON.stringify(s));bases.set(s,dup(s));
 }catch{/* private mode / storage quota */}}
export function syncSaved(s:Save){persist(s); }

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
