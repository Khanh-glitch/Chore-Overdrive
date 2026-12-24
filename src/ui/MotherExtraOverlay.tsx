import familyUrl from '@/assets/family.jpg';
import type { Game, Hud } from '../game/game';
import { jobLabel } from '../game/mother-extra';
export function MotherExtraOverlay({game,s}:{game:Game;s:Hud}){
  const call=s.motherCall,j=s.sideJob;
  return <>
    {s.phase==='play' && j && <aside aria-live="polite" className="pointer-events-none absolute right-[clamp(12px,3vw,40px)] top-[clamp(150px,24vh,260px)] z-10 w-[min(260px,43vw)] border-[3px] border-ink bg-paper px-3 py-2 text-ink shadow-[4px_4px_0_#0d0a14]">
      <h3 className="font-display text-[clamp(13px,2.2vh,20px)] leading-tight text-alarm">VIỆC MẸ GIAO</h3>
      {j.state==='live' ? <><p className="my-1 text-[clamp(12px,1.8vh,15px)] font-extrabold leading-tight">{jobLabel(j)}</p><div className="flex justify-between text-xs font-extrabold"><span>{j.p}/{j.n}</span><span>{Math.ceil(j.left)}s</span></div>
      <div className="mt-1 h-2 overflow-hidden border border-ink bg-ink/20"><div className="h-full bg-glove" style={{width:j.p/j.n*100+'%'}}/></div><p className="mt-1 text-[12px] font-bold">+{j.reward} xu · +4 giây</p></> : <p className="font-display text-sm leading-tight">{j.state==='won'?'XONG! +'+j.reward+' xu · +4 giây':'HẾT GIỜ! Không sao, dọn tiếp!'}</p>}
    </aside>}
    {s.phase==='call'&&call&& !s.paused && <section aria-label="Mẹ gọi" className="absolute inset-0 z-30 grid place-items-center bg-ink/25 px-3 py-3">
      <div className="w-full max-w-[420px] max-h-[90dvh] overflow-auto border-[5px] border-ink bg-paper px-4 py-3 text-ink shadow-[8px_8px_0_#0d0a14]">
        <header className="flex items-center gap-3 border-b-[3px] border-ink pb-3">
          <span role="img" aria-label="Mẹ" className="size-[66px] shrink-0 rounded-full border-4 border-ink bg-glove" style={{backgroundImage:'url('+familyUrl+')',backgroundSize:'270%',backgroundPosition:'20% 21%',animation:call.ringing?'buzz .12s 7':undefined}}/>
          <div><div className="text-xs font-extrabold uppercase tracking-widest text-ink/70">Cuộc gọi đến</div><h2 className="font-display text-[30px] leading-none text-alarm">MẸ GỌI!</h2></div>
          {call.outcome===null&&<span className="ml-auto font-display text-xl text-alarm">{Math.ceil(call.left)}s</span>}
        </header>
        {call.outcome===null?<><p className="my-3 text-xl font-extrabold">{call.ringing?'Reng! Reng!…':call.q}</p>
          <div className="mb-2 h-2 border-2 border-ink bg-ink/15"><div className="h-full bg-alarm" style={{width:100*call.left/7+'%'}}/></div>
          <div className="grid gap-2">{call.options.map((o,i)=><button key={i} type="button" disabled={call.ringing} onClick={()=>game.motherExtra.answer(i)} className="flex w-full items-center gap-3 border-[3px] border-ink bg-paper px-3 py-2 text-left font-extrabold shadow-[2px_2px_0_#0d0a14] hover:bg-glove focus-visible:bg-glove disabled:opacity-50"><span className="grid size-7 shrink-0 place-items-center bg-ink font-display text-sm text-paper">{i+1}</span><span>{o}</span></button>)}</div>
          <p className="mt-3 text-xs font-bold">Chọn 1 / 2 / 3 hoặc chạm vào câu trả lời. Hết giờ là toi!</p>
        </>:<div className="py-5 text-center"><div className="font-display text-lg text-alarm">{call.reply}</div><div className="mt-3 border-y-[3px] border-ink bg-glove p-3 font-display text-xl">{call.change}</div></div>}
      </div>
    </section>}
  </>;
}
