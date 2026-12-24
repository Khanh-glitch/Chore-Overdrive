import * as THREE from 'three';
import { Builder } from './enemyGeometryBuilder';
import { caster, charMat, lineMat, LAYER_DYN, toonMesh } from '../gfx/toon';
import type { Enemy } from './enemyPort';

interface Plate {mesh:THREE.Group; from:THREE.Vector3; to:THREE.Vector3;t:number; dur:number;back:boolean; ring:THREE.Mesh; target?:Enemy}
interface Stink {p:THREE.Vector3;t:number;ring:THREE.Mesh;puffs:THREE.Mesh[];hit:number}
interface Marker {mesh:THREE.Mesh;t:number;dur:number}
export interface HazardEvents { damage?(at:THREE.Vector3,big:boolean):void; parry?(at:THREE.Vector3):void; bossHit?(e:Enemy,dir:THREE.Vector3,dmg:number):void; impact?(at:THREE.Vector3):void; }
/** Bounded, reusable boss hazards. No replacement stage, UI or character assets. */
export class EnemyHazards {
 readonly group=new THREE.Group();
 private plates:Plate[]=[];private clouds:Stink[]=[];private markers:Marker[]=[];
 private disc:THREE.BufferGeometry;private ring=new THREE.RingGeometry(.8,1,40);private puff=new THREE.SphereGeometry(1,10,7);
 private body=charMat();private ink=lineMat({px:2.3});
 constructor(scene:THREE.Object3D, private ev:HazardEvents={}, private bounds:[number,number,number,number]=[-6,6.4,-4,3.6]){
   const b=new Builder();
   b.lathe([[0,0],[.09,0],[.19,.035],[.195,.045],[.09,.02],[0,.018]],'#fbf8f0',{seg:22});
   b.torus(.17,.012,'#d8433a',{y:.038,rx:Math.PI/2});this.disc=b.build(); scene.add(this.group);
 }
 get count(){return this.plates.length+this.clouds.length+this.markers.length}
 private floor(p:THREE.Vector3,color:number,r:number){const mesh=new THREE.Mesh(this.ring,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide})); mesh.rotation.x=-Math.PI/2;mesh.position.copy(p).setY(.032);mesh.scale.setScalar(r);this.group.add(mesh);return mesh;}
 private rm(m:THREE.Mesh){this.group.remove(m);(m.material as THREE.Material).dispose()}
 tell(to:THREE.Vector3,r=1,dur=.7){const mesh=this.floor(to,0xff552a,r);this.markers.push({mesh,t:0,dur})}
 plate(from:THREE.Vector3,to:THREE.Vector3){
   if(this.plates.length>=16)return;
   const [x0,x1,z0,z1]=this.bounds;const dest=to.clone().setY(0);dest.x=THREE.MathUtils.clamp(dest.x,x0+.3,x1-.3);dest.z=THREE.MathUtils.clamp(dest.z,z0+.3,z1-.3);
   const mesh=toonMesh(this.disc,this.body,this.ink);caster(mesh,LAYER_DYN);this.group.add(mesh);mesh.position.copy(from);
   this.plates.push({mesh,from:from.clone(),to:dest,t:0,dur:1.05,back:false,ring:this.floor(dest,0xf25e37,.62)});
 }
 deflect(origin:THREE.Vector3,r:number,boss?:Enemy){let hits=0;
   for(const p of this.plates){if(p.back||p.mesh.position.y>2.2||p.mesh.position.clone().setY(0).distanceTo(origin.clone().setY(0))>r)continue;
     p.back=true;p.from.copy(p.mesh.position);p.to.copy(boss?.p??p.from).setY(.8);p.target=boss;p.t=0;p.dur=.45;p.ring.visible=false;hits++;this.ev.parry?.(p.from);
   }return hits;
 }
 stink(p:THREE.Vector3){if(this.clouds.length>=8)return;const ring=this.floor(p,0x84bb48,.75),puffs:THREE.Mesh[]=[];
   for(let i=0;i<9;i++){const mesh=new THREE.Mesh(this.puff,new THREE.MeshBasicMaterial({color:i%2?0x9ab762:0xb7d07b,transparent:true,opacity:.36,depthWrite:false}));this.group.add(mesh);puffs.push(mesh)}
   this.clouds.push({p:p.clone().setY(0),t:0,ring,puffs,hit:0});
 }
 step(dt:number,hero:THREE.Vector3){
   for(let i=this.markers.length-1;i>=0;i--){const m=this.markers[i];m.t+=dt;const k=m.t/m.dur;(m.mesh.material as THREE.MeshBasicMaterial).opacity=(1-k)*(.6+.3*Math.sin(k*24));if(k>=1){this.rm(m.mesh);this.markers.splice(i,1)}}
   for(let i=this.plates.length-1;i>=0;i--){const p=this.plates[i];p.t+=dt;const k=Math.min(1,p.t/p.dur);
      if(p.back&&p.target&&p.target.st!=='dead')p.to.copy(p.target.p).setY(.8);
      p.mesh.position.lerpVectors(p.from,p.to,k);p.mesh.position.y+=Math.sin(k*Math.PI)*(p.back?.3:1.6);p.mesh.rotation.set(p.t*9,p.t*13,0);
      (p.ring.material as THREE.MeshBasicMaterial).opacity=.3+.6*k;
      if(k>=1){if(p.back&&p.target&&p.target.st!=='dead')this.ev.bossHit?.(p.target,new THREE.Vector3(0,0,-1),3);else if(!p.back&&Math.hypot(hero.x-p.to.x,hero.z-p.to.z)<.62)this.ev.damage?.(p.from,false);
       this.ev.impact?.(p.mesh.position);this.group.remove(p.mesh);this.rm(p.ring);this.plates.splice(i,1);}
   }
   for(let i=this.clouds.length-1;i>=0;i--){const c=this.clouds[i];c.t+=dt;c.hit=Math.max(0,c.hit-dt);if(c.t>.9&&c.hit<=0&&Math.hypot(hero.x-c.p.x,hero.z-c.p.z)<.75){this.ev.damage?.(c.p,false);c.hit=1.2}
      c.puffs.forEach((p,j)=>{const a=j*2.4+c.t*.9,k=(c.t*.9+j*.13)%1,r=.15+k*.55;p.position.copy(c.p).add(new THREE.Vector3(Math.cos(a)*r,.15+k*.85,Math.sin(a)*r));p.scale.setScalar(.09+k*.21);(p.material as THREE.MeshBasicMaterial).opacity=.38*Math.sin(k*Math.PI)*Math.min(1,(3.6-c.t)*2)});
      if(c.t>3.6){this.rm(c.ring);c.puffs.forEach(p=>this.rm(p));this.clouds.splice(i,1)}
   }
 }
 clear(){for(const p of this.plates){this.group.remove(p.mesh);this.rm(p.ring)}for(const c of this.clouds){this.rm(c.ring);c.puffs.forEach(p=>this.rm(p))}for(const m of this.markers)this.rm(m.mesh);this.plates=[];this.clouds=[];this.markers=[]}
 dispose(){this.clear();this.group.removeFromParent();this.body.dispose();this.ink.dispose();this.disc.dispose();this.ring.dispose();this.puff.dispose()}
}
