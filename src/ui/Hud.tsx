import { useRef } from 'react';
import { ULTS } from '../game/cine/ultimates';
import { input, type Act } from '../game/core/input';
import { useHud } from '../game/core/store';
import type { Game } from '../game/Game';
import { cn } from '../utils/cn';

/** Outlined manga lettering. */
export function Ink({ t, className, sw, sc }: { t: string; className?: string; sw?: string; sc?: string }) {
  return <span className={cn('ink', className)} data-t={t} style={{ '--sw': sw, '--sc': sc } as React.CSSProperties}>{t}</span>;
}

const ZN = ['SOFA', 'CỬA', 'BẾP'];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Clock() {
  const time = useHud((h) => h.time);
  const hot = time <= 30;
  return (
    <div className="absolute left-1/2 top-3 -translate-x-1/2 text-center sm:top-5">
      <div key={hot ? time : 'calm'} className={cn('font-shout text-[clamp(2.4rem,6vw,4.4rem)] leading-none', hot && 'a-pop')}>
        <Ink t={mmss(time)} className={hot ? 'text-blood' : 'text-paper'} sw="0.16em" />
      </div>
    </div>
  );
}

function Corners() {
  const zones = useHud((h) => h.zones);
  return (
    <div className="absolute left-4 top-4 flex flex-col gap-1.5 sm:left-6 sm:top-6">
      {zones.map((z, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="slant relative h-3.5 w-24 border-2 border-ink bg-ink/70 sm:w-32">
            <div className={cn('h-full transition-[width] duration-150', z >= 100 ? 'bg-sun' : 'bg-teal')} style={{ width: `${z}%` }} />
          </div>
          <Ink t={ZN[i]} className={cn('text-base font-extrabold leading-none', z >= 100 ? 'text-sun' : 'text-paper')} sw="0.24em" />
        </div>
      ))}
    </div>
  );
}

function Rage({ game }: { game: Game | null }) {
  const rage = useHud((h) => h.rage), ready = useHud((h) => h.ready), ult = useHud((h) => h.ult), left = useHud((h) => h.left);
  const U = ULTS[ult];
  return (
    <div className="absolute bottom-4 left-4 w-[min(24rem,calc(100vw-2rem))] max-sm:bottom-auto max-sm:top-[5.6rem] max-sm:w-52 sm:bottom-6 sm:left-6">
      <div className="mb-2 flex gap-1.5 max-sm:hidden">
        {ULTS.map((u, i) => (
          <button key={i} type="button" onPointerDown={() => game?.switchUlt(i)} aria-label={u.title}
            className={cn('slant pointer-events-auto cursor-pointer border-2 border-ink px-2.5 py-1 text-left transition-transform', i === ult ? '-translate-y-1 text-ink' : 'bg-ink/80 text-paper/80')} style={i === ult ? { background: u.hue } : undefined}>
            <span className="unslant block text-base font-extrabold leading-none">{u.short} <span className="tabular-nums">{left[i]}</span></span>
          </button>
        ))}
      </div>
      <div className={cn('slant relative h-7 border-[3px] border-ink bg-ink/75 sm:h-9', ready && 'a-ready')}>
        <div className="absolute inset-y-0 left-0 transition-[width] duration-100" style={{ width: `${ready ? 100 : rage}%`, background: `linear-gradient(180deg, #fff 0 14%, ${U.hue} 14% 62%, color-mix(in srgb, ${U.hue} 62%, #0d0a14) 62%)` }} />
        {[25, 50, 75].map((x) => <i key={x} className="absolute inset-y-0 w-[2px] bg-ink/60" style={{ left: `${x}%` }} />)}
        <div className="unslant absolute inset-0 flex items-center justify-between px-3">
          <Ink t={ready ? U.title : 'NỘ'} className="font-shout text-sm leading-none text-paper sm:text-lg" sw="0.26em" />
          {ready && <kbd className="border-2 border-ink bg-paper px-2 font-shout text-base leading-snug text-ink max-sm:hidden">F</kbd>}
        </div>
      </div>
    </div>
  );
}

function Combo() {
  const combo = useHud((h) => h.combo);
  if (combo < 3) return null;
  return (
    <div className="absolute right-5 top-[22%] text-right sm:right-10">
      <div key={combo} className="a-pop origin-right">
        <Ink t={`x${combo}`} className={cn('font-shout leading-none', combo > 40 ? 'text-hot' : combo > 18 ? 'text-sun' : 'text-paper')} sw="0.14em" />
        <style>{`.a-pop > .ink[data-t="x${combo}"]{font-size:clamp(2.2rem,${4.2 + Math.min(combo, 40) * 0.05}vw,5rem)}`}</style>
      </div>
    </div>
  );
}

