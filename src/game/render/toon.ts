/**
 * Cel-shading core.
 *
 * Everything is authored in display space (ColorManagement off) so a swatch picked
 * for "shade" is exactly the swatch you see – the same reason GGXrd paints a separate
 * tint texture instead of letting a light model choose the shadow colour.
 *
 * Every material writes two targets:
 *   0: rgb colour + linear depth in alpha
 *   1: rgb world normal + id in alpha (0 = no ink, .5 = character, 1 = environment)
 */
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;

export const INK = '#0D0A14';
export const LAYER = { VIEW: 0, STATIC: 1, DYNAMIC: 2, NOREFLECT: 3 } as const;

/** Uniforms shared by every material; written once per frame. */
export const U = {
  uTime: { value: 0 },
  uBoil: { value: 0 },
  uRes: { value: new THREE.Vector2(1280, 720) },
  uSun: { value: new THREE.Vector3(0.42, -0.34, 0.84).normalize() },
  uKey: { value: new THREE.Vector3(-0.66, 0.5, 0.56).normalize() },
  uShS: { value: null as THREE.Texture | null },
  uShD: { value: null as THREE.Texture | null },
  uShSM: { value: new THREE.Matrix4() },
  uShDM: { value: new THREE.Matrix4() },
  uClean: { value: 0 },
  uTint: { value: new THREE.Vector4(1, 1, 1, 0) },
  uLineScale: { value: 1 },
  uGloss: { value: 0 },
  uRefl: { value: null as THREE.Texture | null },
  uReflM: { value: new THREE.Matrix4() },
  uWash: { value: new THREE.Vector4(0, 0, 0, -1) },
};

export const GLSL_LIB = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vno(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vno(p)*.55+vno(p*2.13+7.1)*.3+vno(p*4.37+3.7)*.15; }
/* ink hatching from an SDF line field; w is stroke width 0..1 (Hi-Fi RUSH comic shader idea) */
float hatch(vec2 p,float a,float w){ vec2 d=vec2(cos(a),sin(a)); float x=dot(p,d)+(vno(p*.13)-.5)*1.1;
  float f=abs(fract(x)-.5)*2.; float e=fwidth(x)*1.6+.02; return smoothstep(w+e,w-e,f)*smoothstep(0.,.06,w); }
