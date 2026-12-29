import { useEffect, useRef } from 'react';
import { ACH } from '../game/data/achievements';
import {DAY_NAMES} from '../game/data/lines';
import { jobLabel } from '../game/calls';
import type { Game, Hud } from '../game/game';
import { Coin, Key, MomFace, sw } from './kit';
import {useScale} from '../tower/ui/bits';

const edge = Array.from({ length: 34 }, (_, i) => [Math.sin(i * 12.9) * 6, Math.sin(i * 7.7) * 7]);
const BRUSH = `M0,${26 + edge[0][0]} ${edge.map(([a], i) => `L${(i / 33) * 960},${20 + a + (i > 28 ? (i - 28) * 3 : 0)}`).join(' ')} L1000,62 L940,70 L985,88 L900,96 L955,116 ${edge.map(([, b], i) => `L${900 - (i / 33) * 900},${136 + b}`).join(' ')} Z`;

function Card({ c }: { c: NonNullable<Hud['card']> }) {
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

/** Speech bubble that follows the hero's head. */
function Quip({ q, game }: { q: NonNullable<Hud['quip']>; game: Game }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      const el = ref.current;
      if (!el) return;
      const k = (performance.now() - t0) / 1000;
      const h = game.hero.pos, p = game.project(h.x, 2.05, h.z);
      el.style.transform = `translate(${Math.max(90, Math.min(window.innerWidth - 90, p.x * window.innerWidth))}px, ${Math.max(window.innerHeight < 520 ? 100 : 150, p.y * window.innerHeight)}px) translate(-50%, -100%)`;
      el.style.opacity = k > 2.4 ? String(Math.max(0, 1 - (k - 2.4) * 4)) : '1';
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [game]);
  return (
    <div ref={ref} className="absolute left-0 top-0" role="status">
      <div className="hand relative max-w-[240px] rounded-[16px] border-[3px] border-ink bg-paper px-3 py-1.5 text-center text-[19px] leading-tight text-ink shadow-[3px_3px_0_#0d0a14]" style={{ animation: 'pop .2s both' }}>
        {q.text}
        <span className="absolute -bottom-[9px] left-1/2 size-4 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-ink bg-paper" />
      </div>
    </div>
  );
}

const STEPS: [keyof NonNullable<Hud['tutorial']>, string, string][] = [['move', 'WASD', 'Chạy loanh quanh'], ['sweep', 'J', 'Quét vài nhát'], ['dash', 'Space', 'Lướt lau sàn'], ['wash', 'J', 'Đứng ở bồn để rửa chén'], ['ult', 'R', 'Đầy Nộ → tung Ultimate']];

