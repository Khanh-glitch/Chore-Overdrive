import { useEffect, useRef, useState } from 'react';
import { RELIC } from '../game/data/relics';
import { ELEM, RARITY, UP } from '../game/data/upgrades';
import { ULTS, type Game, type Hud } from '../game/game';
import { BuildStrip, Coin, Key, RarityTag, sw } from './kit';

/** Ignore the clicks and key mashing that were meant for the battlefield. */
const useArmed = (dep: unknown) => {
  const [ok, set] = useState(false);
  useEffect(() => { set(false); const t = window.setTimeout(() => set(true), 380); return () => window.clearTimeout(t); }, [dep]);
  return ok;
};

export function Pick({ s, game }: { s: Hud; game: Game }) {
  const armed = useArmed(s.choices);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (armed) first.current?.focus({ preventScroll: true }); }, [armed]);
  const title = s.pickReason === 'level' ? `LÊN CẤP ${s.level}!` : s.pickReason === 'reward' ? 'Phần thưởng hôm nay' : 'Bản năng sinh tồn';
  return (
    <section className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-[2.4vh] overflow-y-auto bg-ink/65 px-4 py-6" aria-label="Chọn bản năng">
      {s.pickReason === 'level' && <div className="rays pointer-events-none absolute inset-0" />}
      <h2 className="font-display inked relative text-center text-[clamp(26px,5.4vh,52px)] leading-none" style={{ ...sw(10), animation: 'pop .2s both' }}>{title}</h2>
      <div className="relative flex w-full max-w-[1100px] justify-center gap-[clamp(10px,1.8vw,24px)] max-md:flex-col max-md:items-center">
        {s.choices.map((c, i) => {
          const u = UP[c.id], curse = u.rarity === 'nguyen', el = ELEM[u.el], r = [-1.6, 0.9, -0.7, 1.4][i];
          const ult = ULTS.find((q) => q.group.includes(u.el));
          return (
            <button key={c.id + i} ref={i === 0 ? first : undefined} type="button" onClick={() => armed && game.choose(i)}
              className={`card-hover group relative flex flex-1 flex-col overflow-hidden border-[4px] border-ink text-left shadow-[7px_7px_0_#0d0a14] max-md:w-full max-md:max-w-[440px] max-md:flex-none md:max-w-[260px] ${curse ? 'bg-[#1c1424] text-paper' : 'bg-paper text-ink'} ${u.rarity === 'huyenthoai' ? 'legend-shine' : ''}`}
              style={{ rotate: `${r}deg`, animation: `deal .3s ${i * 0.07}s both` }}>
              <span className="flex items-center justify-between px-3 py-1.5 text-paper" style={{ background: el.col }}><span className="text-[12px] font-extrabold uppercase">{el.icon} {el.name}</span><Key>{i + 1}</Key></span>
              <span className="halftone grid place-items-center py-3 text-[56px] leading-none max-md:hidden" style={{ color: el.col }}><span style={{ animation: 'bob 2.2s infinite' }}>{u.icon}</span></span>
              <span className="flex flex-1 flex-col gap-1.5 px-3 pb-3 pt-1 max-md:pt-2">
                <span className="flex items-center gap-2"><RarityTag r={u.rarity} />{c.isNew ? <span className="text-[11px] font-extrabold uppercase">Mới</span> : <span className="text-[11px] font-extrabold uppercase text-[#1a8f4a]">Nâng cấp</span>}</span>
                <b className="font-display text-[clamp(16px,2.4vh,21px)] leading-tight"><span className="md:hidden">{u.icon} </span>{u.name}</b>
                <span className="text-[13px] font-bold leading-snug">{u.desc(c.lv)}</span>
                <span className="mt-auto flex items-center gap-1 pt-1">{Array.from({ length: u.max }, (_, k) => <i key={k} className={`h-2.5 w-6 -skew-x-12 border-2 ${curse ? 'border-paper' : 'border-ink'} ${k < c.lv ? 'bg-glove' : ''}`} />)}<span className="ml-1 text-[11px] font-extrabold">Lv {c.lv}/{u.max}</span></span>
                {c.duo && <span className="border-2 border-ink bg-[#d9c2ff] px-1.5 text-[11px] font-extrabold text-ink">✨ Mở Tuyệt Phối: {c.duo}</span>}
                {ult && c.isNew && !curse && <span className="text-[10px] font-bold opacity-70">Cộng hưởng với {ult.name}</span>}
              </span>
              <span className="absolute inset-x-0 bottom-0 h-[6px]" style={{ background: RARITY[u.rarity].col }} />
            </button>
          );
        })}
      </div>
      <div className="relative flex flex-wrap items-center justify-center gap-3">
        {s.rerolls > 0 && <button type="button" className="btn-sm !bg-glove" onClick={() => armed && game.reroll()}>🔁 Đổi thẻ ({s.rerolls}) <Key>R</Key></button>}
        {s.mode !== 'classic' && <button type="button" className="btn-sm" onClick={() => armed && game.skipPick()}>Bỏ qua, lấy 20 <Coin /></button>}
      </div>
      <BuildStrip ups={s.ups} relics={s.relics} size={32} className="relative max-w-[900px] justify-center" hideEmpty />
    </section>
  );
}

export function RelicPick({ s, game }: { s: Hud; game: Game }) {
  const armed = useArmed(s.relicChoices);
  return (
    <section className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-[3vh] overflow-y-auto bg-ink/70 px-4 py-6" aria-label="Chọn Gia Bảo">
      <div className="rays pointer-events-none absolute inset-0" />
      <h2 className="font-display inked relative text-center text-[clamp(26px,5.4vh,52px)] leading-none text-glove" style={{ ...sw(10), animation: 'pop .2s both' }}>GIA BẢO TRUYỀN ĐỜI</h2>
      <p className="relative -mt-2 text-[14px] font-extrabold">Lục tủ thờ, chọn một món đem theo</p>
      <div className="relative flex w-full max-w-[900px] justify-center gap-4 max-md:flex-col max-md:items-center">
        {s.relicChoices.map((id, i) => {
          const r = RELIC[id];
          return (
            <button key={id} type="button" onClick={() => armed && game.chooseRelic(i)} className="card-hover flex flex-1 flex-col items-center gap-2 border-[4px] border-ink bg-[#fff1c2] p-4 text-center text-ink shadow-[7px_7px_0_#0d0a14] max-md:w-full max-md:max-w-[440px] md:max-w-[280px]" style={{ animation: `deal .3s ${i * 0.09}s both`, rotate: `${[-1.4, 0.6, -0.4][i]}deg` }}>
              <span className="tile size-20 rounded-full bg-glove text-[44px]" style={{ animation: 'bob 2.4s infinite' }}>{r.icon}</span>
              <b className="font-display text-[19px] leading-tight">{r.name}</b>
              <span className="text-[13px] font-extrabold leading-snug">{r.desc}</span>
              <span className="hand mt-auto text-[18px] leading-tight text-pen">"{r.flavor}"</span>
              <Key>{i + 1}</Key>
            </button>
          );
        })}
      </div>
      <button type="button" className="btn-sm relative" onClick={() => armed && game.chooseRelic(null)}>Không lấy, xin 60 <Coin /></button>
    </section>
  );
}
