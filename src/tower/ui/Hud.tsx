import { memo, useRef, type PointerEvent } from 'react';
import familyUrl from '@/assets/family.jpg';
import { WHO } from '../game/chat';
import type { Btn } from '../game/core/input';
import { BOSS, bossOf, GAIT, pace } from '../game/floors';
import { NEED, RANKS, STAGES, ULTS, type Game, type Hud as H } from '../game/game';
import { UP } from '../game/upgrades';
import { Avatar, HeroFace, Key, mmss, MomFace, sw, useScale } from './bits';

const INK = '#0d0a14';
const ICON = [
  <path key="0" d="M12 3c6 0 9 4 9 8s-3 7-8 7-7-3-7-6 2-5 5-5 4 2 4 4-1 3-3 3" />,
  <path key="1" d="M2 18c4 0 4-3 6-7s6-7 10-6c3 1 4 4 2 6-1-2-4-2-5 0-1 3 2 5 7 5M2 21h20" />,
  <path key="2" d="M4 16c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4zM6 12c0-2 3-4 6-4s6 2 6 4M8 8c0-2 2-3 4-3s4 1 4 3" />,
];
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

/* ------------------------------------------------------------------ the rooster: an alarm clock with anxiety */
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
const Clock = memo(function Clock({ time, stage, delta, fever, k }: { time: number; stage: number; delta: H['delta']; fever: boolean; k: number }) {
  const m = fever ? 0 : time <= 10 ? 2 : time <= 28 ? 1 : 0;
  return (
    <div className="absolute left-1/2 top-[max(18px,env(safe-area-inset-top))] w-[236px] origin-top" style={{ transform: `translateX(-50%) scale(${k * 0.88})` }}>
      <div role="timer" aria-label={`Còn ${time} giây`} className="relative h-[146px]" style={{ animation: m === 2 ? 'jitter .26s infinite' : m === 1 ? 'throb 1s infinite' : 'swing 2.8s ease-in-out infinite' }}>
        <Rooster m={m} fever={fever} />
        <div className={`font-display inked absolute inset-x-0 top-[70px] text-center text-[50px] leading-none tabular-nums ${fever ? 'text-glove' : 'text-white'}`} style={sw(10)}>{mmss(time)}</div>
      </div>
      <div className="inked mt-0.5 text-center text-[14px] font-extrabold" style={sw(5)}>{fever ? 'Mẹ đứng lại rưng rưng' : `Mẹ: ${STAGES[stage].toLowerCase()}`}</div>
      {delta && (
        <div key={delta.id} className={`font-display inked absolute left-[calc(100%-4px)] top-[42px] w-max text-[36px] leading-none ${delta.v > 0 ? 'text-[#8dff9a]' : 'text-alarm'}`} style={{ ...sw(8), animation: 'floatup 1.7s both' }}>
          {delta.v > 0 ? `+${delta.v}` : `−${-delta.v}`}<span className="text-[0.6em]"> giây</span>
          {delta.why && <div className="mt-1 font-sans text-[13px] font-extrabold text-paper">{delta.why}</div>}
        </div>
      )}
    </div>
  );
});

/* ------------------------------------------------------------------ the tube house: where you are, where she is */
const ROW = 32;
const Tower = memo(function Tower({ floor, time, best, mom, k }: { floor: number; time: number; best: number; mom: number; k: number }) {
  const base = Math.max(1, floor - 2), rows = [5, 4, 3, 2, 1, 0].map((i) => base + i), y = Math.max(-34, (floor - base - Math.min(2.5, time / 30)) * ROW);
  return (
    <div className="absolute left-[clamp(8px,1.4vw,22px)] top-[max(22px,env(safe-area-inset-top))] origin-top-left" style={{ transform: `scale(${k})` }} aria-label={`Đang ở tầng ${floor}`}>
      <svg viewBox="0 0 108 38" className="ml-[4px] block w-[108px]" aria-hidden><g stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M64 26V12h26v14z" fill="#cfd8e6" /><path d="M62 12c2-8 28-8 30 0z" fill="#e9eef7" /><path d="M22 26V4M14 8h16M17 14h10" fill="none" strokeWidth="3" /><path d="M4 36l8-11h84l8 11z" fill="#e0452f" /></g></svg>
      <div className="relative w-[108px] pl-[8px]">
        {rows.map((f) => {
          const now = f === floor, old = f < floor, b = bossOf(f);
          return (
            <div key={f} className={`relative flex w-[92px] items-center justify-between border-[3px] border-ink pl-1.5 pr-1 ${now ? 'z-[1] bg-glove text-ink' : old ? 'bg-[#86cfa2] text-ink' : 'bg-[#6d5f86] text-paper/80'}`} style={{ height: ROW, marginTop: f === rows[0] ? 0 : -3, transform: `translateX(${Math.sin(f * 2.3) * 3}px) rotate(${Math.sin(f * 1.7) * 1.2}deg) scale(${now ? 1.1 : 1})` }}>
              <span className="font-display text-[14px] leading-none">{f}</span>
              {now ? <HeroFace className="size-[24px] rounded-full border-2 border-ink" /> : <span className="text-[14px] leading-none">{old ? '✨' : b ? BOSS[b].ic : f === best ? '🚩' : '?'}</span>}
            </div>
          );
        })}
        <span className="absolute -right-[13px] z-10 block size-[40px] overflow-hidden rounded-full border-[3px] border-ink bg-[#f0b84c]" style={{ bottom: y, transition: 'bottom 1s linear', animation: 'swing .5s infinite' }}><MomFace i={mom} className="size-full scale-125" /></span>
      </div>
      <div className="mt-[9px] pl-1 text-[12px] font-extrabold"><span className="inked" style={sw(4)}>{time <= 14 ? 'Mẹ sát gót!' : pace(floor) > 1 ? `${GAIT(pace(floor))} x${pace(floor).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}` : 'Mẹ đang leo lên'}</span></div>
    </div>
  );
});

