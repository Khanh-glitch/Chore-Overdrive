/** Hand-built props: weapons, trash, dishes, Mum's honeycomb slipper. All share the vertex-colour toon material. */
import * as THREE from 'three';
import { Builder, toonMesh, weld } from '../render/builder';
import { LAYER } from '../render/toon';

const dyn = (g: THREE.BufferGeometry, o: Parameters<typeof toonMesh>[1] = {}) => toonMesh(g, { layer: LAYER.DYNAMIC, ...o });

/** chổi đót – the Vietnamese grass broom. Origin at the right-hand grip, +Y towards the straw. */
export function broom() {
  const b = new Builder();
  b.cyl(0.0165, 0.0185, 0.86, '#c98f3f', { y: -0.05, line: 0.9, seg: 10 }); b.cyl(0.023, 0.023, 0.05, '#e3262e', { y: -0.47, seg: 10 });
  for (const y of [-0.3, -0.1, 0.12]) b.torus(0.019, 0.004, '#8f5a24', { y, rx: Math.PI / 2, line: 0.2 });
  b.lathe([[0.016, 0], [0.034, 0.06], [0.05, 0.15], [0.046, 0.19], [0, 0.2]], '#b8792f', { y: 0.3, sz: 0.62, seg: 12 });
  for (const [y, w, c] of [[0.36, 0.041, '#e3262e'], [0.41, 0.05, '#2f7780'], [0.46, 0.056, '#e3262e']] as const) b.torus(w, 0.0085, c, { y, rx: Math.PI / 2, sy: 0.66, line: 0.5 });
  for (let i = 0; i < 34; i++) {
    const layer = i % 3 - 1, u = (i / 33) * 2 - 1, a = u * 0.52, l = 0.5 + 0.1 * Math.cos(u * 2.4) + ((i * 37) % 11) * 0.007;
    const g = new THREE.CylinderGeometry(0.0025, 0.015, l, 5, 3); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / l + 0.5; p.setX(k, p.getX(k) * (1 + Math.sin(t * 3.1) * 1.5) + a * t * t * 0.09); p.setZ(k, p.getZ(k) * (1 + Math.sin(t * 3.1) * 0.7)); }
    g.translate(0, l / 2, 0); g.computeVertexNormals();
    b.add(g, i % 4 === 0 ? '#c99a3e' : i % 4 === 2 ? '#f3cf74' : '#e8bd5a', { x: Math.sin(a) * 0.05, y: 0.44, z: layer * 0.018, rz: -a, rx: layer * 0.07, line: 0.8, grad: 0.22 });
  }
  return dyn(b.build(), { outline: 2.3 });
}

