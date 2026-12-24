import * as THREE from 'three';
import '../index.css';
import { Hero, P, runPose, dashPose, ATTACKS, FACES } from '../game/actors/hero';
import { G } from '../game/gfx/toon';
import { VIEW } from '../game/actors/cloth';
import { pose, sample } from '../game/actors/rig';
const w = window as any;
(async () => {
  THREE.ColorManagement.enabled = false;
  const W = 1800, H = 1000;
  const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.setScissorTest(true);
  const sc = new THREE.Scene(); const h = new Hero(sc);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50); VIEW.cam = cam;
  w.shot = (views: any[], cols: number, rows: number) => {
    r.setClearColor(0xe2b98c); r.setScissor(0,0,W,H); r.setViewport(0,0,W,H); r.clear();
    const cw = W / cols, ch = H / rows;
    views.forEach((v, i) => {
      const x = (i % cols) * cw, y = H - ch * (1 + Math.floor(i / cols));
      G.uRes.value.set(cw, ch); G.uMono.value = v.mono ? 1 : 0; G.uInk.value = v.ink ? 1 : 0;
      if (v.face) h.setFace(v.face);
      h.prop(v.prop === undefined ? 'broom' : v.prop);
      const p = v.pose === 'run' ? runPose(pose({}), v.t ?? .1, 1) : v.pose === 'dash' ? dashPose(pose({}), v.t ?? .1) : v.pose?.startsWith?.('atk') ? sample(pose({}), ATTACKS[+v.pose[3]].keys, v.t) : v.pose ? (P as any)[v.pose] : P.stand;
      h.key(p, .001); h.yaw = 0; for (let k = 0; k < 40; k++) h.update(.016);
      cam.fov = v.fov ?? 30; cam.aspect = cw / ch; cam.position.set(v.p[0], v.p[1], v.p[2]); cam.lookAt(v.l[0], v.l[1], v.l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      h.update(0);
      r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(sc, cam);
    });
    return r.info.render;
  };
  w.faces = Object.keys(FACES);
  w.ready = true;
})();
