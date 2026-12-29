import {memo} from 'react';
import {MomFace} from './DonorMom';
import type { Hud } from '../game/game';
const INK='#17121d';
const AT=[0,.20,.39,.59,.78,.93].map(p=>34+p*440);
export const PigMark=memo(function PigMark(){return <svg viewBox="0 0 44 36" aria-hidden><g stroke={INK} strokeWidth="2.6" strokeLinejoin="round"><path d="M12 28v5h5v-4h10v4h5v-6c3-2 5-5 5-9 0-7-7-12-16-12-3 0-6 .6-8 2L8 5v7c-1 1-2 3-3 5H2v7h4c1 2 3 3 6 4z" fill="#ff7969"/><path d="M18 9h9" stroke="#ffd426" strokeWidth="3"/><path d="M13 16h.1" strokeWidth="4" strokeLinecap="round"/></g></svg>});
export const MotherRoute=memo(function MotherRoute({progress,hot,mood}:{progress:number;hot:boolean;mood:number}){
 const x=34+progress*440,foot=progress>.77;
 return <svg className="comic-route" viewBox="0 0 520 77" aria-hidden>
 <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
 <path d="M8 62h504" strokeWidth="15" strokeLinecap="round"/><path d="M10 62h500" stroke={hot?'#b23b37':'#65576a'} strokeWidth="9" strokeLinecap="round"/><path d="M14 62h492" stroke="#ffe5ab" strokeWidth="2.2" strokeDasharray="13 11"/>
 <path d={`M${AT[0]-26} 24h34v26h-34z`} fill="#fff6e6"/><path d={`M${AT[0]-30} 24l5-10h32l5 10c0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0z`} fill="#ef5b4f"/>
 <path d={`M${AT[1]} 54V32`} strokeWidth="5"/><rect x={AT[1]-7} y="8" width="14" height="27" rx="4" fill="#2b2433"/><circle cx={AT[1]} cy="15" r="4" fill="#ff2e3c" strokeWidth="0"/><circle cx={AT[1]} cy="22" r="3" fill="#5a4a30" strokeWidth="0"/><circle cx={AT[1]} cy="29" r="3" fill="#2f5a3c" strokeWidth="0"/>
 <path d={`M${AT[2]-11} 52c0-14 4-20 11-20s11 6 11 20z`} fill="#2f9c8f"/><circle cx={AT[2]} cy="27" r="8" fill="#f7c79c"/><path d={`M${AT[2]-17} 26l17-15 17 15q-17 6-34 0z`} fill="#f3dc9a"/><path d={`M${AT[2]+15} 8h27v14h-17l-6 6v-6h-4z`} fill="#fff6e6"/><path d={`M${AT[2]+21} 15h.1M${AT[2]+28} 15h.1M${AT[2]+35} 15h.1`} strokeWidth="3.6" strokeLinecap="round"/>
 <path d={`M${AT[3]} 54V28`} strokeWidth="5"/><rect x={AT[3]-11} y="8" width="22" height="22" rx="3" fill="#2673d9"/><path d={`M${AT[3]-3} 25V13h5q4 1 4 4t-4 4h-5`} stroke="#fff" strokeWidth="3" fill="none"/>
 <path d={`M${AT[4]-18} 54h11v-9h11v-9h11v-9h11v27z`} fill="#d8b48a"/>
 <path d="M470 54V10h28v44z" fill="#a65f35"/><path d="M475 15h18v13h-18zM475 33h18v16h-18z" fill="#bd7341" strokeWidth="2"/><circle cx="493" cy="32" r="2.2" fill="#ffd426" strokeWidth="1.5"/>
 </g>
 <g style={{transform:`translate(${x}px,46px)`,transition:'transform .65s linear'}}>
 <g className="comic-rider" stroke={INK} strokeWidth="3" strokeLinejoin="round">
 {foot?<><path d="M-9 8c0-20 3-28 9-28s9 8 9 28z" fill="#8a3a86"/><path d="M-5 8v7M5 8v7" strokeWidth="5" stroke="#f7c79c"/><path d="M-9 16h8M1 16h8" strokeWidth="5" stroke="#f6e7ba" strokeLinecap="round"/></>:<><path d="M-17 4L-10-6h12l6 6 9-14" fill="none" strokeWidth="6" strokeLinecap="round"/><path d="M-18 4l6-10h14l5 10z" fill="#e2322f"/><path d="M8-14l9 1M-13-9h13" strokeWidth="5" strokeLinecap="round"/><circle cx="-14" cy="8" r="8" fill="#2b2433"/><circle cx="16" cy="8" r="8" fill="#2b2433"/><path d="M-9-9c0-9 3-13 8-13s6 5 6 13z" fill="#8a3a86"/><path d="M4-17l9 3" stroke="#f7c79c" strokeWidth="4.5" strokeLinecap="round"/></>}
 <g transform="translate(0 -30) scale(.39)"><MomFace mood={mood} x={.8}/></g>
 </g>
 </g>
 </svg>
});
export const PressureCooker=memo(function PressureCooker({value,ready,color}:{value:number;ready:boolean;color:string}){
 const y=123-Math.max(0,Math.min(100,value))*.46;
 return <svg role="meter" aria-label="Nồi áp suất Nộ" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={'comic-pot '+(ready?'is-ready':'')} viewBox="0 0 170 165">
 <g fill={color} stroke={INK} strokeWidth="3" strokeLinejoin="round">{[0,1,2,3,4].map((i)=><path key={i} transform={`translate(${46+i*19.5} 160) scale(${.5+value*.006})`} d="M0 0C-9-4-9-14-3-20-2-15 1-15 1-22 8-16 10-5 0 0z"/>)}</g>
 {value>53&&<g className="comic-steam" fill="#fff6e6" stroke={INK} strokeWidth="2.6"><circle cx="70" cy="13" r="8"/><circle cx="100" cy="8" r="10"/><circle cx="84" cy="-1" r="7"/></g>}
 <g stroke={INK} strokeWidth="4.6" strokeLinejoin="round"><path d="M22 84H8v14h14M148 84h14v14h-14" fill="#2b2433"/><path d="M20 62h130l-6 70q-3 10-14 10H40q-11 0-14-10z" fill="#cfd6e6"/><path d="M124 66h16l-5 62q-2 8-10 8h-8q8-30 7-70z" fill="#8f97b5" stroke="none"/><rect x="42" y="74" width="86" height="52" rx="9" fill="#1c1424"/></g>
 <clipPath id="comic-pot-fill"><rect x="44.3" y="76.3" width="81.4" height="47.4" rx="7"/></clipPath><path clipPath="url(#comic-pot-fill)" d={`M44 124V${y}Q65 ${y-3} 85 ${y}T126 ${y}V124z`} fill={ready?'#ffd426':value>60?'#ff782e':'#ff2e3c'}/>
 <text x="85" y="110" textAnchor="middle" fontSize="32" fill="#fff6e6" stroke={INK} strokeWidth="6" paintOrder="stroke" fontFamily="var(--font-display)">{ready?'XẢ!':Math.round(value)}</text>
 <g className="comic-pot-lid" stroke={INK} strokeWidth="4.6" strokeLinejoin="round"><path d="M14 62q4-28 71-28t71 28q-71 8-142 0z" fill="#e6ebf5"/><path d="M34 52q14-10 40-11" stroke="#fff" fill="none" strokeLinecap="round"/><path d="M62 36q23-14 46 0" fill="none" strokeWidth="10"/><path d="M62 36q23-14 46 0" fill="none" stroke="#ff2e3c" strokeWidth="4"/><rect x="79" y="17" width="12" height="13" rx="3" fill="#ffd426" strokeWidth="3.6"/></g>
 </svg>
});
export const MomMeter=memo(function MomMeter({s}:{s:Hud}){
 const met=s.pct>=s.goal, mood=s.momFight?-1:s.time<12?-.88:Math.min(.9,Math.max(-.45,(s.pct/Math.max(1,s.goal))*1.5-.45));
 return <svg className="comic-mom-meter" viewBox="0 0 178 181" aria-label={`Sạch ${s.pct}%, mục tiêu ${s.goal}%`}>
 <defs><pattern id="comic-dobo" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(12)"><rect width="30" height="30" fill="#8a3a86"/>{([[8,8,'#ff9ab8'],[24,24,'#ffd66b']] as const).map(([x,y,c])=><g key={c}>{[0,1,2,3,4].map(i=><circle key={i} cx={x+Math.cos(i*1.257)*4.2} cy={y+Math.sin(i*1.257)*4.2} r="3.3" fill={c}/>)}<circle cx={x} cy={y} r="2.4" fill="#fff3d6"/></g>)}</pattern></defs>
 <g stroke={INK} strokeLinejoin="round" strokeWidth="5"><path d="M50 102Q18 119 32 155l20 5M128 102Q160 116 151 149l-15 12" fill="none" strokeWidth="21"/><path d="M50 102Q18 119 32 155l20 5M128 102Q160 116 151 149l-15 12" fill="none" stroke="#a04a9b" strokeWidth="12"/><path d="M48 104Q89 86 132 104l14 68Q89 188 35 172Z" fill="url(#comic-dobo)"/></g>
 <g transform="translate(89 58) scale(.92)"><MomFace mood={mood} x={-.4} y={.4}/></g>
 <g transform="rotate(-3 89 138)"><rect x="29" y="112" width="120" height="53" rx="2" fill={met?'#c8ffd6':'#fff6e6'} stroke={INK} strokeWidth="4"/><circle cx="89" cy="112" r="5" fill="#ff2e3c" stroke={INK} strokeWidth="3"/><text x="89" y="142" fontFamily="var(--font-display)" fontSize="31" fill={INK} textAnchor="middle">{s.pct}%</text><text x="89" y="155" textAnchor="middle" fontSize="10.5" fontWeight="900" fill={met?'#1c7a3d':'#bc372b'}>{s.momFight?'MẸ TỚI RỒI!':met?'Mẹ chịu rồi!':`Mẹ cần ${s.goal}%`}</text></g>
 </svg>
});

