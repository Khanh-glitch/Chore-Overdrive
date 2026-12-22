import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { addInk, ink, LAYER, prep, shared, SHADOW_GLSL, SUN_GLSL, toon, WINDOWS } from '../render/toon';
import { momFace } from '../actors/faces';
import { clamp, damp, rand } from '../core/math';
import type { Stage } from '../render/Stage';
import layout from './layout.json';

export const ROOM = { x0: -7, x1: 7, z0: -4.5, z1: 4.5, h: 2.75 };
export interface Box { x0: number; z0: number; x1: number; z1: number; h: number; tag: string }
export const BOXES: Box[] = (layout.colliders as [number, number, number, number, number, string][]).map(([x0, z0, x1, z1, h, tag]) => ({ x0, z0, x1, z1, h, tag }));
export const BIN = new THREE.Vector3(layout.bin[0], 0.55, layout.bin[1]);
export const SINK = new THREE.Vector3(...(layout.sink as [number, number, number]));

/** Bake a (possibly quantised) glTF mesh into float positions in its node space. */
export function floatGeo(m: THREE.Mesh, origin = new THREE.Vector3()): THREE.BufferGeometry {
  m.updateWorldMatrix(true, false);
  const g = m.geometry.clone(), p = g.attributes.position, out = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).sub(origin).toArray(out, i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(out, 3));
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------------------------- dirt film on the floor
/** 1 = filthy, 0 = clean. The broom literally erases it; the flood wipes it behind the wave front. */
export class DirtMap {
  readonly w = 336; readonly h = 216;
  data = new Uint8Array(this.w * this.h);
  tex: THREE.DataTexture;
  constructor() {
    this.tex = new THREE.DataTexture(this.data, this.w, this.h, THREE.RedFormat, THREE.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.fill();
  }
  fill() {
    const blobs = Array.from({ length: 46 }, () => [rand(0, this.w), rand(0, this.h), rand(16, 50)]);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let v = 0.42;
      for (const [bx, by, r] of blobs) { const d = Math.hypot(x - bx, y - by) / r; if (d < 1) v += (1 - d * d) * 0.55; }
      this.data[y * this.w + x] = clamp(v) * 255;
    }
    this.tex.needsUpdate = true;
  }
  /** returns how much was removed, 0..n */
  wipe(x: number, z: number, r: number, amt = 255) {
    const cx = ((x - ROOM.x0) / 14) * this.w, cy = ((z - ROOM.z0) / 9) * this.h, R = (r / 14) * this.w;
    let got = 0;
    for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(this.h, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i < Math.min(this.w, cx + R); i++) {
      const d = Math.hypot(i - cx, j - cy) / R;
      if (d > 1) continue;
      const k = j * this.w + i, o = this.data[k], n = Math.max(0, o - amt * (1 - d * d * d));
      got += o - n; this.data[k] = n;
    }
    if (got > 0) this.tex.needsUpdate = true;
    return got / 255 / 100;
  }
  wipeTo(x: number) {
    const c = clamp(Math.floor(((x - ROOM.x0) / 14) * this.w), 0, this.w);
    for (let j = 0; j < this.h; j++) this.data.fill(0, j * this.w, j * this.w + c);
    this.tex.needsUpdate = true;
  }
}