export function mop() {
  const b = new Builder();
  b.cyl(0.0155, 0.0155, 1.25, '#5fb4c9', { y: 0.05, seg: 10, line: 0.9 }); b.cyl(0.022, 0.022, 0.12, '#f4efe6', { y: -0.52, seg: 10 }); b.lathe([[0.02, 0], [0.06, 0.05], [0.13, 0.08], [0.13, 0.1], [0, 0.11]], '#2f7780', { y: 0.63, seg: 18 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.03 + (i % 5) * 0.022, l = 0.24 + (i % 4) * 0.03; b.tube([[Math.cos(a) * r, 0.72, Math.sin(a) * r], [Math.cos(a) * (r + 0.045), 0.72 + l * 0.45, Math.sin(a) * (r + 0.045)], [Math.cos(a) * (r + 0.085), 0.72 + l, Math.sin(a) * (r + 0.085)]], 0.0155, i % 3 ? '#f7f3ea' : '#bfe3ea', { seg: 6, rad: 5, line: 0.75 }); }
  return dyn(b.build(), { outline: 2.3 });
}

/** shoulder-mounted vacuum cannon, +Y = suction */
export function vacuum() {
  const b = new Builder();
  b.lathe([[0, -0.52], [0.1, -0.52], [0.135, -0.47], [0.14, -0.1], [0.13, 0.16], [0.1, 0.22], [0.075, 0.26], [0, 0.26]], '#d8342c', { seg: 22 });
  b.lathe([[0.142, -0.34], [0.147, -0.33], [0.147, -0.26], [0.142, -0.25]], '#fbeed4', { seg: 22, line: 0.3 }); b.lathe([[0.142, -0.2], [0.147, -0.19], [0.147, -0.16], [0.142, -0.15]], '#ffc928', { seg: 22, line: 0.3 });
  b.lathe([[0.076, 0.24], [0.08, 0.3], [0.066, 0.46], [0.07, 0.56], [0.17, 0.74], [0.185, 0.76], [0.168, 0.765], [0.06, 0.6], [0, 0.58]], '#3a3448', { seg: 22 });
  for (const y of [0.32, 0.37, 0.42]) b.torus(0.077 - (y - 0.32) * 0.09, 0.011, '#5a5270', { y, rx: Math.PI / 2, line: 0.5 });
  b.box(0.04, 0.07, 0.2, '#2b2740', { y: -0.05, z: -0.2 }); b.box(0.045, 0.16, 0.045, '#2b2740', { y: -0.05, z: -0.27, rx: 0.2 }); b.box(0.045, 0.16, 0.05, '#2b2740', { y: 0.12, z: -0.19, rx: -0.3 });
  for (const s of [-1, 1]) b.cyl(0.075, 0.075, 0.035, '#2b2740', { x: s * 0.14, y: -0.4, z: -0.05, rz: Math.PI / 2 });
  for (let i = 0; i < 5; i++) b.box(0.012, 0.05, 0.012, '#7b2a28', { x: -0.05 + i * 0.025, y: -0.4, z: 0.132, line: 0 });
  b.cyl(0.02, 0.02, 0.012, '#7dff9a', { y: 0.05, z: 0.134, rx: Math.PI / 2 });
  return dyn(b.build(), { outline: 2.6, spec: 1 });
}

/** dép tổ ong: ivory slipper pierced with hexagons. Toe +Z, sole on y=0. */
export function slipper(holes = true, color = '#f4e7bb', scale = 1) {
  const s = new THREE.Shape(), L = 0.285, W = 0.054;
  s.moveTo(0, -L / 2); s.bezierCurveTo(W * 1.05, -L / 2, W * 1.0, -L * 0.2, W * 0.86, 0); s.bezierCurveTo(W * 0.95, L * 0.16, W * 1.25, L * 0.5, 0.004, L / 2); s.bezierCurveTo(-W * 1.05, L * 0.52, -W * 1.05, L * 0.14, -W * 0.88, 0); s.bezierCurveTo(-W * 1.0, -L * 0.2, -W * 1.05, -L / 2, 0, -L / 2);
  const hex = (cx: number, cy: number, r: number) => { const h = new THREE.Path(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; if (i) h.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else h.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } h.closePath(); return h; };
  const P = 0.0165, R = 0.0062;
  if (holes) for (let j = -9; j <= 9; j++) for (let i = -3; i <= 3; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * P, y = j * P * 0.866; const lim = (W - 0.0125) * (1 - Math.max(0, Math.abs(y) / (L / 2) - 0.55) * 1.35) * (Math.abs(y) < 0.03 ? 0.9 : 1); if (Math.abs(x) < lim && Math.abs(y) < L / 2 - 0.02) s.holes.push(hex(x, y, R)); }
  const sole = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1, curveSegments: 8 }); sole.rotateX(Math.PI / 2); sole.scale(1, 1, -1); sole.translate(0, 0.03, 0);
  { const ix = sole.index; const p = sole.attributes.position; if (!ix) for (let i = 0; i < p.count; i += 3) { for (const k of ['position', 'normal', 'uv']) { const at = sole.attributes[k] as THREE.BufferAttribute; for (let c = 0; c < at.itemSize; c++) { const t = at.getComponent(i, c); at.setComponent(i, c, at.getComponent(i + 1, c)); at.setComponent(i + 1, c, t); } } } }
  sole.computeVertexNormals();
  const st = new THREE.Shape(); const sw = 0.112, sh = 0.092; st.moveTo(-sw, -sh / 2); st.lineTo(sw, -sh / 2); st.quadraticCurveTo(sw * 0.72, sh * 0.62, 0, sh * 0.56); st.quadraticCurveTo(-sw * 0.72, sh * 0.62, -sw, -sh / 2);
  if (holes) for (let j = -2; j <= 3; j++) for (let i = -6; i <= 6; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * P, y = j * P * 0.866 - 0.006; if (Math.abs(x) < sw * (0.86 - Math.max(0, y + 0.01) * 7.5) && y > -sh / 2 + 0.009 && y < sh * 0.42) st.holes.push(hex(x, y, R)); }
  const strap = new THREE.ExtrudeGeometry(st, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 1, curveSegments: 14 });
  const p = strap.attributes.position; for (let i = 0; i < p.count; i++) { const a = (p.getX(i) / sw) * 1.62, rr = 0.058 + p.getZ(i); p.setXYZ(i, Math.sin(a) * rr, 0.022 + Math.max(0, Math.cos(a)) * rr * 1.08 + (a > 1.5 || a < -1.5 ? -0.004 : 0), 0.045 + p.getY(i) * 1.0); }
  strap.computeVertexNormals();
  const b = new Builder(); b.add(sole, color, { sx: scale, sy: scale, sz: scale }); b.add(strap, color, { sx: scale, sy: scale, sz: scale });
  return b.build();
}