export function Overlays({ s, game,familyChat=false }: { s: Hud; game: Game;familyChat?:boolean }) {
  const inGame = s.phase === 'play' || s.phase === 'ult' || s.phase === 'intro' || s.phase === 'finale' || s.phase === 'call';
  const hudScale=useScale();
  const call = s.motherCall, j = s.sideJob, a = s.achievement ? ACH[s.achievement.id] : null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {(s.phase === 'play' || s.phase === 'map') && !s.lensCount && s.toast && !(s.phase==='play'&&!s.momFight&&!s.boss&&game.fusion?.elapsed<3.4) && (
        <div key={s.toast.id} className={`absolute left-[clamp(14px,2.4vw,34px)] -rotate-2 ${s.phase === 'map' ? 'top-[13vh] z-30' : 'top-[33%] max-sm:top-[27%] pointer-coarse:top-[176px] max-sm:!top-[222px]'+(s.tutorial?' donor-c-tutorial-toast':'')+((s.toast.text.startsWith(DAY_NAMES[s.day-1]+' · ')&&(s.sideJob||s.tutorial||s.quip))?' max-sm:hidden':'')}`} style={{ animation: 'toast 2.7s both' }} role="status">
          <div className="font-display inked max-w-[min(80vw,520px)] text-[clamp(19px,3.4vh,32px)] leading-tight" style={sw(8)}>{s.toast.text}</div>
          {s.toast.sub && <div className="inked max-w-[min(70vw,440px)] text-[14px] font-extrabold text-glove" style={sw(5)}>{s.toast.sub}</div>}
        </div>
      )}
      {inGame && !s.lensCount && s.phone && !(familyChat&&s.phase==='play') && (
        <div role="status" className="absolute left-[clamp(14px,2.4vw,34px)] top-[108px] flex max-w-[min(74vw,340px)] items-end gap-2.5 max-sm:top-[180px]" style={{ animation: 'buzz .12s 7' }}>
          <MomFace />
          <span className="rounded-[18px] rounded-bl-[4px] border-[3px] border-ink bg-paper px-4 py-2.5 text-[15px] font-extrabold leading-snug text-ink">{s.phone}</span>
        </div>
      )}
      {inGame && s.card && <Card c={s.card} />}
      {s.scan && (
        <div className="absolute inset-[9vh_6vw]" aria-hidden>
          {['left-0 top-0 border-l-4 border-t-4', 'right-0 top-0 border-r-4 border-t-4', 'bottom-0 left-0 border-b-4 border-l-4', 'bottom-0 right-0 border-b-4 border-r-4'].map((c) => <span key={c} className={`absolute size-14 border-alarm ${c}`} />)}
          <span className="absolute inset-x-0 h-[3px] bg-alarm" style={{ animation: 'sweepline .95s linear infinite alternate' }} />
          <span className="font-display inked absolute bottom-4 left-6 text-[clamp(18px,3.4vh,32px)]" style={sw(7)}>Mẹ đang kiểm tra</span>
        </div>
      )}
      {inGame && s.cap && (
        <p className="absolute inset-x-6 bottom-[13vh] text-center font-display inked text-[clamp(20px,4.2vh,40px)] leading-snug" style={{ ...sw(9), animation: 'pop .18s both' }}><span className="text-glove">{s.cap.who}: </span>{s.cap.text}</p>
      )}
      {(s.phase === 'intro' || s.phase === 'finale') && !s.paused && (
        <button type="button" className="btn-sm pointer-events-auto absolute bottom-4 right-4 text-[13px]" onClick={() => game.skip()}>Bỏ qua ▶▶ <span className="pointer-coarse:hidden"><Key>Enter</Key></span></button>
      )}
      {s.phase === 'play' && !s.lensCount && s.quip && <Quip key={s.quip.id} q={s.quip} game={game} />}
      {s.phase === 'play' && !s.lensCount && s.canPet && (
        <button type="button" className="comic-pet-cta donor-b-context btn pointer-events-auto absolute left-1/2 -translate-x-1/2 text-[clamp(16px,2.600vh,22px)]" style={{ animation: 'bob 1.2s infinite' }} onClick={() => game.petCat()}><span className="!inline-flex items-center gap-2.5"><span className="pointer-coarse:hidden"><Key>F</Key></span>Vuốt mèo</span></button>
      )}
      {s.phase === 'play' && !s.lensCount && s.tutorial && (
        <aside className="comic-tutorial max-sm:hidden pointer-coarse:hidden" style={{ animation: 'rise .3s both' }}>
          <h3 className="font-display text-[13px] text-alarm pointer-coarse:text-[11px]">TẬP SỰ DỌN NHÀ</h3>
          <ul className="mt-1 space-y-0.5 text-[12px] font-extrabold pointer-coarse:text-[10px]">
            {STEPS.map(([k, key, text]) => <li key={k} className={`flex items-center gap-2 ${s.tutorial![k] ? 'opacity-45 line-through' : ''}`}><span className="w-4">{s.tutorial![k] ? '✅' : '⬜'}</span><span className="flex-1">{text}</span><kbd className="border border-ink px-1 text-[10px] pointer-coarse:hidden">{key}</kbd></li>)}
          </ul>
        </aside>
      )}
      {s.phase === 'play' && j && (
        <aside aria-live="polite" className="comic-sidejob donor-c-sidejob" style={{ animation: 'rise .2s both',top:24+(s.rival!=null?305:285)*hudScale }}>
          <h3 className="font-display text-[14px] leading-tight text-alarm">📱 VIỆC MẸ GIAO</h3>
          {j.state === 'live' ? (
            <>
              <p className="my-0.5 text-[13px] font-extrabold leading-tight">{jobLabel(j)}</p>
              <div className="flex justify-between text-xs font-extrabold"><span>{j.p}/{j.n}</span><span>{Math.ceil(j.left)}s</span></div>
              <div className="mt-1 h-2 overflow-hidden border border-ink bg-ink/20"><div className="h-full bg-glove" style={{ width: (j.p / j.n) * 100 + '%' }} /></div>
              <p className="mt-0.5 text-[11px] font-bold">+{j.reward} <Coin size={11} /> · +4 giây</p>
            </>
          ) : <p className="font-display text-sm leading-tight">{j.state === 'won' ? `XONG! +${j.reward} xu` : 'HẾT GIỜ! Kệ, dọn tiếp.'}</p>}
        </aside>
      )}
      {s.phase === 'call' && call && !s.paused && (
        <section aria-label="Mẹ gọi" className="pointer-events-auto absolute inset-0 grid place-items-center bg-ink/30 px-3 py-3">
          <div className="w-full max-w-[430px] max-h-[92dvh] overflow-auto rounded-[26px] border-[6px] border-ink bg-paper px-4 py-4 text-ink shadow-[10px_10px_0_#0d0a14]" style={{ animation: call.ringing ? 'buzz .12s infinite' : 'rise .2s both' }}>
            <header className="flex items-center gap-3 border-b-[3px] border-ink pb-3">
              <MomFace size={66} />
              <div><div className="text-xs font-extrabold uppercase tracking-widest text-ink/70">{call.tag ?? (call.ringing ? 'Cuộc gọi đến…' : 'Đang nghe máy')}</div><h2 className="font-display text-[30px] leading-none text-alarm">{call.title ?? 'MẸ GỌI!'}</h2></div>
              {call.outcome === null && <span className="ml-auto font-display text-2xl tabular-nums text-alarm">{Math.ceil(call.left)}s</span>}
            </header>
            {call.outcome === null ? (
              <>
                <p className="hand my-3 text-[26px] leading-tight">{call.ringing && !call.title ? 'Reng! Reng!…' : `"${call.q}"`}</p>
                <div className="mb-2 h-2 border-2 border-ink bg-ink/15"><div className="h-full bg-alarm" style={{ width: (100 * call.left) / 7 + '%' }} /></div>
                <div className="grid gap-2">
                  {call.options.map((o, i) => (
                    <button key={i} type="button" disabled={call.ringing} onClick={() => game.calls.answer(i)} className={`btn-sm flex w-full items-center gap-3 text-left ${call.hint === i ? '!bg-[#d8f7c6]' : ''}`}>
                      <span className="grid size-7 shrink-0 place-items-center bg-ink font-display text-sm text-paper">{i + 1}</span><span>{o}</span>{call.hint === i && <span className="ml-auto">😇</span>}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs font-bold opacity-70">Chọn 1 / 2 / 3. Im lặng = mẹ về liền.</p>
              </>
            ) : (
              <div className="py-5 text-center"><div className="hand text-[28px] leading-tight text-alarm">"{call.reply}"</div><div className="mt-3 border-y-[3px] border-ink bg-glove p-3 font-display text-lg">{call.change}</div></div>
            )}
          </div>
        </section>
      )}
      {a && s.achievement && (
        <div key={s.achievement.n} className="absolute bottom-[max(56px,9vh)] left-1/2 z-50 w-[min(380px,90vw)] -translate-x-1/2" role="status">
          <div className="border-[4px] border-ink bg-[#fff1c2] p-1 text-ink shadow-[6px_6px_0_#0d0a14]" style={{ animation: 'rise .35s cubic-bezier(.2,1.5,.4,1) both, toast 3.6s both .01s' }}>
            <div className="flex items-center gap-3 border-2 border-dashed border-[#c4851a] px-3 py-2">
              <span className="text-[38px]">{a.icon}</span>
              <div className="min-w-0"><div className="font-display text-[11px] uppercase tracking-wider text-alarm">Giấy khen</div><div className="font-display text-[18px] leading-tight">{a.name}</div><div className="text-[12px] font-bold leading-tight">{a.desc} <span className="whitespace-nowrap">+{a.reward} <Coin size={11} /></span></div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
