import * as THREE from 'three';
import {G,NOISE} from '../game/gfx/toon';
import {blocked} from '../game/world/room';
/** ZIP2's authored thread-and-spider shader. Single shared optional high target, not a hidden completion requirement. */
export class HighWeb {
 mesh:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>; live=false;
 constructor(scene:THREE.Scene){this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9), new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uInk:G.uInk,uDark:G.uDark,uTime:G.uTime},
  vertexShader:'varying vec2 vU;varying vec2 vW;void main(){vU=uv*2.-1.;vW=vec2(3.7,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`${NOISE} varying vec2 vU; varying vec2 vW; uniform float uInk,uDark,uTime;
      void main(){ vec2 u=vU; float t=floor(uTime*8.)/8., sd=vW.x; u.x+=sin(t*1.7+sd)*.03*(1.-u.y);
        float r=length(u), N=10., s=(atan(u.y,u.x)+sd)/6.28318*N, f=fract(s), i=floor(s), ang=min(f,1.-f)/N*6.28318, spoke=r*ang;
        float R=.95-.16*h11(mod(i,N)+sd), sag=1.-.15*sin(3.1416*f), k=r/sag, ring=abs(fract((k-.06)/.155)-.5)*.155, w=.018, d=min(r<R?spoke:9.,(k<R*.94&&k>.1)?abs(ring-.0):9.);
        vec2 sp=u-vec2(.12*sin(t*.9+sd),-.12+.07*sin(t*1.3)); float b=length(sp*vec2(1.,1.15)), a=0.; vec3 c=vec3(1.);
        if(d<w*2.1){ a=.55; c=vec3(.16,.12,.24);} if(d<w){ a=1.; c=vec3(1.05); }
        for(int q=0;q<4;q++){ float y=(float(q)-1.5)*.10; float lx=abs(sp.x); float ly=y+.12*sin(clamp(lx/.3,0.,1.)*3.1416)*sign(y+.01); if(lx<.30&&lx>.08&&abs(sp.y-ly)<.016){a=1.;c=vec3(.08,.05,.12);} }
        if(b<.15){ a=1.; c=vec3(.13,.09,.2); vec2 e=vec2(abs(sp.x)-.055,sp.y-.02); if(length(e)<.045) c=vec3(1.05); if(length(e-vec2(-.012,-.01))<.02) c=vec3(.06,.03,.08); }
        if(a<.02||vn2(vU*5.+sd*9.)<vW.y*1.1-.05) discard;
        if(uInk>.5) c=vec3(1.); gl_FragColor=vec4(c*(1.-uDark*.45),a); }`
 }));this.mesh.renderOrder=2;scene.add(this.mesh);this.off();}
 off(){this.live=false;this.mesh.visible=false;}
 setup(id:string){this.off();if(!['kho','ngu','net'].includes(id))return;
  const anchors=[[-.2,-3.68,0,.38,1],[2.5,-3.64,0,.38,1],[-5.75,1.75,.5,.78,0],[6.05,1.65,-.5,-.8,0]];
  for(const [x,z,yaw,dx,dz] of anchors){if(blocked(x+dx,z+dz,.3))continue;this.mesh.position.set(x,1.82,z);this.mesh.rotation.y=yaw*Math.PI;this.live=this.mesh.visible=true;return;}}
 hit(pos:THREE.Vector3,yaw:number,range:number){if(!this.live||pos.y<.16)return false;const w=this.mesh.position,dx=w.x-pos.x,dz=w.z-pos.z,d=Math.hypot(dx,dz);if(d>range+.48||(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/Math.max(.01,d)<-.2)return false;this.off();return true;}
}