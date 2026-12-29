import {FusionNote,LiveNeighbors} from './Fusion';
import {FamilyChatDock,FamilyChatDesktop,FamilyChatSpacer,type FamilyMessage} from './FamilyChat';
import {useScale} from '../tower/ui/bits';
import {Route} from './DonorHud';
import {CMomCam,CStyle} from './CTowerHud';
import {Butt,Kettle} from './BDonorArt';
import {RoachSvg} from './ComicArt';
import {THEMES} from '../fusion/catalog';
import { useEffect, useRef, type PointerEvent } from 'react';
import type { Btn } from '../game/core/input';
import { CHAR } from '../game/data/loadout';
import { COMBO_WORDS, DAY_NAMES } from '../game/data/lines';
import { MOD } from '../game/data/modifiers';
import { elemCount } from '../game/data/upgrades';
import { SPECIALS, ULTS, STAGES, type Game, type Hud } from '../game/game';
import { BuildStrip, Coin, Key, Portrait, sw,mmss } from './kit';
import { Markers } from './Radar';

const ICON = [
  <path key="0" d="M12 3c6 0 9 4 9 8s-3 7-8 7-7-3-7-6 2-5 5-5 4 2 4 4-1 3-3 3" />,
  <path key="1" d="M2 18c4 0 4-3 6-7s6-7 10-6c3 1 4 4 2 6-1-2-4-2-5 0-1 3 2 5 7 5M2 21h20" />,
  <path key="2" d="M4 16c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4zM6 12c0-2 3-4 6-4s6 2 6 4M8 8c0-2 2-3 4-3s4 1 4 3" />,
];

// A's inseparable timer and live scooter-to-home route, with actual Fusion data.
function Clock({s,game}:{s:Hud;game:Game}){
 const mod=s.mod?MOD[s.mod]:null,hot=s.time<=14;
 const day=s.mode==='classic'?'':(s.momFight?'Chủ nhật':DAY_NAMES[s.day-1])+(s.week>1?` · tuần ${s.week}`:'')+(mod?' · '+mod.icon+' '+mod.name:'');
 const stage=STAGES[Math.max(0,Math.min(STAGES.length-1,s.stage))];
 const fever=game.fusion.fever>0,parts=fever?[`FEVER · ${Math.ceil(game.fusion.fever)}s`,...(game.run&&!game.boss.active?['+20% KN']:[]),...(s.mode!=='daily'?['+14% tốc chạy']:[])]:[];
 return <div data-donor-clock="zip1" className="donor-a-clock absolute left-1/2 top-[max(6px,env(safe-area-inset-top))] w-[clamp(200px,40vw,520px)] -translate-x-1/2 text-center max-sm:left-3 max-sm:w-[52vw] max-sm:translate-x-0">
  <div role="timer" aria-label={`Còn ${s.time} giây`} className={`font-display inked leading-none tabular-nums text-[clamp(32px,6.6vh,62px)] ${hot?'text-alarm':'text-paper'}`} style={{...sw(10),animation:hot?'throb .5s infinite':undefined}}>{mmss(s.time)}</div>
  <Route s={s} game={game}/>
  <div className="inked mt-1 text-[clamp(11.5px,1.9vh,14px)] font-extrabold leading-tight max-sm:text-[11px]" style={sw(4)}>{day&&day+'. '}{s.momFight?'MẸ TỚI RỒI!':'Mẹ: '+stage.toLowerCase()}</div>
  {fever&&<strong className="inked block text-glove text-[13px] max-sm:text-[11px]" style={sw(4)}><span className="max-sm:hidden">{parts.join(' · ')}</span><span className="hidden max-sm:inline">{parts[0]}</span></strong>}
 </div>
}
const TITLES=['Báo Nhà','Bớt Báo','Biết Sợ','Biết Điều','Biết Phụ Mẹ','Được Khen Một Lần','Có Hiếu','Trụ Cột Gia Đình','Niềm Tự Hào Tổ 7','Huyền Thoại Lau Nhà','Bán Thần Việc Nhà','Mẹ Cũng Phải Nể'];
function Ruler({s}:{s:Hud}){return <div data-donor-xp="zip1" className="donor-a-xp absolute inset-x-0 bottom-0 h-[20px] border-t-[3px] border-ink bg-[#f6e7ba]" role="meter" aria-label="Kinh nghiệm" aria-valuenow={s.xp} aria-valuemin={0} aria-valuemax={s.xpNext}>
 <div className="absolute inset-y-0 left-0 bg-[#7fe08f]" style={{width:`${Math.min(1,s.xp/Math.max(1,s.xpNext))*100}%`,transition:'width .12s linear'}}/>
 <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,#0d0a14_0_1.500px,transparent_1.500px_10px)] [mask-image:linear-gradient(#000_34%,transparent_34%)]"/><div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,#0d0a14_0_2px,transparent_2px_50px)] [mask-image:linear-gradient(#000_62%,transparent_62%)]"/>
 <span key={s.level} className="font-display absolute bottom-0 left-2 border-[2.5px] border-b-0 border-ink bg-paper px-2 pt-[2px] text-[12.5px] leading-[17px] text-ink" style={{animation:'pop .3s both'}}>Cấp {s.level}: {TITLES[Math.max(0,Math.min(TITLES.length-1,s.level-1))]}</span>
 </div>}