/* ------------------------------------------------------------------ Mẹ Cam */
const MOODS = ['Đang nghi ngờ', 'SẮP NỔ', 'Sốc tận óc', 'Tạm hài lòng', 'Cầm sẵn dép', 'Rưng rưng tự hào'];
const MomCam = memo(function MomCam({ mom, pct, left, exit, boss, wave, waveN, k }: { mom: number; pct: number; left: [number, number, number]; exit: boolean; boss: boolean; wave: number; waveN: number; k: number }) {
  return (
    <div className="absolute right-[clamp(8px,1.4vw,22px)] top-[max(24px,env(safe-area-inset-top))] w-[172px] origin-top-right" style={{ transform: `scale(${k})` }}>
      <div className="relative rotate-[2.4deg] border-[4px] border-ink bg-[#f0b84c] shadow-[5px_5px_0_#0d0a14]">
        <div className="overflow-hidden"><MomFace key={mom} i={mom} className="aspect-[1.22] w-full" style={{ backgroundPosition: `${(mom % 3) * 50}% ${mom < 3 ? 12 : 88}%`, backgroundSize: '300% 246%', animation: `slam .22s both, ${mom === 1 ? 'jitter .2s infinite .22s' : 'swing 3s ease-in-out infinite .22s'}` }} /></div>
        <span className="absolute left-1.5 top-1.5 flex items-center gap-1.5 bg-ink px-1.5 py-[2px] text-[10.5px] font-extrabold leading-none text-paper"><i className="size-[7px] rounded-full bg-alarm" style={{ animation: 'blink 1s infinite' }} />MẸ CAM</span>
        <span className={`block bg-ink px-1 pb-[4px] pt-[3px] text-center text-[12px] font-extrabold leading-tight ${mom === 1 ? 'text-alarm' : mom === 3 || mom === 5 ? 'text-[#8dff9a]' : 'text-paper'}`}>{MOODS[mom]}</span>
      </div>
      <div className="mt-3 flex items-end justify-between"><span className="font-display inked text-[34px] leading-none tabular-nums" style={sw(8)}>{pct}<small className="text-[0.55em]">%</small></span><span className="inked pb-0.5 text-[12px] font-extrabold" style={sw(4)}>{exit ? 'đủ sạch rồi!' : boss && pct >= NEED ? 'hạ trùm nữa!' : `mẹ cần ${NEED}%`}</span></div>
      <div className="relative mt-1 h-[16px] border-[3px] border-ink bg-ink/60"><div className={`h-full ${exit ? 'bg-[#8dff9a]' : 'bg-paper'}`} style={{ width: `${pct}%`, transition: 'width .25s' }} /><span className="absolute -bottom-[3px] -top-[8px] w-[4px] bg-alarm" style={{ left: `${NEED}%` }} /></div>
      <ul className="mt-1.5 flex justify-between text-[12.5px] font-extrabold">{(['Rác', 'Vết', 'Chén'] as const).map((n, i) => <li key={n} className={`inked ${left[i] ? '' : 'text-[#8dff9a]'}`} style={sw(4)}>{n} <span className="tabular-nums">{left[i] || '✓'}</span></li>)}</ul>
      {waveN > 1 && <div className="mt-1.5 flex items-center justify-end gap-1.5"><span className="inked text-[12.5px] font-extrabold" style={sw(4)}>Đợt rác {wave}/{waveN}</span>{Array.from({ length: waveN }, (_, i) => <i key={i} className={`size-[11px] border-[2.5px] border-ink ${i < wave ? 'bg-glove' : 'bg-paper/40'}`} />)}</div>}
    </div>
  );
});

