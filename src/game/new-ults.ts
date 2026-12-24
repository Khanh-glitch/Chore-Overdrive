/** Two standalone special cinematics adapted to the original hand-built apartment
 * and rig. No permanent scene, actor, environment, UI, or audio replacements. */
import * as THREE from 'three';
import type { Game } from './game';
import { P } from './actors/hero';
import { pose } from './actors/rig';
import { slipperParts } from './actors/mom';
import { ease, clamp } from './core/math';
import { build } from './gfx/geo';
import { charMat, lineMat, toonMesh, NOISE } from './gfx/toon';
import { atlas } from './gfx/textures';
import { SP } from './gfx/vfx';

export interface ExtraUltHooks { /** Optional damage to bosses managed outside native Mess. */ bossHit?: (kind: 'cosmos'|'slippers') => void; }
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const GOLD:[number,number,number]=[1.3,.85,.28];
const WHITE:[number,number,number]=[1.25,1.15,.9];
const charge=pose({ hip:[0,-.12,0], hipR:[-7,-20,0], chest:[-10,12,0], head:[-12,-8,0], fl:[.2,0,.24,0,15],fr:[-.2,0,-.2,0,-25],hl:[.32,1.38,.25],hr:[-.32,1.38,.25],cl:1,cr:1,el:[1,-.3,0],er:[-1,-.3,0] });
const blast=pose({ hip:[0,-.14,0], hipR:[14,4,0], chest:[20,0,0], head:[-16,0,0], fl:[.2,0,.26,0,15],fr:[-.2,0,-.2,0,-25],hl:[.27,1.26,.74],hr:[-.27,1.26,.74],cl:1,cr:1,el:[1,-.3,0],er:[-1,-.3,0] });
const launch=pose({ hip:[0,.04,0],hipR:[-15,0,0],chest:[-12,0,0],head:[-18,0,0],fl:[.11,.08,-.16,25,0],fr:[-.11,.15,-.3,35,0],w:[0,1.24,.28,-50,10,0],gl:1,gr:1,gp:[.18,-.24] });
// Native rig uses grip offsets in metres along the shaft. Keeping both wrists
// near the actual handle origin guarantees the hands follow the same broom.
const cosmicReady=pose({hip:[0,-.13,0],hipR:[8,-16,0],chest:[12,8,0],head:[-12,6,0],fl:[.18,0,.22,0,12],fr:[-.19,0,-.18,0,-25],w:[0,1.04,.23,0,73,0],gl:1,gr:1,gp:[.18,-.2],el:[1,.1,-.4],er:[-1,0,-.4]});
const cosmicAim=pose({hip:[0,.02,0],hipR:[-10,-18,0],chest:[-8,10,0],head:[-8,-8,0],fl:[.15,.12,.14,10,12],fr:[-.16,.29,-.24,28,-18],w:[0,1.09,.22,0,57,0],gl:1,gr:1,gp:[.17,-.23],el:[1,.1,-.4],er:[-1,.2,-.4]});
const cosmicWind=pose({hip:[0,-.06,.01],hipR:[-12,-24,0],chest:[-5,-28,0],head:[-6,28,0],fl:[.21,.15,.19,8,14],fr:[-.19,.25,-.28,24,-18],w:[.02,1.18,.22,0,31,0],gl:1,gr:1,gp:[.19,-.19],el:[1,0,-.6],er:[-1,.1,-.5]});
const cosmicContact=pose({hip:[0,-.06,.04],hipR:[11,18,0],chest:[12,20,0],head:[-14,-16,0],fl:[.18,.06,.26,20,12],fr:[-.19,.16,-.2,24,-25],w:[0,1.03,.25,0,3,0],gl:1,gr:1,gp:[.18,-.23],el:[1,.1,-.5],er:[-1,.1,-.4]});
const cosmicFollow=pose({hip:[0,-.12,.02],hipR:[18,38,0],chest:[14,30,0],head:[-14,-25,0],fl:[.19,.09,.26,20,12],fr:[-.23,.19,-.22,34,-25],w:[0,.98,.25,0,13,0],gl:1,gr:1,gp:[.15,-.22],el:[1,.1,-.5],er:[-1,.1,-.4]});
const cosmicLand=pose({hip:[0,-.26,0],hipR:[22,0,0],chest:[23,0,0],head:[-25,0,0],fl:[.24,0,.22,0,22],fr:[-.22,0,-.3,32,-24],w:[0,.7,.35,0,-26,0],gl:1,gr:1,gp:[.16,-.2],el:[1,.1,-.5],er:[-1,.1,-.4]});

