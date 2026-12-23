/** Donor (1): original Pan and Durian meshes. */
import * as THREE from 'three';
import {Builder,toonMesh,weld} from '../render/builder';
import {LAYER} from '../render/toon';
const PI=Math.PI;
const dyn=(g:THREE.BufferGeometry,o:Parameters<typeof toonMesh>[1])=>toonMesh(g,{layer:LAYER.DYNAMIC,...o});
const grip = (b: Builder, c: string, tape: string, top = 0.4) => { b.cyl(0.0175, 0.02, top + 0.47, c, { y: (top - 0.47) / 2, line: 0.9, seg: 10 }); for (let i = 0; i < 5; i++) b.torus(0.0195, 0.0045, tape, { y: -0.12 + i * 0.05, rx: PI / 2 + 0.2, line: 0.25 }); b.ball(0.028, tape, { y: -0.47, seg: 10 }); };

export function pan() {
  const b = new Builder(); grip(b, '#3a3448', '#e3262e', 0.46); b.cyl(0.026, 0.02, 0.12, '#8a879c', { y: 0.47, seg: 10 });
  b.at({ y: 0.78, rx: PI / 2 }, () => { b.lathe([[0, -0.03], [0.22, -0.03], [0.262, 0.045], [0.275, 0.05], [0.268, 0.062], [0.22, -0.012], [0, -0.012]], '#3f3a52', { seg: 28 }); b.lathe([[0, -0.01], [0.2, -0.01], [0.2, -0.004], [0, -0.004]], '#5d5674', { seg: 26, line: 0.3 }); b.blob(0.1, '#fdf8f0', 0.16, 4, { x: 0.02, y: 0.004, z: 0.02, sy: 0.12 }); b.ball(0.045, '#ffc928', { x: 0.03, y: 0.016, z: 0.02, sy: 0.55, seg: 12 }); });
  return dyn(b.build(), { outline: 2.6, spec: 1.1 });
}
export function durianGeo() {
  const b = new Builder(); const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); b.ball(0.19, '#8c9a3a', { y: 0.2, sy: 1.12, seg: 14 });
  for (let i = 0; i < 46; i++) { const y = 1 - (2 * (i + 0.5)) / 46, q = Math.sqrt(1 - y * y), a = i * 2.39996; v.set(Math.cos(a) * q, y, Math.sin(a) * q); const g = weld(new THREE.ConeGeometry(0.042, 0.1, 4)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v)); b.add(g, i % 3 ? '#a8b548' : '#c4c65a', { x: v.x * 0.2, y: 0.2 + v.y * 0.225, z: v.z * 0.2, line: 0.55 }); }
  b.cyl(0.024, 0.03, 0.12, '#7a5a34', { y: 0.46, rz: 0.2, seg: 8 }); b.ball(0.03, '#ff6a3c', { x: -0.02, y: 0.53, seg: 8 }); return b.build();
}
