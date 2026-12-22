import * as THREE from 'three';

// The whole pipeline is display-referred: a hex written here is the hex on screen (cel paint, not PBR).
THREE.ColorManagement.enabled = false;

/** Render layers. */
export const LAYER = { MAIN: 0, SHADOW: 1, CAST: 2, FX: 3 } as const;

/** Sun-lit openings: axis plane (0 = x plane, 1 = z plane), plane coordinate, then rect (u0,y0,u1,y1). */
export const WINDOWS = [
  { axis: 0, at: -7, rect: [-3.05, 0.12, 1.05, 2.42], cols: 4, rows: 1 },
  { axis: 1, at: -4.5, rect: [-6.1, 1.2, -3.5, 2.4], cols: 3, rows: 2 },
  { axis: 1, at: -4.5, rect: [4.0, 1.28, 5.8, 2.3], cols: 3, rows: 1 },
] as const;

/** Uniforms shared (by reference) by every toon material. */
export const shared = {
  uTime: { value: 0 },
  uRes: { value: new THREE.Vector2(1280, 720) },
  uShadowMap: { value: null as THREE.Texture | null },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowOn: { value: 0 },
  uEnvKey: { value: new THREE.Vector3(-0.78, 0.56, 0.35).normalize() },
  uSun: { value: new THREE.Vector3(-0.79, 0.53, -0.31).normalize() },
  uSunAmt: { value: 1 },
  uWinP: { value: WINDOWS.map((w) => new THREE.Vector4(w.axis, w.at, w.cols, w.rows)) },
  uWinR: { value: WINDOWS.map((w) => new THREE.Vector4(...w.rect)) },
  /** rgb tint + amount: lets an Ultimate drown the room in darkness while characters stay lit. */
  uMood: { value: new THREE.Vector4(1, 1, 1, 0) },
  uOutlineK: { value: 1 },
};

