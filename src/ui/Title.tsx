import {useState} from 'react';
import {DAY_NAMES, TIPS} from '../game/data/lines';
import {WEAPON} from '../game/data/loadout';
import {ACHIEVEMENTS} from '../game/data/achievements';
import type {Game,Hud} from '../game/game';
import {todayKey} from '../game/rogue/run';
import {MenuPanel,type Panel} from './Menus';
import {Key,sw} from './kit';
// ZIP2 title shell and animated stamp; canonical four modes, ZIP1 utility glyph buttons.
const Glyph=({d,className=''}:{d:string;className?:string})=><svg viewBox="0 0 24 24" className={`fill-none stroke-current ${className}`} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d}/></svg>;
export function Title({s,game}:{s:Hud;game:Game}){
 const [panel,set]=useState<Panel|null>(null),[tip]=useState(()=>TIPS[Math.floor(Math.random()*TIPS.length)]);
 const saved=s.save.run,row=saved?.at?Math.min(7,Number(saved.at.split('-')[0])+2):1,daily=s.save.daily[todayKey()];
 const open=(p:Panel)=>{game.setHelped();set(p)};
 const goTower=()=>{location.hash=location.hash.includes('qa')?'tower-qa':'tower';location.reload()};
 const nav:[Panel,string,string,string][]=[
  ['perks','Heo đất',s.save.bank+' xu','M4 10h16v10H4zM3 10l2-6h14l2 6M9 20v-6h6v6'],
  ['wardrobe','Tủ Đồ',WEAPON[s.save.weapon].name,'M14 3 9 12M7 11l6 3-2 7H3zM6 15l-1 6M9 16l-1 5'],
  ['codex','Sổ Tay','Công thức & quái','M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM5 18h14M9 7h6M9 11h6'],
  ['ach','Bằng Khen',`${s.save.ach.length}/${ACHIEVEMENTS.length} giấy khen`,'M4 4h16v14H4zM8 8h8M8 12h8M10 18l-1 4 3-2 3 2-1-4'],
  ['help','Cách chơi','Hướng dẫn','M9 8a3 3 0 0 1 6 0c0 2-3 3-3 5M12 17h.1'],
  ['settings','Cài đặt','Âm thanh & màn hình','M4 6h16M4 12h16M4 18h16M8 4v4M15 10v4M10 16v4'],
 ];
 return <section className="absolute inset-0 z-10 overflow-y-auto donor-b-title" data-donor-title="zip2"><div className={"flex min-h-full flex-col justify-end p-[clamp(16px,3.400vw,48px)] max-sm:justify-between max-sm:pt-[max(20px,env(safe-area-inset-top))] [@media(max-height:480px)]:py-3"+(panel==="setup"?" invisible":"")}>
  <div className="relative w-fit"><h1 aria-label="Mom's Coming Home" className="font-display inked leading-[0.9] text-paper text-[clamp(46px,min(9vw,13vh),132px)] max-sm:text-[15vw]" style={sw(15)}><span className="slant block">MOM'S</span><span className="slant block">COMING</span><span className="slant block text-glove">HOME</span></h1><div className="burst-badge absolute -right-[clamp(20px,5vw,84px)] bottom-[4%] grid size-[clamp(92px,17vh,150px)] place-items-center text-center" style={{animation:"wobble 2.400s infinite ease-in-out"}}><span className="font-display leading-[1.050] text-paper text-[clamp(12px,2.350vh,21px)]">BẢN MỚI<br/><span className="text-glove">7 NGÀY</span><br/>SỢ MẸ</span></div></div>
  <div>
   <p className="font-display slant mt-[1.300vh] inline-block bg-alarm px-[0.55em] pb-[0.22em] pt-[0.16em] text-[clamp(18px,min(3vw,4.400vh),42px)] leading-none text-paper shadow-[5px_5px_0_#0d0a14]">CHORE OVERDRIVE</p>
   <p className="inked mt-[1.8vh] max-w-[44ch] text-[clamp(14px,2.150vh,18px)] font-extrabold leading-snug [@media(max-height:480px)]:hidden" style={sw(5)}>Mỗi ngày mẹ đi vắng một lát. Mỗi ngày căn hộ thành bãi chiến trường. Bạn có một cây chổi và phải giữ cái mông.</p>
   <div className="mt-[2.200vh] flex flex-wrap items-center gap-x-5 gap-y-4">
    <button type="button" className="btn text-[clamp(19px,3.200vh,30px)]" onClick={()=>saved?game.continueRun():open('setup')} autoFocus><span>{saved?'Tiếp tục tuần '+saved.week:'Tuần Lễ Sinh Tồn'}{saved&&<small className="font-sans ml-2 text-[.62em] font-extrabold">{DAY_NAMES[Math.min(6,row-1)]}</small>}</span></button>
    {saved&&<button type="button" className="btn btn-alt text-[clamp(14px,2.150vh,19px)]" onClick={()=>open('setup')}><span>Tuần mới</span></button>}
    <button type="button" className="btn btn-alt text-[clamp(14px,2.150vh,19px)]" onClick={()=>game.startClassic()}><span>3 Phút Huyền Thoại</span></button>
    <button type="button" className="btn btn-alt text-[clamp(14px,2.150vh,19px)]" onClick={()=>game.startWeek('daily')}><span>Thử Thách Hôm Nay{daily!=null&&<small className="font-sans ml-2 text-[0.72em] font-extrabold">{daily} ngày</small>}</span></button>
    <button type="button" className="btn btn-alt text-[clamp(14px,2.150vh,19px)]" onClick={goTower}><span>Leo Tháp Chung Cư</span></button>
   </div>
   <nav className="mt-[2vh] flex flex-wrap gap-2.5" aria-label="Menu phụ">{nav.map(([p,n,t,ic])=><button key={p} type="button" onClick={()=>open(p)} className="flex items-center gap-2.5 border-[3px] border-ink bg-paper py-1.5 pl-2 pr-3.5 text-left text-ink shadow-[4px_4px_0_#0d0a14] transition-transform hover:-translate-y-1"><span className="grid size-9 place-items-center bg-ink text-glove"><Glyph d={ic} className="size-6"/></span><span><b className="block text-[14px] font-extrabold leading-tight">{n}</b><span className="block text-[12px] leading-tight text-ink/75">{t}</span></span></button>)}</nav>
   <ul className="mt-[1.4vh] flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-extrabold pointer-coarse:hidden [@media(max-height:640px)]:hidden">{([[['W','A','S','D'],'chạy'],[['J'],'quét (chuột trái)'],[['Space'],'lướt (chuột phải)'],[['C'],'nhảy'],[['R'],'Ultimate']] as const).map(([ks,t])=><li key={t} className="flex items-center gap-1.5">{ks.map(x=><Key key={x}>{x}</Key>)}<span className="inked ml-1" style={sw(4)}>{t}</span></li>)}<li className="inked text-glove" style={sw(4)}>{tip}</li></ul>
  </div>
 </div>{panel&&<MenuPanel panel={panel} s={s} game={game} close={()=>set(null)}/>}</section>;
}
