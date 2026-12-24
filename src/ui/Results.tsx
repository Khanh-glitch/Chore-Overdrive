import { useEffect, useRef, useState } from 'react';
import dinnerUrl from '@/assets/dinner.jpg';
import familyUrl from '@/assets/family.jpg';
import { CHAR, HEAT } from '../game/data/loadout';
import { DAY_NAMES } from '../game/data/lines';
import type { Game, Hud } from '../game/game';
import { BuildStrip, Coin, CountUp, Hearts, Key, MomFace, Portrait, sw } from './kit';
import { Settings } from './Menus';

export function Report({ s, game }: { s: Hud; game: Game }) {
  const r = s.report!;
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = window.setTimeout(() => btn.current?.focus(), 500); return () => window.clearTimeout(t); }, []);
  const rows: [string, string][] = [
    ['Độ sạch', `${r.pct}% / cần ${r.goal}%`], ['Món đã dọn', `${r.cleaned}`], ['Quái hạ', `${r.kills}`], ['Liên hoàn cao nhất', `${r.combo}`],
    ...(r.rival != null ? [['Con nhà người ta', `${r.rival}%`] as [string, string]] : []),
  ];
  return (
    <section className="modal-wrap !bg-ink/45" aria-label="Biên bản kiểm tra">
      <div className="panel oly relative flex max-h-full w-full max-w-[640px] flex-col" style={{ animation: 'sheet .4s both' }}>
        <header className="border-b-[4px] border-ink px-5 py-2.5 short:py-1">
          <p className="text-[12px] font-extrabold uppercase tracking-widest text-ink/60 short:hidden">Biên bản kiểm tra nhà</p>
          <h2 className="font-display text-[clamp(22px,4vh,34px)] leading-tight">{DAY_NAMES[r.day - 1]}</h2>
        </header>
        <div className="absolute right-4 top-3 grid place-items-center rounded-full border-[6px] px-4 py-3 font-display text-[clamp(22px,4vh,34px)] short:top-1 short:py-1" style={{ borderColor: r.pass ? '#1a8f4a' : '#d3202f', color: r.pass ? '#1a8f4a' : '#d3202f', animation: 'stamp .5s .35s both', background: 'rgb(255 253 246 / .9)' }}>{r.pass ? 'ĐẠT' : 'TRƯỢT'}</div>
        <div className="scroll-y min-h-0 px-5 py-3">
          <div className="grid gap-x-6 sm:grid-cols-2">
            <dl>{rows.map(([k, v]) => <div key={k} className="flex justify-between border-b border-dashed border-ink/30 py-1 text-[14px] font-bold"><dt>{k}</dt><dd className="font-extrabold tabular-nums">{v}</dd></div>)}</dl>
            <dl>
              {r.breakdown.map(([k, v], i) => <div key={k} className="flex justify-between border-b border-dashed border-ink/30 py-1 text-[14px] font-bold" style={{ animation: `rise .3s ${0.2 + i * 0.12}s both` }}><dt>{k}</dt><dd className="font-extrabold">+{v} <Coin size={13} /></dd></div>)}
              <div className="flex justify-between py-1 font-display text-[18px]"><dt>Tổng</dt><dd>+<CountUp to={r.coins} /> <Coin /></dd></div>
            </dl>
          </div>
          <div className="mt-3 flex items-start gap-3 short:mt-1">
            <MomFace size={54} />
            <p className="hand text-[24px] leading-tight text-pen" style={{ rotate: '-1.5deg' }}>"{r.line}"</p>
          </div>
          {!r.pass && <p className="mt-2 border-[3px] border-ink bg-alarm px-3 py-1.5 text-center font-extrabold text-paper">Ăn đòn! −{r.hpLost} máu</p>}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><Hearts hp={s.hp} max={s.hpMax} size={20} /><span className="chip text-[13px]"><Coin /> {s.coins}</span></div>
        </div>
        <footer className="border-t-[4px] border-ink px-5 py-2.5 text-right short:py-1">
          <button ref={btn} type="button" className="btn text-[19px]" onClick={() => game.continueReport()}><span>{r.pass ? 'Nhận thưởng' : 'Đi tiếp'} → <Key>Enter</Key></span></button>
        </footer>
      </div>
    </section>
  );
}

const GRADE: Record<string, [string, string]> = { S: ['#d9940f', 'XUẤT SẮC'], A: ['#1a8f4a', 'GIỎI'], B: ['#2673d9', 'KHÁ'], C: ['#8a5a2a', 'TRUNG BÌNH'], DÉP: ['#d3202f', 'ĂN DÉP'] };