const FLOOR_FRAG = /* glsl */ `
varying vec3 vW; varying vec4 vR;
uniform sampler2D uDirt, uAO, tMir; uniform float uMirror, uWaveX; uniform vec4 uMood; uniform vec3 uEnvKey;
${SHADOW_GLSL}
${SUN_GLSL}
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
void main(){
  vec2 p = vW.xz, uv = vec2((p.x + 7.) / 14., (p.y + 4.5) / 9.);
  vec2 fw = fwidth(p);
  // hand-painted planks
  float row = floor(p.y / .19), ox = h21(vec2(row, 3.)) * 1.9, col = floor((p.x + ox) / 1.9), id = h21(vec2(row, col));
  vec3 wood = id < .34 ? vec3(.835, .585, .365) : id < .7 ? vec3(.800, .540, .330) : vec3(.870, .630, .405);
  float g = n2(vec2(p.x * 1.5 + id * 40., p.y * 46.)) * .65 + n2(vec2(p.x * 5. + id * 9., p.y * 90.)) * .35;
  float lod = 1. - smoothstep(.004, .022, fw.y);
  wood *= mix(1., .925, smoothstep(.60, .64, g) * lod);
  wood *= mix(1., 1.045, smoothstep(.30, .26, g) * lod);
  vec2 s = vec2(min(fract((p.x + ox) / 1.9), 1. - fract((p.x + ox) / 1.9)) * 1.9, min(fract(p.y / .19), 1. - fract(p.y / .19)) * .19);
  float seam = max(1. - smoothstep(.0022, .0022 + fw.x, s.x), 1. - smoothstep(.0026, .0026 + fw.y, s.y));
  wood = mix(wood, vec3(.44, .24, .17), seam * .72);
  // Cool, small kitchen tiles against warmer living-room timber. Screen-space seams blend naturally at distance.
  float tileZone = smoothstep(2.35 - fw.x, 2.35 + fw.x, p.x);
  vec2 stp = (p - vec2(2.35, -4.5)) / .47;
  vec2 tc = fract(stp);
  float tid = h21(floor(stp));
  float grout = 1. - smoothstep(.013, .025 + max(fw.x, fw.y), min(min(tc.x, 1. - tc.x), min(tc.y, 1. - tc.y)) * .47);
  vec3 tile = mix(vec3(.51,.58,.57), vec3(.66,.70,.65), tid);
  tile *= .97 + .06 * n2(p * 17.3);
  tile = mix(tile, vec3(.33, .40, .39), grout * .77);
  wood = mix(wood, tile, tileZone);
  float trim = 1. - smoothstep(.016, .030 + fw.x, abs(p.x - 2.35));
  wood = mix(wood, vec3(.42, .29, .22), trim * .86);
  // grime film
  float d = texture2D(uDirt, uv).r + (n2(p * 2.6) - .5) * .42 + (n2(p * 9.) - .5) * .20;
  float washFront = uWaveX + .34 * sin(p.y * .9 + uTime * 2.) + .16 * sin(p.y * 2.9 - uTime * 4.);
  d *= smoothstep(washFront - .14, washFront + .16, p.x);
  float da = fwidth(d) + .006;
  float dirty = smoothstep(.46 - da, .46 + da, d);
  float heavy = smoothstep(.80 - da, .80 + da, d);
  vec3 grime = mix(vec3(dot(wood, vec3(.33))), wood, .42) * vec3(.88, .82, .84);
  grime = mix(grime, grime * vec3(.84, .78, .80), heavy);
  float speck = step(.972, h21(floor(p * 34.))) * step(length(fract(p * 34.) - .5), .33);
  grime = mix(grime, vec3(.34, .26, .28), speck * lod * .8);
  vec3 base = mix(wood, grime, dirty);
  float rim = smoothstep(.40 - da, .40 + da, d) * (1. - dirty);
  base = mix(base, base * 1.12 + .02, rim);
  float clean = 1. - dirty;
  // contact shadows (Blender-baked) flattened into two painted steps
  float ao = texture2D(uAO, uv).r, aa = fwidth(ao) + .004;
  vec3 c = base;
  c *= mix(vec3(.80, .70, .76), vec3(1.), smoothstep(.66 - aa, .66 + aa, ao));
  c *= mix(vec3(.78, .70, .80), vec3(1.), smoothstep(.40 - aa, .40 + aa, ao));
  float sh = castShadow(vW, vec3(0., 1., 0.));
  c = mix(c * vec3(.74, .62, .72), c, sh);
  float sun = sunPatch(vW);
  c = mix(c, base * vec3(1.22, 1.14, .96) + vec3(.055, .033, .009), sun * (.48 + .52 * sh));
  c *= mix(1.06, .90, smoothstep(1.5, 13., distance(vW, vec3(-6.4, 0., -1.6))));
  c += vec3(.005, .013, .020) * tileZone * (1. - sun);
  // reflections: polish streaks normally, true planar mirror after the flood
  vec3 V = normalize(cameraPosition - vW);
  float fres = pow(1. - max(V.y, 0.), 2.);
  if (uMirror > .01) {
    vec2 m = vR.xy / vR.w + (vec2(n2(p * 7.), n2(p * 7. + 9.)) - .5) * .006;
    vec3 r = texture2D(tMir, m).rgb;
    float k = uMirror * clean * mix(.34, .86, fres);
    c = mix(c, r * vec3(1.02, .97, .92) + .03, k);
    float band = fract((p.x * .8 + p.y * .55) * .55 - V.x * .7);
    c += vec3(1., .95, .85) * smoothstep(.03, .0, abs(band - .5) - .012) * .20 * uMirror * step(.4, n2(vec2(floor((p.x * .8 + p.y * .55) * .55), 2.)));
  } else {
    float band = fract((p.x * .8 + p.y * .55) * .42 - V.x * .6 + .2);
    c += vec3(1., .94, .84) * (1. - smoothstep(.012, .043, abs(band - .5))) * mix(.013, .030, tileZone) * clean;
  }
  c = mix(c, c * uMood.rgb, uMood.a);
  gl_FragColor = vec4(c, 0.);
}`;

