/** New critters, bosses, pickups and props, built with the same modelling kit so they ink and shade like the rest. Fronts face +Z. */
import * as THREE from 'three';
import { Builder, weld } from './enemyGeometryBuilder';

const build = (f: (b: Builder) => void) => { const b = new Builder(); f(b); return b.build(); };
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

export const cookerGeo = () => build((b) => {
  b.lathe([[0, 0], [0.36, 0], [0.46, 0.06], [0.51, 0.3], [0.48, 0.6], [0.43, 0.65], [0, 0.65]], '#f4efe6', { y: 0.07, seg: 28 });
  b.torus(0.47, 0.018, '#c9b08a', { y: 0.6, rx: Math.PI / 2 });
  b.lathe([[0, 0], [0.45, 0], [0.42, 0.09], [0.28, 0.19], [0, 0.23]], '#d8433a', { y: 0.76, seg: 28, rz: 0.08 });
  b.ball(0.085, '#2b2632', { x: -0.02, y: 1.02 });
  b.box(0.4, 0.17, 0.08, '#3b3f4a', { y: 0.27, z: 0.47, r: 0.03 });
  b.ball(0.035, '#ff3b30', { x: -0.1, y: 0.27, z: 0.52 }); b.ball(0.035, '#ffd426', { x: 0.1, y: 0.27, z: 0.52 });
  eye(b, -0.16, 0.52, 0.45, 0.085, -0.45); eye(b, 0.16, 0.52, 0.45, 0.085, 0.45);
  b.box(0.2, 0.06, 0.05, '#2a1520', { y: 0.4, z: 0.49, r: 0.02 });
  for (const s of [-1, 1]) {
    b.tube([[s * 0.46, 0.42, 0], [s * 0.66, 0.48, 0.05], [s * 0.48, 0.6, 0]], 0.042, '#2b2632', { seg: 10 });
    b.box(0.17, 0.11, 0.22, '#2b2632', { x: s * 0.24, y: 0.04, r: 0.03 });
  }
  for (let i = 0; i < 16; i++) b.blob(0.05, '#fff8ee', 0.12, i, { x: Math.cos(i * 2.4) * 0.41, y: 0.73 + (i % 3) * 0.018, z: Math.sin(i * 2.4) * 0.41, line: 0.5 });
});

export const ratGeo = () => build((b) => {
  b.blob(0.14, '#8a7a72', 0.03, 4, { y: 0.14, sx: 0.85, sy: 0.75, sz: 1.35 });
  b.ball(0.095, '#9a8a80', { y: 0.19, z: 0.2 });
  b.add(weld(new THREE.ConeGeometry(0.055, 0.11, 10)), '#a8978c', { y: 0.175, z: 0.3, rx: Math.PI / 2 });
  b.ball(0.02, '#e86f8a', { y: 0.175, z: 0.36 });
  b.box(0.035, 0.035, 0.012, '#fff6e3', { y: 0.128, z: 0.315, r: 0.004, line: 0.5 });
  for (const s of [-1, 1]) {
    b.ball(0.055, '#f0a5b5', { x: s * 0.075, y: 0.285, z: 0.16, sz: 0.35 });
    eye(b, s * 0.042, 0.225, 0.268, 0.026, s * 0.4);
    b.tube([[s * 0.06, 0.07, 0.1], [s * 0.1, 0.01, 0.13]], 0.022, '#e89aaa', { seg: 6 });
    b.tube([[s * 0.07, 0.07, -0.12], [s * 0.11, 0.01, -0.14]], 0.026, '#e89aaa', { seg: 6 });
  }
  b.tube([[0, 0.1, -0.18], [0.09, 0.05, -0.34], [0.02, 0.12, -0.5]], 0.017, '#e89aaa', { seg: 14 });
  b.blob(0.12, '#c9923a', 0.05, 7, { y: 0.33, z: -0.07 });
  b.cyl(0.035, 0.055, 0.055, '#8a5a12', { y: 0.45, z: -0.07 });
  b.cyl(0.055, 0.055, 0.018, '#ffd23a', { y: 0.33, z: 0.052, rx: Math.PI / 2 });
});

export function dustBunny(big = false) {
  const b = new Builder(); const g = new THREE.IcosahedronGeometry(0.2, 4), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const a = Math.atan2(v.z, v.x), sp = Math.pow(Math.abs(Math.sin(a * 6 + v.y * 9)), 3) * 0.14 + Math.pow(Math.abs(Math.sin(v.y * 11 + a * 3)), 4) * 0.09; v.multiplyScalar(0.2 * (1 + sp)); if (v.y < -0.12) v.y = -0.12 + (v.y + 0.12) * 0.35; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); b.add(g, big ? '#6f6286' : '#8d82a3', { y: 0.16, grad: 0.35 });
  for (const s of [-1, 1]) { b.add(weld(new THREE.ConeGeometry(0.035, 0.17, 6)), big ? '#6f6286' : '#8d82a3', { x: s * 0.075, y: 0.4, z: -0.02, rz: -s * 0.25, line: 0.9 }); b.ball(0.047, '#fff6e3', { x: s * 0.072, y: 0.2, z: 0.17, sz: 0.4, seg: 12, line: 0.7 }); b.ball(0.021, '#0d0a14', { x: s * 0.06, y: 0.195, z: 0.188, sz: 0.5, seg: 8, line: 0 }); b.box(0.075, 0.017, 0.02, '#1c1428', { x: s * 0.07, y: 0.252, z: 0.186, rz: s * 0.45, r: 0.005, line: 0.3 }); b.ball(0.035, '#5b5170', { x: s * 0.08, y: 0.03, z: 0.05, sy: 0.6, seg: 8 }); }
  b.box(0.06, 0.02, 0.02, '#1c1428', { y: 0.13, z: 0.195, r: 0.006, line: 0.2 }); for (const x of [-0.017, 0.017]) b.add(new THREE.ConeGeometry(0.009, 0.022, 4), '#fff6e3', { x, y: 0.116, z: 0.204, rx: Math.PI, line: 0.2 });
  if (big) { b.lathe([[0.1, 0], [0.1, 0.05], [0.09, 0.05], [0.09, 0]], '#ffc928', { y: 0.36, seg: 10 }); for (let i = 0; i < 5; i++) b.add(new THREE.ConeGeometry(0.025, 0.07, 4), '#ffc928', { x: Math.cos(i * 1.257) * 0.092, y: 0.44, z: Math.sin(i * 1.257) * 0.092 }); }
  return b.build();
}

