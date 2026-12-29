import * as THREE from 'three';
import cityUrl from '@/assets/city.jpg';
import familyUrl from '@/assets/family.jpg';
import posterUrl from '@/assets/poster.jpg';
import { PERCH } from '../actors/cat';
import { lerp, Rng, TAU } from '../core/math';
import type { ThemeId } from '../../fusion/catalog';
import { ball, box, build, cyl, lathe, Part, sheet, tube, type Col, type V3 } from '../gfx/geo';
import { atlas, caroTexture, CELL, gachTexture, rugTexture, sfxTexture, tileTexture, wallTexture, woodTexture, xamTexture } from '../gfx/textures';
import { caster, charMat, envMat, flatMat, G, glowMat, LAYER_DYN, LAYER_STATIC, lineMat, toonMesh } from '../gfx/toon';
import { LAYOUT, plane, plant, type Rect, shape, tee, WOOD, WOOD_D } from './themes';

export const RX0 = -6, RX1 = 6.4, RZ0 = -4, RZ1 = 3.6, RH = 2.85;
export const DOOR_X: [number, number] = [-4.5, -0.9];
export const DOOR_H = 2.35;
export const FAN = new THREE.Vector3(.35,2.6,-.9);
export const BIN = new THREE.Vector3(2.12, 0, -3.42);
export const SINK = new THREE.Vector3(3.9, 0.86, -3.68);

/** Axis-aligned blockers: x0, x1, z0, z1. The shell is constant, the rest is swapped per floor. */
const SHELL: Rect[] = [[2.46, 6.4, -4, -3.36], [1.86, 2.38, -4, -3.2], [5.98, 6.4, 1.7, 2.8], [-0.62, -0.1, -4, -3.4]];
export const BLOCKS: Rect[] = [...SHELL];
export const ROUND: V3[] = [];

export function collide(p: THREE.Vector3, r: number) {
  let hit = false;
  for (const [x0, x1, z0, z1] of BLOCKS) {
    const cx = Math.min(x1, Math.max(x0, p.x)), cz = Math.min(z1, Math.max(z0, p.z)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    hit = true;
    if (d > 1e-4) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
    else {
      const e = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], m = e.indexOf(Math.min(...e));
      if (m === 0) p.x = x0 - r; else if (m === 1) p.x = x1 + r; else if (m === 2) p.z = z0 - r; else p.z = z1 + r;
    }
  }
  for (const [x, z, q] of ROUND) {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-4;
    if (d < r + q) { hit = true; p.x = x + (dx / d) * (r + q); p.z = z + (dz / d) * (r + q); }
  }
  const x = Math.min(RX1 - r, Math.max(RX0 + r, p.x)), z = Math.min(RZ1 - r, Math.max(RZ0 + r, p.z));
  if (x !== p.x || z !== p.z) hit = true;
  p.x = x; p.z = z;
  return hit;
}
export const blocked = (x: number, z: number, r: number) => { const q = new THREE.Vector3(x, 0, z); return collide(q, r); };

const ALU = 0x6f9096;

function walls() {
  const out: Part[] = [];
  const wall = (x0: number, x1: number, y1: number, holes: number[][], place: (p: Part) => Part) => {
    const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b), ys = [...new Set([0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
      if (holes.some((h) => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])) continue;
      const p = plane(xs[i + 1] - xs[i], ys[j + 1] - ys[j]).at(cx, cy, 0).paint(0xffffff);
      p.uv(([x, y]) => [x / 2.4, y / 2.4]); p.textured = true;
      out.push(place(p));
    }
  };
  wall(RX0, RX1, RH, [[DOOR_X[0], DOOR_X[1], 0, DOOR_H], [3.1, 4.7, 1.22, 2.12]], (p) => p.at(0, 0, RZ0));
  wall(-RZ1, -RZ0, RH, [], (p) => p.rot(0, 90, 0).at(RX0, 0, 0));
  wall(RZ0, RZ1, RH, [[0.1, 1.16, 0, 2.14]], (p) => p.rot(0, -90, 0).at(RX1, 0, 0));
  wall(-RX1, -RX0, RH, [], (p) => p.rot(0, 180, 0).at(0, 0, RZ1));
  const ceil = plane(RX1 - RX0, RZ1 - RZ0).rot(90, 0, 0).at((RX0 + RX1) / 2, RH, (RZ0 + RZ1) / 2).paint(0xf7ead0);
  ceil.uv(([x, , z]) => [x / 2.4, z / 2.4]); ceil.textured = true;
  out.push(ceil);
  return out;
}