/* ------------------------------------------------------------------ rage, stored in the only vessel that understands */
const Cooker = memo(function Cooker({ rage, ready, cool, ult, k, low }: { rage: number; ready: boolean; cool: boolean; ult: number; k: number; low: boolean }) {
  const u = ULTS[ult], h = 50 * (rage / 100);
  return (
    <div className={`absolute left-[clamp(8px,1.4vw,22px)] flex origin-bottom-left items-end gap-3 ${low ? '' : 'bottom-[max(16px,env(safe-area-inset-bottom))]'}`} style={{ transform: `scale(${k})`, ...(low ? { top: 292 * k, transformOrigin: 'top left' } : {}) }}>
      <svg viewBox="0 0 190 142" className="w-[176px] shrink-0 overflow-visible" role="meter" aria-label="Nồi áp suất Nộ" aria-valuenow={rage} aria-valuemin={0} aria-valuemax={100}>
        {ready && [0, 1, 2, 3].map((i) => <circle key={i} cx={68 + i * 13} cy={16} r={9 + (i % 2) * 4} fill="#fff" stroke={INK} strokeWidth="3" style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: `steam .8s ${i * 0.17}s infinite` }} />)}
        <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M148 68h34c8 0 8 15 0 15h-34z" fill="#3a3448" /><path d="M20 74H8c-6 0-6 14 0 14h12z" fill="#3a3448" />
          <path d="M18 62h132v46c0 18-10 28-30 28H48c-20 0-30-10-30-28z" fill="#aeb8cc" />
          <path d="M29 82h110v26c0 11-7 17-20 17H49c-13 0-20-6-20-17z" fill="#1d1628" />
        </g>
        <clipPath id="pot"><path d="M31 74h106v34c0 10-6 15-18 15H49c-12 0-18-5-18-15z" /></clipPath>
        <g clipPath="url(#pot)"><path d={`M20 ${124 - h}q16 -7 32 0t32 0t32 0t32 0V130H20z`} fill={ready ? '#ffd426' : cool ? '#5aa9d6' : '#ff2e3c'} style={{ animation: 'slosh 1.3s ease-in-out infinite alternate' }} /></g>
        <g style={{ animation: ready ? 'lid .16s infinite' : rage > 65 ? 'lid .5s infinite' : undefined, transformBox: 'fill-box', transformOrigin: '50% 100%' }} stroke={INK} strokeWidth="4.5" strokeLinejoin="round"><path d="M12 64c0-19 24-29 72-29s72 10 72 29z" fill="#d3dbe9" /><path d="M74 35V24h20v11z" fill="#ff2e3c" /><circle cx="84" cy="20" r="7" fill="#3a3448" /></g>
        <g transform="translate(84 103)"><circle r="19" fill="#fff6e6" stroke={INK} strokeWidth="4" /><path d="M7.5 -12a14 14 0 0 1 6.5 12" fill="none" stroke="#ff2e3c" strokeWidth="5" /><g style={{ transform: `rotate(${-118 + rage * 2.36}deg)`, transition: 'transform .18s' }}><path d="M0 4V-13" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g><circle r="3.5" fill={INK} /></g>
      </svg>
      {!low && (
        <div className="pb-1">
          <div className="mb-1.5 flex items-end gap-1.5">{ULTS.map((x, i) => <span key={x.name} className={`grid place-items-center border-[3px] border-ink ${i === ult ? `size-[42px] ${ready ? 'bg-glove text-ink' : 'bg-paper text-ink'}` : 'size-[30px] bg-ink/70 text-paper/80'}`}><svg viewBox="0 0 24 24" className="size-[72%] fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[i]}</svg></span>)}<span className="inked ml-0.5 text-[11.5px] font-extrabold" style={sw(4)}>1 2 3</span></div>
          <div className="inked text-[12.5px] font-extrabold leading-tight" style={sw(4)}>{u.kick}</div>
          <div className="font-display inked whitespace-nowrap text-[17px] leading-tight" style={sw(5)}>{u.name}</div>
          <div className="mt-1 h-[26px] text-[14px] font-extrabold">{ready ? <span className="inline-flex items-center gap-2 text-glove" style={{ animation: 'throb .5s infinite' }}><Key>R</Key><span className="inked font-display font-normal" style={sw(5)}>XÌ XÌ! XẢ NỒI!</span></span> : <span className={`inked ${cool ? 'text-[#9fe8ff]' : ''}`} style={sw(4)}>{cool ? `Nồi đang nguội, Nộ ${rage}%` : `Nộ ${rage}%`}</span>}</div>
        </div>
      )}
    </div>
  );
});