const VERT_COMMON = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 _hulln;
attribute vec4 _mask;
#ifdef T_VCOL
attribute vec3 _col;
#endif
vec4 toWorld(out vec3 wn, vec3 nIn){
  vec3 transformed = position;
  vec3 objectNormal = nIn;
  #ifdef USE_SKINNING
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
  #endif
  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
    mat3 im = mat3(instanceMatrix);
    objectNormal = im * (objectNormal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])));
  #endif
  wn = normalize(mat3(modelMatrix) * objectNormal);
  return modelMatrix * wp;
}`;

export const SHADOW_GLSL = /* glsl */ `
uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform float uShadowOn;
float castShadow(vec3 P, vec3 N){
  if (uShadowOn < .5) return 1.;
  vec4 q = uShadowMat * vec4(P + N * .035, 1.);
  vec3 s = q.xyz / q.w * .5 + .5;
  if (any(lessThan(s.xy, vec2(.002))) || any(greaterThan(s.xy, vec2(.998)))) return 1.;
  float z = s.z - .0012, a = 0.;
  vec2 tx = vec2(1. / 2048.), f = fract(s.xy * 2048. - .5), b = (floor(s.xy * 2048. - .5) + .5) * tx;
  vec4 d = vec4(texture2D(uShadowMap, b).r, texture2D(uShadowMap, b + vec2(tx.x, 0.)).r,
                texture2D(uShadowMap, b + vec2(0., tx.y)).r, texture2D(uShadowMap, b + tx).r);
  vec4 v = step(vec4(z), d);
  a = mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y);
  return smoothstep(.32, .68, a);
}`;

export const SUN_GLSL = /* glsl */ `
uniform vec4 uWinP[3]; uniform vec4 uWinR[3]; uniform vec3 uSun; uniform float uSunAmt; uniform float uTime;
/* Analytic window light: traces the point back to each window pane, so the light shapes stay razor sharp. */
float sunPatch(vec3 P){
  float s = 0.;
  for (int i = 0; i < 3; i++) {
    vec4 p = uWinP[i], r = uWinR[i];
    float ax = p.x;
    float den = ax < .5 ? uSun.x : uSun.z;
    float t = (p.y - (ax < .5 ? P.x : P.z)) / den;
    vec3 h = P + uSun * t;
    vec2 q = vec2(ax < .5 ? h.z : h.x, h.y);
    q.x += .035 * sin(q.y * 7. + uTime * .9) * smoothstep(.55, 0., min(q.x - r.x, r.z - q.x));
    vec2 aa = fwidth(q) * .9 + .012 + .018 * min(t, 4.);
    vec2 e = smoothstep(r.xy - aa, r.xy + aa, q) * (1. - smoothstep(r.zw - aa, r.zw + aa, q));
    vec2 cell = (q - r.xy) / (r.zw - r.xy) * p.zw;
    vec2 fr = abs(fract(cell) - .5) * (r.zw - r.xy) / p.zw;
    vec2 half_ = (r.zw - r.xy) / p.zw * .5 - .028;
    vec2 bar = 1. - smoothstep(half_ - aa, half_ + aa, fr);
    s = max(s, step(.0, t) * e.x * e.y * bar.x * bar.y);
  }
  return s * uSunAmt;
}`;

const FRAG = /* glsl */ `
#include <common>
varying vec3 vN; varying vec3 vW; varying vec4 vM; varying vec2 vUv2; varying vec3 vC;
uniform vec3 uBase, uShade, uDeep, uSpecCol, uRimCol, uKey, uRimDir, uEnvKey;
uniform float uSpec, uRim, uId, uSil, uFlash, uEmit, uAlpha; uniform vec3 uSilCol; uniform vec4 uMood;
#ifdef T_MAP
uniform sampler2D map; uniform vec2 uUvScale;
#endif
${SHADOW_GLSL}
${SUN_GLSL}
void main(){
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  vec3 base = uBase * vC;
  #ifdef T_MAP
    vec4 tx = texture2D(map, vUv2 * uUvScale);
    base *= tx.rgb;
  #endif
  #ifdef T_ENV
    vec3 K = uEnvKey;
  #else
    vec3 K = uKey;
  #endif
  // two shadow layers, both hard edged: threshold = painted vertex mask (GGXrd-style)
  float l = dot(N, K) * .5 + .5 + (vM.r - .5) * 1.25;
  if (!gl_FrontFacing) l = 0.;
  float aa = fwidth(l) * .8 + .0025;
  float lit = smoothstep(.5 - aa, .5 + aa, l);
  float deep = 1. - smoothstep(.235 - aa, .235 + aa, l);
  #ifdef T_ENV
    lit = min(lit, castShadow(vW, N));
  #endif
  vec3 c = mix(base * uShade, base, lit);
  c = mix(c, base * uDeep, deep);
  float sun = sunPatch(vW) * step(.12, dot(N, uSun)) ;
  #ifdef T_ENV
    c = mix(c, base * vec3(1.19, 1.12, .96) + vec3(.055, .031, .009), sun * (.55 + .45 * lit));
    float fall = distance(vW, vec3(-6.4, 1.4, -1.6));
    c *= mix(1.07, .86, smoothstep(1.5, 13.5, fall));
  #else
    c = mix(c, min(base * vec3(1.12, 1.05, .92) + .02, vec3(1.)), sun * .8);
  #endif
  if (uSpec > .5 && uSpec < 1.5) {           // rubber / plastic: one crisp paint highlight
    float s = dot(N, normalize(K + V));
    c = mix(c, uSpecCol, smoothstep(.955, .955 + fwidth(s) + .002, s) * lit);
  } else if (uSpec > 1.5) {                  // hair: painted angel ring following the head height
    float r = vM.b * 2.;
    float w = fwidth(r) + .002;
    float band = smoothstep(.80 - w, .80 + w, r) * (1. - smoothstep(.872 - w, .872 + w, r));
    band *= smoothstep(-.15, .25, dot(N, normalize(V + vec3(0., .25, 0.))));
    c = mix(c, uSpecCol, band * mix(.35, 1., lit));
  }
  if (uRim > 0.) {
    float f = 1. - max(dot(N, V), 0.);
    float r = smoothstep(.60, .60 + fwidth(f) * 1.5 + .01, f) * step(.12, dot(N, uRimDir));
    c = mix(c, min(base * .55 + uRimCol * .62, vec3(1.)), r * uRim * (1. - deep * .5));
  }
  c = mix(c, base, uEmit);
  #ifdef T_ENV
    c = mix(c, c * uMood.rgb, uMood.a);
  #endif
  c = mix(c, vec3(1.), uFlash);
  if (uSil > 0.) {
    float f = 1. - max(dot(N, V), 0.);
    float r = smoothstep(.70, .74, f) * step(-.1, dot(N, uRimDir));
    vec3 sc = mix(uSilCol, uRimCol, r);
    #ifdef T_MAP
      sc = mix(sc, tx.rgb * 1.2, step(tx.a, .5));   // alpha-keyed eye glow survives the silhouette
    #endif
    c = mix(c, sc, uSil);
  }
  gl_FragColor = vec4(c, uId * uAlpha);
}`;

export interface ToonOpts {
  color?: THREE.ColorRepresentation;
  shade?: THREE.ColorRepresentation;
  deep?: THREE.ColorRepresentation;
  spec?: 0 | 1 | 2;
  specCol?: THREE.ColorRepresentation;
  rim?: number;
  rimCol?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  uvScale?: [number, number];
  vcol?: boolean;
  env?: boolean;
  id?: number;
  emit?: number;
  side?: THREE.Side;
  /** uniforms shared per character (key light vector, silhouette, flash ...) */
  actor?: ActorUniforms;
}

export interface ActorUniforms {
  uKey: { value: THREE.Vector3 };
  uRimDir: { value: THREE.Vector3 };
  uSil: { value: number };
  uSilCol: { value: THREE.Color };
  uFlash: { value: number };
}

export function actorUniforms(): ActorUniforms {
  return {
    uKey: { value: new THREE.Vector3(-0.45, 0.55, 0.7).normalize() },
    uRimDir: { value: new THREE.Vector3(0.5, 0.35, -0.8).normalize() },
    uSil: { value: 0 },
    uSilCol: { value: new THREE.Color('#0D0A14') },
    uFlash: { value: 0 },
  };
}

const ratio = (a: THREE.Color, b: THREE.Color) =>
  new THREE.Color(a.r / Math.max(b.r, 0.02), a.g / Math.max(b.g, 0.02), a.b / Math.max(b.b, 0.02));

export function toon(o: ToonOpts = {}): THREE.ShaderMaterial {
  const base = new THREE.Color(o.color ?? '#ffffff');
  const env = !!o.env;
  const shade = o.shade ? ratio(new THREE.Color(o.shade), base) : new THREE.Color(...(env ? [0.77, 0.67, 0.74] : [0.72, 0.62, 0.78]) as [number, number, number]);
  const deep = o.deep ? ratio(new THREE.Color(o.deep), base) : new THREE.Color(...(env ? [0.58, 0.47, 0.6] : [0.5, 0.4, 0.58]) as [number, number, number]);
  const a = o.actor ?? actorUniforms();
  return new THREE.ShaderMaterial({
    defines: { ...(o.vcol ? { T_VCOL: 1 } : {}), ...(o.map ? { T_MAP: 1 } : {}), ...(env ? { T_ENV: 1 } : {}) },
    uniforms: {
      ...shared,
      ...a,
      uBase: { value: base },
      uShade: { value: shade },
      uDeep: { value: deep },
      uSpec: { value: o.spec ?? 0 },
      uSpecCol: { value: new THREE.Color(o.specCol ?? '#ffffff') },
      uRim: { value: o.rim ?? (env ? 0 : 1) },
      uRimCol: { value: new THREE.Color(o.rimCol ?? '#fff1d0') },
      uId: { value: o.id ?? (env ? 0 : 1) },
      uEmit: { value: o.emit ?? 0 },
      uAlpha: { value: 1 },
      map: { value: o.map ?? null },
      uUvScale: { value: new THREE.Vector2(...(o.uvScale ?? [1, 1])) },
    },
    vertexShader: `${VERT_COMMON}