/** Everything that comes with the lease. */
function furniture() {
  const S: Part[] = [], r = new Rng(21);
  const B = (w: number, h: number, d: number, x: number, y: number, z: number, c: Col, rad = 0.012, ry = 0) => { const p = box(w, h, d, rad, 2).rot(0, ry, 0).at(x, y, z).paint(c); S.push(p); return p; };
  const add = (p: Part, c?: Col) => { if (c != null) p.paint(c); S.push(p); return p; };

  /* balcony door frame, railing, laundry */
  const [dx0, dx1] = DOOR_X, dw = dx1 - dx0, F = 0.07;
  for (const x of [dx0, dx1]) B(F, DOOR_H, 0.16, x, DOOR_H / 2, RZ0, ALU, 0.008);
  B(dw + F, F, 0.16, (dx0 + dx1) / 2, DOOR_H, RZ0, ALU, 0.008); B(dw, 0.03, 0.18, (dx0 + dx1) / 2, 0.015, RZ0, ALU, 0.004);
  for (const [a, b, z] of [[dx0, dx0 + dw * 0.53, RZ0 - 0.03], [dx0 + dw * 0.03, dx0 + dw * 0.56, RZ0 + 0.03]] as const) {
    for (const x of [a + 0.035, b - 0.035]) B(0.06, DOOR_H - 0.05, 0.035, x, DOOR_H / 2, z, ALU, 0.006);
    for (const y of [0.09, 0.5, DOOR_H - 0.06]) B(b - a, 0.055, 0.035, (a + b) / 2, y, z, ALU, 0.006);
  }
  B(6.4, 0.12, 1.4, -2.7, -0.07, -4.75, 0xcdb79a);
  B(6.2, 0.05, 0.07, -2.7, 1.02, -5.35, 0x3f6f73, 0.01); B(6.2, 0.04, 0.04, -2.7, 0.12, -5.35, 0x3f6f73, 0.006);
  for (let i = 0; i < 33; i++) B(0.022, 0.9, 0.022, -5.7 + i * 0.188, 0.57, -5.35, 0x3f6f73, 0);
  add(tube([[-5.8, 2.3, -4.95], [-2.7, 2.2, -4.95], [0.3, 2.3, -4.95]], [0.008, 0.008, 0.008], { seg: 6 }), 0x3a3040);
  add(tee(0xf9f1e2).at(-3.95, 2.24, -4.96)); add(tee(0xe4574b).at(-1.35, 2.25, -4.96));
  add(shape([[-0.22, -0.7], [0.22, -0.7], [0.22, 0], [-0.22, 0]]), 0x4a78c9).at(-3.28, 2.22, -4.96);
  for (const p of [...plant(-5.1, -5.05, 0.8, r, 0xc7683f), ...plant(-0.45, -4.95, 0.95, r, 0xd9c7a2)]) S.push(p);

  /* wall dressing */
  add(cyl(0.185, 0.035, 30, 0.185).rot(90, 0, 0).at(0.89, 2.16, -3.995), 0xe0452f); add(cyl(0.155, 0.006, 30).rot(90, 0, 0).at(0.89, 2.16, -3.96), 0xfffaf0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; B(0.012, i % 3 ? 0.018 : 0.034, 0.004, 0.89 + Math.sin(a) * 0.13, 2.16 + Math.cos(a) * 0.13, -3.951, 0x2b2632, 0); }
  B(0.36, 0.46, 0.02, -0.42, 1.7, -3.985, 0xb33a34, 0.006); B(0.32, 0.34, 0.03, -0.42, 1.66, -3.975, 0xffffff, 0.004).cell(CELL.calendar);
  B(0.92, 1.2, 0.03, -5.24, 1.62, -3.98, 0x3a2a2a, 0.006); B(0.62, 0.62, 0.03, 1.98, 1.78, -3.98, WOOD_D, 0.008);
  B(1.0, 0.3, 0.24, -5.86, 2.45, -0.1, 0xf1ece0, 0.03, 90); B(0.8, 0.02, 0.02, -5.735, 2.33, -0.1, 0xb9b2a6, 0, 90);

  /* fan (static body) */
  add(lathe([[0, 0], [0.2, 0], [0.2, 0.03], [0.06, 0.06], [0.024, 0.09], [0.02, 0.88], [0, 0.88]], 20).at(-0.36, 0, -3.7), 0x3d8fc4);

  /* kitchen */
  const CB = 0xe6e2c9, DR = 0xc9d6ba, TOP = 0x6a5660;
  B(3.0, 0.8, 0.56, 3.98, 0.44, -3.7, CB, 0.008); B(3.0, 0.07, 0.5, 3.98, 0.035, -3.72, 0x5a4650, 0);
  for (let i = 0; i < 5; i++) { B(0.55, 0.56, 0.02, 2.78 + i * 0.6, 0.42, -3.41, DR, 0.01); B(0.55, 0.1, 0.02, 2.78 + i * 0.6, 0.77, -3.41, DR, 0.008); B(0.016, 0.13, 0.022, 2.78 + i * 0.6 + (i % 2 ? -0.2 : 0.2), 0.6, -3.395, 0xb98a4c, 0.004); }
  const sx = SINK.x, tz = -3.68;
  B(sx - 0.36 - 2.46, 0.05, 0.68, (2.46 + sx - 0.36) / 2, 0.865, tz, TOP, 0.012); B(5.52 - sx - 0.36, 0.05, 0.68, (5.52 + sx + 0.36) / 2, 0.865, tz, TOP, 0.012);
  B(0.74, 0.05, 0.12, sx, 0.865, -3.4, TOP, 0.01); B(0.74, 0.05, 0.14, sx, 0.865, -3.95, TOP, 0.01);
  add(box(0.72, 0.24, 0.44, 0.03, 2).at(sx, 0.77, tz).flip(), 0xb4b9c6);
  add(tube([[sx, 0.88, -3.93], [sx, 1.16, -3.93], [sx, 1.24, -3.86], [sx, 1.18, -3.76]], [0.018, 0.016, 0.016, 0.018], { seg: 10, rings: 16, ref: [1, 0, 0] }), 0xd7dbe6); B(0.12, 0.02, 0.03, sx, 0.94, -3.9, 0xd7dbe6, 0.008);
  B(0.72, 0.08, 0.44, 5.06, 0.93, -3.7, 0xd3d6de, 0.02); B(0.68, 0.015, 0.4, 5.06, 0.975, -3.7, 0x2f2a36, 0.004);
  for (const x of [4.9, 5.24]) { add(cyl(0.085, 0.02, 18, 0.075).at(x, 0.98, -3.72), 0x8d8a99); add(cyl(0.04, 0.03, 12).at(x, 0.98, -3.72), 0xb5722c); }
  for (const x of [4.86, 5.26]) add(cyl(0.028, 0.02, 12).rot(90, 0, 0).at(x, 0.93, -3.482), 0xd23b30);
  add(lathe([[0, 0], [0.125, 0], [0.135, 0.02], [0.135, 0.15], [0.142, 0.155], [0.13, 0.17], [0.03, 0.2], [0, 0.2]], 22).at(5.24, 1.005, -3.72), 0xd94a35); add(ball(0.022, 0.018, 0.022, 10, 6).at(5.24, 1.22, -3.72), 0x2b2632);
  for (const s of [1, -1]) B(0.05, 0.02, 0.03, 5.24 + s * 0.16, 1.12, -3.72, 0x2b2632, 0.006);
  B(1.56, 0.74, 0.34, 5.6, 2.06, -3.82, CB, 0.01); for (let i = 0; i < 3; i++) { B(0.49, 0.68, 0.02, 5.08 + i * 0.52, 2.06, -3.64, DR, 0.01); B(0.016, 0.1, 0.02, 5.08 + i * 0.52 + 0.19, 1.82, -3.625, 0xb98a4c, 0.004); }
  B(0.56, 0.028, 0.22, 2.76, 1.62, -3.88, WOOD, 0.006); for (let i = 0; i < 3; i++) add(cyl(0.05, 0.13, 14).at(2.58 + i * 0.17, 1.634, -3.88), [0xd9483b, 0xf2c14a, 0x5a9b62][i]);
  for (const x of [3.1, 4.7]) B(0.05, 0.92, 0.14, x, 1.67, RZ0, ALU, 0.006); for (const y of [1.22, 2.12]) B(1.64, 0.05, 0.16, 3.9, y, RZ0, ALU, 0.006); B(0.04, 0.9, 0.05, 3.9, 1.67, RZ0, ALU, 0.004);
  // fridge
  B(0.76, 1.74, 0.66, 5.98, 0.88, -3.66, 0xd3e5dd, 0.045); B(0.74, 0.012, 0.02, 5.98, 1.18, -3.325, 0x74928c, 0); B(0.03, 0.34, 0.035, 5.69, 0.94, -3.31, 0xaeb7bd, 0.008); B(0.03, 0.22, 0.035, 5.69, 1.36, -3.31, 0xaeb7bd, 0.008);
  B(0.2, 0.2, 0.008, 6.08, 1.44, -3.322, 0xffffff, 0).cell(CELL.note); B(0.13, 0.16, 0.008, 5.86, 1.42, -3.322, 0xf5f0e2, 0); add(ball(0.018, 0.018, 0.01, 8, 6).at(5.86, 1.49, -3.315), 0xd9483b);
  add(lathe([[0, 0], [0.13, 0], [0.15, 0.03], [0.15, 0.17], [0.12, 0.22], [0, 0.23]], 20).at(5.72, 1.75, -3.7), 0xf3e8da);

  /* entrance */
  for (const z of [0.07, 1.19]) B(0.14, 2.2, 0.08, 6.38, 1.1, z, WOOD_D, 0.006); B(0.14, 0.08, 1.2, 6.38, 2.18, 0.63, WOOD_D, 0.006);
  for (const y of [0.1, 0.36, 0.62]) B(0.34, 0.03, 1.04, 6.2, y, 2.25, WOOD, 0.006); for (const z of [1.74, 2.76]) B(0.34, 0.66, 0.03, 6.2, 0.33, z, WOOD, 0.006);
  for (let i = 0; i < 5; i++) for (const s of [0.05, -0.05]) add(box(0.23, 0.07, 0.08, 0.03, 2).rot(0, r.range(-8, 8), 0).at(6.18, i < 3 ? 0.15 : 0.41, 1.9 + (i % 3) * 0.3 + s), [0xd9483b, 0x2b2632, 0xf3e8da, 0x4a78c9, 0x8a5a3a][i]);

  /* skirting */
  const sk = 0xc99a66;
  B(DOOR_X[0] - RX0, 0.09, 0.025, (RX0 + DOOR_X[0]) / 2, 0.045, -3.988, sk, 0.004); B(3.4, 0.09, 0.025, 0.8, 0.045, -3.988, sk, 0.004); B(0.025, 0.09, 7.6, -5.988, 0.045, -0.2, sk, 0.004);
  B(0.025, 0.09, 4.0, 6.388, 0.045, -1.9, sk, 0.004); B(0.025, 0.09, 2.4, 6.388, 0.045, 2.4, sk, 0.004); B(12.4, 0.09, 0.025, 0.2, 0.045, 3.588, sk, 0.004);
  return S;
}

