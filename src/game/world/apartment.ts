/**
 * The battlefield: one connected living room + kitchen at golden hour.
 * x: -8.4 (west) .. 8.4 (east), z: -4.6 (windows, front door) .. 4.8 (open side the camera sits on).
 */
import * as THREE from 'three';
import { Builder, toonMesh, type Part } from '../render/builder';
import { applyBlend, GLSL_LIB, LAYER, makeToon, OPENINGS, U } from '../render/toon';
import * as T from '../render/textures';

export interface Rect { x0: number; x1: number; z0: number; z1: number; h: number }
export const BOUNDS = { x0: -8.05, x1: 8.05, z0: -4.2, z1: 4.35 };
export const SINK = new THREE.Vector3(5.3, 0.9, -4.28);
export const BIN = new THREE.Vector3(3.2, 0, -1.72);
export const DOOR = new THREE.Vector3(1.65, 0, -4.6);

export interface ApartmentAssets { sky: THREE.Texture; posters: THREE.Texture }

export class Apartment {
  group = new THREE.Group();
  colliders: Rect[] = [];
  door = new THREE.Group();
  handle = new THREE.Group();
  doorOpen = 0;
  floorMats: THREE.ShaderMaterial[] = [];
  private fan = new THREE.Group();
  private hands: THREE.Object3D[] = [];
  private sky: THREE.Mesh;
  private shaftMat: THREE.ShaderMaterial;
  private doorShaft: THREE.Mesh;
  private motes: THREE.Points;
  private curtains: THREE.Mesh[] = [];

