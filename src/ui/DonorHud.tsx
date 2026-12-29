// Original A Route/Cooker/Grade/MomBoard/OrderCard, B Notes and C MomCam.
import {memo,useRef} from 'react';
import type {Hud as H, Hud,Game} from '../game/game';
import {useLive,useBZoom} from './DonorLive';
import {MomBadge,MomFace,paintFace} from './DonorMom';
import {MomFace as PhotoMom} from '../tower/ui/bits';
import {RANKS} from '../fusion/style';
import {sw} from './kit';
const INK='#0d0a14',SKIN='#f7c79c';
export const Slipper = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 20" className={className} aria-hidden>
    <path d="M3 11c0-5 6-6 12-5 6 0 10-3 16-3 5 0 7 3 7 7s-3 7-8 7c-6 0-10-2-15-2-7 0-12 1-12-4z" fill="#f6e7ba" stroke="#0d0a14" strokeWidth="2.4" />
    <path d="M18 5c3-3 9-4 13-2 2 4 2 9-1 13-5 0-9-1-12-2 2-3 2-6 0-9z" fill="#c39a70" stroke="#0d0a14" strokeWidth="2.4" />
  </svg>
);
const AT = [0, 0.2, 0.38, 0.58, 0.76, 0.9].map((p) => 34 + p * 440);
export function Route({ s, game }: { s: H; game: Game }) {
  const bike = useRef<SVGGElement>(null), ride = useRef<SVGGElement>(null), walk = useRef<SVGGElement>(null), face = useRef<SVGGElement>(null), wheel = useRef<SVGGElement>(null), x = useRef(34);
  const home = s.momFight;
  useLive(game, (l, dt, t) => {
    if (!bike.current || !ride.current || !walk.current || !face.current) return;
    const p = 1 - Math.max(0, Math.min(1, l.time / l.max)), to = home ? 470 + Math.sin(t * 2) * 6 : 34 + p * 440, back = to < x.current - 1.5; x.current += (to - x.current) * (1 - Math.exp(-5 * dt));
    const foot = p > 0.77 || home, stuck = !home && p > 0.21 && p < 0.37; bike.current.setAttribute('transform', `translate(${x.current.toFixed(1)} ${(45 - Math.abs(Math.sin(t * (foot ? 9 : 17))) * (stuck ? 0.4 : foot ? 5 : 2)).toFixed(1)}) scale(${back ? -1 : 1} 1)`);
    ride.current.style.display = foot ? 'none' : ''; walk.current.style.display = foot ? '' : 'none'; wheel.current?.setAttribute('transform', `rotate(${((t * (stuck ? 20 : 620)) % 360).toFixed(0)})`);
    paintFace(face.current, p > 0.85 ? -0.9 : p > 0.38 && p < 0.56 ? 0.9 : l.mood, 1, 0);
  });
  return (
      <svg data-donor-route="zip1" viewBox="0 0 520 74" className="comic-route mt-[-4px] block w-full overflow-visible" aria-hidden>
        <g stroke="#0d0a14" strokeWidth="3" strokeLinejoin="round">
          <path d="M8 60h504" strokeWidth="15" strokeLinecap="round" /><path d="M10 60h500" stroke="#5b5168" strokeWidth="9" strokeLinecap="round" /><path d="M14 60h492" stroke="#fff6e6" strokeWidth="2.2" strokeDasharray="12 11" />
          {/* market */}<path d={`M${AT[0] - 26} 22h34v26h-34z`} fill="#fff6e6" /><path d={`M${AT[0] - 30} 22l5-10h32l5 10c0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0 0 5-7 5-7 0z`} fill="#ff5a4e" />
          {/* red light */}<path d={`M${AT[1]} 52V30`} strokeWidth="5" /><rect x={AT[1] - 7} y="6" width="14" height="27" rx="4" fill="#2b2433" /><circle cx={AT[1]} cy="13" r="4" fill="#ff2e3c" strokeWidth="0" /><circle cx={AT[1]} cy="20" r="3" fill="#5a4a30" strokeWidth="0" /><circle cx={AT[1]} cy="27" r="3" fill="#2f5a3c" strokeWidth="0" />
          {/* cô Sáu */}<path d={`M${AT[2] - 11} 50c0-14 4-20 11-20s11 6 11 20z`} fill="#2f9c8f" /><circle cx={AT[2]} cy="25" r="8" fill="#f7c79c" /><path d={`M${AT[2] - 17} 24l17-15 17 15q-17 6-34 0z`} fill="#f3dc9a" /><path d={`M${AT[2] + 15} 6h27v14h-17l-6 6v-6h-4z`} fill="#fff6e6" strokeWidth="2.4" /><path d={`M${AT[2] + 21} 13h.1M${AT[2] + 28} 13h.1M${AT[2] + 35} 13h.1`} strokeWidth="3.6" strokeLinecap="round" />
          {/* parking */}<path d={`M${AT[3]} 52V26`} strokeWidth="5" /><rect x={AT[3] - 11} y="6" width="22" height="22" rx="3" fill="#2673d9" /><path d={`M${AT[3] - 3} 23V11h5q4 1 4 4t-4 4h-5`} stroke="#fff" strokeWidth="3" fill="none" />
          {/* stairs */}<path d={`M${AT[4] - 18} 52h11v-9h11v-9h11v-9h11v27z`} fill="#d8b48a" />
          {/* door */}<path d="M470 52V8h28v44z" fill="#a65f35" /><path d="M475 13h18v13h-18zM475 31h18v16h-18z" fill="#bd7341" strokeWidth="2" /><circle cx="493" cy="30" r="2.2" fill="#ffd426" strokeWidth="1.5" />
        </g>
        <g ref={bike}>
          <g ref={ride} stroke="#0d0a14" strokeWidth="3" strokeLinejoin="round"><path d="M-17 4L-10-6h12l6 6 9-14" fill="none" strokeWidth="6" strokeLinecap="round" /><path d="M-18 4l6-10h14l5 10z" fill="#e2322f" /><path d="M8-14l9 1M-13-9h13" strokeWidth="5" strokeLinecap="round" /><circle cx="-14" cy="8" r="8" fill="#2b2433" /><circle cx="16" cy="8" r="8" fill="#2b2433" /><g transform="translate(16 8)"><g ref={wheel}><path d="M-5 0H5M0-5V5" stroke="#cfd6e6" strokeWidth="2" /></g></g><path d="M-9-9c0-9 3-13 8-13s6 5 6 13z" fill="#8a3a86" /><path d="M4-17l9 3" stroke="#f7c79c" strokeWidth="4.5" strokeLinecap="round" /></g>
          <g ref={walk} stroke="#0d0a14" strokeWidth="3" strokeLinejoin="round" style={{ display: 'none' }}><path d="M-9 8c0-20 3-28 9-28s9 8 9 28z" fill="#8a3a86" /><path d="M-5 8v7M5 8v7" strokeWidth="5" stroke="#f7c79c" /><path d="M-9 16h8M1 16h8" strokeWidth="5" stroke="#f6e7ba" strokeLinecap="round" /></g>
          <g transform="translate(0 -34) scale(.34)"><MomFace gRef={face} x={1} /></g>
        </g>
      </svg>
  );
}
const FLAME = 'M0 0C-9-4-9-14-3-20-2-15 1-15 1-22 8-16 10-5 0 0z';
export function Cooker({ s, game }: { s: H; game: Game }) {
  const lid = useRef<SVGGElement>(null), soup = useRef<SVGPathElement>(null), steam = useRef<SVGGElement>(null), fire = useRef<SVGGElement>(null), val = useRef<SVGGElement>(null), k = useRef(0);
  useLive(game, (l, dt, t) => {
    if (!lid.current || !soup.current || !steam.current || !fire.current || !val.current) return;
    k.current += (Math.min(1, l.rage) - k.current) * (1 - Math.exp(-9 * dt)); const r = k.current, full = l.rage >= 1, a = full ? 1 : r * r * 0.4, y = 122 - r * 46;
    lid.current.setAttribute('transform', `translate(${(Math.sin(t * 61) * a * 2.2).toFixed(1)} ${(-Math.abs(Math.sin(t * 37)) * a * 7).toFixed(1)}) rotate(${(Math.sin(t * 43) * a * 4).toFixed(1)} 85 60)`);
    let d = `M44 124V${y.toFixed(1)}`; for (let i = 0; i <= 8; i++) d += `L${44 + i * 10.25} ${(y + Math.sin(t * 7 + i * 1.3) * (1.5 + r * 3)).toFixed(1)}`; soup.current.setAttribute('d', `${d}V124z`); soup.current.setAttribute('fill', full ? '#ffd426' : r > 0.6 ? '#ff7a2e' : '#ff2e3c');
    steam.current.style.opacity = String(Math.max(0, (r - 0.55) * 2.2)); steam.current.setAttribute('transform', `translate(0 ${(-(t * 40) % 14).toFixed(1)})`); val.current.setAttribute('transform', `translate(85 20) rotate(${full ? ((t * 900) % 360).toFixed(0) : 0})`);
    const f = 0.35 + game.fusion.style.rank * 0.17; fire.current.childNodes.forEach((n, i) => (n as SVGElement).setAttribute('transform', `translate(${46 + i * 19.5} 158) scale(${(f * (0.9 + 0.2 * Math.sin(t * 19 + i * 2))).toFixed(2)} ${(f * (1 + 0.35 * Math.sin(t * 23 + i * 3))).toFixed(2)})`));
  });
  return (
    <svg viewBox="0 0 170 162" data-donor-cooker="zip1" className="comic-pot w-[clamp(96px,min(12vw,19.5vh),158px)] shrink-0 overflow-visible" role="meter" aria-label="Nồi áp suất Nộ" aria-valuenow={s.rage} aria-valuemin={0} aria-valuemax={100}>
      <g ref={fire} stroke="#0d0a14" strokeWidth="3" strokeLinejoin="round" fill={RANKS[game.fusion.style.rank].col}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={FLAME} />)}</g>
      <g ref={steam} fill="#fff6e6" stroke="#0d0a14" strokeWidth="2.6" style={{ opacity: 0 }}><circle cx="70" cy="8" r="8" /><circle cx="100" cy="0" r="10" /><circle cx="84" cy="-12" r="7" /></g>
      <g stroke="#0d0a14" strokeWidth="4.6" strokeLinejoin="round">
        <path d="M22 84H8v14h14M148 84h14v14h-14" fill="#2b2433" /><path d="M20 62h130l-6 70q-3 10-14 10H40q-11 0-14-10z" fill="#cfd6e6" /><path d="M124 66h16l-5 62q-2 8-10 8h-8q8-30 7-70z" fill="#8f97b5" stroke="none" />
        <rect x="42" y="74" width="86" height="52" rx="9" fill="#1c1424" />
      </g>
      <clipPath id="pot"><rect x="44.3" y="76.3" width="81.4" height="47.4" rx="7" /></clipPath><path ref={soup} clipPath="url(#pot)" fill="#ff2e3c" />
      <text x="85" y="112" textAnchor="middle" fontSize="32" fill="#fff6e6" stroke="#0d0a14" strokeWidth="6" paintOrder="stroke" style={{ fontFamily: 'var(--font-display)' }}>{s.ready ? 'XẢ!' : s.rage}</text>
      <g ref={lid} stroke="#0d0a14" strokeWidth="4.6" strokeLinejoin="round"><path d="M14 62q4-28 71-28t71 28q-71 8-142 0z" fill="#e6ebf5" /><path d="M34 52q14-10 40-11" stroke="#fff" fill="none" strokeLinecap="round" /><path d="M62 36q23-14 46 0" fill="none" strokeWidth="10" /><path d="M62 36q23-14 46 0" fill="none" stroke="#ff2e3c" strokeWidth="4" /><g ref={val}><rect x="-6" y="-7" width="12" height="13" rx="3" fill="#ffd426" strokeWidth="3.6" /></g></g>
    </svg>
  );
}

