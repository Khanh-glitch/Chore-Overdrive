import {EVOS} from '../fusion/evolutions';
import {Notebook,StatsBars,HatRow} from './Fusion';
import {MomBadge} from './DonorMom';
import {PigMark} from './ComicArt';
import { useState,useEffect,type ReactNode } from 'react';
import {TicketGlyph} from './FusionTicketGlyph';
import {useBZoom} from './DonorLive';
import {baseStats} from '../game/rogue/stats';
import { ACHIEVEMENTS } from '../game/data/achievements';
import { CHARS, HEAT, PERKS, WEAPONS, type Unlock } from '../game/data/loadout';
import { MODS } from '../game/data/modifiers';
import { RELICS } from '../game/data/relics';
import { DUOS, ELEM, UP, UPGRADES } from '../game/data/upgrades';
import type { Game, Hud } from '../game/game';
import { isUnlocked } from '../game/rogue/save';
import { Coin, Key, Modal, Portrait, RarityTag, sw } from './kit';

export type Panel = 'setup' | 'wardrobe' | 'perks' | 'ach' | 'codex' | 'help' | 'settings';

const unlockText = (u: Unlock) => (u.kind === 'xu' ? `${u.cost} xu` : u.kind === 'ach' ? `🔒 ${u.hint}` : '');

export function Settings({ s, game, inked }: { s: Hud; game: Game; inked?: boolean }) {
  const t = inked ? 'inked' : '';
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] font-extrabold">
      <label className="inline-flex items-center gap-3"><span className={t} style={sw(4)}>Âm thanh</span><input type="range" className="vol" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => game.setVolume(Number(e.target.value))} /></label>
      <label className="inline-flex items-center gap-3"><span className={t} style={sw(4)}>Nhạc nền</span><input type="range" className="vol" min={0} max={1} step={0.05} value={s.music} onChange={(e) => game.setMusic(Number(e.target.value))} /></label>
      <button type="button" role="switch" aria-checked={!!s.liveOn} className="switch" onClick={()=>game.setLive(!s.liveOn)}><i/><span>Hàng xóm xem live (hư cấu)</span></button>
      <button type="button" role="switch" aria-checked={s.reduce} className="switch" onClick={() => game.setReduce(!s.reduce)}><i /><span className={t} style={sw(4)}>Giảm chớp sáng</span></button>
      {game.voice.available && <button type="button" role="switch" aria-checked={s.voiceOn} className="switch" onClick={() => game.setVoice(!s.voiceOn)}><i /><span className={t} style={sw(4)}>Giọng Mẹ đọc thoại</span></button>}
      <button type="button" role="switch" aria-checked={s.shakeOn} className="switch" onClick={() => game.setShake(!s.shakeOn)}><i /><span className={t} style={sw(4)}>Rung màn hình</span></button>
      <button type="button" role="switch" aria-checked={s.mono} className="switch" onClick={() => game.setMono(!s.mono)}><i /><span className={t} style={sw(4)}>Truyện tranh đen trắng</span></button>
    </div>
  );
}

