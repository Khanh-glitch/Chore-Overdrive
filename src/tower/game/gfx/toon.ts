import * as THREE from 'three';

/** Shared uniforms. Every material references the same objects, so one write updates the frame. */
export const G = {
  uTime: { value: 0 },
  uRes: { value: new THREE.Vector2(1280, 720) },
  /** Direction towards the low afternoon sun, behind the balcony. */
  uSun: { value: new THREE.Vector3(-0.38, 0.47, -0.8).normalize() },
  uShS: { value: null as THREE.Texture | null },
  uShD: { value: null as THREE.Texture | null },
  uShM: { value: new THREE.Matrix4() },
  uShT: { value: 1 / 2048 },
  uLit: { value: new THREE.Vector3(1.2, 1.06, 0.8) },
  uShd: { value: new THREE.Vector3(0.84, 0.72, 0.74) },
  uRimC: { value: new THREE.Vector3(1.0, 0.83, 0.52) },
  /** 1 = everything renders as ink line-art for impact frames. */
  uInk: { value: 0 },
  /** 1 = colour removed, line + shadow only. */
  uMono: { value: 0 },
  /** Darkens the set while characters keep their rim. */
  uDark: { value: 0 },
  uRefl: { value: null as THREE.Texture | null },
  uReflM: { value: new THREE.Matrix4() },
};

export const NOISE = /* glsl */ `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1.,0.,0.)),f.x),mix(h31(i+vec3(0.,1.,0.)),h31(i+vec3(1.,1.,0.)),f.x),f.y),
             mix(mix(h31(i+vec3(0.,0.,1.)),h31(i+vec3(1.,0.,1.)),f.x),mix(h31(i+vec3(0.,1.,1.)),h31(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
#ifndef VERT_STAGE
float aastep(float e,float x){float w=fwidth(x)*.75+1e-5;return smoothstep(e-w,e+w,x);}
#endif
`;
/** Same helpers for vertex shaders, minus anything that needs derivatives. */
export const NOISE_V = `#define VERT_STAGE
${NOISE}`;

