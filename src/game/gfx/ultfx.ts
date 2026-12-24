import * as THREE from 'three';
import { ease, lerp, rand, TAU } from '../core/math';
import { ball, box, build, cr, lathe, Part, tube, type V3 } from './geo';
import { atlas, sfxTexture, type SfxStyle } from './textures';
import { caster, charMat, G, LAYER_DYN, lineMat, NOISE, toonMesh } from './toon';

const bagParts = () => {
  const p: Part[] = [], K = 0x45425e, KS = 0x201d31;
  const b = lathe([[0, 0], [0.2, 0], [0.31, 0.06], [0.36, 0.2], [0.35, 0.36], [0.28, 0.5], [0.15, 0.6], [0.055, 0.65]], 40, 0);
  for (let i = 0; i < b.p.length; i += 3) { const a = Math.atan2(b.p[i + 2], b.p[i]), y = b.p[i + 1], k = 1 + 0.055 * Math.sin(a * 7 + y * 6) * Math.min(1, y * 5) + 0.035 * Math.sin(a * 13 - y * 9); b.p[i] *= k; b.p[i + 2] *= k; }
  p.push(b.smooth().folds(0.26, [15, 9, 15]).paint(K, KS));
  const t = lathe([[0.05, 0.65], [0.07, 0.7], [0.15, 0.81], [0.17, 0.86], [0.12, 0.8], [0.04, 0.68]], 30, 0);
  for (let i = 0; i < t.p.length; i += 3) { const a = Math.atan2(t.p[i + 2], t.p[i]), k = 1 + 0.2 * Math.sin(a * 6) * Math.max(0, (t.p[i + 1] - 0.66) * 6); t.p[i] *= k; t.p[i + 2] *= k; t.p[i + 1] += Math.sin(a * 5) * 0.03 * Math.max(0, (t.p[i + 1] - 0.66) * 6); }
  p.push(t.smooth().paint(K, KS));
  const R = 0xe8243a, RS = 0x8f1230;
  p.push(lathe([[0.05, 0.63], [0.075, 0.64], [0.075, 0.685], [0.05, 0.695]], 20, 0).paint(R, RS), ball(0.042, 0.04, 0.036, 14, 10).at(0, 0.665, 0.085).paint(R, RS));
  for (const s of [1, -1]) {
    p.push(tube([[s * 0.01, 0.665, 0.085], [s * 0.11, 0.76, 0.115], [s * 0.2, 0.73, 0.12], [s * 0.17, 0.63, 0.115], [s * 0.02, 0.655, 0.09]], [[0.02, 0.012], [0.042, 0.012], [0.052, 0.013], [0.04, 0.012], [0.018, 0.012]], { seg: 10, rings: 22, ref: [0, 0, 1] }).paint(R, RS));
    p.push(tube([[s * 0.01, 0.655, 0.09], [s * 0.07, 0.57, 0.17], [s * 0.115, 0.45, 0.245]], [[0.018, 0.007], [0.034, 0.007], [0.044, 0.006]], { seg: 8, rings: 8, ref: [0, 0.4, 1], b: 'flat' }).paint(R, RS));
  }
  return p;
};

const bucketParts = () => {
  const B = 0x2f86e0, L = 0xf4f7ff, p: Part[] = [];
  p.push(lathe([[0, 0], [0.17, 0], [0.205, 0.29], [0.225, 0.295], [0.225, 0.32], [0.19, 0.32], [0.165, 0.05], [0, 0.05]], 34).sc(1.36, 1, 1).paint(B));
  p.push(lathe([[0.1, 0.16], [0.135, 0.18], [0.15, 0.36], [0.162, 0.365], [0.162, 0.385], [0.14, 0.385], [0.09, 0.18], [0, 0.17]], 26).at(0.1, 0, 0).paint(L, 0x9fa8d6));
  p.push(box(0.12, 0.022, 0.15, 0.008).rot(0, 0, 14).at(-0.36, 0.06, 0).paint(0xffd426, 0xd0801a), box(0.14, 0.024, 0.05, 0.006).at(-0.28, 0.035, 0).paint(0x2a2433, 0x15101c));
  p.push(tube([[0, 0.3, 0.215], [0, 0.42, 0.24], [0, 0.44, 0.0], [0, 0.42, -0.24], [0, 0.3, -0.215]], [0.009, 0.009, 0.016, 0.009, 0.009], { seg: 8, rings: 22, ref: [1, 0, 0] }).rot(0, 0, 38).at(0.18, 0.04, 0).paint(0xd8dbe6, 0x8d86ab));
  return p;
};

