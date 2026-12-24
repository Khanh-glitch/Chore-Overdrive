import * as THREE from 'three';
import type { Hero } from '../actors/hero';
import { CHAR } from '../data/loadout';
import { rgb } from '../gfx/geo';

/** Painted vertex colours of the original outfit: shirt, shorts, gloves (lit / shade pairs). */
const SRC = [0xfffaf0, 0xb4abd2, 0x2f45b0, 0x1d2468, 0xffd426, 0xe58a14].map((c) => rgb(c));
const same = (a: ArrayLike<number>, i: number, c: number[]) => Math.abs(a[i] - c[0]) < 0.012 && Math.abs(a[i + 1] - c[1]) < 0.012 && Math.abs(a[i + 2] - c[2]) < 0.012;

/** Same skinned body, new wardrobe: recolour the baked vertex paint per character. */
export function dressHero(hero: Hero, id: string) {
  const def = CHAR[id] ?? CHAR.ti;
  const to = def.colors.map((c) => rgb(c));
  hero.root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    const geo = m.geometry, col = geo.getAttribute('aCol') as THREE.BufferAttribute | undefined, shd = geo.getAttribute('aShd') as THREE.BufferAttribute | undefined;
    if (!col || !shd) return;
    const orig = (geo.userData.paint ??= { c: Float32Array.from(col.array as Float32Array), s: Float32Array.from(shd.array as Float32Array) }) as { c: Float32Array; s: Float32Array };
    const c = col.array as Float32Array, s = shd.array as Float32Array;
    c.set(orig.c); s.set(orig.s);
    for (let i = 0; i < orig.c.length; i += 3) for (let k = 0; k < 6; k += 2) if (same(orig.c, i, SRC[k])) { c.set(to[k], i); s.set(to[k + 1], i); break; }
    col.needsUpdate = true; shd.needsUpdate = true;
  });
}
