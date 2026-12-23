/** New critters, bosses, pickups and props, built with the same modelling kit so they ink and shade like the rest. Fronts face +Z. */
import * as THREE from 'three';
import { Builder, toonMesh, weld } from '../render/builder';
import { LAYER } from '../render/toon';
import { slipper } from './props';

const build = (f: (b: Builder) => void) => { const b = new Builder(); f(b); return b.build(); };
const dyn = (g: THREE.BufferGeometry, outline = 2.2, spec = 0) => toonMesh(g, { layer: LAYER.DYNAMIC, outline, spec });
const eye = (b: Builder, x: number, y: number, z: number, r: number, tilt: number) => {
  b.ball(r, '#fff6e3', { x, y, z, sz: 0.5, seg: 10, line: 0.6 });
  b.ball(r * 0.48, '#0d0a14', { x: x * 0.92, y: y - r * 0.08, z: z + r * 0.46, sz: 0.5, seg: 8, line: 0 });
  b.box(r * 2, r * 0.38, r * 0.4, '#1c1428', { x, y: y + r * 1.05, z: z + r * 0.3, rz: tilt, r: 0.004, line: 0.2 });
};

/* ---------- enemies ---------- */
export const roachGeo = () => build((b) => {
  b.blob(0.16, '#7a3b22', 0.02, 1, { y: 0.1, sx: 0.78, sy: 0.45, sz: 1.35 });
  b.blob(0.1, '#9a5130', 0.02, 2, { y: 0.11, z: 0.2, sx: 1, sy: 0.55, sz: 0.8 });
  b.box(0.012, 0.012, 0.3, '#4a2214', { y: 0.172, z: -0.05, r: 0.004, line: 0 });
  eye(b, -0.04, 0.14, 0.27, 0.03, -0.35); eye(b, 0.04, 0.14, 0.27, 0.03, 0.35);
  for (const s of [-1, 1]) {
    b.tube([[s * 0.03, 0.15, 0.24], [s * 0.1, 0.3, 0.36], [s * 0.22, 0.32, 0.4]], 0.006, '#3a1a10', { line: 0.5, seg: 8, rad: 4 });
    for (const z of [0.1, -0.02, -0.14]) b.tube([[s * 0.09, 0.08, z], [s * 0.2, 0.12, z + 0.02], [s * 0.24, 0.005, z + 0.05]], 0.011, '#4a2214', { line: 0.7, seg: 6, rad: 5 });
  }
});
export const wingGeo = () => build((b) => { b.ball(0.12, '#f1d7a8', { sx: 0.5, sy: 0.05, sz: 1.25, x: 0.08, seg: 10, line: 0.7 }); });

export const mosquitoGeo = () => build((b) => {
  b.blob(0.07, '#3d3a58', 0.04, 3, { y: 0, z: 0 });
  b.ball(0.055, '#5a5578', { y: 0.02, z: 0.09 });
  eye(b, -0.035, 0.05, 0.13, 0.028, -0.5); eye(b, 0.035, 0.05, 0.13, 0.028, 0.5);
  b.add(weld(new THREE.ConeGeometry(0.012, 0.18, 6)), '#e3262e', { y: -0.01, z: 0.22, rx: Math.PI / 2, line: 0.8 });
  for (let i = 0; i < 4; i++) b.ball(0.05 - i * 0.007, i % 2 ? '#8a86a8' : '#3d3a58', { y: -0.02 - i * 0.012, z: -0.08 - i * 0.055, line: 0.6 });
  for (const s of [-1, 1]) for (const z of [0.03, -0.04]) b.tube([[s * 0.04, -0.02, z], [s * 0.14, -0.03, z - 0.02], [s * 0.16, -0.18, z]], 0.006, '#2a2740', { line: 0.5, seg: 6, rad: 4 });
});