/** A keepsake taped to the report card. */
const Polaroid = ({ src, caption, className }: { src: string; caption: string; className?: string }) => (
  <figure className={`border-[3px] border-ink bg-white p-2 pb-1 text-ink shadow-[6px_6px_0_#0d0a14] ${className ?? ''}`}>
    <img src={src} alt={caption} className="block aspect-square w-full object-cover" />
    <figcaption className="hand py-1 text-center text-[18px] leading-tight">{caption}</figcaption>
    <span className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-3 bg-glove/80" />
  </figure>
);

export function ResultScreen({ s, game }: { s: Hud; game: Game }) {
  const r = s.result!;
  const [armed, set] = useState(false);
  const [ending, setEnding] = useState(r.win && r.mode !== 'classic');
  useEffect(() => { const t = window.setTimeout(() => set(true), 600); return () => window.clearTimeout(t); }, []);
  const [col, word] = GRADE[r.rank] ?? GRADE.B;
  const classic = r.mode === 'classic';
  const stats: [string, string | number][] = classic
    ? [['Độ sạch', `${r.pct}%`], ['Còn dư', `${r.left}s`], ['Liên hoàn', r.combo], ['Ultimate', r.ults], ['Món đã dọn', r.cleaned], ['Chén vỡ', r.broken]]
    : [['Ngày sống sót', `${r.days}/7`], ['Món đã dọn', r.cleaned], ['Quái hạ', r.kills], ['Liên hoàn', r.combo], ['Ultimate', r.ults], ['Phản dép', r.parries], ['Chén vỡ', r.broken], ['Trúng đòn', r.hits]];
  if (ending) {
    return (
      <section className="modal-wrap !bg-ink/75" aria-label="Kết thúc">
        <div className="rays pointer-events-none absolute inset-0" />
        <div className="relative flex max-h-full flex-col items-center gap-3" style={{ animation: 'rise .5s both' }}>
          <h2 className="font-display inked text-center text-[clamp(26px,6vh,56px)] leading-none text-glove" style={sw(10)}>BỮA CƠM ĐOÀN VIÊN</h2>
          <Polaroid src={dinnerUrl} caption={`Chủ Nhật, ${CHAR[s.run?.char ?? 'ti'].name} được ăn thịt kho`} className="relative w-[min(560px,58vh,88vw)] -rotate-2" />
          <button type="button" className="btn text-[20px]" onClick={() => armed && setEnding(false)} autoFocus><span>Xem phiếu liên lạc →</span></button>
        </div>
      </section>
    );
  }
  return (
    <section className="modal-wrap !bg-ink/40" aria-label="Phiếu liên lạc">
      <Polaroid src={r.win ? dinnerUrl : familyUrl} caption={r.win ? 'Một tuần sống sót!' : 'Trước cơn bão…'} className="absolute bottom-10 left-5 w-[200px] -rotate-6 max-[1180px]:hidden" />
      <div className="panel oly relative flex max-h-full w-full max-w-[760px] flex-col" style={{ animation: 'sheet .45s both' }}>
        <header className="flex items-center gap-3 border-b-[4px] border-ink px-5 py-2.5 short:py-1">
          {!classic && s.run && <Portrait id={s.run.char} size={52} dead={!r.win} />}
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-ink/60">Phiếu liên lạc {classic ? '· 3 phút huyền thoại' : r.mode === 'daily' ? '· thử thách hôm nay' : `· tuần ${r.week} · độ khó ${r.heat}`}</p>
            <h2 className="font-display text-[clamp(22px,4.4vh,38px)] leading-tight" style={{ color: r.win ? '#1a8f4a' : '#d3202f' }}>{r.win ? (classic ? 'THOÁT NẠN!' : 'SỐNG SÓT!') : 'BỊ PHÁT HIỆN!'}</h2>
          </div>
        </header>
        <div className="absolute right-4 top-2 grid size-[clamp(72px,14vh,120px)] place-items-center rounded-full border-[6px] text-center" style={{ borderColor: col, color: col, animation: 'stamp .55s .4s both', background: 'rgb(255 253 246 / .92)' }}>
          <div><div className="font-display text-[clamp(30px,5.6vh,48px)] leading-none">{r.rank}</div><div className="text-[11px] font-extrabold">{word}</div></div>
        </div>
        <div className="scroll-y min-h-0 px-5 py-3">
          <div className="flex items-start gap-3 pr-20">
            <MomFace size={50} />
            <div><p className="text-[11px] font-extrabold uppercase">Nhận xét của Mẹ</p><p className="hand text-[clamp(20px,3.4vh,28px)] leading-tight text-pen" style={{ rotate: '-1deg' }}>{r.line}</p></div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map(([k, v], i) => <div key={k} className="border-[3px] border-ink bg-paper px-2 py-1 text-center" style={{ animation: `rise .3s ${0.15 + i * 0.05}s both` }}><dt className="text-[10px] font-extrabold uppercase opacity-60">{k}</dt><dd className="font-display text-[18px] tabular-nums">{v}</dd></div>)}
          </dl>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-y-[3px] border-ink bg-glove px-3 py-1.5">
            <span className="font-display text-[18px]">Điểm: <CountUp to={r.score} ms={1100} />{r.best && <span className="ml-2 text-[13px] text-pen">★ KỶ LỤC</span>}</span>
            <span className="text-[14px] font-extrabold">Bỏ heo: +<CountUp to={r.banked} /> <Coin /></span>
          </div>
          {!classic && <><h3 className="mb-1 mt-3 text-[11px] font-extrabold uppercase opacity-60">Đồ nghề cuối tuần · {CHAR[s.run?.char ?? 'ti'].name}</h3><BuildStrip ups={r.ups} relics={r.relics} size={34} tip="up" /></>}
          {r.win && r.mode === 'week' && r.heat < 8 && <p className="mt-2 text-[12px] font-extrabold text-pen">Đã mở độ khó {Math.min(8, r.heat + 1)}: {HEAT[Math.min(8, r.heat + 1)].name}</p>}
        </div>
        <footer className="flex flex-wrap justify-end gap-2.5 border-t-[4px] border-ink px-5 py-2.5 short:py-1">
          <button type="button" className="btn-sm" onClick={() => armed && game.toTitle()}>🏠 Về nhà</button>
          {r.win && r.mode === 'week' && <button type="button" className="btn-sm !bg-[#d9c2ff]" onClick={() => armed && game.nextWeek()}>📆 Tuần tiếp theo (khó hơn)</button>}
          <button type="button" className="btn text-[18px]" onClick={() => armed && game.retry()}><span>{classic ? 'Dọn lại' : 'Chơi lại'}</span></button>
        </footer>
      </div>
    </section>
  );
}