export class Room {
  cfan = new THREE.Group();
  group = new THREE.Group();
  floor: THREE.Mesh;
  private wallMesh: THREE.Mesh;
  private roofCutaway=false;
  private skyForward=new THREE.Vector3();
  floorMat: THREE.ShaderMaterial;
  rug: THREE.Group;
  bin: THREE.Group;
  door = new THREE.Group();
  hall: THREE.Mesh;
  screen: THREE.ShaderMaterial;
  shafts: THREE.Mesh;
  shaftMat: THREE.ShaderMaterial;
  theme: ThemeId = 'khach';
  private wallMat: THREE.ShaderMaterial;
  private line: THREE.ShaderMaterial;
  private tv: THREE.Mesh;
  sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private sets: Partial<Record<ThemeId, THREE.Group>> = {};
  private tex: Record<string, THREE.Texture> = {};
  private blades = new THREE.Group();
  private fanHead = new THREE.Group();
  private hands: THREE.Mesh[] = [];
  private binSq = 0;
  private motes: THREE.Points;

  /** Roof is the final 1×1 quad in walls(). A temporary cinematic cutaway
   * omits just those two triangles, leaving every wall/furniture unchanged. */
  setCeilingVisible(visible: boolean) {
    const geo = this.wallMesh.geometry;
    geo.setDrawRange(0, visible ? Infinity : (geo.index?.count ?? 6)-6);
    this.roofCutaway = !visible;
    if (visible) {
      // Exact original city billboard transform, restored on whiteout/reset.
      this.sky.position.set(-3, 0.4, -19);
      this.sky.rotation.set(0, 0, 0);
      this.sky.scale.set(1, 1, 1);
    }
  }

