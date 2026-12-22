import * as THREE from 'three';
import { LAYER, shared } from '../render/toon';

const PROFILE: [number, number][] = [
  [-7.2, 0.0], [-5.2, 0.16], [-3.6, 0.36], [-2.3, 0.6], [-1.2, 0.83], [-0.3, 0.97], [0.4, 1.0], [0.92, 0.9], [1.22, 0.72], [1.28, 0.55],
  [1.08, 0.62], [0.72, 0.7], [0.36, 0.62], [0.14, 0.44], [0.12, 0.24], [0.34, 0.08], [0.9, 0.0],
];
const W = 10.4;

/** Cel-shaded tsunami: a curling profile swept across the room, painted in four flat blues with drawn flow lines and claw foam. */
export class Wave {
  mesh: THREE.Mesh;
  u = { uTime: shared.uTime, uH: { value: 0 }, uX: { value: -12 }, uCurl: { value: 1 }, uK: { value: new THREE.Vector3(0.35, 0.75, 0.55).normalize() } };

  constructor() {
    const S = 64, Z = 72, k = PROFILE.length;
    const P: number[] = [], A: number[] = [], N: number[] = [], I: number[] = [];
    const at = (t: number) => {
      const f = t * (k - 1), i = Math.min(Math.floor(f), k - 2), q = f - i;
      const g = (j: number) => PROFILE[Math.max(0, Math.min(k - 1, j))];
      const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q + (3 * b - a - 3 * c + d) * q ** 3);
      return [0, 1].map((n) => cr(g(i - 1)[n], g(i)[n], g(i + 1)[n], g(i + 2)[n]));
    };
    for (let s = 0; s <= S; s++) {
      const t = s / S, p = at(t), a = at(Math.max(0, t - 0.004)), b = at(Math.min(1, t + 0.004));
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      for (let z = 0; z <= Z; z++) {
        P.push(p[0], p[1], z / Z - 0.5); A.push(t); N.push(-dy / l, dx / l, 0);
        if (s < S && z < Z) { const q = s * (Z + 1) + z; I.push(q, q + 1, q + Z + 1, q + 1, q + Z + 2, q + Z + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 1));
    g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
attribute float aS; uniform float uH, uX, uTime, uCurl; varying float vS, vZ, vY; varying vec3 vN;
void main(){
  float z = position.z * ${W.toFixed(1)};
  float k = 1. + .10 * sin(z * 1.7 + uTime * 3.) + .07 * sin(z * 4.1 - uTime * 5. + 2.);
  float px = position.x > 0. ? position.x * uCurl : position.x;
  float x = px * (.55 + uH * .42) + uX + .34 * sin(z * .9 + uTime * 2.) + .16 * sin(z * 2.9 - uTime * 4.);
  float y = position.y * uH * k + .02;
  vS = aS; vZ = z; vY = y; vN = normalize(vec3(normal.x, normal.y, .28 * cos(z * 1.7 + uTime * 3.) + .2 * cos(z * 4.1 - uTime * 5. + 2.)));
  gl_Position = projectionMatrix * viewMatrix * vec4(x, y, z, 1.);
}`,
      fragmentShader: /* glsl */ `
varying float vS, vZ, vY; varying vec3 vN; uniform float uTime, uH; uniform vec3 uK;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
void main(){
  vec3 N = normalize(gl_FrontFacing ? vN : -vN);
  vec2 q = vec2(vZ * .95, vS * 9. - uTime * 2.4);
  float f = n2(q) * .62 + n2(q * vec2(2.3, 1.9) + 5.) * .38;
  float l = dot(N, uK) * .5 + .5 + (f - .5) * .55;
  float aa = fwidth(l) + .003;
  vec3 c = mix(vec3(.055, .24, .62), vec3(.12, .47, .88), smoothstep(.36 - aa, .36 + aa, l));
  c = mix(c, vec3(.30, .74, .97), smoothstep(.62 - aa, .62 + aa, l));
  c = mix(c, vec3(.66, .93, 1.), smoothstep(.84 - aa, .84 + aa, l));
  float g = f * 6.5 + vZ * .35, ln = abs(fract(g) - .5);
  c = mix(c, vec3(.86, .98, 1.), (1. - smoothstep(.030, .030 + fwidth(g) * 1.2, ln)) * step(.25, vS) * .9);
  // claw foam: thick at the lip, fingers reaching down the face and back
  float lip = 1. - abs(vS - .555) / .20;
  float claw = lip + (n2(vec2(vZ * 2.6, vS * 6. - uTime * .8)) - .5) * 1.25 + (n2(vec2(vZ * 7., vS * 12.)) - .5) * .4;
  float base = smoothstep(.90, 1., vS) + smoothstep(.10, .0, vS);
  claw = max(claw, base * 1.2 + (f - .5));
  float ca = fwidth(claw) + .004;
  c = mix(c, vec3(.05, .16, .50), smoothstep(.42 - ca, .42 + ca, claw));
  c = mix(c, vec3(.74, .92, 1.), smoothstep(.50 - ca, .50 + ca, claw));
  c = mix(c, vec3(1.06, 1.06, 1.08), smoothstep(.62 - ca, .62 + ca, claw));
  gl_FragColor = vec4(c, 0.);
}`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.layers.set(LAYER.FX);
  }

  /** World position of a point on the crest, matching the vertex shader. t: 0 = back slope .. 1 = lip */
  crest(z: number, t = 0.5, out = new THREE.Vector3()) {
    const T = shared.uTime.value, H = this.u.uH.value;
    const px = -1.4 + t * 1.9, py = t < 0.7 ? 0.8 + t * 0.28 : 1;
    const k = 1 + 0.1 * Math.sin(z * 1.7 + T * 3) + 0.07 * Math.sin(z * 4.1 - T * 5 + 2);
    return out.set(px * (0.55 + H * 0.42) + this.u.uX.value + 0.34 * Math.sin(z * 0.9 + T * 2) + 0.16 * Math.sin(z * 2.9 - T * 4), py * H * k + 0.02, z);
  }

  lip(z: number, out = new THREE.Vector3()) {
    const T = shared.uTime.value, H = this.u.uH.value;
    const k = 1 + 0.1 * Math.sin(z * 1.7 + T * 3) + 0.07 * Math.sin(z * 4.1 - T * 5 + 2);
    return out.set(1.2 * this.u.uCurl.value * (0.55 + H * 0.42) + this.u.uX.value + 0.34 * Math.sin(z * 0.9 + T * 2) + 0.16 * Math.sin(z * 2.9 - T * 4), 0.74 * H * k, z);
  }

  /** Leading edge of the same curling mesh, including the spanwise ripple. */
  frontBase() {
    return this.u.uX.value + 1.30 * this.u.uCurl.value * (0.55 + this.u.uH.value * 0.42);
  }

  front(z: number) {
    const t = shared.uTime.value;
    return this.frontBase() + 0.34 * Math.sin(z * 0.9 + t * 2) + 0.16 * Math.sin(z * 2.9 - t * 4);
  }

  set(x: number, h: number, curl = 1) {
    this.u.uX.value = x; this.u.uH.value = h; this.u.uCurl.value = curl;
    this.mesh.visible = h > 0.02;
  }
}