varying vec3 vN; varying vec3 vW; varying vec4 vM; varying vec2 vUv2; varying vec3 vC;
void main(){
  vec3 wn; vec4 wp = toWorld(wn, normal);
  vN = wn; vW = wp.xyz; vM = _mask; vUv2 = uv; vC = vec3(1.);
  #ifdef T_VCOL
    vC = _col;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor.rgb;
  #endif
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
    fragmentShader: FRAG,
    side: o.side ?? THREE.DoubleSide,
  });
}

export interface InkOpts { width?: number; color?: THREE.ColorRepresentation; id?: number; actor?: ActorUniforms; push?: number }

/** Inverted hull: screen-space constant width, vertex-masked, depth-pushed over nose / eyelids. */
export function ink(o: InkOpts = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRes: shared.uRes,
      uOutlineK: shared.uOutlineK,
      uMood: shared.uMood,
      uWidth: { value: o.width ?? 3 },
      uInk: { value: new THREE.Color(o.color ?? '#0D0A14') },
      uId: { value: o.id ?? 1 },
      uPush: { value: o.push ?? 0.035 },
      uAlpha: { value: 1 },
    },
    vertexShader: `${VERT_COMMON}
uniform vec2 uRes; uniform float uWidth, uPush, uOutlineK;
void main(){
  vec3 wn; vec4 wp = toWorld(wn, _hulln);
  vec4 vp = viewMatrix * wp;
  vec3 vn = normalize(mat3(viewMatrix) * wn);
  vec4 clip = projectionMatrix * vp;
  // effective distance normalised to a 45deg lens keeps line weight stable through FOV punches
  float dist = max(clip.w * 2.414 / projectionMatrix[1][1], .05);
  float px = uWidth * clamp(pow(3. / dist, .52), .46, 1.5) * uRes.y / 1080. * uOutlineK;
  float len = length(vn.xy);
  vec2 dir = vn.xy / max(len, 1e-4) * smoothstep(.0, .22, len);
  vec4 back = projectionMatrix * vec4(vp.xyz + normalize(vp.xyz) * (.0015 + uPush * _mask.a), 1.);
  clip.z = back.z / back.w * clip.w;
  clip.xy += dir * px * _mask.g * 2. / uRes * clip.w;
  gl_Position = clip;
}`,
    fragmentShader: `uniform vec3 uInk; uniform float uId, uAlpha; uniform vec4 uMood;
void main(){ vec3 c = uInk; if (uId < .5) c = mix(c, c * uMood.rgb, uMood.a); gl_FragColor = vec4(c, uId * uAlpha); }`,
    side: THREE.BackSide,
  });
}