export const sockGeo = () => build((b) => {
  b.tube([[0, 0.06, -0.12], [0, 0.16, -0.02], [0, 0.34, 0], [0, 0.5, -0.02]], 0.11, '#b9c49a', { seg: 16, rad: 10, grad: 0.2 });
  b.ball(0.115, '#8f9a70', { y: 0.06, z: -0.12 }); b.ball(0.12, '#c9d4aa', { y: 0.5, z: -0.02 });
  b.cyl(0.125, 0.125, 0.07, '#3a6fb0', { y: 0.45, z: -0.012 }); b.cyl(0.126, 0.126, 0.02, '#e2392f', { y: 0.4, z: -0.008 });
  eye(b, -0.052, 0.31, 0.11, 0.045, -0.4); eye(b, 0.052, 0.31, 0.11, 0.045, 0.4);
  b.box(0.11, 0.045, 0.03, '#2a1520', { y: 0.19, z: 0.1, r: 0.014 });
  for (const x of [-0.03, 0.02]) b.box(0.02, 0.022, 0.02, '#f4f0c8', { x, y: 0.208, z: 0.117, r: 0.004, line: 0.3 });
  for (let i = 0; i < 5; i++) b.blob(0.03, '#7a8a48', 0.1, i, { x: Math.cos(i * 1.7) * 0.11, y: 0.1 + i * 0.08, z: Math.sin(i * 1.7) * 0.1 - 0.03, line: 0.5 });
});

export const golemGeo = () => build((b) => {
  for (let i = 0; i < 11; i++) {
    const y = 0.08 + i * 0.085, r = 0.42 - Math.abs(i - 4) * 0.018, x = Math.sin(i * 2.1) * 0.035;
    b.lathe([[0, 0], [r * 0.55, 0], [r, 0.06], [r * 0.96, 0.085], [r * 0.5, 0.045], [0, 0.04]], i % 3 === 0 ? '#e8f0f4' : '#fbf8f0', { x, y, seg: 24 });
    b.torus(r * 0.93, 0.012, ['#2f7780', '#d8433a', '#2f6fb0'][i % 3], { x, y: y + 0.07, rx: Math.PI / 2, line: 0.2 });
  }
  b.lathe([[0, 0], [0.14, 0], [0.34, 0.22], [0.3, 0.24], [0, 0.2]], '#fbf8f0', { y: 1.02, seg: 24 });
  b.torus(0.31, 0.02, '#d8433a', { y: 1.21, rx: Math.PI / 2 });
  eye(b, -0.14, 0.58, 0.36, 0.085, -0.4); eye(b, 0.14, 0.58, 0.36, 0.085, 0.4);
  b.box(0.3, 0.09, 0.08, '#2a1520', { y: 0.34, z: 0.39, r: 0.035 });
  for (const s of [-1, 1]) {
    b.tube([[s * 0.36, 0.6, 0], [s * 0.66, 0.66, 0.08], [s * 0.7, 0.36, 0.16]], 0.055, '#d4d9e2', { seg: 10 });
    b.lathe([[0, 0], [0.1, 0], [0.16, 0.1], [0.13, 0.11], [0, 0.04]], '#2f6fb0', { x: s * 0.7, y: 0.24, z: 0.16, rx: s * 0.3, seg: 18 });
  }
  b.cyl(0.012, 0.012, 0.5, '#d4d9e2', { x: 0.12, y: 1.34, z: -0.05, rz: -0.4, line: 0.7 }); b.ball(0.05, '#d4d9e2', { x: 0.22, y: 1.57, z: -0.05, sy: 1.4 });
});

export const washerGeo = () => build((b) => {
  b.box(1.0, 1.08, 0.82, '#e9eef2', { y: 0.62, r: 0.08, grad: 0.15 });
  b.box(1.02, 0.2, 0.84, '#8fd0e6', { y: 1.08, r: 0.05 });
  for (const x of [-0.3, -0.12]) b.cyl(0.055, 0.055, 0.05, '#e2392f', { x, y: 1.08, z: 0.43, rx: Math.PI / 2 });
  b.box(0.3, 0.09, 0.03, '#1c1828', { x: 0.23, y: 1.08, z: 0.43, r: 0.02 });
  b.torus(0.3, 0.07, '#b9c0cc', { y: 0.55, z: 0.41 });
  b.cyl(0.25, 0.25, 0.04, '#2b2460', { y: 0.55, z: 0.4, rx: Math.PI / 2, seg: 28 });
  for (let i = 0; i < 9; i++) b.add(new THREE.ConeGeometry(0.045, 0.13, 4), '#fff6e3', { x: Math.cos(i * 0.698) * 0.2, y: 0.55 + Math.sin(i * 0.698) * 0.2, z: 0.45, rz: i * 0.698 + Math.PI / 2, line: 0.6 });
  eye(b, -0.2, 0.95, 0.43, 0.075, -0.45); eye(b, 0.2, 0.95, 0.43, 0.075, 0.45);
  for (const s of [-1, 1]) { b.box(0.2, 0.12, 0.3, '#5a5270', { x: s * 0.3, y: 0.04, z: 0.05, r: 0.04 }); b.tube([[s * 0.5, 0.75, 0], [s * 0.78, 0.85, 0.1], [s * 0.82, 0.55, 0.3]], 0.05, '#8d97a5', { seg: 10 }); b.blob(0.13, s > 0 ? '#d9563f' : '#4a6fa5', 0.2, s * 3 + 5, { x: s * 0.82, y: 0.48, z: 0.32 }); }
  b.blob(0.22, '#f4efe6', 0.24, 9, { y: 1.26, sy: 0.55 }); b.blob(0.14, '#f0b43c', 0.24, 2, { x: 0.2, y: 1.3, sy: 0.5 });
});