/** ZIP1's native left-stage gear screen, not the Main centered modal. */
function SetupLoadout({s,game,onStart,close}:{s:Hud;game:Game;onStart:()=>void;close:()=>void}){
 const v=s.save;
 useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();close()}};window.addEventListener('keydown',f,true);return()=>window.removeEventListener('keydown',f,true)},[close]);
 function choose(k:'char'|'weapon',id:string,owned:boolean){if(owned)game.chooseLoadout(k==='char'?id:v.char,k==='weapon'?id:v.weapon,v.heat);else game.buyUnlock(k,id)}
 return <section className="absolute inset-0 z-20 overflow-hidden bg-[linear-gradient(90deg,rgb(13_10_20/.88)_0_46%,rgb(13_10_20/.2)_72%)] px-[clamp(14px,3vw,46px)] py-[clamp(12px,2.6vh,30px)] max-lg:bg-ink/80" data-donor-setup="zip1" aria-label="Chuẩn bị Tuần Lễ Sinh Tồn" role="dialog" aria-modal="true" style={{touchAction:'pan-y'}}>
  <div className="max-w-[660px] h-full max-lg:mx-auto flex flex-col"><div className="min-h-0 overflow-y-auto grow pr-1 pb-2" data-donor-setup-scroll="zip1">
   <div className="flex items-center justify-between gap-3"><h2 className="font-display inked text-[clamp(24px,4.8vh,42px)] leading-none" style={sw(10)}>Chọn đồ nghề</h2><span className="flex items-center gap-2"><span className="w-10"><PigMark/></span><span className="font-display inked text-[24px] text-glove tabular-nums" style={sw(6)}>{v.bank} xu</span></span></div>
   <div className="mt-[1.8vh] grid grid-cols-2 gap-3 max-sm:grid-cols-1">
    {WEAPONS.map(w=>{const open=isUnlocked(v,'weapon',w.id,w.unlock),on=v.weapon===w.id;return <article key={w.id} data-donor-setup-tool="zip1" className={`relative flex flex-col border-[4px] border-ink p-3 text-ink shadow-[5px_5px_0_#0d0a14] ${on?'bg-glove':'bg-paper'}`}>
      <b className="font-display text-[19px] font-normal leading-tight">{w.name}</b><p className="mt-0.5 text-[12.5px] leading-snug text-ink/80">{w.desc}</p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-1.5"><StatsBars id={w.id}/><button type="button" className={`mini ${!open&&w.unlock.kind==='xu'&&v.bank>=w.unlock.cost?'mini-hot':''}`} disabled={on||(!open&&(w.unlock.kind==='ach'||w.unlock.kind==='xu'&&v.bank<w.unlock.cost))} onClick={()=>choose('weapon',w.id,open)}>{on?'Đang cầm':open?'Cầm':w.unlock.kind==='xu'?'Mua '+w.unlock.cost+' xu':w.unlock.kind==='ach'?w.unlock.hint:'Cầm'}</button></div>
    </article>})}
   </div>
   <h3 className="font-display inked mt-[2.4vh] text-[clamp(18px,3.2vh,27px)] leading-none" style={sw(7)}>Ai ở nhà dọn?</h3>
   <div className="mt-2.5 grid grid-cols-2 gap-2 max-sm:grid-cols-1">
    {CHARS.map(c=>{const open=isUnlocked(v,'char',c.id,c.unlock),on=v.char===c.id;return <button key={c.id} type="button" aria-pressed={on} disabled={!open&&(c.unlock.kind==='ach'||c.unlock.kind==='xu'&&v.bank<c.unlock.cost)} onClick={()=>choose('char',c.id,open)} className={`flex items-center gap-2.5 border-[3px] border-ink px-2 py-1.5 text-left text-ink ${on?'bg-glove':open?'bg-paper hover:bg-white':'bg-paper/65'}`}><Portrait id={c.id} size={44}/><span className="flex-1 min-w-0"><b className="block text-[14.5px] font-extrabold leading-tight">{c.name} · ❤{c.hp}</b><span className="block text-[12.5px] leading-snug">{open?c.desc:unlockText(c.unlock)}</span></span></button>})}
   </div>
   <h3 className="font-display inked mt-[2.4vh] text-[clamp(18px,3.2vh,27px)] leading-none" style={sw(7)}>Mẹ nào về hôm nay?</h3>
   <div className="mt-2.5 grid grid-cols-2 gap-2 max-sm:grid-cols-1">
    {HEAT.map((h,i)=>{const open=i<=v.heatMax,on=v.heat===i;return <button key={i} type="button" aria-pressed={on} disabled={!open} onClick={()=>game.chooseLoadout(v.char,v.weapon,i)} className={`flex items-center gap-2.5 border-[3px] border-ink px-2 py-1.5 text-left text-ink ${on?'bg-glove':open?'bg-paper hover:bg-white':'bg-paper/45'}`}><MomBadge mood={Math.max(-1,.9-i*.28)} className="size-11"/><span className="flex-1"><b className="block text-[14.5px] font-extrabold leading-tight">{h.name}</b><span className="block text-[12.5px] leading-snug">{open?h.desc:'Thắng Mẹ để mở độ khó cao hơn'}</span></span></button>})}
   </div>
   </div><div className="mt-3 shrink-0 flex items-center flex-wrap gap-4 pb-2 donor-a-setup-actions"><button type="button" className="btn text-[clamp(18px,2.9vh,26px)]" onClick={onStart}><span>Xuất phát!</span></button><button type="button" className="btn btn-alt text-[clamp(15px,2.3vh,20px)]" onClick={close}><span>Quay lại</span></button></div>
  </div>
 </section>
}

