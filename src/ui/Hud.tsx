import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import familyUrl from '@/assets/family.jpg';
import type { Btn } from '../game/core/input';
import { NEED, STAGES, ULTS, type Game, type Hud as H } from '../game/game';
import { ELEM, UPGRADES } from '../game/upgrades';

export const Key = ({ children }: { children: ReactNode }) => <kbd className="key font-sans">{children}</kbd>;
const sw = (px: number) => ({ '--sw': `${px}px` }) as CSSProperties;

const Slipper = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 20" className={className} aria-hidden>
    <path d="M3 11c0-5 6-6 12-5 6 0 10-3 16-3 5 0 7 3 7 7s-3 7-8 7c-6 0-10-2-15-2-7 0-12 1-12-4z" fill="#f6e7ba" stroke="#0d0a14" strokeWidth="2.4" />
    <path d="M18 5c3-3 9-4 13-2 2 4 2 9-1 13-5 0-9-1-12-2 2-3 2-6 0-9z" fill="#c39a70" stroke="#0d0a14" strokeWidth="2.4" />
  </svg>
);

const ICON = [
  <path key="0" d="M12 3c6 0 9 4 9 8s-3 7-8 7-7-3-7-6 2-5 5-5 4 2 4 4-1 3-3 3" />,
  <path key="1" d="M2 18c4 0 4-3 6-7s6-7 10-6c3 1 4 4 2 6-1-2-4-2-5 0-1 3 2 5 7 5M2 21h20" />,
  <path key="2" d="M4 16c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4zM6 12c0-2 3-4 6-4s6 2 6 4M8 8c0-2 2-3 4-3s4 1 4 3" />,
];

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

function Clock({ s }: { s: H }) {
  const hot = s.time <= 30, k = Math.min(1, Math.max(0,1 - s.time / (s.duration||180)));
  return (
    <div className="absolute left-1/2 top-[max(10px,env(safe-area-inset-top))] w-[clamp(170px,24vw,270px)] -translate-x-1/2 text-center">
      <div role="timer" aria-label={`Còn ${s.time} giây`} className={`font-display inked leading-none tabular-nums text-[clamp(38px,6.4vh,64px)] ${hot ? 'text-alarm' : 'text-paper'}`} style={{ ...sw(9), animation: hot ? 'throb 1s infinite' : undefined }}>{mmss(s.time)}</div>
      <div className="relative mt-1.5 h-[5px] bg-ink/70">
        <div className={`absolute inset-y-0 left-0 ${hot ? 'bg-alarm' : 'bg-paper'}`} style={{ width: `${k * 100}%`, transition: 'width 1s linear' }} />
        <Slipper className="absolute -top-[8px] w-9 -translate-x-1/2" />
        <span className="absolute -top-[10px] w-9 -translate-x-1/2" style={{ left: `${k * 100}%`, transition: 'left 1s linear' }}><Slipper className="w-9" /></span>
      </div>
      <div className="inked mt-2.5 text-[13px] font-extrabold" style={sw(4)}>Mẹ: {STAGES[s.stage].toLowerCase()}</div>
    </div>
  );
}

function Clean({ s }: { s: H }) {
  const rows: [string, number][] = [['Rác', s.left[0]], ['Vết bẩn', s.left[1]], ['Chén đĩa', s.left[2]]];
  return (
    <div className="absolute right-[clamp(14px,2.4vw,34px)] top-[max(12px,env(safe-area-inset-top))] text-right">
      <div className="inked font-display leading-none text-[clamp(26px,4.4vh,44px)] tabular-nums" style={sw(7)}>{s.pct}<span className="text-[0.55em]">%</span></div>
      <div className="inked text-[12px] font-extrabold max-sm:hidden" style={sw(4)}>sạch, mẹ cần {s.goal||NEED}%</div>
      <ul className="mt-2 space-y-0.5 text-[13px] font-extrabold max-sm:mt-1 max-sm:text-[11px]">
        {rows.map(([n, c]) => <li key={n} className={`inked ${c ? '' : 'text-glove'}`} style={sw(4)}>{n} <span className="tabular-nums">{c || 'xong'}</span></li>)}
      </ul>
    </div>
  );
}