  constructor(assets: ApartmentAssets) {
    OPENINGS.length = 0;
    OPENINGS.push(
      { x0: -7, x1: -2.6, y0: 0, y1: 2.5, on: () => true },
      { x0: 4.1, x1: 6.5, y0: 1.15, y1: 2.3, on: () => true },
      { x0: 1.15, x1: 2.15, y0: 0, y1: 2.12, on: () => this.doorOpen > 0.5 },
    );
    this.shell(assets);
    this.living(assets);
    this.kitchen(assets);
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(52, 29.25), makeToon({ map: assets.sky, unlit: true, emissive: 1.02 }));
    this.sky.position.set(-1.5, 2, -21);
    this.group.add(this.sky);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 16, 10), makeToon({ color: '#2a1a34', unlit: true, side: THREE.BackSide }));
    this.group.add(dome);
    this.shaftMat = this.makeShaftMat();
    this.doorShaft = new THREE.Mesh();
    this.shafts();
    this.motes = this.makeMotes();
    this.group.add(this.motes);
  }

  private solid(x: number, z: number, w: number, d: number, h = 1) { this.colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h }); }

  private plane(w: number, h: number, mat: THREE.ShaderMaterial, x: number, y: number, z: number, ry = 0, rx = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ');
    this.group.add(m);
    return m;
  }
  private decal(tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0, emissive = 0) { return this.plane(w, h, makeToon({ map: tex, emissive }), x, y, z, ry, rx); }

  private shell(a: ApartmentAssets) {
    // floors
    const wood = makeToon({ map: T.woodFloor(), floor: true, uvScale: [11.6 / 4, 9.4 / 4] });
    const tile = makeToon({ map: T.cementTile(), floor: true, uvScale: [5.2 / 0.65, 9.4 / 0.65] });
    this.floorMats.push(wood, tile);
    for (const [x0, x1, m] of [[-8.4, 3.2, wood], [3.2, 8.4, tile]] as const) {
      const f = this.plane(x1 - x0, 9.4, m, (x0 + x1) / 2, 0, 0.1, 0, -Math.PI / 2);
      f.layers.enable(LAYER.NOREFLECT); f.userData.floor = true;
    }
    // inner wall skins are single sided, so the camera can look in from the south like a stage set
    const up = '#efdcbc', low = '#86a898';
    const wall = (w: number, h: number, col: string, x: number, y: number, z: number, ry = 0) => this.plane(w, h, makeToon({ color: col }), x, y, z, ry);
    const north = (x0: number, x1: number, y0: number, y1: number) => {
      const cut = 0.95, X = (x0 + x1) / 2, w = x1 - x0;
      if (y0 < cut) wall(w, Math.min(y1, cut) - y0, low, X, (y0 + Math.min(y1, cut)) / 2, -4.6);
      if (y1 > cut) wall(w, y1 - Math.max(y0, cut), up, X, (y1 + Math.max(y0, cut)) / 2, -4.6);
      const caster = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, 0.16)); caster.position.set(X, (y0 + y1) / 2, -4.69); caster.layers.set(LAYER.STATIC); this.group.add(caster);
    };
    north(-8.4, -7, 0, 3); north(-7, -2.6, 2.5, 3); north(-2.6, 1.15, 0, 3); north(1.15, 2.15, 2.12, 3); north(2.15, 4.1, 0, 3); north(4.1, 6.5, 0, 1.15); north(4.1, 6.5, 2.3, 3); north(6.5, 8.4, 0, 3);
    for (const [x, ry] of [[-8.4, Math.PI / 2], [8.4, -Math.PI / 2]]) { wall(9.4, 0.95, low, x, 0.475, 0.1, ry); wall(9.4, 2.05, up, x, 1.975, 0.1, ry); }
    wall(16.8, 0.95, low, 0, 0.475, 4.8, Math.PI); wall(16.8, 2.05, up, 0, 1.975, 4.8, Math.PI);
    this.plane(16.8, 9.4, makeToon({ color: '#f4e6cc' }), 0, 3, 0.1, 0, Math.PI / 2);
    for (const [w, h, d, x, y, z] of [[0.2, 3.2, 9.8, -8.52, 1.5, 0.1], [17.2, 0.14, 9.9, 0, 3.07, 0.1]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); c.position.set(x, y, z); c.layers.set(LAYER.STATIC); this.group.add(c); }

    const b = new Builder();
    // trims
    const trim = '#fbeed4', wood2 = '#8a4e35';
    const rail = (x0: number, x1: number) => { b.box(x1 - x0, 0.06, 0.05, trim, { x: (x0 + x1) / 2, y: 0.97, z: -4.58, line: 0.6 }); b.box(x1 - x0, 0.13, 0.04, trim, { x: (x0 + x1) / 2, y: 0.065, z: -4.58, line: 0.6 }); };
    rail(-8.4, -7.06); rail(-2.54, 1.09); rail(2.21, 3.4);
    b.box(0.05, 0.06, 9.3, trim, { x: -8.38, y: 0.97, z: 0.1, line: 0.6 }); b.box(0.04, 0.13, 9.3, trim, { x: -8.38, y: 0.065, z: 0.1, line: 0.6 }); b.box(0.05, 0.06, 5.9, trim, { x: 8.38, y: 0.97, z: 1.8, line: 0.6 });
    // balcony door: 4 panes + transom
    for (const x of [-7, -5.9, -4.8, -3.7, -2.6]) b.box(x === -7 || x === -2.6 ? 0.12 : 0.075, 2.5, 0.1, trim, { x, y: 1.25, z: -4.62 });
    b.box(4.5, 0.12, 0.12, trim, { x: -4.8, y: 2.5, z: -4.62 }); b.box(4.4, 0.06, 0.08, trim, { x: -4.8, y: 1.98, z: -4.62 }); b.box(4.4, 0.05, 0.1, '#b9a58a', { x: -4.8, y: 0.025, z: -4.62 });
    b.box(0.03, 0.28, 0.05, '#50455c', { x: -4.88, y: 1.05, z: -4.55 }); b.box(0.03, 0.28, 0.05, '#50455c', { x: -4.72, y: 1.05, z: -4.55 });
    // balcony slab, railing, laundry
    b.box(5.6, 0.12, 1.5, '#b99a86', { x: -4.8, y: -0.07, z: -5.5 });
    b.box(5.6, 0.07, 0.09, '#5a4a63', { x: -4.8, y: 1.02, z: -6.15 }); b.box(5.6, 0.05, 0.06, '#5a4a63', { x: -4.8, y: 0.12, z: -6.15 });
    for (let i = 0; i < 24; i++) b.box(0.028, 0.92, 0.028, '#5a4a63', { x: -7.5 + i * 0.235, y: 0.56, z: -6.15, line: 0.5 });
    b.tube([[-7.6, 2.28, -5.7], [-4.8, 2.2, -5.7], [-2, 2.28, -5.7]], 0.008, '#3a2c40', { line: 0.4 });
    const shirt = (x: number, col: string, s = 1) => b.at({ x, y: 2.2, z: -5.7, sx: s, sy: s }, () => { b.box(0.46, 0.62, 0.035, col, { y: -0.36, r: 0.015 }); b.box(0.2, 0.2, 0.034, col, { x: -0.29, y: -0.16, rz: 0.55, r: 0.015 }); b.box(0.2, 0.2, 0.034, col, { x: 0.29, y: -0.16, rz: -0.55, r: 0.015 }); });
    shirt(-6.7, '#f4efe6'); shirt(-5.95, '#d9563f', 0.92); shirt(-3.4, '#6f9fb0', 0.96); b.box(0.34, 0.5, 0.03, '#f0c25a', { x: -2.75, y: 1.95, z: -5.7 }); b.box(0.3, 0.7, 0.03, '#efe3d2', { x: -5.25, y: 1.85, z: -5.7 });
    for (const [x, c1, s] of [[-7.2, '#c4573c', 1], [-2.5, '#d98a45', 0.9]] as const) this.plant(b, x, 0, -5.55, s, c1);
    // kitchen window
    b.box(2.56, 0.1, 0.16, trim, { x: 5.3, y: 2.34, z: -4.6 }); b.box(2.6, 0.08, 0.3, trim, { x: 5.3, y: 1.12, z: -4.52 });
    for (const x of [4.08, 5.3, 6.52]) b.box(x === 5.3 ? 0.06 : 0.09, 1.2, 0.1, trim, { x, y: 1.73, z: -4.62 });
    b.box(2.4, 0.045, 0.07, trim, { x: 5.3, y: 1.86, z: -4.62 });
    for (const [x, c1] of [[4.35, '#d8734a'], [6.28, '#5d8c94']] as const) { b.cyl(0.065, 0.05, 0.11, c1, { x, y: 1.215, z: -4.46 }); for (let i = 0; i < 6; i++) b.ball(0.05, i % 2 ? '#4f8a4a' : '#6ba554', { x: x + Math.cos(i) * 0.05, y: 1.3 + (i % 3) * 0.035, z: -4.46 + Math.sin(i) * 0.05, seg: 7, line: 0.6 }); }
    // front door frame
    b.box(0.12, 2.24, 0.2, wood2, { x: 1.09, y: 1.12, z: -4.58 }); b.box(0.12, 2.24, 0.2, wood2, { x: 2.21, y: 1.12, z: -4.58 }); b.box(1.24, 0.12, 0.2, wood2, { x: 1.65, y: 2.2, z: -4.58 }); b.box(1.1, 0.04, 0.26, '#6b3b2a', { x: 1.65, y: 0.02, z: -4.6 });
    // outside walkway
    b.box(4.4, 0.12, 1.8, '#a98d80', { x: 1.65, y: -0.07, z: -5.6 }); b.box(4.4, 0.08, 0.1, '#5a4a63', { x: 1.65, y: 1.05, z: -6.45 }); for (let i = 0; i < 16; i++) b.box(0.03, 1, 0.03, '#5a4a63', { x: -0.4 + i * 0.27, y: 0.55, z: -6.45, line: 0.5 });
    // wall clock, switch, calendar hook
    b.at({ x: 1.65, y: 2.62, z: -4.56, rx: Math.PI / 2 }, () => b.cyl(0.24, 0.24, 0.05, '#c8322b', { seg: 28 }));
    b.box(0.08, 0.12, 0.02, trim, { x: 2.42, y: 1.25, z: -4.58, line: 0.5 });
    this.group.add(toonMesh(b.build()));
    const cf = this.decal(T.clockFace(), 0.4, 0.4, 1.65, 2.62, -4.528, 0, 0, 0.15); (cf.material as THREE.ShaderMaterial).defines.CUTOUT = '';
    for (const [w, l] of [[0.022, 0.11], [0.014, 0.16]]) { const hb = new Builder(); hb.box(w, l, 0.008, '#14101c', { y: l / 2 - 0.015, r: 0.003 }); const h = toonMesh(hb.build(), { outline: 0, layer: LAYER.VIEW }); h.position.set(1.65, 2.62, -4.518); this.group.add(h); this.hands.push(h); }
    this.decal(T.calendar(), 0.34, 0.45, 2.62, 1.72, -4.585);
    const mat = this.decal(T.doormat(), 1.05, 0.62, 1.65, 0.012, -3.98, 0, -Math.PI / 2); mat.userData.floor = true;
    for (const [x, w] of [[-3, 0.9], [2.5, 0.8], [5.6, 1]]) this.decal(T.familyPhoto(), w, w * 0.75, x, 1.85, 4.785, Math.PI);

    // door leaf
    const d = new Builder();
    d.box(1, 2.1, 0.055, '#a45c3b', { x: 0.5, y: 1.06 });
    for (const [y, h] of [[1.55, 0.78], [0.55, 0.72]]) for (const x of [0.29, 0.71]) { d.box(0.3, h, 0.02, '#8a4a30', { x, y, z: 0.03 }); d.box(0.22, h - 0.1, 0.02, '#b56a45', { x, y, z: 0.038, line: 0.4 }); }
    d.cyl(0.018, 0.018, 0.02, '#e8c25a', { x: 0.5, y: 1.62, z: 0.035, rx: Math.PI / 2 });
    this.door.add(toonMesh(d.build()));
    const hb = new Builder(); hb.box(0.07, 0.2, 0.02, '#d8b45a', { r: 0.01 }); hb.box(0.15, 0.03, 0.03, '#f0cf78', { x: -0.05, y: 0.03, z: 0.05, r: 0.012 });
    this.handle.add(toonMesh(hb.build(), { spec: 1 })); this.handle.position.set(0.9, 1.0, 0.035); this.door.add(this.handle);
    this.door.position.set(1.15, 0, -4.62); this.group.add(this.door);

    // curtains, glowing with the light behind them
    for (const [x, w] of [[-7.45, 1.1], [-2.15, 1.0]]) {
      const g = new THREE.PlaneGeometry(w, 2.62, 30, 8), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = (1.31 - p.getY(i)) / 2.62; p.setZ(i, Math.sin(u * 30) * (0.035 + v * 0.045)); p.setX(i, u * (0.82 + v * 0.18)); }
      g.computeVertexNormals();
      const m = toonMesh(new Builder().add(g, '#f0a85c').build(), { outline: 2, side: THREE.DoubleSide, emissive: 0.2 });
      m.position.set(x, 1.36, -4.42); this.group.add(m); this.curtains.push(m);
    }
    void a;
  }

  private plant(b: Builder, x: number, y: number, z: number, s: number, pot: string) {
    b.cyl(0.16 * s, 0.11 * s, 0.24 * s, pot, { x, y: y + 0.12 * s, z, grad: 0.2 });
    const r = T.rng(Math.round(x * 91 + z * 17));
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, l = (0.42 + r() * 0.34) * s, t = 0.35 + r() * 0.75;
      const g = new THREE.SphereGeometry(1, 8, 6); g.scale(0.055 * s, l / 2, 0.012 * s); g.translate(0, l / 2, 0);
      b.add(g, i % 3 ? '#3f8055' : '#5fa365', { x, y: y + 0.22 * s, z, ry: a, rx: t, line: 0.75, grad: 0.3 });
    }
  }

  private living(a: ApartmentAssets) {
    const b = new Builder(), s = new Builder();
    // rug
    const rug = this.decal(T.rug(), 4.1, 3.05, -4.7, 0.014, 0.75, 0.05, -Math.PI / 2); rug.userData.floor = true;
    // sofa along the west wall
    b.at({ x: -7.55, z: 0.75, ry: Math.PI / 2 }, () => {
      const c = '#3c7480', c2 = '#4a8892';
      b.box(2.7, 0.3, 0.95, c, { y: 0.27, r: 0.05, grad: 0.25 }); b.box(2.7, 0.62, 0.26, c, { y: 0.62, z: -0.36, r: 0.09, rx: -0.12 });
      for (const x of [-1.25, 1.25]) b.box(0.26, 0.42, 0.95, c, { x, y: 0.48, r: 0.1 });
      for (const x of [-0.55, 0.55]) b.box(1.04, 0.17, 0.68, c2, { x, y: 0.5, z: 0.08, r: 0.06 });
      for (const x of [-1.2, 1.2]) for (const z of [-0.38, 0.38]) b.cyl(0.03, 0.022, 0.12, '#5e3626', { x, y: 0.06, z, line: 0.6 });
      b.box(0.44, 0.42, 0.15, '#f0b43c', { x: -0.86, y: 0.76, z: -0.02, r: 0.07, rx: -0.35, rz: 0.18 }); b.box(0.42, 0.4, 0.15, '#e2603f', { x: 0.82, y: 0.74, z: 0.03, r: 0.07, rx: -0.4, rz: -0.3 }); b.box(0.4, 0.36, 0.14, '#f4e6cc', { x: 0.46, y: 0.72, z: 0.12, r: 0.07, rx: -0.55, rz: 0.4 });
      b.box(0.62, 0.05, 1.02, '#e9d2a2', { x: -0.1, y: 0.6, z: 0.05, r: 0.02 }); b.box(0.62, 0.36, 0.05, '#e9d2a2', { x: -0.1, y: 0.42, z: 0.55, r: 0.02 }); for (const y of [0.34, 0.44]) b.box(0.625, 0.03, 0.055, '#c8573c', { x: -0.1, y, z: 0.55, line: 0.2 });
    });
    this.solid(-7.6, 0.75, 1.15, 2.85, 0.9);
    // coffee table
    b.at({ x: -4.9, z: 0.62, ry: 0.06 }, () => { b.box(1.45, 0.07, 0.78, '#9a5a38', { y: 0.4, r: 0.025 }); b.box(1.25, 0.03, 0.6, '#7d452c', { y: 0.17 }); for (const x of [-0.62, 0.62]) for (const z of [-0.29, 0.29]) b.box(0.07, 0.4, 0.07, '#7d452c', { x, y: 0.2, z }); b.box(0.3, 0.035, 0.21, '#d8433a', { x: -0.4, y: 0.455, z: 0.1, ry: 0.4 }); b.box(0.3, 0.03, 0.21, '#f3e3c7', { x: -0.42, y: 0.488, z: 0.09, ry: 0.1 }); b.box(0.16, 0.035, 0.1, '#2b2740', { x: 0.36, y: 0.455, z: -0.15, ry: 0.5 }); });
    s.at({ x: -4.9, z: 0.62 }, () => { s.lathe([[0.03, 0], [0.036, 0.01], [0.04, 0.1], [0.036, 0.1], [0.032, 0.02], [0, 0.02]], '#e9f0ee', { x: 0.12, y: 0.437, z: 0.16 }); s.torus(0.026, 0.006, '#e9f0ee', { x: 0.165, y: 0.49, z: 0.16, line: 0.6 }); });
    this.solid(-4.9, 0.62, 1.4, 0.75, 0.42);
    // tv corner
    b.at({ x: -1.3, z: -4.32 }, () => {
      b.box(2.25, 0.42, 0.44, '#8f5436', { y: 0.27, r: 0.02, grad: 0.15 }); for (const x of [-0.73, 0, 0.73]) { b.box(0.68, 0.3, 0.02, '#a8653f', { x, y: 0.28, z: 0.225 }); b.box(0.16, 0.02, 0.03, '#e2b25a', { x, y: 0.36, z: 0.24, line: 0.6 }); }
      b.box(1.62, 0.94, 0.06, '#1c1828', { y: 1.08, z: -0.02 }); b.box(0.5, 0.03, 0.22, '#1c1828', { y: 0.5, z: 0 }); b.box(0.08, 0.14, 0.05, '#1c1828', { y: 0.56, z: -0.02 });
      b.box(0.3, 0.08, 0.24, '#f3f0ea', { x: 0.82, y: 0.52, z: 0.02 }); b.box(0.16, 0.34, 0.17, '#2b2740', { x: -0.98, y: 0.65, z: 0 }); b.cyl(0.05, 0.05, 0.012, '#6b6480', { x: -0.98, y: 0.68, z: 0.09, rx: Math.PI / 2, line: 0.4 }); b.box(0.13, 0.035, 0.08, '#e8433a', { x: 0.55, y: 0.5, z: 0.12, ry: 0.4 });
    });
    this.decal(T.tvScreen(), 1.52, 0.855, -1.3, 1.08, -4.305, 0, 0, 0.55);
    this.solid(-1.3, -4.3, 2.3, 0.6, 1);
    // air conditioner
    b.box(1.02, 0.3, 0.22, '#f4eedf', { x: -1.3, y: 2.68, z: -4.48, r: 0.05 }); b.box(0.9, 0.025, 0.03, '#8d8496', { x: -1.3, y: 2.57, z: -4.37, line: 0.3 }); b.box(0.12, 0.025, 0.01, '#63c98a', { x: -0.9, y: 2.72, z: -4.365, line: 0.2 });
    // bookshelf stuffed with manga
    b.at({ x: 0.42, z: -4.43 }, () => {
      const r = T.rng(12), cols = ['#d8433a', '#f0b43c', '#2f7780', '#f3e3c7', '#5b3a72', '#e57f45', '#79a86b', '#3a4f7a'];
      for (const x of [-0.42, 0.42]) b.box(0.04, 2, 0.32, '#8f5436', { x, y: 1 }); b.box(0.84, 2, 0.02, '#5e3626', { y: 1, z: -0.15, line: 0 });
      for (let q = 0; q < 6; q++) { const y = 0.05 + q * 0.38; b.box(0.84, 0.035, 0.32, '#8f5436', { y }); if (q === 5) break; let x = -0.38; while (x < 0.33) { const w = 0.026 + r() * 0.03, h = 0.2 + r() * 0.1; if (r() > 0.1) b.box(w, h, 0.2, cols[Math.floor(r() * 8)], { x: x + w / 2, y: y + 0.02 + h / 2, z: 0.02, rz: r() > 0.88 ? -0.14 : 0, r: 0.004, line: 0.6 }); x += w + 0.003; } }
      b.box(0.24, 0.16, 0.2, '#e2603f', { x: 0.2, y: 2.08 }); b.ball(0.09, '#f0d9a0', { x: -0.2, y: 2.09 });
    });
    this.solid(0.42, -4.4, 0.95, 0.5, 2);
    // floor lamp
    b.cyl(0.15, 0.17, 0.03, '#3a3048', { x: -8, y: 0.015, z: -1.35 }); b.cyl(0.014, 0.014, 1.5, '#3a3048', { x: -8, y: 0.78, z: -1.35, line: 0.6 }); b.cyl(0.13, 0.21, 0.26, '#f7d692', { x: -8, y: 1.6, z: -1.35 });
    this.solid(-8, -1.35, 0.4, 0.4, 1.6);
    this.plant(b, -8, 0, -4.1, 1.7, '#c4573c'); this.solid(-8, -4.1, 0.5, 0.5, 1); this.plant(b, -2.25, 0, -4.05, 1.05, '#e9d9bd'); this.solid(-2.6, -4.1, 0.35, 0.4, 0.6);
    // beanbag
    b.blob(0.5, '#e0654a', 0.05, 3, { x: -2.05, y: 0.3, z: 3.35, sy: 0.72 }); b.ball(0.05, '#a83f35', { x: -2.0, y: 0.68, z: 3.3 }); this.solid(-2.05, 3.35, 0.85, 0.85, 0.6);
    // shoe rack by the door
    b.at({ x: 2.72, z: -4.36 }, () => { for (const y of [0.12, 0.36]) b.box(0.66, 0.03, 0.3, '#a8653f', { y }); for (const x of [-0.32, 0.32]) b.box(0.03, 0.42, 0.3, '#8f5436', { x, y: 0.21 }); const sh = (x: number, y: number, c: string) => { for (const k of [-0.05, 0.05]) { b.box(0.075, 0.06, 0.24, c, { x: x + k, y: y + 0.045, r: 0.028 }); } }; sh(-0.18, 0.13, '#e8433a'); sh(0.12, 0.13, '#3a4f7a'); sh(-0.1, 0.375, '#f4efe6'); sh(0.18, 0.375, '#2b2740'); });
    this.solid(2.72, -4.36, 0.75, 0.5, 0.45);
    // game pad cable + power strip: little inked doodles on the floor
    b.tube([[-1.0, 0.47, -4.05], [-1.2, 0.02, -3.7], [-2.2, 0.012, -2.9], [-3.4, 0.012, -1.6], [-4.0, 0.012, -0.4]], 0.009, '#2b2740', { line: 0.45, seg: 60 }); b.box(0.17, 0.045, 0.1, '#2b2740', { x: -4.05, y: 0.03, z: -0.32, ry: 0.6, r: 0.02 });
    this.group.add(toonMesh(b.build())); this.group.add(toonMesh(s.build(), { spec: 0.8 }));
    // electric fan with a real spinning head
    const fb = new Builder(); fb.cyl(0.17, 0.19, 0.05, '#5b98a0', { y: 0.025 }); fb.cyl(0.017, 0.02, 0.82, '#e9e2d2', { y: 0.45, line: 0.7 }); fb.box(0.1, 0.13, 0.17, '#5b98a0', { y: 0.92, z: -0.06, r: 0.04 }); fb.torus(0.23, 0.01, '#e9e2d2', { y: 0.95, z: 0.06, line: 0.7 }); for (let i = 0; i < 12; i++) fb.box(0.004, 0.23, 0.004, '#e9e2d2', { x: Math.cos((i / 12) * 6.283) * 0.115, y: 0.95 + Math.sin((i / 12) * 6.283) * 0.115, z: 0.08, rz: (i / 12) * 6.283 - Math.PI / 2, line: 0.25 });
    const fan = toonMesh(fb.build()); fan.position.set(-7.45, 0, -2.55); fan.rotation.y = 0.75; this.group.add(fan); this.solid(-7.45, -2.55, 0.4, 0.4, 1);
    const bl = new Builder(); for (let i = 0; i < 3; i++) bl.box(0.09, 0.19, 0.012, '#7fc0c4', { x: Math.sin(i * 2.094) * 0.11, y: Math.cos(i * 2.094) * 0.11, rz: -i * 2.094, ry: 0.5, r: 0.005, line: 0.5 }); bl.ball(0.035, '#e9e2d2', { seg: 8 });
    this.fan.add(toonMesh(bl.build())); this.fan.position.set(0, 0.95, 0.05); fan.add(this.fan);
    // posters: one sheet, four UV windows
    const poster = (i: number, x: number, y: number, z: number, w: number, ry: number) => {
      const m = this.decal(a.posters, w, w, x, y, z, ry, 0), uv = (m.geometry as THREE.PlaneGeometry).attributes.uv;
      const ox = i % 2, oy = i < 2 ? 1 : 0; for (let k = 0; k < uv.count; k++) uv.setXY(k, (ox + 0.015 + uv.getX(k) * 0.97) / 2, (oy + 0.015 + uv.getY(k) * 0.97) / 2);
      const f = new Builder(); f.box(w + 0.05, w + 0.05, 0.016, '#2a2036', {}); const fr = toonMesh(f.build(), { outline: 1.6 }); fr.position.copy(m.position).add(new THREE.Vector3(-Math.sin(ry) * 0.012, 0, -Math.cos(ry) * 0.012)); fr.rotation.y = ry; this.group.add(fr);
    };
    poster(0, -1.85, 2.05, -4.572, 0.66, 0); poster(3, -0.95, 2.02, -4.572, 0.6, 0); poster(2, -8.37, 1.82, 0.1, 0.92, Math.PI / 2); poster(0, -8.37, 1.75, 1.4, 0.74, Math.PI / 2); poster(1, 3.35, 1.95, -4.572, 0.72, 0);
  }

  private kitchen(_a: ApartmentAssets) {
    const b = new Builder(), s = new Builder();
    const cab = '#d9c49a', cabD = '#c2a97c', top = '#5a4a63';
    this.plane(4.95, 0.62, makeToon({ map: T.wallTile(), uvScale: [8, 1], spec: 0.25 }), 5.925, 1.2, -4.592);
    // counter run with a real sink cut-out
    b.box(1.35, 0.84, 0.6, cab, { x: 4.13, y: 0.42, z: -4.28, grad: 0.12 }); b.box(0.98, 0.62, 0.6, cab, { x: 5.3, y: 0.31, z: -4.28, grad: 0.12 }); b.box(2.6, 0.84, 0.6, cab, { x: 7.09, y: 0.42, z: -4.28, grad: 0.12 });
    b.box(4.95, 0.1, 0.52, '#6d5240', { x: 5.92, y: 0.05, z: -4.27, line: 0.3 });
    for (let i = 0; i < 9; i++) { const x = 3.74 + i * 0.547; b.box(0.5, 0.62, 0.02, cabD, { x, y: 0.47, z: -3.975, line: 0.8 }); b.box(0.02, 0.13, 0.025, '#6d5240', { x: x + (i % 2 ? -0.18 : 0.18), y: 0.62, z: -3.955, line: 0.5 }); }
    const ct = (x0: number, x1: number, z0: number, z1: number) => b.box(x1 - x0, 0.05, z1 - z0, top, { x: (x0 + x1) / 2, y: 0.865, z: (z0 + z1) / 2, r: 0.014 });
    ct(3.42, 4.88, -4.6, -3.94); ct(5.72, 8.4, -4.6, -3.94); ct(4.88, 5.72, -4.6, -4.5); ct(4.88, 5.72, -4.04, -3.94);
    s.box(0.84, 0.02, 0.46, '#8f97a8', { x: 5.3, y: 0.66, z: -4.27 }); for (const [w, d, x, z] of [[0.84, 0.02, 5.3, -4.49], [0.84, 0.02, 5.3, -4.05], [0.02, 0.46, 4.89, -4.27], [0.02, 0.46, 5.71, -4.27]]) s.box(w, 0.22, d, '#b9c0cc', { x, y: 0.77, z, line: 0.5 });
    s.tube([[5.3, 0.88, -4.54], [5.3, 1.17, -4.54], [5.3, 1.24, -4.47], [5.3, 1.22, -4.36], [5.3, 1.15, -4.33]], 0.017, '#d4d9e2', { seg: 22 }); s.cyl(0.03, 0.035, 0.05, '#d4d9e2', { x: 5.3, y: 0.91, z: -4.54 }); s.box(0.02, 0.02, 0.1, '#d4d9e2', { x: 5.36, y: 0.98, z: -4.5 });
    // stove, pots, hood, uppers
    s.box(0.74, 0.03, 0.5, '#241f30', { x: 7.35, y: 0.905, z: -4.26 }); for (const x of [7.17, 7.53]) s.torus(0.09, 0.012, '#6b6480', { x, y: 0.93, z: -4.27, rx: Math.PI / 2, line: 0.5 });
    s.cyl(0.15, 0.14, 0.17, '#d8433a', { x: 7.53, y: 1.02, z: -4.27, seg: 22 }); s.cyl(0.155, 0.155, 0.02, '#a82f2a', { x: 7.53, y: 1.115, z: -4.27, seg: 22 }); s.ball(0.022, '#2b2740', { x: 7.53, y: 1.14, z: -4.27, seg: 8 }); for (const k of [-1, 1]) s.box(0.06, 0.02, 0.04, '#2b2740', { x: 7.53 + k * 0.17, y: 1.07, z: -4.27 });
    s.cyl(0.14, 0.11, 0.045, '#3a3448', { x: 7.17, y: 0.965, z: -4.27, seg: 22 }); s.box(0.03, 0.02, 0.24, '#2b2740', { x: 7.12, y: 0.985, z: -4.05, ry: 0.2 });
    s.box(0.8, 0.12, 0.46, '#c9ced8', { x: 7.35, y: 1.78, z: -4.36 }); s.box(0.32, 0.72, 0.28, '#c9ced8', { x: 7.35, y: 2.2, z: -4.45 });
    b.box(0.6, 0.78, 0.34, cab, { x: 8.1, y: 2.02, z: -4.42 }); b.box(0.54, 0.7, 0.02, cabD, { x: 8.1, y: 2.02, z: -4.24, line: 0.7 });
    // counter props: rice cooker, Rang Dong thermos, board
    s.at({ x: 3.86, y: 0.89, z: -4.32 }, () => { s.lathe([[0, 0], [0.13, 0], [0.155, 0.03], [0.155, 0.17], [0.13, 0.22], [0.05, 0.245], [0, 0.245]], '#f7f3ea', { seg: 22 }); s.box(0.1, 0.06, 0.02, '#e2603f', { y: 0.07, z: 0.15 }); s.box(0.12, 0.02, 0.03, '#2b2740', { y: 0.255 }); });
    s.at({ x: 4.28, y: 0.89, z: -4.38 }, () => { s.lathe([[0, 0], [0.07, 0], [0.078, 0.02], [0.078, 0.27], [0.055, 0.32], [0.035, 0.34], [0.035, 0.38], [0, 0.39]], '#e2453a', { seg: 20 }); for (const y of [0.06, 0.24]) s.torus(0.079, 0.006, '#f0cf78', { y, rx: Math.PI / 2, line: 0.3 }); s.torus(0.05, 0.008, '#f0cf78', { x: 0.09, y: 0.2, line: 0.6 }); });
    b.box(0.3, 0.4, 0.025, '#c98f5e', { x: 6.68, y: 1.09, z: -4.52, rx: -0.12 }); for (let i = 0; i < 4; i++) s.cyl(0.028, 0.03, 0.13, ['#d8433a', '#f0b43c', '#6b8f4a', '#3a2a44'][i], { x: 6.0 + i * 0.085, y: 0.955, z: -4.5 });
    this.solid(5.92, -4.3, 5.0, 0.72, 0.9);
    // breakfast bar separating hall and kitchen
    b.box(0.42, 0.98, 2.05, '#a8653f', { x: 3.2, y: 0.49, z: -3.55, grad: 0.15 }); b.box(0.56, 0.06, 2.2, '#e9d9bd', { x: 3.2, y: 1.01, z: -3.55, r: 0.02 }); for (const z of [-4.2, -3.55, -2.9]) b.box(0.02, 0.72, 0.52, '#8f5436', { x: 2.985, y: 0.5, z, line: 0.7 });
    b.cyl(0.15, 0.09, 0.09, '#f3e3c7', { x: 3.2, y: 1.085, z: -3.2, seg: 20 }); for (let i = 0; i < 5; i++) b.ball(0.055, ['#f0b43c', '#e98a34', '#f0b43c', '#b9c04a', '#e2603f'][i], { x: 3.2 + Math.cos(i * 1.26) * 0.065, y: 1.15 + (i === 4 ? 0.05 : 0), z: -3.2 + Math.sin(i * 1.26) * 0.065, sy: i % 2 ? 0.8 : 1.15, seg: 10 });
    this.solid(3.2, -3.55, 0.56, 2.15, 1);
    // trash can
    b.lathe([[0, 0], [0.17, 0], [0.18, 0.02], [0.215, 0.5], [0.225, 0.52], [0.205, 0.52], [0.17, 0.05], [0, 0.05]], '#5d8c94', { x: BIN.x, z: BIN.z, seg: 22, grad: 0.2 }); for (const y of [0.14, 0.38]) b.torus(0.186 + y * 0.05, 0.007, '#3f6b73', { x: BIN.x, y, z: BIN.z, rx: Math.PI / 2, line: 0.3 });
    this.solid(BIN.x, BIN.z, 0.42, 0.42, 0.5);
    // fridge on the east wall, mum's note on it
    s.at({ x: 7.98, z: -2.75 }, () => { s.box(0.74, 1.82, 0.76, '#dfe9e2', { y: 0.93, r: 0.045 }); s.box(0.02, 1.08, 0.7, '#eaf3ec', { x: -0.38, y: 0.6, r: 0.01 }); s.box(0.02, 0.56, 0.7, '#eaf3ec', { x: -0.38, y: 1.5, r: 0.01 }); for (const [y, h] of [[1.38, 0.24], [0.95, 0.34]]) s.box(0.035, h, 0.03, '#8d97a5', { x: -0.41, y, z: -0.27 }); });
    this.decal(T.fridgeNote(), 0.27, 0.27, 7.583, 1.5, -2.66, -Math.PI / 2, 0, 0.12); b.ball(0.022, '#e2453a', { x: 7.58, y: 1.63, z: -2.66, seg: 8, line: 0.6 }); b.ball(0.022, '#2f7780', { x: 7.585, y: 0.95, z: -2.6, seg: 8, line: 0.6 });
    this.solid(7.98, -2.75, 0.9, 0.9, 1.8);
    // 20L water bottle on its stand
    b.box(0.34, 0.4, 0.34, '#f3e3c7', { x: 8.08, y: 0.2, z: -1.75 }); s.lathe([[0, 0], [0.13, 0], [0.14, 0.03], [0.14, 0.3], [0.05, 0.4], [0.05, 0.44], [0, 0.44]], '#6fb4d6', { x: 8.08, y: 0.4, z: -1.75, seg: 20 }); this.solid(8.08, -1.75, 0.42, 0.42, 0.8);
    // dining table + iconic red plastic stools
    b.at({ x: 5.95, z: 1.15, ry: -0.05 }, () => { b.box(1.55, 0.06, 0.88, '#c98f5e', { y: 0.72, r: 0.025 }); b.box(1.35, 0.08, 0.7, '#a8653f', { y: 0.66, line: 0.5 }); for (const x of [-0.68, 0.68]) for (const z of [-0.34, 0.34]) b.box(0.07, 0.7, 0.07, '#a8653f', { x, y: 0.35, z }); b.box(0.42, 0.006, 0.3, '#d8433a', { x: 0.35, y: 0.755, z: 0.1, line: 0.4 }); });
    this.solid(5.95, 1.15, 1.5, 0.85, 0.75);
    const stool = (x: number, z: number, ry: number, tip = 0) => { b.at({ x, y: tip ? 0.16 : 0, z, ry, rz: tip }, () => { b.box(0.32, 0.04, 0.32, '#e2392f', { y: 0.42, r: 0.02 }); b.cyl(0.03, 0.03, 0.045, '#b3261f', { y: 0.425, line: 0.4 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.05, 0.42, 0.05, '#c92d25', { x: sx * 0.14, y: 0.21, z: sz * 0.14, rz: sx * 0.06, rx: -sz * 0.06, r: 0.012 }); for (const k of [-1, 1]) { b.box(0.28, 0.04, 0.02, '#c92d25', { y: 0.2, z: k * 0.155, line: 0.6 }); b.box(0.02, 0.04, 0.28, '#c92d25', { x: k * 0.155, y: 0.2, line: 0.6 }); } }); };
    stool(5.35, 0.42, 0.2); stool(6.6, 0.38, -0.3); stool(5.2, 1.95, 0.5); stool(6.9, 2.05, 0.1, Math.PI / 2);
    this.solid(5.35, 0.42, 0.36, 0.36, 0.45); this.solid(6.6, 0.38, 0.36, 0.36, 0.45); this.solid(5.2, 1.95, 0.36, 0.36, 0.45); this.solid(6.75, 2.05, 0.5, 0.42, 0.35);
    // wall rack on the east side
    b.box(0.2, 0.04, 1.6, '#8f5436', { x: 8.28, y: 1.55, z: 1.2 }); const jr = T.rng(5); for (let i = 0; i < 8; i++) { const h = 0.12 + jr() * 0.12; s.cyl(0.05, 0.05, h, ['#e98a34', '#f3e3c7', '#6b8f4a', '#d8433a'][i % 4], { x: 8.28, y: 1.57 + h / 2, z: 0.52 + i * 0.195 }); }
    this.group.add(toonMesh(b.build())); this.group.add(toonMesh(s.build(), { spec: 0.9 }));
  }

  private makeShaftMat() {
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
      uniforms: { uTime: U.uTime, uAmt: { value: 1 } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vUv; varying vec3 vW; uniform float uTime,uAmt; ${GLSL_LIB}
        void main(){ float t=vUv.y; float s=.55+.45*vno(vec2(vUv.x*9.+vW.x*1.3,uTime*.12+vW.y*.7)); float a=pow(1.-t,1.5)*smoothstep(0.,.05,t)*s*.085*uAmt; a*=smoothstep(-.02,.25,vW.y); oC=vec4(vec3(1.,.80,.48),a); oI=vec4(0.); }`,
    });
    applyBlend(m, true);
    return m;
  }

  private prism(x0: number, x1: number, y0: number, y1: number, L: number) {
    const d = U.uSun.value, z = -4.58, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], pos: number[] = [], uv: number[] = [], ix: number[] = [];
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], n = pos.length / 3; for (const [e, t] of [[p, 0], [q, 0], [q, 1], [p, 1]] as const) { pos.push(e[0] + d.x * L * t, e[1] + d.y * L * t, z + d.z * L * t); uv.push(e === p ? 0 : 1, t); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, this.shaftMat); m.renderOrder = 5; m.layers.enable(LAYER.NOREFLECT); this.group.add(m); return m;
  }
  private shafts() {
    for (let i = 0; i < 4; i++) this.prism(-6.94 + i * 1.1, -5.96 + i * 1.1, 0.1, 1.94, 6.6);
    for (const x of [4.15, 5.35]) this.prism(x, x + 1.1, 1.2, 1.84, 4.6);
    this.doorShaft = this.prism(1.2, 2.1, 0.05, 2.08, 7.5); this.doorShaft.visible = false;
  }

  private makeMotes() {
    const n = 150, r = T.rng(77), p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = i % 4 === 0; const x = k ? 4.2 + r() * 2.3 : -7 + r() * 4.4, y = k ? 1.2 + r() : r() * 2.4, l = r() * 5.5; p[i * 3] = x + U.uSun.value.x * l; p[i * 3 + 1] = Math.max(0.1, y + U.uSun.value.y * l); p[i * 3 + 2] = -4.5 + U.uSun.value.z * l; s[i] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: { uTime: U.uTime, uRes: U.uRes },
      vertexShader: `attribute float aS; varying float vA; uniform float uTime; uniform vec2 uRes; void main(){ vec3 p=position+vec3(sin(uTime*.3+aS*40.)*.25,sin(uTime*.22+aS*70.)*.18,cos(uTime*.26+aS*55.)*.25); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=(1.6+aS*3.)*uRes.y/1080.*clamp(7./-v.z,.6,3.); vA=.35+.65*pow(.5+.5*sin(uTime*(.7+aS)+aS*90.),2.); }`,
      fragmentShader: `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying float vA; void main(){ float d=length(gl_PointCoord-.5); oC=vec4(1.3,1.05,.7,smoothstep(.5,.38,d)*vA*.85); oI=vec4(0.); }`,
    });
    applyBlend(m, true);
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.layers.enable(LAYER.NOREFLECT);
    return pts;
  }

  /** 0 closed .. 1 slammed open. Returns true when the shadow map must be re-rendered. */
  setDoor(v: number) { const was = this.doorOpen; this.doorOpen = v; this.door.rotation.y = v * 1.82; this.doorShaft.visible = v > 0.35; return was !== v; }
  setHandle(a: number) { this.handle.rotation.z = a; }
  setClock(minutesLeft: number) { const m = 30 - minutesLeft; this.hands[1].rotation.z = -(m / 60) * Math.PI * 2; this.hands[0].rotation.z = -((17 + m / 60) / 12) * Math.PI * 2; }

  update(dt: number, cam: THREE.Camera) {
    this.fan.rotation.z -= dt * 9;
    this.curtains.forEach((c, i) => { c.scale.x = 1 + Math.sin(U.uTime.value * 0.9 + i * 2) * 0.035; c.rotation.y = Math.sin(U.uTime.value * 0.7 + i) * 0.05; });
    // matte-painting cheat: keep the sunset framed in the balcony door from any camera height
    const p = cam.position, zc = Math.max(p.z + 4.6, 0.6), yh = p.y + (1.75 - p.y) * (Math.min(p.z + 21, 60) / zc);
    this.sky.position.y = THREE.MathUtils.clamp(yh, -16, 9) + 0.6;
    this.sky.position.x = -1.5 + p.x * 0.45;
  }
}

export type { Part };