function Loadout({ s, game, onStart }: { s: Hud; game: Game; onStart?: () => void }) {
  const save = s.save;
  return (
    <div className="space-y-4 comic-loadout">
      <section>
        <h3 className="font-display mb-2 text-[18px]">1 · Ai ở nhà dọn?</h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {CHARS.map((c) => {
            const open = isUnlocked(save, 'char', c.id, c.unlock), on = save.char === c.id;
            return (
              <button key={c.id} type="button" onClick={() => (open ? game.chooseLoadout(c.id, save.weapon, save.heat) : game.buyUnlock('char', c.id))} className={`comic-character card-hover relative flex items-start gap-2.5 border-[4px] border-ink p-2.5 text-left shadow-[4px_4px_0_#0d0a14] ${on ? 'bg-glove' : 'bg-paper'} ${open ? '' : 'saturate-[.25]'}`} aria-pressed={on}>
                <Portrait id={c.id} size={72}/>
                <span className="min-w-0"><b className="font-display block text-[15px] leading-tight">{c.name}</b><span className="block text-[11px] font-extrabold uppercase opacity-70">{c.title} · ❤{c.hp}</span><span className="block text-[12px] font-bold leading-snug">{c.desc}</span>{!open && <span className="mt-1 inline-block bg-ink px-1.5 text-[11px] font-extrabold text-paper">{unlockText(c.unlock)}</span>}</span>
                {on && <span className="absolute -right-2 -top-3 rotate-12 text-[22px]">📌</span>}
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <h3 className="font-display mb-2 text-[18px]">2 · Vũ khí dọn dẹp</h3>
        <div className={onStart?"grid grid-cols-2 gap-2 md:grid-cols-3":"space-y-2"}>
          {WEAPONS.map((w) => {
            const open = isUnlocked(save, 'weapon', w.id, w.unlock), on = save.weapon === w.id;
            if(!onStart){const q=baseStats();w.apply?.(q);const bars:[string,number][]=[['Nhanh',q.attackSpeed/1.5],['Rộng',q.range/1.5],['Đau',q.damage/2],['Lau',q.scrub/2]];return <article key={w.id} data-donor-gear-row="zip3" className={`flex items-center gap-3 border-[3px] border-ink px-3 py-2 ${on?'bg-[#fff1b8]':'bg-white/85'}`}><span className={`sticker text-[36px] leading-none ${open?'':'grayscale'}`}>{w.icon}</span><div className="min-w-0 flex-1"><b className="font-display block text-[16px] font-normal leading-tight">{w.name}</b><p className="text-[13px] leading-snug">{w.desc}</p><div className="mt-1 flex gap-2.5 text-[10.5px] font-extrabold">{bars.map(([n,k])=><span key={n} className="flex-1" title={n+' ×'+(k*(n==='Nhanh'||n==='Rộng'?1.5:2)).toFixed(2)}>{n}<i className="mt-0.5 block h-[5px] bg-ink/15"><i className="block h-full bg-ink" style={{width:`${Math.min(1,k)*100}%`}}/></i></span>)}</div>{!open&&w.unlock.kind==='ach'&&<span className="text-[10px] font-bold text-pen">{w.unlock.hint}</span>}</div><button type="button" disabled={on||(!open&&(w.unlock.kind==='ach'||(w.unlock.kind==='xu'&&save.bank<w.unlock.cost)))} onClick={()=>open?game.chooseLoadout(save.char,w.id,save.heat):game.buyUnlock('weapon',w.id)} className={`font-display shrink-0 border-[3px] border-ink px-3 py-2 text-[14px] leading-none ${on?'bg-[#8fd3a8]':open?'bg-paper hover:bg-glove':w.unlock.kind==='xu'&&save.bank>=w.unlock.cost?'bg-glove hover:bg-[#ffe162]':'bg-ink/10 text-ink/50'}`}>{on?'Đang dùng':open?'Dùng':w.unlock.kind==='xu'?<>{w.unlock.cost} <Coin size={13}/></>:'🔒'}</button></article>;}
            return (
              <button key={w.id} type="button" onClick={() => (open ? game.chooseLoadout(save.char, w.id, save.heat) : game.buyUnlock('weapon', w.id))} className={`comic-weapon card-hover flex items-center gap-2 border-[3px] border-ink p-2 text-left shadow-[3px_3px_0_#0d0a14] ${on?'bg-glove':'bg-paper'} ${open?'':'saturate-[.25]'}`} aria-pressed={on}>
                <span className="comic-weapon-icon">{w.icon}</span>
                <span className="min-w-0"><b className="block text-[13px] leading-tight">{w.name}</b><span className="block text-[11px] font-bold leading-snug opacity-80">{w.desc}</span><StatsBars id={w.id}/>{!open && <span className="inline-block bg-ink px-1 text-[10px] font-extrabold text-paper">{unlockText(w.unlock)}</span>}</span>
              </button>
            );
          })}
        </div>
      </section>
      {onStart&&<HatRow s={s} game={game}/>}
      {onStart && (
        <section className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-dashed border-ink pt-3">
          <div className="flex items-center gap-3">
            <span className="font-display text-[18px]">4 · Độ khó tính</span>
            <button type="button" className="btn-sm" disabled={save.heat <= 0} onClick={() => game.chooseLoadout(save.char, save.weapon, save.heat - 1)}>−</button>
            <span className="w-10 text-center font-display text-[24px] text-alarm">{save.heat}</span>
            <button type="button" className="btn-sm" disabled={save.heat >= save.heatMax} onClick={() => game.chooseLoadout(save.char, save.weapon, save.heat + 1)}>+</button>
            <span className="max-w-[240px] text-[12px] font-extrabold leading-snug">{HEAT[save.heat].name}: {HEAT.slice(1, save.heat + 1).map((h) => h.desc).join(' ') || HEAT[0].desc}{save.heatMax === 0 && ' Thắng Mẹ để mở độ khó cao hơn.'}</span>
          </div>
          <button type="button" className="btn text-[22px]" onClick={onStart}><span>Xuất phát! 🧹</span></button>
        </section>
      )}
    </div>
  );
}

function Perks({s,game}:{s:Hud;game:Game}){
  return <><h3 className="mt-2 font-display text-[19px]">Thói quen tốt</h3><p className="text-[13px] leading-snug">Áp dụng cho Tuần Lễ Sinh Tồn (Daily giữ công bằng).</p>
    <div data-donor-perks="zip2" className="mt-2 grid grid-cols-4 gap-2.5 max-lg:grid-cols-2">{PERKS.map(p=>{const lv=s.save.perks[p.id]??0,c=p.cost[lv],ok=c!=null&&s.save.bank>=c;return <button key={p.id} type="button" disabled={c==null||!ok} onClick={()=>game.buyPerk(p.id)} className={`border-[3px] border-ink p-2.5 text-left transition-transform enabled:hover:-translate-y-0.5 ${c==null?'bg-glove':ok?'bg-[#dff3e4]':'bg-paper'}`}><b className="font-display block text-[14.500px] font-normal leading-tight">{p.name}</b><span className="mt-1 block text-[12px] leading-snug">{p.desc}</span><span className="mt-1.5 flex items-center justify-between text-[13px] font-extrabold"><span className="flex gap-[3px]">{p.cost.map((_,i)=><i key={i} className="size-[9px] border-2 border-ink" style={{background:i<lv?'#ffd426':'#fff'}}/>)}</span><span className="text-pen">{c==null?'Đủ cấp':<>{c} <Coin size={13}/></>}</span></span></button>})}</div>
  </>
}
function Achievements({s}:{s:Hud}) {
 const earned=new Set(s.save.ach),t=s.save.total;
 const tracked:Record<string,[number,number]>={first:[t.cleaned,100],kill80:[t.kills,80],parry:[t.parries,8],calls:[t.perfectCalls,10],events:[t.events,12],dishes:[t.dishes,200],ults:[t.ults,25],early:[t.early,5],sen:[t.pets,10],daily:[Math.max(0,...Object.values(s.save.daily)),3]};
 return <ul className="mt-5 grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1" data-donor-achievements="zip2">{ACHIEVEMENTS.map(a=>{const ok=earned.has(a.id),v=tracked[a.id];return <li key={a.id} className={`border-[3px] border-ink p-1 ${ok?'bg-[#fff3cf]':'bg-[#e4e0d8] text-ink/55'}`}><div className={`h-full border-2 px-3 py-2 ${ok?'border-pen':'border-ink/25'}`}><b className={`font-display block text-[16px] font-normal leading-tight ${ok?'text-pen':''}`}>{a.name}</b><span className="mt-0.5 block text-[13px] leading-snug">{a.desc}</span>{!ok&&v&&<span className="block text-[11px] font-extrabold">{Math.min(v[1],Math.max(0,v[0]))}/{v[1]}</span>}<span className="mt-1 block text-[12px] font-extrabold">{ok?'Đã nhận':'Thưởng'} {a.reward} xu</span></div></li>})}</ul>
}

const FOES = [
  { icon: '🌑', name: 'Cục Bụi', desc: 'Sinh ra dưới gầm sofa. Cục mad (hồng) sẽ húc bạn.' },
  { icon: '👑', name: 'Vua Bụi', desc: 'Bụi ba tuần lên ngôi. Đánh nhiều nhát, rơi xu.' },
  { icon: '🪳', name: 'Gián', desc: 'Chạy zigzag, bất ngờ bay thẳng vào mặt. Không ai muốn điều này.' },
  { icon: '🦟', name: 'Muỗi', desc: 'Lượn vòng rồi bổ nhào. Vợt điện khắc tinh.' },
  { icon: '🧦', name: 'Vớ Thối', desc: 'Lết từ từ, nhả mây mùi độc hại.' },
  { icon: '🐀', name: 'Chuột Đại Gia', desc: 'Hiếm! Vác bao xu chạy trốn. Bắt kịp trong 12 giây thì trúng lớn.' },
  { icon: '🍽️', name: 'Chồng Bát Đĩa (Trùm)', desc: 'Ném đĩa (quét để phản), nhảy dộng.' },
  { icon: '🌀', name: 'Máy Giặt Nổi Loạn (Trùm)', desc: 'Lao húc và hút bạn vào lồng giặt.' },
  { icon: '👸', name: 'Gián Chúa (Trùm)', desc: 'Bay, đẻ đàn con, bổ nhào.' },
  { icon: '🍚', name: 'Nồi Cơm Thiu Bạo Chúa (Trùm)', desc: 'Bắn chén cơm, phun hơi thiu, nhảy dộng. Ai quên đổ cơm nguội?!' },
  { icon: '👩', name: 'MẸ (Trùm Cuối)', desc: 'Dép bay, gọi tên đầy đủ, mưa dép, quét ngang. Đừng đánh mẹ.' },
];

function RecipeMagnet({id,lv}:{id:string;lv:number}){const u=UP[id],col=ELEM[u.el].col;return <span data-donor-magnet="zip1" className="relative grid size-10 shrink-0 place-items-center border-[3px] border-ink text-paper" style={{background:col}} title={u.name}><span className="grid size-[70%] place-items-center text-white"><TicketGlyph id={id} icon={u.icon}/></span>{u.max>1&&<span className="absolute -bottom-[7px] flex gap-[2px]">{Array.from({length:u.max},(_,k)=><i key={k} className={`size-[7px] rounded-full border-[1.5px] border-ink ${k<lv?'bg-glove':'bg-ink/60'}`}/>)}</span>}</span>}
function Codex({ s }: { s: Hud }) {
  const [tab, set] = useState<'up' | 'relic' | 'duo' | 'foe' | 'mod' | 'log'>('duo');
  const seen = new Set(s.save.seen);
  const tabs = [['duo', 'Tuyệt Phối'], ['up', 'Bản Năng'], ['relic', 'Gia Bảo'], ['foe', 'Quái & Trùm'], ['mod', 'Điều kiện ngày'], ['log', 'Lịch sử']] as const;
  return (
    <>
      <div role="tablist" className="flex flex-wrap gap-2">{tabs.map(([k,n])=><button key={k} type="button" role="tab" aria-selected={tab===k} className={`border-[3px] border-b-0 border-ink px-4 pb-1.5 pt-2 text-[15px] font-extrabold text-ink ${tab===k?'oly':'bg-paper/60 hover:bg-paper'}`} onClick={()=>set(k)}>{n}</button>)}</div>
      <div className={tab==='duo'?'':'oly border-[4px] border-ink p-[clamp(14px,2.4vw,28px)] text-ink shadow-[8px_8px_0_#0d0a14]'}>
      {tab === 'up' && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{UPGRADES.map((u) => { const k = seen.has(u.id); return (
        <div key={u.id} className={`flex gap-2 border-[3px] border-ink p-2 ${k ? 'bg-paper' : 'bg-ink/10'}`}>
          <span className="tile size-10 shrink-0 text-[22px]" style={{ borderBottomColor: ELEM[u.el].col, borderBottomWidth: 5 }}>{k ? u.icon : '?'}</span>
          <span className="min-w-0"><b className="block text-[13px] leading-tight">{k ? u.name : '??? chưa gặp'}</b><span className="flex items-center gap-1"><RarityTag r={u.rarity} /><span className="text-[11px] font-extrabold" style={{ color: ELEM[u.el].col }}>{ELEM[u.el].name}</span></span>{k && <span className="block text-[11px] font-bold leading-snug">{u.desc(u.max)}</span>}</span>
        </div>); })}</div>}
      {tab==='duo'&&<section data-donor-recipe="zip1" className="oly border-[4px] border-ink p-[clamp(14px,2.4vw,28px)] text-ink shadow-[8px_8px_0_#0d0a14]">
        <h2 className="font-display text-[23px] leading-tight">Công thức Tuyệt Phối</h2><p className="mb-4 text-[15px]">Chọn đủ hai Bản Năng trong trận để mở Tuyệt Phối. Không cần đợi gặp mới xem công thức.</p>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-4 max-md:grid-cols-1">{DUOS.map(d=><li key={d.id} className="flex items-center gap-2.5"><RecipeMagnet id={d.needs[0]} lv={1}/><b className="font-display text-[18px]">+</b><RecipeMagnet id={d.needs[1]} lv={1}/><b className="font-display text-[18px]">=</b><span className="grid size-12 shrink-0 place-items-center border-[3px] border-ink bg-glove text-[25px]">{d.icon}</span><span className="min-w-0 text-[13.5px] leading-snug"><b className="block font-extrabold">{d.name}</b>{UP[d.needs[0]].name} + {UP[d.needs[1]].name}<small className="block mt-1">{d.desc}</small></span></li>)}</ul>
        <h2 className="font-display mt-7 text-[23px] leading-tight">Công thức đột phá</h2><p className="mb-4 text-[15px]">Tuần & Cổ điển • nâng cả hai nguyên liệu lên cấp 2 (hoặc tối đa nếu thấp hơn). Daily không cộng đột phá.</p>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-4 max-md:grid-cols-1">{EVOS.map(e=><li key={e.id} className="flex items-center gap-2.5"><RecipeMagnet id={e.pair[0]} lv={Math.min(2,UP[e.pair[0]].max)}/><b className="font-display text-[18px]">+</b><RecipeMagnet id={e.pair[1]} lv={Math.min(2,UP[e.pair[1]].max)}/><b className="font-display text-[18px]">=</b><span className="grid size-12 shrink-0 place-items-center border-[3px] border-ink bg-glove text-[25px]">{e.ic}</span><span className="min-w-0 text-[13.5px] leading-snug"><b className="block font-extrabold">{e.name}</b>{UP[e.pair[0]].name} + {UP[e.pair[1]].name}<small className="block mt-1">{e.desc}</small></span></li>)}</ul></section>}
      {tab === 'relic' && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{RELICS.map((r) => { const k = seen.has(r.id); return (
        <div key={r.id} className={`flex gap-2 border-[3px] border-ink p-2 ${k ? 'bg-paper' : 'bg-ink/10'}`}>
          <span className="tile size-10 shrink-0 rounded-full text-[22px]">{k ? r.icon : '?'}</span>
          <span><b className="block text-[13px]">{k ? r.name : '???'}</b>{k && <><span className="block text-[11px] font-bold">{r.desc}</span><span className="hand block text-[14px] leading-tight opacity-80">{r.flavor}</span></>}</span>
        </div>); })}</div>}
      {tab === 'foe' && <div className="grid gap-2 sm:grid-cols-2">{FOES.map((f) => <div key={f.name} className="flex items-center gap-3 border-[3px] border-ink bg-paper p-2"><span className="text-[30px]">{f.icon}</span><span><b className="block text-[13px]">{f.name}</b><span className="block text-[12px] font-bold">{f.desc}</span></span></div>)}</div>}
      {tab === 'mod' && <div className="grid gap-2 sm:grid-cols-2">{MODS.map((m) => <div key={m.id} className="flex items-center gap-3 border-[3px] border-ink bg-paper p-2"><span className="text-[28px]">{m.icon}</span><span><b className="block text-[13px]">{m.name}</b><span className="block text-[12px] font-bold">{m.desc}</span></span></div>)}</div>}
      {tab === 'log' && (s.save.history?.length ? (
        <div className="grid gap-1.5">{s.save.history.map((h, i) => (
          <div key={i} className={`flex items-center gap-3 border-[3px] border-ink px-2 py-1 ${h.win ? 'bg-[#eaf8df]' : 'bg-paper'}`}>
            <Portrait id={h.char} size={36} dead={!h.win} />
            <span className="min-w-0 flex-1"><b className="block text-[13px]">{h.mode === 'classic' ? '3 Phút Huyền Thoại' : h.mode === 'daily' ? 'Thử thách ngày' : `Tuần ${h.week} · độ khó ${h.heat}`} {WEAPONS.find((w) => w.id === h.weapon)?.icon}</b><span className="text-[11px] font-bold opacity-70">{h.date} · {h.mode === 'classic' ? (h.win ? 'Thoát nạn' : 'Ăn dép') : h.win ? 'Thắng Mẹ!' : `Gục sau ${h.days} ngày`}</span></span>
            <span className="font-display text-[15px] tabular-nums">{h.score}</span>
            <span className={`w-10 text-center font-display text-[18px] ${h.win ? 'text-[#1a8f4a]' : 'text-pen'}`}>{h.rank}</span>
          </div>
        ))}</div>
      ) : <p className="font-extrabold">Chưa có trang nào trong sổ. Đi dọn nhà đi!</p>)}
      </div>
    </>
  );
}

function Help() {
  const row = (keys: string[], text: string) => <li className="flex items-center gap-2">{keys.map((k) => <Key key={k}>{k}</Key>)}<span className="ml-1">{text}</span></li>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section>
        <h3 className="font-display mb-2 text-[18px]">Điều khiển</h3>
        <ul className="space-y-2 text-[14px] font-extrabold">
          {row(['W', 'A', 'S', 'D'], 'Chạy (hoặc phím mũi tên)')}
          {row(['J'], 'Quét (giữ để quét liên tục) / chuột trái')}
            {row(['Space'], 'Lướt lau sàn, né đòn / chuột phải')}
          {row(['C'], 'Nhảy • nhún sofa • cưỡi robot / đu quạt • nhảy + quét mạng nhện trên cao (LB trên tay cầm)')}
          {row(['R'], 'Tung Ultimate khi đầy Nộ')}
          {row(['1', '2', '3'], 'Chọn Ultimate / chọn thẻ')}
          {row(['4', '5'], 'Tuyệt Kỹ (Vũ Trụ, Vạn Dép)')}
          {row(['E'], 'Đón mẹ sớm khi đã đạt yêu cầu')}
          {row(['F'], 'Vuốt mèo (mỗi ngày hồi 1 máu)')}
          {row(['Esc'], 'Tạm dừng')}
        </ul>
        <p className="mt-2 text-[12px] font-bold">Hỗ trợ tay cầm: cần trái chạy, X quét, A lướt, B Ultimate. Điện thoại có nút cảm ứng.</p>
      </section>
      <section className="space-y-2 text-[13px] font-bold leading-snug">
        <h3 className="font-display text-[18px]">Luật nhà</h3>
        <p>🧹 Quét rác (bay vào thùng), chà vết bẩn, đứng ở bồn rửa bấm quét để rửa chén.</p>
        <p>🐔 Đừng quét trúng chén con gà. Mẹ mua năm 1998.</p>
        <p>📆 Tuần Lễ Sinh Tồn: chọn đường trên lịch, mỗi ngày đạt mức sạch. Trượt thì ăn đòn (−2 máu). Hết máu = hết tuần.</p>
        <p>⬆️ Dọn & hạ quái lấy kinh nghiệm để lên cấp, chọn Bản Năng. Cùng hệ = cộng hưởng Ultimate. Đúng cặp = Tuyệt Phối.</p>
        <p>👩 Chủ Nhật, Mẹ về. Dọn dẹp làm mẹ nguôi giận, quét đúng nhịp để phản dép, lướt qua tiếng gọi tên.</p>
      </section>
    </div>
  );
}

function Sheet({ title, sub, onClose, children }: { title: string; sub: string; onClose: () => void; children: ReactNode }) {
  const z=useBZoom();
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.code === 'Escape') { e.stopPropagation(); onClose(); } }; window.addEventListener('keydown', f,true); return () => window.removeEventListener('keydown', f,true); }, [onClose]);
  return (
    <div data-donor-sheet="zip2" className="absolute inset-0 z-10 overflow-y-auto bg-ink/75 p-[clamp(12px,3vw,40px)]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="oly uiz mx-auto w-full max-w-[1060px] border-[4px] border-ink p-[clamp(14px,2.400vw,30px)] text-ink shadow-[10px_10px_0_#0d0a14]" style={{zoom:z, animation: 'sheet .28s cubic-bezier(.2,.9,.3,1.150) both' }}>
        <div className="flex items-start justify-between gap-4"><div><h2 className="font-display text-[clamp(26px,4.800vh,44px)] leading-none">{title}</h2><p className="mt-1.5 font-hand text-[20px] leading-tight text-pen">{sub}</p></div><button type="button" className="btn btn-alt shrink-0 text-[16px]" onClick={onClose} autoFocus><span>Đóng</span></button></div>
        {children}
      </div>
    </div>
  );
}

function BookSheet({ title, close, side, children }: { title: string; close:()=>void; side?: ReactNode; children: ReactNode }) {
  useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();close()}};window.addEventListener('keydown',f,true);return()=>window.removeEventListener('keydown',f,true)},[close]);
  return (
    <section data-donor-booksheet="zip1" role="dialog" aria-modal="true" className="absolute inset-0 z-20 overflow-y-auto bg-ink/75 px-[clamp(14px,3.4vw,52px)] py-[clamp(14px,3.4vh,36px)]" aria-label={title}>
      <div className="mx-auto max-w-[1180px]">
        <div className="mb-[2.4vh] flex flex-wrap items-center justify-between gap-3"><h2 className="font-display inked text-[clamp(26px,5.4vh,48px)] leading-none" style={sw(10)}>{title}</h2><div className="flex items-center gap-4">{side}<button type="button" className="btn btn-alt text-[17px]" onClick={close} autoFocus><span>Đóng</span></button></div></div>
        {children}
      </div>
    </section>
  );
}
function MetaPanel({s,game,close,start}:{s:Hud;game:Game;close:()=>void;start:'perks'|'wardrobe'}){
 const [tab,setTab]=useState(start);
 useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();close()}};window.addEventListener('keydown',f,true);return()=>window.removeEventListener('keydown',f,true)},[close]);
 if(tab==='perks')return <Sheet title="Heo đất" sub="Tiền mẹ giữ giùm. Lần này là thiệt." onClose={close}><Notebook s={s} perks={<Perks s={s} game={game}/>} onWardrobe={()=>setTab('wardrobe')}/></Sheet>;
 return <section data-donor-wardrobe="zip3" className="dep-cursor absolute inset-y-0 right-0 z-30 flex w-[min(640px,100%)] flex-col border-l-[6px] border-ink text-ink" style={{animation:'panel .24s cubic-bezier(.2,.9,.3,1) both'}} role="dialog" aria-label="Tủ đồ">
  <header className="flex items-end gap-1.5 bg-ink px-3 pt-3">
   <button type="button" aria-pressed="true" className="font-display px-3 pb-2.5 pt-2.5 text-[clamp(13px,1.9vh,17px)] leading-none bg-[#fffdf6] text-ink">Đồ nghề & nón</button><button type="button" onClick={()=>setTab('perks')} className="font-display px-3 pb-2.5 pt-2.5 text-[clamp(13px,1.9vh,17px)] leading-none bg-paper/20 text-paper hover:bg-paper/35">Heo đất</button>
   <span className="ml-auto pb-2.5 text-[17px] text-paper"><Coin/> {s.save.bank}</span><button type="button" aria-label="Đóng" onClick={close} className="font-display mb-1.5 ml-1 grid size-9 place-items-center bg-alarm text-paper shrink-0">X</button>
  </header><div className="oly min-h-0 flex-1 overflow-y-auto px-[clamp(14px,2vw,24px)] py-4" style={{touchAction:'pan-y'}}><Loadout s={s} game={game}/><HatRow s={s} game={game}/></div>
 </section>
}
export function MenuPanel({ panel, s, game, close }: { panel: Panel; s: Hud; game: Game; close: () => void }) {
  if (panel === 'setup') return <SetupLoadout s={s} game={game} close={close} onStart={() => { close(); game.startWeek('week'); }}/>;
  if (panel==='wardrobe'||panel==='perks')return <MetaPanel start={panel} s={s} game={game} close={close}/>;
  if (panel === 'ach') return <Sheet title="Tủ giấy khen" sub={`Mẹ dán hết lên tường, trừ tờ ăn dép. ${s.save.ach.length}/${ACHIEVEMENTS.length}`} onClose={close}><Achievements s={s}/></Sheet>;
  if (panel === 'codex') return <BookSheet title="Sổ Tay Sinh Tồn" close={close}><Codex s={s}/></BookSheet>;
  if (panel === 'help') return <Modal wide title="Cách chơi" onClose={close}><Help /></Modal>;
  return <Modal title="Cài đặt" onClose={close}><Settings s={s} game={game} /></Modal>;
}
