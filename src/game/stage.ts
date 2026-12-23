/** Owns the renderer, cameras, passes and the two actors. Game logic never touches WebGL directly. */
import * as THREE from 'three';
import { Shadows, U } from './render/toon';
import { Post } from './render/post';
import { loadTex, straw } from './render/textures';
import { toonMesh } from './render/builder';
import { LAYER } from './render/toon';
import { Apartment } from './world/apartment';
import { Rig, Ribbon, type PartLook } from './actors/rig';
import { houseSlipper, slipper } from './world/props';
import skyUrl from '../assets/img/sky.webp';
import postersUrl from '../assets/img/posters.webp';
import floralUrl from '../assets/img/floral.webp';
import heroUrl from '../assets/chars/hero.glb?url';
import momUrl from '../assets/chars/mom.glb?url';

const tex = import.meta.glob('../assets/chars/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const T = (n: string, o = {}) => loadTex(tex[`../assets/chars/${n}.webp`], { flipY: false, ...o });

const KNOT = new THREE.Vector3(0, 0.131, 0.1396); // rest-aligned head space, from the Blender build

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 130);
  post: Post;
  shadows: Shadows;
  apt!: Apartment;
  hero!: Rig;
  mom!: Rig;
  ribbons: Ribbon[] = [];
  heroSlippers: THREE.Mesh[] = [];
  honeySlippers: THREE.Mesh[] = [];
  private reflRT: THREE.WebGLRenderTarget;
  private reflCam = new THREE.PerspectiveCamera();
  /** hidden while rendering the floor mirror */
  noReflect: THREE.Object3D[] = [];
  scale = 1;
  shadowFocus = new THREE.Vector3();
  private knotRef: THREE.Object3D | null = null;
  private knot = new THREE.Vector3(); private back = new THREE.Vector3();

  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setClearColor('#120d1a', 1);
    this.post = new Post(this.renderer);
    this.shadows = new Shadows(this.renderer, this.scene);
    this.reflRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    U.uRefl.value = this.reflRT.texture;
  }

  async load(progress: (v: number) => void) {
    let done = 0; const total = 31; const tick = <X,>(p: Promise<X>) => p.then((v) => { progress(++done / total); return v; });
    await Promise.all(['64px "Dela Gothic One"', '700 20px "Be Vietnam Pro"', '800 20px "Be Vietnam Pro"'].map((f) => document.fonts.load(f, 'XOẸT! RÚT! KÉT... SÁNG! ĐING! Mẹ về dọn nhà').catch(() => null)));
    const [sky, posters, floral] = await Promise.all([tick(loadTex(skyUrl)), tick(loadTex(postersUrl)), tick(loadTex(floralUrl, { repeat: true, flipY: false }))]);
    this.apt = new Apartment({ sky, posters });
    this.scene.add(this.apt.group); progress((done += 3) / total);
    const names = ['hero_face', 'hero_iris', 'hero_white', 'hero_mouth', 'hero_tops', 'hero_bottoms', 'hero_hair', 'hero_brow', 'hero_line', 'extra', 'hilite', 'mom_face', 'mom_iris', 'mom_white', 'mom_mouth', 'mom_hair', 'mom_brow', 'mom_line', 'mom_lash'];
    const t = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await tick(T(n))] as const)));
    const face = (w: 'hero' | 'mom'): Record<string, PartLook> => ({
      face: { map: t[w + '_face'], shade: '#e29d8d', hatch: 0, rim: 0.55, outline: 2.1 },
      white: { map: t[w + '_white'], flat: true, rim: 0 }, iris: { map: t[w + '_iris'], cutout: true, flat: true, rim: 0, zBias: 0.0015 }, hilite: { map: t.hilite, cutout: true, flat: true, rim: 0, emissive: 0.4, zBias: 0.003 },
      mouth: { map: t[w + '_mouth'], flat: true, rim: 0 }, line: { map: t[w + '_line'], cutout: true, alphaOnly: true, color: '#160c14', flat: true, rim: 0, zBias: 0.02 }, brow: { map: t[w + '_brow'], cutout: true, alphaOnly: true, color: w === 'hero' ? '#1a1430' : '#2a1218', flat: true, rim: 0, zBias: 0.05 },
      extra: { map: t.extra, cutout: true, alphaOnly: true, color: '#0d0a14', flat: true, rim: 0, zBias: 0.06 },
    });
    const cloth = '#a8a2d8';
    [this.hero, this.mom] = await Promise.all([
      tick(Rig.load(heroUrl, {
        ...face('hero'), skin: { color: '#f9dcc0', shade: '#e29d8d', outline: 2.2, hatch: 0.7 }, tops: { map: t.hero_tops, shade: cloth, outline: 2.6 }, bottoms: { map: t.hero_bottoms, shade: '#8f80b4', outline: 2.6, rim: 0.9 },
        hair: { map: t.hero_hair, hair: true, shade: '#8474ae', outline: 2.3, hatch: 0.6, rim: 0.9 }, scalp: { color: '#1b1630' }, gloveL: { color: '#ffc928', shade: '#e08c3a', spec: 0.9, outline: 2.3, shared: {} }, gloveR: { color: '#ffc928', shade: '#e08c3a', spec: 0.9, outline: 2.3 },
        cuffL: { color: '#fdf8f0', shade: cloth, outline: 2.4, side: THREE.DoubleSide }, cuffR: { color: '#fdf8f0', shade: cloth, outline: 2.4, side: THREE.DoubleSide }, sock: { color: '#f7f2ea', shade: cloth, outline: 2.2 }, band: { color: '#e3262e', shade: '#9a5a80', outline: 2.2, hatch: 0.6 },
      })),
      tick(Rig.load(momUrl, {
        ...face('mom'), skin: { color: '#f6d6bc', shade: '#dd968a', outline: 2.1, hatch: 0.7 }, tops: { map: floral, shade: '#8f7fae', outline: 2.6, side: THREE.DoubleSide }, pants: { map: floral, shade: '#8f7fae', outline: 2.6 },
        hair: { map: t.mom_hair, hair: true, shade: '#8a6a90', outline: 2.1, hatch: 0.6 }, scalp: { color: '#2a1520' }, hat: { map: straw(), shade: '#b98f78', outline: 2.6 }, strap: { color: '#e0417a', shade: '#a05a90', outline: 1.8 }, lash: { map: t.mom_lash, cutout: true, alphaOnly: true, color: '#1a1016', flat: true, rim: 0 },
      })),
    ]);
    this.hero.parts.extra.visible = false; this.mom.parts.extra.visible = false;
    this.scene.add(this.hero.root, this.mom.root);
    this.mom.root.visible = false;
    for (let i = 0; i < 2; i++) { const r = new Ribbon(0.62 - i * 0.1, 0.021, '#e3262e', i * 2.1); this.ribbons.push(r); this.scene.add(r.mesh); }
    const hs = houseSlipper('#3a86a8', '#2c6a8a'), honey = slipper(true);
    for (const [i, b] of (['ftL', 'ftR'] as const).entries()) {
      const a = toonMesh(hs, { layer: LAYER.DYNAMIC, outline: 2.1 }); a.position.set(0, -0.121, -0.075); a.rotation.y = Math.PI; this.hero.attach(b, a); this.heroSlippers.push(a);
      const h = toonMesh(honey, { layer: LAYER.DYNAMIC, outline: 1.7 }); h.position.set(0, -0.121, -0.075); h.rotation.y = Math.PI; h.visible = false; this.hero.attach(b, h); this.honeySlippers.push(h);
      const m = toonMesh(honey, { layer: LAYER.DYNAMIC, outline: 1.7 }); m.position.set(0, -0.137, -0.052); m.rotation.y = Math.PI; m.scale.setScalar(0.88); this.mom.attach(b, m); m.name = 'momSlipper' + i;
    }
    this.scene.traverse((o) => { if (o.userData.floor || (o as THREE.Points).isPoints) this.noReflect.push(o); });
    progress(1);
  }

  resize(w: number, h: number, pr: number) {
    this.renderer.setPixelRatio(1);
    const W = Math.round(w * pr), H = Math.round(h * pr);
    this.renderer.setSize(W, H, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.post.resize(W * this.scale, H * this.scale);
    this.reflRT.setSize(Math.max(4, Math.round(W * this.scale * 0.5)), Math.max(4, Math.round(H * this.scale * 0.5)));
  }

  updateRibbons(dt: number, time: number) {
    if (!this.knotRef) { this.knotRef = new THREE.Object3D(); this.hero.attach('head', this.knotRef); }
    const h = this.knotRef;
    h.updateWorldMatrix(true, false);
    this.back.set(0, 0, 1).transformDirection(h.matrixWorld);
    this.ribbons.forEach((r, i) => { this.knot.copy(KNOT); this.knot.x += i ? 0.012 : -0.012; this.knot.applyMatrix4(h.matrixWorld); r.update(this.knot, this.back, dt, time, this.camera.position); });
  }

  private mirror(cam: THREE.PerspectiveCamera) {
    const c = this.reflCam;
    const p = cam.getWorldPosition(new THREE.Vector3()), d = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld), u = new THREE.Vector3(0, 1, 0).transformDirection(cam.matrixWorld);
    c.position.set(p.x, -p.y, p.z); c.up.set(u.x, -u.y, u.z); c.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z);
    c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld();
    U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const vis = this.noReflect.map((o) => o.visible); this.noReflect.forEach((o) => (o.visible = false));
    const res = U.uRes.value.clone(); U.uRes.value.set(this.reflRT.width, this.reflRT.height);
    this.renderer.setRenderTarget(this.reflRT); this.renderer.render(this.scene, c);
    U.uRes.value.copy(res); this.noReflect.forEach((o, i) => (o.visible = vis[i]));
  }

  /** draw the scene through `cam` into a multi-target buffer */
  private view(cam: THREE.PerspectiveCamera, rt: THREE.WebGLRenderTarget) {
    const res = U.uRes.value.clone(); U.uRes.value.set(rt.width, rt.height);
    this.renderer.setRenderTarget(rt); this.renderer.clear(); this.renderer.render(this.scene, cam);
    U.uRes.value.copy(res);
  }

  render(panels?: THREE.PerspectiveCamera[]) {
    this.shadows.render(this.shadowFocus);
    if (panels?.length) {
      this.post.ensurePanels();
      panels.forEach((c, i) => { const rt = this.post.panelRT[i]; c.aspect = rt.width / rt.height * (this.post.u.uRes.value.x / this.post.u.uRes.value.y) * 0.335 / (rt.width / rt.height); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.view(c, rt); });
    } else {
      this.camera.updateMatrixWorld();
      if (U.uGloss.value > 0.01 || U.uWash.value.w > 0) this.mirror(this.camera);
      this.view(this.camera, this.post.rt);
    }
    this.post.present();
  }
}
