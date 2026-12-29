import {memo,useEffect,useRef,useState} from 'react';
import type {Game,Hud} from '../game/game';
import {WHO,type Who} from '../tower/game/chat';
import {Avatar} from '../tower/ui/bits';
import {THEMES} from '../fusion/catalog';
import {Radar} from './Radar';

type FamilyWho=Who|'con';
export interface FamilyMessage {id:number; who:FamilyWho; text:string}
const HOME_MESSAGES=['Mẹ về tới đầu ngõ rồi nghen','Mẹ đang gửi xe.','Gặp cô Sáu, đứng nói chuyện chút.','Mẹ lên cầu thang rồi nghen.','Tới cửa rồi. Mở cho mẹ.'];
const member=(name:string):FamilyWho|undefined=>name==='Con'?'con':name==='Mèo Chủ Tịch'?'meo':(Object.keys(WHO) as Who[]).find(k=>WHO[k].name===name);
export const isFamilySpeaker=(name:string)=>member(name)!==undefined;
const resetPhase=(phase:Hud['phase'])=>['title','map','intro','report','result','node','load','relic'].includes(phase);

/** A strictly presentational conversation log. No RNG, save changes, extra game events or audio.
 * The opening and stage updates follow the current mother's journey. Actual family dialogue
 * from the existing Fusion system is retained even if the player briefly switches to the map. */
export function useFamilyChat(s:Hud,game:Game) {
  const [messages,setMessages]=useState<FamilyMessage[]>([]);
  const previous=useRef({stage:-1,phone:'',note:'',id:0});
  const f=game.fusion;
  const note=f?.active&&f.noteT>0?f.note:'';
  const speaker=note?f.speaker:'';
  useEffect(()=>{
    const p=previous.current;
    if(resetPhase(s.phase)){
      if(p.stage!==-1){p.stage=-1;p.phone=p.note='';setMessages([]);}
      return;
    }
    if(s.phase!=='play')return;
    const stage=s.momFight?4:Math.max(0,Math.min(4,s.stage));
    const next:FamilyMessage[]=[];
    const add=(who:FamilyWho,text:string)=>next.push({id:++p.id,who,text});
    if(stage!==p.stage){
      p.stage=stage;
      add('me',s.phone||HOME_MESSAGES[stage]);
      p.phone=s.phone||'';
    }else if(s.phone&&s.phone!==p.phone){add('me',s.phone);p.phone=s.phone;}
    const who=member(speaker),tag=speaker+'\u0000'+note;
    if(who&&note&&tag!==p.note){add(who,note);p.note=tag;}
    else if(!note)p.note='';
    if(next.length)setMessages(old=>[...old,...next].slice(-4));
  },[s.phase,s.stage,s.momFight,s.phone,note,speaker]);
  return messages;
}