const gag=pose({hip:[0,-.14,0],hipR:[-7,-10,12],head:[-12,-20,-22],hl:[.1,1.7,.2],hr:[-.27,1.2,.2],cl:1,cr:.7,fl:[.2,0,.1,0,22],fr:[-.2,0,-.1,0,-22]});
const sparkle=(g:Game,p:THREE.Vector3,k=1)=>{g.vfx.rings.emit(p,1.2*k,GOLD);g.vfx.sparks.emit(p,{n:8,k:SP.streak,size:.055*k,vel:3*k,up:1.8,life:.36,spread:.1*k,c:[GOLD,WHITE]});g.vfx.puffs.emit(p,{n:4,size:.15*k,vel:1.8,up:.4,life:.48});};
/** Each game owns a cache, preserving first-draw uploads across repeated uses;
 * only transient clones are removed after an ultimate. */
function dispose(g:Game,obj:THREE.Object3D) {g.scene.remove(obj);}
const cache=new WeakMap<Game,{slipper:THREE.Group;portal:THREE.Mesh;space:THREE.Group}>();
function assets(g:Game) {
 let a=cache.get(g);
 if(!a){a={slipper:modelSlipper(),portal:new THREE.Mesh(new THREE.TorusGeometry(.19,.027,8,28),new THREE.MeshBasicMaterial({color:0xffc54b})),space:createSpace()};cache.set(g,a);}
 return a;
}
/** Draw only detached cached special assets during original loading. No Game
 * state, sequence, score, RNG, hero pose, or camera state is modified. */
