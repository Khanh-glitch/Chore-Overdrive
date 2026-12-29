import * as THREE from 'three';
import type {Game} from '../game/game';
import {FAN,blocked,collide} from '../game/world/room';
import {build,box} from '../game/gfx/geo';
import {slipperParts} from '../game/actors/mom';
import {envMat,lineMat,toonMesh} from '../game/gfx/toon';
import {atlas} from '../game/gfx/textures';
import {HighWeb} from './web';
import {robotParts} from './robot';
import {ORDERS,type OrderDef} from './catalog';
import {Style,RANKS} from './style';
import {LINES,WHO} from '../tower/game/chat';
import {Rng} from '../game/core/math';
import {Chat,type Say} from './live-chat';
const objectives=[
 ['lau','Lướt lau 3 lần','slide',3],['chen','Rửa 6 cái chén','dish',6],['nhip','Đánh trúng 4 nhịp','beat',4],['nuoc','Dọn 3 vết bẩn','stain',3],['choi','Nện chổi 3 lần','slam',3],
 ['robo','Đá Bảy Rô 3 lần','kick',3],['bang','Cho robot bật tường 4 lần','bong',4],['robot','Cho robot ăn 6 món','robotEat',6],['sweep','Quét trúng 6 lần','sweep',6],['order','Hoàn thành 1 lời Mẹ dặn','order',1],
 ['web','Quét mạng nhện trên cao','web',1],['bounce','Nhún sofa 3 lần','bounce',3],['pet','Vuốt mèo một lần','pet',1],['ride','Cưỡi robot tổng 4 giây','rideSec',4],['fan','Đu quạt trần một lần','fan',1],['air','Dọn 6 món lúc đang bay','air',6],['rank','Lên hạng S','rankS',1],['combo','Liên hoàn 20','combo',1],['nobreak','Qua ngày không bể chén','nobreak',1],['early','Mở cửa sớm, dư 12 giây','early',1],['parcel','Nhận 2 gói quà','parcel',2],['slamAir','Nện chổi từ trên cao 3 lần','slamAir',3],['stomp','Đạp đầu 3 con bụi','stomp',3],
] as const;
export class FusionRound{
 evos=new Set<string>();storm=0;tiger=0;bolt=0;jet=0; private tip=new THREE.Vector3();
 style=new Style(); active=false; rankFlash=0; fever=0; beatStreak=0; beats=new Set<string>(); lastBeat=-999; elapsed=0;
 y=0; vy=0; ride=0; fan=0; age=0; angle=0; order:OrderDef|null=null;nextOrder=11; left=0; held=0;worked=0;
 quiet=0;note='';speaker='';noteT=0; obj=0;count=0;paid=false;lastContact=-2;lastKind='';lastRank=0;robot:THREE.Group;mark:THREE.Mesh;rand=new Rng(1);private lastRobot=0;web:HighWeb;private fanCd=0;private fanPulse=0;private jumpCd=0; private lastOrder=''; private robotVelocity=new THREE.Vector3();private robotBefore=new THREE.Vector3();private robotExpected=new THREE.Vector3();private robotNormal=new THREE.Vector3();private fanVelocity=new THREE.Vector3();private robotHits=0;private robotBounceCd=0;private robotKickCd=0;private airMotion=0;private maxRewardRank=0;private pulse=0;private ownAura=false;
 beam:THREE.Mesh;boxProp:THREE.Group;rain:THREE.LineSegments;slipper:THREE.Group;private slipperFrom=new THREE.Vector3();private slipperTo=new THREE.Vector3();private slipperT=0;private slipperMark:THREE.Mesh;
 livestream=new Chat();obj2=-1;count2=0;paid2=false;pendingOrder:OrderDef|null=null;private canQueue=true;
 lensCount=0;private lensT=0;private lensDone=false;private rideSeconds=0;private comboDone=false;private rankDone=false;private airAttacks=0;private slamPending=false;private landT=0;styleScore=0;
 constructor(public g:Game){this.web=new HighWeb(g.scene);this.robot=toonMesh(build(robotParts()),envMat(atlas()),lineMat({px:1.4}));this.mark=new THREE.Mesh(new THREE.RingGeometry(.27,.36,40),new THREE.MeshBasicMaterial({color:0xffc522,side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));this.mark.rotation.x=-Math.PI*.5;this.beam=new THREE.Mesh(new THREE.CylinderGeometry(.09,.33,1.35,14,1,true),new THREE.MeshBasicMaterial({color:0xffdc54,transparent:true,opacity:.21,side:THREE.DoubleSide,depthWrite:false}));
 this.boxProp=toonMesh(build([box(.48,.34,.37,.01,1).at(0,.17,0).paint(0xb98a58,0x744731),box(.09,.015,.39).at(0,.35,0).paint(0xefd49e),box(.20,.14,.007).at(.04,.18,.188).paint(0xfff6dc)]),envMat(atlas()),lineMat({px:1.3}));
 const pts:number[]=[];for(let i=0;i<65;i++){const x=-3.3+((i*41)%67)/67*3.6,y=((i*37)%61)/61*2.1+.28;pts.push(x,y,-3.55,x-.09,y-.28,-3.55);}const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));this.rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0x9ad1ef,transparent:true,opacity:.65}));
 this.slipper=toonMesh(build(slipperParts()),envMat(atlas()),lineMat({px:2.2}));this.slipper.scale.setScalar(2.1);this.slipperMark=new THREE.Mesh(new THREE.RingGeometry(.48,.62,32),new THREE.MeshBasicMaterial({color:0xff303b,side:THREE.DoubleSide,depthWrite:false}));this.slipperMark.rotation.x=-Math.PI/2;
 g.scene.add(this.robot,this.mark,this.beam,this.boxProp,this.rain,this.slipper,this.slipperMark);this.hideProps();this.robot.visible=false;}
 hideProps(){this.mark.visible=this.beam.visible=this.boxProp.visible=this.rain.visible=this.slipper.visible=this.slipperMark.visible=false;}
 get rageNeed(){return this.evos.has('vocuc')?65:100;}
 get objective(){return objectives[this.obj];}
 get secondary(){return this.obj2>=0?objectives[this.obj2]:null;}
 get rank(){return RANKS[this.style.rank];}
 reset(){this.active=false;this.web.off();if(this.g.mess)this.g.mess.dance=false;this.hideProps();this.releaseLens(false);this.lensDone=false;this.obj2=-1;this.count2=0;this.paid2=false;this.pendingOrder=null;this.canQueue=true;this.slipperT=0;this.comboDone=this.rankDone=false;this.rideSeconds=this.airAttacks=this.landT=this.styleScore=0;this.slamPending=false;this.fanCd=this.fanPulse=this.lastRobot=0;this.evos.clear();if(this.g.cat)this.g.cat.root.scale.setScalar(1.22);this.y=this.ride=this.fan=this.vy=0;this.robot.visible=this.mark.visible=false;this.robotVelocity.set(0,0,0);this.fanVelocity.set(0,0,0);this.robotHits=this.robotBounceCd=this.robotKickCd=this.maxRewardRank=this.pulse=this.airMotion=0;if(this.g.hero){this.g.hero.pos.y=0;this.g.hero.motionPose="ground";if(this.ownAura)this.g.hero.setAura(0);}this.ownAura=false;this.order=null;}
 start(){const ev=new Set(this.evos);this.reset();this.evos=ev;const g=this.g;this.storm=7;this.tiger=this.bolt=4;this.jet=1.3;g.cat.root.scale.setScalar(this.evos.has('ho')?1.68:1.22);this.active=true;this.style.reset();this.rankFlash=this.fever=this.beatStreak=this.elapsed=this.age=this.count=this.held=this.worked=this.lastRank=this.jumpCd=0;this.lastBeat=-999;this.lastContact=-2;this.lastKind=this.lastOrder='';this.beats.clear();this.paid=false;this.noteT=0;this.quiet=0;this.rand=new Rng((g.run?.seed??173)+(g.node?.row??0)*173+(g.node?.id.charCodeAt(g.node.id.length-1)??0));const allowed=objectives.map((o,i)=>({o,i})).filter(({o})=>(o[0]!=='web'||['ngu','net','kho'].includes(g.room.theme))&&(o[0]!=='bounce'||g.room.theme==='khach')&&(o[0]!=='early'||!!g.run));
 this.obj=g.mode==='daily'?this.rand.int(0,4):this.rand.pick(allowed.map(x=>x.i));
 if(g.mode!=='daily'){const q=allowed.filter(x=>x.o[2]!==objectives[this.obj][2]).map(x=>x.i);this.obj2=q.length?this.rand.pick(q):-1;}
 if(g.hud.s.liveOn&&g.mode!=='daily'){this.livestream.reset();this.livestream.say('start',true);}this.nextOrder=11;this.robot.visible=!g.boss.active;if(!g.boss.active)this.web.setup(g.room.theme);this.robot.position.set(1.2,.025,1.55);collide(this.robot.position,.28);}
 suspend(){if(!this.active)return;this.robot.visible=this.mark.visible=this.web.mesh.visible=false;this.g.mess.dance=false;this.hideProps();this.releaseLens(false);this.slipperT=0;this.y=this.ride=this.fan=this.vy=0;this.g.hero.motionPose="ground";if(this.ownAura)this.g.hero.setAura(0);this.ownAura=false;}
 resume(){if(!this.active)return;this.robot.visible=!this.g.boss.active;this.mark.visible=!!this.order;this.web.mesh.visible=this.web.live;}
 webHit(yaw:number,range:number){if(this.active&&this.web.hit(this.g.hero.pos,yaw,range)){this.reward(4);this.g.vfx.glints(this.web.mesh.position,11,.52,.09);this.g.snd.ding();this.contact('web',32);this.say('Út','Trên cao cũng sạch rồi!');}}
 say(src:string,words:string){this.speaker=src;this.note=words;this.noteT=3.4;}
 event(id:string){const k=({closet:'dust',party:'kara',delivery:'ship',blackout:'dark',karaoke:'kara',tet:'money',cat:'cat',parry:'parry',boss:'down'} as Record<string,string>)[id]??id;const lines=LINES[k];if(this.active&&lines){const [who,words]=this.rand.pick(lines);this.say(WHO[who].name,words);}}
 record(key:string,n=1){if(!this.active)return;
 if(!this.paid&&this.objective[2]===key){this.count+=n;if(this.count>=this.objective[3]){this.paid=true;this.reward(8);this.say('Ba','Xong việc phụ rồi! Ba để phần bánh cho con.');}}
 if(this.secondary&&!this.paid2&&this.secondary[2]===key){this.count2+=n;if(this.count2>=this.secondary[3]){this.paid2=true;this.reward(8);this.say('Ba','Thêm một việc nữa xong rồi!');}}
 }
 reward(n:number){if(this.g.run)this.g.addCoins(n);else this.g.gain(n);}
 liveSay(k:Say){if(this.g.hud.s.liveOn&&this.g.mode!=='daily')this.livestream.say(k);}
 comboMilestone(value:number){if(value>=20&&!this.comboDone){this.comboDone=true;this.record("combo");}}
 clean(k:string){if(!this.active)return;this.record(k);if(this.g.mode!=='daily')this.styleScore+=Math.round((this.style.mult-1)*16);if(this.y>.25)this.record('air');if(k==='dish'&&this.elapsed-this.lastContact>.38)this.contact('wash',18);}
 contact(k:string,pts:number){if(!this.active||this.g.hud.s.phase!=='play'||(k===this.lastKind&&this.elapsed-this.lastContact<.24))return;this.lastContact=this.elapsed;this.lastKind=k;this.style.add(k,pts);this.record(k);const liveMap:Record<string,Say>={kick:'robot',bong:'robot',robotEat:'robot',ride:'ride',stomp:'stomp',bounce:'sofa',slamAir:'slam',fan:'fan',web:'web',flick:'roach',order:'good'};if(liveMap[k])this.liveSay(liveMap[k]);if(this.style.rank>=4&&!this.rankDone){this.rankDone=true;this.record('rankS');}
 const beat=this.g.music.beat();if(beat&&beat.index!==this.lastBeat){if(beat.off<=.105){this.beatStreak++;this.beats.add(k);this.lastBeat=beat.index;this.record('beat');if(this.beatStreak>=3&&this.beats.size>=2&&this.fever<=0){this.fever=5;this.beatStreak=0;this.beats.clear();this.g.snd.fanfare();this.liveSay('fever');this.g.vfx.words.emit('FEVER!',{x:this.g.hero.pos.x,y:2.25,z:this.g.hero.pos.z},{h:.64,fill:'#ffd426',life:.85});this.pulse=0;this.say('Anh Hai','Trúng phách rồi! Dọn khi đang lên lửa để thêm kinh nghiệm.');this.g.gain(8);}}else if(beat.off>.17){this.beatStreak=0;this.beats.clear();}}
 if(this.style.rank>this.lastRank){this.rankFlash=1.25;this.g.gain(2+this.style.rank);if(this.style.rank>this.maxRewardRank){this.maxRewardRank=this.style.rank;this.liveSay("rank");if(this.g.mode!=='daily'&&this.style.rank>=2)this.reward(this.style.rank*2);this.g.snd.glint();this.g.vfx.words.emit(this.rank.id+'!',{x:this.g.hero.pos.x,y:2.15,z:this.g.hero.pos.z},{h:.48,fill:this.rank.col,life:.65});}if(this.style.rank>=4)this.g.ach('fusion_style');}this.lastRank=this.style.rank;}
 airStrike(index:number){if(this.y>.22&&this.fan<=0&&this.ride<=0){this.airAttacks++;if(index===2||this.airAttacks%2===0){this.vy=Math.min(this.vy,-7.5);this.slamPending=true;this.g.vfx.words.emit('GIÃ!',{x:this.g.hero.pos.x,y:1.4,z:this.g.hero.pos.z},{h:.37,fill:'#ffd426',life:.43});}else this.vy=Math.max(-.8,this.vy);}else this.airAttacks=0;}
 // One of Main's existing flying roaches may land on the lens. Never spawn an extra enemy or alter the cleanliness weight.
 private tickLens(dt:number){const g=this.g;let e=g.enemyPort.lens;if(!e&&!this.lensDone&&g.mode!=='daily'&&this.elapsed>12&&g.time>12&&!g.boss.active&&!g.hud.s.sideJob&&this.y<.1){e=g.enemyPort.active.find(e=>e.kind==='roach'&&e.st==='fly'&&Math.hypot(e.p.x-g.hero.pos.x,e.p.z-g.hero.pos.z)<1.1)??null;if(e){g.enemyPort.lens=e;e.g.visible=false;this.lensCount=5;this.lensT=4.6;this.lensDone=true;g.snd.poof(.55);g.rig.shake(.65);g.toast('Nó đậu lên màn hình!','Bấm quét để hất ra');}}
 if(e){this.lensT-=dt;if(this.lensT<=0)this.releaseLens(false);}
 }
 flick(){if(!this.lensCount)return false;this.lensCount--;this.g.snd.slap();this.g.rig.shake(.25);if(!this.lensCount)this.releaseLens(true);return true;}
 private releaseLens(earned:boolean){const g=this.g,e=g.enemyPort?.lens;if(e){g.enemyPort.lens=null;e.g.visible=true;e.p.copy(g.hero.pos).setY(.18);e.p.z+=.85;collide(e.p,.32);e.st='stun';e.t=-.8;e.v.set(0,0,0);if(earned){g.snd.throwIt();this.contact('flick',26);}}this.lensCount=this.lensT=0;}
 kick(yaw:number,range:number,half:number,power=1){if(!this.active||!this.robot.visible||this.ride>0||this.fan>0||this.robotKickCd>0||this.y>.6)return false;
 const p=this.g.hero.pos,v=this.robot.position,dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz);
 const rel=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,dz)-yaw),Math.cos(Math.atan2(dx,dz)-yaw)));
 if(d>range+.22||(d>.72&&rel>half))return false;
 const a=d>.08?Math.atan2(dx,dz):yaw;this.robotVelocity.set(Math.sin(a),0,Math.cos(a)).multiplyScalar(Math.min(13,10.7*power));this.robotKickCd=.18;this.robotHits=0;this.g.snd.hit(.65);this.g.vfx.words.emit('BENG!',{x:v.x,y:.5,z:v.z},{h:.34,fill:'#fff1af',life:.45});this.g.vfx.rings.emit(v,.58,[1,.76,.26],.27);this.contact('kick',25);return true;
 }
 private roll(dt:number){const g=this.g,v=this.robot.position,b=this.robotVelocity;this.robotKickCd-=dt;this.robotBounceCd-=dt;
 if(b.lengthSq()>.6){const steps=Math.max(1,Math.ceil(b.length()*dt/.16)),step=dt/steps;
 for(let i=0;i<steps;i++){this.robotBefore.copy(v);v.addScaledVector(b,step);this.robotExpected.copy(v);
 if(collide(v,.29)){const n=this.robotNormal.copy(v).sub(this.robotExpected).setY(0);if(n.lengthSq()>.000001){n.normalize();const q=b.dot(n);if(q<0){b.addScaledVector(n,-2*q).multiplyScalar(.90);if(this.robotBounceCd<=0){const chain=++this.robotHits;this.robotBounceCd=.12;g.snd.hit(.42);g.vfx.words.emit(chain===3?'BA BĂNG!':'BOONG!',{x:v.x,y:.63,z:v.z},{h:chain===3?.55:.32,fill:chain===3?'#ffd426':'#fff6e6',life:.55});g.vfx.hitFx(v,.58);this.contact('bong',12);if(chain===3){this.reward(3);this.say('Bảy Rô','Ba băng luôn!');}}}}}
 }
 b.multiplyScalar(Math.exp(-dt*.39));this.robot.rotation.y=Math.atan2(b.x,b.z);
 if(this.elapsed-this.lastRobot>.12){this.lastRobot=this.elapsed;const n=g.passive(()=>g.mess.slide(v,.58,true));if(n){this.contact('robotEat',Math.min(24,5*n));if(n>1)this.record('robotEat',n-1);g.vfx.puffs.emit(v,{n:2,size:.1,spread:.14,vel:.7,up:.3,life:.27});}}
 }else{b.set(0,0,0);const d=dt*.58;v.x+=Math.sin(this.angle)*d;v.z+=Math.cos(this.angle)*d;if(collide(v,.28))this.angle+=1.7;else this.angle+=dt*.12;this.robot.rotation.y=this.angle;}
 }
 private chooseOrder(exclude=''){const g=this.g;const pool=ORDERS.filter(o=>o.id!==this.lastOrder&&o.id!==exclude&&(g.room.theme==='khach'||!['remote','tivi','meo','cay'].includes(o.id)));
 if(!pool.length)return null;
 const o=this.rand.pick(pool),pos=new THREE.Vector3(o.x,0,o.z);collide(pos,.33);
 if(blocked(pos.x,pos.z,.28))return null;return {...o,x:pos.x,z:pos.z};
 }
 private activateOrder(o:OrderDef,queued=false){this.order=o;this.lastOrder=o.id;this.left=15;this.held=0;this.canQueue=!queued;this.mark.position.set(o.x,.04,o.z);this.beam.position.set(o.x,.70,o.z);this.boxProp.position.set(o.x,0,o.z);this.mark.visible=true;this.beam.visible=true;this.boxProp.visible=!!o.box;this.rain.visible=!!o.rain;if(o.rain)this.g.snd.gust();this.g.snd.message();this.say('Mẹ',o.ask);}
 startOrder(){const g=this.g;if(!this.active||g.boss.active||this.order)return;const o=this.chooseOrder();if(!o){this.nextOrder=4;return;}this.activateOrder(o);}
 effects(dt:number){const g=this.g,p=g.hero.pos;
 if(this.evos.has('bao')&&(this.storm-=dt)<=0){this.storm=7;g.passive(()=>g.mess.magnet(p,5,9));g.vfx.rings.emit(p,4.8,[.55,1,.82],.52);}
 if(this.evos.has('hoa')&&(this.jet-=dt)<=0){this.jet=2.1;const v=this.robot.position,a=this.ride>0?g.hero.yaw:this.robot.rotation.y;for(const bias of [-.24,0,.24]){this.tip.set(v.x+Math.sin(a+bias)*1.15,.16,v.z+Math.cos(a+bias)*1.15);g.vfx.bubbles(this.tip,4,.3,.055);g.passive(()=>g.mess.wipeNear(this.tip,.76,1));}}
 if(this.evos.has('ho')&&(this.tiger-=dt)<=0){this.tiger=4;for(const e of g.enemyPort.active){if(e.p.distanceTo(g.cat.pos)<2.4&&!e.king){e.t=-.55;g.enemyPort.hit(e,2,e.p.clone().sub(g.cat.pos).setY(0).normalize());g.vfx.hitFx(e.p,.58);}}}
 if(this.evos.has('loi')&&(this.bolt-=dt)<=0){this.bolt=4;const targets=g.enemyPort.active.filter(e=>e.p.distanceToSquared(p)<38).sort((a,b)=>a.p.distanceToSquared(p)-b.p.distanceToSquared(p)).slice(0,3);let prev=p;for(const e of targets){for(let j=1;j<=4;j++){this.tip.lerpVectors(prev,e.p,j/4).setY(.45+(j%2)*.2);g.vfx.glints(this.tip,1,.05,.1);}g.enemyPort.hit(e,1,e.p.clone().sub(prev).setY(0).normalize());prev=e.p;}}}
 update(dt:number,move:{x:number;y:number;l:number}){if(!this.active)return;const g=this.g,h=g.hero,p=h.pos;this.elapsed+=dt;this.age+=dt;this.quiet=Math.max(0,this.quiet-dt);this.jumpCd-=dt;this.fanCd-=dt;this.rankFlash=Math.max(0,this.rankFlash-dt);this.fever=Math.max(0,this.fever-dt);this.noteT=Math.max(0,this.noteT-dt);this.style.update(dt*(g.mode==='week'&&g.save.hat==='vuong'?.75:1));
 const locked=!!g.hud.s.sideJob||!!g.hud.s.motherCall||g.boss.active;
 if(g.hud.s.liveOn&&g.mode!=='daily')this.livestream.tick(dt,this.style.rank,g.hud.s.combo,this.fever>0);
 if(!locked&&g.mode!=='daily'&&this.order&&!this.pendingOrder&&this.canQueue&&this.left<8&&g.time>22){this.pendingOrder=this.chooseOrder(this.order.id);this.canQueue=false;if(this.pendingOrder){g.snd.message();this.say('Mẹ','Mà còn nữa: '+this.pendingOrder.ask);}}

 if(!locked){if(!this.order){this.nextOrder-=dt;if(this.nextOrder<=0)this.startOrder();}else{this.left-=dt;const o=this.order,d=Math.hypot(p.x-o.x,p.z-o.z);this.held=d<.76&&this.y<.15&&h.act!=='atk'&&h.act!=='dash'?this.held+dt:0;this.mark.scale.setScalar(1+.10*Math.sin(this.elapsed*6));
 if(this.held>=o.hold||this.left<=0){if(this.held>=o.hold){this.worked++;this.reward(10);g.snd.ding();this.say('Con',o.done);this.contact('order',45);if(this.worked===2)g.ach('fusion_order');if(o.box)this.record('parcel');}
 else if(g.mode!=='daily'){this.style.drop(60);g.snd.message();g.toast('Mẹ dặn mà không làm!','Dép đang trên đường tới • né ra!');this.slipperFrom.set(Math.max(-5,p.x-3),1.6,p.z-1);this.slipperTo.copy(p).setY(.10);this.slipperMark.position.copy(p).setY(.04);this.slipperMark.visible=true;this.slipperT=1.15;}
 this.order=null;this.mark.visible=false;this.nextOrder=18;const queued=this.pendingOrder;this.pendingOrder=null;if(queued&&g.time>8)this.activateOrder(queued,true);}
 }}this.mark.visible=this.beam.visible=!!this.order&&!locked;this.boxProp.visible=!!this.order?.box&&!locked;this.rain.visible=!!this.order?.rain&&!locked;
 if(this.rain.visible)this.rain.position.y=-((this.elapsed*1.3)% .25);
 if(this.slipperT>0){this.slipperT=Math.max(0,this.slipperT-dt);const k=1-this.slipperT/1.15;this.slipper.visible=k>.28;this.slipper.position.lerpVectors(this.slipperFrom,this.slipperTo,Math.max(0,(k-.28)/.72));this.slipper.position.y+=Math.sin(k*Math.PI)*.68;this.slipper.rotation.set(k*12,k*16,k*9);
 if(this.slipperT<=0){this.slipper.visible=this.slipperMark.visible=false;if(Math.hypot(p.x-this.slipperTo.x,p.z-this.slipperTo.z)<.64&&this.y<.38)g.hurt(this.slipperFrom,1,false,true);g.vfx.hitFx(this.slipperTo,.7);}
 }
 this.tickLens(dt);
 this.effects(dt);g.mess.dance=this.fever>0&&g.mode!=="daily";
 if(this.fever>0||this.style.rank>=3){const c=this.fever>0?[1,.71,.16] as [number,number,number]:[.8,.45,.99] as [number,number,number];g.hero.setAura(this.fever>0?.35:.12,c);this.ownAura=true;
  this.pulse-=dt;if(this.fever>0&&this.pulse<=0){this.pulse=.4;g.vfx.rings.emit(p,.85,[1,.75,.18],.34);g.vfx.glints(p,3,.45,.06);}
 }else if(this.ownAura){g.hero.setAura(0);this.ownAura=false;}
 const toys=this.robot.visible&&!g.boss.active;if(!toys){this.ride=this.fan=0;}
 if(g.input.take('jump',240)&&this.jumpCd<=0){if(this.ride>0||this.fan>0){if(this.fan>0){this.fanCd=14;const a=this.elapsed*7.8;this.fanVelocity.set(Math.cos(a)*3.4,0,-Math.sin(a)*3.4);}this.ride=this.fan=0;this.vy=2.4;this.jumpCd=.6;this.airMotion=.3;}else if(this.y<.04){const sofa=toys&&g.room.theme==='khach'&&p.x<-4.45&&p.z>-1.95&&p.z<1.52;
 if(toys&&Math.hypot(p.x-this.robot.position.x,p.z-this.robot.position.z)<.92){this.ride=5.5;this.robotVelocity.set(0,0,0);this.say('Robot hút bụi','Bám chắc! C để xuống');this.contact('ride',24);}
 else{this.vy=sofa?6.3:4.7;this.g.snd.dash();if(sofa){this.record("bounce");this.contact("bounce",24);g.vfx.rings.emit(p,.68,[1,.65,.22],.32);g.vfx.words.emit("BOING!",{x:p.x,y:1.05,z:p.z},{h:.34,fill:"#ffe09c",life:.55});}if(sofa)this.say('Ghế lò xo','Nhún sofa • lướt trên không tới quạt');}}}
 if(this.ride>0){this.ride-=dt;this.rideSeconds+=dt;if(this.rideSeconds>=1){this.rideSeconds-=1;this.record("rideSec");}this.robotVelocity.set(0,0,0);p.x+=move.x*dt*1.1;p.z+=move.y*dt*1.1;collide(p,.28);this.robot.position.set(p.x,.025,p.z);this.robot.rotation.y=h.yaw;this.y=.14;this.vy=0;if(this.elapsed-this.lastRobot>.22){this.lastRobot=this.elapsed;g.passive(()=>g.mess.slide(p,.65,true));}}
 else{if(toys)this.roll(dt);if(this.fan>0){this.fan-=dt;this.fanPulse-=dt;const a=this.elapsed*7.8;
 if(this.fanPulse<=0){this.fanPulse=.32;const r=1.45+1.8*(1-this.fan/1.55);this.tip.set(FAN.x,.05,FAN.z);g.passive(()=>{g.mess.magnet(this.tip,r,4);g.mess.wipeNear(this.tip,r,.4);});g.vfx.rings.emit(this.tip,r,[.58,.93,1],.4);}p.set(FAN.x+Math.sin(a)*.57,0,FAN.z+Math.cos(a)*.57);h.yaw=a;this.y=FAN.y-1.7*h.root.scale.y-.07;this.vy=0;if(this.fan<=0){this.fanCd=14;this.vy=.9;this.jumpCd=.7;this.fanVelocity.set(Math.cos(a)*3.4,0,-Math.sin(a)*3.4);this.airMotion=.48;}}
 else{const was=this.y;this.vy-=12*dt;this.y=Math.max(0,this.y+this.vy*dt);if(this.airMotion>0){this.airMotion-=dt;p.addScaledVector(this.fanVelocity,dt);collide(p,.28);this.fanVelocity.multiplyScalar(Math.exp(-dt*4));}if(!this.y){if(was>.03&&this.slamPending&&!g.boss.active){this.slamPending=false;this.landT=.25;g.snd.smash();this.tip.copy(p).setY(.06);g.vfx.rings.emit(this.tip,1.2,[1,.69,.23],.32);g.mess.strike(this.tip,0,1.05,4,1,.7);g.enemyPort.strike(p,this.tip.set(0,0,1),1.05,1,Math.PI);this.contact('slamAir',28);}else if(was>.03&&!g.boss.active&&this.vy<-3&&g.mess.bunnies.length){
 const b=g.mess.bunnies.find(b=>!b.big&&Math.hypot(b.p.x-p.x,b.p.z-p.z)<.41);
 if(b){g.mess.hurtBunny(b,2,p);this.g.snd.hit(.8);this.g.vfx.words.emit('BỤP!',{x:p.x,y:.7,z:p.z},{h:.38,fill:'#ffd426',life:.48});this.contact('stomp',19);this.y=.09;this.vy=2.8;}
 }this.airAttacks=0;this.slamPending=false;if(was>.03&&this.vy<-3){g.vfx.puffs.emit(p,{n:4,size:.13,spread:.22,vel:1,up:.4,life:.35});g.snd.step(1.1);}if(!this.y)this.vy=0;}
 if(toys&&this.y>.55&&this.fanCd<=0&&this.jumpCd<=0&&Math.hypot(p.x-FAN.x,p.z-FAN.z)<.82){this.fan=1.55;this.fanPulse=0;g.snd.gust();g.ach('fusion_fan');this.say('Quạt trần','C để buông tay');this.contact('fan',38);}}}
 this.landT=Math.max(0,this.landT-dt);p.y=this.y;h.motionPose=this.ride>0?"surf":this.fan>0?"hang":this.y>.035?"air":this.landT>0&&move.l<.2?"land":"ground";h.motionV=this.vy;if(this.fan>0)h.prop(null);}
}
