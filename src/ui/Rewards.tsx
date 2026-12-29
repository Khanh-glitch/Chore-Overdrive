import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {TicketGlyph} from './FusionTicketGlyph';
import { EVOS } from '../fusion/evolutions';
import { RELIC } from '../game/data/relics';
import { ELEM, RARITY, UP } from '../game/data/upgrades';
import { ULTS, type Game, type Hud } from '../game/game';
import { BuildStrip, Coin, Key, sw } from './kit';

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
  const reason=s.pickReason==='level'?'LÊN CẤP '+s.level:s.pickReason==='reward'?'THƯỞNG CUỐI NGÀY':'BẢN NĂNG SINH TỒN';
  const title=s.pickReason==='reward'?'Mẹ cho chọn một tờ':'Chú bán vé số ghé ngang';
  return (
    <section className="fusion-lotto absolute inset-0 z-30" aria-label="Chọn bản năng">
      <header className="ft-head"><span>{reason}</span><h2 className="font-display inked" style={sw(8)}>{title}</h2><p>Tờ nào cũng trúng. Chọn hiệu ứng con cần.</p></header>
      <div className="f-ticket-rack">
        {s.choices.map((c,i)=>{
          const u=UP[c.id],el=ELEM[u.el],rar=RARITY[u.rarity],curse=u.rarity==='nguyen',rare=u.rarity==='huyenthoai';
          const ult=ULTS.find(q=>q.group.includes(u.el)),ev=s.mode==='week'?EVOS.find(e=>e.pair.some(id=>id===u.id)):undefined,other=ev?.pair.find(id=>id!==u.id);
          const rd=String(10000+([...u.id].reduce((n,k)=>n*21+k.charCodeAt(0),13)+c.lv*43)%90000);
          return <button key={u.id+i} type="button" ref={i===0?first:undefined} onClick={()=>armed&&game.choose(i)} data-donor-ticket="zip2" className="ticket-wrap group relative flex flex-1 text-left max-md:w-full max-md:max-w-[460px] max-md:flex-none" style={{rotate:`${[-1.600,.9,-.7][i%3]}deg`,animation:`deal .28s ${i*.07}s cubic-bezier(.2,.9,.3,1.200) backwards`}}>
            <span className={`ticket flex min-h-[clamp(0px,47vh,400px)] w-full flex-col max-md:min-h-0 ${curse?'ticket-bad':rare?'ticket-top':''}`} style={{'--tc':rar.col} as CSSProperties}>
              <span className="flex items-center justify-between gap-2 px-6 py-1.5 text-[11px] font-extrabold text-paper" style={{background:rar.col}}><span>XỔ SỐ KIẾN THIẾT CHUNG CƯ</span><Key>{i+1}</Key></span>
              <span className="flex flex-1 flex-col px-6 pb-3 pt-3 max-md:py-2.5">
                <span className="flex items-center gap-3"><span className="grid size-[clamp(40px,7.400vh,60px)] shrink-0 place-items-center border-[3px] border-ink" style={{background:curse?'#0d0a14':'#fff',color:el.col}}><span className="grid size-[76%] place-items-center text-[28px]"><TicketGlyph id={u.id} icon={u.icon}/></span></span><span className="leading-tight"><b className="font-display block text-[clamp(15px,2.500vh,21px)] font-normal" style={{color:curse?'#ff6a72':rar.col}}>{rar.name}</b><span className="text-[12px] font-extrabold opacity-70">Hệ {el.name} · Cấp {c.lv}/{u.max} · {c.isNew?'Mới':'Nâng cấp'}</span></span></span>
                <span className={`mt-[1.800vh] block font-display text-[clamp(20px,2.150vw,28px)] leading-[1.140] max-md:mt-2 ${curse?'text-alarm':''}`}>{u.name}</span><span className="mt-2 block text-[14.500px] leading-snug max-md:mt-1">{u.desc(c.lv)}</span>
                <span className="mt-auto block pt-3 text-[12px] font-extrabold opacity-75">{c.duo?`✨ Mở Tuyệt Phối: ${c.duo}`:other?`${s.ups[other]?'Đã có':'Ghép với'} ${UP[other].name} → ${ev?.name}`:ult&&c.isNew&&!curse?`Cộng hưởng: ${ult.name}`:''}</span>
              </span>
              <span className="ticket-stub flex items-center justify-between px-6 py-1.5"><span className="font-display text-[clamp(17px,2.900vh,25px)] tracking-[.12em]">{rd}</span><span className="text-[11px] font-extrabold">VÉ {String(i+1).padStart(2,'0')}</span></span>
            </span></button>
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