  /** Reframe only the same original sky billboard while the roof is hidden.
   * Camera-facing, aspect-preserving overscan covers the entire cine frustum,
   * even when the shot aims diagonally left instead of at the back wall. */
  frameCinematicSky(camera: THREE.PerspectiveCamera) {
    if (!this.roofCutaway) return;
    const distance = 34;
    camera.getWorldDirection(this.skyForward);
    this.sky.position.copy(camera.position).addScaledVector(this.skyForward, distance);
    this.sky.lookAt(camera.position);
    const height = 2 * distance * Math.tan(camera.fov * Math.PI / 360);
    const scale = 1.35 * Math.max(height / 25.9, height * camera.aspect / 46);
    this.sky.scale.setScalar(scale);
    this.sky.updateMatrixWorld();
  }

  constructor(scene: THREE.Scene) {
    const g = this.group, at = atlas();
    scene.add(g);
    const line = (this.line = lineMat({ px: 1.75, mix: 0.92, inkWhite: true, ref: 8 }));

    this.wallMat = envMat(wallTexture()); const w = new THREE.Mesh(build(walls()), this.wallMat);
    this.wallMesh=w; g.add(caster(w, LAYER_STATIC));

    this.floorMat = envMat(null, { floor: true });
    const f = plane(RX1 - RX0, RZ1 - RZ0).rot(-90, 0, 0).at((RX0 + RX1) / 2, 0, (RZ0 + RZ1) / 2).paint(0xffffff);
    f.uv(([x, , z]) => [x / 2.56, -z / 2.56]); f.textured = true;
    this.floor = new THREE.Mesh(build([f]), this.floorMat);
    g.add(this.floor);

    g.add(caster(toonMesh(build(furniture()), envMat(at), line), LAYER_STATIC));

    const tile = (x0: number, x1: number, y0: number, y1: number) => { const p = plane(x1 - x0, y1 - y0).at((x0 + x1) / 2, (y0 + y1) / 2, RZ0 + 0.012).paint(0xffffff); p.uv(([x, y]) => [x / 0.9, y / 0.9]); p.textured = true; return p; };
    g.add(new THREE.Mesh(build([tile(2.4, 6.4, 0.88, 1.2), tile(2.4, 3.07, 1.2, 1.6), tile(4.73, 6.4, 1.2, 1.7)]), envMat(tileTexture())));

    const rp = box(3.3, 0.016, 2.3, 0.006, 1).paint(0xffffff); rp.uv(([x, , z]) => [x / 3.3 + 0.5, 0.5 - z / 2.3]); rp.textured = true;
    this.rug = toonMesh(build([rp]), envMat(rugTexture()), line);
    this.rug.position.set(-2.9, 0.008, 0.35);
    g.add(this.rug);

    const L = new THREE.TextureLoader(), img = (u: string) => { const t = L.load(u); t.anisotropy = 4; return t; };
    const pic = (u: string, pw: number, ph: number, x: number, y: number) => { const p = plane(pw, ph).at(x, y, -3.96).paint(0xffffff); p.textured = true; g.add(new THREE.Mesh(build([p]), envMat(img(u)))); };
    pic(posterUrl, 0.84, 1.12, -5.24, 1.62); pic(familyUrl, 0.54, 0.54, 1.98, 1.78);

    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(46, 25.9), flatMat({ map: img(cityUrl), k: 1.12, inkV: 1 }));
    this.sky.position.set(-3, 0.4, -19);
    g.add(this.sky);