export function Pause({ s, game }: { s: Hud; game: Game }) {
  return (
    <section className="absolute inset-0 z-40 grid place-items-center bg-ink/70 p-4" aria-label="Tạm dừng">
      <div className="w-full max-w-[660px] space-y-3">
        <h2 className="font-display inked text-center text-[clamp(30px,6vh,58px)] leading-none" style={sw(10)}>TẠM DỪNG</h2>
        <p className="text-center text-[13px] font-extrabold">Mẹ cũng đang dừng xe mua bánh mì.</p>
        <div className="panel space-y-3 p-4">
          <Settings s={s} game={game} />
          {Object.keys(s.ups).length + s.relics.length > 0 && <div className="border-t-[3px] border-dashed border-ink pt-2"><h3 className="mb-1 text-[12px] font-extrabold uppercase">Đồ nghề</h3><BuildStrip ups={s.ups} relics={s.relics} size={34} tip="up" /></div>}
          <div className="flex flex-wrap justify-end gap-2 border-t-[3px] border-ink pt-3">
            {s.mode !== 'classic' && <button type="button" className="btn-sm" onClick={() => game.abandon()}>Bỏ tuần này</button>}
            <button type="button" className="btn-sm" onClick={() => game.quitToTitle()}>🏠 Về menu{s.mode === 'week' ? ' (lưu từ sáng nay)' : ''}</button>
            <button type="button" className="btn text-[18px]" onClick={() => game.pause(false)} autoFocus><span>Dọn tiếp ▶</span></button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Loading({ error }: { error: string | null }) {
  return (
    <section className="absolute inset-0 grid place-items-center bg-ink p-8 text-center">
      {error ? <p className="max-w-[42ch] font-bold">{error}</p> : (
        <div>
          <div className="text-[64px]" style={{ animation: 'wiggle .5s infinite' }}>🧹</div>
          <p className="font-display text-[26px] text-glove">Đang bày bừa căn hộ…</p>
          <p className="mt-2 text-[13px] font-bold opacity-70">Vứt vớ, đổ trà sữa, chất chén vào bồn.</p>
        </div>
      )}
    </section>
  );
}
