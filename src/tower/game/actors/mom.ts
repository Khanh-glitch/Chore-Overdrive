import * as THREE from 'three';
import { DEG, ease, TAU, type Ease } from '../core/math';
import { ball, box, build, Part, prism, sheet, tube, type V3 } from '../gfx/geo';
import { atlas, CELL, faceTexture, type FaceOpt } from '../gfx/textures';
import { caster, charMat, G, LAYER_DYN, lineMat, toonMesh } from '../gfx/toon';
import { band, buildBody, buildHead, scalp, type BodyStyle } from './body';
import { mix, pose, Rig, type Dims, type Pose } from './rig';

const D: Dims = { hip: 0.8, spine: 0.885, chest: 1.02, neck: 1.225, head: 1.282, shX: 0.168, shY: 1.165, ua: 0.215, fa: 0.2, thX: 0.088, th: 0.345, sh: 0.345, ank: 0.085 };
const SKIN = 0xf7c79c, SKIN_S = 0xc87f68;
const STYLE: BodyStyle = {
  skin: SKIN, skinS: SKIN_S, top: 0xffffff, topS: 0x7a5a90, topCell: CELL.floral, bottom: 0xffffff, bottomS: 0x7a5a90, bottomCell: CELL.floral,
  torsoY: [0.68, 0.77, 0.87, 0.95, 1.03, 1.1, 1.15, 1.19, 1.218, 1.24],
  torsoX: [0.188, 0.184, 0.176, 0.177, 0.188, 0.194, 0.189, 0.164, 0.106, 0.062],
  torsoZ: [0.158, 0.16, 0.154, 0.157, 0.16, 0.153, 0.134, 0.104, 0.072, 0.054],
  fat: 1.24, sleeve: 0.165, longPants: true, sandal: 0xf6e7ba, sandalS: 0xc39a70,
};

const AT: V3 = [0, D.head, 0.004], K = 1.2;

export const MOM_FACES: Record<string, FaceOpt> = {
  cold: { mom: true, bi: -4, bo: 1, by: -4, open: 0.72, mouth: 'flat' },
  rage: { mom: true, bi: -9, bo: 5, by: -4, eyes: 'glow', mouth: 'grit', gloom: true },
  smile: { mom: true, by: 2, eyes: 'happy', mouth: 'smile', blush: true },
  sly: { mom: true, bi: -2, bo: 4, by: 0, open: 0.8, mouth: 'smirk' },
};

/** The slipper. Used by the prop, the throw and the aftermath. */
export function slipperParts() {
  const f: [number, number][] = [[0, -0.088], [0.028, -0.078], [0.041, -0.045], [0.041, 0], [0.047, 0.05], [0.055, 0.1], [0.053, 0.145], [0.037, 0.18], [0.006, 0.193], [-0.028, 0.186], [-0.047, 0.154], [-0.051, 0.1], [-0.043, 0.05], [-0.039, 0], [-0.039, -0.045], [-0.028, -0.078]];
  return [
    prism(f, 0, 0.032, 0.006).paint(0xf6e7ba, 0xc39a70),
    sheet(14, 5, (u, v) => { const a = (-6 + u * 192) * DEG, k = 1 - v * 0.24; return [0.002 + Math.cos(a) * 0.0565, 0.026 + Math.sin(a) * 0.056 * k, 0.022 + v * 0.096]; }, 0.007).paint(0xffffff, [0.78, 0.64, 0.66]).cell(CELL.comb, 1, 0.62),
  ].map((p) => p.at(0, 0, -0.05));
}