export const RoachSvg = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 200 260" className={className} aria-hidden>
    {[[1, 96, 18], [1, 132, 2], [1, 168, -22], [-1, 96, -18], [-1, 132, -2], [-1, 168, 22]].map(([s, y, r], i) => <g key={i} style={{ transformOrigin: `100px ${y}px`, animation: `comic-leg .11s ${i * 0.03}s infinite alternate` }}><path d={`M${100 + s * 34} ${y}q${s * 36} ${r - 14} ${s * 52} ${r}t${s * 18} ${26}`} fill="none" stroke="#3a1418" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></g>)}
    <path d="M84 52C70 20 44 10 14 22M116 52c14-32 40-42 70-30" fill="none" stroke="#3a1418" strokeWidth="5" strokeLinecap="round" style={{ transformOrigin: '100px 50px', animation: 'comic-leg .3s infinite alternate' }} />
    <ellipse cx="100" cy="158" rx="52" ry="88" fill="#a8562a" stroke={INK} strokeWidth="7" /><path d="M100 88v150" stroke={INK} strokeWidth="5" /><path d="M66 118c-8 26-8 56 2 88M78 106c-3 12-4 22-4 34" stroke="#e0a060" strokeWidth="6" fill="none" strokeLinecap="round" />
    <path d="M52 92c4-34 26-46 48-46s44 12 48 46c-20 14-76 14-96 0z" fill="#d08a42" stroke={INK} strokeWidth="7" />
    {[1, -1].map((s) => <g key={s}><circle cx={100 + s * 21} cy="62" r="15" fill="#fff6d8" stroke={INK} strokeWidth="5" /><circle cx={100 + s * 17} cy="65" r="5.500" fill="#d01226" /><path d={`M${100 + s * 6} 50l${s * 32} -13`} stroke={INK} strokeWidth="8" strokeLinecap="round" /></g>)}
    <path d="M84 86l8 7 8-7 8 7 8-7" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

