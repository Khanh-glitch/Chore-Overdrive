import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { actorUniforms, addInk, ink, LAYER, toon, type ActorUniforms, type ToonOpts } from '../render/toon';
import { apronMap, floralCloth, heroFace, momFace, shortsMap, type HeroFace, type MomFace } from './faces';
import { Rig } from './Rig';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
export const loadGLB = (url: string) => loader.loadAsync(url);

type Look = Record<string, ToonOpts & { ink?: number }>;

const HERO: () => Look = () => ({
  face: { color: '#ffffff', rim: 0 },
  skin: { color: '#ffd9b6', shade: '#ee9f86', deep: '#c06a72' },
  hair: { color: '#2d3363', shade: '#171834', deep: '#0f0f24', spec: 2, specCol: '#8fa4ff', rimCol: '#9db4ff' },
  shirt: { color: '#fdf8ee', shade: '#b6afd9', deep: '#857db6' },
  apron: { color: '#ffffff', map: apronMap() },
  shorts: { color: '#ffffff', map: shortsMap() },
  band: { color: '#14c7b4', shade: '#0a7f8d', deep: '#075766' },
  glove: { color: '#ffd426', shade: '#e8901a', deep: '#b0601a', spec: 1, specCol: '#fffbe0' },
  sole: { color: '#f8f3e6', shade: '#b8aecb', deep: '#857db6', ink: 0.8 },
  strap: { color: '#2f7bf0', shade: '#1c449f', deep: '#132c70', ink: 0.7 },
});

const MOM: () => Look = () => ({
  face: { color: '#ffffff', rim: 0 },
  skin: { color: '#ffd3ad', shade: '#e2927b', deep: '#b06068' },
  hair: { color: '#4b2636', shade: '#27121f', deep: '#170a14', spec: 2, specCol: '#c9788c', rimCol: '#ffb48a' },
  roller: { color: '#ff86b4', shade: '#c4477f', deep: '#8a2c60', spec: 1 },
  cloth: { color: '#ffffff', map: floralCloth(), uvScale: [3.6, 3.6] },
  slipper: { color: '#f6e6b6', shade: '#cf9f7c', deep: '#96685e' },
  hole: { color: '#8a5a34', shade: '#5d3626', deep: '#5d3626', rim: 0, ink: 0 },
});

export class Character<F extends string> {
  root = new THREE.Group();
  rig: Rig;
  uni: ActorUniforms = actorUniforms();
  mats: Record<string, THREE.ShaderMaterial> = {};
  inks: THREE.ShaderMaterial[] = [];
  meshes: THREE.Mesh[] = [];
  private faces = new Map<F, THREE.Texture>();
  face: F;

  constructor(scene: THREE.Object3D, look: Look, private draw: (f: F) => THREE.Texture, first: F, handScale: number) {
    this.root.add(scene);
    this.face = first;
    const list: THREE.SkinnedMesh[] = [];
    scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) list.push(o as THREE.SkinnedMesh); });
    this.rig = new Rig(this.root, handScale);
    for (const m of list) {
      const k = (m.material as THREE.Material).name;
      const l = look[k] ?? {};
      const mat = toon({ ...l, map: k === 'face' ? this.tex(first) : l.map, actor: this.uni });
      if (k === 'face') {
        // ears share the face material but must stay plain skin: texture is blank at the edge
        mat.uniforms.uShade.value.setRGB(0.93, 0.735, 0.735);
        mat.uniforms.uDeep.value.setRGB(0.75, 0.49, 0.62);
      }
      m.material = mat;
      m.frustumCulled = false;
      m.layers.enable(LAYER.SHADOW);
      m.layers.enable(LAYER.CAST);
      this.mats[k] = mat;
      const im = ink({ width: 3 * (l.ink ?? 1) });
      this.inks.push(im);
      const h = addInk(m, im);
      this.meshes.push(m, h);
    }
  }

  private tex(f: F) {
    let t = this.faces.get(f);
    if (!t) this.faces.set(f, (t = this.draw(f)));
    return t;
  }

  /** Draw every expression up front so no frame hitches mid-cutscene. */
  warm(list: F[], renderer: THREE.WebGLRenderer) { for (const f of list) renderer.initTexture(this.tex(f)); }

  setFace(f: F) {
    if (f === this.face) return;
    this.face = f;
    this.mats.face.uniforms.map.value = this.tex(f);
  }

  setAlpha(a: number) { for (const m of [...Object.values(this.mats), ...this.inks]) m.uniforms.uAlpha.value = a; }
}

export async function makeHero(url: string) {
  const g = await loadGLB(url);
  return new Character<HeroFace>(g.scene, HERO(), (f) => heroFace(f, 1536), 'focus', 1.22);
}

export async function makeMom(url: string) {
  const g = await loadGLB(url);
  return new Character<MomFace>(g.scene, MOM(), (f) => momFace(f, 1024), 'stern', 1.12);
}
