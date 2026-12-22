export type Act = 'atk' | 'dash' | 'ult' | 'next' | 'ok' | 'pause' | 'p1' | 'p2' | 'p3' | 'left' | 'right';

const KEYS: Record<string, Act[]> = {
  KeyJ: ['atk'], Space: ['dash', 'ok'], KeyK: ['dash'], ShiftLeft: ['dash'], KeyF: ['ult'], KeyL: ['ult'], KeyR: ['ult'],
  KeyQ: ['next'], KeyE: ['next'], Tab: ['next'], Enter: ['ok'], NumpadEnter: ['ok'], Escape: ['pause'], KeyP: ['pause'],
  Digit1: ['p1'], Digit2: ['p2'], Digit3: ['p3'], Numpad1: ['p1'], Numpad2: ['p2'], Numpad3: ['p3'], ArrowLeft: ['left'], ArrowRight: ['right'], KeyA: ['left'], KeyD: ['right'],
};

/** Keyboard + mouse + touch + gamepad, with a short buffer so inputs made during hitstop are never eaten. */
export class Input {
  private keys = new Set<string>();
  private buf: Partial<Record<Act, number>> = {};
  touch = { x: 0, y: 0 };
  private pad = { x: 0, y: 0 };
  private padPrev: boolean[] = [];
  onPress: ((a: Act) => void) | null = null;

  attach(canvas: HTMLElement) {
    const down = (e: KeyboardEvent) => {
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      KEYS[e.code]?.forEach((a) => this.press(a));
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => this.keys.clear();
    const mouse = (e: PointerEvent) => { if (e.pointerType === 'mouse') this.press(e.button === 2 ? 'dash' : 'atk'); };
    const ctx = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    canvas.addEventListener('pointerdown', mouse); canvas.addEventListener('contextmenu', ctx);
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur);
      canvas.removeEventListener('pointerdown', mouse); canvas.removeEventListener('contextmenu', ctx);
    };
  }

  press(a: Act) { this.buf[a] = performance.now(); this.onPress?.(a); }

  /** Consume a buffered press. */
  take(a: Act, within = 170) {
    const t = this.buf[a];
    if (t === undefined || performance.now() - t > within) return false;
    delete this.buf[a];
    return true;
  }

  flush() { this.buf = {}; }

  poll() {
    const g = navigator.getGamepads?.().find((p) => p?.connected);
    if (!g) { this.pad.x = this.pad.y = 0; return; }
    const dz = (v: number) => (Math.abs(v) < 0.2 ? 0 : v);
    this.pad.x = dz(g.axes[0] ?? 0); this.pad.y = dz(g.axes[1] ?? 0);
    const map: [number, Act[]][] = [[0, ['dash', 'ok']], [1, ['dash']], [2, ['atk', 'p1']], [3, ['ult', 'p2']], [4, ['next']], [5, ['next', 'p3']], [9, ['pause', 'ok']], [14, ['left']], [15, ['right']]];
    for (const [i, acts] of map) { const d = !!g.buttons[i]?.pressed; if (d && !this.padPrev[i]) acts.forEach((a) => this.press(a)); this.padPrev[i] = d; }
  }

  /** x right, y towards the camera; length <= 1 */
  axis(out: { x: number; y: number }) {
    const k = (...c: string[]) => (c.some((q) => this.keys.has(q)) ? 1 : 0);
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.touch.x + this.pad.x;
    let y = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.touch.y + this.pad.y;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    out.x = x; out.y = y;
    return Math.min(1, l);
  }

  held(code: string) { return this.keys.has(code); }
}

export const input = new Input();