    this.screen = flatMat({ map: at, col: 0xffffff, k: 1.05, inkV: 1 });
    const sp = plane(1.22, 0.68).at(0.89, 0.945, -3.772).paint(0xffffff).cell(CELL.screen, 1, 0.62, 0, 0.36);
    this.tv = new THREE.Mesh(build([sp]), this.screen); g.add(this.tv);

    /* pleated curtains, lit through by the sun */
    const cur = (x0: number, x1: number) => sheet(44, 10, (u, v) => { const x = lerp(x0, x1, u), k = u * TAU * 5; return [x, lerp(0.05, 2.52, v), RZ0 + 0.16 + Math.sin(k) * 0.045 * (1.15 - v * 0.4) + Math.sin(k * 0.5) * 0.02]; }, 0.006).paint(0xffe2a6, 0xe8a468);
    const cm = charMat({ light: new THREE.Vector3(-0.82, 0.12, 0.42).normalize(), rim: 0, sway: true });
    const cg = new THREE.Mesh(build([cur(-5.02, -4.32), cur(-1.18, -0.62)], false, true), cm);
    g.add(caster(cg, LAYER_STATIC));
    g.add(toonMesh(build([tube([[-5.15, 2.54, -3.84], [-0.5, 2.54, -3.84]], [0.018, 0.018], { seg: 8 }).paint(0x8a5a34)]), envMat(at), line));