const SHADOW = /* glsl */ `
uniform highp sampler2D uShS; uniform highp sampler2D uShD; uniform mat4 uShM; uniform float uShT;
vec2 shadows(vec3 w, vec3 n){
  vec4 q=uShM*vec4(w+n*.03,1.); vec3 p=q.xyz/q.w*.5+.5;
  if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return vec2(1.);
  vec2 s=vec2(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 o=p.xy+vec2(float(i),float(j))*uShT;
    s+=vec2(step(p.z-.0016,texture2D(uShS,o).r),step(p.z-.0016,texture2D(uShD,o).r));
  }
  return smoothstep(.25,.75,s/9.);
}`;

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aCol; attribute vec3 aShd; attribute vec4 aMsk; attribute vec3 aHull;
varying vec3 vCol; varying vec3 vShd; varying vec4 vMsk; varying vec3 vN; varying vec3 vG; varying vec3 vW; varying vec2 vUv;
#ifdef SWAY
uniform float uTime;
#endif
void main(){
  vec3 transformed=position; vec3 objectNormal=normal;
  #ifdef SWAY
  float sw=(1.-uv.y); transformed.z+=sin(uTime*1.7+position.x*2.2)*.10*sw*sw; transformed.x+=sin(uTime*1.1+position.x)*.05*sw*sw;
  #endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  vec4 W=M*vec4(transformed,1.);
  vec3 gn=aHull;
  #ifdef USE_SKINNING
  gn=mat3(skinMatrix)*gn;
  #endif
  vN=mat3(M)*objectNormal; vG=mat3(M)*gn; vW=W.xyz; vUv=uv; vCol=aCol; vShd=aShd; vMsk=aMsk;
  #ifdef USE_INSTANCING_COLOR
  vCol*=instanceColor; vShd*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*W;
}`;

/** Character shading: per-character light vector, 2-tone + deep shade, painted threshold bias. */
const FRAG_CHAR = /* glsl */ `
${NOISE}
uniform sampler2D map; uniform vec3 uL; uniform vec3 uSun; uniform vec3 uRimC; uniform float uRimK;
uniform float uInk,uMono,uDark,uFlash,uSat; uniform vec3 uAmb;
#ifdef FACE
uniform sampler2D uFace;
#endif
varying vec3 vCol; varying vec3 vShd; varying vec4 vMsk; varying vec3 vN; varying vec3 vG; varying vec3 vW; varying vec2 vUv;
void main(){
  vec3 N=normalize(vN), GN=normalize(vG+vN*.001); if(!gl_FrontFacing){ N=-N; GN=-GN; }
  vec3 V=normalize(cameraPosition-vW);
  #ifdef FACE
  vec3 tx=vec3(1.);
  #else
  vec3 tx=texture2D(map,vUv).rgb;
  #endif
  vec3 b=vCol*tx, s=vShd*tx;
  float nl=dot(N,uL), th=(.5-vMsk.x)*2., w=fwidth(nl)*.8+.004;
  if(uInk>.5) th+=.12;
  float k1=smoothstep(th-w,th+w,nl), k2=smoothstep(th-.55-w,th-.55+w,nl);
  if(uMono>.5){ b=vec3(1.); s=vec3(.66); }
  vec3 s2=s*vec3(.74,.64,.80);
  vec3 c=mix(mix(s2,s,k2),b,k1);
  float ndv=dot(N,V);
  #ifdef FACE
  vec4 f=texture2D(uFace,vUv); f.a*=vMsk.w;
  if(uMono>.5) f.rgb=vec3(dot(f.rgb,vec3(.3,.59,.11)));
  c=mix(c,f.rgb*mix(vec3(.80,.70,.84),vec3(1.),k1),f.a);
  #else
  if(vMsk.w>.5&&uMono<.5){ // hair: jagged highlight band
    float az=atan(N.x,N.z+.35);
    float z=abs(fract(az*2.6)-.5)*.17+abs(fract(az*6.1)-.5)*.05;
    float band=aastep(.40+z,N.y)*(1.-aastep(.60-z*.4,N.y))*step(.15,ndv);
    c=mix(c,c+vec3(.20,.17,.30),band*k1);
  }
  #endif
  float gv=max(dot(GN,V),0.); float rim=aastep(.66,1.-gv)*smoothstep(.10,.22,dot(GN,uSun))*uRimK;
  #ifndef FACE
  rim*=mix(1.,.62,step(.5,vMsk.w));
  #endif
  if(uInk>.5){
    c=vec3(k1);
    #ifdef FACE
    c=mix(c,vec3(step(.62,dot(f.rgb,vec3(.3,.59,.11)))),f.a);
    #endif
    c=max(c,vec3(step(.5,rim)));
  }else{
    if(uMono<.5) c=mix(c,mix(uRimC*(.78+.5*b),b*vec3(1.16,1.06,.86)+.06,smoothstep(.35,.95,dot(b,vec3(.33)))),rim*.94);
    c*=uAmb;
    c=mix(c,c*vec3(.20,.18,.34),uDark*(1.-rim*.9));
    c=mix(c,vec3(1.25,1.2,1.05),uFlash);
  }
  gl_FragColor=vec4(c,1.);
}`;

const FRAG_ENV = /* glsl */ `
${NOISE}${SHADOW}
uniform sampler2D map; uniform vec3 uSun,uLit,uShd; uniform float uInk,uMono,uDark,uTime,uKeep;
varying vec3 vCol; varying vec3 vShd; varying vec4 vMsk; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
#ifdef FLOOR
uniform sampler2D uRefl; uniform mat4 uReflM; uniform float uGloss,uDirt,uFront;
#endif
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  vec3 b=vCol*texture2D(map,vUv).rgb;
  if(uMono>.5) b=vec3(.92);
  vec2 sh=shadows(vW,N);
  float lit=smoothstep(.0,.05,dot(N,uSun))*sh.x*sh.y;
  float fm=dot(N,normalize(vec3(-.42,.78,.46)));
  float form=mix(.80,.91,aastep(.02,fm)); form=mix(form,1.03,aastep(.52,fm));
  vec3 shade=b*uShd*form*mix(.76,1.,sh.y);
  shade*=mix(.90,1.,smoothstep(0.,.9,vW.y+N.y*2.));
  vec3 c=mix(shade,b*uLit,lit);
  #ifdef FLOOR
  float clean=max(step(vW.x,uFront),1.-uDirt);
  float d=aastep(.52,vn2(vW.xz*1.15+3.)*.62+vn2(vW.xz*4.3)*.38)*.55+aastep(.60,vn2(vW.zx*2.1+9.)*.7+vn2(vW.xz*8.)*.3)*.45;
  c=mix(c,c*vec3(.80,.77,.70),d*(1.-clean));
  float gl=uGloss*step(vW.x,uFront+(1.-uDirt)*99.);
  if(gl>.01){
    vec4 q=uReflM*vec4(vW,1.);
    float pk=h21(vec2(floor(vW.z/.16),floor(vW.x/1.4)));
    q.x+=(pk-.5)*.012*q.w; q.y+=(vn2(vW.xz*vec2(9.,2.))-.5)*.010*q.w;
    vec3 r=texture2DProj(uRefl,q).rgb;
    float f=mix(.42,.86,pow(1.-abs(dot(normalize(cameraPosition-vW),N)),1.6));
    c=mix(c,r*vec3(.97,.90,.84)+c*.20,gl*f);
  }
  #endif
  if(uInk>.5) c=vec3(step(.5,lit));
  else if(uMono<.5) c=mix(c,c*vec3(.10,.09,.18),uDark*(1.-uKeep));
  gl_FragColor=vec4(c,1.);
}`;

const LINE_VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aHull; attribute vec4 aMsk; attribute vec3 aCol;
uniform vec2 uRes; uniform float uPx; uniform float uInk; uniform float uRef;
varying vec3 vC;
void main(){
  vec3 transformed=position; vec3 objectNormal=aHull;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  vC=aCol;
  vec4 mv=viewMatrix*(M*vec4(transformed,1.));
  vec3 n=normalize(mat3(viewMatrix)*(mat3(M)*objectNormal));
  float dist=max(.05,-mv.z);
  // px stays readable at any distance: thicker in close-ups, never hairline far away
  float px=uPx*aMsk.y*clamp(uRef/dist,.62,1.9)*(uRes.y/1080.)*(1.+uInk*.7);
  float unit=2.*dist/(projectionMatrix[1][1]*uRes.y);
  mv.xyz+=n*px*unit;
  mv.z-=aMsk.z;
  gl_Position=projectionMatrix*mv;
}`;