/** Breaking wave cross-section: toe, concave face, curling lip, back slope. */
const WX = [1.3, 0.7, 0.26, 0.05, 0.08, 0.36, 0.8, 1.2, 1.42, 1.3, 0.92, 0.4, -0.2, -0.95, -1.9, -3.1, -5.2];
const WY = [0.02, 0.1, 0.42, 0.95, 1.5, 1.98, 2.2, 2.1, 1.8, 2.24, 2.46, 2.46, 2.2, 1.6, 1.0, 0.6, 0.4];

interface Stroke { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; t: number; d: number }
interface Big { m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; t: number; life: number; h: number; asp: number; x: number; y: number }

export class UltFx {
  core: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  bag: THREE.Group;
  bucket: THREE.Group;
  wave: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  flood: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  waveX = -9;
  waveH = 0;
  private vortex: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private strokes: Stroke[] = [];
  private si = 0;
  private bigs: Big[] = [];
  private NU = 44;
  private NV = 60;

  constructor(scene: THREE.Scene, private overlay: THREE.Scene) {
    const { uTime, uInk } = G;
    this.core = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({
      uniforms: { uTime, uInk },
      vertexShader: `varying vec3 vN,vW,vO; void main(){ vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${NOISE} uniform float uTime,uInk; varying vec3 vN,vW,vO; void main(){ float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))); float t=floor(uTime*18.)/18.;
        float n=vn3(vO*vec3(3.,7.,3.)+vec3(t*3.,-t*5.,0.)); vec3 c=vec3(.03,.02,.06); c=mix(c,vec3(.36,.16,.62),step(.60,f+n*.22)); c=mix(c,vec3(1.35,.92,.40),step(.80,f+n*.14)); c=mix(c,vec3(1.6,1.5,1.3),step(.91,f+n*.07));
        if(uInk>.5) c=vec3(step(.82,f+n*.1)); gl_FragColor=vec4(c,1.); }`,
    }));
    this.core.visible = false; scene.add(this.core);