    /* moving things */
    const mv = (p: Part[]) => toonMesh(build(p), envMat(at), line);
    const FC = 0x2f8f86, top = new THREE.Group(), fb: Part[] = [];
    top.add(mv([tube([[0, 0.04, 0], [0, 0.7, 0]], [0.014, 0.014], { seg: 8 }).paint(0x3a3040), lathe([[0, -0.07], [0.07, -0.06], [0.125, -0.01], [0.125, 0.05], [0.05, 0.09], [0, 0.09]], 24).paint(FC), lathe([[0, 0.58], [0.05, 0.58], [0.075, 0.69], [0, 0.69]], 16).paint(FC)]));
    for (let i = 0; i < 3; i++) fb.push(box(0.62, 0.014, 0.15, 0.006, 1).rot(9, 0, 0).at(0.48, 0.01, 0).rot(0, i * 120, 0).paint(0xf3e8da), box(0.2, 0.014, 0.045, 0.005, 1).at(0.17, 0.01, 0).rot(0, i * 120, 0).paint(FC));
    this.cfan.add(mv(fb)); top.add(this.cfan); top.position.copy(FAN); g.add(caster(top, LAYER_DYN));

    const cage = lathe([[0.03, 0], [0.2, 0.02], [0.235, 0.06], [0.2, 0.1], [0.03, 0.12]], 26, 0).rot(90, 0, 0);
    this.fanHead.add(new THREE.Mesh(build([cage.paint(0xbfe6f5)]), flatMat({ col: 0xd8f2fb, transparent: true, side: THREE.DoubleSide })));
    (this.fanHead.children[0] as THREE.Mesh<any, THREE.ShaderMaterial>).material.uniforms.uO.value = 0.22;
    const bl: Part[] = [cyl(0.035, 0.05, 12).rot(90, 0, 0).at(0, 0, 0.03).paint(0xe23a35)];
    for (let i = 0; i < 4; i++) bl.push(tube([[0.03, 0, 0.055], [0.1, 0.03, 0.05], [0.19, 0.02, 0.06]], [[0.02, 0.004], [0.06, 0.004], [0.05, 0.004]], { seg: 10, ref: [0, 0.25, 1] }).rot(0, 0, i * 90, 'XYZ').paint(0x5cc3ee));
    this.blades.add(mv(bl));
    this.fanHead.add(this.blades, mv([tube([[0, -0.04, -0.1], [0, 0, -0.03]], [0.06, 0.055], { seg: 14 }).paint(0x3d8fc4)]));
    this.fanHead.position.set(-0.36, 0.98, -3.66);
    g.add(caster(this.fanHead, LAYER_DYN));

