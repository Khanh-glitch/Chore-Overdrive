import * as THREE from 'three';
import { COMPOSITE_FRAG, DOWN_FRAG, FS_VERT, UP_FRAG } from './composite';
import { LAYER, shadowMaterial, shared } from './toon';

/** Everything the cinematics are allowed to touch in post. */
export class Post {
  impact = 0; seed = 1; th = 0.5;
  center = new THREE.Vector2(0.5, 0.5);
  flash = 0; flashCol = new THREE.Color('#fffdf6');
  fade = 0; speed = 0; speedCol = new THREE.Color('#ffffff');
  radial = 0; aberr = 0; vig = 0.34; vigCol = new THREE.Color('#1c0f2a');
  bars = 0; cut = 0; cutA = new THREE.Color('#160c2c'); cutB = new THREE.Color('#5a1f8a'); cutC = new THREE.Color('#f4e9ff');
  panels = 0; bloom = 1; sat = 1;
}

type RT = THREE.WebGLRenderTarget;

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.06, 70);
  post = new Post();
  panelCams = [0, 1, 2].map(() => new THREE.PerspectiveCamera(30, 16 / 9, 0.03, 40));
  /** 0..1 planar floor reflection strength */
  mirror = 0;
  mirrorTex = { value: null as THREE.Texture | null };
  mirrorMat = { value: new THREE.Matrix4() };
  /** objects hidden from the mirror pass (the floor itself) */
  hideInMirror: THREE.Object3D[] = [];
  size = new THREE.Vector2(1280, 720);
  scale = 1;
  onBeforeMain?: (cam: THREE.PerspectiveCamera) => void;

  private main!: RT;
  private panels: RT[] = [];
  private bloom: RT[] = [];
  private shadow: RT;
  private mirrorRT!: RT;
  private shadowCam: THREE.OrthographicCamera;
  private mirrorCam = new THREE.PerspectiveCamera();
  private fsScene = new THREE.Scene();
  private fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fs: THREE.Mesh;
  private mDown: THREE.ShaderMaterial;
  private mUp: THREE.ShaderMaterial;
  private mComp: THREE.ShaderMaterial;
  private type: THREE.TextureDataType;
  private dpr = 1;
  private css = new THREE.Vector2();
  bg = new THREE.Color('#2b1b34');

  constructor(canvas: HTMLCanvasElement, capture = false) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: capture }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.autoClear = false;
    r.info.autoReset = false;
    this.type = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const S = 2048;
    this.shadow = new THREE.WebGLRenderTarget(S, S, { depthBuffer: true });
    this.shadow.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType);
    this.shadow.depthTexture.minFilter = this.shadow.depthTexture.magFilter = THREE.NearestFilter;
    this.shadowCam = new THREE.OrthographicCamera(-8.6, 8.6, 6.4, -6.4, 0.5, 26);
    this.shadowCam.position.copy(shared.uEnvKey.value).multiplyScalar(13).add(new THREE.Vector3(0, 0.6, 0));
    this.shadowCam.lookAt(0, 0.6, 0);
    this.shadowCam.layers.set(LAYER.SHADOW);
    this.shadowCam.updateMatrixWorld();
    shared.uShadowMat.value.multiplyMatrices(this.shadowCam.projectionMatrix, this.shadowCam.matrixWorldInverse);
    shared.uShadowMap.value = this.shadow.depthTexture;
    shared.uShadowOn.value = 1;

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mk = (frag: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
    this.mDown = mk(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.mUp = mk(UP_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.mUp.blending = THREE.AdditiveBlending;
    const p = this.post;
    this.mComp = mk(COMPOSITE_FRAG, {
      tMain: { value: null }, tBloom: { value: null }, tPA: { value: null }, tPB: { value: null }, tPC: { value: null },
      uRes: { value: this.size }, uAspect: { value: 1.78 }, uTime: shared.uTime, uC: { value: p.center },
      uImpact: { value: 0 }, uSeed: { value: 1 }, uTh: { value: 0.5 }, uFlash: { value: new THREE.Vector4() },
      uFade: { value: 0 }, uSpeed: { value: 0 }, uRadial: { value: 0 }, uAberr: { value: 0 }, uBars: { value: 0 }, uCut: { value: 0 }, uPanels: { value: 0 },
      uBloom: { value: 1 }, uVig: { value: 0 }, uSat: { value: 1 }, uSpeedCol: { value: p.speedCol }, uVigCol: { value: p.vigCol },
      uCutA: { value: p.cutA }, uCutB: { value: p.cutB }, uCutC: { value: p.cutC }, uBg: { value: this.bg },
    });
    this.fs = new THREE.Mesh(g, this.mDown);
    this.fs.frustumCulled = false;
    this.fsScene.add(this.fs);
  }

  resize(w: number, h: number, dpr = Math.min(window.devicePixelRatio || 1, 1.75)) {
    this.css.set(w, h);
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.alloc();
  }

  /** Dynamic resolution hook: 1 = native, 0.6 = floor. */
  setScale(s: number) { if (Math.abs(s - this.scale) > 0.01) { this.scale = s; this.alloc(); } }

  private alloc() {
    const W = Math.max(2, Math.round(this.css.x * this.dpr * this.scale)), H = Math.max(2, Math.round(this.css.y * this.dpr * this.scale));
    this.size.set(W, H);
    const o = { type: this.type, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.main?.dispose();
    this.main = new THREE.WebGLRenderTarget(W, H, { ...o, samples: 4 });
    this.bloom.forEach((b) => b.dispose());
    this.bloom = [4, 8, 16, 32].map((d) => new THREE.WebGLRenderTarget(Math.max(1, W / d | 0), Math.max(1, H / d | 0), { ...o, depthBuffer: false }));
    this.panels.forEach((b) => b.dispose());
    this.panels = [];
    this.mirrorRT?.dispose();
    this.mirrorRT = new THREE.WebGLRenderTarget(Math.max(1, W >> 1), Math.max(1, H >> 1), { ...o, samples: 0 });
    this.mirrorTex.value = this.mirrorRT.texture;
    this.mComp.uniforms.uAspect.value = W / H;
    this.cam.aspect = W / H;
    this.cam.updateProjectionMatrix();
    for (const c of this.panelCams) { c.aspect = W / H; c.updateProjectionMatrix(); }
  }

  private blit(mat: THREE.ShaderMaterial, to: RT | null, clear = false) {
    this.fs.material = mat;
    this.renderer.setRenderTarget(to);
    if (clear) this.renderer.clear();
    this.renderer.render(this.fsScene, this.fsCam);
  }

  private reflect() {
    const c = this.cam, m = this.mirrorCam;
    c.updateMatrixWorld();
    const p = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld);
    if (p.y < 0.02) return;
    const f = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld), u = new THREE.Vector3(0, 1, 0).transformDirection(c.matrixWorld);
    m.position.set(p.x, -p.y, p.z);
    m.up.set(u.x, -u.y, u.z).negate();
    m.lookAt(p.x + f.x, -p.y - f.y, p.z + f.z);
    m.up.set(-u.x, u.y, -u.z);
    m.lookAt(p.x + f.x, -p.y - f.y, p.z + f.z);
    m.projectionMatrix.copy(c.projectionMatrix);
    m.updateMatrixWorld();
    // oblique near plane so nothing below the floor leaks in
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.004).applyMatrix4(m.matrixWorldInverse);
    const cp = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = m.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    this.mirrorMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    m.layers.set(LAYER.MAIN); m.layers.enable(LAYER.FX);
    const vis = this.hideInMirror.map((o) => o.visible);
    this.hideInMirror.forEach((o) => { o.visible = false; });
    this.view(m, this.mirrorRT);
    this.hideInMirror.forEach((o, i) => { o.visible = vis[i]; });
  }

  private view(cam: THREE.PerspectiveCamera, rt: RT) {
    const r = this.renderer;
    shared.uRes.value.set(rt.width, rt.height);
    r.setRenderTarget(rt);
    r.setClearColor(this.bg, 0);
    r.clear();
    r.render(this.scene, cam);
  }

  render() {
    const r = this.renderer, p = this.post, s = this.scene;
    r.info.reset();
    s.updateMatrixWorld();
    s.matrixWorldAutoUpdate = false;

    r.setRenderTarget(this.shadow);
    r.clear();
    s.overrideMaterial = shadowMaterial;
    r.render(s, this.shadowCam);
    s.overrideMaterial = null;

    if (this.mirror > 0.01 && !p.cut && p.panels <= 0) this.reflect();

    this.onBeforeMain?.(this.cam);
    if (p.panels < 3) {
      this.cam.layers.set(p.cut ? LAYER.CAST : LAYER.MAIN);
      if (!p.cut) this.cam.layers.enable(LAYER.FX);
      this.view(this.cam, this.main);
    }
    if (p.panels > 0) {
      while (this.panels.length < 3) this.panels.push(new THREE.WebGLRenderTarget(this.size.x, this.size.y, { type: this.type, samples: 4 }));
      this.panelCams.forEach((c, i) => {
        if (p.panels <= i) return;
        c.layers.set(LAYER.CAST);
        this.view(c, this.panels[i]);
      });
    }
    s.matrixWorldAutoUpdate = true;

    let src: THREE.Texture = this.main.texture;
    this.bloom.forEach((b, i) => {
      const u = this.mDown.uniforms;
      u.tSrc.value = src; u.uFirst.value = i ? 0 : 1;
      u.uTexel.value.set(1 / b.width, 1 / b.height).multiplyScalar(0.5);
      this.blit(this.mDown, b, true);
      src = b.texture;
    });
    for (let i = this.bloom.length - 1; i > 0; i--) {
      const a = this.bloom[i], b = this.bloom[i - 1];
      this.mUp.uniforms.tSrc.value = a.texture;
      this.mUp.uniforms.uTexel.value.set(0.5 / a.width, 0.5 / a.height);
      this.blit(this.mUp, b);
    }

    const u = this.mComp.uniforms;
    u.tMain.value = this.main.texture; u.tBloom.value = this.bloom[0].texture;
    u.tPA.value = this.panels[0]?.texture ?? null; u.tPB.value = this.panels[1]?.texture ?? null; u.tPC.value = this.panels[2]?.texture ?? null;
    u.uImpact.value = p.impact; u.uSeed.value = p.seed; u.uTh.value = p.th;
    u.uFlash.value.set(p.flashCol.r, p.flashCol.g, p.flashCol.b, Math.min(1, Math.max(0, p.flash)));
    u.uFade.value = p.fade; u.uSpeed.value = p.speed; u.uRadial.value = p.radial; u.uAberr.value = p.aberr; u.uBars.value = p.bars;
    u.uCut.value = p.cut; u.uPanels.value = p.panels; u.uBloom.value = p.bloom; u.uVig.value = p.vig; u.uSat.value = p.sat;
    this.blit(this.mComp, null);
  }
}