// Exact ZIP3 desktop presentation, copied from candidate3/src/ui/Hud.tsx.
// It must be a direct child of PlayHud, not laid out inside a floating dock.
const Chat = memo(function Chat({ chat, k }: { chat: FamilyMessage[]; k: number }) {
  return (
    <div data-donor-chat="zip3" aria-label="Nhóm gia đình hư cấu" className="absolute bottom-0 right-[clamp(8px,1.4vw,22px)] w-[272px] origin-bottom-right max-lg:hidden pointer-coarse:hidden" style={{ transform: `scale(${k}) rotate(-1.6deg)` }}>
      <div className="overflow-hidden rounded-t-[24px] border-[4px] border-b-0 border-ink bg-[#dfe9f7]/95">
        <div className="flex items-center justify-between bg-[#2673d9] px-3.5 pb-1.5 pt-2 text-[12.5px] font-extrabold text-white"><span>Gia Đình Là Số 1 ❤️</span><span className="text-[11px] text-white/80">7 người</span></div>
        <ul className="flex h-[148px] flex-col justify-end gap-1.5 overflow-hidden px-2 pb-1.5" aria-live="off">
          {chat.map((m) => m.who==='con'?(
            <li key={m.id} className="flex items-end justify-end gap-1.5" style={{ animation: 'chat .22s both' }}>
              <span className="max-w-[212px] rounded-[13px] rounded-br-[3px] bg-white px-2.5 pb-1 pt-0.5 text-[13px] leading-[1.25] text-ink"><b className="block text-[10.5px] font-extrabold" style={{ color: '#2673d9' }}>Con</b>{m.text}</span>
            </li>
          ):(
            <li key={m.id} className="flex items-end gap-1.5" style={{ animation: 'chat .22s both' }}>
              <Avatar who={m.who} className="size-[30px] rounded-full border-2 border-ink" />
              <span className="max-w-[212px] rounded-[13px] rounded-bl-[3px] bg-white px-2.5 pb-1 pt-0.5 text-[13px] leading-[1.25] text-ink"><b className="block text-[10.5px] font-extrabold" style={{ color: WHO[m.who].col }}>{WHO[m.who].name}</b>{m.text}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 text-[12px] text-ink/60"><span className="flex-1 truncate">Đang quét, xíu rep 🧹</span><span className="text-[#2673d9]">➤</span></div>
      </div>
    </div>
  );
});

export function FamilyChatDesktop({s,messages,radar,k}:{s:Hud;messages:FamilyMessage[];radar:boolean;k:number}){
  if(radar||s.lensCount)return null;
  const fallback:FamilyMessage={id:0,who:'me',text:HOME_MESSAGES[s.momFight?4:Math.max(0,Math.min(4,s.stage))]};
  return <Chat chat={messages.length?messages:[fallback]} k={k}/>;
}
export function FamilyChatSpacer({k,radar,s}:{k:number;radar:boolean;s:Hud}){
  if(radar||s.lensCount)return null;
  // Keep the existing early-return/upgrade strip above the original phone.
  return <span aria-hidden className="hidden lg:block pointer-coarse:hidden" style={{width:272*k,height:215*k-14}}/>;
}

function RoomMark({game}:{game:Game}){const r=THEMES[game.room?.theme??'khach'];return <div className="radar-caption"><span>{r.ic} {r.name}</span><b>{game.fusion?.ride>0?'CƯỠI ROBOT':game.fusion?.y>.12?'TRÊN CAO':'TẦNG SÀN'}</b></div>}

export function FamilyChatDock({s,game,messages,radar,toggle}:{s:Hud;game:Game;messages:FamilyMessage[];radar:boolean;toggle:()=>void}) {
  if(s.lensCount)return null;
  const fallback:FamilyMessage={id:0,who:'me',text:HOME_MESSAGES[s.momFight?4:Math.max(0,Math.min(4,s.stage))]};
  const chat=messages.length?messages:[fallback];
  return <div className={'comic-family-dock'+(radar?' showing-map':'')} aria-label="Tin nhắn gia đình và bản đồ">
    <button type="button" className="comic-map-switch pointer-events-auto" onClick={toggle} aria-pressed={radar} aria-label={radar?'Hiện nhóm gia đình (M)':'Hiện bản đồ căn hộ (M)'} title={radar?'Hiện nhóm gia đình (M)':'Hiện bản đồ căn hộ (M)'}>
      <span>{radar?'💬 Nhóm nhà':'▧ Bản đồ'}</span><kbd>M</kbd>
    </button>
    {radar?<div className="comic-map-unit family-map-unit"><RoomMark game={game}/><Radar game={game}/></div>:
      <section className="comic-family-phone" aria-label="Nhóm gia đình hư cấu">
        <header><b>Gia Đình Là Số 1 ❤️</b><span>7 người</span></header>
        <ul className="comic-family-messages" aria-live="off">{chat.map(m=><li key={m.id} className={m.who==='con'?'self':''}>
          {m.who!=='con'&&<Avatar who={m.who} className="comic-family-avatar"/>}
          <div className="comic-family-bubble"><b style={{color:m.who==='con'?'#2673d9':WHO[m.who].col}}>{m.who==='con'?'Con':WHO[m.who].name}</b><span>{m.text}</span></div>
        </li>)}</ul>
        <footer><span>Đang quét, xíu rep 🧹</span><b aria-hidden>➤</b></footer>
      </section>}
  </div>;
}