function basketParts() {
  const p: Part[] = [], R = 0xe0303a;
  p.push(box(0.36, 0.03, 0.22, 0.01).at(0, 0.015, 0).paint(R));
  for (let j = 0; j < 4; j++) { const y = 0.05 + j * 0.055, w = 0.36 + j * 0.012, d = 0.22 + j * 0.01; for (const s of [1, -1]) { p.push(box(w, 0.018, 0.012, 0.004, 1).at(0, y, (s * d) / 2).paint(R), box(0.012, 0.018, d, 0.004, 1).at((s * w) / 2, y, 0).paint(R)); } }
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) p.push(box(0.012, 0.2, 0.01, 0.003, 1).at(-0.18 + i * 0.045, 0.11, s * 0.115).paint(R));
  for (const s of [1, -1]) p.push(tube([[s * -0.09, 0.22, s * 0.05], [s * -0.07, 0.36, 0.02 * s], [0, 0.42, 0], [0.07 * s, 0.36, 0.02 * s], [s * 0.09, 0.22, s * 0.05]], [0.009, 0.009, 0.009, 0.009, 0.009], { seg: 8, rings: 16 }).paint(R));
  for (let i = 0; i < 9; i++) { const a = i * 0.7; p.push(tube([[-0.1 + (i % 3) * 0.05, 0.08, -0.04 + (i % 2) * 0.05], [-0.13 + (i % 3) * 0.05, 0.26, 0], [-0.17 + (i % 3) * 0.06 + Math.sin(a) * 0.05, 0.36 + (i % 2) * 0.05, Math.cos(a) * 0.07]], [[0.01, 0.01], [0.026, 0.006], [0.003, 0.003]], { seg: 6, rings: 6 }).paint(i % 3 ? 0x3f9a45 : 0x8ccf5a)); }
  p.push(ball(0.05, 0.05, 0.05, 14, 10).at(0.09, 0.22, 0.03).paint(0xf08a2c), ball(0.048, 0.048, 0.048, 14, 10).at(0.12, 0.2, -0.05).paint(0xf08a2c), box(0.09, 0.2, 0.08, 0.02).at(0.03, 0.2, -0.05).paint(0xfff4e0));
  return p;
}

export const MP = {
  stand: pose({ hip: [0, 0, 0], hipR: [0, 6, 0], spine: [-2, 0, 0], chest: [-4, 0, 0], head: [6, -4, 0], fl: [0.13, 0, 0.03, 0, 16], fr: [-0.15, 0, 0, 0, -20], hl: [0.32, 0.72, 0.03], el: [0.5, 0, -1], cl: 1, hr: [-0.3, 0.74, 0.1], er: [-0.6, 0, -1], cr: 0.9 }),
  scan: pose({ hipR: [0, 0, 0], chest: [-3, 0, 0], head: [2, 34, 0], fl: [0.13, 0, 0.05, 0, 16], fr: [-0.15, 0, -0.02, 0, -20], hl: [0.32, 0.72, 0.03], cl: 1, hr: [-0.215, 0.9, 0.05], er: [-1, 0.1, -0.7], cr: 0.95, hrR: [0, 0, -28] }),
  scan2: pose({ hipR: [0, 0, 0], chest: [-3, 0, 0], head: [2, -36, 0], fl: [0.13, 0, 0.05, 0, 16], fr: [-0.15, 0, -0.02, 0, -20], hl: [0.32, 0.72, 0.03], cl: 1, hr: [-0.215, 0.9, 0.05], er: [-1, 0.1, -0.7], cr: 0.95, hrR: [0, 0, -28] }),
  reach: pose({ hip: [0.02, -0.06, 0.02], hipR: [26, 10, 0], spine: [22, 0, 0], chest: [16, 0, 0], head: [-34, 0, 0], fl: [0.12, 0, 0.04, 0, 10], fr: [-0.12, 0.36, 0.2, -34, -10], hl: [0.4, 0.86, 0.02], cl: 1, hr: [-0.14, 0.36, 0.3], er: [-1, 0.4, 0], cr: 0.7 }),
  charge: pose({ hip: [0, -0.07, -0.04], hipR: [-8, -34, 0], spine: [-8, -10, 0], chest: [-14, -18, 0], head: [6, 58, 0], fl: [0.2, 0, 0.26, 0, 12], fr: [-0.22, 0, -0.24, 0, -50], w: [-0.2, 1.72, -0.1, 180, 62, 0], gr: 1, gp: [0, -0.02], hl: [0.34, 1.2, 0.36], el: [1, -0.2, 0], cl: 0.2 }),
  throw: pose({ hip: [0, -0.2, 0.18], hipR: [28, 30, 0], spine: [16, 10, 0], chest: [14, 22, 0], head: [-30, -52, 0], fl: [0.18, 0, 0.42, 0, 8], fr: [-0.18, 0.04, -0.42, 52, -34], w: [0.06, 1.0, 0.62, 10, -10, 0], gr: 1, gp: [0, -0.02], hl: [0.34, 0.9, -0.3], el: [1, 0, -1], cl: 0.6 }),
  proud: pose({ hipR: [0, 4, 0], chest: [-6, 0, 0], head: [-2, 0, 6], fl: [0.12, 0, 0.03, 0, 14], fr: [-0.14, 0, 0, 0, -18], hl: [0.32, 0.72, 0.03], cl: 1, hr: [-0.1, 1.16, 0.3], er: [-1, -0.5, -0.2], cr: 0.1, hrR: [0, -30, 0] }),
};

