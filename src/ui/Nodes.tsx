import vendor from '@/assets/cosau.jpg';import shopArt from '@/assets/taphoa.jpg';
import {useBZoom} from './DonorLive';
import {THEMES,roomFor} from '../fusion/catalog';
import { DAY_NAMES } from '../game/data/lines';
import { NODE_INFO } from '../game/rogue/run';
import { useState } from 'react';
import { RARITY, UP } from '../game/data/upgrades';
import type { Game, Hud } from '../game/game';
import { Coin, Hearts, RarityTag, UpTile, sw } from './kit';
import { Butt } from './BDonorArt';

const Wallet = ({ s }: { s: Hud }) => <div className="flex flex-wrap items-center gap-2"><span className="chip"><Coin /> <span className="tabular-nums">{s.coins}</span></span><Hearts hp={s.hp} max={s.hpMax} size={18} /></div>;

function Shop({s,game}:{s:Hud;game:Game}){
 const z=useBZoom(),[stockPage,setStockPage]=useState(0);
 const node=s.node!,stock=node.shop!,pageCount=Math.max(1,Math.ceil(stock.length/4)),page=Math.min(stockPage,pageCount-1),journal=s.run?.journal??[], route=s.run?.map.flat().find(x=>x.id===s.run?.at),D=[...journal].reverse().find(j=>j.day<(route?route.row+1:s.day+1)&&j.pass!==undefined),next=route?.next.map(id=>s.run?.map.flat().find(x=>x.id===id)).filter(x=>!!x)??[];
 return <div data-donor-shop="zip2" className="mx-auto flex min-h-full w-full items-center justify-center gap-[clamp(18px,3vw,46px)] p-[clamp(14px,2.600vw,34px)] max-lg:flex-col max-lg:items-stretch">
   <div className="uiz relative w-[330px] shrink-0 -rotate-[1.600deg] max-lg:w-full max-lg:max-w-[460px] max-lg:self-center" style={{zoom:z,animation:'sheet .34s cubic-bezier(.2,.9,.3,1.150) both'}}>
    <div className="oly border-[4px] border-ink px-5 pb-5 pt-4 text-ink shadow-[8px_8px_0_#0d0a14]"><div className="border-l-[3px] border-pen/60 pl-4"><div className="text-[12.500px] font-extrabold">Sổ liên lạc gia đình {D?'· '+DAY_NAMES[D.day-1]:''}</div>
      <h2 className={`mt-0.5 font-display text-[clamp(30px,5.600vh,48px)] leading-[1.060] ${D?.pass===false?'text-pen':''}`}>{D?D.pass?'QUA NGÀY':'ĂN DÉP':'ĐI CHỢ'}</h2>
      <p className="font-hand text-[clamp(20px,3vh,25px)] leading-[1.120] text-pen">{D?D.pass?'Mẹ vừa kiểm tra xong':'Mẹ chưa hài lòng':'Cô Sáu ghé ngang rồi!'}</p>
      {D&&<dl className="mt-2.5 space-y-[2px] text-[14px]"><div className="flex justify-between"><dt>Độ sạch</dt><dd className="font-extrabold">{D.pct??'—'}%</dd></div><div className="flex justify-between"><dt>Việc</dt><dd>{NODE_INFO[D.kind].name}</dd></div></dl>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/25 pt-2" data-donor-shop-wallet="zip2"><span className="flex flex-wrap gap-0.5" role="meter" aria-label={`Máu ${s.hp} trên ${s.hpMax}`} aria-valuenow={s.hp} aria-valuemin={0} aria-valuemax={s.hpMax}>{Array.from({length:Math.max(s.hpMax,s.hp)},(_,i)=><Butt key={i} ok={i<s.hp} className="w-8"/>)}</span><span className="flex items-center gap-1.5 font-display text-[26px]"><Coin size={24}/>{s.coins}</span></div>
    </div></div>
    {D&&<div className="absolute -right-4 -top-4 grid size-[92px] place-items-center rounded-full border-[5px] border-pen bg-paper/40 text-center font-display leading-none text-pen" style={{animation:'stamp .3s .35s cubic-bezier(.3,1.300,.5,1) both',fontSize:D.pass?23:18}}>{D.pass?'ĐẠT':'TRƯỢT'}</div>}
   </div>
   <div className="uiz min-w-0 max-w-[860px] flex-1" style={{zoom:z}}>
    <div className="flex items-end gap-4"><span className="size-[clamp(104px,21vh,176px)] shrink-0 border-[4px] border-ink shadow-[6px_6px_0_#0d0a14]" style={{backgroundImage:`url(${vendor})`,backgroundSize:'132%',backgroundPosition:'52% 8%'}} role="img" aria-label="Cô Sáu"/><div className="min-w-0"><h1 className="font-display inked leading-none text-[clamp(24px,4.900vh,46px)]" style={sw(9)}>Tạp hóa cô Sáu</h1><p key={node.quip} className="relative mt-3 w-fit rounded-[16px] rounded-bl-[4px] border-[3px] border-ink bg-paper px-4 py-2.5 text-[15.500px] font-extrabold leading-snug text-ink" style={{animation:'pop .16s both'}}>{node.quip}</p></div></div>
    {next.length>0&&<div className="mt-[2.200vh] flex flex-wrap items-center gap-x-5 gap-y-1 border-[3px] border-ink bg-ink/80 px-4 py-2.5 text-[14px] font-extrabold text-paper"><span className="font-display text-[17px] font-normal text-glove">Đường đi tiếp</span>{next.map(n=><span key={n!.id}>{NODE_INFO[n!.kind].icon} {NODE_INFO[n!.kind].name}{n!.boss?' · '+({golem:'Chồng Bát Đĩa',washer:'Máy Giặt',queen:'Gián Chúa',cooker:'Nồi Cơm Thiu'}[n!.boss]):n!.kind==='clean'&&s.run?' · '+THEMES[roomFor(n!,s.run)].name:''}</span>)}</div>}
    <div className="mt-4 grid grid-cols-4 gap-3 max-xl:grid-cols-2" data-donor-stock="zip2">{stock.slice(page*4,page*4+4).map((g,i)=>{const poor=s.coins<g.price;return <button key={g.key} type="button" disabled={g.sold} onClick={()=>game.buyShop(g.key)} className={`relative flex min-w-0 flex-col border-[4px] border-ink bg-paper p-3 text-left text-ink shadow-[5px_5px_0_#0d0a14] transition-transform enabled:hover:-translate-y-1.5 disabled:opacity-55 ${poor&&!g.sold?'bg-[#ddd3c2]':''}`} style={{rotate:`${[-.8,.7,-.5,.9][i%4]}deg`,animation:`deal .26s ${i*.05}s backwards`}}>
      <span className="flex items-start justify-between gap-2"><span className="grid size-7 place-items-center border-2 border-ink bg-paper text-[16px] leading-none">{g.icon}</span><span className={`-mr-5 -mt-5 rotate-6 border-[3px] border-ink px-2 py-0.5 font-display text-[18px] ${poor?'bg-paper text-pen':'bg-glove'}`}>{g.price} <Coin size={13}/></span></span>
      <b className="mt-2 font-display text-[18px] font-normal leading-tight">{g.name}</b>{g.rarity&&<RarityTag r={g.rarity as keyof typeof RARITY}/>}<span className="mt-1 text-[13px] leading-snug">{g.desc}</span>
      {g.sold&&<span className="absolute inset-0 grid place-items-center"><b className="-rotate-12 border-[4px] border-pen bg-paper/70 px-3 py-1 font-display text-[22px] font-normal text-pen" style={{animation:'pop .2s both'}}>ĐÃ BÁN</b></span>}</button>})}</div>
    {pageCount>1&&<div className="mt-3 flex items-center justify-center gap-3 text-[12px] font-extrabold text-paper" aria-label="Trang hàng"><button type="button" className="btn btn-alt !px-3 !py-1 disabled:opacity-40" disabled={page===0} onClick={()=>setStockPage(page-1)}><span>←</span></button><span className="inked" style={sw(4)}>Hàng {page*4+1}–{Math.min(stock.length,page*4+4)} / {stock.length}</span><button type="button" className="btn btn-alt !px-3 !py-1 disabled:opacity-40" disabled={page===pageCount-1} onClick={()=>setStockPage(page+1)}><span>→</span></button></div>}
    {node.outcome&&<p className="mt-3 border-[3px] border-ink bg-glove p-2 text-ink font-extrabold">{node.outcome}</p>}
    <div className="mt-[3vh] flex flex-wrap items-center gap-5"><button type="button" className="btn text-[clamp(18px,3vh,26px)]" onClick={()=>game.leaveNode()}><span>Quay lại lịch tuần</span></button><button type="button" className="btn btn-alt text-[clamp(14px,2.200vh,19px)] disabled:opacity-40" disabled={game.bargainUsed} onClick={()=>game.shopDeal(false)}><span>{game.bargainUsed?'Đã trả giá':'Trả giá −15%'}</span></button><button type="button" className="btn btn-alt text-[clamp(14px,2.200vh,19px)]" disabled={game.restocks>=2||s.coins<8+game.restocks*6} onClick={()=>{game.shopDeal(true);setStockPage(0)}}><span>{game.restocks>=2?'Hết chuyến hàng':'Nhập hàng • '+(8+game.restocks*6)+' xu'}</span></button></div>
   </div>
 </div>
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
    <section className={s.node?.kind==="shop"?"absolute inset-0 z-40 overflow-y-auto bg-ink comic-shop-room":"modal-wrap !bg-ink/55"} style={s.node?.kind==="shop"?{backgroundImage:"linear-gradient(90deg,rgba(13,10,20,.74),rgba(13,10,20,.34) 60%,rgba(13,10,20,.6)),url("+shopArt+")"}:undefined}>
      {s.node?.kind === 'shop' ? <Shop s={s} game={game} /> : s.node?.kind === 'event' ? <Event s={s} game={game} /> : <Rest s={s} game={game} />}
    </section>
  );
}
