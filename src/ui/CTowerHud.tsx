// Presentation extracted from ZIP3 original src/ui/Hud.tsx; only Main data adapters differ.
import {memo} from 'react';
import {MomFace} from '../tower/ui/bits';
import {SPECIALS,STAGES,ULTS,type Game,type Hud} from '../game/game';
import {RANKS} from '../fusion/style';
import {elemCount} from '../game/data/upgrades';
import {Key,mmss,sw} from './kit';
const INK = '#0d0a14';
const ICON = [
  <path key="0" d="M12 3c6 0 9 4 9 8s-3 7-8 7-7-3-7-6 2-5 5-5 4 2 4 4-1 3-3 3" />,
  <path key="1" d="M2 18c4 0 4-3 6-7s6-7 10-6c3 1 4 4 2 6-1-2-4-2-5 0-1 3 2 5 7 5M2 21h20" />,
  <path key="2" d="M4 16c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4zM6 12c0-2 3-4 6-4s6 2 6 4M8 8c0-2 2-3 4-3s4 1 4 3" />,
];
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

function Rooster({ m, fever }: { m: 0 | 1 | 2; fever: boolean }) {
  const r = m === 2 ? 10.5 : m === 1 ? 8.5 : 7;
  return (
    <svg viewBox="0 0 236 146" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
      <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M200 86c26-2 38-26 30-54-9 12-18 15-27 17 9-14 9-32-3-43-2 18-14 25-20 39z" fill="#1f9c8f" /><path d="M198 94c22 5 34-4 38-19-11 4-20 2-28 0z" fill="#ff9d1e" />
        <path d="M94 126v10M146 126v10" stroke="#ff9d1e" strokeWidth="8" /><ellipse cx="90" cy="140" rx="17" ry="5.5" fill="#f6e7ba" /><ellipse cx="142" cy="140" rx="17" ry="5.5" fill="#f6e7ba" /><path d="M84 139c2-7 12-7 14 0M136 139c2-7 12-7 14 0" fill="#c39a70" />
        <path d="M24 88c0-32 38-46 94-46s94 14 94 46-38 42-94 42-94-10-94-42z" fill={fever ? '#ff9d1e' : m === 2 ? '#ff2e3c' : '#fff6e6'} />
        <path d="M34 72C14 74 4 90 8 108c10-2 20-6 30-6z" fill="#ffd426" style={{ transformOrigin: '34px 76px', animation: m ? `flap ${m === 2 ? 0.09 : 0.3}s infinite alternate` : undefined }} />
        <path d="M97 24c-9-10 0-22 9-15 0-13 18-13 20-1 7-9 20-2 15 9 9 0 11 11 2 15z" fill="#ff2e3c" />
        <circle cx="119" cy="38" r="26" fill="#fff6e6" />
        {m === 2 ? <><path d="M107 42h24l-4 21h-16z" fill="#7a1024" /><path d="M104 44l15-9 15 9z" fill="#ff9d1e" /><path d="M110 62h18l-9 7z" fill="#ff9d1e" /></> : <><path d="M111 43h16l-8 13z" fill="#ff9d1e" /><path d="M114 57c-4 9 0 12 5 12s9-3 5-12z" fill="#ff2e3c" /></>}
      </g>
      {[107, 131].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={31} r={r} fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx={x + (m === 0 ? 1.5 : 0)} cy={m === 0 ? 33 : 31} r={m === 2 ? 2 : m === 1 ? 3 : 3.4} fill={INK} />
          {m === 0 && <path d={`M${x - 8} 31a8 8 0 0 1 16 0z`} fill="#f3d9b8" stroke={INK} strokeWidth="3" />}
          {m > 0 && <path d={i ? `M${x - 4} 17l11 -5` : `M${x + 4} 17l-11 -5`} stroke={INK} strokeWidth="4" strokeLinecap="round" />}
        </g>
      ))}
      {m > 0 && <path d="M92 26c-6 9-7 14-2 16s8-3 6-9z" fill="#bfeaff" stroke={INK} strokeWidth="2.5" />}
    </svg>
  );
}
const Clock = memo(function Clock({ time, stage, delta, fever, k, day, boss, feverText }: { time: number; stage: number; delta: {id:number;v:number;why?:string}|null; fever: boolean; k: number; day:string; boss:boolean;feverText:string }) {
  const m = fever ? 0 : time <= 10 ? 2 : time <= 28 ? 1 : 0;
  return (
    <div data-donor-clock="zip3" className="donor-c-clock absolute left-1/2 top-[max(18px,env(safe-area-inset-top))] w-[236px] origin-top" style={{ transform: `translateX(-50%) scale(${k * 0.88})` }}>
      <div role="timer" aria-label={`Còn ${time} giây`} className="relative h-[146px]" style={{ animation: m === 2 ? 'jitter .26s infinite' : m === 1 ? 'throb 1s infinite' : 'swing 2.8s ease-in-out infinite' }}>
        <Rooster m={m} fever={fever} />
        <div className={`font-display inked absolute inset-x-0 top-[70px] text-center text-[50px] leading-none tabular-nums ${fever ? 'text-glove' : 'text-white'}`} style={sw(10)}>{mmss(time)}</div>
      </div>
      <div className="inked mt-0.5 text-center text-[14px] font-extrabold" style={sw(5)}><span className={feverText?'max-sm:hidden':''}>{boss?'Mẹ tới rồi!':`Mẹ: ${STAGES[stage].toLowerCase()}`}</span>
        {day&&<small className={'block mt-1 text-[12px] text-glove'+(feverText?' max-sm:hidden':'')}>{day}</small>}{feverText&&<><span className="block mt-1 text-[13px] text-glove font-extrabold max-sm:hidden">{feverText}</span><span className="hidden max-sm:block text-[14px] text-glove font-extrabold">{feverText.split(' · ').slice(0,2).join(' · ')}</span></>}</div>
      {delta && (
        <div key={delta.id} className={`font-display inked absolute left-[calc(100%-4px)] top-[42px] w-max text-[36px] leading-none ${delta.v > 0 ? 'text-[#8dff9a]' : 'text-alarm'}`} style={{ ...sw(8), animation: 'floatup 1.7s both' }}>
          {delta.v > 0 ? `+${delta.v}` : `−${-delta.v}`}<span className="text-[0.6em]"> giây</span>
          {delta.why && <div className="mt-1 font-sans text-[13px] font-extrabold text-paper">{delta.why}</div>}
        </div>
      )}
    </div>
  );
});