function Boss({s,k}:{s:Hud;k:number}){const b=s.boss;if(!b)return null;return <div className="donor-c-boss absolute left-1/2 w-[480px] origin-bottom" style={{transform:`translateX(-50%) scale(${k})`,bottom:14+96*k}}><div className="flex items-end justify-between"><span className="font-display inked text-[22px] leading-none" style={sw(7)}>{b.mom?'👩':'👹'} {b.name}</span><b className="inked text-[13px]" style={sw(4)}>{b.hp}/{b.max}</b></div><div className="relative mt-1.5 h-[20px] border-[4px] border-ink bg-ink"><div className="absolute inset-0 bg-paper" style={{width:`${b.hp/b.max*100}%`,transition:'width .5s .15s'}}/><div className="absolute inset-0 bg-alarm" style={{width:`${b.hp/b.max*100}%`,transition:'width .1s'}}/></div>{b.mom&&<div className="inked mt-1 text-[13px] font-extrabold" style={sw(4)}>Dọn dẹp làm mẹ nguôi · PHẢN DÉP · Lướt qua sóng âm</div>}</div>}

function PlayerCard({ s }: { s: Hud }) {
  const week = s.mode !== 'classic';
  return (
    <div className="comic-player">
      <span className="comic-hero-portrait"><Portrait id={s.char} size={72}/></span>
      <div className="min-w-0 pt-0.5">
        <div className="comic-player-name inked" style={sw(4)}>{CHAR[s.char]?.name}</div>
        {week && <div className="mt-1 max-w-[190px]"><span data-donor-hp="zip2" className="flex flex-wrap gap-0.5" role="meter" aria-label={`Máu ${s.hp} trên ${s.hpMax}`} aria-valuenow={s.hp} aria-valuemin={0} aria-valuemax={s.hpMax}>{Array.from({length:Math.max(s.hp,s.hpMax)},(_,i)=><Butt key={i} ok={i<s.hp} className="w-[clamp(16px,3.1vh,27px)]" style={{animation:s.hp===1&&i===0?"throb .6s infinite":undefined}}/>)}{s.shield&&<span title="Khiên bong bóng">🫧</span>}</span></div>}
        <div className="mt-1 flex items-center gap-1.5">
          {Array.from({ length: s.dashMax }, (_, i) => <span key={i} className={`h-[9px] w-5 -skew-x-12 border-2 border-ink ${i < s.dashes ? 'bg-paper' : 'bg-ink/50'}`} />)}

        </div>
      </div>
    </div>
  );
}

