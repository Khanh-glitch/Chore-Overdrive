import * as THREE from 'three';
import type {Game} from './game';
import {box, build} from './gfx/geo';
import {caster, charMat, lineMat, toonMesh, LAYER_DYN} from './gfx/toon';
import {blocked, RX0,RX1,RZ0,RZ1} from './world/room';
import type {Kind} from './world/mess';
import {PAL} from './gfx/vfx';

export type ExtraEventKind='closet'|'party'|'delivery'|'blackout'|'karaoke'|'boba'|'tet';
const events:ExtraEventKind[]=['closet','boba','party','delivery','blackout','karaoke','tet'];
const pickups=['time','rage','coin'] as const;
type Pickup=typeof pickups[number];
type Parcel={obj:THREE.Group; life:number; age:number; benefit:Pickup; x:number; z:number};
const at=new THREE.Vector3();

/** Supplements the exact original's events without replacing its apartment, actors, input, or scene. */
export class ExtraEvents {
  private next=34;
  private order:ExtraEventKind[]=[];
  private index=0;
  private dark=0;
  private karaoke=0;
  private darkness=0;
  private beat=0;
  private toastId=-1;
  private toastTime=0;
  private parcels:Parcel[]=[];
  private amount={value:0};
  private center={value:new THREE.Vector2(.5,.5)};
  /** Endless/Daily can set this to award real mode currency; Classic uses a rage bonus. */
  awardCoins:((n:number)=>void)|null=null;
  constructor(private g:Game){
    const p=g.pipe, final=p.final;
    // Install before native warm() compiles final post shader. Active only on the normal play image.
    const source=final.fragmentShader;
    const inject='  c=mix(c,uFlash.rgb,uFlash.a);';
    if(!source.includes(inject))throw new Error('ExtraEvents: incompatible original final shader');
    final.fragmentShader=source.replace('varying vec2 vUv;','varying vec2 vUv;\nuniform float uEventBlackout; uniform vec2 uEventCenter;')
      .replace(inject,`  if(uEventBlackout>.001){
        float radius=length((uv-uEventCenter)*vec2(uAsp,1.));
        float edge=smoothstep(.10,.32,radius);
        c=mix(c,c*mix(vec3(1.),vec3(.10,.14,.26),edge),uEventBlackout);
      }
${inject}`);
    p.u.uEventBlackout=this.amount; p.u.uEventCenter=this.center;
    final.uniforms.uEventBlackout=this.amount;final.uniforms.uEventCenter=this.center; final.needsUpdate=true;
    const geo=build([
      box(.34,.27,.33,.018).paint(0xd6a367,0xaa7040),
      box(.09,.018,.35,.006).at(0,.143,0).paint(0xffe6b4,0xc5a17d),
      box(.09,.275,.009,.003).at(0,0,.169).paint(0xffe6b4,0xc5a17d),
      box(.12,.008,.10,.004).at(.08,.148,.063).paint(0xfffff5,0xf0d3a0),
    ]);
    const mat=charMat({light:g.hero.light}), line=lineMat({px:2.2});
    for(let i=0;i<4;i++){
      const obj=toonMesh(geo,mat,line);
      // Included in native load warm pass, hidden upon initial toTitle/reset.
      obj.position.set(i*.42-.63,.35,-.3);
      g.scene.add(caster(obj,LAYER_DYN));
      this.parcels.push({obj,life:0,age:0,benefit:'time',x:0,z:0});
    }
  }
  get rageMultiplier(){return this.karaoke>0?1.5:1;}
  get blackoutRemaining(){return this.dark;}
  /** Day-long power cut (roguelite modifier). */
  setBlackout(s:number){this.dark=s;}
  get activePickups(){return this.parcels.filter(p=>p.life>0).length;}
  reset(){
    this.next=34; this.order=[]; this.index=0; this.dark=0; this.karaoke=0; this.darkness=0; this.beat=0; this.toastId=-1; this.toastTime=0; this.amount.value=0;
    for(const p of this.parcels){p.life=0;p.age=0;p.obj.visible=false;}
  }
  dispose(){
    const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();
    for(const p of this.parcels){p.obj.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)}});p.obj.removeFromParent();}
    for(const m of mats)m.dispose();for(const geo of geos)geo.dispose();this.parcels=[];
  }
  private spot(cx=0,cz=0,spread=5,r=.22):[number,number]|null {
    const g=this.g;
    for(let i=0;i<45;i++){
      const x=Math.max(RX0+r,Math.min(RX1-r,cx+g.rng.range(-spread,spread))),z=Math.max(RZ0+r,Math.min(RZ1-r,cz+g.rng.range(-spread,spread)));
      if(!blocked(x,z,r))return [x,z];
    }
    return null;
  }
  private drop(kind:Kind,cx:number,cz:number,spread:number,n:number){
    for(let i=0;i<n;i++){const s=this.spot(cx,cz,spread);if(s)this.g.mess.litter(kind,s[0],s[1],this.g.rng.range(.65,1.3))}
  }
  private float(text:string,x:number,z:number,fill='#ffe2ad'){
    this.g.vfx.words.emit(text,{x,y:1.45,z},{h:.45,fill,life:.9});
  }
  private parcelWave(n:number,kind?:Pickup) {
    const g=this.g;
    for(let i=0;i<Math.min(n,this.parcels.length);i++){
      const p=this.parcels.find(x=>x.life<=0), s=this.spot(g.hero.pos.x,g.hero.pos.z,2.7,.25);
      if(!p||!s)break;
      p.life=10;p.age=0;p.x=s[0];p.z=s[1];p.benefit=kind??pickups[i%pickups.length]!;
      p.obj.visible=true;p.obj.position.set(p.x,1.5,p.z);
      this.float(p.benefit==='time'?'+4 GIÂY':p.benefit==='rage'?'+12 NỘ':'LÌ XÌ!',p.x,p.z,'#ffdf55');
    }
  }
  trigger(id:ExtraEventKind) {
    this.g.fusion?.event(id);
    const g=this.g;
    if(g.hud.s.phase!=='play')return;
    switch(id) {
      case 'closet':
        g.toast('TỦ ĐỒ SẬP!','Quần áo lại rơi ra'); this.drop('shirt',-3,-1,1.9,3);this.drop('sock',-3,-1,2,3);
        g.snd.thud(.6);this.float('RẦM!',-3,-1);g.vfx.puffs.emit({x:-3,y:.25,z:-1},{n:8,size:.22,spread:.5,pal:PAL.soot});break;
      case 'party':
        g.toast('ĐÁM BẠN GHÉ CHƠI!','Ăn xong… chẳng ai dọn');this.drop('pizza',0,1,3,2);this.drop('snack',0,1,3,3);this.drop('can',0,1,3,2);g.snd.drop();break;
      case 'delivery':
        g.toast('SHIPPER TỚI!','Nhặt quà trong 10 giây, nhớ dọn vỏ hộp');this.parcelWave(4);this.drop('paper',-2.7,2,2,3);g.snd.message();break;
      case 'blackout':
        this.dark=11;g.toast('CÚP ĐIỆN!','Đèn pin theo bạn trong 11 giây');g.snd.click();
        this.float('TÁCH!',g.hero.pos.x,g.hero.pos.z,'#f8f4ff');break;
      case 'karaoke':
        this.karaoke=12;this.beat=0;g.toast('HÀNG XÓM HÁT KARAOKE!','Nộ khí ×1,5 trong 12 giây');g.snd.message();break;
      case 'boba':
        g.toast('TRÀ SỮA ĐỔ!', 'Lau sạch những vết dính mới');this.drop('tea',2,-.6,3,3);
        for(let i=0;i<3;i++){const s=this.spot(1.5,-.4,3,.35);if(s)g.mess.stain(s[0],s[1],.42,1)}
        g.snd.drop();break;
      case 'tet':
        g.toast('LÌ XÌ BẤT NGỜ!','Nhặt quà trong 10 giây');this.parcelWave(4,'coin');g.snd.ding();break;
    }
  }
  update(dt:number) {
    const g=this.g;
    if(g.hud.s.phase!=='play'||dt<=0)return;
    const wasDark=this.dark>0;
    this.dark=Math.max(0,this.dark-dt);this.karaoke=Math.max(0,this.karaoke-dt);
    this.darkness+=( (this.dark>0?1:0)-this.darkness)*Math.min(1,dt*7);
    if(wasDark&&this.dark===0)g.snd.click();
    if(this.karaoke>0){this.beat-=dt;if(this.beat<=0){this.beat=.9;this.float('♪ ♫',-4.9,-1.7,'#ffd1e6')}}
    for(const p of this.parcels){
      if(p.life<=0)continue;
      p.life-=dt;p.age+=dt;
      p.obj.rotation.y+=dt*1.5;
      p.obj.position.y=.26+Math.max(0,1.2-p.age*3.8)+Math.sin(p.age*6)*.045;
      const expires=p.life<=0;
      if(!expires&&p.age>.35&&Math.hypot(g.hero.pos.x-p.x,g.hero.pos.z-p.z)<.62){
        if(p.benefit==='time'){g.time+=4;this.float('+4 GIÂY',p.x,p.z)}
        else if(p.benefit==='coin'&&this.awardCoins){this.awardCoins(6);this.float('+6 XU',p.x,p.z)}
        else{g.gain(12);this.float('+12 NỘ',p.x,p.z)}
        g.snd.ding();g.fusion?.record('parcel');p.life=0;
      } else if(p.life<2){p.obj.visible=Math.floor(p.life*8)%2===0;}
      if(p.life<=0){p.life=0;p.obj.visible=false;}
    }
    // The original UI keeps the last toast object after its 2.7s CSS animation.
    // Gate on its age, not on object presence (which would block every scheduled event).
    const toast=g.hud.s.toast?.id??-1;
    if(toast!==this.toastId){this.toastId=toast;this.toastTime=toast<0?0:2.7;}
    else this.toastTime=Math.max(0,this.toastTime-dt);
    this.next-=dt;
    if(this.next<=0 && g.time>20 && !g.hud.s.phone && !g.hud.s.card && this.toastTime<=0){
      if(!this.order.length||this.index>=this.order.length){this.order=g.rng.shuffle([...events]);this.index=0;
        const fav=({ngu:'closet',net:'blackout',nhau:'karaoke',kho:'delivery',tet:'tet'} as Record<string,ExtraEventKind>)[g.room.theme];if(fav){const at=this.order.indexOf(fav);if(at>0)[this.order[0],this.order[at]]=[this.order[at],this.order[0]];}}
      const id=this.order[this.index++]!;
      this.trigger(id);this.next=g.rng.range(32,42);
    }
  }
  visual(){
    const g=this.g;
    this.amount.value=g.hud.s.phase==='play'?this.darkness:0;
    at.copy(g.hero.pos);at.y+=.55;
    this.center.value.set(...g.uv(at));
  }
}