const PORTAL_FRAG = /* glsl */ `
varying vec3 vW; uniform float uTime; uniform vec4 uMood;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
void main(){
  vec3 d = normalize(vW - cameraPosition);
  float el = d.y / max(length(d.xz), .05), az = atan(d.x, d.z) * 6.;
  vec3 c = mix(vec3(1.32, 1.06, .72), vec3(1.08, .92, .84), smoothstep(-.05, .28, el));
  c = mix(c, vec3(.62, .82, 1.02), smoothstep(.2, .9, el));
  float cl = n2(vec2(az * 1.3 + uTime * .02, el * 5.)) * .6 + n2(vec2(az * 3.1, el * 11.)) * .4 - el * .25;
  c = mix(c, vec3(1.3, 1.2, 1.08), smoothstep(.50, .52, cl)); c = mix(c, vec3(1.12, .96, .90), smoothstep(.56, .58, cl) * step(cl, .66));
  for (int i = 0; i < 3; i++) {
    float f = float(i), k = az * (2.1 - f * .45) + f * 9.3, b = floor(k), h = (h11(b + f * 31.) * .34 + .02 - f * .05) * (1. - f * .22) - .02 - f * .13;
    if (el < h) {
      vec3 bc = mix(vec3(1.02, .80, .68), vec3(.66, .50, .60), f / 2.);
      vec2 w = vec2(fract(k) * 5., el * 34.);
      float win = step(.28, fract(w.x)) * step(fract(w.x), .72) * step(.35, fract(w.y)) * step(fract(w.y), .8);
      c = mix(bc, bc * mix(vec3(.78, .74, .86), vec3(1.35, 1.2, .8), step(.72, h21(floor(w) + b))), win * step(el, h - .015));
      if (fract(k) < .05) c = bc * .85;
    }
  }
  c = mix(c, c * uMood.rgb, uMood.a);
  gl_FragColor = vec4(c, 0.);
}`;

export class Apartment {
  group = new THREE.Group();
  dirt = new DirtMap();
  floorU: Record<string, THREE.IUniform>;
  doorPivot = new THREE.Group();
  private door = 0;
  doorTarget = 0;
  private fan = new THREE.Group();
  private ceiling: THREE.Object3D[] = [];
  private inks: THREE.ShaderMaterial[] = [];
  private shafts: THREE.ShaderMaterial;
  private clock: { c: CanvasRenderingContext2D; t: THREE.CanvasTexture; last: string };
  /** visible slab of light behind the front door */
  beyond: THREE.Mesh;