    const base = new THREE.PlaneGeometry(1, 1, 48, 1), ig = new THREE.InstancedBufferGeometry(), N = 34, a = new Float32Array(N * 4);
    ig.index = base.index; ig.setAttribute('position', base.getAttribute('position')); ig.setAttribute('uv', base.getAttribute('uv'));
    for (let i = 0; i < N; i++) a.set([(i / N) * TAU + rand(-0.2, 0.2), rand(0.05, 2.7), rand(2.2, 5.2), Math.random()], i * 4);
    ig.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); ig.instanceCount = N;
    this.vortex = new THREE.Mesh(ig, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: uTime, uInk, uK: { value: 0 }, uR: { value: 0.3 }, uC: { value: new THREE.Vector3() } },
      vertexShader: `attribute vec4 aI; uniform vec3 uC; uniform float uT,uR; varying vec2 vU; varying float vS;
        vec3 P(float s){ float r=mix(aI.z,uR,pow(s,.7)), a=aI.x+s*s*5.4+uT*(1.6+aI.w); return vec3(uC.x+cos(a)*r,mix(aI.y,uC.y,smoothstep(0.,1.,s)),uC.z+sin(a)*r); }
        void main(){ vU=uv; vS=aI.w; vec3 p=P(uv.x), t=normalize(P(min(1.,uv.x+.02))-P(max(0.,uv.x-.02))+1e-5), d=normalize(cross(t,cameraPosition-p)); p+=d*(uv.y-.5)*2.*(.020+.055*fract(aI.w*7.3)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform float uT,uK,uInk; varying vec2 vU; varying float vS; void main(){ float f=fract(vU.x*1.4-uT*1.5+vS*5.)/.62; if(f>1.) discard; float w=sin(3.1416*pow(f,.6))*uK*smoothstep(0.,.12,vU.x)*smoothstep(1.,.9,vU.x), v=abs(vU.y-.5)*2.; if(v>w) discard;
        vec3 c=mix(vec3(1.2,1.12,.92),vec3(1.,.80,.42),step(.55,fract(vS*3.7))); if(v>w-.18) c=vec3(.05,.04,.08); if(uInk>.5) c=vec3(1.); gl_FragColor=vec4(c,.95); }`,
    }));
    this.vortex.frustumCulled = false; this.vortex.visible = false; this.vortex.renderOrder = 12; scene.add(this.vortex);

    const mat = charMat({ map: atlas() });
    this.bag = toonMesh(build(bagParts()), mat, lineMat({ px: 2.7 })); this.bucket = toonMesh(build(bucketParts()), mat, lineMat({ px: 2.4 }));
    for (const g of [this.bag, this.bucket]) { caster(g, LAYER_DYN); g.visible = false; scene.add(g); }

    /* wave */
    const wg = new THREE.BufferGeometry(), V = (this.NU + 1) * (this.NV + 1), uv = new Float32Array(V * 2), ix: number[] = [];
    for (let j = 0; j <= this.NU; j++) for (let i = 0; i <= this.NV; i++) { const k = j * (this.NV + 1) + i; uv[k * 2] = j / this.NU; uv[k * 2 + 1] = i / this.NV; if (j < this.NU && i < this.NV) ix.push(k, k + 1, k + this.NV + 2, k, k + this.NV + 2, k + this.NV + 1); }
    wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); wg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); wg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); wg.setIndex(ix);
    this.wave = new THREE.Mesh(wg, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uTime, uInk },
      vertexShader: `varying vec2 vU; varying vec3 vN,vW; void main(){ vU=uv; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${NOISE} uniform float uTime,uInk; varying vec2 vU; varying vec3 vN,vW;
      void main(){ float t=floor(uTime*16.)/16., v=vU.y, z=vW.z; vec3 ink=vec3(.05,.07,.16);
        float w=vn2(vec2(z*1.1,v*5.-t*1.2))*.8+vn2(vec2(z*3.,v*11.-t*2.6))*.35;
        float st=fract(z*1.55+w*1.15), wd=.34+.22*vn2(vec2(z*2.,v*4.-t*2.));       // rising bands, ukiyo-e style
        vec3 c=vec3(.10,.42,.70); c=mix(c,vec3(.17,.60,.86),step(wd,st)); c=mix(c,vec3(.52,.87,.97),step(.90,st));
        if(abs(st-wd)<.022) c=ink*1.6+vec3(0.,.10,.22);
        float back=step(.55,v); c=mix(c,mix(vec3(.17,.60,.86),vec3(.52,.87,.97),step(.62,w)),back);
        float n=vn2(vec2(z*3.4+t*.7,v*20.-t*3.))*.6+vn2(vec2(z*8.,v*44.-t*5.))*.4;
        float lip=1.-smoothstep(.0,.155,abs(v-.525)), toe=1.-smoothstep(.0,.13,v), f=max(lip*1.25,toe*1.2)+n*.55-.55;
        float fingers=step(.53,vn2(vec2(z*5.2,t*.8)))*smoothstep(.30,.50,v)*step(v,.5); f=max(f,fingers*(.32+n*.3));
        if(f>.24) c=vec3(1.04,1.05,1.07); if(f>.24&&n<.40) c=vec3(.76,.90,1.); if(f>.20&&f<=.24) c=ink;
        if(uInk>.5) c=vec3(step(.24,f)+step(.9,st)*(1.-back)); gl_FragColor=vec4(c,1.); }`,
    }));
    this.wave.frustumCulled = false; this.wave.visible = false; scene.add(this.wave);

    this.flood = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime, uInk, uO: { value: 0.86 } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${NOISE} uniform float uTime,uInk,uO; varying vec3 vW; void main(){ float t=floor(uTime*14.)/14.; vec2 p=vW.xz; float n=vn2(p*1.5+vec2(t*1.4,0.))+.5*vn2(p*3.2-vec2(t,t*.6)); float l=abs(fract(n*2.6)-.5);
        vec3 c=vec3(.20,.62,.88); c=mix(c,vec3(.50,.85,.97),step(.80,n)); if(l<.055) c=vec3(1.05); if(n>1.12) c=vec3(1.05); if(uInk>.5) c=vec3(step(l,.055)); gl_FragColor=vec4(c,uO); }`,
    }));
    this.flood.visible = false; this.flood.renderOrder = 4; scene.add(this.flood);

    /* screen-space blades */
    const pg = new THREE.PlaneGeometry(2, 2);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uS: { value: 0 } },
        vertexShader: `varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `${NOISE} uniform float uT,uS; varying vec2 vU; void main(){ float x=vU.x*.5+.5, h=clamp(uT/.22,0.,1.), th=pow(max(0.,sin(3.1416*clamp(x/max(h,.01),0.,1.))),.6)*(1.-smoothstep(.25,1.,uT)); if(x>h) discard;
          float n=vn2(vec2(x*26.+uS*9.,uS*4.)); float v=abs(vU.y); if(v>th*(.72+.28*n)) discard; vec3 c=v<th*.42?vec3(1.):v<th*.62?vec3(.62,.93,1.):vec3(.20,.62,.95); gl_FragColor=vec4(c,1.); }`,
      }));
      m.visible = false; m.frustumCulled = false; overlay.add(m); this.strokes.push({ m, t: 0, d: 1 });
    }
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: null } },
        vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform sampler2D map; varying vec2 vU; void main(){ vec4 t=texture2D(map,vU); if(t.a<.02) discard; gl_FragColor=t; }`,
      }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 10; overlay.add(m); this.bigs.push({ m, t: 0, life: 1, h: 1, asp: 1, x: 0, y: 0 });
    }
  }

  vortexAt(c: THREE.Vector3, k: number, r: number) { const v = this.vortex, u = v.material.uniforms; v.visible = k > 0.01; u.uC.value.copy(c); u.uK.value = k; u.uR.value = r; }

  stroke(i: number, n: number) {
    const s = this.strokes[this.si++ % this.strokes.length], asp = this.asp();
    s.t = 0; s.d = lerp(0.42, 0.26, i / n); s.m.visible = true; s.m.material.uniforms.uT.value = 0; s.m.material.uniforms.uS.value = Math.random() * 9;
    s.m.position.set(rand(-0.62, 0.62) * asp, rand(-0.6, 0.6), 0); s.m.rotation.z = rand(0, TAU); s.m.scale.set(rand(0.9, 1.7) * Math.min(1.4, asp), rand(0.012, 0.045), 1);
  }
  private asp() { return this.camAsp; }
  camAsp = 1.78;

  /** Full-screen lettering on the overlay plane. */
  big(s: string, h: number, life: number, x = 0, y = 0, o: SfxStyle = {}) {
    const b = this.bigs.find((q) => !q.m.visible) ?? this.bigs[0], e = sfxTexture(s, o);
    b.m.material.uniforms.map.value = e.tex; b.t = 0; b.life = life; b.asp = e.aspect; b.h = Math.min(h, (this.camAsp * 1.9) / e.aspect); b.x = x; b.y = y; b.m.visible = true;
  }

  private shapeWave(t: number) {
    const p = this.wave.geometry.getAttribute('position') as THREE.BufferAttribute, NV = this.NV + 1;
    for (let j = 0; j <= this.NU; j++) {
      const z = lerp(-3.95, 3.6, j / this.NU), h = this.waveH * (0.86 + 0.13 * Math.sin(z * 1.2 + t * 2.2) + 0.07 * Math.sin(z * 2.9 - t * 3.1)), dx = 0.32 * Math.sin(z * 0.85 + t * 1.4) + 0.1 * Math.sin(z * 3.1 + t * 4);
      for (let i = 0; i <= this.NV; i++) {
        const v = i / this.NV, lip = Math.exp(-(((v - 0.52) / 0.07) ** 2));
        p.setXYZ(j * NV + i, this.waveX + dx + cr(WX, v) * (0.35 + 0.65 * this.waveH) + lip * 0.12 * Math.sin(z * 7 + t * 9), Math.max(0.015, cr(WY, v) * h + lip * 0.07 * Math.sin(z * 5.2 - t * 7)), z);
      }
    }
    p.needsUpdate = true;
  }
  /** Crest position for the surfer and the foam emitters. */
  crest(z: number, t: number): V3 { return [this.waveX + 0.32 * Math.sin(z * 0.85 + t * 1.4) + 0.62, 2.44 * this.waveH * (0.86 + 0.13 * Math.sin(z * 1.2 + t * 2.2)), z]; }

  reset() {
    this.core.visible = this.bucket.visible = this.wave.visible = this.flood.visible = this.vortex.visible = false;
    for (const s of this.strokes) s.m.visible = false; for (const b of this.bigs) b.m.visible = false;
  }
  update(dt: number) {
    const t = G.uTime.value;
    if (this.wave.visible) this.shapeWave(t);
    if (this.flood.visible) { const x1 = Math.min(6.4, this.waveX - 0.6), w = Math.max(0.01, x1 + 6); this.flood.scale.set(w, 1, 7.6); this.flood.position.x = -6 + w / 2; this.flood.position.z = -0.2; }
    for (const s of this.strokes) if (s.m.visible) { s.t += dt; s.m.material.uniforms.uT.value = Math.min(1, s.t / s.d); if (s.t >= s.d) s.m.visible = false; }
    for (const b of this.bigs) if (b.m.visible) {
      b.t += dt; const u = b.t / b.life; if (u >= 1) { b.m.visible = false; continue; }
      const k = u < 0.14 ? lerp(1.9, 0.95, ease.out3(u / 0.14)) : 1 + u * 0.05, q = u > 0.88 ? 1 - (u - 0.88) / 0.12 : 1;
      b.m.scale.set(b.h * b.asp * k, b.h * k * q, 1); b.m.position.set(b.x * this.camAsp, b.y, 1);
    }
    this.overlay.visible = this.strokes.some((s) => s.m.visible) || this.bigs.some((b) => b.m.visible);
  }
}