export function houseSlipper(color: string, strap: string) {
  const b = new Builder();
  b.box(0.1, 0.02, 0.27, color, { y: 0.011, z: 0, r: 0.009 }); const g = new THREE.TorusGeometry(0.052, 0.012, 6, 14, Math.PI); g.scale(1, 1, 2.6); b.add(g, strap, { y: 0.018, z: 0.055, line: 0.9 });
  return b.build();
}

/** làn đi chợ: plastic market basket with leeks sticking out */
export function basket() {
  const b = new Builder(); const c = '#e2453a', c2 = '#f4e6cc';
  for (let i = 0; i < 5; i++) { b.box(0.34 + i * 0.012, 0.026, 0.02, i % 2 ? c2 : c, { y: 0.03 + i * 0.045, z: 0.1 + i * 0.004, r: 0.005, line: 0.6 }); b.box(0.34 + i * 0.012, 0.026, 0.02, i % 2 ? c2 : c, { y: 0.03 + i * 0.045, z: -0.1 - i * 0.004, r: 0.005, line: 0.6 }); for (const s of [-1, 1]) b.box(0.02, 0.026, 0.2 + i * 0.008, i % 2 ? c2 : c, { x: s * (0.165 + i * 0.006), y: 0.03 + i * 0.045, r: 0.005, line: 0.6 }); }
  b.box(0.32, 0.18, 0.18, '#a82f2a', { y: 0.1, line: 0.5 });
  const hd = new THREE.TorusGeometry(0.15, 0.011, 6, 20, Math.PI); hd.scale(1, 1.25, 1); b.add(hd, c, { y: 0.22, z: 0.02 });
  for (let i = 0; i < 4; i++) { b.cyl(0.011, 0.013, 0.24, '#f4f3e4', { x: 0.06 + i * 0.022, y: 0.3, rz: -0.35 - i * 0.05, line: 0.7, seg: 7 }); b.box(0.018, 0.26, 0.006, i % 2 ? '#4f9a4a' : '#6db55a', { x: 0.155 + i * 0.03, y: 0.52, rz: -0.42 - i * 0.09, line: 0.7 }); }
  for (let i = 0; i < 3; i++) b.ball(0.045, ['#e98a34', '#e2453a', '#b9c04a'][i], { x: -0.1 + i * 0.07, y: 0.225, z: 0.04, seg: 10 });
  return dyn(b.build(), { outline: 2.2 });
}

/** trash bag tied with a red bow */
export function trashBag() {
  const b = new Builder();
  b.blob(0.27, '#2f2a48', 0.075, 5, { y: 0.24, sy: 0.95 }); b.lathe([[0.03, 0], [0.045, 0.03], [0.07, 0.1], [0.05, 0.12], [0, 0.1]], '#2f2a48', { y: 0.48, seg: 12 });
  b.torus(0.04, 0.017, '#e3262e', { y: 0.49, rx: Math.PI / 2 }); for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(0.055, 0.018, 7, 16); g.scale(1, 0.72, 0.8); b.add(g, '#e3262e', { x: s * 0.075, y: 0.515, z: 0.03, rz: s * 0.45, ry: s * 0.35 }); b.box(0.034, 0.15, 0.012, '#c21f27', { x: s * 0.05, y: 0.42, z: 0.075, rz: s * 0.4 }); }
  b.ball(0.026, '#ff5a50', { y: 0.51, z: 0.05, seg: 8 });
  return dyn(b.build(), { outline: 2.8, spec: 1.2 });
}