function Clean({s,k}:{s:Hud;k:number}) {
 const mom=s.momFight||s.time<=10?1:s.pct>=s.goal?5:s.pct>=s.goal*.66?3:s.time/s.duration<.35&&s.pct<s.goal*.55?4:0;
 return <CMomCam mom={mom} pct={s.pct} left={s.left} exit={!s.momFight&&s.pct>=s.goal} boss={!!s.boss} goal={s.goal} k={k} rival={s.rival}/>;
}

/** B's face-and-steam kettle and 1/2/3 selection strip. */
function Rage({s,game}:{s:Hud;game:Game}){
 const u=ULTS[s.ult];
 return <div data-donor-cooker="zip2" className="donor-b-cooker absolute left-[clamp(10px,1.6vw,24px)] bottom-[max(24px,env(safe-area-inset-bottom))] flex items-end gap-3" role="meter" aria-label="Ấm nước Nộ" aria-valuenow={s.rage} aria-valuemin={0} aria-valuemax={100}>
  <div className="donor-kettle h-[clamp(78px,13.500vh,118px)] w-[clamp(90px,15.500vh,136px)] shrink-0" style={{animation:s.ready?'rattle .13s infinite':undefined}}><Kettle k={s.rage} hot={s.ready}/></div>
  <div className="pb-1 min-w-0 donor-kettle-actions">
    {s.special>0&&s.phase==='play'&&<div className="pointer-events-auto flex flex-wrap items-center gap-1 mb-1"><span className="inked text-[11px] font-extrabold" style={sw(4)}>TUYỆT KỸ x{s.special}</span>{SPECIALS.map(x=><button key={x.key} type="button" className="btn-sm !bg-glove !px-2 !py-1 text-[10px]" onClick={()=>game.fireSpecial(x.key)}><Key>{x.key}</Key> {x.key===4?'Vũ Trụ':'Vạn Dép'}</button>)}</div>}
    <div className={`font-display inked leading-none tabular-nums text-[clamp(20px,3.400vh,32px)] ${s.ready?'text-glove':''}`} style={sw(6)}>{s.ready?'SÔI RỒI!':<>Nộ {s.rage}<span className="text-[.6em]">%</span></>}</div>
    <div className="mt-2 flex items-center gap-1.5">{ULTS.map((x,i)=><button key={x.name} type="button" aria-label={x.name} aria-pressed={i===s.ult} onClick={()=>game.setUlt(i)} className={`pointer-events-auto relative grid place-items-center border-[2.500px] border-ink ${i===s.ult?`size-9 ${s.ready?'bg-glove text-ink':'bg-paper text-ink'}`:'size-7 bg-ink/65 text-paper/80'}`}><svg viewBox="0 0 24 24" className="size-[74%] fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[i]}</svg><i className="absolute -right-1.5 -top-2 text-[10px] font-extrabold not-italic inked" style={sw(3)}>{i+1}</i>{elemCount(s.ups,x.group)>=2&&<span className="absolute -left-1 -top-2 text-[11px]" title="Cộng hưởng: hoàn 40 Nộ">✨</span>}</button>)}</div>
    <div className="inked mt-1.5 max-w-[250px] text-[12.500px] font-extrabold leading-tight" style={sw(4)}>{s.ready?<><Key>R</Key> <span className="text-glove">{u.name}</span></>:u.name}</div>
  </div>
 </div>
}
function Combo({ s }: { s: Hud }) {
  if (s.combo < 4) return null;
  const word = COMBO_WORDS.find(([n]) => s.combo >= n)?.[1];
  return (
    <div className="donor-combo absolute right-[clamp(16px,6vw,110px)] top-[46%] -rotate-6 text-right max-sm:top-[34%] short:right-[150px] short:top-[30%]">
      <div key={s.combo} className="font-display inked leading-none text-glove text-[clamp(40px,8vh,82px)]" style={{ ...sw(11), animation: 'pop .16s both' }}>{s.combo}</div>
      <div className="font-display inked text-[clamp(13px,2.2vh,20px)] leading-none" style={sw(6)}>{word}</div>
      <div className="ml-auto mt-1 h-[6px] w-24 border-2 border-ink bg-ink/50"><div className="ml-auto h-full bg-glove" style={{ width: `${s.comboK * 100}%` }} /></div>
    </div>
  );
}

function Pad({ game, s }: { game: Game; s: Hud }) {
  const base = useRef<HTMLDivElement>(null), nub = useRef<HTMLDivElement>(null);
  const mv = (e: PointerEvent) => {
    const r = base.current!.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    game.input.stick = { x, y }; nub.current!.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
  };
  const end = () => { game.input.stick = { x: 0, y: 0 }; if (nub.current) nub.current.style.transform = ''; };
  useEffect(() => () => { game.input.stick = { x: 0, y: 0 }; }, [game]);
  const b = (k: Btn, label: string, c: string) => (
    <button type="button" aria-label={label} className={`pointer-events-auto absolute grid touch-none place-items-center rounded-full border-[3px] border-ink font-display leading-none ${c}`} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game.input.press(k); }} onPointerUp={() => game.input.release(k)} onPointerCancel={() => game.input.release(k)}>{label}</button>
  );
  return (
    <div className="absolute inset-0 hidden pointer-coarse:block">
      <div ref={base} className="pointer-events-auto absolute bottom-[max(22px,env(safe-area-inset-bottom))] left-5 size-32 touch-none rounded-full border-[3px] border-ink bg-paper/25 max-sm:bottom-6" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mv(e); }} onPointerMove={(e) => { if (e.buttons) mv(e); }} onPointerUp={end} onPointerCancel={end}>
        <div ref={nub} className="absolute inset-[30%] rounded-full border-[3px] border-ink bg-paper" />
      </div>
      {b('atk', 'QUÉT', 'bottom-[max(26px,env(safe-area-inset-bottom))] right-6 size-24 bg-paper text-ink text-[17px]')}
      {b('dash', 'LƯỚT', 'bottom-[max(18px,env(safe-area-inset-bottom))] right-[134px] size-[70px] bg-paper/80 text-ink text-[13px]')}
      {b('jump','NHẢY','bottom-[225px] right-2 size-[42px] bg-paper text-ink text-[10px]')}
      {b('ult', 'NỘ', `bottom-[136px] right-10 size-[74px] text-[18px] ${s.ready ? 'bg-glove text-ink' : 'bg-ink/55 text-paper/50'}`)}
      <button type="button" aria-label="Tạm dừng" className="pointer-events-auto absolute left-3 top-3 grid size-11 place-items-center border-[3px] border-ink bg-paper font-display text-ink" onClick={() => game.pause()}>II</button>
    </div>
  );
}