`;

const SHADOW = /* glsl */ `
uniform highp sampler2DShadow uShS; uniform highp sampler2DShadow uShD; uniform mat4 uShSM; uniform mat4 uShDM;
float shTap(highp sampler2DShadow t, vec4 c, float bias){
  vec3 p=c.xyz*.5+.5; if(p.x<.002||p.x>.998||p.y<.002||p.y>.998||p.z>1.) return 1.;
  vec2 x=.75/vec2(textureSize(t,0)); float z=p.z-bias;
  return .25*(texture(t,vec3(p.xy+x*vec2(-1.,-.4),z))+texture(t,vec3(p.xy+x*vec2(.4,-1.),z))+texture(t,vec3(p.xy+x*vec2(1.,.4),z))+texture(t,vec3(p.xy+x*vec2(-.4,1.),z)));
}
`;

const VERT = /* glsl */ `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec3 vCol; varying vec3 vM; varying float vZ;
#ifdef HAS_MASK
attribute vec3 _mask;
#endif
#ifdef CHAR
varying vec2 vPv; uniform vec3 uPivot;
#endif
uniform float uZBias;
#ifdef GLOVE
uniform vec3 uPull;
#endif
void main(){
  vUv=uv; vM=vec3(.5,1.,0.);
  #ifdef HAS_MASK
  vM=_mask;
  #endif
  vCol=vec3(1.);
  #ifdef USE_COLOR
  vCol*=color;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vCol*=instanceColor;
  #endif
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #ifdef GLOVE
  transformed+=uPull*smoothstep(.9,.35,vM.z);
  #endif
  mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
  mm=modelMatrix*instanceMatrix;
  #endif
  vec4 wp=mm*vec4(transformed,1.);
  vW=wp.xyz; vN=normalize(mat3(mm)*objectNormal);
  vec4 vp=viewMatrix*wp; vZ=-vp.z;
  gl_Position=projectionMatrix*vp;
  #ifdef CHAR
  vec4 pc=projectionMatrix*viewMatrix*vec4(uPivot,1.); vPv=pc.xy/pc.w*.5+.5;
  #endif
  /* bias in metres along the view ray: lets brows and lash lines read through the fringe, anime style */
  if(uZBias!=0.){ vec4 zb=projectionMatrix*vec4(vp.xyz*(1.-uZBias/max(length(vp.xyz),.05)),1.); gl_Position.z=zb.z/zb.w*gl_Position.w; }
}`;

const FRAG = /* glsl */ `
layout(location=0) out vec4 oC;
layout(location=1) out vec4 oI;
varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec3 vCol; varying vec3 vM; varying float vZ;
uniform vec3 uColor; uniform vec3 uShade; uniform float uHatch; uniform float uRim; uniform float uSpec; uniform float uEmis;
uniform float uSunAmt; uniform float uSil; uniform vec4 uFlash; uniform vec3 uRimCol; uniform float uOpacity;
uniform vec3 uSun; uniform vec3 uKey; uniform float uTime; uniform float uBoil; uniform vec2 uRes; uniform float uClean; uniform vec4 uTint;
uniform vec2 uUvS;
#ifdef CHAR
varying vec2 vPv;
#endif
#ifdef HAS_MAP
uniform sampler2D uMap;
#endif
#ifdef FLOOR
uniform sampler2D uRefl; uniform mat4 uReflM; uniform float uGloss; uniform vec4 uWash;
#endif
${GLSL_LIB}
${SHADOW}
void main(){
  vec3 N=normalize(gl_FrontFacing?vN:-vN);
  vec3 V=normalize(cameraPosition-vW);
  vec3 base=uColor*vCol; float ta=1.;
  #ifdef HAS_MAP
    vec4 t=texture(uMap,vUv*uUvS);
    #ifdef ALPHA_ONLY
      ta=t.a;
    #else
      base*=t.rgb; ta=t.a;
    #endif
  #endif
  #ifdef CUTOUT
    float aw=max(fwidth(ta),.001); ta=clamp((ta-.42)/aw+.5,0.,1.); if(ta<.02) discard;
  #endif
  vec3 col;
  #ifdef UNLIT
    col=base*uEmis; oI=vec4(N*.5+.5,0.);
  #elif defined(CHAR)
    /* ---- character: artist-owned key light, 2 tones, AO threshold, hatched terminator ---- */
    float ndl=dot(N,uKey)*.5+.5;
    float th=.5+(.5-vM.r);
    float d=ndl-th; float aa=fwidth(ndl)+.0035;
    float lit=smoothstep(-aa,aa,d);
    vec2 sp=(gl_FragCoord.xy-vPv*uRes)/uRes.y*1080.;
    float band=clamp(d/.13,0.,1.);
    float h=hatch(sp/7.5,2.25,(1.-band)*.62)*step(0.,d)*uHatch;
    lit*=1.-h;
    #ifdef FLATLIT
      lit=1.;
    #endif
    vec3 litT=mix(vec3(.90,.83,.92),vec3(1.07,1.0,.92),uSunAmt);
    vec3 shT=mix(vec3(.80,.74,.92),vec3(.95,.90,.98),uSunAmt);
    #ifdef HAIR
      float sg=clamp((ta-.35)/.65,0.,1.);
      base+=vec3(.42,.34,.52)*smoothstep(.45,.55,sg*(1.1-abs(dot(N,V)-.75)*1.4))*lit;
    #endif
    col=mix(base*uShade*shT,base*litT,lit);
    float fr=1.-max(dot(N,V),0.);
    float back=smoothstep(.05,.35,dot(N,normalize(vec3(-uSun.x*1.4,.35,-uSun.z))));
    float rim=smoothstep(.60,.64,fr+back*.10)*back*uRim*step(.12,vM.r);
    col=mix(col,uRimCol*mix(.80,1.25,uSunAmt),rim*mix(.45,.95,uSunAmt));
    vec3 hv=normalize(uKey+V); col+=uSpec*smoothstep(.93,.94,dot(N,hv))*lit*vec3(1.,.98,.9);
    col=mix(col,vec3(.055,.03,.075)+uRimCol*rim*1.35,uSil);
    col+=base*uEmis;
    oI=vec4(N*.5+.5,.5);
  #else
    /* ---- environment: sun patches from the shadow map, flat tone per facing, painted wash ---- */
    vec2 P=abs(N.y)>.6?vW.xz:(abs(N.x)>.6?vW.zy:vW.xy);
    base*=mix(1.,.965+.055*smoothstep(.42,.60,fbm(P*1.35+2.)),1.-.6*uClean);
    #ifdef FLOOR
      float gr=smoothstep(.47,.60,fbm(vW.xz*.75+3.));
      float wash=uWash.w<0.?0.:smoothstep(uWash.w,uWash.w-1.2,distance(vW.xz,uWash.xy));
      float dirt=(1.-uClean)*(1.-wash)*(1.-uGloss);
      base*=mix(vec3(1.),vec3(.80,.76,.74),gr*.62*dirt);
    #endif
    vec3 wob=vec3(vno(vW.xz*7.+vW.y*5.)-.5,0.,vno(vW.zx*7.+vW.y*5.+4.)-.5)*.035;
    vec3 q=vW+wob+N*.022;
    float sS=shTap(uShS,uShSM*vec4(q,1.),.0009);
    float sD=smoothstep(.3,.7,shTap(uShD,uShDM*vec4(q,1.),.0014));
    float fac=smoothstep(.03,.09,dot(N,-uSun));
    float sun=smoothstep(.32,.68,sS)*fac;
    float lit=sun*sD;
    vec3 amb=mix(vec3(.80,.66,.74),vec3(.88,.74,.78),smoothstep(.4,.8,N.y));
    amb=mix(amb,vec3(.44,.34,.52),smoothstep(-.4,-.8,N.y));
    amb*=1.-.13*smoothstep(.55,.9,N.x);
    amb*=mix(.80,1.,smoothstep(-.05,.6,vW.y+(1.-abs(N.y))*.0+abs(N.y)*2.));
    float gl=exp(-dot(vW.xz-vec2(-3.6,-3.2),vW.xz-vec2(-3.6,-3.2))/17.)+.75*exp(-dot(vW.xz-vec2(6.,-2.6),vW.xz-vec2(6.,-2.6))/9.);
    amb*=mix(vec3(1.),vec3(1.30,1.13,.94),min(gl,1.));
    amb*=1.+.10*uClean;
    float hs=hatch(P*30.,.72+step(.6,abs(N.y))*.35,.34);
    float ph=smoothstep(.50,.62,fbm(P*.8+11.3));
    amb*=1.-.085*hs*ph*uHatch;
    amb*=mix(vec3(.70,.66,.80)*(1.-.10*hs),vec3(1.),mix(sD,1.,.0));
    vec3 sunT=mix(vec3(1.24,1.05,.78),vec3(1.32,1.10,.79),smoothstep(.5,.9,N.y));
    col=base*mix(amb,sunT,lit);
    /* warm bleed on the edge of light patches, the painter's transition colour */
    float pen=(1.-abs(sS*2.-1.))*fac*sD; col=mix(col,base*vec3(1.22,.66,.46),pen*.6);
    vec3 rv=reflect(-V,N); float sp=smoothstep(.955,.965,dot(rv,normalize(vec3(-.42,.52,-.74))));
    col+=uSpec*sp*mix(vec3(.42,.36,.40),vec3(1.05,.95,.75),lit);
    col+=base*uEmis;
    #ifdef FLOOR
      if(uGloss>.001||wash>.001){
        float g=max(uGloss,wash);
        vec4 rp=uReflM*vec4(vW,1.); vec2 ru=rp.xy/rp.w; ru+=(vec2(vno(vW.xz*vec2(7.,2.)),vno(vW.zx*4.))-.5)*.006;
        vec3 R=texture(uRefl,ru).rgb; float fz=pow(1.-max(V.y,0.),2.2);
        col=mix(col*mix(1.,1.06,g),R*vec3(1.02,.99,.96),g*(.30+.55*fz));
        float st=smoothstep(.93,.97,sin((vW.x*.9-vW.z*.55)*2.1+vno(vW.xz*.6)*2.)); col+=vec3(.20,.16,.10)*st*g*.8;
      }
      if(uWash.w>0.){ float e=smoothstep(.16,.0,abs(distance(vW.xz,uWash.xy)+(vno(vW.xz*5.+uTime*2.)-.5)*.35-uWash.w)); col=mix(col,vec3(.93,.99,1.),e*step(uWash.w,24.)); }
    #endif
    oI=vec4(N*.5+.5,1.);
  #endif
  col=mix(col,col*uTint.rgb,uTint.a);
  col=mix(col,uFlash.rgb,uFlash.a);
  float al=uOpacity;
  #ifdef CUTOUT
    al*=ta;
  #endif
  oC=vec4(col,vZ);
  #ifdef BLENDED
    oC=vec4(col,al); oI=vec4(oI.rgb,0.);
  #endif
}`;

const OUTLINE_VERT = /* glsl */ `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
attribute vec3 _onrm;
#ifdef HAS_MASK
attribute vec3 _mask;
#endif
uniform float uWidth; uniform vec2 uRes; uniform float uLineScale; varying float vZ;
float hv(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  float m=1.;
  #ifdef HAS_MASK
  m=_mask.y;
  #endif
  vec3 objectNormal=_onrm;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
  mm=modelMatrix*instanceMatrix;
  #endif
  vec4 wp=mm*vec4(transformed,1.);
  vec4 vp=viewMatrix*wp; vZ=-vp.z;
  vec4 c=projectionMatrix*vp;
  vec3 n=normalize(mat3(viewMatrix)*(mat3(mm)*objectNormal));
  vec2 d=n.xy/max(length(n.xy),.32);
  /* stable on-screen weight: thickens up close, never vanishes far away, with a brushy wobble */
  float px=uWidth*uLineScale*m*clamp(5.2/max(vZ,.2),.52,1.55)*(.82+.36*sin(wp.x*19.+wp.y*23.+wp.z*17.)*.5+.18)*uRes.y/1080.;
  c.xy+=d*px*2./uRes*c.w;
  c.z+=.00010*c.w;
  gl_Position=c;
}`;

const OUTLINE_FRAG = /* glsl */ `
layout(location=0) out vec4 oC;
layout(location=1) out vec4 oI;
uniform vec3 uInk; varying float vZ;
void main(){ oC=vec4(uInk,vZ); oI=vec4(.5,.5,.5,0.); }`;

export interface ToonOpts {
  color?: THREE.ColorRepresentation;
  shade?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  uvScale?: [number, number];
  char?: boolean;
  hair?: boolean;
  mask?: boolean;
  vertexColors?: boolean;
  cutout?: boolean;
  alphaOnly?: boolean;
  flat?: boolean;
  unlit?: boolean;
  floor?: boolean;
  blended?: boolean;
  additive?: boolean;
  opacity?: number;
  emissive?: number;
  rim?: number;
  rimColor?: THREE.ColorRepresentation;
  spec?: number;
  hatch?: number;
  zBias?: number;
  side?: THREE.Side;
  shared?: Record<string, THREE.IUniform>;
}

export function makeToon(o: ToonOpts = {}): THREE.ShaderMaterial {
  const defines: Record<string, string> = {};
  if (o.map) defines.HAS_MAP = '';
  if (o.char) defines.CHAR = '';
  if (o.hair) defines.HAIR = '';
  if (o.mask) defines.HAS_MASK = '';
  if (o.cutout) defines.CUTOUT = '';
  if (o.alphaOnly) defines.ALPHA_ONLY = '';
  if (o.flat) defines.FLATLIT = '';
  if (o.unlit) defines.UNLIT = '';
  if (o.floor) defines.FLOOR = '';
  if (o.blended) defines.BLENDED = '';
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines,
    vertexShader: VERT,
    fragmentShader: FRAG,
    vertexColors: !!o.vertexColors,
    side: o.side ?? THREE.FrontSide,
    uniforms: {
      ...U,
      uColor: { value: new THREE.Color(o.color ?? '#ffffff') },
      uShade: { value: new THREE.Color(o.shade ?? '#a08fb8') },
      uMap: { value: o.map ?? null },
      uUvS: { value: new THREE.Vector2(...(o.uvScale ?? [1, 1])) },
      uHatch: { value: o.hatch ?? 1 },
      uRim: { value: o.rim ?? 1 },
      uRimCol: { value: new THREE.Color(o.rimColor ?? '#ffd58a') },
      uSpec: { value: o.spec ?? 0 },
      uEmis: { value: o.emissive ?? (o.unlit ? 1 : 0) },
      uOpacity: { value: o.opacity ?? 1 },
      uZBias: { value: o.zBias ?? 0 },
      uSunAmt: { value: 0 },
      uSil: { value: 0 },
      uFlash: { value: new THREE.Vector4(1, 1, 1, 0) },
      uPivot: { value: new THREE.Vector3() },
      ...(o.shared ?? {}),
    },
  });
  if (o.cutout && !o.blended) m.alphaToCoverage = false;
  if (o.blended) applyBlend(m, !!o.additive);
  return m;
}

/** VFX blending that leaves the depth stored in alpha (and the info target) untouched. */
export function applyBlend(m: THREE.Material, additive = false) {
  m.transparent = true;
  m.depthWrite = false;
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.SrcAlphaFactor;
  m.blendDst = additive ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.ZeroFactor;
  m.blendDstAlpha = THREE.OneFactor;
}

export function makeOutline(width = 2.6, mask = false, ink: THREE.ColorRepresentation = INK): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    defines: mask ? { HAS_MASK: '' } : {},
    vertexShader: OUTLINE_VERT,
    fragmentShader: OUTLINE_FRAG,
    side: THREE.BackSide,
    uniforms: { uRes: U.uRes, uLineScale: U.uLineScale, uWidth: { value: width }, uInk: { value: new THREE.Color(ink) } },
  });
}

/** Anime fringe shadow: the hair mesh again, nudged along the light, multiplied only where the face wrote stencil. */
export function makeHairShadow(): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { uCol: { value: new THREE.Color('#e3a08f') } },
    vertexShader: /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
void main(){
  vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 vp=viewMatrix*modelMatrix*vec4(transformed,1.);
  vp.xyz+=vec3(.0045,-.0125,.010);
  gl_Position=projectionMatrix*vp;
}`,
    fragmentShader: /* glsl */ `
layout(location=0) out vec4 oC; layout(location=1) out vec4 oI; uniform vec3 uCol;
void main(){ oC=vec4(uCol,1.); oI=vec4(1.); }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.EqualStencilFunc,
    stencilZPass: THREE.IncrementStencilOp,
  });
  return m;
}

const depthMat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
void main(){
  vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
  mm=modelMatrix*instanceMatrix;
  #endif
  gl_Position=projectionMatrix*viewMatrix*mm*vec4(transformed,1.);
}`,
  fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }',
});