/** Depth-only material for the key-light shadow map (handles skinned + instanced meshes). */
export const shadowMaterial = new THREE.ShaderMaterial({
  vertexShader: `${VERT_COMMON}
void main(){ vec3 wn; gl_Position = projectionMatrix * viewMatrix * toWorld(wn, normal); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(1.); }`,
  side: THREE.DoubleSide,
  colorWrite: false,
});

/** Give runtime-built geometry the attributes the toon + hull shaders expect. */
export function prep(g: THREE.BufferGeometry, th = 0.5, width = 1): THREE.BufferGeometry {
  const p = g.attributes.position;
  const n = p.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  const nn = g.attributes.normal;
  if (!g.attributes._mask) {
    const m = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) m.set([th, width, 0, 0], i * 4);
    g.setAttribute('_mask', new THREE.BufferAttribute(m, 4));
  }
  if (!g.attributes._hulln) {
    const acc = new Map<string, THREE.Vector3>();
    const key = (i: number) => `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`;
    const seen = new Set<string>();
    for (let i = 0; i < n; i++) {
      const k = key(i);
      const nk = `${k}|${nn.getX(i).toFixed(2)},${nn.getY(i).toFixed(2)},${nn.getZ(i).toFixed(2)}`;
      if (seen.has(nk)) continue;
      seen.add(nk);
      const v = acc.get(k) ?? new THREE.Vector3();
      v.x += nn.getX(i); v.y += nn.getY(i); v.z += nn.getZ(i);
      acc.set(k, v);
    }
    const h = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) acc.get(key(i))!.clone().normalize().toArray(h, i * 3);
    g.setAttribute('_hulln', new THREE.BufferAttribute(h, 3));
  }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

/** Clone a mesh as its ink hull and attach it next to the original. */
export function addInk<T extends THREE.Mesh>(mesh: T, mat: THREE.ShaderMaterial): THREE.Mesh {
  let hull: THREE.Mesh;
  if ((mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) {
    const s = mesh as unknown as THREE.SkinnedMesh;
    const h = new THREE.SkinnedMesh(s.geometry, mat);
    h.bind(s.skeleton, s.bindMatrix);
    hull = h;
  } else if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh) {
    const s = mesh as unknown as THREE.InstancedMesh;
    const h = new THREE.InstancedMesh(s.geometry, mat, s.instanceMatrix.count);
    h.instanceMatrix = s.instanceMatrix;
    h.count = s.count;
    h.onBeforeRender = () => { h.count = s.count; };
    hull = h;
  } else hull = new THREE.Mesh(mesh.geometry, mat);
  hull.frustumCulled = mesh.frustumCulled;
  hull.layers.mask = mesh.layers.mask & ~(1 << LAYER.SHADOW);
  hull.userData.ink = true;
  if (mesh.parent) {
    hull.position.copy(mesh.position); hull.quaternion.copy(mesh.quaternion); hull.scale.copy(mesh.scale);
    mesh.parent.add(hull);
  } else mesh.add(hull);
  return hull;
}