  constructor(glb: GLTF, ao: THREE.Texture, stage: Stage) {
    const by: Record<string, THREE.Mesh> = {};
    glb.scene.updateMatrixWorld(true);
    glb.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) by[o.name || o.parent!.name] = o as THREE.Mesh; });
    const find = (n: string) => by[n] ?? by[Object.keys(by).find((k) => k.startsWith(n))!];
    const add = (n: string, o: { side?: THREE.Side; ink?: number; shadow?: boolean; emit?: number }, parent: THREE.Object3D = this.group, origin?: THREE.Vector3) => {
      const m = new THREE.Mesh(floatGeo(find(n), origin), toon({ vcol: true, env: true, side: o.side ?? THREE.DoubleSide, emit: o.emit }));
      parent.add(m);
      if (o.shadow !== false) m.layers.enable(LAYER.SHADOW);
      if (o.ink) { const im = ink({ width: o.ink, color: '#2a1626', id: 0 }); this.inks.push(im); addInk(m, im); }
      return m;
    };
    add('shell', { side: THREE.FrontSide, shadow: false });
    add('furniture', { ink: 2.1 });
    add('soft', { ink: 1.7 });
    const cg = new THREE.Group();
    add('ceiling', { ink: 1.8, shadow: false }, cg);
    this.group.add(cg);
    this.ceiling.push(cg);
    this.doorPivot.position.set(layout.door[0], 0, layout.door[1]);
    add('door', { ink: 2.1 }, this.doorPivot);
    this.group.add(this.doorPivot);
    const fc = new THREE.Vector3(...(layout.fan as [number, number, number]));
    this.fan.position.copy(fc);
    add('fanblades', { ink: 1.6, shadow: false }, this.fan, fc);
    this.group.add(this.fan);

    // floor
    ao.flipY = false; ao.colorSpace = THREE.NoColorSpace; ao.wrapS = ao.wrapT = THREE.ClampToEdgeWrapping;
    this.floorU = { ...shared, uDirt: { value: this.dirt.tex }, uAO: { value: ao }, tMir: stage.mirrorTex, uMirM: stage.mirrorMat, uMirror: { value: 0 }, uWaveX: { value: -99 } };
    const fg = new THREE.PlaneGeometry(14, 9, 1, 1).rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: this.floorU, vertexShader: 'varying vec3 vW; varying vec4 vR; uniform mat4 uMirM; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = uMirM * w; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FLOOR_FRAG }));
    this.group.add(floor);
    stage.hideInMirror.push(floor);

    // window portals + light shafts
    const pm = new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, uMood: shared.uMood }, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: PORTAL_FRAG });
    this.shafts = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uTime: shared.uTime, uK: shared.uSunAmt, uMood: shared.uMood },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vU; uniform float uTime, uK; uniform vec4 uMood; void main(){ float a = (1. - smoothstep(.1, 1., vU.y)) * (.75 + .25 * sin(vU.x * 21. + uTime * .5)); gl_FragColor = vec4(vec3(1., .85, .68) * a * .026 * uK * (1. - uMood.a * .8), 0.); }',
    });
    const dir = shared.uSun.value.clone().negate();
    for (const w of WINDOWS) {
      const [u0, v0, u1, v1] = w.rect;
      const P = (u: number, v: number, off = 0) => (w.axis === 0 ? new THREE.Vector3(w.at + off, v, u) : new THREE.Vector3(u, v, w.at + off));
      const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, uv: number[]) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d].flatMap((q) => q.toArray()), 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        return g;
      };
      const s = 0.12;
      this.group.add(new THREE.Mesh(quad(P(u0 - s, v0 - s, -0.13), P(u1 + s, v0 - s, -0.13), P(u1 + s, v1 + s, -0.13), P(u0 - s, v1 + s, -0.13), [0, 0, 1, 0, 1, 1, 0, 1]), pm));
      const L = 4.4;
      const sh = (a: THREE.Vector3, b: THREE.Vector3) => { const m = new THREE.Mesh(quad(a, b, b.clone().addScaledVector(dir, L), a.clone().addScaledVector(dir, L), [0, 0, 1, 0, 1, 1, 0, 1]), this.shafts); m.layers.set(LAYER.FX); m.renderOrder = 20; this.group.add(m); };
      for (let i = 0; i <= 5; i++) { const u = u0 + ((u1 - u0) * i) / 5; sh(P(u, v0), P(u, v1)); }
      for (let i = 0; i <= 3; i++) { const v = v0 + ((v1 - v0) * i) / 3; sh(P(u0, v), P(u1, v)); }
    }

    // corridor glow
    this.beyond = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(mix(vec3(1.9, 1.45, .85), vec3(2.2, 2.0, 1.6), u.y), 0.); }' }));
    this.beyond.position.set(0.9, 1.05, -4.72);
    this.group.add(this.beyond);

    // wall dressing drawn at runtime
    const board = (cv: HTMLCanvasElement, w: number, h: number, at: [number, number, number], ry: number, frame: string) => {
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
      const f = new THREE.Mesh(prep(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.035)), toon({ color: frame, env: true }));
      const p = new THREE.Mesh(prep(new THREE.PlaneGeometry(w, h)), toon({ map: t, env: true }));
      p.position.z = 0.0195;
      const g = new THREE.Group();
      g.add(f, p);
      addInk(f, ink({ width: 1.9, color: '#2a1626', id: 0 }));
      g.position.set(...at); g.rotation.y = ry;
      this.group.add(g);
      return t;
    };
    board(portrait(), 0.6, 0.76, [-0.42, 1.62, -4.475], 0, '#c9973d');
    board(poster(), 0.66, 0.94, [-6.975, 1.9, 2.72], Math.PI / 2, '#26222f');
    board(rules(), 0.95, 0.7, [6.975, 1.62, 1.55], -Math.PI / 2, '#b0683c');
    board(calendar(), 0.27, 0.4, [1.71, 1.62, -4.478], 0, '#e4573d');
    const cc = canvas(256, 256);
    const ct = board(cc.canvas, 0.36, 0.36, [0.9, 2.47, -4.475], 0, '#e4573d');
    this.clock = { c: cc, t: ct, last: '' };
    this.setClock(180);
  }

  /** The wall clock is diegetic: it shows the real countdown. */
  setClock(sec: number) {
    const s = Math.max(0, Math.ceil(sec)), txt = `${s}`;
    if (this.clock.last === txt) return;
    this.clock.last = txt;
    const c = this.clock.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#fff7e6'; c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.fillStyle = '#ff6486'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 108, -Math.PI / 2, -Math.PI / 2 + (s / 180) * Math.PI * 2); c.fill();
    c.strokeStyle = '#26222f'; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * Math.PI) / 6); c.lineWidth = i % 3 ? 5 : 11; c.beginPath(); c.moveTo(0, -112); c.lineTo(0, i % 3 ? -100 : -92); c.stroke(); c.restore(); }
    c.save(); c.rotate((s / 180) * Math.PI * 2); c.lineWidth = 13; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -78); c.stroke(); c.restore();
    c.save(); c.rotate(-(s % 60) * (Math.PI / 30)); c.lineWidth = 5; c.strokeStyle = '#e4573d'; c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -98); c.stroke(); c.restore();
    c.fillStyle = '#26222f'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
    this.clock.t.needsUpdate = true;
  }

  /** Swing the front door; snap = slammed by Mom. */
  setDoor(v: number, snap = false) { this.doorTarget = v; if (snap) this.door = v; }

  update(dt: number, cam: THREE.Camera) {
    this.door = damp(this.door, this.doorTarget, 22, dt);
    this.doorPivot.rotation.y = -this.door * 1.9;
    this.beyond.visible = this.door > 0.01;
    this.fan.rotation.x += dt * 9;
    const y = cam.getWorldPosition(new THREE.Vector3()).y;
    for (const c of this.ceiling) c.visible = y < 2.6;
  }
}

