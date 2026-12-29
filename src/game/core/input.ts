export type Btn = 'jump' | 'atk' | 'dash' | 'ult' | 'next' | 'u1' | 'u2' | 'u3' | 'u4' | 'u5' | 'pause' | 'ok' | 'mono' | 'early' | 'pet' | 'left' | 'right';

const KEYS: Record<string, Btn> = {
  KeyC: 'jump', KeyJ: 'atk', KeyK: 'dash', Space: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyR: 'ult', KeyL: 'ult', KeyQ: 'next', Tab: 'next',
  Digit1: 'u1', Digit2: 'u2', Digit3: 'u3', Digit4:'u4', Digit5:'u5', Escape: 'pause', KeyP: 'pause', Enter: 'ok', KeyV: 'mono', KeyE: 'early', KeyF: 'pet',
};
const PAD: [number, Btn][] = [[4,'jump'],[2, 'atk'], [0, 'dash'], [1, 'ult'], [3, 'next'], [9, 'pause']];

/** Keyboard + mouse + touch + gamepad with a short press buffer. */
export class Input {
  stick = { x: 0, y: 0 };
  touch = false;
  onAny: (b: Btn | 'any') => void = () => {};
  private down = new Set<string>();
  private held = new Set<Btn>();
  private buf = new Map<Btn, number>();
  private pad = new Set<Btn>();
  private off: (() => void)[] = [];

  constructor(el: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, e: K, f: (ev: WindowEventMap[K]) => void) => { t.addEventListener(e, f as EventListener, { passive: false }); this.off.push(() => t.removeEventListener(e, f as EventListener)); };
    on(window, 'keydown', (e) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' && e.code !== 'Escape') return;
      if (tag === 'BUTTON' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Tab')) {
        if (!this.eatTab) return;
        // mid-fight, a clicked HUD button must not steal the dash key
        (e.target as HTMLElement).blur(); e.preventDefault();
      }
      if (/^Arrow|^Space$/.test(e.code) || (e.code === 'Tab' && this.eatTab)) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code);
      const b = KEYS[e.code];
      if (b && !(e.code === 'Tab' && !this.eatTab)) this.press(b);
      this.onAny(b ?? 'any');
    });
    on(window, 'keyup', (e) => { this.down.delete(e.code); const b = KEYS[e.code]; if (b) this.held.delete(b); });
    on(window, 'blur', () => { this.down.clear(); this.held.clear(); });
    on(el, 'mousedown', (e) => { if (this.touch) return; const b: Btn = e.button === 2 ? 'dash' : 'atk'; this.press(b); this.onAny('any'); });
    on(window, 'mouseup', () => { this.held.delete('atk'); this.held.delete('dash'); });
    on(el, 'contextmenu', (e) => e.preventDefault());
    on(window, 'touchstart', () => { this.touch = true; });
  }
  /** Tab only belongs to the game while playing; menus keep native focus order. */
  eatTab = false;
  press(b: Btn) { this.buf.set(b, performance.now()); this.held.add(b); }
  release(b: Btn) { this.held.delete(b); }
  isHeld(b: Btn) { return this.held.has(b); }
  peek(b: Btn, ms = 220) { const t = this.buf.get(b); return t != null && performance.now() - t < ms; }
  take(b: Btn, ms = 220) { const ok = this.peek(b, ms); if (ok) this.buf.delete(b); return ok; }
  clear() { this.buf.clear(); }

  move() {
    const k = (a: string, b: string) => (this.down.has(a) || this.down.has(b) ? 1 : 0);
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x, y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.stick.y;
    const p = navigator.getGamepads?.()[0];
    if (p) {
      if (Math.hypot(p.axes[0], p.axes[1]) > 0.22) { x += p.axes[0]; y += p.axes[1]; }
      for (const [i, b] of PAD) { const d = p.buttons[i]?.pressed; if (d && !this.pad.has(b)) { this.pad.add(b); this.press(b); this.onAny(b); } else if (!d && this.pad.has(b)) { this.pad.delete(b); this.release(b); } }
    }
    const l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l, l: 1 } : { x, y, l };
  }
  dispose() { this.off.forEach((f) => f()); }
}