function Rage({ s }: { s: H }) {
  const u = ULTS[s.ult];
  return (
    <div className="absolute bottom-[clamp(14px,3vh,30px)] left-[clamp(14px,2.4vw,34px)] w-[clamp(210px,27vw,370px)] max-sm:bottom-auto max-sm:top-[108px] max-sm:w-[46vw]">
      <div className="mb-2 flex items-end gap-2.5 max-sm:mb-1">
        {ULTS.map((x, i) => (
          <span key={x.name} className={`grid place-items-center border-[2.5px] border-ink ${i === s.ult ? `size-11 max-sm:size-8 ${s.ready ? 'bg-glove text-ink' : 'bg-paper text-ink'}` : 'size-8 bg-ink/65 text-paper/80 max-sm:size-6'}`}>
            <svg viewBox="0 0 24 24" className="size-[72%] fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[i]}</svg>
          </span>
        ))}
        <span className="inked ml-1 text-[12px] font-extrabold leading-tight max-sm:hidden" style={sw(4)}>{u.kick}<br /><span className="font-display text-[15px] font-normal">{u.name}</span></span>
      </div>
      <div className="gauge h-[18px] bg-ink p-[4px] max-sm:h-[13px] max-sm:p-[3px]" role="meter" aria-label="Thanh Nộ" aria-valuenow={s.rage} aria-valuemin={0} aria-valuemax={100}>
        <div className={`gauge h-full ${s.ready ? 'bg-glove' : 'bg-alarm'}`} style={{ width: `${s.rage}%`, transition: 'width .12s linear', animation: s.ready ? 'blink .5s infinite' : undefined }} />
      </div>
      <div className="mt-2 h-6 text-[14px] font-extrabold max-sm:hidden">
        {s.ready ? <span className="inline-flex items-center gap-2 text-glove"><Key>R</Key><span className="inked" style={sw(4)}>tung Ultimate, quét sạch {u.what}</span></span> : <span className="inked" style={sw(4)}>Nộ {s.rage}</span>}
      </div>
    </div>
  );
}

function Upgrades({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <ul className="absolute bottom-[clamp(14px,3vh,30px)] right-[clamp(14px,2.4vw,34px)] space-y-1.5 text-right text-[13px] font-extrabold max-sm:hidden">
      {ids.map((id) => { const u = UPGRADES.find((x) => x.id === id)!; return <li key={id} className="inked" style={sw(4)}>{u.name} <span className="ml-1 inline-block size-3 border-2 border-ink align-[-1px]" style={{ background: u.curse ? '#ff2e3c' : ELEM[u.el].col }} /></li>; })}
    </ul>
  );
}

const edge = Array.from({ length: 34 }, (_, i) => [Math.sin(i * 12.9) * 6, Math.sin(i * 7.7) * 7]);
const BRUSH = `M0,${26 + edge[0][0]} ${edge.map(([a], i) => `L${(i / 33) * 960},${20 + a + (i > 28 ? (i - 28) * 3 : 0)}`).join(' ')} L1000,62 L940,70 L985,88 L900,96 L955,116 ${edge.map(([, b], i) => `L${900 - (i / 33) * 900},${136 + b}`).join(' ')} Z`;

export function Card({ c }: { c: NonNullable<H['card']> }) {
  return (
    <div key={c.id} className="absolute bottom-[13vh] left-0 w-[min(94vw,900px)] -rotate-[4deg]" role="status">
      <svg viewBox="0 0 1000 156" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ animation: 'band 2.05s cubic-bezier(.2,.8,.2,1) both' }} aria-hidden><path d={BRUSH} fill="#0d0a14" /></svg>
      <div className="relative px-[clamp(20px,5vw,70px)] py-[clamp(12px,2.6vh,26px)]" style={{ animation: 'band-text 2.05s cubic-bezier(.2,.8,.2,1) both' }}>
        <div className="font-display text-[clamp(14px,2.2vh,22px)] leading-tight text-glove">{c.kick}</div>
        <div className="font-display whitespace-nowrap uppercase leading-[1.18] text-paper text-[clamp(22px,min(5.1vw,7vh),58px)]">{c.title}</div>
      </div>
    </div>
  );
}