export function PlayHud({ s, game,radar,toggleRadar,messages }: { s: Hud; game: Game; radar:boolean;toggleRadar:()=>void;messages:FamilyMessage[] }) {
  const k=useScale();
  const play = s.phase === 'play' || (s.phase === 'pick' && s.pickReason !== 'reward');
  if (!play) return null;
  return (
    <div className={"donor-c-hud donor-rc13-hud comic-play-hud pointer-events-none absolute inset-0 overflow-hidden"+(s.canPet?" has-pet-context":"")}>
      {s.phase === 'play' && <Markers game={game} />}
      {s.hp === 1 && s.mode !== 'classic' && <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 90px 30px rgb(255 46 60 / .45)' }} />}
      {s.hurtId > 0 && <div key={s.hurtId} className="absolute inset-0" style={{ boxShadow: 'inset 0 0 130px 50px rgb(255 30 50 / .8)', animation: 'hurt .7s both' }} />}
      {s.time <= 10 && s.time > 0 && <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 80px 20px rgb(255 46 60 / .35)', animation: 'blink 1s infinite' }} />}
      {s.mode!=='classic'&&!s.momFight&&<Ruler s={s}/>}
      <PlayerCard s={s} /><button className="donor-pause-control comic-pause-btn inked pointer-events-auto pointer-coarse:hidden absolute" style={sw(3)} onClick={()=>game.pause()} aria-label="Tạm dừng"><Key>Esc</Key> Tạm dừng</button>
      {s.phase!=='pick'&&<Clock s={s} game={game}/>}<FusionNote s={s} game={game} familyChat={!radar}/><LiveNeighbors s={s} game={game}/>
      {s.phase==='play'&&!s.momFight&&!s.card&&!s.boss&&!s.lensCount&&!(game.fusion?.fever>0)&&game.fusion?.elapsed<3.4&&!game.fusion.order&&<div className={"donor-c-intro absolute left-[clamp(100px,11vw,176px)] top-[max(140px,20%)] -rotate-2 max-w-[min(38vw,440px)] max-sm:top-[35%]"+(s.tutorial?" has-tutorial":"")+((s.tutorial||s.quip||s.sideJob)?" max-sm:hidden":"")} role="status"><b className="block font-display inked text-[clamp(20px,3.6vh,32px)] leading-tight" style={sw(8)}>{THEMES[game.room.theme].name}</b><span className="inked text-[clamp(11px,1.6vh,15px)] font-extrabold leading-snug text-glove" style={sw(4)}>{THEMES[game.room.theme].note}</span></div>}
      <Clean s={s} k={k}/>
      <Rage s={s} game={game}/>
      {game.fusion.active&&!s.sideJob&&!s.motherCall&&<CStyle rank={game.fusion.style.rank} style={game.fusion.style.k} fever={game.fusion.fever>0} combo={s.combo} k={k} low={false} daily={s.mode==='daily'}/>}
      {!game.fusion.active&&<Combo s={s}/>}
      {<div data-donor-status="zip3" className="donor-c-progress absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 flex max-w-[520px] origin-bottom flex-col items-center gap-2 pointer-coarse:portrait:bottom-[168px]" style={{transform:`translateX(-50%) scale(${k})`}}><BuildStrip ups={s.ups} relics={s.relics} size={34} className="justify-center pointer-coarse:hidden" hideEmpty/>{s.mode!=='classic'&&<div className="flex items-center gap-3 text-[17px]"><span className="font-display inked flex items-center gap-1.5 text-glove" style={sw(6)}><Coin size={20}/> {s.coins} xu</span></div>}</div>}
      <Boss s={s} k={k}/>
      <div className="comic-radar-dock">
        {s.canEarly && <button type="button" className="btn pointer-events-auto text-[15px]" style={{ animation: 'bob 1.4s infinite' }} onClick={() => game.callMomEarly()}><span>🛵 Đón mẹ sớm <Key>E</Key></span></button>}
        <FamilyChatDock s={s} game={game} radar={radar} toggle={toggleRadar} messages={messages}/>
        <FamilyChatSpacer k={k} radar={radar} s={s}/>
      </div>
      <FamilyChatDesktop s={s} messages={messages} radar={radar} k={k}/>
      {s.phase === 'play' && s.tip && !s.boss && !s.canPet && s.time > s.duration - 9 && (
        <div className="comic-controls-hud absolute bottom-[clamp(64px,11vh,110px)] left-1/2 flex -translate-x-1/2 items-center gap-5 whitespace-nowrap text-[13px] font-extrabold pointer-coarse:hidden max-lg:bottom-[16vh]">
          {([['WASD', 'chạy'], ['J', 'quét'], ['Space', 'lướt'],['C','nhảy'], ['R', 'Ultimate']] as const).map(([k, t]) => <span key={k} className="inline-flex items-center gap-2"><Key>{k}</Key><span className="inked" style={sw(4)}>{t}</span></span>)}
        </div>
      )}
      {s.phase === 'play' && <Pad game={game} s={s} />}
      {s.phase==='play'&&!!s.lensCount&&<div className="comic-lens" role="status"><div className="comic-lens-bug" key={s.lensCount}><RoachSvg/></div><div className="comic-lens-message"><b>HẤT NÓ RA!</b><span><Key>J</Key> thêm {s.lensCount} cái nữa</span></div><button type="button" className="comic-flick pointer-events-auto btn" onClick={()=>game.fusion.flick()}>HẤT RA!</button></div>}
    </div>
  );
}
