/** Every number a build can bend. Base values reproduce the original broom feel exactly. */
export interface Stats {
  speed: number; range: number; arc: number; damage: number; attackSpeed: number; rage: number;
  dash: number; dashCd: number; dashes: number; scoop: boolean;
  blade: number; fold: number; spin: boolean; crit: number; critMul: number; sureCrit3: boolean; bubbleBomb: number;
  wash: number; scrub: number; magnet: number; cursed: boolean; rug: boolean; ally: boolean;
  time: number; timeRate: number; coin: number; hpMax: number; shield: number; startShield: boolean;
  fan: number; rain: number; waterTrail: number; fireTrail: number; pressure: number; firework: boolean;
  zap: number; chain: number; orbit: number; shout: number; robot: number; comboWindow: number; comboBoost: boolean;
  momHint: boolean; bossDmg: number; enemySlow: number; stench: boolean; reroll: number; durian: number; stunThird: boolean;
}

export const baseStats = (): Stats => ({
  speed: 1, range: 1, arc: 1, damage: 1, attackSpeed: 1, rage: 1,
  dash: 1, dashCd: 1, dashes: 1, scoop: false,
  blade: 0, fold: 0, spin: false, crit: 0.04, critMul: 2, sureCrit3: false, bubbleBomb: 0,
  wash: 1, scrub: 1, magnet: 0, cursed: false, rug: false, ally: false,
  time: 0, timeRate: 1, coin: 1, hpMax: 0, shield: 0, startShield: false,
  fan: 0, rain: 0, waterTrail: 0, fireTrail: 0, pressure: 0, firework: false,
  zap: 0, chain: 0, orbit: 0, shout: 0, robot: 0, comboWindow: 2.6, comboBoost: false,
  momHint: false, bossDmg: 1, enemySlow: 0, stench: false, reroll: 0, durian: 0, stunThird: false,
});
