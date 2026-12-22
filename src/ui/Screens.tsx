import { foley } from '../game/audio/Foley';
import { ZONES } from '../game/world/Mess';
import { hud, useHud } from '../game/core/store';
import type { Game } from '../game/Game';
import { cn } from '../utils/cn';
import { Ink } from './Hud';

type P = { game: Game | null };

export function Loading() {
  const p = useHud((h) => h.progress);
  return (
    <div className="absolute inset-0 grid place-items-center bg-ink">
      <div className="w-[min(26rem,80vw)]">
        <div className="mb-3 font-shout text-2xl text-paper">Đang lật tung căn hộ...</div>
        <div className="slant h-5 border-[3px] border-paper"><div className="h-full bg-hot transition-[width] duration-200" style={{ width: `${p * 100}%` }} /></div>
      </div>
    </div>
  );
}

export function ErrorScreen() {
  const e = useHud((h) => h.error);
  return (
    <div className="absolute inset-0 grid place-items-center bg-ink p-8 text-center">
      <div>
        <div className="font-shout text-3xl text-hot">Không mở được cửa nhà</div>
        <p className="mt-3 max-w-md text-xl text-paper/85">Trò chơi cần WebGL2. Hãy bật tăng tốc phần cứng hoặc thử Chrome, Edge, Firefox bản mới.</p>
        <p className="mt-4 text-base text-paper/50">{e}</p>
      </div>
    </div>
  );
}

function Big({ children, onClick, hue = '#ffd426', className }: { children: string; onClick: () => void; hue?: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={cn('slant group pointer-events-auto cursor-pointer border-4 border-ink px-7 py-2.5 transition-transform duration-100 hover:-translate-y-1 hover:scale-[1.03] active:translate-y-0.5 focus-visible:outline-4 focus-visible:outline-paper', className)} style={{ background: hue }}>
      <span className="unslant block font-shout text-[clamp(1.2rem,2.4vw,1.8rem)] leading-tight text-ink">{children}</span>
    </button>
  );
}

function Settings() {
  const v = useHud((h) => h.volume), calm = useHud((h) => h.calm);
  return (
    <div className="pointer-events-auto flex flex-wrap items-center gap-x-6 gap-y-2 text-lg font-semibold">
      <label className="flex items-center gap-2"><Ink t="Âm lượng" sw="0.2em" /><input type="range" min={0} max={1} step={0.05} value={v} onChange={(e) => { const n = Number(e.target.value); hud.set({ volume: n }); foley.setVolume(n); }} className="w-28 accent-hot" /></label>
      <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={calm} onChange={(e) => hud.set({ calm: e.target.checked })} className="h-5 w-5 accent-hot" /><Ink t="Giảm chớp sáng, rung lắc" sw="0.2em" /></label>
    </div>
  );
}

export function Title({ game }: P) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-6 sm:p-10">
      <div className="origin-top-left">
        <div className="a-slam font-shout leading-[0.98]" style={{ rotate: '-4deg' }}>
          <Ink t="CHORE" className="text-[clamp(3rem,10.5vw,9rem)] text-paper" sw="0.13em" />
          <br />
          <Ink t="OVERDRIVE" className="-mt-2 ml-[0.35em] text-[clamp(2.7rem,9.2vw,7.9rem)] text-sun" sw="0.14em" />
        </div>
        <div className="a-left mt-3 inline-block sm:ml-10" style={{ rotate: '-4deg', animationDelay: '.18s' }}>
          <span className="slant inline-block border-4 border-ink bg-hot px-5 py-1 font-shout text-[clamp(1.2rem,3.2vw,2.6rem)] leading-tight text-paper"><span className="unslant block">MẸ SẮP VỀ!</span></span>
        </div>
      </div>
      <div className="a-rise max-w-2xl" style={{ animationDelay: '.3s' }}>
        <div className="flex flex-wrap items-center gap-4"><Big onClick={() => game?.start()}>DỌN THÔI!</Big><Ink t="3 phút. 1 căn hộ. 1 cây chổi." className="text-[clamp(1.1rem,2vw,1.6rem)] font-extrabold" sw="0.2em" /></div>
        <div className="mt-5"><Settings /></div>
      </div>
    </div>
  );
}

