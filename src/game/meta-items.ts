import * as THREE from 'three';
import type {Hero} from './actors/hero';
import type {Mess} from './world/mess';
import type {Foley} from './core/audio';
import type {Vfx} from './gfx/vfx';
import {ball, build, lathe, tube, type Part, type V3} from './gfx/geo';
import {caster,charMat,lineMat,toonMesh,LAYER_DYN} from './gfx/toon';
import {collide} from './world/room';
import type {Weapon} from './meta';

function panParts():Part[] {
 return [
 tube([[0,-.22,0],[0,.18,0],[0,.36,0]],[.026,.025,.035],{seg:10}).paint(0x40343d,0x1d1928),
 tube([[0,.14,0],[0,.23,0]],[.035,.032],{seg:12}).paint(0xc2c3c5,0x86868a),
 lathe([[0,0],[.115,0],[.205,.015],[.254,.063],[.265,.11],[.255,.12],[.24,.095],[.208,.049],[.10,.026],[0,.026]],32,32).rot(90,0,0).at(0,.55,0).paint(0x373641,0x1b1827),
 lathe([[.257,.096],[.27,.099],[.273,.111],[.263,.126],[.25,.117]],32,0).rot(90,0,0).at(0,.55,0).paint(0xc6baba,0x777380),
 ball(.025,.022,.018,12,8).at(.0,.35,.038).paint(0xb7b8c3,0x6a6978)
 ]}
function durianParts():Part[]{
 const out:Part[]=[ball(.27,.33,.27,24,16).paint(0x9fa944,0x616b27),tube([[0,.28,0],[.02,.42,.01]],[.054,.028],{seg:8}).paint(0x785334,0x4c3325)];
 for(let i=0;i<62;i++){const y=1-2*(i+.5)/62, a=i*2.399963229728653, r=Math.sqrt(1-y*y), n=[Math.cos(a)*r,y,Math.sin(a)*r] as V3, p=[n[0]*.26,n[1]*.32,n[2]*.26] as V3, q=[p[0]+n[0]*.092,p[1]+n[1]*.092,p[2]+n[2]*.092] as V3;out.push(tube([p,q],[.047,.0025],{seg:7}).paint(i%3===0?0xd2bd64:0xb0a44e,0x72763b))}
 return out
}
export class FunnyItems {
 private broom:THREE.Group;
 private normal:THREE.Object3D[];
 private pan:THREE.Group;
 private durian:THREE.Group;
 private state:'idle'|'fall'|'rest'|'fly'='idle';
 private v=new THREE.Vector3();private t=0;private progress=0;
 private level=0;
 weapon:Weapon='broom';
 constructor(scene:THREE.Scene,private hero:Hero,private mess:Mess,private vfx:Vfx,private snd:Foley){
  this.broom=(hero as unknown as {props:Record<string,THREE.Group>}).props.broom;
  this.normal=[...this.broom.children];
  this.pan=toonMesh(build(panParts()),charMat({light:hero.light}),lineMat({px:2.3}));this.pan.visible=false;
  this.broom.add(caster(this.pan,LAYER_DYN));
  this.durian=toonMesh(build(durianParts()),charMat({light:hero.light}),lineMat({px:2.3}));this.durian.visible=false;scene.add(caster(this.durian,LAYER_DYN));
 }
 get attackSpeed(){return this.weapon==='pan'?.88:1}
 get range(){return this.weapon==='pan'?1.04:1}
 get damage(){return this.weapon==='pan'?2:1}
 equip(w:Weapon){this.weapon=w;this.normal.forEach(o=>o.visible=w==='broom');this.pan.visible=w==='pan'}
 setDurian(level:number){this.level=Math.max(0,Math.min(3,Math.floor(level)));if(!this.level)this.clearFruit()}
 get fruitState(){return this.state}
 private clearFruit(){this.durian.visible=false;this.state='idle';this.t=0;this.progress=0;this.v.set(0,0,0)}
 reset(){this.clearFruit();this.level=0;this.equip('broom')}
 clean(n=1){if(!this.level||n<=0)return;this.progress+=n;const need=[0,34,25,17][this.level];if(this.state!=='idle'||this.progress<need)return;
  this.progress%=need;const a=this.hero.yaw+1.6;const p=this.hero.pos.clone().add(new THREE.Vector3(Math.sin(a)*2.1,0,Math.cos(a)*2.1));collide(p,.4);p.y=5;this.durian.position.copy(p);this.durian.rotation.set(0,0,0);this.v.set(0,0,0);this.durian.visible=true;this.state='fall';this.t=0
 }
 strike(p:THREE.Vector3,yaw:number,range:number,half:number){
  if(this.weapon==='pan'){this.vfx.words.emit('BENG!',{x:p.x,y:.8,z:p.z},{h:.42,fill:'#fff1c2',life:.4})}
  if(this.state!=='rest')return false;const dx=this.durian.position.x-p.x,dz=this.durian.position.z-p.z;const a=Math.atan2(dx,dz);const dif=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw));if(Math.hypot(dx,dz)>range+.35||Math.abs(dif)>half)return false;
  this.state='fly';this.t=0;this.v.set(Math.sin(yaw)*8,3.6,Math.cos(yaw)*8);this.snd.smash();return true
 }
 update(dt:number,active:boolean){if(!active||dt<=0||this.state==='idle')return;this.t+=dt;const d=this.durian;
  if(this.state==='rest'){d.rotation.z=Math.sin(this.t*5)*.05;if(this.t>22){this.state='idle';d.visible=false}return}
  this.v.y-=17*dt;d.position.addScaledVector(this.v,dt);d.rotation.x+=dt*(this.state==='fly'?13:1.2);
  if(this.state==='fall'&&d.position.y<=.33){d.position.y=.33;d.rotation.x=0;this.state='rest';this.t=0;this.snd.poof(.7);this.vfx.puffs.emit(d.position,{n:5,size:.22,spread:.25,life:.45});return}
  if(this.state==='fly'&&(this.t>.55||collide(d.position,.12)||(this.t>.08&&this.mess.bunnies.some(b=>Math.hypot(b.p.x-d.position.x,b.p.z-d.position.z)<.5)))){const p=d.position.clone().setY(.15);this.state='idle';d.visible=false;this.snd.boom();this.vfx.rings.emit(p,3.2,[.85,1,.35]);this.vfx.puffs.emit(p,{n:18,size:.34,spread:1.1,vel:3,life:.7});this.vfx.words.emit('THÚÚÚI!',{x:p.x,y:1.3,z:p.z},{h:.77,fill:'#e7f39b',life:1});this.mess.strike(p,0,2.7,4,3,99)}
 }
}