/* ------------------------------------------------------------------ style: from lazy to somebody else's child */
/** Right column below Mẹ Cam. Phones move it out from under the thumbs. */
const column = (k: number, row: number) => (!touch ? { top: 24 + 304 * k + row * 62 * k } : innerWidth > innerHeight ? { top: `${22 + row * 13}%`, right: 128 } : { top: `${33 + row * 6}%` });
const Style = memo(function Style({ rank, style, fever, combo, k, low }: { rank: number; style: number; fever: boolean; combo: number; k: number; low: boolean }) {
  if (!rank && combo < 4) return null;
  const R = RANKS[rank];
  return (
    <div className="absolute right-[clamp(10px,2vw,34px)] flex origin-top-right flex-col items-end" style={{ ...column(k, low ? 1 : 0), transform: `scale(${k}) rotate(-5deg)` }}>
      {combo >= 4 && <div className="flex items-end gap-2"><span className="font-display inked pb-2 text-[17px] leading-none" style={sw(6)}>liên hoàn</span><span key={combo} className="font-display inked text-[68px] leading-[0.86] text-white" style={{ ...sw(12), animation: 'pop .16s both' }}>{combo}</span></div>}
      {rank > 0 && (
        <div key={rank} className="mt-2 flex items-center gap-2.5" style={{ animation: 'slam .3s both' }}>
          <span className="font-display inked text-right leading-[0.95]" style={{ ...sw(9), color: R.c, fontSize: rank === 6 ? 31 : 27, animation: fever ? 'rainbow .5s infinite alternate' : undefined }}>{rank === 6 ? <>CON NHÀ<br />NGƯỜI TA</> : R.n}</span>
          <span className="font-display inked leading-none" style={{ ...sw(13), color: R.c, fontSize: R.g.length > 2 ? 58 : 76 }}>{R.g}</span>
        </div>
      )}
      <svg viewBox="0 0 220 34" className="mt-1.5 w-[220px]" aria-hidden>
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round"><path d="M34 6h170c10 0 14 5 14 11s-4 11-14 11H34c-6 0-10-3-12-7H8v-8h14c2-4 6-7 12-7z" fill="#1d1628" /></g>
        <clipPath id="soap"><path d="M34 8h170c8 0 12 4 12 9s-4 9-12 9H34c-5 0-9-3-10-6H10v-6h14c1-3 5-6 10-6z" /></clipPath>
        <g clipPath="url(#soap)"><rect x="0" y="0" width={8 + 212 * style} height="34" fill={R.c} style={{ transition: 'width .2s' }} />{[40, 92, 150, 190].map((x, i) => <circle key={x} cx={x} cy={13 + (i % 2) * 7} r={3 + (i % 3)} fill="#fff" opacity=".55" />)}</g>
      </svg>
    </div>
  );
});

