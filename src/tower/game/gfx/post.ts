import * as THREE from 'three';
import { G, LAYER_DYN, LAYER_STATIC, NOISE } from './toon';

const FS = `varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`;

const FINAL = /* glsl */ `
precision highp float;
${NOISE}
varying vec2 vUv;
uniform sampler2D tS,tB,tC,tP0,tP1,tP2;
uniform vec2 uRes,uImpC,uSpdC; uniform vec3 uSpdCol,uPan; uniform vec4 uFlash;
uniform float uTime,uAsp,uImp,uImpSeed,uImpIn,uSpd,uSpdIn,uRad,uGlow,uVig,uSat,uFade,uMono,uPanOn,uBar,uWarm;

/* manga focus lines: angular wedges that widen outwards from a point */
float burst(vec2 uv, vec2 c, float n, float inner, float seed){
  vec2 d=(uv-c)*vec2(uAsp,1.); float r=length(d)+1e-4, a=atan(d.y,d.x)/6.2831853+.5, v=0.;
  for(int k=0;k<2;k++){
    float N=floor(n*(1.+float(k)*.71)), x=a*N, i=floor(x), f=abs(fract(x)-.5);
    float h=h21(vec2(i,seed+float(k)*7.3)), g=h21(vec2(i+31.7,seed*1.7+float(k)));
    float st=inner+h*.5, w=(.05+.42*g)*clamp((r-st)/.75,0.,1.), aa=N/(6.2831853*r)*1.3/uRes.y;
    v=max(v,smoothstep(w+aa,w-aa,f)*step(st,r)*step(.18,g));
  }
  return v;
}

/* Impact frame: hard threshold, dry-brush edges, rays XOR'd against the drawing */
vec3 inkFrame(vec2 uv){
  vec2 d=uv-uImpC; float r=length(d*vec2(uAsp,1.)); vec2 dir=normalize(d*vec2(uAsp,1.)+1e-5);
  float n=vn2(uv*uRes/vec2(4.,9.)*(1080./uRes.y)+uImpSeed*13.)-.5, m=vn2(uv*uRes/26.*(1080./uRes.y)+uImpSeed)-.5;
  vec2 q=uv+vec2(dir.x/uAsp,dir.y)*(n*.0055+m*.012)*smoothstep(.05,.5,r);
  float v=aastep(.5,dot(texture2D(tS,q).rgb,vec3(.3,.55,.15)));
  float ray=burst(uv+vec2(n,m)*.004,uImpC,84.,uImpIn,uImpSeed);
  v=mix(v,1.-v,ray);
  float sp=vn2(uv*vec2(uAsp,1.)*46.+uImpSeed*9.); v=mix(v,1.-v,step(.86,sp)*step(uImpIn*.9,r));
  if(uImp>1.5) v=1.-v;
  return mix(vec3(.05,.04,.08),vec3(1.,.985,.95),v);
}

vec3 grade(vec2 uv, vec3 c){
  vec3 b=texture2D(tB,uv).rgb, h=texture2D(tC,uv).rgb;
  c+=(b*.55+h*.75)*uGlow;
  // paraffin filter: warm light leaking in from the balcony side
  float g=smoothstep(1.25,0.,length((uv-vec2(.16,1.02))*vec2(1.,1.15)));
  c=1.-(1.-c)*(1.-vec3(.30,.17,.05)*g*uWarm);
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,uSat);
  vec3 k=clamp(c,0.,1.); c=mix(c,max(c-1.,0.)+k*k*(3.-2.*k),.22);
  return c;
}

void main(){
  vec2 uv=vUv; vec3 c;
  if(uImp>.5){ gl_FragColor=vec4(inkFrame(uv),1.); return; }
  if(uPanOn>.5){
    float s0=.585+(uv.x-.5)*.10, s1=.50-(uv.y-.3)*.24;
    vec2 px=uRes; float e; c=vec3(.05,.04,.08);
    if(uv.y>s0){ e=(uv.y-s0)*px.y; float k=1.-uPan.x; vec2 q=vec2(uv.x+k*1.15,(uv.y-.535)/.465); if(q.x<=1.){ c=texture2D(tP0,q).rgb; } }
    else if(uv.x<s1){ e=min((s0-uv.y)*px.y,(s1-uv.x)*px.x); float k=1.-uPan.y; vec2 q=vec2(uv.x/.566,(uv.y+k*.75)/.635); if(q.y<=1.){ c=texture2D(tP1,q).rgb; } }
    else { e=min((s0-uv.y)*px.y,(uv.x-s1)*px.x); float k=1.-uPan.z; vec2 q=vec2((uv.x-.426-k*.7)/.574,uv.y/.635); if(q.x>=0.){ c=texture2D(tP2,q).rgb; } }
    float s=uRes.y/1080.; c=mix(vec3(.05,.04,.08),c,smoothstep(12.*s,13.5*s,e)); c=mix(vec3(1.,.985,.95),c,smoothstep(6.*s,7.5*s,e));
    c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,uSat);
    gl_FragColor=vec4(mix(c,uFlash.rgb,uFlash.a)*(1.-uFade),1.); return;
  }
  if(uRad>.001){ c=vec3(0.); for(int i=0;i<9;i++) c+=texture2D(tS,mix(uv,uSpdC,uRad*float(i)/9.)).rgb; c/=9.; }
  else c=texture2D(tS,uv).rgb;
  c=grade(uv,c);
  if(uSpd>.01){ float t=floor(uTime*18.); float s=burst(uv,uSpdC,120.,uSpdIn+(1.-uSpd)*.5,fract(t*.137)*50.); c=mix(c,uSpdCol,s*min(1.,uSpd*1.4)); }
  vec2 q=(uv-.5)*vec2(1.05,1.); c*=1.-uVig*smoothstep(.28,.85,dot(q,q)*2.);
  if(uMono>.5) c=vec3(dot(c,vec3(.3,.59,.11)));
  c=mix(c,uFlash.rgb,uFlash.a);
  c*=step(uBar,uv.y)*step(uBar,1.-uv.y);
  gl_FragColor=vec4(c*(1.-uFade),1.);
}`;