/** Two crisp shadow maps: the flat (rendered once) and the actors (follows the hero). */
export class Shadows {
  private rtS = this.makeRT(3072);
  private rtD = this.makeRT(1536);
  private camS = new THREE.OrthographicCamera();
  private camD = new THREE.OrthographicCamera(-6.4, 6.4, 6.4, -6.4, 0.1, 40);
  staticDirty = true;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene) {
    U.uShS.value = this.rtS.depthTexture;
    U.uShD.value = this.rtD.depthTexture;
    const dir = U.uSun.value;
    const c = new THREE.Vector3(0, 1.4, 0);
    this.camS.position.copy(c).addScaledVector(dir, -22);
    this.camS.up.set(0, 1, 0);
    this.camS.lookAt(c);
    this.camS.updateMatrixWorld();
    const inv = this.camS.matrixWorldInverse;
    const b = new THREE.Box3();
    for (const x of [-9.2, 9.2]) for (const y of [-0.1, 3.3]) for (const z of [-5.4, 5.2]) b.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(inv));
    Object.assign(this.camS, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: Math.max(0.1, -b.max.z - 6), far: -b.min.z + 1 });
    this.camS.updateProjectionMatrix();
    this.camS.layers.set(LAYER.STATIC);
    this.camD.layers.set(LAYER.DYNAMIC);
  }

  private makeRT(s: number) {
    const depth = new THREE.DepthTexture(s, s, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    return new THREE.WebGLRenderTarget(s, s, { depthTexture: depth, generateMipmaps: false });
  }

  render(focus: THREE.Vector3) {
    const r = this.renderer;
    const prev = r.getRenderTarget();
    this.scene.overrideMaterial = depthMat;
    if (this.staticDirty) {
      this.staticDirty = false;
      r.setRenderTarget(this.rtS);
      r.clear();
      r.render(this.scene, this.camS);
      U.uShSM.value.multiplyMatrices(this.camS.projectionMatrix, this.camS.matrixWorldInverse);
    }
    const c = this.camD;
    // snap to texels so character shadows never shimmer
    const step = 12.8 / 1536;
    c.position.set(Math.round(focus.x / step) * step, 1, Math.round(focus.z / step) * step).addScaledVector(U.uSun.value, -16);
    c.lookAt(c.position.x + U.uSun.value.x, c.position.y + U.uSun.value.y, c.position.z + U.uSun.value.z);
    c.updateMatrixWorld();
    r.setRenderTarget(this.rtD);
    r.clear();
    r.render(this.scene, c);
    U.uShDM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    this.scene.overrideMaterial = null;
    r.setRenderTarget(prev);
  }
}

/* The sun only enters through known openings in the north wall, so "is this actor in the light"
   can be answered analytically – no flicker from thin window bars. */
export const OPENINGS: { x0: number; x1: number; y0: number; y1: number; on: () => boolean }[] = [];
export function sunAt(p: THREE.Vector3, y = 1.1): number {
  const d = U.uSun.value;
  const s = (p.z + 4.6) / d.z;
  const x = p.x - d.x * s;
  const yy = p.y + y - d.y * s;
  let a = 0;
  for (const o of OPENINGS) {
    if (!o.on()) continue;
    const e = Math.min((x - o.x0) / 0.35, (o.x1 - x) / 0.35, (yy - o.y0) / 0.4 + 0.6, (o.y1 - yy) / 0.4 + 0.5);
    a = Math.max(a, Math.min(1, Math.max(0, e)));
  }
  return a;
}