export function Grade({ s, game }: { s: H; game: Game }) {
  const bar = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), r = RANKS[game.fusion.style.rank];
  useLive(game, (l, _, t) => { if (bar.current) bar.current.style.width = `${l.rank * 100}%`; if (box.current) { const a = game.fusion.style.rank * 0.5, p = Math.abs(Math.sin(l.beat * Math.PI)) * game.fusion.style.rank * 0.012; box.current.style.transform = `rotate(${(-5 + Math.sin(t * 31) * a * 0.5).toFixed(2)}deg) scale(${(1 + p).toFixed(3)})`; } });
  return (
    <div data-donor-grade="zip1" className="donor-grade absolute right-[clamp(10px,1.8vw,28px)] top-[calc(clamp(150px,min(20vw,36vh),290px)+26px)] text-right max-sm:top-[136px] max-sm:origin-top-right max-sm:scale-[.72] sm:pointer-coarse:right-[116px] sm:pointer-coarse:top-[46px] sm:pointer-coarse:origin-top-right sm:pointer-coarse:scale-[.62]">
      <div ref={box} className="origin-right">
        <div key={game.fusion.style.rank} className={`font-display leading-[0.8] ${game.fusion.style.rank > 5 ? 'text-[clamp(44px,9.5vh,84px)]' : 'text-[clamp(52px,12vh,108px)]'} inked`} style={{ ...sw(13), color: r.col, animation: 'pop .22s both' }}>{r.id}</div>
        <div className="font-display inked mt-2 whitespace-nowrap text-[clamp(13px,2.3vh,20px)] leading-none" style={{ ...sw(6), color: game.fusion.style.rank ? r.col : undefined }}>{r.name}</div>
        <div className="ml-auto mt-1.5 h-[9px] w-[clamp(90px,11vw,150px)] border-[2.5px] border-ink bg-ink/80"><div ref={bar} className="h-full" style={{ background: r.col }} /></div>
        {game.fusion.style.rank > 0 && <div className="inked mt-1 text-[11.5px] font-extrabold" style={sw(3.5)}>{s.mode==='daily'?'Hạng biểu diễn':'+'+Math.round((r.mult-1)*16)+' điểm / món'}</div>}
        {game.fusion.fever>0&&<strong className="inked block mt-1 text-glove text-[13px]" style={sw(4)}>FEVER ×1.2 · {Math.ceil(game.fusion.fever)}s</strong>}
      </div>
    </div>
  );
}