export function prewarmExtraUlts(g:Game) {
 const a=assets(g), warm=new THREE.Group(), slipper=a.slipper.clone(true), portal=a.portal.clone(), space=a.space.clone(true);
 slipper.position.set(-.7,1.1,0);slipper.scale.setScalar(3);portal.position.set(.7,1.4,0);
 space.visible=true;space.children.forEach(o=>o.visible=true);const broom=g.hero.cloneBroom();broom.position.set(.1,1.2,0);warm.add(slipper,portal,space,broom);g.scene.add(warm);
 const c=g.rig.cam.clone();c.position.set(0,1.4,4);c.lookAt(0,1.2,0);c.updateMatrixWorld(true);
 try {g.pipe.render(g.scene,c,0,[g.room.floor]);c.position.set(-1,41.5,7.5);c.lookAt(.5,40,-10);c.updateMatrixWorld(true);g.pipe.render(g.scene,c,0,[]);}
 finally {g.scene.remove(warm);}
}
function special(g:Game,duration:number,tree:THREE.Group,pay:()=>void,finish?:()=>void) { const pos=g.hero.pos.clone(),yaw=g.hero.yaw; let done=false;const t=g.begin(duration,()=>{if(done)return;done=true;pay();dispose(g,tree);finish?.();g.hero.pos.copy(pos).setY(0);g.hero.yaw=yaw;g.hero.setFace('calm');g.set({cap:null});g.skippable=false;g.resumePlay();});g.skippable=true;g.scene.add(tree);return t;}
function modelSlipper(){return toonMesh(build(slipperParts()),charMat({map:atlas()}),lineMat({px:2.5}));}
/** Vault: forty actual meshes share originals' Mom slipper geo/material. No mom reskin. */
export function slipperUlt(g:Game,hooks:ExtraUltHooks={}) {
 const {hero:h,rig,snd,vfx,mess}=g, M=V(-.6,0,1.75), G=new THREE.Group();G.name='special-slipper-vault';
 const {slipper:sample,portal}=assets(g); const portGeo=portal.geometry,portMat=portal.material;
 const ports:THREE.Mesh[]=[],slippers:THREE.Group[]=[]; const bunnies=[...mess.bunnies],trash=mess.items.filter(i=>i.st==='idle'||i.st==='drop'||i.st==='kick');
 const targets=Array.from({length:40},(_,i)=>{const col=i%10,row=Math.floor(i/10),p=V(-4.6+col*1.02,.88+row*.56,-.55-row*.28);const dest=i<bunnies.length*2&&bunnies.length?bunnies[i%bunnies.length].p.clone().setY(.2):i<trash.length+bunnies.length*2?trash[(i-bunnies.length*2)%trash.length].p.clone().setY(.1):V(-4.6+(i*2.399)%9.3,.1,-2.6+(i*1.73)%5.2);const s=sample.clone(true);s.visible=false;s.position.copy(p); G.add(s);slippers.push(s);const o=new THREE.Mesh(portGeo,portMat);o.position.copy(p);o.visible=false;G.add(o);ports.push(o);return {p,dest,pop:1+row*.12+Math.abs(col-4.5)*.07,fire:2.9+i*.026,hit:false};});
 const last=sample.clone(true);last.visible=false;G.add(last);
 let paid=false;const pay=()=>{if(paid)return;paid=true;for(const b of bunnies)if(mess.bunnies.includes(b))mess.hurtBunny(b,b.big?11:9,M); // exact donor damage
   const chosen=trash.filter((_,i)=>((i*7+3)%20)<9);
   for(const it of chosen)if(mess.items.includes(it)&&it.st!=='fly')mess.strike(it.p,0,.01,Math.PI,0,0);
   hooks.bossHit?.('slippers');g.sync();
 };
 const t=special(g,6.9,G,pay);
 h.pos.copy(M);h.yaw=0;h.prop(null);h.key(charge,.01);h.setFace('fight');
 rig.move(t,0,1.02,{p:[-.1,.6,4.5],l:[-.6,1.15,1.75],f:42},{p:[-.3,.78,3.95],l:[-.6,1.4,1.75],f:35});
 t.at(.06,()=>{snd.glint();g.darkTo=.4;g.spdTo=.18;});
 rig.move(t,1.02,2.87,{p:[-.5,.9,5.2],l:[-.5,1.4,.3],f:58},{p:[-.6,1.25,6.4],l:[-.3,1.4,-.2],f:65});
 t.at(1,()=>{h.setFace('rage');snd.thud();rig.shake(.3);vfx.rings.emit(M,3,GOLD);});
 t.span(.99,4.85,(_,time)=>{targets.forEach((o,i)=>{const pop=clamp((time-o.pop)/.24),k=clamp((time-o.fire)/.5);const s=slippers[i],p=ports[i];s.visible=pop>0&&k<1; p.visible=pop>0&&k<.6;p.scale.setScalar(Math.max(.001,ease.outBack(pop)*(1-k)));p.rotation.z=time*1.5+i*.3;s.scale.setScalar(Math.max(.001,2.1*ease.outBack(pop)*(1-k*.25)));s.position.copy(o.p).lerp(o.dest,k*k);s.position.z+=.25*pop;s.position.y+=.25*Math.sin(k*Math.PI);s.rotation.set(1.35-k*.7,0,.13*Math.sin(time*4+i)+k*6);if(k>=1&&!o.hit){o.hit=true;if(i%4===0)snd.slap();sparkle(g,o.dest,.7);}});});
 t.at(2.72,()=>{h.key(blast,.12);h.setFace('shout');g.spdTo=.6;snd.sweep(2);vfx.words.emit('PHÓNG!',V(-.3,2.2,1.75),{h:.5,fill:'#ffcf38'});});
 rig.move(t,2.87,4.45,{p:[-5.3,1.1,4.6],l:[0,.8,.1],f:60},{p:[-3.9,1.6,5.4],l:[0,.6,.25],f:60});
 t.at(4.4,()=>{pay();snd.impact(1.2);rig.shake(.9);g.impact(V(0,.1,.6)); vfx.words.emit('CHÁT! CHÁT! CHÁT!',V(0,1.55,.9),{h:.65,fill:'#ffc66a'});});
 rig.move(t,4.45,4.97,{p:[0,2.25,6.4],l:[0,.7,0],f:65});
 t.at(4.97,()=>{slippers.forEach(x=>x.visible=false);ports.forEach(x=>x.visible=false);g.darkTo=0;g.spdTo=0;h.key(P.stand,.15);h.setFace('fight');snd.ding();});
 rig.move(t,4.97,6.9,{p:[-.2,1.4,3.95],l:[-.6,1.5,1.75],f:41},{p:[-.4,1.48,3.5],l:[-.6,1.5,1.75],f:38});
 t.span(5.35,6.65,(_,time)=>{last.visible=true;last.scale.setScalar(1.75);const a=Math.max(0,time-5.82);last.position.set(-.6+a*.8,a>0?Math.max(.05,1.77+a*1.7-a*a*5):3.32-1.55*clamp((time-5.35)/.47)**2,1.88+a*.3);last.rotation.set(a*9,.4,time*7);});
 t.at(5.82,()=>{h.key(gag,.05);h.setFace('sweat');snd.slap();rig.shake(.65);g.hitstop(.08);vfx.glints(V(-.6,1.75,1.9),5,.2,.18);vfx.words.emit('BỐP.',V(-.18,1.98,1.95),{h:.35,fill:'#ff6848'});});
 return t;
}
function createSpace(){
 const S=new THREE.Group();S.position.y=40;
 const sphere=new THREE.SphereGeometry(5.5,64,42);
 const earth=new THREE.Mesh(sphere,new THREE.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 n; varying vec3 q; void main(){n=normalize(normalMatrix*normal);q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+' varying vec3 n; varying vec3 q; void main(){vec3 p=normalize(q);float h=vn3(p*2.1+3.)*.7+vn3(p*5.+9.)*.3;float cloud=vn3(p*6.+5.)*.65+vn3(p*11.)*.35;float l=dot(normalize(n),normalize(vec3(-.55,.55,.68)));vec3 c=h>.52?mix(vec3(.34,.66,.26),vec3(.93,.75,.37),smoothstep(.61,.79,h)):mix(vec3(.12,.34,.64),vec3(.29,.73,.87),smoothstep(.18,.52,h));c=mix(c,vec3(.97,.95,.9),smoothstep(.61,.73,cloud));c=mix(c*.32,c,smoothstep(-.18,.1,l));float r=1.-max(n.z,0.);c=mix(c,vec3(.5,.83,1.),smoothstep(.62,.8,r)*max(.25,l));gl_FragColor=vec4(c,1.);}' }));
 earth.position.set(2.9,-1.35,-14.1);S.add(earth);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(30,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+' varying vec3 q;void main(){vec3 p=normalize(q);float f=vn3(p*4.+4.);vec3 c=mix(vec3(.042,.025,.1),vec3(.25,.09,.37),smoothstep(.25,.8,f));vec2 u=vec2(atan(p.z,p.x),asin(p.y));for(int i=0;i<2;i++){float s=i==0?48.:98.;vec2 cell=floor(u*s);vec2 v=fract(u*s)-.5;float h=h21(cell+float(i)*17.);float star=step(.97,h)*step(abs(v.x)+abs(v.y),.18+.14*fract(h*91.));c=mix(c,vec3(1.15,1.06,.85),star);}gl_FragColor=vec4(c,1.);}' }));S.add(sky);
 const sw=new THREE.Mesh(new THREE.TorusGeometry(3.7,.065,8,72,Math.PI*1.5),new THREE.MeshBasicMaterial({color:0xffe8a2}));sw.position.copy(earth.position).add(V(-.5,1,2.7));sw.visible=false;S.add(sw);
 return S;
}
/** Cosmos: cut to a real 3D space set above room, then land and clear through original bin/dish animations. */
export function cosmosUlt(g:Game,hooks:ExtraUltHooks={}) {
 const {hero:h,rig,snd,vfx,mess}=g, G=new THREE.Group(), S=assets(g).space.clone(true), M=V(-.9,0,1.1),Y=40;G.name='special-cosmos';G.add(S);S.visible=false;S.position.y=Y;
 const earth=S.children[0] as THREE.Mesh, sw=S.children[2] as THREE.Mesh;
 // The hero keeps the actual rig-attached original broom for the orbital swing.
 // A second copy of that identical mesh is only the enormous room sweep.
 const floorSweep=h.cloneBroom();floorSweep.name='cosmos-room-sweep';floorSweep.visible=false;G.add(floorSweep);
 let paid=false;
 const sweepFront=(front:number)=>{for(const it of [...mess.items])if(it.p.x<front&&(it.st==='idle'||it.st==='drop'||it.st==='kick'))mess.strike(it.p,0,.01,Math.PI,0,0);for(const s of mess.stains)if(!s.done&&s.x<front)mess.wipe(s);};
 const pay=()=>{if(paid)return;paid=true;sweepFront(100);for(const b of [...mess.bunnies]){if(b.big)mess.hurtBunny(b,Math.max(0,b.hp-Math.max(1,b.hp*.45)),M);else mess.kill(b);}mess.wash(999);hooks.bossHit?.('cosmos');g.floorState(.8,0,99);g.sync();};
 const equipped=g.items.weapon;g.items.equip('broom');const t=special(g,8.6,G,pay,()=>g.items.equip(equipped));
 h.pos.copy(M);h.yaw=.12;h.prop('broom');h.key(cosmicReady,.01);h.setFace('fight');
 rig.move(t,0,1.35,{p:[-.2,.3,3.4],l:[-.9,1.05,1.1],f:46},{p:[-.5,.4,2.8],l:[-.9,1.45,1.1],f:39});
 t.at(.04,()=>{snd.glint();g.spdTo=.36;g.darkTo=.18;});t.at(1.32,()=>{snd.boom();rig.shake(.75);h.key(launch,.1);g.spdTo=.9;sparkle(g,M,1.6);vfx.words.emit('VÚTTT!',V(-.3,1.6,1.5),{h:.52,fill:'#ffedb4'});});
 rig.move(t,1.35,2.1,{p:[-.5,.25,2.9],l:[-.9,1.3,1.1],f:45},{p:[-.5,.25,2.9],l:[-.9,4,1.1],f:68});t.span(1.35,2.075,k=>{h.pos.y=9*k*k;});
 // Reveal shot: BOTH palms hold the enlarged original broom, not a detached prop.
 t.at(2.08,()=>{S.visible=true;h.pos.set(-1.6,Y,0);h.yaw=.25;h.key(cosmicAim,.1);h.prop('broom');h.broomScale(3.0);h.setFace('fight');g.spdTo=0;g.darkTo=0;snd.hush(.1);g.set({cap:{who:'Con',text:'Nhìn từ đây, nhà mình bừa thật.'}});});
 rig.move(t,2.08,3.66,{p:[-3.4,Y+1.55,4.8],l:[-.8,Y+1.42,-.9],f:47},{p:[-2.9,Y+1.6,4],l:[-.85,Y+1.4,-1.6],f:47});
 t.span(2.08,5.4,(_,time)=>{earth.rotation.y=.25+time*.12;h.pos.y=Y+Math.sin(time*2)*.05;});
 // Donor wind-up 3.66, then left-to-right brush stroke 3.80..4.90. The body 
 // turns with the shaft, and both grips stay at the same actual handle origin.
 t.at(3.66,()=>{g.set({cap:null});snd.sweep(2);g.spdTo=.5;h.setFace('shout');h.play([{t:0,p:cosmicAim},{t:.2,p:cosmicWind,e:ease.io2},{t:.88,p:cosmicContact,e:ease.in2},{t:1.22,p:cosmicFollow,e:ease.out3}]);vfx.words.emit('XOẸTTTT!',V(1.5,Y+2.8,-3),{h:.9,fill:'#ffe39a'});});
 rig.move(t,3.66,5.42,{p:[-1,Y+2.1,8.6],l:[1.5,Y+.55,-8.0],f:56,r:-.1},{p:[1.7,Y+2.3,8.0],l:[2.2,Y+.2,-9.4],f:60,r:.07});
 t.span(3.66,3.86,k=>{h.yaw=.25+(3.34-.25)*ease.out2(k);h.broomScale(3+9*k);});
 t.span(3.86,4.9,k=>{const q=ease.io2(k);h.yaw=3.34-1.29*q;h.broomScale(12.0+1.2*q);h.pos.x=-1.6+.6*q;
   sw.visible=true;sw.scale.setScalar(.45+.85*q);sw.rotation.set(.12,.25,-2.4+3.7*q);sw.position.copy(earth.position).add(V(-1.4+2.8*q,.7,3.0));
 });
 t.at(4.55,()=>{snd.impact();rig.shake(.7);sparkle(g,V(2.4,Y-.3,-8.3),3);g.flash(.5,12,GOLD);});
 t.span(4.9,5.4,k=>{h.broomScale(13.2-10.2*k);});
 // Explicit room pass restored from donor: giant ORIGINAL broom actually
 // traverses the apartment, and each front-crossed trash item arcs to the bin.
 t.at(5.42,()=>{S.visible=false;h.prop('broom');h.show(false);h.pos.copy(M).setY(5);h.yaw=.12;h.key(cosmicLand,.05);g.spdTo=.65;floorSweep.visible=true;floorSweep.scale.set(8.8,5.65,6.5);floorSweep.rotation.set(0,0,Math.PI-.22);vfx.words.emit('RÀOOOO!',V(-1.5,2.4,1.4),{h:.82,fill:'#ffd861'});});
 rig.move(t,5.42,6.58,{p:[.1,2.8,7.25],l:[0,.75,0],f:68,r:.035},{p:[.2,2.65,6.8],l:[0,.7,0],f:68,r:-.035});
 let lastDust=-100;
 t.span(5.42,6.54,(k,time)=>{const q=ease.io2(k),x=-11+22*q;floorSweep.position.set(x-.8,4.7,.3);floorSweep.rotation.set(0,Math.PI/2,Math.PI-.22+Math.sin(q*9)*.12);sweepFront(x+.8);g.floorState(.8*q,1,x+.8);if(time-lastDust>.045){lastDust=time;for(let i=0;i<5;i++){const z=-3.0+i*1.5;vfx.puffs.emit(V(x,.12,z),{n:1,size:.17,life:.42,spread:.15,up:.55,vel:1.6});vfx.glints(V(x-.7,.12,z),2,.2,.14);}}});
 t.at(6.56,()=>{floorSweep.visible=false;h.show(true);h.pos.copy(M);h.prop('broom');h.key(cosmicLand,.02);h.setFace('rage');pay();snd.boom();g.impact(M);rig.shake(.85);sparkle(g,M,2);vfx.words.emit('SẠCH CẢ VŨ TRỤ!',V(-.8,2.15,1),{h:.5,fill:'#fff1aa'});});
 rig.move(t,6.58,8.6,{p:[.1,.4,3.9],l:[-.9,.8,1.1],f:46},{p:[-.35,.95,3],l:[-.9,1.25,1.1],f:40});
 t.at(7.25,()=>{g.spdTo=0;h.key(P.stand,.12);h.setFace('fight');snd.ding();vfx.glints(V(-.9,1.3,1.4),9,.6,.18);});
 return t;
}
