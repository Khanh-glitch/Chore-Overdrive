/**
 * Frame composition: inner ink lines (normal discontinuity), bloom, depth of field,
 * focus lines, radial blur, letterbox, manga split-panels and the Impact Frame
 * (hard Threshold + Invert, held for whole anime frames of 1/24 s).
 */
import * as THREE from 'three';
import { GLSL_LIB, INK, U } from './toon';

const QUAD_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

const COMPOSITE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uC,uI,uB1,uB2,uB3,uP0,uP1,uP2;
uniform vec2 uRes,uFocus,uDof; uniform float uTime,uBoil,uInk,uImpact,uThr,uSpeed,uSpeedR,uRB,uCA,uVig,uLetter,uGray,uPanels,uPanelIn,uGrade,uDanger,uBloom,uCut,uDark;
uniform vec4 uFade, uMood; uniform vec3 uSpeedCol; uniform vec3 uAccent;
${GLSL_LIB}
const vec3 INK=vec3(.051,.039,.078); const vec3 PAPER=vec3(.995,.975,.93);
float lum(vec3 c){ return dot(c,vec3(.32,.52,.16)); }
float inkAt(vec2 uv,float w){
  vec2 px=w/uRes; vec2 q=uv*uRes/uRes.y;
  uv+=(vec2(vno(q*46.+uBoil*3.1),vno(q*46.+9.-uBoil*2.3))-.5)*px*1.7;
  vec4 c=texture2D(uI,uv); if(c.a<.92) return 0.;
  float e=0.; vec3 n=c.rgb*2.-1.;
  vec4 a=texture2D(uI,uv+vec2(px.x,0.)); if(a.a>.92) e=max(e,1.-dot(n,a.rgb*2.-1.));
  a=texture2D(uI,uv+vec2(0.,px.y)); if(a.a>.92) e=max(e,1.-dot(n,a.rgb*2.-1.));
  a=texture2D(uI,uv+px*.7); if(a.a>.92) e=max(e,1.-dot(n,a.rgb*2.-1.));
  return smoothstep(.28,.55,e);
}
vec3 scene(vec2 uv){
  vec3 c;
  if(uCA>.0001){ vec2 d=(uv-.5)*uCA; c=vec3(texture2D(uC,uv+d).r,texture2D(uC,uv).g,texture2D(uC,uv-d).b); }
  else c=texture2D(uC,uv).rgb;
  if(uRB>.001){ vec2 d=(uFocus-uv)*uRB*.085; float j=.5+h21(uv*uRes)*.5; for(int i=1;i<7;i++) c+=texture2D(uC,uv+d*(float(i)-1.+j)).rgb; c/=7.; }
  if(uDof.y>.001){ float z=texture2D(uC,uv).a; float k=clamp(abs(z-uDof.x)/uDof.x*1.5-.22,0.,1.)*uDof.y; c=mix(c,texture2D(uB1,uv).rgb*.5+texture2D(uB2,uv).rgb*.5,k); }
  return c;
}
/* slanted manga panels; each panel is its own camera */
vec4 panels(vec2 uv){
  float asp=uRes.x/uRes.y; float k=(uv.y-.5)*.16; float x=uv.x+k; vec4 o=vec4(INK,1.); float g=.006;
  float a=smoothstep(0.,1.,clamp(uPanelIn*3.,0.,1.)),b=smoothstep(0.,1.,clamp(uPanelIn*3.-1.,0.,1.)),c=smoothstep(0.,1.,clamp(uPanelIn*3.-2.,0.,1.));
  float s1=.335,s2=.66; float y=uv.y;
  if(x<s1-g){ if(1.-y<a) o=vec4(texture2D(uP0,vec2((x-k)/s1*.92+.04,y)).rgb,0.); }
  else if(x>s1+g&&x<s2-g){ if(y<b) o=vec4(texture2D(uP1,vec2((x-k-s1)/(s2-s1)*.92+.04,y)).rgb,0.); }
  else if(x>s2+g){ if(1.-y<c) o=vec4(texture2D(uP2,vec2((x-k-s2)/(1.-s2)*.92+.04,y)).rgb,0.); }
  if(uv.y<.03||uv.y>.97) o=vec4(INK,1.);
  return o;
}
void main(){
  vec2 uv=vUv; float asp=uRes.x/uRes.y; vec3 col;
  vec2 q=(uv-uFocus)*vec2(asp,1.); float ang=atan(q.y,q.x),r=length(q);
  if(uPanels>.5){
    vec4 p=panels(uv); col=p.rgb; float L=lum(col);
    vec2 hp=mat2(.866,-.5,.5,.866)*uv*uRes/uRes.y*150.; float dots=smoothstep(.34,.30,length(fract(hp)-.5)-(.45-L)*.35);
    col=mix(col,col*vec3(.72,.62,.80),dots*(1.-p.a)*smoothstep(.62,.25,L)*.7);
  } else {
    col=scene(uv);
    float ln=inkAt(uv,1.35*uRes.y/1080.)*uInk;
    col=mix(col,mix(INK,col*.30,.30),ln*.82);
    col+=(texture2D(uB1,uv).rgb*.0+max(texture2D(uB2,uv).rgb-.86,0.)*.75+max(texture2D(uB3,uv).rgb-.80,0.)*.85)*uBloom;
  }
  /* focus lines */
  if(uSpeed>.001){
    float st=floor(uTime*14.); float n=vno(vec2(ang*41.+st*7.3,st*1.7)); float n2=vno(vec2(ang*120.-st*3.1,2.));
    float w=smoothstep(.52,.80,n*.72+n2*.36); float m=w*smoothstep(uSpeedR,uSpeedR+.42,r+(n-.5)*.35); col=mix(col,uSpeedCol,clamp(m*uSpeed,0.,1.));
  }
  /* golden-hour grade: warm lights, violet shadows, gentle contrast */
  float L=lum(col); vec3 g=mix(col*vec3(.93,.90,1.06),col*vec3(1.04,1.0,.95),smoothstep(.12,.7,L)); g=mix(vec3(lum(g)),g,1.03); g=mix(g,g*g*(3.-2.*min(g,1.)),.22); col=mix(col,g,uGrade);
  col=mix(col,col*vec3(1.12,.70,.66),uDanger*smoothstep(.35,1.15,length((uv-.5)*vec2(1.25,1.1))*1.5));
  col*=1.-uVig*smoothstep(.42,1.02,length((uv-.5)*vec2(1.,.92))*1.32);
  if(uMood.a>.001){ float Y=lum(col); vec3 m=mix(vec3(Y),col,.62)*uMood.rgb; m=mix(m,col*mix(vec3(1.),uMood.rgb,.35),smoothstep(.62,1.05,Y)); col=mix(col,m,uMood.a); }
  /* Donor (1)'s screen-space torch, static grain and no strobe. */
  if(uDark>.001){ float tr=length((uv-uFocus)*vec2(asp,1.)); float lit=1.-smoothstep(.12,.45,tr+(vno(uv*24.)-.5)*.018);
    vec3 night=mix(vec3(.055,.051,.14),vec3(.29,.32,.57),lum(col))*.75; col=mix(col,mix(night,col*vec3(1.10,1.04,.91),lit),uDark); }
  /* black screen opened by foam cuts; the hero survives only as a contour */
  if(uCut>.001){
    vec4 inf=texture2D(uI,uv); float isC=step(.3,inf.a)*step(inf.a,.7); vec2 px=1.5/uRes; float l0=lum(texture2D(uC,uv).rgb),l1=lum(texture2D(uC,uv+vec2(px.x*2.,0.)).rgb),l2=lum(texture2D(uC,uv+vec2(0.,px.y*2.)).rgb);
    float e=smoothstep(.06,.16,abs(l0-l1)+abs(l0-l2)); vec3 k=INK*.55+vec3(.02,.05,.08)*isC; k=mix(k,vec3(.55,.92,1.),e*isC*.9); vec2 P=uv*vec2(asp,1.);
    for(int i=0;i<14;i++){ float f=float(i); float age=uCut*14.-f; if(age<0.) break; float a=h21(vec2(f*1.7,3.1))*3.1416; vec2 c=(vec2(h21(vec2(f,1.7)),h21(vec2(f*2.3,8.3)))*.62+.19)*vec2(asp,1.); vec2 p=P-c; vec2 d=vec2(cos(a),sin(a)); float al=dot(p,d),of=abs(dot(p,vec2(-d.y,d.x)));
      float L=mix(.25,1.5,clamp(age*2.2,0.,1.)); float w=.021*max(0.,1.-abs(al)/L)*mix(1.,.30,clamp(age*.32,0.,1.)); float m=smoothstep(w+.0025,w-.0015,of)*step(abs(al),L); k=mix(k,mix(vec3(.50,.90,1.),vec3(1.),smoothstep(w*.8,w*.35,of)),m);
      float fo=step(.74,vno(vec2(al*34.,of*60.+f*9.)))*smoothstep(.075,.0,of-w)*step(abs(al),L*.92)*clamp(2.4-age,0.,1.); k=mix(k,vec3(.92,.99,1.),fo); }
    col=k;
  }
  /* ------- IMPACT FRAME ------- */
  if(uImpact>.5){
    vec2 px=1.6/uRes; vec4 inf=texture2D(uI,uv); float isC=step(.3,inf.a)*step(inf.a,.7);
    vec2 cu=uv+(vec2(vno(uv*uRes*.05+uBoil),vno(uv*uRes*.05+5.+uBoil))-.5)*px*3.;
    float l0=lum(texture2D(uC,cu).rgb), l1=lum(texture2D(uC,cu+vec2(px.x*2.,0.)).rgb), l2=lum(texture2D(uC,cu+vec2(0.,px.y*2.)).rgb);
    float edge=smoothstep(.10,.22,abs(l0-l1)+abs(l0-l2));
    float char_=fbm(uv*uRes/7.+uBoil*17.); float streak=vno(vec2(ang*30.+uBoil*9.,uBoil*5.))*.62+vno(vec2(ang*96.,r*2.+uBoil))*.38;
    float rays=smoothstep(.02,-.02,.60-(streak+(r-.34)*.55)+(char_-.5)*.10);
    float bg=1.-rays; float fig=smoothstep(uThr+.05,uThr-.05,l0+(char_-.5)*.11);
    float bw=mix(bg*(1.-edge*.9),1.-fig,isC); if(isC>.5) bw=max(bw*(1.-edge),0.);
    float scr=smoothstep(.70,.74,vno(vec2(dot(uv*uRes,vec2(.7,.7))*.012,dot(uv*uRes,vec2(-.7,.7))*.22)+uBoil*3.)); bw=mix(bw,1.-bw,scr*.35*(1.-isC));
    bool inv=uImpact>1.5&&uImpact<2.5||uImpact>3.5; if(inv) bw=1.-bw;
    vec3 ink=INK,pap=PAPER; if(uImpact>2.5) pap=uAccent;
    col=mix(ink,pap,clamp(bw,0.,1.));
  }
  col+=(h21(uv*uRes+fract(uTime)*61.)-.5)*.018;
  col=mix(col,vec3(lum(col)),uGray);
  col=mix(col,uFade.rgb,uFade.a);
  if(uv.y<uLetter||uv.y>1.-uLetter) col=INK*.6;
  gl_FragColor=vec4(col,1.);
}`;

const DOWN = /* glsl */ `
varying vec2 vUv; uniform sampler2D uT; uniform vec2 uPx;
void main(){ vec3 c=texture2D(uT,vUv).rgb*.25; 
 c+=(texture2D(uT,vUv+uPx*vec2(1.,1.)).rgb+texture2D(uT,vUv+uPx*vec2(-1.,1.)).rgb+texture2D(uT,vUv+uPx*vec2(1.,-1.)).rgb+texture2D(uT,vUv+uPx*vec2(-1.,-1.)).rgb)*.125;
 c+=(texture2D(uT,vUv+uPx*vec2(1.8,0.)).rgb+texture2D(uT,vUv+uPx*vec2(-1.8,0.)).rgb+texture2D(uT,vUv+uPx*vec2(0.,-1.8)).rgb+texture2D(uT,vUv+uPx*vec2(0.,1.8)).rgb)*.0625;
 gl_FragColor=vec4(min(c,vec3(4.)),1.); }`;

export interface ImpactStep { mode: 1 | 2 | 3 | 4; frames: number }

export class Post {
  rt!: THREE.WebGLRenderTarget;
  panelRT: THREE.WebGLRenderTarget[] = [];
  private mips: THREE.WebGLRenderTarget[] = [];
  private quad: THREE.Mesh;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private down: THREE.ShaderMaterial;
  comp: THREE.ShaderMaterial;
  private queue: ImpactStep[] = [];
  private stepT = 0;
  samples = 4;

  constructor(private renderer: THREE.WebGLRenderer) {
    const v = (value: unknown) => ({ value });
    this.comp = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT, fragmentShader: COMPOSITE, depthTest: false, depthWrite: false,
      uniforms: {
        uC: v(null), uI: v(null), uB1: v(null), uB2: v(null), uB3: v(null), uP0: v(null), uP1: v(null), uP2: v(null),
        uRes: v(new THREE.Vector2()), uTime: U.uTime, uBoil: U.uBoil, uFocus: v(new THREE.Vector2(0.5, 0.5)), uDof: v(new THREE.Vector2(6, 0)),
        uInk: v(1), uImpact: v(0), uThr: v(0.5), uSpeed: v(0), uSpeedR: v(0.42), uSpeedCol: v(new THREE.Color('#ffffff')), uRB: v(0), uCA: v(0), uVig: v(0.34),
        uLetter: v(0), uGray: v(0), uPanels: v(0), uPanelIn: v(1), uGrade: v(1), uDanger: v(0), uDark: v(0), uMood: v(new THREE.Vector4(1,1,1,0)), uCut: v(0), uFade: v(new THREE.Vector4(0.05, 0.04, 0.08, 0)), uAccent: v(new THREE.Color('#ff2a1f')), uBloom: v(1),
      },
    });
    this.down = new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: DOWN, depthTest: false, depthWrite: false, uniforms: { uT: v(null), uPx: v(new THREE.Vector2()) } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  get u() { return this.comp.uniforms; }

  private mrt(w: number, h: number, samples: number) {
    const rt = new THREE.WebGLRenderTarget(w, h, { count: 2, samples, type: THREE.HalfFloatType, stencilBuffer: true, depthBuffer: true, generateMipmaps: false });
    rt.textures[1].type = THREE.UnsignedByteType;
    for (const t of rt.textures) { t.minFilter = t.magFilter = THREE.LinearFilter; }
    return rt;
  }

  resize(w: number, h: number) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    this.rt?.dispose();
    this.mips.forEach((m) => m.dispose());
    this.rt = this.mrt(w, h, this.samples);
    this.mips = [4, 8, 20].map((k) => new THREE.WebGLRenderTarget(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)), { type: THREE.HalfFloatType, depthBuffer: false }));
    this.u.uC.value = this.rt.textures[0];
    this.u.uI.value = this.rt.textures[1];
    this.mips.forEach((m, i) => (this.u['uB' + (i + 1)].value = m.texture));
    this.u.uRes.value.set(w, h);
    U.uRes.value.set(w, h);
  }

  ensurePanels() {
    if (this.panelRT.length) return;
    const { x, y } = this.u.uRes.value as THREE.Vector2;
    for (let i = 0; i < 3; i++) { const rt = this.mrt(Math.round(x * 0.4), Math.round(y), 4); this.panelRT.push(rt); this.u['uP' + i].value = rt.textures[0]; }
  }
  freePanels() { this.panelRT.forEach((r) => r.dispose()); this.panelRT = []; }

  /** queue impact frames; one unit = one anime frame (1/24 s) */
  impact(steps: ImpactStep[], thr = 0.5) { this.queue = steps.map((s) => ({ ...s })); this.stepT = 0; this.u.uThr.value = thr; }
  get impacting() { return this.queue.length > 0; }

  update(rawDt: number) {
    if (!this.queue.length) { this.u.uImpact.value = 0; return; }
    this.u.uImpact.value = this.queue[0].mode;
    this.stepT += rawDt;
    if (this.stepT >= this.queue[0].frames / 24) { this.stepT = 0; this.queue.shift(); this.u.uImpact.value = this.queue.length ? this.queue[0].mode : 0; }
  }

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  present() {
    let src: THREE.Texture = this.rt.textures[0], sw = this.rt.width, sh = this.rt.height;
    if (!this.u.uPanels.value) for (const m of this.mips) {
      this.down.uniforms.uT.value = src;
      (this.down.uniforms.uPx.value as THREE.Vector2).set(1.6 / m.width, 1.6 / m.height).multiplyScalar(sw / m.width > 2.4 ? 0.62 : 0.8);
      this.pass(this.down, m);
      src = m.texture; sw = m.width; sh = m.height;
    }
    void sh;
    this.pass(this.comp, null);
  }
}

export const PAPER = '#FFF6E3';
export { INK };
