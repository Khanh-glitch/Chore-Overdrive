/** Manga onomatopoeia that lives inside the 3D scene: hand-set letters, extruded ink, halftone fill. */
import * as THREE from 'three';
import { applyBlend, GLSL_LIB, INK, U } from './toon';
import { rng } from './textures';

export interface TextOpts { size?: number; fill?: string; fill2?: string; rim?: string; life?: number; yaw?: number; roll?: number; vel?: THREE.Vector3; front?: boolean; shake?: number }
const cache = new Map<string, { tex: THREE.Texture; asp: number }>();

function letterTex(str: string, fill: string, fill2: string, rim: string) {
  const key = str + fill + fill2 + rim, hit = cache.get(key);
  if (hit) return hit;
  const S = 170, pad = 62, r = rng(str.length * 97 + str.charCodeAt(0)), cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  const F = `${S}px "Dela Gothic One", "Be Vietnam Pro", sans-serif`; c.font = F;
  const L = [...str].map((ch, i) => ({ ch, w: c.measureText(ch).width, rot: (r() - 0.5) * 0.2, dy: (r() - 0.5) * 26 - (i / str.length) * 10, sc: 0.9 + r() * 0.26 }));
  const W = L.reduce((a, l) => a + l.w * l.sc * 0.93, 0) + pad * 2, H = S * 1.62 + pad;
  cv.width = Math.ceil(W); cv.height = Math.ceil(H);
  const each = (fn: (ch: string) => void, ox = 0, oy = 0) => { let x = pad; for (const l of L) { c.save(); c.translate(x + (l.w * l.sc) / 2 + ox, H * 0.72 + l.dy + oy); c.rotate(l.rot); c.scale(l.sc, l.sc); c.font = F; c.textAlign = 'center'; fn(l.ch); c.restore(); x += l.w * l.sc * 0.93; } };
  c.lineJoin = 'round'; c.miterLimit = 2;
  for (let i = 9; i >= 0; i--) each((ch) => { c.strokeStyle = INK; c.lineWidth = 40; c.strokeText(ch, 0, 0); }, i * 1.7, i * 2.1);
  each((ch) => { c.strokeStyle = rim; c.lineWidth = 21; c.strokeText(ch, 0, 0); });
  each((ch) => { c.strokeStyle = INK; c.lineWidth = 9; c.strokeText(ch, 0, 0); });
  each((ch) => { c.fillStyle = fill; c.fillText(ch, 0, 0); });
  // halftone lower half, clipped to the letters
  const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; const d = t.getContext('2d')!; const cc = c;
  { let x = pad; for (const l of L) { d.save(); d.translate(x + (l.w * l.sc) / 2, H * 0.72 + l.dy); d.rotate(l.rot); d.scale(l.sc, l.sc); d.font = F; d.textAlign = 'center'; d.fillText(l.ch, 0, 0); d.restore(); x += l.w * l.sc * 0.93; } }
  d.globalCompositeOperation = 'source-in'; d.fillStyle = fill2; const dots = document.createElement('canvas'); dots.width = cv.width; dots.height = cv.height; const e = dots.getContext('2d')!; e.fillStyle = fill2;
  for (let y = 0; y < H; y += 11) for (let x = (Math.round(y / 11) % 2) * 5.5; x < W; x += 11) { const k = Math.max(0, (y / H - 0.36) * 1.9); if (k > 0) { e.beginPath(); e.arc(x, y, Math.min(8, k * 7.4), 0, 7); e.fill(); } }
  d.drawImage(dots, 0, 0); cc.drawImage(t, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  const o = { tex, asp: W / H }; cache.set(key, o); return o;
}

class Word {
  mesh: THREE.Mesh; m: THREE.ShaderMaterial; age = 0; life = 0.7; size = 1; asp = 1; alive = false; yaw = 0; roll = 0; vel = new THREE.Vector3(); base = new THREE.Vector3(); front = false; shake = 1; seed = 0;
  constructor() {
    this.m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uT: { value: null }, uE: { value: 0 }, uFl: { value: 0 }, uBoil: U.uBoil },
      vertexShader: `varying vec2 vUv; uniform float uBoil; void main(){ vUv=uv; vec3 p=position; p.xy+=vec2(sin(uBoil*12.+p.y*9.),cos(uBoil*9.+p.x*7.))*.006; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; varying vec2 vUv; uniform sampler2D uT; uniform float uE,uFl; ${GLSL_LIB} void main(){ vec4 t=texture(uT,vUv); float n=fbm(vUv*vec2(9.,5.)); float a=t.a*smoothstep(uE-.05,uE+.02,n+.02); if(a<.02) discard; oC=vec4(mix(t.rgb/max(t.a,.001),vec3(1.3),uFl),a); oI=vec4(0.); }`,
    });
    applyBlend(this.m);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 4), this.m); this.mesh.visible = false; this.mesh.frustumCulled = false;
  }
}