export function Banner() {
  const b = useHud((h) => h.banner);
  if (!b) return null;
  // Leave room for the rotated outline and Vietnamese accents on narrow viewports.
  const fit = Math.min(7, 90 / Math.max(1, [...b.title.normalize('NFC')].length));
  return (
    <div key={b.id} className={cn('pointer-events-none absolute inset-x-0', b.side === 'mid' ? 'top-[34%] text-center' : 'bottom-[15%] pl-[5vw]')}>
      <div className="a-slash inline-block" style={{ rotate: b.side === 'mid' ? '-3deg' : '-5deg' }}>
        <div><span className="slant inline-block border-[3px] border-ink px-4 font-shout text-[clamp(1rem,2.4vw,2rem)] leading-snug text-ink" style={{ background: b.hue }}>{b.kicker}</span></div>
        <div style={{ fontSize: `clamp(0.9rem,${fit}vw,6.2rem)` }}><Ink t={b.title} className="font-shout leading-[1.12] text-paper" sw="0.13em" /></div>
      </div>
    </div>
  );
}

export function Chat() {
  const c = useHud((h) => h.chat);
  if (!c) return null;
  return (
    <div key={c.id} className="a-pop pointer-events-none absolute right-[8vw] top-[20%] max-w-[min(24rem,80vw)] origin-bottom-left">
      <div className="rounded-3xl rounded-bl-none border-4 border-ink bg-paper px-6 py-3 text-ink">
        <div className="text-lg font-extrabold text-hot">{c.from}</div>
        <div className="text-[clamp(1.3rem,2.4vw,1.9rem)] font-semibold leading-tight">{c.text}</div>
      </div>
    </div>
  );
}

export function Caption() {
  const c = useHud((h) => h.caption);
  if (!c) return null;
  return (
    <div key={c.id} className={cn('pointer-events-none absolute inset-x-0 bottom-[14%] px-6 text-center', c.big ? 'a-slam' : 'a-rise')}>
      <span className={cn('inline-block', c.big && 'a-tremble')}>
        <Ink t={c.text} className={cn(c.big ? 'font-shout text-[clamp(1.7rem,6vw,5rem)]' : 'text-[clamp(1.2rem,2.6vw,2rem)] font-extrabold', 'leading-tight max-sm:whitespace-normal')} sw="0.15em" />
      </span>
      <style>{c.hue ? `[data-t="${c.text}"]{color:${c.hue}}` : ''}</style>
    </div>
  );
}

