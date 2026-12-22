import * as THREE from 'three';
import { LAYER } from '../render/toon';
import { clamp, ease, rand } from '../core/math';

export const WORD_FONT = '"Dela Gothic One", "Barlow Condensed", Impact, sans-serif';
export interface WordStyle { fill?: [string, string]; ink?: string; halo?: string; slant?: number; jitter?: number }
export interface WordOpt extends WordStyle { size?: number; life?: number; yaw?: number; roll?: number; tilt?: number; rise?: number; shake?: number; hold?: boolean; cast?: boolean; delay?: number; push?: number }

const LAYERS = 7;

/** Lettering drawn letter by letter with uneven size / rotation, the way SFX are inked on a manga page. */
function letter(text: string, s: WordStyle) {
  const F = 150, pad = 74;
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d')!;
  c.font = `${F}px ${WORD_FONT}`;
  const chars = [...text];
  const j = s.jitter ?? 1;
  const L = chars.map((ch, i) => {
    const k = 1 + (((i * 37) % 11) / 11 - 0.4) * 0.26 * j;
    return { ch, k, r: (((i * 53) % 13) / 13 - 0.5) * 0.24 * j, dy: (((i * 29) % 7) / 7 - 0.5) * 34 * j, w: c.measureText(ch).width * k * 0.93 };
  });
  const W = L.reduce((a, b) => a + b.w, 0) + pad * 2, H = F * 1.75 + pad;
  cv.width = Math.ceil(W); cv.height = Math.ceil(H);
  const pass = (fn: (ch: string) => void) => {
    let x = pad;
    for (const l of L) {
      c.save();
      c.translate(x + l.w / 2, H * 0.66 + l.dy);
      c.transform(1, 0, -(s.slant ?? 0.16), 1, 0, 0);
      c.rotate(l.r); c.scale(l.k, l.k * 1.12);
      fn(l.ch);
      c.restore();
      x += l.w;
    }
  };
  c.font = `${F}px ${WORD_FONT}`;
  c.textAlign = 'center'; c.lineJoin = 'round'; c.miterLimit = 2;
  pass((ch) => { c.strokeStyle = s.halo ?? '#ffffff'; c.lineWidth = 58; c.strokeText(ch, 0, 0); });
  pass((ch) => { c.strokeStyle = s.ink ?? '#0D0A14'; c.lineWidth = 36; c.strokeText(ch, 0, 0); });
  const g = c.createLinearGradient(0, -F * 0.86, 0, F * 0.1);
  const [a, b] = s.fill ?? ['#ffffff', '#ffe14a'];
  g.addColorStop(0, a); g.addColorStop(0.52, a); g.addColorStop(0.53, b); g.addColorStop(1, b);
  pass((ch) => { c.fillStyle = g; c.fillText(ch, 0, 0); });
  // silhouette used for the extruded side
  const sd = document.createElement('canvas');
  sd.width = cv.width; sd.height = cv.height;
  const d = sd.getContext('2d')!;
  d.drawImage(cv, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = s.ink ?? '#0D0A14'; d.fillRect(0, 0, sd.width, sd.height);
  const tex = (q: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; };
  return { front: tex(cv), side: tex(sd), aspect: cv.width / cv.height };
}

interface Word { g: THREE.Group; mats: THREE.ShaderMaterial[]; t: number; life: number; o: WordOpt; base: THREE.Vector3; seed: number; done: boolean; delay: number }

/** Onomatopoeia that physically exists in the room: stacked planes make a real extruded slab, camera-aware but never flat-on. */
export class Words {
  group = new THREE.Group();
  /** lettering normally faces the main camera; manga panels borrow it for their own lens */
  face: THREE.PerspectiveCamera | null = null;
  private cache = new Map<string, ReturnType<typeof letter>>();
  private list: Word[] = [];
  private geo = new THREE.PlaneGeometry(1, 1);

  private get(text: string, s: WordStyle) {
    const k = text + JSON.stringify([s.fill, s.ink, s.halo, s.slant, s.jitter]);
    let v = this.cache.get(k);
    if (!v) this.cache.set(k, (v = letter(text, s)));
    return v;
  }

  prewarm(list: [string, WordStyle][], r: THREE.WebGLRenderer) { for (const [t, s] of list) { const v = this.get(t, s); r.initTexture(v.front); r.initTexture(v.side); } }

  spawn(text: string, at: THREE.Vector3, o: WordOpt = {}) {
    const v = this.get(text, { fill: o.fill, ink: o.ink, halo: o.halo, slant: o.slant, jitter: o.jitter });
    const g = new THREE.Group();
    const mats: THREE.ShaderMaterial[] = [];
    const h = o.size ?? 0.6;
    for (let i = 0; i < LAYERS; i++) {
      const front = i === LAYERS - 1;
      const m = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { t: { value: front ? v.front : v.side }, k: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float k; void main(){ vec4 c = texture2D(t, u); if (c.a < .5) discard;
          vec2 q = mod(floor(gl_FragCoord.xy / 3.), 4.); if (fract((q.x * 5. + q.y * 7.) / 16.) < k) discard; gl_FragColor = vec4(c.rgb / c.a, 1.); }`,
      });
      const p = new THREE.Mesh(this.geo, m);
      p.scale.set(h * v.aspect, h, 1);
      p.position.z = (i - LAYERS + 1) * h * 0.034;
      p.position.x = (LAYERS - 1 - i) * h * 0.012;
      p.position.y = -(LAYERS - 1 - i) * h * 0.016;
      p.renderOrder = 5 + i;
      p.layers.set(LAYER.FX);
      if (o.cast) p.layers.enable(LAYER.CAST);
      p.frustumCulled = false;
      g.add(p);
      mats.push(m);
    }
    g.position.copy(at);
    g.visible = false;
    this.group.add(g);
    const w: Word = { g, mats, t: 0, life: o.life ?? 0.7, o, base: at.clone(), seed: Math.random() * 9, done: false, delay: o.delay ?? 0 };
    this.list.push(w);
    return { kill: () => { w.done = true; }, pos: w.base, group: g };
  }

  /** dt should be un-hitstopped time: lettering keeps vibrating while the world is frozen. */
  update(dt: number, main: THREE.PerspectiveCamera) {
    const cam = this.face ?? main;
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const w = this.list[i];
      if (w.delay > 0) { w.delay -= dt; continue; }
      w.t += dt / w.life;
      if (w.t >= 1 || w.done) { this.group.remove(w.g); w.mats.forEach((m) => m.dispose()); this.list.splice(i, 1); continue; }
      w.g.visible = true;
      const sec = w.t * w.life;
      const inn = clamp(sec / 0.13);
      const out = clamp((sec - (w.life - 0.16)) / 0.16);
      const pop = inn < 1 ? 0.35 + 1.0 * ease.out(inn) : 1 + 0.35 * Math.exp(-(sec - 0.13) * 16);
      w.g.scale.setScalar(pop * (1 + out * 0.28));
      w.mats.forEach((m) => { m.uniforms.k.value = out; });
      const beat = Math.floor(sec * 16);
      const sh = (w.o.shake ?? 0.02) * (w.o.size ?? 0.6) * (1 - clamp(sec * 1.4) * 0.6);
      const r = (n: number) => Math.sin((beat + w.seed) * 91.7 + n * 47.3);
      w.g.position.copy(w.base).add(new THREE.Vector3(r(1) * sh, r(2) * sh + (w.o.rise ?? 0.15) * w.t, r(3) * sh));
      if (w.o.push) w.g.position.addScaledVector(new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld).sub(w.base).normalize(), w.o.push);
      cam.getWorldQuaternion(q);
      w.g.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(e.set(w.o.tilt ?? 0.06, w.o.yaw ?? -0.3, w.o.roll ?? 0.1)));
    }
  }

  clear() { for (const w of this.list) this.group.remove(w.g); this.list.length = 0; }
}

export const SFX_STYLE = {
  sweep: { fill: ['#ffffff', '#7ff0df'] as [string, string] },
  crit: { fill: ['#fff7c2', '#ff9d1f'] as [string, string] },
  vac: { fill: ['#ffffff', '#c79bff'] as [string, string], ink: '#140627' },
  water: { fill: ['#ffffff', '#74d9ff'] as [string, string], ink: '#0a1c52' },
  plate: { fill: ['#ffffff', '#ffe04d'] as [string, string] },
  mom: { fill: ['#ffd23e', '#ff2a3c'] as [string, string], ink: '#1a0208' },
  small: { fill: ['#ffffff', '#ffffff'] as [string, string] },
};
export const wob = () => rand(-0.14, 0.14);