/* ---------- pickups ---------- */
export type PickupKind = 'banhmi' | 'trada' | 'xu' | 'dongho' | 'namcham' | 'depvang' | 'com';
export const PICKUP_ICON: Record<PickupKind, string> = { banhmi: '🥖', trada: '🧋', xu: '🪙', dongho: '⏰', namcham: '🧲', depvang: '🩴', com: '🍚' };
export function pickupMesh(k: PickupKind): THREE.Mesh {
  if (k === 'depvang') { const m = dyn(slipper(true, '#ffc928', 1.6), 2.2, 1); m.rotation.x = -0.6; return m; }
  return dyn(build((b) => {
    if (k === 'banhmi') { b.blob(0.09, '#e6a84e', 0.03, 1, { sx: 2.2, sy: 0.8 }); b.box(0.32, 0.025, 0.1, '#6ba554', { y: 0.05, z: 0.02, r: 0.01 }); b.box(0.3, 0.025, 0.11, '#e2392f', { y: 0.07, z: 0.01, r: 0.01 }); b.blob(0.075, '#f0bc62', 0.03, 4, { y: 0.1, sx: 2.3, sy: 0.55 }); }
    if (k === 'trada') { b.lathe([[0, -0.11], [0.065, -0.11], [0.085, 0.11], [0.07, 0.11], [0.055, -0.09], [0, -0.09]], '#d9f4ff', { seg: 14 }); b.cyl(0.072, 0.058, 0.15, '#c98f3f', { y: -0.01, seg: 14 }); for (let i = 0; i < 3; i++) b.box(0.045, 0.045, 0.045, '#eafcff', { x: Math.cos(i * 2.1) * 0.03, y: 0.08 + i * 0.012, z: Math.sin(i * 2.1) * 0.03, ry: i }); b.cyl(0.01, 0.01, 0.2, '#e2392f', { x: 0.03, y: 0.14, rz: -0.3 }); }
    if (k === 'xu') { b.cyl(0.14, 0.14, 0.04, '#ffc928', { rx: Math.PI / 2, seg: 22 }); b.torus(0.11, 0.012, '#c98a18', { z: 0.024 }); b.box(0.06, 0.06, 0.02, '#8a5a10', { z: 0.022, rz: Math.PI / 4 }); b.torus(0.11, 0.012, '#c98a18', { z: -0.024 }); }
    if (k === 'dongho') { b.cyl(0.13, 0.13, 0.08, '#e2453a', { rx: Math.PI / 2, seg: 20 }); b.cyl(0.1, 0.1, 0.02, '#fff6e3', { z: 0.045, rx: Math.PI / 2, seg: 20 }); b.box(0.014, 0.07, 0.01, '#1c1428', { y: 0.03, z: 0.062 }); b.box(0.05, 0.014, 0.01, '#1c1428', { x: 0.022, z: 0.062 }); for (const s of [-1, 1]) b.ball(0.05, '#ffc928', { x: s * 0.085, y: 0.13 }); }
    if (k === 'namcham') { b.torus(0.1, 0.045, '#e2392f', { arc: Math.PI }); for (const s of [-1, 1]) b.box(0.09, 0.08, 0.09, '#d4d9e2', { x: s * 0.1, y: -0.045 }); }
    if (k === 'com') { b.lathe([[0, 0], [0.06, 0], [0.13, 0.09], [0.11, 0.09], [0, 0.03]], '#2f6fb0', { seg: 18 }); b.blob(0.1, '#fdfaf0', 0.06, 3, { y: 0.09, sy: 0.6 }); b.ball(0.03, '#e2603f', { y: 0.16, x: 0.02 }); b.box(0.09, 0.02, 0.05, '#4f9a4a', { x: -0.04, y: 0.15, rz: 0.3 }); }
  }), 2.2, 0.7);
}

