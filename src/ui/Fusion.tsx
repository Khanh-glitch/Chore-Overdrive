import pig from '@/assets/heo.jpg';
import mom from '@/assets/mom.jpg';
import cosau from '@/assets/cosau.jpg';
import type {Hud,Game} from '../game/game';
import {HATS} from '../tower/game/meta';
import {baseStats} from '../game/rogue/stats';
import {WEAPON} from '../game/data/loadout';
import {NODE_INFO} from '../game/rogue/run';
import {isFamilySpeaker} from './FamilyChat';
import {Notes,OrderCard} from './DonorHud';
import {Coin} from './kit';

export function StatsBars({id}:{id:string}){const s=baseStats();WEAPON[id]?.apply?.(s);return <dl data-donor-stats="zip1" className="mt-2 grid gap-1 text-[12px] font-extrabold">{([['Nhanh',s.attackSpeed,1.5],['Xa',s.range,1.5],['Đau',s.damage,2]] as const).map(([n,v,max])=><div key={n} className="flex items-center gap-2" title={n+' ×'+v.toFixed(2)}><dt className="w-11">{n}</dt><dd className="flex gap-1">{[1,2,3,4,5].map(k=><i key={k} className={`h-2.5 w-4 border-2 border-ink ${k<=Math.round(5*Math.min(1,v/max))?'bg-alarm':'bg-ink/10'}`}/>)}</dd></div>)}</dl>}
export function HatRow({s,game}:{s:Hud;game:Game}){return <section data-donor-hats="zip3"><h2 className="font-display mt-5 text-[26px] leading-tight">Đội gì lên đầu <small className="font-sans text-[12px]">Tuần & Tháp</small></h2><ul className="mt-2 grid grid-cols-2 gap-2 max-sm:grid-cols-1">{HATS.map(h=>{const own=(s.save.hats??['none']).includes(h.id),on=(s.save.hat??'none')===h.id;return <li key={h.id} className={`flex items-center gap-2.5 border-[3px] border-ink px-2.5 py-2 ${on?'bg-[#fff1b8]':'bg-white/85'}`}><span className={`sticker text-[28px] leading-none ${own?'':'grayscale'}`}>{h.ic}</span><div className="min-w-0 flex-1"><b className="block text-[14px] font-extrabold leading-tight">{h.name}</b><p className="text-[12px] leading-snug">{h.desc}</p></div><button type="button" className="btn-sm shrink-0" disabled={!own&&s.save.bank<h.cost} aria-pressed={on} onClick={()=>game.equipHat(h.id)}>{on?'Đang đội':own?'Đội ngay':h.cost+' xu'}</button></li>})}</ul></section>}
export function Notebook({s,perks,onWardrobe}:{s:Hud;perks:React.ReactNode;onWardrobe:()=>void}){return <div data-donor-piggy="zip2" className="mt-5 flex gap-6 max-md:flex-col">
 <div className="w-[210px] shrink-0 max-md:flex max-md:w-full max-md:items-center max-md:gap-4"><div className="aspect-square w-full border-[4px] border-ink max-md:w-[110px]" style={{backgroundImage:`url(${pig})`,backgroundSize:'118%',backgroundPosition:'48% 46%'}} role="img" aria-label="Con heo đất"/><div className="mt-3 flex items-center gap-2 font-display text-[36px] leading-none max-md:mt-0"><Coin size={32}/>{s.save.bank}</div></div>
 <div className="min-w-0 flex-1"><nav className="notebook-tabs mb-3"><button aria-pressed="true">Thói quen tốt</button><button aria-pressed="false" onClick={onWardrobe}>Đồ nghề & nón</button></nav>{perks}</div>
 </div>}