export class Mom {
  rig = new Rig(D);
  root = this.rig.root;
  pos = this.rig.root.position;
  yaw = -Math.PI / 2;
  step = 24;
  /** key light and rim direction, animated per shot */
  light = new THREE.Vector3(0.85, 0.4, 0.3).normalize();
  rim = new THREE.Vector3(0.96, 0.28, 0.05).normalize();
  basket: THREE.Group;
  slipper: THREE.Group;
  shadow: THREE.SkinnedMesh;
  private body: THREE.ShaderMaterial;
  private head: THREE.ShaderMaterial;
  private mats: THREE.ShaderMaterial[] = [];
  private faces: Record<string, THREE.Texture> = {};
  private cur = pose({});
  private tgt = pose({});
  private k: { a: Pose; b: Pose; t: number; d: number; e: Ease } | null = null;
  private clock = 0;

  constructor(scene: THREE.Scene) {
    const rig = this.rig, at = atlas(), hd = rig.ix('head');
    for (const n in MOM_FACES) this.faces[n] = faceTexture(MOM_FACES[n]);
    const cm = (o = {}) => { const m = charMat({ map: at, light: this.light, ...o }); m.uniforms.uSun = { value: this.rim }; m.uniforms.uRimC = { value: new THREE.Vector3(1.25, 1.08, 0.72) }; this.mats.push(m); return m; };
    this.body = cm(); this.head = cm({ face: this.faces.cold });
    const M = new THREE.Matrix4().makeTranslation(...AT).scale(new THREE.Vector3(K, K, K)), line = lineMat();
    const C: V3 = [0, 0.112, -0.012], hair: Part[] = [scalp((a) => { const f = Math.cos(a); return f > 0.2 ? 0.135 : 0.0; }, 1.08, 0.6)];
    // salon perm: curls packed over the skull
    for (const [el, n, r] of [[80, 5, 0.036], [54, 10, 0.036], [30, 13, 0.034], [8, 11, 0.033], [-14, 9, 0.031], [-34, 7, 0.027]] as const)
      for (let i = 0; i < n; i++) {
        const back = el < 26, a = back ? 62 * DEG + (i / (n - 1)) * (TAU - 124 * DEG) : (i / n) * TAU + el, e = el * DEG, q: V3 = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
        const s = r * (1 + 0.16 * Math.sin(i * 5 + el));
        hair.push(ball(s, s * 0.92, s, 12, 9).at(C[0] + q[0] * 0.09, C[1] + q[1] * 0.118, C[2] + q[2] * 0.106));
      }
    const parts = hair.map((p) => p.paint(0x2c2029, 0x160f18, { spec: 1 }).proxy([0, 0.1, -0.012], [0.15, 0.17, 0.16], 0.5).xf(M).bind(hd));
    const x = D.shX, w = D.shY - D.ua - D.fa;
    parts.push(band([x, w + 0.035, -0.006], 0.036, 0.036, 0.012, 0.007, { seg: 24, round: 0.4 }).paint(0x4fbf87, 0x237a62).bind(rig.ix('faL')));
    for (const s of [1, -1]) parts.push(ball(0.0085, 0.0085, 0.0085, 8, 6).at(s * 0.09, 0.044, 0).paint(0x5fd39a, 0x2a8a68).xf(M).bind(hd));
    const geo = build([...buildBody(rig, STYLE), ...parts], true), hg = build(buildHead(SKIN, SKIN_S, { scale: K, at: AT, round: 0.75 }).map((p) => p.bind(hd)), true, true);
    rig.skin(geo, [this.body, line]); rig.skin(hg, [this.head, line]);
    caster(this.root, LAYER_DYN);

    // flattened along the hallway light: the long shadow that arrives before she does
    this.shadow = new THREE.SkinnedMesh(geo, new THREE.ShaderMaterial({
      uniforms: { uInk: G.uInk }, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
      vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      void main(){ vec3 transformed=position; vec3 objectNormal=normal;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      vec4 w=modelMatrix*vec4(transformed,1.); vec3 d=vec3(-1.,-.30,-.05); w.xyz+=d*((.024-w.y)/d.y)*step(.024,w.y); w.y=.024; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uInk; void main(){ gl_FragColor=vec4(uInk>.5?vec3(0.):vec3(.20,.10,.13),1.); }`,
    }));
    this.shadow.bind(rig.skeleton, new THREE.Matrix4()); this.shadow.frustumCulled = false; this.shadow.renderOrder = 3; this.shadow.visible = false;
    this.root.add(this.shadow);

    this.basket = toonMesh(build(basketParts()), cm(), lineMat({ px: 2.2 }));
    this.basket.position.set(0, -0.5, 0.01); this.basket.rotation.y = Math.PI / 2;
    rig.b.haL.add(this.basket);
    this.slipper = toonMesh(build(slipperParts()), cm(), lineMat({ px: 2.4 }));
    this.slipper.rotation.set(-Math.PI / 2, 0, 0); this.slipper.position.y = 0.05;
    rig.weapon.add(this.slipper); this.slipper.visible = false;
    scene.add(this.root);
    this.root.visible = false;
    this.setFace('cold');
    this.cur.set(MP.stand);
  }
  setFace(n: string) { return (this.head.uniforms.uFace.value = this.faces[n]); }
  /** 0 = fully lit, 1 = backlit silhouette */
  backlit(k: number) { for (const m of this.mats) m.uniforms.uAmb.value.set(1 - 0.72 * k, 1 - 0.78 * k, 1 - 0.66 * k); }
  key(p: Pose, d = 0.14, e: Ease = ease.out3) { this.k = { a: new Float32Array(this.cur), b: p, t: 0, d: Math.max(1e-3, d), e }; }
  update(dt: number) {
    if (!this.root.visible) return;
    this.clock += dt;
    if (this.k) { this.k.t += dt; const u = this.step ? Math.floor(this.k.t * this.step + 1e-4) / this.step : this.k.t; mix(this.tgt, this.k.a, this.k.b, this.k.e(Math.min(1, u / this.k.d))); }
    else this.tgt.set(MP.stand);
    this.cur.set(this.tgt);
    const b = Math.sin(this.clock * 1.8);
    this.tgt[1] += b * 0.004; this.tgt[9] += b * 0.9;
    this.root.rotation.y = this.yaw;
    this.rig.apply(this.tgt);
    this.basket.rotation.x = Math.sin(this.clock * 2.1) * 0.06;
  }
}