/* ---------- companions, auto-weapons, cast ---------- */
export const robotMesh = () => dyn(build((b) => {
  b.lathe([[0, 0.02], [0.24, 0.02], [0.26, 0.05], [0.25, 0.11], [0.2, 0.13], [0, 0.13]], '#3a3448', { seg: 26 });
  b.lathe([[0, 0.13], [0.12, 0.13], [0.1, 0.16], [0, 0.165]], '#d9c8ff', { seg: 20 });
  for (const s of [-1, 1]) b.ball(0.025, '#7dff9a', { x: s * 0.06, y: 0.1, z: 0.235, line: 0.4 });
  b.cyl(0.006, 0.006, 0.14, '#d4d9e2', { y: 0.23, z: -0.08 }); b.ball(0.025, '#e2392f', { y: 0.31, z: -0.08 });
}), 2.2, 1);

export const bladeMesh = () => dyn(build((b) => {
  b.box(0.12, 0.018, 0.5, '#7fc0c4', { z: 0.05, r: 0.008, ry: 0 }); b.ball(0.07, '#e9e2d2', { z: -0.2, sy: 0.6 });
}), 2.2, 0.6);

export const catMesh = () => {
  const root = new THREE.Group(), c = '#221c30', c2 = '#f0b43c';
  const body = dyn(build((b) => {
    b.blob(0.17, c, 0.02, 1, { y: 0.19, sx: 0.85, sy: 0.95, sz: 1.3 });
    for (const s of [-1, 1]) for (const z of [0.13, -0.12]) b.cyl(0.04, 0.035, 0.16, c, { x: s * 0.09, y: 0.08, z });
    b.tube([[0, 0.24, -0.2], [0, 0.34, -0.33], [0.04, 0.52, -0.32], [0.1, 0.56, -0.25]], 0.032, c, { seg: 14 });
    b.blob(0.13, c, 0.01, 2, { y: 0.39, z: 0.18, sx: 1.12 });
    for (const s of [-1, 1]) { b.add(weld(new THREE.ConeGeometry(0.05, 0.11, 4)), c, { x: s * 0.085, y: 0.52, z: 0.17, rz: -s * 0.3 }); b.ball(0.036, c2, { x: s * 0.052, y: 0.41, z: 0.29, sz: 0.4 }); b.box(0.01, 0.045, 0.012, '#0d0a14', { x: s * 0.05, y: 0.41, z: 0.305, r: 0.003, line: 0 }); b.box(0.09, 0.02, 0.02, '#0d0a14', { x: s * 0.052, y: 0.445, z: 0.3, rz: s * 0.25, line: 0 }); }
    b.ball(0.015, '#e2603f', { y: 0.37, z: 0.31 }); b.torus(0.085, 0.018, '#e3262e', { y: 0.3, z: 0.13, rx: 1.15 }); b.ball(0.028, '#ffc928', { y: 0.245, z: 0.22 });
  }), 2.4);
  root.add(body); return root;
};