export function Calendar({s}:{s:Hud}){if(!s.run)return null;const j=s.run.journal??[];return <div className="week-stamps" aria-label="Nhật ký bảy ngày">{['T2','T3','T4','T5','T6','T7','CN'].map((label,i)=>{const d=s.phase==='report'&&s.report?.day===i+1?{day:s.report.day,kind:s.report.kind,pass:s.report.pass,pct:s.report.pct}:j.find(x=>x.day===i+1);return <span key={label} data-pass={d?.pass} className={d?'used':''} title={d?NODE_INFO[d.kind].name+(d.pct!=null?' · '+d.pct+'%':''):'Chưa ghi nhận'}><small>{label}</small><b>{d?(d.pass===true?'ĐẠT':d.pass===false?'TRƯỢT':NODE_INFO[d.kind].icon):'·'}</b></span>})}</div>}
export function ComparisonBoard({s}:{s:Hud}){const r=s.result;if(!r)return null;const prev=(s.save.history??[]).slice(1).filter(x=>x.mode===r.mode&&x.heat===r.heat);const best=prev.length?Math.max(...prev.map(x=>x.score)):null;return <div className="mom-board"><img src={mom} alt="Mẹ chấm phiếu"/><div><small>BẢNG SO ĐIỂM CỦA MẸ</small><b>{r.score.toLocaleString('vi-VN')} điểm hôm nay</b><p>{best==null?'Lượt đầu cùng chế độ • Lập mốc cho lần sau':'Kỷ lục trước: '+best.toLocaleString('vi-VN')+' · '+(r.score>=best?'+':'')+(r.score-best).toLocaleString('vi-VN')+' điểm'}</p></div></div>}
export function currentNotes(game:Game){const f=game.fusion;if(!f?.active)return [];return [{text:f.objective[1],n:f.objective[3],have:f.count,done:f.paid},...(f.secondary?[{text:f.secondary[1],n:f.secondary[3],have:f.count2,done:f.paid2}]:[])];}
export function FusionNote({s,game,familyChat=false}:{s:Hud;game:Game;familyChat?:boolean}){
 const f=game.fusion;if(!f?.active||s.phase!=='play'||s.lensCount||s.momFight||s.sideJob||s.motherCall||s.cap||s.card||f.quiet>0)return null;
 const isMsg=f.noteT>0&&!(familyChat&&isFamilySpeaker(f.speaker));
 return <aside className={'donor-hud-notes'+(s.tutorial?' has-tutorial':'')}>{f.order&&<><OrderCard k={0} ask={familyChat?f.order.tag+' · đứng trên dấu vàng':f.order.ask} game={game}/>{f.pendingOrder&&<span className="inked block text-[11px] font-extrabold mt-1" style={{'--sw':'4px'} as React.CSSProperties}>Tiếp: {f.pendingOrder.tag}</span>}</>}
 {isMsg&&!(f.order&&f.speaker==='Mẹ')&&<div className="sticky mt-2"><b className="font-sans text-[11px] block">{f.speaker}</b>{f.note}</div>}
 {f.elapsed>5&&<Notes notes={currentNotes(game)} scale/>}</aside>
}
export function LiveNeighbors({s,game}:{s:Hud;game:Game}){const f=game.fusion;if(!s.liveOn||s.mode==='daily'||s.phase!=='play'||!f.active||s.momFight||s.tutorial||s.cap||s.card||s.motherCall)return null;
 const chat=f.livestream;return <aside className="comic-live-neighbors" aria-label="Livestream hàng xóm hư cấu"><header><img src={cosau} alt="Cô Sáu"/><div><b>Cô Sáu tạp hóa</b><small><i>LIVE</i> {Math.floor(chat.viewers).toLocaleString('vi-VN')} người hóng · hư cấu</small></div></header>{chat.msgs.slice(-2).map(m=><p key={m.id}><b style={{color:m.c}}>{m.u}</b> {m.t}</p>)}</aside>}

export function Pot({value}:{value:number}){return <svg aria-hidden="true" width="30" height="24" viewBox="0 0 30 24" style={{display:'inline-block',verticalAlign:'middle',marginRight:4}}><path d="M6 10h18l-2 10H8Z" stroke="#161322" fill={value>=95?'#ffe335':'#f47d50'} strokeWidth="2"/><path d="M3 11h24M8 8q7-7 14 0M13 5h4" stroke="#fff7d5" strokeWidth="2" fill="none"/><path d="M7 3q-3-2 0-3m13 3q3-2 0-3" stroke="#ffce68" fill="none"/></svg>}