export function Scan() {
  const s = useHud((h) => h.scan);
  if (!s) return null;
  return (
    <div className="pointer-events-none absolute inset-0">
      {(['left-[6vw] top-[14%] border-l-8 border-t-8', 'right-[6vw] top-[14%] border-r-8 border-t-8', 'bottom-[14%] left-[6vw] border-b-8 border-l-8', 'bottom-[14%] right-[6vw] border-b-8 border-r-8']).map((c) => <i key={c} className={cn('absolute h-20 w-20 border-paper', c)} />)}
      <div className="absolute inset-x-0 bottom-[18%] flex justify-center gap-[6vw]">
        {s.map((v, i) => v !== null && (
          <div key={i} className="a-stamp text-center">
            <div className={cn('border-[6px] px-4 py-1 font-shout text-[clamp(1.3rem,3.6vw,3rem)] leading-tight', v ? 'border-teal bg-ink/60 text-teal' : 'border-blood bg-ink/60 text-blood')}>{v ? 'SẠCH' : 'BẨN'}</div>
            <Ink t={ZONES[i]} className="mt-1 text-lg font-extrabold" sw="0.22em" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Upgrade({ game }: P) {
  const picks = useHud((h) => h.picks), idx = useHud((h) => h.pickIndex);
  if (!picks) return null;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-ink/62 p-4">
      <div className="a-slam"><Ink t="BẢN NĂNG SINH TỒN" className="font-shout text-[clamp(1.5rem,4.6vw,3.6rem)] text-paper" sw="0.16em" /></div>
      <div className="flex w-full max-w-5xl items-stretch justify-center gap-3 max-md:flex-col sm:gap-5">
        {picks.map((p, i) => (
          <button key={p.id} type="button" onPointerEnter={() => { if (i !== idx) { hud.set({ pickIndex: i }); foley.uiMove(); } }} onClick={() => game?.choose(i)}
            className={cn('a-rise relative flex-1 cursor-pointer overflow-hidden border-4 border-ink bg-paper text-left text-ink transition-transform duration-100 md:-skew-x-3', i === idx && 'z-10 -translate-y-2 scale-[1.04]')} style={{ animationDelay: `${i * 0.06}s`, boxShadow: i === idx ? `0 0 0 5px ${p.hue}` : undefined }}>
            <div className="relative h-12 overflow-hidden md:h-24" style={{ background: p.hue }}>
              <div className="halftone absolute inset-0 text-ink/20" />
              <span className="absolute left-3 top-2 font-shout text-2xl text-paper md:text-5xl"><Ink t={String(i + 1)} sw="0.2em" /></span>
              <span className="absolute bottom-1.5 right-3 bg-ink px-2 text-base font-extrabold text-paper">{p.tag}</span>
            </div>
            <div className="p-3 md:min-h-44 md:p-5">
              <div className="font-shout text-lg leading-tight md:text-2xl">{p.name}</div>
              <p className="mt-1.5 text-lg font-semibold leading-snug md:text-xl">{p.desc}</p>
              {p.pair && <p className="mt-2 text-lg font-extrabold leading-tight text-hot">Cộng hưởng: {p.pair}</p>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Pause({ game }: P) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-ink/75">
      <Ink t="TẠM DỪNG" className="font-shout text-[clamp(2rem,7vw,5rem)]" sw="0.14em" />
      <p className="px-6 text-center text-xl font-semibold text-paper/85">Mẹ thì không tạm dừng đâu.</p>
      <div className="flex gap-4"><Big onClick={() => game?.pause(false)}>TIẾP TỤC</Big><Big hue="#fff8ea" onClick={() => game?.title()}>VỀ MÀN ĐẦU</Big></div>
      <Settings />
    </div>
  );
}

export function Results({ game }: P) {
  const r = useHud((h) => h.result);
  if (!r) return null;
  const rows: [string, string][] = [['Độ sạch', `${Math.floor(r.clean * 100)}%`], ['Giây còn dư', String(r.win ? r.timeLeft : 0)], ['Combo cao nhất', `x${r.combo}`], ['Ultimate đã tung', String(r.ults)], ['Điểm', r.score.toLocaleString('vi-VN')], ['Kỷ lục', r.best.toLocaleString('vi-VN')]];
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-center p-6 sm:p-12">
      <div className="max-w-xl">
        <div className="a-slam" style={{ rotate: '-4deg' }}><Ink t={r.win ? 'SỐNG SÓT!' : 'ĂN DÉP!'} className={cn('font-shout text-[clamp(2.6rem,9vw,7rem)] leading-none', r.win ? 'text-sun' : 'text-blood')} sw="0.13em" /></div>
        <p className="a-rise mt-3" style={{ animationDelay: '.15s' }}><span className="inline bg-ink box-decoration-clone px-3 py-1 text-[clamp(1.1rem,2vw,1.5rem)] font-semibold leading-relaxed">{r.reason}</span></p>
        <div className="a-rise mt-5 flex items-center gap-6 bg-ink/82 p-5" style={{ animationDelay: '.25s' }}>
          <div className="a-stamp font-shout text-[clamp(4rem,10vw,7.5rem)] leading-none" style={{ color: r.win ? '#ffd426' : '#ff2a3c', animationDelay: '.5s' }}>{r.rank}</div>
          <dl className="grid flex-1 grid-cols-[1fr_auto] gap-x-6 text-[clamp(1.05rem,1.7vw,1.35rem)] font-semibold leading-snug">
            {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-paper/75">{k}</dt><dd className="text-right font-extrabold tabular-nums">{v}</dd></div>)}
          </dl>
        </div>
        <div className="a-rise mt-6 flex gap-4" style={{ animationDelay: '.4s' }}><Big onClick={() => game?.start()}>{r.win ? 'BỪA LẠI, DỌN LẠI' : 'XIN MẸ THÊM LẦN NỮA'}</Big><Big hue="#fff8ea" onClick={() => game?.title()}>THOÁT</Big></div>
      </div>
    </div>
  );
}
