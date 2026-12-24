import * as THREE from 'three';
import '../index.css';
import { Pipeline } from '../game/gfx/post';
import { Room } from '../game/world/room';
import { Hero, P, runPose } from '../game/actors/hero';
import { G } from '../game/gfx/toon';
import { VIEW } from '../game/actors/cloth';
import { pose } from '../game/actors/rig';
const w = window as any;
(async () => {
  const cv = document.getElementById('c') as HTMLCanvasElement;
  const pipe = new Pipeline(cv, true); pipe.resize(innerWidth, innerHeight, 1);
  const sc = new THREE.Scene(); const room = new Room(sc); const h = new Hero(sc);
  const cam = new THREE.PerspectiveCamera(33, innerWidth / innerHeight, 0.05, 80); VIEW.cam = cam;
  h.pos.set(-1.6, 0, 1.4); h.yaw = .5; h.setFace('fight');
  for (let k = 0; k < 40; k++) h.update(.016);
  w.shot = (v: any) => {
    if (v.h) h.pos.set(v.h[0], 0, v.h[1]); if (v.yaw !== undefined) h.yaw = v.yaw;
    if (v.pose === 'run') h.key(runPose(pose({}), .12, 1), .001); else h.key(P.stand, .001);
    for (let k = 0; k < 30; k++) h.update(.016);
    G.uMono.value = v.mono ? 1 : 0; G.uInk.value = v.imp ? 1 : 0; pipe.u.uImp.value = v.imp ?? 0; pipe.u.uSpd.value = v.spd ?? 0;
    room.floorMat.uniforms.uGloss.value = v.gloss ?? 0; room.floorMat.uniforms.uDirt.value = v.gloss ? 0 : 1; room.floorMat.uniforms.uFront.value = v.gloss ? 99 : -99;
    cam.fov = v.fov ?? 33; cam.position.set(v.p[0], v.p[1], v.p[2]); cam.lookAt(v.l[0], v.l[1], v.l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    room.update(.016, 1, 120); pipe.render(sc, cam, v.gloss ?? 0, [room.floor]);
    return pipe.r.info.render.triangles;
  };
  w.ready = true;
})();