const LINE_FRAG = /* glsl */ `
uniform vec3 uLine; uniform float uMix,uInk,uInkW,uDark; varying vec3 vC;
void main(){
  vec3 c=mix(uLine,vC*vec3(.30,.20,.24),uMix);
  c=mix(c,vec3(uInkW),step(.5,uInk));
  c*=mix(1.,.35,uDark*uMix);
  gl_FragColor=vec4(c,1.);
}`;

export const INK = new THREE.Color(0x0d0a14);

export interface ToonOpt {
  map?: THREE.Texture | null;
  face?: THREE.Texture | null;
  rim?: number;
  light?: THREE.Vector3;
}

let whiteTex: THREE.DataTexture | null = null;
export const white = () => {
  if (!whiteTex) {
    whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    whiteTex.needsUpdate = true;
  }
  return whiteTex;
};

const { uTime, uSun, uShS, uShD, uShM, uShT, uLit, uShd, uRimC, uInk, uMono, uDark, uRefl, uReflM, uRes } = G;

export function charMat(o: ToonOpt & { sway?: boolean } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG_CHAR,
    defines: { ...(o.face !== undefined ? { FACE: 1 } : {}), ...(o.sway ? { SWAY: 1 } : {}) },
    side: THREE.DoubleSide,
    uniforms: {
      map: { value: o.map ?? white() },
      uFace: { value: o.face ?? null },
      uL: { value: o.light ?? new THREE.Vector3(-0.5, 0.55, 0.68).normalize() },
      uRimK: { value: o.rim ?? 1 },
      uFlash: { value: 0 },
      uAmb: { value: new THREE.Vector3(1, 1, 1) },
      uSun, uRimC, uInk, uMono, uDark, uTime,
    },
  });
}