function Toast() {
  const t = useHud((h) => h.toast);
  if (!t) return null;
  return (
    <div key={t.id} className="pointer-events-none absolute inset-x-0 top-[17%] flex justify-center px-4" style={{ animation: 'rise .25s both, rise .2s 2.1s reverse forwards' }}>
      <div className="text-center">
        <Ink t={t.text} className="font-shout text-[clamp(1.2rem,3.4vw,2.4rem)] leading-tight text-sun" sw="0.2em" />
        {t.sub && <div className="mt-1"><span className="slant inline-block bg-ink px-3 py-0.5 text-[clamp(1rem,1.6vw,1.25rem)] font-semibold text-paper">{t.sub}</span></div>}
      </div>
    </div>
  );
}

function Perks() {
  const p = useHud((h) => h.perks);
  return (
    <div className="absolute right-4 top-4 flex flex-col items-end gap-1 sm:right-6 sm:top-6">
      {p.map((n) => <span key={n} className="slant a-left border-2 border-ink bg-paper px-2 text-base font-extrabold leading-tight text-ink max-sm:text-sm"><span className="unslant block">{n}</span></span>)}
    </div>
  );
}

function Hints() {
  const on = useHud((h) => h.hint && h.time > 150);
  if (!on) return null;
  return (
    <div className="absolute bottom-6 right-6 flex flex-col items-end gap-1 text-lg font-semibold max-sm:hidden pointer-coarse:hidden">
      {[['WASD', 'Chạy'], ['J / Chuột trái', 'Quét'], ['Space', 'Lướt'], ['F', 'Ultimate'], ['Q', 'Đổi chiêu']].map(([k, v]) => (
        <div key={k} className="flex items-center gap-2"><Ink t={v} className="text-paper" sw="0.22em" /><kbd className="slant border-2 border-ink bg-paper px-2 font-extrabold text-ink">{k}</kbd></div>
      ))}
    </div>
  );
}

/** Virtual stick + buttons for phones. */
function Touch() {
  const ready = useHud((h) => h.ready), ult = useHud((h) => h.ult);
  const base = useRef<HTMLDivElement>(null), nub = useRef<HTMLDivElement>(null), id = useRef(-1), o = useRef({ x: 0, y: 0 });
  const move = (e: React.PointerEvent) => {
    if (e.pointerId !== id.current) return;
    const dx = e.clientX - o.current.x, dy = e.clientY - o.current.y, l = Math.hypot(dx, dy), m = Math.min(1, l / 52), k = l ? 1 / l : 0;
    input.touch.x = dx * k * m; input.touch.y = dy * k * m;
    if (nub.current) nub.current.style.transform = `translate(${dx * k * m * 46}px, ${dy * k * m * 46}px)`;
  };
  const end = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; id.current = -1; input.touch.x = input.touch.y = 0; if (nub.current) nub.current.style.transform = ''; if (base.current) base.current.style.opacity = '.55'; };
  const down = (e: React.PointerEvent) => {
    id.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); o.current = { x: e.clientX, y: e.clientY };
    if (base.current) { base.current.style.left = `${e.clientX - 60}px`; base.current.style.top = `${e.clientY - 60}px`; base.current.style.bottom = 'auto'; base.current.style.opacity = '1'; }
  };
  const B = ({ a, t, c, big }: { a: Act; t: string; c: string; big?: boolean }) => (
    <button type="button" onPointerDown={(e) => { e.preventDefault(); input.press(a); }} className={cn('grid touch-none place-items-center rounded-full border-4 border-ink font-shout text-ink active:scale-90', big ? 'h-24 w-24 text-xl' : 'h-[4.6rem] w-[4.6rem] text-base')} style={{ background: c }}>{t}</button>
  );
  return (
    <div className="pointer-events-auto hidden pointer-coarse:block">
      <div className="absolute inset-y-0 left-0 w-1/2 touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
      <div ref={base} className="pointer-events-none absolute bottom-8 left-8 grid h-[120px] w-[120px] place-items-center rounded-full border-4 border-paper/70 bg-ink/30 opacity-55"><div ref={nub} className="h-14 w-14 rounded-full border-4 border-ink bg-paper" /></div>
      <div className="absolute bottom-6 right-5 flex items-end gap-3">
        <div className="flex flex-col gap-3">{ready ? <B a="ult" t="ULT" c={ULTS[ult].hue} /> : <B a="next" t="ĐỔI" c="#fff8ea" />}<B a="dash" t="LƯỚT" c="#14c7b4" /></div>
        <B a="atk" t="QUÉT" c="#ffd426" big />
      </div>
    </div>
  );
}

/** Keep actual completion visible during a cut without restoring the full combat UI. */
export function FinishCount() {
  const left = useHud((h) => h.left), clean = useHud((h) => h.clean);
  return <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-sm border border-white/30 bg-ink/85 px-3 py-2 text-right text-sm font-bold leading-tight text-paper sm:right-6">
    <span className="text-sun">SẠCH {clean}%</span>
    <div className="mt-1 tabular-nums">Rác {left[0]} · Vết {left[1]} · Chén {left[2]}</div>
  </div>;
}
export function HudLayer({ game }: { game: Game | null }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      <Clock /><Corners /><Rage game={game} /><Combo /><Perks /><Hints /><Toast /><Touch />
    </div>
  );
}
