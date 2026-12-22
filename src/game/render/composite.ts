/** Fullscreen GLSL: bloom chain + the one uber-pass that owns impact frames, speed lines, cut-ins and manga panels. */

export const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

export const DOWN_FRAG = /* glsl */ `
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst;
vec3 s(vec2 o){ vec3 c = texture2D(tSrc, vUv + o * uTexel).rgb; return uFirst > .5 ? min(max(c - .985, 0.) * 1.6, vec3(4.)) : c; }
void main(){
  vec3 c = s(vec2(0.)) * 4.;
  c += s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.));
  gl_FragColor = vec4(c / 8., 1.);
}`;

export const UP_FRAG = /* glsl */ `
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
void main(){
  vec3 c = vec3(0.); vec2 t = uTexel;
  c += texture2D(tSrc, vUv + vec2(-2., 0.) * t).rgb + texture2D(tSrc, vUv + vec2(2., 0.) * t).rgb;
  c += texture2D(tSrc, vUv + vec2(0., -2.) * t).rgb + texture2D(tSrc, vUv + vec2(0., 2.) * t).rgb;
  c += 2. * (texture2D(tSrc, vUv + vec2(-1., 1.) * t).rgb + texture2D(tSrc, vUv + vec2(1., 1.) * t).rgb
     + texture2D(tSrc, vUv + vec2(-1., -1.) * t).rgb + texture2D(tSrc, vUv + vec2(1., -1.) * t).rgb);
  gl_FragColor = vec4(c / 12., 1.);
}`;

export const COMPOSITE_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMain, tBloom, tPA, tPB, tPC;
uniform vec2 uRes, uC; uniform float uAspect, uTime;
uniform float uImpact, uSeed, uTh;
uniform vec4 uFlash;
uniform float uFade, uSpeed, uRadial, uAberr, uBars, uCut, uPanels, uBloom, uVig, uSat;
uniform vec3 uSpeedCol, uVigCol, uCutA, uCutB, uCutC, uBg;

float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }

/* wedge-shaped brush strokes converging on c. 1 = inside a stroke */
float burst(vec2 uv, vec2 c, float seed, float dens, float inner, float width){
  vec2 d = (uv - c) * vec2(uAspect, 1.);
  float r = length(d), a = atan(d.y, d.x) / 6.2831853 + .5;
  float k = a * dens, i = floor(k), f = abs(fract(k) - .5);
  float h = h11(i + seed * 17.3), h2 = h11(i * 1.73 + seed * 31.7 + 5.);
  float start = inner * (.5 + h * 1.15);
  float rough = (n2(vec2(r * 26., i * 3.1 + seed)) - .5) * .10;
  float w = width * (.18 + h2) * smoothstep(start, start + .62, r) + rough * step(start, r);
  float aa = dens / (6.2831853 * max(r, .02) * uRes.y) * 1.2;
  return (1. - smoothstep(w - aa, w + aa, f)) * step(start, r);
}

vec3 impactFrame(vec2 uv, vec4 src, float mode){
  float L = dot(src.rgb, vec3(.30, .59, .11));
  float s = max(burst(uv, uC, uSeed, 40., .36, .44), burst(uv, uC, uSeed + 3., 104., .24, .36));
  float inkCh = smoothstep(uTh - .02, uTh + .02, L);
  float scene = smoothstep(uTh - .15, uTh - .11, L);
  float v = mode < 2.5 ? mix(1. - s, inkCh, src.a) : mix(mix(scene, 1. - scene, s), inkCh, src.a);
  if (mod(mode, 2.) < .5) v = 1. - v;
  return mix(vec3(.040, .027, .063), vec3(1., .995, .97), v);
}

vec3 backdrop(vec2 uv, vec3 A, vec3 B, vec3 C, float style, float seed, vec2 c){
  if (style < 1.5) {                                   // focus lines
    vec3 col = mix(A, B, burst(uv, c, seed, 30., .30, .5));
    col = mix(col, C, burst(uv, c, seed + 7., 90., .52, .24));
    return col;
  } else if (style < 2.5) {                            // sideways speed streaks
    float y = uv.y * 46., i = floor(y), h = h11(i + 3.);
    float x = uv.x * uAspect + uTime * (5. + h * 9.);
    float n = n2(vec2(x * 1.1 + h * 40., i * 7.7));
    float w = smoothstep(.5, .0, abs(fract(y) - .5) - .18 * h);
    vec3 col = mix(A, B, step(.52, n) * step(.12, w));
    return mix(col, C, step(.80, n) * step(.4, w));
  }                                                    // halftone gradient
  vec2 g = vec2(uv.x * uAspect, uv.y) * 46.; g = mat2(.7071, -.7071, .7071, .7071) * g;
  float r = length(fract(g) - .5), k = clamp(.95 - uv.y * .95 + .12 * sin(uv.x * 5. + seed), 0., 1.);
  return mix(A, B, 1. - smoothstep(k * .72 - .04, k * .72 + .04, r));
}

