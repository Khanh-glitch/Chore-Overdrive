import type { Game } from './game';
import type { Cleaned, Kind } from './world/mess';
import { blocked } from './world/room';

type Outcome = -1 | 0 | 1;
interface Question { q: string; options: [string, Outcome][] }
export const CALLS: Question[] = [
  {q:'Con đang làm gì đó?', options:[['Dạ con đang học bài',1],['Dạ… thở',0],['Đang leo rank mẹ ơi',-1]]},
  {q:'Sao ồn vậy con?', options:[['Hàng xóm khoan tường ạ',1],['Con đang hát',0],['Con đánh nhau với cục bụi',-1]]},
  {q:'Nồi cơm cắm chưa?', options:[['Cắm rồi, thơm lắm mẹ',1],['Nồi cơm nào ạ?',0],['Con cắm sạc điện thoại',-1]]},
  {q:'Áo quần rút vô chưa?', options:[['Con gấp gọn rồi ạ',1],['Trời có mưa đâu mẹ',0],['Nó tự bay vô rồi',-1]]},
  {q:'Mẹ nghe tiếng bát vỡ?', options:[['Phim ma đó mẹ',1],['Bát nhựa mà mẹ',0],['Còn đúng một cái thôi',-1]]},
  {q:'Dép tổ ong của mẹ đâu?', options:[['Con cất trên kệ rồi',1],['Mẹ đang mang mà?',0],['Con đang dùng làm vũ khí',-1]]},
  {q:'Mẹ về tới đầu hẻm rồi nha', options:[['Mẹ mua giúp con ly chè!',1],['Dạ… từ từ thôi mẹ',0],['Khoan! Đừng về!',-1]]},
  {q:'Cô giáo mới gọi cho mẹ', options:[['Cô khen con đó mẹ',1],['Cô nào ạ?',0],['Cô nói gì cũng xạo',-1]]},
];
const REPLY: Record<Outcome,string> = {1:'Ừ, ngoan. Mẹ ghé chợ thêm chút nha.',0:'…Ừ. Mẹ nghi lắm à nha.',[-1]:'MẸ VỀ LIỀN!!!'};
export interface MotherCallView {q:string;options:string[];left:number;outcome:Outcome|null;reply:string|null;change:string|null;ringing:boolean}
export interface MotherJobView {kind:'clean'|'kill'|'combo';n:number;p:number;left:number;total:number;state:'live'|'won'|'lost';reward:number}
export interface MotherExtraHud {motherCall:MotherCallView|null;sideJob:MotherJobView|null}
export const MOTHER_EXTRA_INIT: MotherExtraHud = {motherCall:null,sideJob:null};
export interface MotherMode {day:number;mode:string}
type CallState = {data:MotherCallView; order:Outcome[]; elapsed:number;reaction:number};
export const jobLabel=(j:MotherJobView)=>j.kind==='clean'?'Dọn '+j.n+' món rác / vết bẩn / chén đĩa':j.kind==='kill'?'Hạ '+j.n+' cục bụi biết chạy':'Đạt liên hoàn '+j.n;
export class MotherExtras {
  private call:CallState|null=null;
  private callAt=47;
  private job:MotherJobView|null=null;
  private jobAt=16;
  private jobResult=0;
  private jobNumber=0;
  private lastCall=-1;
  private shownCall='';
  private shownJob='';
  constructor(private g:Game,private awardCoins:(n:number)=>void=()=>{},private state:()=>MotherMode=()=>({day:1,mode:'classic'}),private onPenalty:(n:number)=>void=()=>{}){}
  reset() {
    this.call=null;this.callAt=47;this.lastCall=-1;this.shownCall='';
    this.job=null;this.jobAt=16;this.jobResult=0;this.jobNumber=0;this.shownJob='';
    this.g.set(MOTHER_EXTRA_INIT);
  }
  /** Call only during actual free-play, after existing SMS updates. False means caller now owns the frame. */
  playTick(dt:number,combo:number,eligible=true):boolean {
    if(dt<=0)return true;
    const {mode,day}=this.state();
    this.jobTick(dt,combo,eligible,mode,day);
    if(mode==='daily')return true;
    this.callAt-=dt;
    if(this.callAt>0 || this.g.time<18||!eligible||this.g.hud.s.phone||this.g.hud.s.card||this.job?.state==='live')return true;
    return !this.startCall();
  }
  /** Also useful for deterministic test entry. It never starts outside free play. */
  startCall():boolean {
    const g=this.g;
    if(g.hud.s.phase!=='play'||g.hud.s.phone||g.hud.s.card||this.call||g.hud.s.paused)return false;
    let n=g.rng.int(0,CALLS.length-1);
    if(n===this.lastCall)n=(n+1)%CALLS.length;this.lastCall=n;
    const opts=[...CALLS[n].options];
    for(let i=opts.length-1;i>0;i--){const j=g.rng.int(0,i);[opts[i],opts[j]]=[opts[j],opts[i]];}
    this.call={data:{q:CALLS[n].q,options:opts.map(o=>o[0]),left:7,outcome:null,reply:null,change:null,ringing:true},order:opts.map(o=>o[1]),elapsed:0,reaction:0};
    this.callAt=64+g.rng.next()*36;
    g.hero.go('idle',.12);g.hero.setFace('sweat');g.hero.prop(null);
    g.input.clear();g.input.eatTab=false;g.skippable=false;
    g.snd.message();g.set({phase:'call',phone:null,toast:null});
    this.publishCall();return true;
  }
  callTick(dt:number){
    const c=this.call;if(!c||dt<=0)return;
    if(c.data.outcome!==null){
      c.reaction-=dt;
      if(c.reaction<=0){this.call=null;this.shownCall='';this.g.set({motherCall:null});this.g.hero.prop('broom');this.g.hero.setFace('calm');this.g.resumePlay();}
      return;
    }
    c.elapsed+=dt;
    c.data.ringing=c.elapsed<.7;
    c.data.left=Math.max(0,7-Math.max(0,c.elapsed-.7));
    if(c.data.left<=0){this.answer(-1);return;}
    this.publishCall();
  }
  answer(pos:number){
    const c=this.call,g=this.g;
    if(!c||g.hud.s.phase!=='call'||g.hud.s.paused||c.data.outcome!==null||c.data.ringing)return;
    const value:Outcome=pos>=0&&pos<3?c.order[pos]:-1;
    c.data.outcome=value;c.data.reply=REPLY[value];c.reaction=2.1;
    if(value===1){g.time+=12;g.rage=Math.min(100,g.rage+30);g.snd.pick();g.hero.setFace('happy');c.data.change='+12 giây · +30 NỘ';}
    else if(value===0){g.time+=3;g.snd.ui();g.hero.setFace('sweat');c.data.change='+3 giây';}
    else{
      g.time=Math.max(3,g.time-9);let count=0;
      const kinds:Kind[]=['paper','can','tea','shirt','snack'];
      for(let i=0;i<220&&count<9;i++){
        const x=g.rng.range(-4.5,5.5),z=g.rng.range(-2.9,2.8);
        if(blocked(x,z,.25))continue;
        for(let j=0;j<kinds.length;j++)if(g.mess.litter(kinds[(count+j)%kinds.length],x,z,.7)){count++;break;}
      }
      this.onPenalty(count);g.hero.setFace('panic');g.snd.keys(.14);g.flash(.55,8);
      c.data.change='−9 giây · +'+count+' rác';
    }
    g.input.clear();g.sync();this.publishCall();
  }
  onClean(c:Cleaned){
    const j=this.job;
    if(j?.state!=='live')return;
    if(j.kind==='clean'&&!(c.cat==='litter'&&!c.kind))j.p++;
    if(j.kind==='kill'&&c.cat==='litter'&&!c.kind)j.p++;
  }
  private jobTick(dt:number,combo:number,eligible:boolean,mode:string,day:number){
    if(mode==='classic')return;
    const g=this.g,j=this.job;
    if(j?.state==='live'){
      j.left=Math.max(0,j.left-dt);
      if(j.kind==='combo')j.p=Math.max(j.p,combo);
      if(j.p>=j.n||!j.left){
        j.state=j.p>=j.n?'won':'lost';this.jobResult=2.8;this.jobAt=19;
        if(j.state==='won'){this.awardCoins(j.reward);g.time+=4;g.snd.pick();g.sync();}
      }
      this.publishJob();return;
    }
    if(j){this.jobResult-=dt;if(this.jobResult<=0){this.job=null;this.shownJob='';g.set({sideJob:null});}return;}
    this.jobAt-=dt;
    if(this.jobAt>0||g.time<22||g.hud.s.phone||!eligible)return;
    const kinds=['clean','kill','combo'] as const,kind=kinds[(this.jobNumber++ +day-1)%3];
    this.job={kind,n:kind==='clean'?12:kind==='kill'?2:18,p:0,left:14,total:14,state:'live',reward:8+day*2};
    this.publishJob();g.snd.message();
  }
  private publishCall(){if(!this.call)return;const d={...this.call.data,left:Math.ceil(this.call.data.left*10)/10};const k=JSON.stringify(d);if(k!==this.shownCall){this.shownCall=k;this.g.set({motherCall:d});}}
  private publishJob(){if(!this.job)return;const j={...this.job,p:Math.min(this.job.p,this.job.n),left:Math.ceil(this.job.left*10)/10};const k=JSON.stringify(j);if(k!==this.shownJob){this.shownJob=k;this.g.set({sideJob:j});}}
}
