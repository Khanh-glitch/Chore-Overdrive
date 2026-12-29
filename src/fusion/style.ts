/** Độ Cháy: rewards variety and punishes standing still. The initials are the grade. */
export const RANKS = [
  { id: 'D', name: 'Dọn cho có', col: '#cfc8dc', mult: 1 },
  { id: 'C', name: 'Cũng tạm', col: '#7fe0c0', mult: 1.2 },
  { id: 'B', name: 'Bén rồi đó', col: '#6fb6ff', mult: 1.5 },
  { id: 'A', name: 'Ảo thật đấy', col: '#ffb03a', mult: 1.9 },
  { id: 'S', name: 'Sạch kinh hồn', col: '#ff6a55', mult: 2.4 },
  { id: 'SS', name: 'Sạch sởn gai ốc', col: '#ff62b2', mult: 3 },
  { id: 'SSS', name: 'Con nhà người ta', col: '#ffd426', mult: 4 },
] as const;

const DECAY = [3, 5, 7.5, 11, 15, 20, 26];

export class Style {
  v = 0;
  best = 0;
  gain = 1;
  private hold = 0;
  private recent: string[] = [];

  get rank() { return Math.min(6, Math.floor(this.v / 100)); }
  get mult() { return RANKS[this.rank].mult; }
  /** progress inside the current grade */
  get k() { return this.v >= 699 ? 1 : (this.v % 100) / 100; }

  reset() { this.v = 0; this.best = 0; this.hold = 0; this.recent = []; }
  /** Repeating one move pays less and less, so mixing the kit is what climbs. */
  add(kind: string, x: number) {
    let same = 0;
    for (const r of this.recent) if (r === kind) same++;
    this.recent.push(kind); if (this.recent.length > 6) this.recent.shift();
    this.v = Math.min(699.9, this.v + (x * this.gain) / (1 + same * 0.4));
    this.hold = 1.2; this.best = Math.max(this.best, this.rank);
  }
  drop(x: number) { this.v = Math.max(0, this.v - x); }
  update(dt: number) { this.hold -= dt; if (this.hold <= 0) this.v = Math.max(0, this.v - DECAY[this.rank] * dt); }
}