const Slip = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round">
    <path d="M-20 0c0-8 9-10 18-8 8 2 14-3 21-1 6 2 6 13 0 15-8 2-14 1-22 2-11 1-17 0-17-8z" fill="#f6e7ba" /><path d="M-3-8c4-6 13-8 20-4 2 5 2 11-1 16-7 1-14 0-19-3 3-3 2-6 0-9z" fill="#c39a70" />
  </g>
);
const Toes = ({ x }: { x: number }) => <g stroke={INK} strokeWidth="3.4"><path d={`M${x - 17} 246c0-9 8-12 17-12s17 3 17 12c0 6-7 8-17 8s-17-2-17-8z`} fill={SKIN} />{[-10, -4, 2, 8].map((o) => <path key={o} d={`M${x + o} 247v5`} strokeWidth="2.2" />)}</g>;
const Duster = () => (
  <g strokeLinejoin="round"><path d="M0 0v-46" stroke={INK} strokeWidth="9" strokeLinecap="round" /><path d="M0 0v-46" stroke="#e0b060" strokeWidth="4.6" strokeLinecap="round" />
    <path d="M0-98c14 6 21 20 15 28 7 6 5 15-3 18l-12 6-12-6c-8-3-10-12-3-18-6-8 1-22 15-28z" fill="#c4572a" stroke={INK} strokeWidth="4" /><path d="M0-92v42M-9-76l9 9 9-9M-10-62l10 8 10-8" stroke="#2f2a44" strokeWidth="3.4" fill="none" strokeLinecap="round" /></g>
);