export interface TrashType { id: string; geo: THREE.BufferGeometry; r: number; sfx: 'metal' | 'paper' | 'plastic' | 'cloth'; cloth?: boolean }
export function trashTypes(): TrashType[] {
  const out: TrashType[] = []; const mk = (id: string, r: number, sfx: TrashType['sfx'], f: (b: Builder) => void, cloth = false) => { const b = new Builder(); f(b); out.push({ id, geo: b.build(), r, sfx, cloth }); };
  mk('can', 0.12, 'metal', (b) => b.at({ y: 0.055, rz: Math.PI / 2 }, () => { b.lathe([[0, -0.09], [0.04, -0.09], [0.052, -0.075], [0.052, 0.07], [0.04, 0.09], [0, 0.088]], '#e2392f', { seg: 14 }); b.lathe([[0.053, -0.03], [0.0545, -0.025], [0.0545, 0.02], [0.053, 0.025]], '#fbeed4', { seg: 14, line: 0 }); b.cyl(0.04, 0.04, 0.006, '#d4d9e2', { y: 0.092, seg: 12, line: 0.5 }); }));
  mk('paper', 0.13, 'paper', (b) => b.blob(0.095, '#fdf6e6', 0.2, 2.2, { y: 0.085, det: 2 }));
  mk('snack', 0.17, 'plastic', (b) => { const g = new THREE.SphereGeometry(1, 14, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, Math.sign(x) * Math.abs(x) ** 0.55 * 0.13, Math.sign(y) * Math.abs(y) ** 0.6 * 0.175, p.getZ(i) * 0.05 * (1 - Math.abs(y) ** 4)); } g.computeVertexNormals(); b.add(g, '#f0b020', { y: 0.05, rx: -1.45 }); b.box(0.2, 0.012, 0.13, '#e2392f', { y: 0.096, z: 0.01, rx: 0.08, line: 0.4 }); b.ball(0.035, '#fbeed4', { y: 0.1, z: 0.01, sy: 0.4, seg: 8, line: 0.4 }); });
  mk('pizza', 0.27, 'paper', (b) => { b.box(0.42, 0.045, 0.42, '#d9a066', { y: 0.025 }); b.box(0.42, 0.42, 0.02, '#e3b27c', { y: 0.2, z: -0.25, rx: -0.4 }); b.box(0.2, 0.2, 0.012, '#d8342c', { y: 0.2, z: -0.238, rx: -0.4, line: 0.4 }); const g = new THREE.CylinderGeometry(0.16, 0.16, 0.02, 8, 1, false, 0, 1); b.add(g, '#f3b83c', { y: 0.06, x: -0.06, z: -0.04 }); b.ball(0.02, '#c8322b', { x: 0.0, y: 0.072, z: 0.04, sy: 0.4, seg: 7, line: 0.4 }); });
  mk('noodle', 0.14, 'plastic', (b) => { b.lathe([[0, 0], [0.055, 0], [0.078, 0.13], [0.084, 0.135], [0.072, 0.135], [0.05, 0.03], [0, 0.03]], '#f7f1e2', { seg: 16 }); b.lathe([[0.062, 0.04], [0.074, 0.1], [0.072, 0.1], [0.06, 0.04]], '#e2392f', { seg: 16, line: 0 }); b.cyl(0.066, 0.066, 0.01, '#e8a13a', { y: 0.11, seg: 14, line: 0.4 }); for (const k of [0, 0.03]) b.cyl(0.005, 0.005, 0.26, '#c98f5e', { x: 0.02 + k, y: 0.18, rz: -0.5, line: 0.7, seg: 6 }); });
  mk('boba', 0.12, 'plastic', (b) => b.at({ y: 0.06, rz: 1.45, rx: 0.1 }, () => { b.lathe([[0, 0], [0.042, 0], [0.056, 0.16], [0.06, 0.165], [0, 0.17]], '#e6c39a', { seg: 14 }); b.cyl(0.061, 0.061, 0.012, '#f7f3ea', { y: 0.168, seg: 14 }); b.cyl(0.008, 0.008, 0.16, '#e2603f', { y: 0.24, x: 0.01, rz: 0.12, seg: 6, line: 0.7 }); for (let i = 0; i < 5; i++) b.ball(0.012, '#2a1520', { x: Math.cos(i * 1.3) * 0.042, y: 0.025, z: Math.sin(i * 1.3) * 0.042, seg: 6, line: 0.2 }); }));
  mk('bottle', 0.14, 'plastic', (b) => b.at({ y: 0.045, rz: Math.PI / 2 - 0.05 }, () => { b.lathe([[0, -0.14], [0.04, -0.14], [0.045, -0.12], [0.045, 0.05], [0.018, 0.11], [0.018, 0.13], [0, 0.13]], '#8fd0e6', { seg: 14 }); b.lathe([[0.046, -0.06], [0.048, -0.055], [0.048, 0.02], [0.046, 0.025]], '#f4f7f6', { seg: 14, line: 0 }); b.cyl(0.022, 0.022, 0.03, '#3a6fb0', { y: 0.14, seg: 10 }); }));
  mk('sock', 0.15, 'cloth', (b) => { b.tube([[-0.02, 0.05, -0.12], [0, 0.055, -0.02], [0.03, 0.05, 0.05], [0.11, 0.045, 0.1]], 0.042, '#f4efe6', { seg: 14, rad: 9 }); b.tube([[-0.024, 0.05, -0.13], [-0.015, 0.053, -0.08]], 0.045, '#3a6fb0', { seg: 4, rad: 9, line: 0.5 }); b.ball(0.042, '#e2603f', { x: 0.115, y: 0.045, z: 0.102, seg: 9 }); }, true);
  mk('shirt', 0.22, 'cloth', (b) => { b.blob(0.17, '#d9563f', 0.24, 1.3, { y: 0.07, sy: 0.48 }); b.blob(0.1, '#e8745a', 0.24, 4.1, { x: 0.13, y: 0.06, z: 0.07, sy: 0.5 }); b.box(0.12, 0.02, 0.05, '#fbeed4', { x: -0.05, y: 0.15, z: 0.04, rz: 0.3, line: 0.4 }); }, true);
  mk('jeans', 0.22, 'cloth', (b) => { b.blob(0.17, '#4a6fa5', 0.22, 6.6, { y: 0.07, sy: 0.5 }); b.tube([[0.05, 0.05, 0.05], [0.17, 0.06, 0.1], [0.24, 0.04, 0.02]], 0.05, '#5a80b8', { seg: 10, rad: 8 }); }, true);
  mk('banana', 0.14, 'paper', (b) => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.3; b.tube([[0, 0.085, 0], [Math.cos(a) * 0.06, 0.065, Math.sin(a) * 0.06], [Math.cos(a) * 0.13, 0.014, Math.sin(a) * 0.13]], 0.017, i % 2 ? '#f6cf3f' : '#eebc2c', { seg: 7, rad: 6 }); } b.cyl(0.01, 0.014, 0.05, '#8a5a34', { y: 0.11, seg: 6 }); });
  mk('comic', 0.17, 'paper', (b) => { b.box(0.15, 0.02, 0.21, '#fdf6e6', { x: -0.075, y: 0.026, rz: 0.12 }); b.box(0.15, 0.02, 0.21, '#fdf6e6', { x: 0.075, y: 0.026, rz: -0.12 }); b.box(0.155, 0.008, 0.215, '#e2392f', { x: -0.077, y: 0.012, rz: 0.12 }); b.box(0.155, 0.008, 0.215, '#2f7780', { x: 0.077, y: 0.012, rz: -0.12 }); for (const [x, z, w] of [[-0.11, -0.05, 0.05], [-0.05, -0.05, 0.05], [-0.08, 0.05, 0.11], [0.08, 0.02, 0.11], [0.08, -0.07, 0.11]]) b.box(w, 0.003, 0.055, '#5a5270', { x, y: 0.038 + (Math.abs(x) - 0.075) * -0.1, z, rz: x < 0 ? 0.12 : -0.12, line: 0.25 }); });
  return out;
}

