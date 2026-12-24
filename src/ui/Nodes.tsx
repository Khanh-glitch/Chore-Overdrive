import { useState } from 'react';
import { RARITY, UP } from '../game/data/upgrades';
import type { Game, Hud } from '../game/game';
import { BuildStrip, Coin, Hearts, RarityTag, UpTile } from './kit';

const Wallet = ({ s }: { s: Hud }) => <div className="flex flex-wrap items-center gap-2"><span className="chip"><Coin /> <span className="tabular-nums">{s.coins}</span></span><Hearts hp={s.hp} max={s.hpMax} size={18} /></div>;

function Shop({ s, game }: { s: Hud; game: Game }) {
  const node = s.node!;
  return (
    <div className="panel flex max-h-full w-full max-w-[1000px] flex-col" style={{ animation: 'rise .25s both' }}>
      <div className="stripes awning h-9 shrink-0 border-b-0" />
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2">
        <div><h2 className="font-display text-[clamp(22px,4vh,36px)] leading-tight">🛒 CHỢ BÀ TÁM</h2><p className="hand text-[19px] leading-tight text-pen">{node.quip}</p></div>
        <Wallet s={s} />
      </header>
      <div className="scroll-y min-h-0 flex-1 px-4 py-2">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {node.shop!.map((it) => {
            const poor = s.coins < it.price;
            return (
              <button key={it.key} type="button" disabled={it.sold} onClick={() => game.buyShop(it.key)} className={`card-hover relative flex items-start gap-2.5 border-[3px] border-ink p-2.5 text-left shadow-[4px_4px_0_#0d0a14] ${it.kind === 'relic' ? 'bg-[#fff1c2]' : 'bg-paper'} ${it.rarity === 'huyenthoai' ? 'legend-shine' : ''} ${it.sold ? 'opacity-50' : ''}`}>
                <span className={`tile size-12 shrink-0 text-[26px] ${it.kind === 'relic' ? 'rounded-full' : ''}`}>{it.icon}</span>
                <span className="min-w-0 flex-1"><b className="block text-[14px] leading-tight">{it.name}</b>{it.rarity && <RarityTag r={it.rarity as keyof typeof RARITY} />}<span className="block text-[12px] font-bold leading-snug">{it.desc}</span></span>
                <span className={`absolute -bottom-3 right-2 rotate-[-4deg] border-[3px] border-ink px-2 font-display text-[14px] ${poor && !it.sold ? 'bg-ink/80 text-paper' : 'bg-glove'}`}>{it.sold ? 'ĐÃ MUA' : <>{it.price} <Coin size={13} /></>}</span>
              </button>
            );
          })}
        </div>
        {node.outcome && <p className="mt-4 border-[3px] border-ink bg-glove p-2 text-center font-extrabold">📚 {node.outcome}</p>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t-[4px] border-ink px-4 py-2.5">
        <BuildStrip ups={s.ups} relics={s.relics} size={30} className="max-w-[70%]" />
        <button type="button" className="btn text-[18px]" onClick={() => game.leaveNode()}><span>Rời chợ →</span></button>
      </footer>
    </div>
  );
}

function Event({ s, game }: { s: Hud; game: Game }) {
  const node = s.node!, ev = node.event!;
  return (
    <div className="panel relative flex max-h-full w-full max-w-[640px] flex-col" style={{ animation: 'rise .25s both' }}>
      <header className="flex items-center justify-between gap-3 border-b-[4px] border-ink bg-[#c9e7ff] px-4 py-2">
        <h2 className="font-display text-[clamp(18px,3.2vh,28px)] leading-tight">❓ {ev.title}</h2>
        <Wallet s={s} />
      </header>
      <div className="scroll-y min-h-0 p-4">
        <div className="flex items-start gap-3">
          <div className="halftone grid size-24 shrink-0 place-items-center rounded-full border-[4px] border-ink bg-glove text-[52px]" style={{ animation: 'bob 2s infinite' }}>{ev.face}</div>
          <div className="relative flex-1 rounded-[18px] rounded-tl-[4px] border-[3px] border-ink bg-paper px-4 py-3">
            <b className="text-[12px] uppercase text-pen">{ev.who}</b>
            <p className="hand text-[22px] leading-tight">{ev.text}</p>
          </div>
        </div>
        {node.outcome ? (
          <div className="mt-4" style={{ animation: 'pop .25s both' }}>
            <p className="border-[3px] border-ink bg-glove p-3 text-[16px] font-extrabold leading-snug shadow-[4px_4px_0_#0d0a14]">{node.outcome}</p>
            <div className="mt-3 text-right"><button type="button" className="btn text-[18px]" onClick={() => game.leaveNode()} autoFocus><span>Tiếp tục →</span></button></div>
          </div>
        ) : (
          <div className="mt-4 grid gap-2.5">
            {ev.choices.map((c, i) => (
              <button key={c.label} type="button" disabled={!!c.cost && s.coins < c.cost} onClick={() => game.chooseEvent(i)} className="btn-sm flex items-center justify-between gap-3 py-2.5 text-left">
                <span className="text-[15px]">{c.label}</span><span className="shrink-0 text-right text-[11px] opacity-70">{c.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Rest({ s, game }: { s: Hud; game: Game }) {
  const node = s.node!;
  const [train, setTrain] = useState(false);
  const can = Object.keys(s.ups).filter((id) => UP[id] && s.ups[id] < UP[id].max);
  return (
    <div className="panel flex max-h-full w-full max-w-[620px] flex-col" style={{ animation: 'rise .25s both' }}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-[4px] border-ink bg-[#cfeccf] px-4 py-2">
        <h2 className="font-display text-[clamp(20px,3.6vh,30px)]">😴 NGỦ TRƯA</h2><Wallet s={s} />
      </header>
      <div className="scroll-y min-h-0 p-4">
        {node.outcome ? (
          <div style={{ animation: 'pop .25s both' }}>
            <p className="border-[3px] border-ink bg-glove p-3 text-[16px] font-extrabold">{node.outcome}</p>
            <div className="mt-3 text-right"><button type="button" className="btn text-[18px]" onClick={() => game.leaveNode()} autoFocus><span>Dậy thôi →</span></button></div>
          </div>
        ) : train ? (
          <>
            <p className="mb-2 font-extrabold">Luyện Bản Năng nào lên 1 cấp?</p>
            <div className="grid gap-2">{can.map((id) => <button key={id} type="button" className="btn-sm flex items-center gap-3 text-left" onClick={() => game.rest('train', id)}><UpTile id={id} lv={s.ups[id]} tip="none" /><span className="min-w-0"><b>{UP[id].name}</b> Lv{s.ups[id]} → {s.ups[id] + 1}<span className="block text-[12px] font-medium">{UP[id].desc(s.ups[id] + 1)}</span></span></button>)}</div>
            <button type="button" className="btn-sm mt-3" onClick={() => setTrain(false)}>← Thôi</button>
          </>
        ) : (
          <div className="grid gap-3">
            <p className="hand text-[22px] leading-tight">Quạt máy quay vù vù, ve kêu ngoài ban công. Mí mắt nặng trĩu...</p>
            <button type="button" className="btn-sm flex items-center gap-3 py-3 text-left" onClick={() => game.rest('sleep')}><span className="text-[30px]">🛏️</span><span><b className="block text-[16px]">Ngủ một giấc</b><span className="text-[12px] opacity-70">Hồi 50% máu (tối thiểu 3)</span></span></button>
            <button type="button" className="btn-sm flex items-center gap-3 py-3 text-left" disabled={!can.length} onClick={() => setTrain(true)}><span className="text-[30px]">🥋</span><span><b className="block text-[16px]">Luyện công trên chiếu</b><span className="text-[12px] opacity-70">Nâng cấp một Bản Năng</span></span></button>
            <button type="button" className="btn-sm flex items-center gap-3 py-3 text-left" onClick={() => game.rest('piggy')}><span className="text-[30px]">🐷</span><span><b className="block text-[16px]">Đập heo đất</b><span className="text-[12px] opacity-70">+70 tới 100 xu</span></span></button>
          </div>
        )}
      </div>
    </div>
  );
}

export function NodeScreen({ s, game }: { s: Hud; game: Game }) {
  return (
    <section className="modal-wrap !bg-ink/55">
      {s.node?.kind === 'shop' ? <Shop s={s} game={game} /> : s.node?.kind === 'event' ? <Event s={s} game={game} /> : <Rest s={s} game={game} />}
    </section>
  );
}