/* ------------------------------------------------------------------ the family group chat */
const Chat = memo(function Chat({ chat, k }: { chat: H['chat']; k: number }) {
  return (
    <div className="absolute bottom-0 right-[clamp(8px,1.4vw,22px)] w-[272px] origin-bottom-right max-lg:hidden pointer-coarse:hidden" style={{ transform: `scale(${k}) rotate(-1.6deg)` }}>
      <div className="overflow-hidden rounded-t-[24px] border-[4px] border-b-0 border-ink bg-[#dfe9f7]/95">
        <div className="flex items-center justify-between bg-[#2673d9] px-3.5 pb-1.5 pt-2 text-[12.5px] font-extrabold text-white"><span>Gia Đình Là Số 1 ❤️</span><span className="text-[11px] text-white/80">7 người</span></div>
        <ul className="flex h-[148px] flex-col justify-end gap-1.5 overflow-hidden px-2 pb-1.5" aria-live="off">
          {chat.map((m) => (
            <li key={m.id} className="flex items-end gap-1.5" style={{ animation: 'chat .22s both' }}>
              <Avatar who={m.who} className="size-[30px] rounded-full border-2 border-ink" />
              <span className="max-w-[212px] rounded-[13px] rounded-bl-[3px] bg-white px-2.5 pb-1 pt-0.5 text-[13px] leading-[1.25] text-ink"><b className="block text-[10.5px] font-extrabold" style={{ color: WHO[m.who].col }}>{WHO[m.who].name}</b>{m.text}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 text-[12px] text-ink/60"><span className="flex-1 truncate">Đang quét, xíu rep 🧹</span><span className="text-[#2673d9]">➤</span></div>
      </div>
    </div>
  );
});

const Perks = memo(function Perks({ have, coins, shield, lvl, k }: { have: H['have']; coins: number; shield: number; lvl: number; k: number }) {
  return (
    <div className="absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 flex max-w-[520px] origin-bottom flex-col items-center gap-2 pointer-coarse:portrait:bottom-[168px]" style={{ transform: `translateX(-50%) scale(${k})` }}>
      <div className="flex items-center gap-3 text-[17px]"><span className="font-display inked" style={sw(6)}>Cấp {lvl}</span><span className="font-display inked text-glove" style={sw(6)}>{coins}k</span>{shield > 0 && <span className="font-display inked text-[#9fe8ff]" style={sw(6)}>áo mưa x{shield}</span>}</div>
      <ul className="flex flex-wrap justify-center gap-1.5 pointer-coarse:hidden">{Object.entries(have).filter(([id]) => id !== 'cau').map(([id, l]) => { const u = UP(id); return <li key={id} title={u.name} className={`relative grid size-[38px] place-items-center border-[3px] border-ink text-[21px] leading-none ${u.evo ? 'bg-glove' : u.curse ? 'bg-[#5a1730]' : 'bg-paper'}`} style={{ rotate: `${Math.sin(id.length * 3 + l) * 5}deg` }}>{u.ic}{u.max > 1 && <b className="absolute -bottom-[7px] -right-[7px] grid h-[17px] min-w-[17px] place-items-center bg-ink px-0.5 text-[11px] font-extrabold leading-none text-paper">{l}</b>}</li>; })}</ul>
    </div>
  );
});

const Boss = ({ b, k }: { b: NonNullable<H['boss']>; k: number }) => (
  <div className="absolute left-1/2 w-[480px] origin-bottom pointer-coarse:w-[400px]" style={{ transform: `translateX(-50%) scale(${k})`, ...(touch ? { top: 262 * k, transformOrigin: 'top' } : { bottom: 14 + 96 * k }) }}>
    <div className="flex items-end justify-between"><span className="font-display inked text-[22px] leading-none" style={sw(7)}><span className="mr-1.5">{BOSS[b.id].ic}</span>{BOSS[b.id].name}</span></div>
    <div className="relative mt-1.5 h-[20px] border-[4px] border-ink bg-ink"><div className="absolute inset-0 bg-paper" style={{ width: `${(b.hp / b.max) * 100}%`, transition: 'width .5s .15s' }} /><div className="absolute inset-0 bg-alarm" style={{ width: `${(b.hp / b.max) * 100}%`, transition: 'width .1s' }} /></div>
    <div className="inked mt-1 text-[13px] font-extrabold" style={sw(4)}>{BOSS[b.id].sub}</div>
  </div>
);

/* ------------------------------------------------------------------ overlays */
const Tape = ({ e }: { e: NonNullable<H['event']> }) => (
  <div key={e.id} role="status" className="absolute inset-x-[-4%] top-[27%] -rotate-[2.2deg]" style={{ animation: 'tape 2.05s cubic-bezier(.2,.8,.2,1) both' }}>
    <div className="hazard h-[14px]" />
    <div className="flex items-center justify-center gap-[1.4vw] bg-ink px-6 py-[1vh]"><span className="sticker text-[clamp(28px,6vh,54px)] leading-none">{e.ic}</span><span><b className="font-display block text-[clamp(22px,5.4vh,50px)] font-normal leading-[1.1] text-glove">{e.name}</b><span className="block text-[clamp(12px,2vh,17px)] font-extrabold text-paper">{e.sub}</span></span><span className="sticker text-[clamp(28px,6vh,54px)] leading-none max-sm:hidden">{e.ic}</span></div>
    <div className="hazard h-[14px]" />
  </div>
);
const CALL = { ring: ['MẸ GỌI VIDEO!', 'Đứng yên! Buông chổi ra! Làm bộ ngoan!', 4], watch: ['ĐỪNG NHÚC NHÍCH', 'Mẹ đang nhìn...', 0], ok: ['MẸ TIN RỒI', 'Diễn viên quốc dân', 3], bad: ['BẮT QUẢ TANG!', 'Mẹ thấy hết', 1] } as const;
const Video = ({ c }: { c: NonNullable<H['call']> }) => {
  const [t, sub, face] = CALL[c.s];
  return (
    <>
      {c.s === 'watch' && <div className="absolute inset-0 border-[2vmin] border-alarm/80" style={{ animation: 'blink .6s infinite' }} />}
      <div className="absolute left-[clamp(14px,17vw,300px)] top-[13%] w-[clamp(150px,17vw,232px)] rounded-[26px] border-[6px] border-ink bg-ink max-sm:left-[4vw] max-sm:top-[26%]" role="alert" style={{ animation: c.s === 'ring' ? 'buzz .12s infinite' : 'slam .25s both', rotate: '-4deg' }}>
        <MomFace key={c.s} i={face} className="aspect-square w-full rounded-t-[20px]" style={{ animation: c.s === 'watch' ? 'lookout 1.2s ease-in-out infinite' : c.s === 'bad' ? 'jitter .15s infinite' : undefined }} />
        <div className={`rounded-b-[20px] px-3 pb-3 pt-2 text-center ${c.s === 'bad' ? 'bg-alarm' : c.s === 'ok' ? 'bg-[#2fa35b]' : 'bg-[#16202e]'}`}>
          <b className="font-display block text-[clamp(14px,1.55vw,21px)] font-normal leading-tight text-white">{t}</b><span className="block text-[12.5px] font-extrabold leading-tight text-white/90">{sub}</span>
          {c.s === 'watch' && <span className="mt-2 block h-[7px] overflow-hidden bg-white/25"><i className="block h-full bg-glove" style={{ animation: 'drain 2.4s linear both' }} /></span>}
          {c.s === 'ring' && <span className="mt-2 flex justify-center gap-6 text-[20px] leading-none"><i className="grid size-9 place-items-center rounded-full bg-alarm not-italic">📵</i><i className="grid size-9 place-items-center rounded-full bg-[#2fa35b] not-italic" style={{ animation: 'throb .3s infinite' }}>📞</i></span>}
        </div>
      </div>
    </>
  );
};
const Fever = () => (
  <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 110px 26px rgb(255 212 38 / .55)' }} aria-hidden>
    {['top-0', 'bottom-0'].map((p, i) => <div key={p} className={`absolute inset-x-0 ${p} overflow-hidden border-y-[3px] border-ink bg-glove`}><div className="font-display w-max whitespace-nowrap py-0.5 text-[14px] leading-tight text-ink" style={{ animation: `marquee 7s linear infinite ${i ? 'reverse' : ''}` }}>{'CON NHÀ NGƯỜI TA ★ ĐIỂM MƯỜI ★ TỰ GIÁC DỌN NHÀ ★ KHÔNG CÃI MẸ ★ '.repeat(8)}</div></div>)}
  </div>
);

const edge = Array.from({ length: 34 }, (_, i) => [Math.sin(i * 12.9) * 6, Math.sin(i * 7.7) * 7]);
const BRUSH = `M0,${26 + edge[0][0]} ${edge.map(([a], i) => `L${(i / 33) * 960},${20 + a + (i > 28 ? (i - 28) * 3 : 0)}`).join(' ')} L1000,62 L940,70 L985,88 L900,96 L955,116 ${edge.map(([, b], i) => `L${900 - (i / 33) * 900},${136 + b}`).join(' ')} Z`;
export function Card({ c }: { c: NonNullable<H['card']> }) {
  return (
    <div key={c.id} className="absolute bottom-[13vh] left-0 w-[min(94vw,900px)] -rotate-[4deg]" role="status">
      <svg viewBox="0 0 1000 156" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ animation: 'band 2.05s cubic-bezier(.2,.8,.2,1) both' }} aria-hidden><path d={BRUSH} fill="#0d0a14" /></svg>
      <div className="relative px-[clamp(20px,5vw,70px)] py-[clamp(12px,2.6vh,26px)]" style={{ animation: 'band-text 2.05s cubic-bezier(.2,.8,.2,1) both' }}>
        <div className="font-display text-[clamp(14px,2.2vh,22px)] leading-tight text-glove">{c.kick}</div>
        <div className="font-display whitespace-nowrap uppercase leading-[1.18] text-paper text-[clamp(20px,min(4.7vw,7vh),56px)]">{c.title}</div>
      </div>
    </div>
  );
}
const Phone = ({ text }: { text: string }) => (
  <div role="status" className="absolute left-[clamp(14px,2.4vw,34px)] top-[max(14px,env(safe-area-inset-top))] flex max-w-[min(74vw,340px)] items-end gap-2.5" style={{ animation: 'buzz .12s 7' }}>
    <span className="size-12 shrink-0 overflow-hidden rounded-full border-[3px] border-ink bg-glove" style={{ backgroundImage: `url(${familyUrl})`, backgroundSize: '270%', backgroundPosition: '20% 21%' }} role="img" aria-label="Mẹ" />
    <span className="rounded-[18px] rounded-bl-[4px] border-[3px] border-ink bg-paper px-4 py-2.5 text-[15px] font-extrabold leading-snug text-ink">{text}</span>
  </div>
);

function Pad({ game, ready }: { game: Game; ready: boolean }) {
  const base = useRef<HTMLDivElement>(null), nub = useRef<HTMLDivElement>(null);
  const mv = (e: PointerEvent) => {
    const r = base.current!.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    game.input.stick = { x, y }; nub.current!.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
  };
  const end = () => { game.input.stick = { x: 0, y: 0 }; nub.current!.style.transform = ''; };
  const b = (k: Btn, label: string, c: string) => (
    <button type="button" aria-label={label} className={`pointer-events-auto absolute grid place-items-center rounded-full border-[3px] border-ink font-display leading-none ${c}`} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game.input.press(k); }} onPointerUp={() => game.input.release(k)} onPointerCancel={() => game.input.release(k)}>{label}</button>
  );
  return (
    <div className="absolute inset-0 hidden pointer-coarse:block">
      <div ref={base} className="pointer-events-auto absolute bottom-[max(22px,env(safe-area-inset-bottom))] left-5 size-32 touch-none rounded-full border-[3px] border-ink bg-paper/25" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mv(e); }} onPointerMove={(e) => { if (e.buttons) mv(e); }} onPointerUp={end} onPointerCancel={end}>
        <div ref={nub} className="absolute inset-[30%] rounded-full border-[3px] border-ink bg-paper" />
      </div>
      {b('atk', 'QUÉT', 'bottom-[max(26px,env(safe-area-inset-bottom))] right-6 size-24 bg-paper text-ink text-[17px]')}
      {b('dash', 'LƯỚT', 'bottom-[max(18px,env(safe-area-inset-bottom))] right-[134px] size-[70px] bg-paper/80 text-ink text-[13px]')}
      {b('ult', 'XẢ NỒI', `bottom-[136px] right-10 size-[74px] text-[13px] ${ready ? 'bg-glove text-ink' : 'bg-ink/55 text-paper/50'}`)}
      <button type="button" aria-label="Tạm dừng" className="pointer-events-auto absolute left-[78px] top-[18px] grid size-9 place-items-center border-[3px] border-ink bg-paper font-display text-ink" onClick={() => game.pause()}>II</button>
    </div>
  );
}

