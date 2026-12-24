import {Rng} from './core/math';
import {UPGRADES, SITUATIONS, type Upgrade} from './upgrades';
import type {Cleaned, MessMod} from './world/mess';
export type Mode = 'classic'|'endless'|'daily';
export type Weapon = 'broom'|'pan';
export type Perk = 'chan'|'noky'|'lixi'|'doi'|'gio'|'ninh';
export const PERKS = [
 {id:'chan' as const,name:'Chân Thoăn Thoắt',desc:'+6% tốc độ chạy',cost:[100,260,560]},
 {id:'noky' as const,name:'Máu Dọn Dẹp',desc:'+12% Nộ nhận',cost:[150,340,720]},
 {id:'lixi' as const,name:'Lì Xì Đầu Năm',desc:'+15% xu nhận được',cost:[140,360,800]},
 {id:'doi' as const,name:'Cãi Lý',desc:'+1 lượt đổi thẻ/ván',cost:[90,220,480]},
 {id:'gio' as const,name:'Mẹ Tám Chuyện',desc:'+4 giây/ngày',cost:[160,380,760]},
 {id:'ninh' as const,name:'Nịnh Mẹ Tuyệt Kỹ',desc:'Tha lần đếm thứ ba, một lần mỗi ván',cost:[900]}
];
export interface MetaReport {day:number;pct:number;goal:number;pass:boolean;coins:number;earned:number;strikes:number;done:boolean;perfect:boolean}
export interface RoundPlan {seed:number;time:number;goal:number;mod:MessMod}
export interface ShopItem {id:string;name:string;desc:string;icon:string;cost:number;bought:boolean;upgrade?:Upgrade}
export interface Purchase {upgrade?:Upgrade;time?:number;weapon?:'pan';strikeRemoved?:boolean;reroll?:boolean;durian?:number}
type Save = {coins:number;perks:Record<Perk,number>;pan:boolean;bestDay:number;bestDaily:Record<string,number>};
export interface MetaView {mode:Mode;day:number;strikes:number;coins:number;bank:number;weapon:Weapon;goal:number;report:MetaReport|null;durian:number;rerolls:number;perks:Record<Perk,number>;bestDay:number;ownedPan:boolean}
const KEY='mch-funny-meta-v1';
const fresh=():Save=>({coins:0,perks:{chan:0,noky:0,lixi:0,doi:0,gio:0,ninh:0},pan:false,bestDay:0,bestDaily:{}});
const dayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function hash(s:string){let h=2166136261;for(const c of s){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0}
function load():Save{try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(!d)return fresh();const b=fresh();for(const p of PERKS)b.perks[p.id]=Math.max(0,Math.min(p.cost.length,Math.floor(Number(d.perks?.[p.id])||0)));b.coins=Math.max(0,Math.floor(Number(d.coins)||0));b.bestDay=Math.max(0,Math.floor(Number(d.bestDay)||0));b.pan=!!d.pan;b.bestDaily=d.bestDaily&&typeof d.bestDaily==='object'?d.bestDaily:{};return b}catch{return fresh()}}
export class ChoreMeta {
 mode:Mode='classic';day=1;strikes=0;coins=0;weapon:Weapon='broom';durian=0;rerolls=0;cleaned=0;
 private save=load();private seed=0;private attempt=0;private ended=false;private forgiven=false;private extraTime=0;private report:MetaReport|null=null;private stock:ShopItem[]|null=null;private purchasedUp=new Set<string>();private today=dayKey();
 get perks(){return this.mode==='daily'?fresh().perks:this.save.perks}
 begin(mode:Mode='classic',seed?:number){this.mode=mode;this.today=dayKey();this.seed=mode==='daily'?hash(this.today):seed??(Math.random()*0x7fffffff)|0;this.day=1;this.attempt=0;this.strikes=this.coins=this.durian=this.cleaned=this.extraTime=0;this.weapon=mode==='endless'&&this.save.pan?'pan':'broom';this.rerolls=this.perks.doi;this.ended=this.forgiven=false;this.report=this.stock=null;this.purchasedUp.clear()}
 plan():RoundPlan {const seed=(this.seed+Math.imul(this.day,1009)+Math.imul(this.attempt,65537))|0; const r=new Rng(seed);const sit=SITUATIONS[r.int(0,SITUATIONS.length-1)];const scale=Math.min(1.3,1+.025*(this.day-1));return {seed,time:Math.min(96,58+this.day*3.5)+this.perks.gio*4+this.extraTime-(sit.time===160?12:0),goal: Math.round(Math.min(.9,.6+(this.day-1)*.025)*100),mod:{...sit.mod,litter:sit.mod.litter*scale,stain:sit.mod.stain*scale,bunny:sit.mod.bunny*scale,dish:sit.mod.dish*scale}}}
 recordClean(_c?:Cleaned){if(this.mode!=='classic'&&!this.report&&!this.ended)this.cleaned++}
 addCoins(n:number){if(this.mode!=='classic'&&!this.ended&&Number.isFinite(n))this.coins=Math.max(0,this.coins+Math.round(n*(1+this.perks.lixi*.15)))}
 inspect(pct:number,bossAlive:boolean,timeLeft:number,broken=false):MetaReport {
  if(this.report)return this.report;
  const goal=this.plan().goal; const p=Math.max(0,Math.min(100,pct));const perfect=p>=100&&!bossAlive&&!broken;const pass=!bossAlive&&!broken&&p>=goal;
  const earned=Math.round((pass?20+this.day*6+Math.floor(Math.max(0,timeLeft)*1.2)+(perfect?30:0):6)*(1+this.perks.lixi*.15));
  this.coins+=earned;if(!pass)this.strikes++;if(this.strikes>=3&&this.perks.ninh&&!this.forgiven){this.strikes=2;this.forgiven=true}
  this.report={day:this.day,pct:Math.round(p),goal,pass,coins:this.coins,earned,strikes:this.strikes,done:this.strikes>=3,perfect};
  this.extraTime=0;this.stock=null;if(this.report.done)this.finish();return this.report
 }
 shop(have:string[]=[]):ShopItem[]{
  if(!this.report||this.report.done)return [];
  if(!this.stock){const r=new Rng(this.plan().seed^0x5ca1);const pool=r.shuffle(UPGRADES.filter(u=>!u.curse&&!have.includes(u.id)&&!this.purchasedUp.has(u.id))).slice(0,3);
   this.stock=[...pool.map(u=>({id:'up-'+u.id,name:u.name,desc:u.desc,icon:'✦',cost:45,bought:false,upgrade:u})),{id:'heal',name:'Bánh mì đầy đủ',desc:'+8 giây cho ngày kế tiếp',icon:'🥖',cost:25,bought:false},{id:'reroll',name:'Thẻ đổi bài',desc:'+2 lượt đổi thẻ',icon:'🔁',cost:30,bought:false}];
   if(this.strikes>0)this.stock.push({id:'sorry',name:'Bó hoa xin lỗi',desc:'Xóa một lần Mẹ đếm',icon:'💐',cost:120,bought:false});
   if(this.weapon!=='pan')this.stock.push({id:'pan',name:'Chảo Chống Dính',desc:'Đòn chậm 12%, tầm +4%, sát thương x2',icon:'🍳',cost:85,bought:false});
   if(this.durian<3)this.stock.push({id:'durian',name:'Sầu Riêng Phi Thiên',desc:'Dọn đủ rác để nhận sầu riêng; quét bay và nổ tung',icon:'💥',cost:45+this.durian*25,bought:false})
  }return this.stock.map(x=>({...x}))
 }
 buy(id:string):Purchase|null {const it=this.stock?.find(x=>x.id===id);if(!it||it.bought||this.coins<it.cost||!this.report||this.report.done)return null;if(it.upgrade&&this.purchasedUp.has(it.upgrade.id))return null;
  this.coins-=it.cost;it.bought=true;
  if(it.upgrade){this.purchasedUp.add(it.upgrade.id);return {upgrade:it.upgrade}}
  if(id==='heal'){this.extraTime+=8;return {time:8}}
  if(id==='reroll'){this.rerolls+=2;return {reroll:true}}
  if(id==='sorry'){this.strikes=Math.max(0,this.strikes-1);return {strikeRemoved:true}}
  if(id==='pan'){this.weapon='pan';return {weapon:'pan'}}
  if(id==='durian'){this.durian++;return {durian:this.durian}}
  return null
 }
 advance(){if(!this.report||this.report.done||this.ended)return false;if(this.report.pass)this.day++;this.attempt++;this.report=this.stock=null;return true}
 spendReroll(){if(this.rerolls<=0||this.mode==='classic')return false;this.rerolls--;return true}
 finish(){if(this.ended||this.mode==='classic')return;this.ended=true;this.save.coins+=this.coins;this.save.bestDay=Math.max(this.day,this.save.bestDay);if(this.mode==='daily')this.save.bestDaily[this.today]=Math.max(this.day,this.save.bestDaily[this.today]||0);this.persist()}
 buyPerk(id:Perk){const p=PERKS.find(x=>x.id===id),lv=this.save.perks[id];if(!p||lv>=p.cost.length||this.save.coins<p.cost[lv])return false;this.save.coins-=p.cost[lv];this.save.perks[id]++;this.persist();return true}
 unlockPan(){if(this.save.pan)return true;if(this.save.coins<700)return false;this.save.pan=true;this.save.coins-=700;this.persist();return true}
 private persist(){try{localStorage.setItem(KEY,JSON.stringify(this.save))}catch{/* private mode */}}
 view():MetaView{return {mode:this.mode,day:this.day,strikes:this.strikes,coins:this.coins,bank:this.save.coins,weapon:this.weapon,goal:this.mode==='classic'?95:this.plan().goal,report:this.report&&{...this.report},durian:this.durian,rerolls:this.rerolls,perks:{...this.perks},bestDay:this.save.bestDay,ownedPan:this.save.pan}}
}