    const binB = lathe([[0, 0], [0.19, 0], [0.235, 0.56], [0.255, 0.56], [0.255, 0.6], [0.225, 0.6], [0.2, 0.05], [0, 0.05]], 26).paint(0x2fa35b);
    const lid = lathe([[0.25, 0.6], [0.24, 0.66], [0.15, 0.755], [0, 0.785]], 26, 60).paint(0xf2c21f), hole = ball(0.13, 0.05, 0.06, 16, 8).at(0, 0.7, 0.165).paint(0x1a1420);
    this.bin = toonMesh(build([binB, lid, hole]), envMat(at), lineMat({ px: 2.1, mix: 0.6, inkWhite: true }));
    this.bin.position.copy(BIN);
    g.add(caster(this.bin, LAYER_DYN));

    const leaf = [box(0.055, 2.1, 1.02, 0.01, 1).at(0, 1.06, 0.51).paint(0xa65f35), box(0.02, 0.78, 0.74, 0.012).at(-0.03, 1.58, 0.51).paint(0xbd7341), box(0.02, 0.74, 0.74, 0.012).at(-0.03, 0.56, 0.51).paint(0xbd7341), box(0.07, 0.035, 0.14, 0.012).at(-0.06, 1.04, 0.9).paint(0xf0cf7a), cyl(0.022, 0.03, 12).rot(0, 0, 90).at(-0.02, 1.5, 0.51).paint(0xf0cf7a)];
    this.door.add(mv(leaf));
    this.door.position.set(6.4, 0, 0.12);
    g.add(caster(this.door, LAYER_DYN));
    this.hall = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), flatMat({ col: 0xfff3cf, k: 1.7 }));
    this.hall.rotation.y = -Math.PI / 2; this.hall.position.set(8.4, 1.4, 0.63);
    this.hall.visible = false;
    g.add(this.hall);

    for (const [l, wd] of [[0.075, 0.016], [0.115, 0.011]]) {
      const h = new THREE.Mesh(build([box(wd, l, 0.006, 0).at(0, l / 2 - 0.012, 0).paint(0x2b2632)]), envMat(at));
      h.position.set(0.89, 2.16, -3.944); this.hands.push(h); g.add(h);
    }

    /* sunlight shafts + dust motes, clipped to the real light volume */
    this.shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: G.uTime, uK: { value: 1 }, uC: { value: new THREE.Vector3(1, 0.8, 0.44) }, uInk: G.uInk, uDark: G.uDark },
      vertexShader: `attribute float aS; varying vec2 vUv; varying float vS; void main(){vUv=uv; vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv; varying float vS; uniform float uTime,uK,uInk,uDark; uniform vec3 uC; void main(){ if(uInk>.5) discard; float a=(1.-vUv.x)*(.05+.022*sin(uTime*.5+vS*4.))*uK*(1.-uDark); gl_FragColor=vec4(uC*a,1.); }`,
    });
    const sg = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [], A: number[] = [], S = G.uSun.value, tt = (y: number) => y / S.y;
    for (let i = 0; i < 6; i++) {
      const x = lerp(DOOR_X[0] + 0.1, DOOR_X[1] - 0.1, i / 5), y1 = DOOR_H, end: V3 = [x - S.x * tt(y1), 0, RZ0 - S.z * tt(y1)];
      P.push(x, 0, RZ0, x, y1, RZ0, ...end); U.push(0, 0, 0, 1, 1, 0); A.push(i, i, i);
    }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(A, 1));
    this.shafts = new THREE.Mesh(sg, this.shaftMat);
    g.add(this.shafts);

    const mp = new Float32Array(170 * 3), rr = new Rng(4);
    for (let i = 0; i < mp.length; i += 3) { mp[i] = rr.range(-4.5, 1.2); mp[i + 1] = rr.range(0, 2.4); mp[i + 2] = rr.range(-4, 0.2); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    this.motes = new THREE.Points(mg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: G.uTime, uSun: G.uSun, uRes: G.uRes, uInk: G.uInk, uDark: G.uDark },
      vertexShader: `uniform float uTime; uniform vec3 uSun; uniform vec2 uRes; varying float vA; void main(){ vec3 p=position; float s=p.x*7.+p.z*13.;
        p+=vec3(sin(uTime*.31+s),sin(uTime*.23+s*1.7),cos(uTime*.27+s))*.35; float t=(-4.-p.z)/uSun.z; vec3 q=p+uSun*t;
        vA=step(-4.5,q.x)*step(q.x,-.9)*step(q.y,2.35)*step(.5,q.y)*(.5+.5*sin(uTime*1.3+s*3.));
        vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uRes.y/1080.*26./-m.z; }`,
      fragmentShader: `varying float vA; uniform float uInk,uDark; void main(){ if(uInk>.5||vA<.02) discard; float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.86,.52)*step(d,.4)*vA*.8*(1.-uDark),1.); }`,
    }));
    this.motes.frustumCulled = false;
    g.add(this.motes);
    this.setTheme('khach');
  }

  /** Build a room without showing it. */
  prime(id: ThemeId) {
    const L = LAYOUT[id], F = { wood: woodTexture, gach: gachTexture, caro: caroTexture, xam: xamTexture };
    this.tex[L.floor] ??= F[L.floor](); this.tex[`w${id}`] ??= wallTexture(...L.wall);
    let s = this.sets[id];
    if (!s) {
      s = this.sets[id] = new THREE.Group(); s.visible = false;
      s.add(caster(toonMesh(build(L.parts()), envMat(atlas()), this.line), LAYER_STATIC));
      if (L.glow) s.add(new THREE.Mesh(build(L.glow()), glowMat()));
      if (L.sign) { const e = sfxTexture(L.sign[0], { fill: L.sign[1], jitter: 0.45, skew: 0 }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.46 * e.aspect, 0.46), flatMat({ map: e.tex, k: 1.12, transparent: true })); m.position.set(0.86, 2.46, -3.92); s.add(m); }
      this.group.add(s);
    }
    return s;
  }
  /** Swap the life inside the shell. Geometry is built on the first visit, then kept. */
  setTheme(id: ThemeId) {
    const L = LAYOUT[id], s = this.prime(id);
    for (const k in this.sets) this.sets[k as ThemeId]!.visible = false;
    s.visible = true; this.theme = id;
    BLOCKS.splice(0, BLOCKS.length, ...SHELL, ...L.blocks); ROUND.splice(0, ROUND.length, ...L.round); PERCH.splice(0, PERCH.length, ...L.perch);
    this.tv.visible = !!L.tv; this.rug.visible = !!L.rug; if (L.rug) this.rug.position.set(L.rug[0], 0.008, L.rug[1]);
    this.floorMat.uniforms.map.value = this.tex[L.floor]; this.wallMat.uniforms.map.value = this.tex[`w${id}`];
    G.uLit.value.set(...L.lit); G.uShd.value.set(...L.shd); G.uRimC.value.set(...L.rim); this.sky.material.uniforms.uC.value.set(...L.sky); this.shaftMat.uniforms.uC.value.set(...L.shaft);
  }

  thunk() { this.binSq = 1; }

  update(dt: number, t: number, left: number) {
    this.blades.rotation.z -= dt * 17; this.cfan.rotation.y = (this.cfan.rotation.y+dt*4.6)%(Math.PI*2);
    this.fanHead.rotation.y = Math.sin(t * 0.55) * 0.75;
    this.binSq = Math.max(0, this.binSq - dt * 5.5);
    const q = Math.sin(this.binSq * 9) * this.binSq * 0.17;
    this.bin.scale.set(1 + q, 1 - q, 1 + q);
    this.hands[1].rotation.z = -(1 - left / 180) * TAU * 3; this.hands[0].rotation.z = -(4.6 / 12) * TAU - (1 - left / 180) * 0.4;
  }
}