export const motorbikeMesh = () => dyn(build((b) => {
  for (const z of [-0.62, 0.62]) { b.torus(0.24, 0.07, '#1c1828', { y: 0.31, z, ry: Math.PI / 2 }); b.cyl(0.09, 0.09, 0.1, '#d4d9e2', { y: 0.31, z, rz: Math.PI / 2 }); }
  b.box(0.3, 0.26, 0.85, '#c8322b', { y: 0.55, z: -0.1, r: 0.11 }); b.box(0.26, 0.09, 0.6, '#1c1828', { y: 0.73, z: -0.22, r: 0.04 });
  b.box(0.34, 0.44, 0.14, '#e9e2d2', { y: 0.62, z: 0.42, rx: -0.4, r: 0.07 }); b.box(0.2, 0.2, 0.16, '#c8322b', { y: 0.96, z: 0.47, r: 0.07 }); b.ball(0.07, '#fff6c9', { y: 0.95, z: 0.56 });
  b.cyl(0.02, 0.02, 0.62, '#d4d9e2', { y: 1.06, z: 0.4, rz: Math.PI / 2 }); for (const s of [-1, 1]) { b.cyl(0.028, 0.028, 0.12, '#1c1828', { x: s * 0.33, y: 1.06, z: 0.4, rz: Math.PI / 2 }); b.cyl(0.02, 0.02, 0.62, '#b9c0cc', { x: s * 0.09, y: 0.6, z: 0.57, rx: -0.33 }); }
  b.box(0.3, 0.2, 0.3, '#5a5270', { y: 0.36, z: 0.02, r: 0.05 }); b.cyl(0.045, 0.06, 0.62, '#b9c0cc', { x: 0.2, y: 0.3, z: -0.38, rx: Math.PI / 2 });
  b.box(0.34, 0.26, 0.28, '#f0b43c', { y: 0.82, z: -0.66, r: 0.03 }); b.blob(0.14, '#6ba554', 0.3, 5, { y: 1.0, z: -0.66, sy: 0.7 });
}), 2.6, 0.9);

export const dusterMesh = () => dyn(build((b) => {
  b.cyl(0.016, 0.018, 0.7, '#c98f3f', { y: -0.12 }); b.cyl(0.024, 0.024, 0.07, '#e3262e', { y: -0.45 });
  const cols = ['#c8572c', '#2b2740', '#e8a13a', '#8a3a20', '#f0d9a0'];
  for (let i = 0; i < 46; i++) { const a = i * 2.4, t = i / 46, g = new THREE.SphereGeometry(1, 6, 5); g.scale(0.022, 0.13, 0.008); g.translate(0, 0.09, 0); b.add(g, cols[i % 5], { y: 0.2 + t * 0.44, ry: a, rx: 0.95 - t * 0.6, line: 0.6 }); }
}), 2);

export const swatterMesh = () => dyn(build((b) => {
  b.cyl(0.018, 0.022, 0.42, '#1c1828', { y: -0.12 }); b.cyl(0.026, 0.026, 0.14, '#ffc928', { y: -0.28 });
  b.torus(0.17, 0.022, '#ffc928', { y: 0.34, sy: 1.25 });
  for (let i = -3; i <= 3; i++) { b.box(0.006, 0.4 - Math.abs(i) * 0.04, 0.006, '#d4d9e2', { x: i * 0.045, y: 0.34, line: 0.25 }); b.box(0.3 - Math.abs(i) * 0.03, 0.006, 0.006, '#d4d9e2', { y: 0.34 + i * 0.055, line: 0.25 }); }
}), 2, 0.8);

export const bigSlipperMesh = (color = '#f4e7bb', scale = 1) => dyn(slipper(true, color, scale), 2.2);
export const vaseMesh = () => dyn(build((b) => { b.lathe([[0, 0], [0.07, 0], [0.12, 0.08], [0.11, 0.17], [0.045, 0.27], [0.065, 0.34], [0.05, 0.34], [0, 0.3]], '#2f6fb0', { seg: 22 }); for (let i = 0; i < 5; i++) b.ball(0.04, i % 2 ? '#ff6fae' : '#ffc928', { x: Math.cos(i * 1.3) * 0.06, y: 0.45 + (i % 3) * 0.04, z: Math.sin(i * 1.3) * 0.06 }); for (let i = 0; i < 3; i++) b.cyl(0.006, 0.006, 0.18, '#4f8a4a', { x: (i - 1) * 0.03, y: 0.38, rz: (1 - i) * 0.2 }); }), 2.2, 1);

export const shardPlate = () => dyn(build((b) => { b.lathe([[0, 0], [0.09, 0], [0.19, 0.035], [0.195, 0.045], [0.09, 0.02], [0, 0.018]], '#fbf8f0', { seg: 22 }); b.torus(0.17, 0.012, '#d8433a', { y: 0.038, rx: Math.PI / 2 }); }), 2.2, 0.8);