// ---------------------------------------------------------------------------------------------- painted decor
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d')!; }

/** Family portrait. Mom is always watching. */
function portrait() {
  const c = canvas(480, 608);
  const g = c.createLinearGradient(0, 0, 0, 608); g.addColorStop(0, '#4d9ab0'); g.addColorStop(1, '#23566e');
  c.fillStyle = g; c.fillRect(0, 0, 480, 608);
  c.fillStyle = '#7b3fbf'; c.beginPath(); c.moveTo(20, 608); c.bezierCurveTo(30, 470, 140, 440, 240, 440); c.bezierCurveTo(340, 440, 450, 470, 460, 608); c.fill();
  for (const [x, y, f] of [[110, 540, '#ffd34d'], [210, 580, '#ff7db0'], [330, 530, '#fff4ff'], [400, 580, '#ffd34d'], [270, 500, '#ff7db0']] as const) { c.fillStyle = f; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.257) * 15, y + Math.sin(i * 1.257) * 15, 12, 0, 7); c.fill(); } }
  c.fillStyle = '#e2927b'; c.fillRect(196, 390, 88, 80);
  c.fillStyle = '#4b2636';
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.86 + (i / 25) * 1.28); c.beginPath(); c.arc(240 + Math.cos(a) * 138, 262 + Math.sin(a) * 158, 44, 0, 7); c.fill(); }
  c.save();
  c.beginPath(); c.moveTo(112, 250); c.bezierCurveTo(112, 90, 368, 90, 368, 250); c.bezierCurveTo(368, 350, 310, 428, 240, 436); c.bezierCurveTo(170, 428, 112, 350, 112, 250); c.clip();
  c.drawImage(momFace('stern', 512).image as HTMLCanvasElement, 80, 104, 320, 336);
  c.restore();
  c.fillStyle = '#ff86b4'; c.strokeStyle = '#140d1c'; c.lineWidth = 5;
  for (const [x, y, r] of [[142, 128, -0.35], [240, 100, 0], [338, 128, 0.35]] as const) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.roundRect(-46, -22, 92, 44, 12); c.fill(); c.stroke(); c.restore(); }
  return c.canvas;
}