export function Phone({ text }: { text: string }) {
  return (
    <div role="status" className="absolute left-[clamp(14px,2.4vw,34px)] top-[max(14px,env(safe-area-inset-top))] flex max-w-[min(74vw,340px)] items-end gap-2.5 max-sm:top-[172px]" style={{ animation: 'buzz .12s 7' }}>
      <span className="size-12 shrink-0 overflow-hidden rounded-full border-[3px] border-ink bg-glove" style={{ backgroundImage: `url(${familyUrl})`, backgroundSize: '270%', backgroundPosition: '20% 21%' }} role="img" aria-label="Mẹ" />
      <span className="rounded-[18px] rounded-bl-[4px] border-[3px] border-ink bg-paper px-4 py-2.5 text-[15px] font-extrabold leading-snug text-ink">{text}</span>
    </div>
  );
}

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
      {b('ult', 'NỘ', `bottom-[136px] right-10 size-[74px] text-[18px] ${ready ? 'bg-glove text-ink' : 'bg-ink/55 text-paper/50'}`)}
      <button type="button" aria-label="Tạm dừng" className="pointer-events-auto absolute left-3 top-3 grid size-11 place-items-center border-[3px] border-ink bg-paper font-display text-ink" onClick={() => game.pause()}>II</button>
    </div>
  );
}

export function PlayHud({ s, game }: { s: H; game: Game }) {
  const play = s.phase === 'play' || s.phase === 'pick';
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {play && <><Clock s={s} /><Clean s={s} /><Rage s={s} /><Upgrades ids={s.ups} /></>}
      {s.phase === 'play' && <Pad game={game} ready={s.ready} />}
      {play && s.combo >= 4 && (
        <div className="absolute right-[clamp(16px,6vw,110px)] top-[38%] -rotate-6 text-right">
          <div key={s.combo} className="font-display inked leading-none text-glove text-[clamp(44px,9vh,92px)]" style={{ ...sw(11), animation: 'pop .16s both' }}>{s.combo}</div>
          <div className="font-display inked text-[clamp(14px,2.4vh,22px)] leading-none" style={sw(6)}>liên hoàn</div>
        </div>
      )}
      {play && s.toast && (
        <div key={s.toast.id} className="absolute left-[clamp(14px,2.4vw,34px)] top-[30%] -rotate-2 max-sm:top-[25%]" style={{ animation: 'toast 2.7s both' }} role="status">
          <div className="font-display inked text-[clamp(20px,3.6vh,34px)] leading-tight" style={sw(8)}>{s.toast.text}</div>
          {s.toast.sub && <div className="inked text-[15px] font-extrabold text-glove" style={sw(5)}>{s.toast.sub}</div>}
        </div>
      )}
      {s.phase === 'play' && s.tip && s.time > 152 && (
        <div className="absolute bottom-[clamp(16px,3.4vh,34px)] left-1/2 flex -translate-x-1/2 items-center gap-6 whitespace-nowrap text-[14px] font-extrabold pointer-coarse:hidden max-lg:bottom-[15vh]">
          {([['WASD', 'chạy'], ['J', 'quét'], ['Space', 'lướt lau sàn']] as const).map(([k, t]) => <span key={k} className="inline-flex items-center gap-2"><Key>{k}</Key><span className="inked" style={sw(4)}>{t}</span></span>)}
        </div>
      )}
      {s.phone && <Phone text={s.phone} />}
      {s.card && s.phase !== 'result' && <Card c={s.card} />}
      {s.scan && (
        <div className="absolute inset-[9vh_6vw]" aria-hidden>
          {['left-0 top-0 border-l-4 border-t-4', 'right-0 top-0 border-r-4 border-t-4', 'bottom-0 left-0 border-b-4 border-l-4', 'bottom-0 right-0 border-b-4 border-r-4'].map((c) => <span key={c} className={`absolute size-14 border-alarm ${c}`} />)}
          <span className="absolute inset-x-0 h-[3px] bg-alarm" style={{ animation: 'sweepline .95s linear infinite alternate' }} />
          <span className="font-display inked absolute bottom-4 left-6 text-[clamp(18px,3.4vh,32px)]" style={sw(7)}>Mẹ đang kiểm tra</span>
        </div>
      )}
      {s.cap && s.phase !== 'result' && (
        <p className="absolute inset-x-6 bottom-[13vh] text-center font-display inked text-[clamp(20px,4.2vh,40px)] leading-snug" style={{ ...sw(9), animation: 'pop .18s both' }}><span className="text-glove">{s.cap.who}: </span>{s.cap.text}</p>
      )}
    </div>
  );
}