export function dishGeos() {
  const mk = (f: (b: Builder) => void) => { const b = new Builder(); f(b); return b.build(); };
  const plate = (rim: string) => mk((b) => { b.lathe([[0, 0], [0.06, 0], [0.066, 0.004], [0.128, 0.022], [0.13, 0.027], [0.062, 0.012], [0, 0.01]], '#fbf8f0', { seg: 24 }); b.lathe([[0.108, 0.0215], [0.121, 0.0262], [0.122, 0.028], [0.108, 0.0235]], rim, { seg: 24, line: 0 }); });
  const bowl = (c: string) => mk((b) => { b.lathe([[0, 0], [0.035, 0], [0.038, 0.01], [0.075, 0.055], [0.079, 0.06], [0.07, 0.056], [0.034, 0.018], [0, 0.016]], '#fbf8f0', { seg: 20 }); b.lathe([[0.058, 0.032], [0.07, 0.047], [0.0715, 0.047], [0.0595, 0.031]], c, { seg: 20, line: 0 }); });
  const cup = mk((b) => { b.lathe([[0, 0], [0.034, 0], [0.038, 0.01], [0.04, 0.085], [0.036, 0.085], [0.033, 0.012], [0, 0.01]], '#6fb4d6', { seg: 16 }); b.torus(0.023, 0.006, '#6fb4d6', { x: 0.05, y: 0.045, line: 0.7 }); });
  return [plate('#2f7780'), plate('#d8433a'), bowl('#2f6fb0'), bowl('#d8433a'), cup];
}