const MOODS = ['Đang nghi ngờ', 'SẮP NỔ', 'Sốc tận óc', 'Tạm hài lòng', 'Cầm sẵn dép', 'Rưng rưng tự hào'];
const MomCam = memo(function MomCam({ mom, pct, left, exit, boss, goal, k, rival }: { mom: number; pct: number; left: [number, number, number]; exit: boolean; boss: boolean; goal:number; k: number; rival:number|null }) {
  return (
    <div data-donor-momcam="zip3" className="donor-c-momcam absolute right-[clamp(8px,1.4vw,22px)] top-[max(24px,env(safe-area-inset-top))] w-[172px] origin-top-right" style={{ transform: `scale(${k})` }}>
      <div className="relative rotate-[2.4deg] border-[4px] border-ink bg-[#f0b84c] shadow-[5px_5px_0_#0d0a14]">
        <div className="overflow-hidden"><MomFace key={mom} i={mom} className="aspect-[1.22] w-full" style={{ backgroundPosition: `${(mom % 3) * 50}% ${mom < 3 ? 12 : 88}%`, backgroundSize: '300% 246%', animation: `slam .22s both, ${mom === 1 ? 'jitter .2s infinite .22s' : 'swing 3s ease-in-out infinite .22s'}` }} /></div>
        <span className="absolute left-1.5 top-1.5 flex items-center gap-1.5 bg-ink px-1.5 py-[2px] text-[10.5px] font-extrabold leading-none text-paper"><i className="size-[7px] rounded-full bg-alarm" style={{ animation: 'blink 1s infinite' }} />MẸ CAM</span>
        <span className={`block bg-ink px-1 pb-[4px] pt-[3px] text-center text-[12px] font-extrabold leading-tight ${mom === 1 ? 'text-alarm' : mom === 3 || mom === 5 ? 'text-[#8dff9a]' : 'text-paper'}`}>{MOODS[mom]}</span>
      </div>
      <div data-donor-cam-score="zip3" className="mt-3 flex items-end justify-between"><span className="font-display inked text-[34px] leading-none tabular-nums" style={sw(8)}>{pct}<small className="text-[0.55em]">%</small></span><span className="inked pb-0.5 text-[12px] font-extrabold" style={sw(4)}>{exit ? 'đủ sạch rồi!' : boss && pct >= goal ? 'hạ trùm nữa!' : `mẹ cần ${goal}%`}</span></div>
      <div className="relative mt-1 h-[16px] border-[3px] border-ink bg-ink/60"><div className={`h-full ${exit ? 'bg-[#8dff9a]' : 'bg-paper'}`} style={{ width: `${pct}%`, transition: 'width .25s' }} /><span className="absolute -bottom-[3px] -top-[8px] w-[4px] bg-alarm" style={{ left: `${goal}%` }} /></div>
      <ul className="mt-1.5 flex justify-between text-[12.5px] font-extrabold">{(['Rác', 'Vết', 'Chén'] as const).map((n, i) => <li key={n} className={`inked ${left[i] ? '' : 'text-[#8dff9a]'}`} style={sw(4)}>{n} <span className="tabular-nums">{left[i] || '✓'}</span></li>)}</ul>
      {rival!=null&&<div className="mt-1.5 text-right text-[12px] font-extrabold inked" style={sw(4)}>Con nhà người ta: {rival}%</div>}
    </div>
  );
});
export function CPotArt({rage,ready,cool,clipId,className='w-[176px] shrink-0 overflow-visible'}:{rage:number;ready:boolean;cool:boolean;clipId:string;className?:string}){const h=50*(rage/100);return (
  <svg viewBox="0 0 190 142" className={className} role="meter" aria-label="Nồi áp suất Nộ" aria-valuenow={rage} aria-valuemin={0} aria-valuemax={100}>
        {ready && [0, 1, 2, 3].map((i) => <circle key={i} cx={68 + i * 13} cy={16} r={9 + (i % 2) * 4} fill="#fff" stroke={INK} strokeWidth="3" style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: `steam .8s ${i * 0.17}s infinite` }} />)}
        <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M148 68h34c8 0 8 15 0 15h-34z" fill="#3a3448" /><path d="M20 74H8c-6 0-6 14 0 14h12z" fill="#3a3448" />
          <path d="M18 62h132v46c0 18-10 28-30 28H48c-20 0-30-10-30-28z" fill="#aeb8cc" />
          <path d="M29 82h110v26c0 11-7 17-20 17H49c-13 0-20-6-20-17z" fill="#1d1628" />
        </g>
        <clipPath id={clipId}><path d="M31 74h106v34c0 10-6 15-18 15H49c-12 0-18-5-18-15z" /></clipPath>
        <g clipPath={`url(#${clipId})`}><path d={`M20 ${124 - h}q16 -7 32 0t32 0t32 0t32 0V130H20z`} fill={ready ? '#ffd426' : cool ? '#5aa9d6' : '#ff2e3c'} style={{ animation: 'slosh 1.3s ease-in-out infinite alternate' }} /></g>
        <g style={{ animation: ready ? 'lid .16s infinite' : rage > 65 ? 'lid .5s infinite' : undefined, transformBox: 'fill-box', transformOrigin: '50% 100%' }} stroke={INK} strokeWidth="4.5" strokeLinejoin="round"><path d="M12 64c0-19 24-29 72-29s72 10 72 29z" fill="#d3dbe9" /><path d="M74 35V24h20v11z" fill="#ff2e3c" /><circle cx="84" cy="20" r="7" fill="#3a3448" /></g>
        <g transform="translate(84 103)"><circle r="19" fill="#fff6e6" stroke={INK} strokeWidth="4" /><path d="M7.5 -12a14 14 0 0 1 6.5 12" fill="none" stroke="#ff2e3c" strokeWidth="5" /><g style={{ transform: `rotate(${-118 + rage * 2.36}deg)`, transition: 'transform .18s' }}><path d="M0 4V-13" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g><circle r="3.5" fill={INK} /></g>
      </svg>
);}
const Cooker = memo(function Cooker({ rage, ready, cool, ult, k, low, game, s }: { rage: number; ready: boolean; cool: boolean; ult: number; k: number; low: boolean; game:Game; s:Hud }) {
  const u=ULTS[ult];
  return (
    <div data-donor-cooker="zip3" className={`donor-c-cooker absolute left-[clamp(8px,1.4vw,22px)] flex origin-bottom-left items-end gap-3 ${low ? '' : 'bottom-[max(16px,env(safe-area-inset-bottom))]'}`} style={{ transform: `scale(${k})`, ...(low ? { top: 292 * k, transformOrigin: 'top left' } : {}) }}>
      <CPotArt rage={rage} ready={ready} cool={cool} clipId="week-desktop-pot"/>

      {!low && (
        <div className="pb-1">
          {s.special>0&&<div className="pointer-events-auto flex items-center gap-1 mb-1"><span className="inked text-[11px] font-extrabold" style={sw(4)}>TUYỆT KỸ x{s.special}</span>{SPECIALS.map(x=><button key={x.key} className="btn-sm !bg-glove !px-2 !py-1 text-[10px]" onClick={()=>game.fireSpecial(x.key)}><Key>{x.key}</Key> {x.key===4?'Vũ Trụ':'Vạn Dép'}</button>)}</div>}
          <div className="mb-1.5 flex items-end gap-1.5">{ULTS.map((x, i) => <button type="button" aria-label={x.name} onClick={()=>game.setUlt(i)} key={x.name} className={`pointer-events-auto relative grid place-items-center border-[3px] border-ink ${i === ult ? `size-[42px] ${ready ? 'bg-glove text-ink' : 'bg-paper text-ink'}` : 'size-[30px] bg-ink/70 text-paper/80'}`}><svg viewBox="0 0 24 24" className="size-[72%] fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[i]}</svg>{elemCount(s.ups,x.group)>=2&&<span className="absolute -top-1 -right-1 text-[11px]" title="Cộng hưởng">✨</span>}</button>)}<span className="inked ml-0.5 text-[11.5px] font-extrabold" style={sw(4)}>1 2 3</span></div>
          <div className="inked text-[12.5px] font-extrabold leading-tight" style={sw(4)}>{u.kick}</div>
          <div className="font-display inked whitespace-nowrap text-[17px] leading-tight" style={sw(5)}>{u.name}</div>
          <div className="mt-1 h-[26px] text-[14px] font-extrabold">{ready ? <span className="inline-flex items-center gap-2 text-glove" style={{ animation: 'throb .5s infinite' }}><Key>R</Key><span className="inked font-display font-normal" style={sw(5)}>XÌ XÌ! XẢ NỒI!</span></span> : <span className={`inked ${cool ? 'text-[#9fe8ff]' : ''}`} style={sw(4)}>{cool ? `Nồi đang nguội, Nộ ${rage}%` : `Nộ ${rage}%`}</span>}</div>
        </div>
      )}
    </div>
  );
});

const column = (k: number, row: number) => (!touch ? { top: 24 + 304 * k + row * 62 * k } : innerWidth > innerHeight ? { top: `${22 + row * 13}%`, right: 128 } : { top: `${33 + row * 6}%` });
const Style = memo(function Style({ rank, style, fever, combo, k, low, daily }: { rank: number; style: number; fever: boolean; combo: number; k: number; low: boolean;daily:boolean }) {
  if (!rank && combo < 4) return null;
  const R = RANKS[rank];
  return (
    <div data-donor-grade="zip3" className="donor-c-grade absolute right-[clamp(10px,2vw,34px)] flex origin-top-right flex-col items-end" style={{ ...column(k, low ? 1 : 0), transform: `scale(${k}) rotate(-5deg)` }}>
      {combo >= 4 && <div className="flex items-end gap-2"><span className="font-display inked pb-2 text-[17px] leading-none" style={sw(6)}>liên hoàn</span><span key={combo} className="font-display inked text-[68px] leading-[0.86] text-white" style={{ ...sw(12), animation: 'pop .16s both' }}>{combo}</span></div>}
      {rank > 0 && (
        <div key={rank} className="mt-2 flex items-center gap-2.5" style={{ animation: 'slam .3s both' }}>
          <span className="font-display inked text-right leading-[0.95]" style={{ ...sw(9), color: R.col, fontSize: rank === 6 ? 31 : 27, animation: fever ? 'rainbow .5s infinite alternate' : undefined }}>{rank === 6 ? <>CON NHÀ<br />NGƯỜI TA</> : R.name}</span>
          <span className="font-display inked leading-none" style={{ ...sw(13), color: R.col, fontSize: R.id.length > 2 ? 58 : 76 }}>{R.id}</span>
        </div>
      )}
      {rank>0&&<span className="inked text-[12px] font-extrabold" style={sw(4)}>{daily?'Hạng biểu diễn':'+'+Math.round((R.mult-1)*16)+' điểm / món'}</span>}
      <svg viewBox="0 0 220 34" className="mt-1.5 w-[220px]" aria-hidden>
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M34 6h170c10 0 14 5 14 11s-4 11-14 11H34c-6 0-10-3-12-7H8v-8h14c2-4 6-7 12-7z" fill="#1d1628" /></g>
        <clipPath id="soap"><path d="M34 8h170c8 0 12 4 12 9s-4 9-12 9H34c-5 0-9-3-10-6H10v-6h14c1-3 5-6 10-6z" /></clipPath>
        <g clipPath="url(#soap)"><rect x="0" y="0" width={8 + 212 * style} height="34" fill={R.col} style={{ transition: 'width .2s' }} />{[40, 92, 150, 190].map((x, i) => <circle key={x} cx={x} cy={13 + (i % 2) * 7} r={3 + (i % 3)} fill="#fff" opacity=".55" />)}</g>
      </svg>
    </div>
  );
});


export {Clock as CClock,MomCam as CMomCam,Cooker as CCooker,Style as CStyle};
