import { CALLS, CALL_END } from '../game/mother-extra';
import { useHud } from '../game/store';
import { useGame, useT } from './kit';
export function CallView() {
  const state=useHud(s=>s.call),outcome=useHud(s=>s.callOutcome),lang=useHud(s=>s.lang),g=useGame(),t=useT();
  if(!state)return null;const call=CALLS[state.i],l=lang==='vi'?0:1;
  return <div role="dialog" aria-label={t('Cuộc gọi của Mẹ','Incoming call from Mum')} className="absolute bottom-[11vh] right-2 z-30 w-[min(92vw,23rem)] rounded-2xl border-[3px] border-ink bg-[#21152c]/95 p-3 text-paper shadow-[5px_5px_0_var(--color-ink)] sm:right-[6vw] sm:p-4">
    <div className="flex justify-between gap-2"><b className="font-display text-sun">☎ {t('MẸ GỌI','MUM IS CALLING')}</b><button type="button" className="rounded border border-paper/45 px-2 py-1 text-xs" onClick={()=>g?.answerCall(-1,true)}>{t('Bỏ qua','Skip')}</button></div>
    <p className="mb-2 mt-1 text-sm font-bold">{call.q[l]}</p>
    {state.picked<0?<><div className="mb-2 h-1 overflow-hidden rounded bg-paper/15"><div className="h-full bg-sun" style={{width:((100*state.left)/7)+'%'}} /></div>
     <div className="grid gap-1">{state.order.map((x,i)=><button key={x} onClick={()=>g?.answerCall(i)} className="min-h-12 rounded-lg border border-paper/20 bg-paper/10 px-3 text-left text-sm font-bold hover:bg-paper/25"><span className="mr-2 text-sun">{i+1}.</span>{call.o[x][0][l]}</button>)}</div></>:
     <div aria-live="polite" className="rounded-lg border border-paper/30 bg-paper/10 p-2 font-bold">{outcome===null?'':CALL_END[outcome][l]}</div>}
  </div>;
}