/** dust bunny body: spiky fluff ball, eyes painted on as separate geometry */
export function dustBunny(big = false) {
  const b = new Builder(); const g = new THREE.IcosahedronGeometry(0.2, 4), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const a = Math.atan2(v.z, v.x), sp = Math.pow(Math.abs(Math.sin(a * 6 + v.y * 9)), 3) * 0.14 + Math.pow(Math.abs(Math.sin(v.y * 11 + a * 3)), 4) * 0.09; v.multiplyScalar(0.2 * (1 + sp)); if (v.y < -0.12) v.y = -0.12 + (v.y + 0.12) * 0.35; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); b.add(g, big ? '#6f6286' : '#8d82a3', { y: 0.16, grad: 0.35 });
  for (const s of [-1, 1]) { b.add(weld(new THREE.ConeGeometry(0.035, 0.17, 6)), big ? '#6f6286' : '#8d82a3', { x: s * 0.075, y: 0.4, z: -0.02, rz: -s * 0.25, line: 0.9 }); b.ball(0.047, '#fff6e3', { x: s * 0.072, y: 0.2, z: 0.17, sz: 0.4, seg: 12, line: 0.7 }); b.ball(0.021, '#0d0a14', { x: s * 0.06, y: 0.195, z: 0.188, sz: 0.5, seg: 8, line: 0 }); b.box(0.075, 0.017, 0.02, '#1c1428', { x: s * 0.07, y: 0.252, z: 0.186, rz: s * 0.45, r: 0.005, line: 0.3 }); b.ball(0.035, '#5b5170', { x: s * 0.08, y: 0.03, z: 0.05, sy: 0.6, seg: 8 }); }
  b.box(0.06, 0.02, 0.02, '#1c1428', { y: 0.13, z: 0.195, r: 0.006, line: 0.2 }); for (const x of [-0.017, 0.017]) b.add(new THREE.ConeGeometry(0.009, 0.022, 4), '#fff6e3', { x, y: 0.116, z: 0.204, rx: Math.PI, line: 0.2 });
  if (big) { b.lathe([[0.1, 0], [0.1, 0.05], [0.09, 0.05], [0.09, 0]], '#ffc928', { y: 0.36, seg: 10 }); for (let i = 0; i < 5; i++) b.add(new THREE.ConeGeometry(0.025, 0.07, 4), '#ffc928', { x: Math.cos(i * 1.257) * 0.092, y: 0.44, z: Math.sin(i * 1.257) * 0.092 }); }
  return b.build();
}

export function bucket() {
  const b = new Builder();
  b.lathe([[0, 0], [0.13, 0], [0.135, 0.02], [0.18, 0.3], [0.192, 0.31], [0.18, 0.325], [0.165, 0.32], [0.125, 0.04], [0, 0.04]], '#3a86c8', { seg: 24, grad: 0.15 }); for (const y of [0.08, 0.24]) b.torus(0.136 + y * 0.15, 0.007, '#2c6a9e', { y, rx: Math.PI / 2, line: 0.3 });
  b.cyl(0.163, 0.163, 0.02, '#a9ecf5', { y: 0.27, seg: 22, line: 0.4 }); const h = new THREE.TorusGeometry(0.185, 0.009, 6, 22, Math.PI); b.add(h, '#d4d9e2', { y: 0.3, rx: 0.5 });
  return dyn(b.build(), { outline: 2.4, spec: 0.8 });
}
/** a T-shirt folded so fast it became a shuriken */
export function foldedShirt(i: number) {
  const b = new Builder(), c = ['#fdf8f0', '#e2603f', '#4a86a8', '#f0b43c'][i % 4];
  b.box(0.3, 0.045, 0.24, c, { r: 0.018 }); b.box(0.3, 0.02, 0.24, c, { y: 0.034, z: 0.006, r: 0.008 }); b.box(0.1, 0.012, 0.04, '#2b2740', { y: 0.05, z: -0.09, line: 0.4 }); for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.055, 0.2, 4), c, { x: s * 0.2, rz: -s * Math.PI / 2, sz: 0.4, line: 0.9 });
  return dyn(b.build(), { outline: 2.4 });
}
