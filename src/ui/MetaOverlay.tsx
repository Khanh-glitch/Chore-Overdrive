import { useState } from 'react';
import type { Game,Hud } from '../game/game';
import { PERKS } from '../game/meta';
import { Key } from './Hud';

export function ModeMenu({game}:{s:Hud;game:Game}){
 const [perks,open]=useState(false); const v=game.meta.view();
 return <div className="mt-4 flex flex-wrap gap-2 text-[14px] font-extrabold">
   <button type="button" className="border-[3px] border-ink bg-paper text-ink px-3 py-2 shadow-[3px_3px_0_#0d0a14]" onClick={()=>game.startRun('endless')}>Chủ nhật vô tận</button>
   <button type="button" className="border-[3px] border-ink bg-glove text-ink px-3 py-2 shadow-[3px_3px_0_#0d0a14]" onClick={()=>game.startRun('daily')}>Thử thách hôm nay</button>
   <button type="button" className="border-[3px] border-ink bg-paper text-ink px-3 py-2 shadow-[3px_3px_0_#0d0a14]" onClick={()=>open(!perks)}>Sổ tiết kiệm · {v.bank} xu</button>
   {perks&&<section className="absolute z-40 inset-3 sm:inset-[9%] bg-paper text-ink border-[5px] border-ink shadow-[8px_8px_0_#0d0a14] overflow-auto p-5">
    <div className="flex justify-between items-center mb-3"><h2 className="font-display text-2xl">Sổ tiết kiệm · {v.bank} xu</h2><button className="btn btn-alt" onClick={()=>open(false)}>Đóng</button></div>
    <p className="mb-3">Ngày cao nhất: {v.bestDay} · Chỉ áp dụng trong Vô tận, Daily vẫn công bằng.</p>
    <div className="grid gap-2 sm:grid-cols-2">{PERKS.map(p=>{const lv=v.perks[p.id],cost=p.cost[lv];return <button key={p.id} className="border-[3px] border-ink bg-paper p-3 text-left disabled:opacity-50" disabled={cost===undefined||v.bank<cost} onClick={()=>game.buyPerk(p.id)}><b>{p.name} · {lv}/{p.cost.length}</b><p>{p.desc}</p><span>{cost??'Đã tối đa'} {cost===undefined?'':'xu'}</span></button>})}
    <button className="border-[3px] border-ink bg-glove p-3 text-left disabled:opacity-60" disabled={v.ownedPan||v.bank<700} onClick={()=>game.unlockPan()}>🍳 Chảo Chống Dính vĩnh viễn · {v.ownedPan?'Đã có':'700 xu'}</button></div>
   </section>}
 </div>;
}
export function MetaOverlay({s,game}:{s:Hud;game:Game}){
 const play=s.phase==='play'||s.phase==='pick';
 return <>
  {play&&s.mode!=='classic'&&<div className="pointer-events-none absolute left-[clamp(12px,2.4vw,34px)] top-[clamp(34px,9vh,86px)] z-10 text-ink bg-paper border-[3px] border-ink px-2 py-1 text-[12px] sm:text-[14px] font-extrabold shadow-[3px_3px_0_#0d0a14]"><b>Ngày {s.day}</b> · {s.coins} xu · {s.strikes}/3 lần Mẹ đếm{ s.weapon==='pan'?' · 🍳':''}</div>}
  {play&&s.boss&&<aside className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[clamp(90px,15vh,150px)] z-10 w-[min(250px,45vw)] text-center bg-ink border-2 border-paper text-paper px-2 py-1"><b>{s.boss.name}</b><div className="h-2.5 border border-paper/70 bg-alarm/25"><div className="h-full bg-alarm" style={{width:Math.min(100,s.boss.hp/s.boss.max*100)+'%'}}/></div></aside>}
  {s.phase==='play'&&s.special>0&&<aside className="absolute z-10 bottom-[clamp(128px,21vh,194px)] left-[clamp(14px,2.4vw,34px)] max-sm:bottom-auto max-sm:top-[200px] bg-paper text-ink border-[3px] border-ink shadow-[3px_3px_0_#0d0a14] p-2 font-extrabold text-xs"><div className="font-display text-alarm">1 LƯỢT ĐẶC BIỆT</div><div className="flex gap-2 mt-1"><button className="px-1 border-2 border-ink bg-glove" onClick={()=>game.fireSpecial(4)}><Key>4</Key> Vũ Trụ</button><button className="px-1 border-2 border-ink bg-glove" onClick={()=>game.fireSpecial(5)}><Key>5</Key> Vạn Dép</button></div></aside>}
  {s.phase==='pick'&&s.mode!=='classic'&&s.rerolls>0&&<button className="absolute z-20 right-4 bottom-5 border-[3px] border-ink bg-glove text-ink px-3 py-2 font-extrabold" onClick={()=>game.rerollPick()}>Đổi thẻ ({s.rerolls})</button>}
  {s.phase==='shop'&&s.report&&<section aria-label="Chợ sau giờ dọn" className="absolute inset-0 z-30 grid place-items-center bg-ink/65 p-3">
    <div className="w-full max-w-[720px] max-h-[92dvh] overflow-auto oly border-[4px] border-ink shadow-[8px_8px_0_#0d0a14] text-ink p-5">
    <h2 className="font-display text-[clamp(28px,4.8vh,50px)]">{s.report.pass?'NGOAN!':'MẸ ĐẾM!'} · NGÀY {s.report.day}</h2>
    <p className="font-extrabold">{s.report.pct}% sạch / {s.report.goal}% · +{s.report.earned} xu · hiện có {s.coins} xu · {s.strikes}/3 lần Mẹ đếm</p>
    <div className="my-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {game.shopItems().map(it=><button key={it.id} type="button" disabled={it.bought||s.coins<it.cost} className="border-[3px] border-ink px-3 py-2 text-left text-ink bg-paper hover:bg-glove disabled:opacity-50 font-bold" onClick={()=>game.buyShop(it.id)}><span className="font-display">{it.icon} {it.name}</span><p className="text-[12px] leading-snug">{it.desc}</p><span className="text-alarm">{it.bought?'Đã mua':it.cost+' xu'}</span></button>)}
    </div>
    <button className="btn" onClick={()=>game.nextDay()}>{s.report.pass?'Ngày tiếp theo':'Thử lại ngày này'}</button>
    </div></section>}
 </>;
}