function poster() {
  const c = canvas(448, 640);
  c.fillStyle = '#ff5a3c'; c.fillRect(0, 0, 448, 640);
  c.save(); c.translate(224, 300);
  for (let i = 0; i < 28; i++) { c.rotate((Math.PI * 2) / 28); c.fillStyle = i % 2 ? '#ffd23e' : '#ff8a2a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(620, -36); c.lineTo(620, 36); c.fill(); }
  c.restore();
  c.fillStyle = '#140d1c';
  c.beginPath(); c.moveTo(150, 640); c.lineTo(170, 380); c.lineTo(120, 330); c.lineTo(185, 330); c.lineTo(150, 230); c.lineTo(205, 270); c.lineTo(222, 180); c.lineTo(250, 268); c.lineTo(310, 220); c.lineTo(272, 330); c.lineTo(330, 340); c.lineTo(280, 390); c.lineTo(305, 640); c.fill();
  c.save(); c.translate(330, 250); c.rotate(0.55); c.fillRect(-9, -190, 18, 420); c.beginPath(); c.moveTo(-60, 300); c.lineTo(60, 300); c.lineTo(26, 215); c.lineTo(-26, 215); c.fill(); c.restore();
  c.font = '86px "Dela Gothic One"'; c.textAlign = 'center'; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#140d1c'; c.fillStyle = '#fff';
  c.strokeText('NỘI TRỢ', 224, 102); c.fillText('NỘI TRỢ', 224, 102);
  c.font = '52px "Dela Gothic One"'; c.strokeText('CHIẾN THẦN', 224, 606); c.fillText('CHIẾN THẦN', 224, 606);
  return c.canvas;
}

function rules() {
  const c = canvas(608, 448);
  c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 608, 448);
  c.fillStyle = '#d3203f'; c.font = '50px "Dela Gothic One"'; c.textAlign = 'center'; c.fillText('NỘI QUY NHÀ', 304, 72);
  c.fillStyle = '#26222f'; c.font = '700 44px "Barlow Condensed"'; c.textAlign = 'left';
  ['1. Phải sạch.', '2. Xem lại điều 1.', '3. Mẹ luôn đúng.', '4. Mẹ sai: xem điều 3.'].forEach((t, i) => c.fillText(t, 62, 150 + i * 68));
  c.strokeStyle = '#d3203f'; c.lineWidth = 6; c.beginPath(); c.moveTo(60, 166); c.quadraticCurveTo(160, 176, 268, 162); c.stroke();
  return c.canvas;
}

function calendar() {
  const c = canvas(256, 380);
  c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 380);
  c.fillStyle = '#d3203f'; c.fillRect(0, 0, 256, 74);
  c.fillStyle = '#fff'; c.font = '40px "Dela Gothic One"'; c.textAlign = 'center'; c.fillText('HÔM NAY', 128, 52);
  c.fillStyle = '#d3203f'; c.font = '150px "Dela Gothic One"'; c.fillText('13', 128, 232);
  c.fillStyle = '#26222f'; c.font = '700 36px "Barlow Condensed"'; c.fillText('MẸ VỀ SỚM', 128, 304);
  return c.canvas;
}