export function PlayHud({ s, game }: { s: H; game: Game }) {
  const k = useScale(), on = s.phase === 'play' || (s.phase === 'pick' && !s.doors.length), last = s.chat[s.chat.length - 1];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {on && (
        <>
          {s.time <= 12 && !s.fever && <><div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 130px 30px rgb(255 46 60 / .6)', animation: 'blink 1s infinite' }} /><div className="absolute top-[30%] h-[min(46vh,380px)] w-[min(34vh,290px)] overflow-hidden border-y-[6px] border-l-[6px] border-ink bg-[#2a1020]" style={{ right: `calc(${-s.time * 2.1}vh - 12vh)`, transition: 'right 1s linear', animation: 'peek .7s infinite' }}><MomFace i={1} className="h-full w-full" style={{ backgroundSize: 'auto 200%', backgroundPosition: '50% 0' }} /></div></>}
          {s.fever && <Fever />}
          <div className="absolute inset-x-0 top-0 h-[11px] border-b-[3px] border-ink bg-ink/70" role="meter" aria-label="Kinh nghiệm" aria-valuenow={Math.round(s.xp * 100)}><div className="h-full bg-[#7be07f]" style={{ width: `${s.xp * 100}%`, transition: 'width .15s' }} /></div>
          <Tower floor={s.floor} time={s.time} best={s.save.floor} mom={s.mom} k={k} />
          <Clock time={s.time} stage={s.stage} delta={s.delta} fever={s.fever} k={k} />
          <MomCam mom={s.mom} pct={s.pct} left={s.left} exit={s.exit} boss={!!s.boss} wave={s.wave} waveN={s.waveN} k={k} />
          <Cooker rage={s.rage} ready={s.ready} cool={s.cool} ult={s.ult} k={k} low={touch} />
          <Style rank={s.rank} style={s.style} fever={s.fever} combo={s.combo} k={k} low={s.exit} />
          <Perks have={s.have} coins={s.coins} shield={s.shield} lvl={s.lvl} k={k} />
          <Chat chat={s.chat} k={k} />
          {last && <div key={last.id} className="absolute left-1/2 top-[max(150px,24%)] hidden w-max max-w-[72vw] items-center gap-2 max-lg:flex pointer-coarse:flex" style={{ animation: 'blip 3.4s both' }}><Avatar who={last.who} className="size-8 rounded-full border-2 border-ink" /><span className="rounded-[14px] border-2 border-ink bg-white px-3 py-1 text-[13px] font-extrabold leading-tight text-ink">{last.text}</span></div>}
          {s.boss && <Boss b={s.boss} k={k} />}
          {s.beat && <div className="absolute bottom-[clamp(92px,17vh,160px)] left-[36%] -translate-x-1/2 text-center"><div key={s.beat.id} className="sticker text-[clamp(40px,8vh,70px)] leading-none" style={{ animation: `beat ${60 / s.beat.bpm}s ${-s.beat.ph * (60 / s.beat.bpm)}s infinite` }}>🔊</div><div className="font-display inked text-[14px] text-[#ff9fd6]" style={sw(5)}>đánh theo nhịp</div></div>}
          {s.toast && (
            <div key={s.toast.id} className="absolute left-[clamp(12px,10.5vw,176px)] top-[max(130px,17.5%)] max-w-[min(46vw,430px)] -rotate-2 max-lg:top-[33%]" style={{ animation: 'toast 3.1s both' }} role="status">
              <div className="font-display inked text-[clamp(18px,3.5vh,32px)] leading-tight" style={sw(8)}>{s.toast.text}</div>
              {s.toast.sub && <div className="inked text-[clamp(12px,1.9vh,16px)] font-extrabold leading-snug text-glove" style={sw(5)}>{s.toast.sub}</div>}
            </div>
          )}
          {s.event && <Tape e={s.event} />}
          {s.call && <Video c={s.call} />}
          {s.exit && <div className="font-display inked absolute right-[2vw] text-[clamp(20px,4.4vh,42px)] leading-none text-glove" style={{ ...sw(10), ...column(k, 0), animation: 'nudge .5s infinite alternate' }}>LÊN LẦU ➜</div>}
          {s.phase === 'play' && s.tip && s.floor === 1 && s.lvl === 1 && (
            <div className="absolute bottom-[clamp(64px,11vh,110px)] left-1/2 flex -translate-x-1/2 items-center gap-6 whitespace-nowrap text-[14px] font-extrabold pointer-coarse:hidden max-lg:gap-3">
              {([['WASD', 'chạy'], ['J', 'giữ để quét'], ['Space', 'lướt, né đòn'], ['R', 'xả nồi']] as const).map(([q, t]) => <span key={q} className="inline-flex items-center gap-2"><Key>{q}</Key><span className="inked" style={sw(4)}>{t}</span></span>)}
            </div>
          )}
        </>
      )}
      {s.phase === 'play' && <Pad game={game} ready={s.ready} />}
      {s.phone && <Phone text={s.phone} />}
      {s.card && s.phase !== 'result' && s.phase !== 'stairs' && <Card c={s.card} />}
      {s.scan && (
        <div className="absolute inset-[9vh_6vw]" aria-hidden>
          {['left-0 top-0 border-l-4 border-t-4', 'right-0 top-0 border-r-4 border-t-4', 'bottom-0 left-0 border-b-4 border-l-4', 'bottom-0 right-0 border-b-4 border-r-4'].map((c) => <span key={c} className={`absolute size-14 border-alarm ${c}`} />)}
          <span className="absolute inset-x-0 h-[3px] bg-alarm" style={{ animation: 'sweepline .95s linear infinite alternate' }} />
          <span className="font-display inked absolute bottom-4 left-6 text-[clamp(18px,3.4vh,32px)]" style={sw(7)}>Mẹ đang kiểm tra</span>
        </div>
      )}
      {s.cap && s.phase !== 'result' && s.phase !== 'stairs' && <p className="absolute inset-x-6 bottom-[13vh] text-center font-display inked text-[clamp(20px,4.2vh,40px)] leading-snug" style={{ ...sw(9), animation: 'pop .18s both' }}><span className="text-glove">{s.cap.who}: </span>{s.cap.text}</p>}
      {(s.phase === 'ult' || s.phase === 'finale' || s.phase === 'intro' || s.phase === 'clear') && s.save.runs > 1 && <span className="inked absolute bottom-[2.4vh] right-[2vw] text-[12px] font-extrabold text-paper/70" style={sw(4)}>phím bất kỳ để lướt nhanh</span>}
    </div>
  );
}