const quad = () => new THREE.Mesh(new THREE.PlaneGeometry(2, 2));

export class Pipeline {
  r: THREE.WebGLRenderer;
  w = 16;
  h = 16;
  /** 2D layer drawn over the final image: slash strokes, brush bands. */
  overlay = new THREE.Scene();
  ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  staticDirty = true;
  /** Set to render the manga split instead of the main camera. */
  panels: THREE.PerspectiveCamera[] | null = null;

  private main: THREE.WebGLRenderTarget;
  private b: THREE.WebGLRenderTarget[] = [];
  private pan: THREE.WebGLRenderTarget[] = [];
  private refl: THREE.WebGLRenderTarget;
  private shS: THREE.WebGLRenderTarget;
  private shD: THREE.WebGLRenderTarget;
  private sun = new THREE.OrthographicCamera(-8.2, 8.2, 5.6, -5.6, 1, 30);
  private depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  private vcam = new THREE.PerspectiveCamera();
  private fs = new THREE.Scene();
  private fq = quad();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private bright: THREE.ShaderMaterial;
  private blur: THREE.ShaderMaterial;
  final: THREE.ShaderMaterial;
  u: Record<string, { value: any }>;

  constructor(canvas: HTMLCanvasElement, preserve = false) {
    THREE.ColorManagement.enabled = false;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: preserve }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.setPixelRatio(1);
    r.setClearColor(0xf2c98a, 1);
    const hf = { type: THREE.HalfFloatType, generateMipmaps: false } as const;
    this.main = new THREE.WebGLRenderTarget(16, 16, { ...hf, samples: 4 });
    for (let i = 0; i < 4; i++) this.b.push(new THREE.WebGLRenderTarget(16, 16, { ...hf, depthBuffer: false }));
    this.refl = new THREE.WebGLRenderTarget(16, 16, { ...hf, samples: 2 });
    const sh = () => {
      const t = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType) });
      t.texture.minFilter = t.texture.magFilter = THREE.NearestFilter;
      return t;
    };
    this.shS = sh(); this.shD = sh();
    G.uShS.value = this.shS.depthTexture; G.uShD.value = this.shD.depthTexture;
    const c = new THREE.Vector3(0, 0.6, -0.6);
    this.sun.position.copy(c).addScaledVector(G.uSun.value, 14);
    this.sun.lookAt(c); this.sun.updateMatrixWorld(); this.sun.updateProjectionMatrix();
    G.uShM.value.multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse);

    const v = (x: any) => ({ value: x }), T = this.b;
    this.u = {
      tS: v(this.main.texture), tB: v(T[0].texture), tC: v(T[2].texture), tP0: v(null), tP1: v(null), tP2: v(null),
      uRes: v(new THREE.Vector2()), uTime: G.uTime, uAsp: v(1.78), uMono: G.uMono,
      uImp: v(0), uImpSeed: v(1), uImpIn: v(0.3), uImpC: v(new THREE.Vector2(0.5, 0.5)),
      uSpd: v(0), uSpdIn: v(0.42), uSpdC: v(new THREE.Vector2(0.5, 0.5)), uSpdCol: v(new THREE.Vector3(1, 0.98, 0.94)),
      uRad: v(0), uGlow: v(1), uVig: v(0.28), uSat: v(1.1), uFade: v(0), uFlash: v(new THREE.Vector4(1, 1, 1, 0)),
      uPanOn: v(0), uPan: v(new THREE.Vector3()), uBar: v(0), uWarm: v(1),
    };
    const mat = (f: string, u: Record<string, { value: any }>) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.final = mat(FINAL, this.u);
    this.bright = mat(`varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c=vec3(0.);
      for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){ vec3 s=texture2D(t,vUv+(vec2(float(i),float(j))-.5)*p).rgb; c+=max(s-vec3(.98,.95,.86),0.)*1.4+smoothstep(.86,1.05,dot(s,vec3(.3,.59,.11)))*s*.16; }
      gl_FragColor=vec4(c/16.,1.); }`, { t: v(this.main.texture), p: v(new THREE.Vector2()) });
    this.blur = mat(`varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.204;
      c+=(texture2D(t,vUv+d*1.407).rgb+texture2D(t,vUv-d*1.407).rgb)*.304; c+=(texture2D(t,vUv+d*3.294).rgb+texture2D(t,vUv-d*3.294).rgb)*.094; gl_FragColor=vec4(c,1.); }`, { t: v(null), d: v(new THREE.Vector2()) });
    this.fq.frustumCulled = false;
    this.fs.add(this.fq);
  }

  resize(cssW: number, cssH: number, dpr: number) {
    const w = Math.max(16, Math.round(cssW * dpr)), h = Math.max(16, Math.round(cssH * dpr));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.r.setSize(w, h, false);
    this.main.setSize(w, h);
    this.b.forEach((t, i) => t.setSize(Math.max(8, w >> (i < 2 ? 2 : 4)), Math.max(8, h >> (i < 2 ? 2 : 4))));
    this.refl.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1));
    this.pan.forEach((t) => t.dispose());
    this.pan = [];
    this.u.uRes.value.set(w, h);
    this.u.uAsp.value = w / h;
    this.ocam.left = -w / h; this.ocam.right = w / h; this.ocam.updateProjectionMatrix();
  }

  /** Aspect of each manga panel's bounding box. */
  panelAspect(i: number) { const a = this.w / this.h; return i === 0 ? a / 0.465 : i === 1 ? (a * 0.566) / 0.635 : (a * 0.574) / 0.635; }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.fq.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.fs, this.cam);
  }

  private shadow(scene: THREE.Scene, layer: number, to: THREE.WebGLRenderTarget) {
    this.sun.layers.set(layer);
    scene.overrideMaterial = this.depth;
    this.r.setRenderTarget(to);
    this.r.clear();
    this.r.render(scene, this.sun);
    scene.overrideMaterial = null;
  }

  private reflect(scene: THREE.Scene, cam: THREE.PerspectiveCamera, hide: THREE.Object3D[]) {
    const p = cam.position, v = this.vcam;
    if (p.y < 0.02) return;
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld);
    const look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(p);
    v.position.set(p.x, -p.y, p.z);
    v.up.set(0, 1, 0).applyMatrix4(rot); v.up.y *= -1; v.up.negate();
    v.up.set(-v.up.x, -v.up.y, -v.up.z);
    const up = new THREE.Vector3(0, 1, 0).applyMatrix4(rot);
    v.up.set(up.x, -up.y, up.z);
    v.lookAt(look.x, -look.y, look.z);
    v.far = cam.far;
    v.updateMatrixWorld();
    v.projectionMatrix.copy(cam.projectionMatrix);
    v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    G.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // oblique near plane so nothing below the floor leaks in
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0).applyMatrix4(v.matrixWorldInverse);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - 0.003; e[14] = cp.w;
    const vis = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    G.uRefl.value = null;
    G.uRes.value.set(this.refl.width, this.refl.height);
    this.r.setRenderTarget(this.refl);
    this.r.clear();
    this.r.render(scene, v);
    hide.forEach((o, i) => (o.visible = vis[i]));
    G.uRefl.value = this.refl.texture;
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, gloss = 0, hide: THREE.Object3D[] = []) {
    const { r, u } = this;
    scene.updateMatrixWorld();
    if (this.staticDirty) { this.shadow(scene, LAYER_STATIC, this.shS); this.staticDirty = false; }
    this.shadow(scene, LAYER_DYN, this.shD);
    if (this.panels) {
      while (this.pan.length < 3) {
        const i = this.pan.length, w = i === 0 ? this.w : Math.round(this.w * 0.57), h = Math.round(this.h * (i === 0 ? 0.465 : 0.635));
        this.pan.push(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }));
      }
      this.panels.forEach((c, i) => {
        const t = this.pan[i];
        c.aspect = this.panelAspect(i); c.updateProjectionMatrix(); c.updateMatrixWorld();
        G.uRes.value.set(t.width, t.height * (i === 0 ? 2.1 : 1.5));
        r.setRenderTarget(t); r.clear(); r.render(scene, c);
        u[`tP${i}`].value = t.texture;
      });
      u.uPanOn.value = 1;
      this.pass(this.final, null);
      return;
    }
    u.uPanOn.value = 0;
    if (gloss > 0.01) this.reflect(scene, cam, hide);
    G.uRes.value.set(this.w, this.h);
    r.setRenderTarget(this.main);
    r.clear();
    r.render(scene, cam);
    if (u.uImp.value < 0.5) {
      const [a, b, c, d] = this.b;
      this.bright.uniforms.p.value.set(1 / this.w, 1 / this.h);
      this.pass(this.bright, a);
      const bl = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, x: number, y: number) => { this.blur.uniforms.t.value = from.texture; this.blur.uniforms.d.value.set(x / from.width, y / from.height); this.pass(this.blur, to); };
      bl(a, b, 1, 0); bl(b, a, 0, 1);
      bl(a, d, 2, 0); bl(d, c, 0, 1.4); bl(c, d, 1.6, 0); bl(d, c, 0, 1.6);
    }
    this.pass(this.final, null);
    if (this.overlay.children.length) {
      r.autoClear = false;
      r.render(this.overlay, this.ocam);
      r.autoClear = true;
    }
  }
}