vec4 sampleMain(vec2 uv){
  if (uRadial < .001 && uAberr < .001) return texture2D(tMain, uv);
  vec2 d = uv - uC; vec4 a = vec4(0.);
  if (uRadial > .001) { for (int i = 0; i < 8; i++) a += texture2D(tMain, uv - d * uRadial * (float(i) + h21(gl_FragCoord.xy)) / 8.); a /= 8.; }
  else a = texture2D(tMain, uv);
  if (uAberr > .001) { a.r = texture2D(tMain, uv - d * uAberr).r; a.b = texture2D(tMain, uv + d * uAberr).b; }
  return a;
}

void main(){
  vec2 uv = vUv;
  vec4 src = sampleMain(uv);
  vec3 bg = src.rgb;
  if (uCut > .5) src.rgb = mix(backdrop(uv, uCutA, uCutB, uCutC, uCut, uSeed, uC), src.rgb / max(src.a, .001), src.a);
  vec3 col = src.rgb;

  if (uPanels > 0.) {
    float y = uv.y - .5;
    float e1 = .345 + y * .17, e2 = .665 - y * .15;
    float t1 = clamp(uPanels, 0., 1.), t2 = clamp(uPanels - 1., 0., 1.), t3 = clamp(uPanels - 2., 0., 1.);
    float o1 = (1. - t1) * 1.15, o2 = (1. - t2) * 1.15, o3 = (1. - t3) * .5;
    vec2 p1 = uv + vec2(0., -o1), p2 = uv + vec2(0., o2), p3 = uv - vec2(o3, 0.);
    float in1 = step(uv.x, e1) * step(0., p1.y) * step(p1.y, 1.);
    float in2 = step(e1, uv.x) * step(uv.x, e2) * step(0., p2.y) * step(p2.y, 1.);
    float in3 = step(e2 + o3, uv.x);
    vec4 q;
    if (in1 > .5) { q = texture2D(tPA, vec2(p1.x - .172 + .5, p1.y)); col = mix(backdrop(p1, vec3(1., .80, .16), vec3(1., .93, .55), vec3(1.), 1., uSeed, vec2(.17, .5)), q.rgb / max(q.a, .001), q.a); }
    if (in2 > .5) { q = texture2D(tPB, vec2(p2.x - .505 + .5, p2.y)); col = mix(backdrop(p2, vec3(.93, .16, .30), vec3(.52, .04, .22), vec3(1., .62, .30), 1., uSeed + 5., vec2(.505, .5)), q.rgb / max(q.a, .001), q.a); }
    if (in3 > .5) { q = texture2D(tPC, vec2(p3.x - .835 + .5, p3.y)); col = mix(backdrop(p3, vec3(.10, .16, .38), vec3(.20, .55, .86), vec3(.8, .95, 1.), 3., uSeed + 9., vec2(.83, .5)), q.rgb / max(q.a, .001), q.a); }
    // gutters: white with ink borders, like a printed page
    float d1 = abs(uv.x - e1), d2 = abs(uv.x - (e2 + o3));
    float g1 = d1, g2 = t3 > 0. ? d2 : 9.;
    float g = min(g1, g2);
    if (t1 > 0. && g < .0105) col = g < .0062 ? vec3(1., .99, .95) : vec3(.04, .03, .07);
  }

  col += texture2D(tBloom, uv).rgb * uBloom;

  if (uSpeed > .001) {
    float s = max(burst(uv, uC, floor(uTime * 15.) * .37, 88., .62 - uSpeed * .20, .30), burst(uv, uC, floor(uTime * 15.) * .71 + 4., 170., .70 - uSpeed * .22, .30));
    col = mix(col, uSpeedCol, s * min(uSpeed * 1.25, 1.) * .92);
  }
  float g = dot(col, vec3(.3, .59, .11));
  col = mix(vec3(g), col, uSat);
  vec2 q = (uv - .5) * vec2(1., .92);
  float vg = smoothstep(.36, .82, length(q));
  col = mix(col, uVigCol, vg * uVig);
  if (uImpact > .5) col = impactFrame(uv, uPanels > 0. ? vec4(col, 1.) : src, uImpact);
  col = mix(col, uFlash.rgb, uFlash.a);
  col = mix(col, vec3(.030, .020, .050), uFade);
  float bar = uBars * .098;
  if (uv.y < bar || uv.y > 1. - bar) col = vec3(.022, .014, .036);
  gl_FragColor = vec4(col, 1.);
}`;