export function envMat(map?: THREE.Texture | null, o: { floor?: boolean; side?: THREE.Side; keep?: number } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG_ENV,
    defines: o.floor ? { FLOOR: 1 } : {},
    side: o.side ?? THREE.FrontSide,
    uniforms: {
      map: { value: map ?? white() },
      uGloss: { value: 0 },
      uDirt: { value: 1 },
      uFront: { value: -99 },
      uKeep: { value: o.keep ?? 0 },
      uTime, uSun, uShS, uShD, uShM, uShT, uLit, uShd, uInk, uMono, uDark, uRefl, uReflM,
    },
  });
}

export function lineMat(o: { px?: number; col?: THREE.Color; mix?: number; inkWhite?: boolean; ref?: number } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    side: THREE.BackSide,
    uniforms: {
      uPx: { value: o.px ?? 2.6 },
      uRef: { value: o.ref ?? 6 },
      uLine: { value: o.col ?? INK },
      uMix: { value: o.mix ?? 0 },
      uInkW: { value: o.inkWhite ? 1 : 0 },
      uRes, uInk, uDark,
    },
  });
}

/** Mesh + inverted hull twin that shares geometry. */
export function toonMesh(geo: THREE.BufferGeometry, mat: THREE.Material, line?: THREE.Material | null) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat);
  g.add(m);
  if (line) g.add(new THREE.Mesh(geo, line));
  return g;
}

/** Flat unlit colour with optional texture, ignores lighting (screens, sky, glints). */
export function flatMat(o: { map?: THREE.Texture | null; col?: THREE.ColorRepresentation; k?: number; inkV?: number; transparent?: boolean; side?: THREE.Side; add?: boolean } = {}) {
  const c = new THREE.Color();
  c.setStyle(typeof o.col === 'string' ? o.col : `#${(typeof o.col === 'number' ? o.col : 0xffffff).toString(16).padStart(6, '0')}`, '');
  return new THREE.ShaderMaterial({
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent || !!o.add,
    depthWrite: !(o.transparent || o.add),
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { map: { value: o.map ?? white() }, uC: { value: new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(o.k ?? 1) }, uO: { value: 1 }, uInkV: { value: o.inkV ?? 1 }, uInk, uDark, uMono },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;}`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uC; uniform float uO,uInk,uInkV,uDark,uMono; varying vec2 vUv;
      void main(){vec4 t=texture2D(map,vUv); vec3 c=t.rgb*uC; c*=1.-uDark*.9; if(uInk>.5)c=vec3(uInkV); else if(uMono>.5)c=vec3(dot(c,vec3(.3,.59,.11)));
      gl_FragColor=vec4(c,t.a*uO);}`,
  });
}

/** Emissive vertex colours: neon, bulbs, screens. Anything above 1 feeds the bloom. */
export function glowMat(k = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uK: { value: k }, uInk, uMono },
    vertexShader: `attribute vec3 aCol; varying vec3 vC; void main(){ vC=aCol; vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p; }`,
    fragmentShader: `uniform float uK,uInk,uMono; varying vec3 vC; void main(){ vec3 c=vC*uK; if(uInk>.5) c=vec3(1.); else if(uMono>.5) c=vec3(dot(c,vec3(.3,.59,.11))); gl_FragColor=vec4(c,1.); }`,
  });
}

export const LAYER_STATIC = 1;
export const LAYER_DYN = 2;
export const caster = (o: THREE.Object3D, layer: number) => {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && (m.material as THREE.Material).side !== THREE.BackSide) c.layers.enable(layer);
  });
  return o;
};
