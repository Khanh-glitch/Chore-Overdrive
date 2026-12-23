/** Keyboard, mouse, gamepad and touch folded into buffered actions. */
export type Action = 'attack' | 'mop' | 'dash' | 'u1' | 'u2' | 'u3' | 'u4' | 'u5' | 'pause' | 'skip' | 'use' | 'sms1' | 'sms2';
const KEYS: Record<string, Action> = { KeyJ: 'attack', KeyK: 'mop', Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash', Digit1: 'u1', Digit2: 'u2', Digit3: 'u3', Digit4: 'u4', Numpad4: 'u4', Digit5: 'u5', Numpad5: 'u5', Numpad1: 'u1', Numpad2: 'u2', Numpad3: 'u3', Escape: 'pause', KeyP: 'pause', Enter: 'skip', KeyE: 'use', KeyF: 'use', KeyN: 'sms1', KeyM: 'sms2' };
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];

export class Input {
  private down = new Set<string>(); held = new Set<Action>(); private buf = new Map<Action, number>(); private pad: boolean[] = [];
  touch = { x: 0, y: 0 }; enabled = true; onPress: ((a: Action) => void) | null = null; anyKey: (() => void) | null = null;
  private off: (() => void)[] = [];

  constructor(el: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, k: K, f: (e: WindowEventMap[K]) => void) => { t.addEventListener(k, f as EventListener, { passive: false }); this.off.push(() => t.removeEventListener(k, f as EventListener)); };
    on(window, 'keydown', (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (MOVE.includes(e.code) || (e.code === 'Space' && tag !== 'BUTTON')) e.preventDefault();
      if (e.repeat) return; this.anyKey?.(); this.down.add(e.code); const a = KEYS[e.code];
      if (a && !(e.code === 'Enter' && tag === 'BUTTON') && !(e.code === 'Space' && tag === 'BUTTON')) this.press(a);
    });
    on(window, 'keyup', (e) => { this.down.delete(e.code); const a = KEYS[e.code]; if (a) this.held.delete(a); });
    on(window, 'blur', () => { this.down.clear(); this.held.clear(); });
    on(el, 'pointerdown', (e) => { if (e.pointerType !== 'mouse') return; this.anyKey?.(); if (e.button === 0) this.press('attack'); if (e.button === 2) this.press('mop'); });
    on(window, 'pointerup', (e) => { if (e.button === 0) this.held.delete('attack'); if (e.button === 2) this.held.delete('mop'); });
    on(el, 'contextmenu', (e) => e.preventDefault());
  }
  dispose() { this.off.forEach((f) => f()); }
  press(a: Action) { this.held.add(a); this.buf.set(a, performance.now()); this.onPress?.(a); }
  release(a: Action) { this.held.delete(a); }
  /** buffered input: a press made slightly early (e.g. during hitstop) still counts */
  take(a: Action, win = 190) { const t = this.buf.get(a); if (t === undefined || performance.now() - t > win) return false; this.buf.delete(a); return true; }
  clear() { this.buf.clear(); }
  /** forget everything held, e.g. when a menu takes over */
  reset() { this.buf.clear(); this.held.clear(); this.down.clear(); this.touch.x = this.touch.y = 0; }
  axis() {
    const d = (k: string) => (this.down.has(k) ? 1 : 0);
    let x = d('KeyD') + d('ArrowRight') - d('KeyA') - d('ArrowLeft') + this.touch.x, y = d('KeyS') + d('ArrowDown') - d('KeyW') - d('ArrowUp') + this.touch.y;
    const g = navigator.getGamepads?.()[0];
    if (g) {
      if (Math.hypot(g.axes[0], g.axes[1]) > 0.22) { x += g.axes[0]; y += g.axes[1]; }
      const map: [number, Action][] = [[2, 'attack'], [3, 'mop'], [0, 'dash'], [4, 'u1'], [6, 'u2'], [5, 'u3'], [9, 'pause'], [1, 'skip'], [7, 'use'], [11, 'u4'], [10, 'u5'], [14, 'sms1'], [15, 'sms2']];
      for (const [i, a] of map) { const p = !!g.buttons[i]?.pressed; if (p && !this.pad[i]) this.press(a); if (!p && this.pad[i]) this.held.delete(a); this.pad[i] = p; }
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
}
