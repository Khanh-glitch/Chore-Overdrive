import * as THREE from 'three';
import { G } from '../game/gfx/toon';
import type { Room } from '../game/world/room';
type C3 = [number, number, number];
interface Theme { lit: C3; shd: C3; rim: C3; sky: C3; warm: number; sat: number; shaft: number }

/** Same flat, different hour. Only shared uniforms move, so switching costs nothing. */
export const THEMES = {
  chieu: { lit: [1.2, 1.06, 0.8], shd: [0.84, 0.72, 0.74], rim: [1, 0.83, 0.52], sky: [1.12, 1.12, 1.12], warm: 1, sat: 1.12, shaft: 1 },
  trua: { lit: [1.2, 1.17, 1.04], shd: [0.84, 0.85, 0.94], rim: [1, 0.97, 0.84], sky: [0.98, 1.16, 1.32], warm: 0.3, sat: 1.14, shaft: 0.7 },
  toi: { lit: [0.64, 0.78, 1.18], shd: [0.52, 0.5, 0.76], rim: [0.62, 0.82, 1.25], sky: [0.24, 0.29, 0.64], warm: 0, sat: 1.1, shaft: 0.4 },
  mua: { lit: [0.88, 0.98, 1.06], shd: [0.68, 0.74, 0.86], rim: [0.8, 0.96, 1.12], sky: [0.58, 0.69, 0.84], warm: 0, sat: 0.98, shaft: 0.2 },
  hong: { lit: [1.3, 0.92, 0.84], shd: [0.82, 0.63, 0.82], rim: [1.15, 0.7, 0.74], sky: [1.18, 0.82, 0.94], warm: 1, sat: 1.17, shaft: 1.1 },
  tiec: { lit: [1.04, 0.74, 1.2], shd: [0.63, 0.5, 0.82], rim: [1.15, 0.52, 1.25], sky: [0.42, 0.26, 0.62], warm: 0, sat: 1.22, shaft: 0.45 },
} satisfies Record<string, Theme>;
export type ThemeName = keyof typeof THEMES;


const v=new THREE.Vector3();
export function daylight(room:Room,day:number){const id:ThemeName[]=['chieu','trua','mua','toi','hong','tiec','chieu'];const t=THEMES[id[(day-1)%7]];const w=.26;
 G.uLit.value.lerp(v.set(...t.lit),w);G.uShd.value.lerp(v.set(...t.shd),w);G.uRimC.value.lerp(v.set(...t.rim),w);room.sky.material.uniforms.uC.value.lerp(v.set(...t.sky),w);
}