import { useSyncExternalStore } from 'react';

export type Screen = 'load' | 'title' | 'intro' | 'play' | 'upgrade' | 'ult' | 'mom' | 'win' | 'lose' | 'pause' | 'error';
export interface Pick { id: string; name: string; desc: string; tag: string; hue: string; pair?: string }
export interface Banner { id: number; kicker: string; title: string; hue: string; side?: 'left' | 'right' | 'mid' }
export interface Result { win: boolean; rank: string; score: number; clean: number; timeLeft: number; best: number; combo: number; ults: number; reason: string; perks: string[] }

export interface Hud {
  screen: Screen;
  progress: number;
  time: number;
  rage: number;
  ready: boolean;
  combo: number;
  clean: number;
  /** remaining trash / stains / dishes */
  left: [number, number, number];
  zones: [number, number, number];
  ult: 0 | 1 | 2;
  perks: string[];
  picks: Pick[] | null;
  pickIndex: number;
  banner: Banner | null;
  chat: { from: string; text: string; id: number } | null;
  caption: { text: string; id: number; big?: boolean; hue?: string } | null;
  toast: { text: string; sub?: string; id: number } | null;
  scan: (boolean | null)[] | null;
  result: Result | null;
  volume: number;
  calm: boolean;
  hint: boolean;
  error: string;
}

const initial: Hud = {
  screen: 'load', progress: 0, time: 180, rage: 0, ready: false, combo: 0, clean: 0, left: [0, 0, 0], zones: [0, 0, 0], ult: 0, perks: [], picks: null, pickIndex: 1,
  banner: null, chat: null, caption: null, toast: null, scan: null, result: null, volume: 0.9, calm: false, hint: true, error: '',
};

let state = initial;
const subs = new Set<() => void>();
let uid = 1;

export const hud = {
  get: () => state,
  set(p: Partial<Hud>) {
    let dirty = false;
    for (const k in p) if (!Object.is(state[k as keyof Hud], p[k as keyof Hud])) { dirty = true; break; }
    if (!dirty) return;
    state = { ...state, ...p };
    subs.forEach((f) => f());
  },
  id: () => ++uid,
  toast(text: string, sub?: string) { hud.set({ toast: { text, sub, id: ++uid } }); },
  caption(text: string | null, big = false, hue?: string) { hud.set({ caption: text ? { text, big, hue, id: ++uid } : null }); },
};

export function useHud<T>(sel: (h: Hud) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state));
}