/**
 * The scoreboard is your mother. Face = how clean the flat is, eyes = where you are,
 * height = how close she is to the door, feet = how many slippers she has left to throw.
 */
export function MomBoard({ s, game }: { s: Hud; game: Game }) {
  const face = useRef<SVGGElement>(null), box = useRef<HTMLDivElement>(null), arm = useRef<SVGGElement>(null), hip = useRef<SVGGElement>(null), mood = useRef(0), look = useRef(0);
  const ok = s.pct >= s.goal, last = s.mode!=='classic' && s.hp <= 1;
  useLive(game, (l, dt, t) => {
    if (!face.current || !box.current || !arm.current || !hip.current) return;
    const k = 1 - Math.exp(-6 * dt); mood.current += (l.mood - mood.current) * k; look.current += ((l.hx - 0.93) * 2.2 - look.current) * k;
    paintFace(face.current, mood.current, Math.max(-1, Math.min(0.6, look.current)), 0.7);
    const near = 1 - Math.max(0, Math.min(1, l.time / l.max)), hop = Math.abs(Math.sin(l.beat * Math.PI)) * 2.4, j = l.jolt * Math.sin(t * 70) * 7, mad = mood.current < -0.42 || last;
    box.current.style.transform = `translate(${j.toFixed(1)}px,${(-hop).toFixed(1)}px) scale(${(0.86 + near * near * 0.34).toFixed(3)}) rotate(${(j * 0.6).toFixed(1)}deg)`;
    arm.current.style.display = mad ? '' : 'none'; hip.current.style.display = mad ? 'none' : ''; if (mad) arm.current.setAttribute('transform', `rotate(${(Math.sin(t * 13) * 7).toFixed(1)} 130 128)`);
  });
  const sleeve = (d: string, w = 17) => <><path d={d} stroke={INK} strokeWidth={w + 7} fill="none" strokeLinecap="round" /><path d={d} stroke="#a04a9b" strokeWidth={w} fill="none" strokeLinecap="round" /></>;
  return (
    <div data-donor-mother="zip1" className="donor-mom-board w-[clamp(92px,min(11.6vw,21vh),176px)] shrink-0">
      <div ref={box} className="origin-top-right will-change-transform" role="img" aria-label={`Sạch ${s.pct}%, mẹ cần ${s.goal}%. `}>
        <svg viewBox="0 0 190 266" className="block w-full overflow-visible">
          <defs><pattern id="dobo" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(12)"><rect width="34" height="34" fill="#8a3a86" />{([[9, 9, '#ff9ab8'], [26, 25, '#ffd66b']] as const).map(([x, y, c]) => <g key={c}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + Math.cos(i * 1.257) * 4.4} cy={y + Math.sin(i * 1.257) * 4.4} r="3.4" fill={c} />)}<circle cx={x} cy={y} r="2.4" fill="#fff3d6" /></g>)}</pattern></defs>
          {!last && <g transform="translate(40 208) rotate(-158)"><Duster /></g>}
          {sleeve('M62 128Q22 142 36 176 44 188 60 180')}
          <g ref={hip}>{sleeve('M128 128Q168 142 154 176 146 188 130 180')}</g>
          {[70, 104].map((x) => <path key={x} d={`M${x} 204h20v30h-20z`} fill="url(#dobo)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />)}
          <path d="M58 118Q95 104 132 118L143 208Q95 219 47 208z" fill="url(#dobo)" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
          {!last ? <Slip x={76} y={246} r={-3} s={0.95} /> : <Toes x={76} />}
          {!last ? <Slip x={118} y={246} r={3} s={0.95} /> : <Toes x={118} />}
          <g transform="rotate(-3 95 158)">
            <rect x="47" y="131" width="96" height="60" rx="3" fill={ok ? '#c8ffd6' : '#fff6e6'} stroke={INK} strokeWidth="4.6" /><circle cx="95" cy="131" r="5.5" fill="#ff2e3c" stroke={INK} strokeWidth="3" />
            <text x="95" y="169" textAnchor="middle" fontSize="35" fill={INK} style={{ fontFamily: 'var(--font-display)' }}>{s.pct}%</text>
            <text x="95" y="184" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={ok ? '#1c7a3d' : '#d3202f'} style={{ fontFamily: 'var(--font-sans)' }}>{s.momFight ? 'MẸ TỚI RỒI!' : ok ? 'mẹ chịu rồi' : `mẹ cần ${s.goal}%`}</text>
          </g>
          <g transform="translate(95 66)"><MomFace gRef={face} /></g>
          <g ref={arm} style={{ display: 'none' }}>{sleeve('M129 128Q164 128 164 88')}<circle cx="164" cy="78" r="10" fill={SKIN} stroke={INK} strokeWidth="4" />{last ? <g transform="translate(164 82) rotate(24)"><Duster /></g> : <Slip x={164} y={54} r={-76} s={1.15} />}</g>
        </svg>
        
      </div>
    </div>
  );
}
const MOODS = ['Đang nghi ngờ', 'SẮP NỔ', 'Sốc tận óc', 'Tạm hài lòng', 'Cầm sẵn dép', 'Rưng rưng tự hào'];
export const MomCam = memo(function MomCam({ mom,pct,goal }: { mom: number;pct:number;goal:number }) {
  return (
    <div data-donor-momcam="zip3" className="donor-momcam w-[172px] origin-top-right shrink-0">
      <div className="relative rotate-[2.4deg] border-[4px] border-ink bg-[#f0b84c] shadow-[5px_5px_0_#0d0a14]">
        <div className="overflow-hidden"><PhotoMom key={mom} i={mom} className="aspect-[1.22] w-full" style={{ backgroundPosition: `${(mom % 3) * 50}% ${mom < 3 ? 12 : 88}%`, backgroundSize: '300% 246%', animation: `slam .22s both, ${mom === 1 ? 'jitter .2s infinite .22s' : 'swing 3s ease-in-out infinite .22s'}` }} /></div>
        <span className="absolute left-1.5 top-1.5 flex items-center gap-1.5 bg-ink px-1.5 py-[2px] text-[10.5px] font-extrabold leading-none text-paper"><i className="size-[7px] rounded-full bg-alarm" style={{ animation: 'blink 1s infinite' }} />MẸ CAM</span>
        <span className={`block bg-ink px-1 pb-[4px] pt-[3px] text-center text-[12px] font-extrabold leading-tight ${mom === 1 ? 'text-alarm' : mom === 3 || mom === 5 ? 'text-[#8dff9a]' : 'text-paper'}`}>{MOODS[mom]}</span>
      </div>
      <div data-donor-cam-score="zip3" className="mt-3 flex items-end justify-between"><span className="font-display inked text-[34px] leading-none tabular-nums" style={sw(8)}>{pct}<small className="text-[0.55em]">%</small></span><span className="inked pb-0.5 text-[12px] font-extrabold" style={sw(4)}>{pct>=goal?'đủ sạch rồi!':`mẹ cần ${goal}%`}</span></div>
    </div>
  );
});
export function Notes({ notes,scale=false }: {notes:{text:string;n:number;have:number;done:boolean}[];scale?:boolean}) {
  const z=useBZoom();
  return (
    <ul data-donor-notes="zip2" className="uiz fine short-hide mt-3 space-y-2.5" style={{zoom:scale?z:1}}>
      {notes.map((n, i) => (
        <li key={n.text} className={`sticky ${n.done ? 'sticky-done' : ''}`} style={{ rotate: `${[-2.200, 1.500][i % 2]}deg` }}>
          {n.text}{n.n > 1 && !n.done && <b className="ml-1.5 font-sans text-[12px] tabular-nums">{Math.min(n.n, Math.floor(n.have))}/{n.n}</b>}
          {n.done && <svg viewBox="0 0 200 24" preserveAspectRatio="none" className="absolute inset-x-1 top-1/2 h-5 -translate-y-1/2" aria-hidden><path d="M2 14Q50 2 98 12T198 8" fill="none" stroke="#d3202f" strokeWidth="4" strokeLinecap="round" pathLength="1" style={{ strokeDasharray: 1, animation: 'pen .4s both' }} /></svg>}
        </li>
      ))}
    </ul>
  );
}

export function OrderCard({ k, ask, game }: { k: number; ask: string; game: Game }) {
  const bar = useRef<HTMLDivElement>(null), spark = useRef<HTMLSpanElement>(null), box = useRef<HTMLDivElement>(null);
  useLive(game, (l, _, t) => {
    const o = l.orders[k]; if (!o || !bar.current || !spark.current || !box.current) return;
    bar.current.style.width = `${o[0] * 100}%`; spark.current.style.left = `${o[0] * 100}%`; spark.current.style.transform = `translate(-50%,-50%) scale(${0.8 + Math.abs(Math.sin(t*37)) * 0.5}) rotate(${(t * 400) % 360}deg)`;
    box.current.style.transform = o[0] < 0.34 ? `translateX(${(Math.sin(t * 60) * 2.4).toFixed(1)}px)` : ''; box.current.style.background = o[1] > 0 ? `linear-gradient(90deg,#8dffb0 ${o[1] * 100}%,#fff6e6 ${o[1] * 100}%)` : '#fff6e6';
  });
  return (
    <div data-donor-order="zip1" className="flex items-end gap-2" style={{ animation: 'slidein .22s cubic-bezier(.2,.9,.3,1.3) both' }} role="status">
      <MomBadge mood={-0.4} />
      <div ref={box} className="min-w-0 flex-1 rounded-[16px] rounded-bl-[3px] border-[3px] border-ink bg-paper px-3.5 pb-2.5 pt-2 text-ink">
        <div className="text-[15px] font-extrabold leading-snug">{ask}</div>
        <div className="relative mt-1.5 mr-8 h-[5px] bg-ink/20"><div ref={bar} className="h-full bg-[repeating-linear-gradient(90deg,#8a5a34_0_5px,#c98a3c_5px_10px)]" /><span ref={spark} className="absolute top-1/2 size-4 bg-[#ffb02e] [clip-path:polygon(50%_0,61%_35%,100%_50%,61%_65%,50%_100%,39%_65%,0_50%,39%_35%)]" /><Slipper className="absolute -right-8 -top-[7px] w-8" /></div>
      </div>
    </div>
  );
}