export class Typo {
  group = new THREE.Group(); private pool: Word[] = [];
  constructor() { for (let i = 0; i < 12; i++) { const w = new Word(); this.pool.push(w); this.group.add(w.mesh); } }
  prewarm(list: [string, string, string][]) { for (const [s, a, b] of list) letterTex(s, a, b, '#fff6e3'); }
  say(str: string, p: THREE.Vector3, o: TextOpts = {}) {
    const w = this.pool.find((x) => !x.alive) ?? this.pool.reduce((a, b) => (a.age / a.life > b.age / b.life ? a : b));
    const { tex, asp } = letterTex(str, o.fill ?? '#ffc928', o.fill2 ?? '#ff7a2a', o.rim ?? '#fff6e3');
    w.m.uniforms.uT.value = tex; w.asp = asp; w.age = 0; w.life = o.life ?? 0.75; w.size = o.size ?? 0.8; w.yaw = o.yaw ?? (Math.random() - 0.5) * 0.7; w.roll = o.roll ?? (Math.random() - 0.5) * 0.35; w.vel.copy(o.vel ?? new THREE.Vector3(0, 0.5, 0)); w.base.copy(p); w.front = !!o.front; w.shake = o.shake ?? 1; w.alive = true; w.seed = Math.random() * 9;
    w.m.depthTest = !w.front; w.mesh.renderOrder = w.front ? 60 : 40; w.mesh.visible = true;
    return w;
  }
  clear() { this.pool.forEach((w) => { w.alive = false; w.mesh.visible = false; }); }
  update(dt: number, cam: THREE.Camera) {
    for (const w of this.pool) {
      if (!w.alive) continue; w.age += dt; const k = w.age / w.life; if (k >= 1) { w.alive = false; w.mesh.visible = false; continue; }
      const a = Math.min(1, w.age / 0.1), pop = 1 + (1 - a) ** 3 * 1.5 - Math.sin(Math.min(1, w.age / 0.2) * Math.PI) * 0.12 + k * 0.08;
      const st = Math.floor(w.age * 16), sh = w.shake * 0.03 * Math.max(0, 1 - k * 1.6);
      w.base.addScaledVector(w.vel, dt * Math.max(0, 1 - k));
      w.mesh.position.copy(w.base); w.mesh.quaternion.copy(cam.quaternion); w.mesh.rotateY(w.yaw); w.mesh.rotateZ(w.roll);
      w.mesh.position.x += Math.sin(st * 12.9 + w.seed) * sh; w.mesh.position.y += Math.cos(st * 7.7 + w.seed) * sh;
      w.mesh.scale.set(w.size * w.asp * pop, w.size * pop * (1 + (1 - a) * 0.25), 1);
      w.m.uniforms.uE.value = Math.max(0, (k - 0.72) / 0.28) * 1.05; w.m.uniforms.uFl.value = Math.max(0, 1 - w.age / 0.06);
    }
  }
}
