import {Calendar,currentNotes} from './Fusion';
import {Notes} from './DonorHud';
import {useBZoom} from './DonorLive';
import type {ReactNode} from 'react';
import { useEffect, useRef, useState } from 'react';
import dinnerUrl from '@/assets/dinner.jpg';
import pig from '@/assets/heo.jpg';
import {MomFace as IllustratedMom} from './DonorMom';
import { CHAR, HEAT } from '../game/data/loadout';
import { DAY_NAMES } from '../game/data/lines';
import type { Game, Hud } from '../game/game';
import { BuildStrip, Coin, CountUp, Hearts, Key, sw } from './kit';
import { Settings } from './Menus';

const ALMANAC: [string, string][] = [
  ['quét nhà, cười với mẹ', 'nằm, ngồi, "chút con làm"'], ['mang dép kín mũi', 'la lớn khi thấy gián'], ['né vòng đỏ, nhảy qua sóng', 'coi thường một cục bụi'], ['sạc đèn pin, thuộc đường đi', 'đổ thừa cúp điện'],
  ['dụ nó tông vô tường', 'đứng trước mũi dao'], ['đội nón bảo hiểm trong nhà', 'nhìn lên trần quá lâu'], ['đỡ dép, dạ thưa', 'cãi'],
];

function Leaf({ day, week, note, proverb, children }: { day: number; week: number; note: string; proverb: string; children?: ReactNode }) {
  const red = day === 6;
  return (
    <div className="flex h-full flex-col border-[4px] border-ink bg-[#fffdf6] text-center text-ink">
      <div className={`${red ? 'bg-alarm' : 'bg-[#1f7a4d]'} py-1.5 text-[13px] font-extrabold text-paper`}>TUẦN {week + 1}, LỊCH NHÀ 301</div>
      <div className={`font-display mt-2 text-[clamp(28px,5vh,42px)] leading-none ${red ? 'text-alarm' : ''}`}>{DAY_NAMES[day]}</div>
      <div className={`font-display text-[clamp(84px,21vh,172px)] leading-[0.96] ${red ? 'text-alarm' : 'text-[#1f7a4d]'}`}>{week * 7 + day + 1}</div>
      <div className="px-4 text-[14.5px] font-extrabold leading-snug">{note}</div>
      <dl className="mx-4 mt-2.5 space-y-0.5 text-[13px] leading-snug max-md:hidden"><div><dt className="inline font-extrabold text-[#1f7a4d]">Nên: </dt><dd className="inline">{ALMANAC[day][0]}.</dd></div><div><dt className="inline font-extrabold text-alarm">Kỵ: </dt><dd className="inline">{ALMANAC[day][1]}.</dd></div></dl>
      <div className="mx-4 mb-3 mt-auto border-t-2 border-dashed border-ink/35 pt-2 font-hand text-[clamp(17px,2.7vh,21px)] leading-[1.15] text-pen">{proverb}</div>
      {children}
    </div>
  );
}
const Stamp = ({ ok, className = '' }: { ok: boolean; className?: string }) => <span className={`grid place-items-center rounded-full border-[6px] font-display leading-none ${ok ? 'border-[#1c7a3d] text-[#1c7a3d]' : 'border-pen text-pen'} ${className}`} style={{ animation: 'stamp .3s .25s cubic-bezier(.3,1.3,.5,1) both' }}>{ok ? 'ĐẠT' : 'TRƯỢT'}</span>;


export function Report({ s, game }: { s: Hud; game: Game }) {
  const r = s.report!;
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = window.setTimeout(() => btn.current?.focus(), 500); return () => window.clearTimeout(t); }, []);
  const rows: [string, string][] = [
    ['Độ sạch', `${r.pct}% / cần ${r.goal}%`], ['Món đã dọn', `${r.cleaned}`], ['Quái hạ', `${r.kills}`], ['Liên hoàn cao nhất', `${r.combo}`],
    ...(r.rival != null ? [['Con nhà người ta', `${r.rival}%`] as [string, string]] : []),
  ];
  return (
    <section className="modal-wrap comic-report-bg" aria-label="Biên bản kiểm tra">
     <div className="comic-report-sheet">
      <div data-donor-calendar="zip1" className="relative mx-auto h-[clamp(340px,66vh,500px)] w-full max-w-[330px] max-md:h-[330px]">
        <div className="absolute inset-0 translate-x-2 translate-y-2.5 bg-ink"/>
        <div className="absolute inset-0"><Leaf day={r.day===7?0:r.day} week={r.day===7?s.week:s.week-1} note={r.day===7?'Hết tuần rồi!':'Mở lịch và chọn đường đi tiếp'} proverb={r.pass?'Mẹ hài lòng rồi!':'Ăn đòn! −'+r.hpLost+' máu'}/></div>
        <div key={r.day} className="absolute inset-0 origin-top-left" style={{animation:`tear 1s 1.9s cubic-bezier(.5,0,.8,.5) both`}}><Leaf day={r.day-1} week={s.week-1} note={`Độ sạch ${r.pct}% / cần ${r.goal}%`} proverb={r.line}><Stamp ok={r.pass} className="absolute left-1/2 top-[44%] size-[150px] -translate-x-1/2 text-[34px] max-md:size-[110px] max-md:text-[24px]"/></Leaf></div>
        <div className="absolute -top-2.5 left-1/2 flex -translate-x-1/2 gap-16">{[0,1].map(k=><i key={k} className="h-7 w-4 rounded-full border-[3px] border-ink bg-[#cfd6e6]"/>)}</div>
      </div>
      <div className="comic-report-detail"><h2>Tiền công {DAY_NAMES[r.day-1].toLowerCase()} <span className={r.pass?'text-[#8dff9a]':'text-alarm'}>· {r.pass?'ĐẠT':'TRƯỢT'}</span></h2><Calendar s={s}/><div className="comic-report-lines"><dl>{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><dl>{r.breakdown.map(([k,v],i)=><div key={i}><dt>{k}</dt><dd>+{v} <Coin size={14}/></dd></div>)}<div className="comic-report-pay"><dt>Tổng</dt><dd>+<CountUp to={r.coins}/> <Coin/></dd></div></dl></div>
       <div className="comic-mom-remark"><svg viewBox="-56 -60 112 113"><IllustratedMom mood={r.pass?.8:-.8}/></svg><p>"{r.line}"</p></div>
       <div className="comic-report-foot"><Hearts hp={s.hp} max={s.hpMax} size={23}/><span className="chip"><Coin/> {s.coins}</span><button ref={btn} className="btn" onClick={()=>game.continueReport()}><span>{r.pass?'Nhận thưởng':'Đi tiếp'} → <Key>Enter</Key></span></button></div>
      </div>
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

function RivalStandings({score}:{score:number}){
 const rows=[{name:'Bé Na',note:'Vừa dọn vừa làm bài tập',score:1500},{name:'Con chú Bảy',note:'Phụ ba chạy xe từ nhỏ',score:6000},{name:'Con chị lầu 3',note:'Học luôn phần bạn',score:15000},{name:'Con cô Sáu',note:'IELTS 8.0, biết gói bánh chưng',score:35000},{name:'Con bác Tư',note:'Tháng nào cũng gọi về',score:70000},{name:'Con thầy hiệu trưởng',note:'Mẹ nghe tên là thở dài',score:130000},{name:'Con Nhà Người Ta',note:'Huyền thoại trong khu phố',score:250000},{name:'Con (tức là bạn)',note:'Điểm lượt vừa chơi',score,you:true}].sort((a,b)=>b.score-a.score).map((x,i)=>({...x,rank:i+1}));
 const index=rows.findIndex(x=>x.you),start=Math.max(0,Math.min(rows.length-5,index-2));
 return <><ol className="mt-3 space-y-1.5">{rows.slice(start,start+5).map(q=><li key={q.name} className={`flex items-center gap-3 border-[3px] border-ink px-3 py-1.5 ${q.you?'bg-glove text-ink shadow-[5px_5px_0_#0d0a14]':'bg-paper/92 text-ink'}`}><span className="w-7 font-display text-[21px] leading-none">{q.rank}</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px] font-extrabold">{q.name}</b><span className="block text-[12px]">{q.note}</span></span><span className="font-display text-[18px] tabular-nums">{q.score.toLocaleString('vi-VN')}</span></li>)}</ol><em className="inked block mt-1 text-[11px] font-bold not-italic" style={sw(3)}>Mốc thử thách của hàng xóm hư cấu</em></>
}
export function ResultScreen({ s, game }: { s: Hud; game: Game }) {
  const r = s.result!;
  const z=useBZoom();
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
  const prev=(s.save.history??[]).slice(1).filter(x=>x.mode===r.mode&&x.heat===r.heat);
  const best=prev.length?Math.max(...prev.map(x=>x.score)):null;
  return (
    <section data-donor-result="zip2" className="absolute inset-0 z-40 overflow-y-auto donor-results" aria-label="Kết quả">
      <div className="flex min-h-full items-center gap-[clamp(16px,2.400vw,36px)] p-[clamp(14px,3vw,46px)] max-lg:flex-col max-lg:items-stretch max-lg:justify-end">
        <div className="uiz relative w-[min(100%,440px)] shrink-0 -rotate-[1.400deg]" style={{ zoom:z,animation: 'sheet .34s cubic-bezier(.2,.9,.3,1.150) both' }}>
          <div className="oly border-[4px] border-ink px-6 pb-5 pt-4 text-ink shadow-[9px_9px_0_#0d0a14] max-sm:px-5 max-sm:pb-4">
            <div className="border-l-[3px] border-pen/60 pl-4">
              <div className="text-[13px] font-extrabold">Sổ liên lạc gia đình. {classic?'3 Phút Huyền Thoại':r.mode==='daily'?'Thử thách hôm nay':`Tuần ${r.week}`}</div>
              <h2 className="mt-1 max-w-[78%] font-display text-pen text-[clamp(28px,5.400vh,46px)] leading-[1.060]">{r.win?word:'ĂN DÉP!'}</h2>
              <p className="text-[15px] font-extrabold">{r.win?'Mẹ hài lòng rồi!':classic?'Mẹ đã về tới nhà':`Qua được ${r.days} ngày`}</p>
              {!classic&&<Calendar s={s}/>}
              <dl className="mt-2 space-y-[2px] text-[14.500px] max-sm:text-[13.500px]">{stats.map(([k,v])=><div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd className="font-extrabold tabular-nums">{v}</dd></div>)}</dl>
              <div className="mt-2.5 text-[13px] font-extrabold">Lời phê của mẹ</div><p className="font-hand text-[clamp(21px,3.200vh,28px)] leading-[1.150] text-pen">{r.line}</p>
              {!classic&&(Object.keys(r.ups).length+r.relics.length>0)&&<div className="mt-2.5"><BuildStrip ups={r.ups} relics={r.relics} size={30} tip="up"/></div>}
            </div>
          </div>
          <div className="absolute -right-5 -top-3 grid size-[116px] place-items-center rounded-full border-[6px] bg-paper/30 text-center font-display max-sm:-right-1 max-sm:size-[88px]" style={{color:col,borderColor:col,animation:'stamp .3s .42s cubic-bezier(.3,1.300,.5,1) both'}}><span className="leading-[1.050]"><small className="block text-[12px]">Học lực</small><span className="text-[clamp(15px,2.900vh,23px)]">{r.rank}</span></span></div>
        </div>
        <div className="uiz w-[min(100%,430px)] shrink-0" style={{ zoom:z,animation: 'sheet .34s .14s cubic-bezier(.2,.9,.3,1.150) both' }}>
          <h3 className="font-display inked text-[clamp(20px,3.600vh,32px)] leading-none" style={sw(7)}>Bảng so sánh của mẹ</h3>
          <RivalStandings score={r.score}/>
          <p className="inked mt-2 text-[13px] font-extrabold" style={sw(4)}>{r.best?'★ KỶ LỤC MỚI · ':''}{best==null?'Lượt đầu cùng chế độ • Lập mốc cho lần sau':`Kỷ lục trước: ${best.toLocaleString('vi-VN')} · ${r.score>=best?'+':''}${(r.score-best).toLocaleString('vi-VN')} điểm`}</p>
          <div className="mt-3 flex items-center gap-3 border-[3px] border-ink bg-[#f0bd3a] p-2 text-ink"><span className="size-14 shrink-0" style={{backgroundImage:`url(${pig})`,backgroundSize:'120%',backgroundPosition:'48% 46%'}}/><span className="leading-tight"><b className="font-display block text-[20px] font-normal">Heo đất +<CountUp to={r.banked}/> xu, giờ có {s.save.bank} xu</b><span className="text-[13px] font-extrabold">Tiền dành dụm</span></span></div>
          {r.win&&r.mode==='week'&&r.heat<8&&<p className="inked mt-2 text-[13px] font-bold" style={sw(4)}>Đã mở độ khó {Math.min(8,r.heat+1)}: {HEAT[Math.min(8,r.heat+1)].name}</p>}
          <div className="mt-5 flex flex-wrap gap-4"><button type="button" className="btn text-[clamp(18px,3vh,26px)]" onClick={()=>armed&&game.retry()}><span>{classic?'Dọn lại':'Chơi lại'}</span></button>{r.win&&r.mode==='week'&&<button className="btn btn-alt text-[clamp(14px,2.200vh,19px)]" onClick={()=>armed&&game.nextWeek()}><span>Tuần tiếp theo (khó hơn)</span></button>}<button className="btn btn-alt text-[clamp(14px,2.200vh,19px)]" onClick={()=>armed&&game.toTitle()}><span>Về nhà</span></button></div>
        </div>
      </div>
    </section>
  );
}

export function Pause({ s, game }: { s: Hud; game: Game }) {
  return (
    <section data-donor-pause="zip2" className="absolute inset-0 z-40 grid content-center-safe justify-items-start gap-5 overflow-y-auto bg-ink/80 p-[clamp(22px,7vw,110px)] donor-pause" aria-label="Tạm dừng">
      <h2 className="font-display text-[clamp(34px,8vh,80px)] leading-none">Con đang trong toilet</h2>
      <p className="max-w-[46ch] text-[16px]">Nơi duy nhất trong nhà mẹ không vô được. Mẹ cũng dừng theo. Chuyện này chỉ có trong game.</p>
      {game.fusion.active&&<><Notes notes={currentNotes(game)}/>{game.fusion.pendingOrder&&<p className="text-sm">Mẹ dặn tiếp: {game.fusion.pendingOrder.tag}</p>}</>}
      <div className="flex flex-wrap gap-5"><button type="button" className="btn text-[22px]" onClick={()=>game.pause(false)} autoFocus><span>Ra dọn tiếp</span></button><button type="button" className="btn btn-alt text-[22px]" onClick={()=>game.quitToTitle()}><span>Về menu{s.mode==='week'?' (lưu đầu ngày)':''}</span></button>{s.mode!=='classic'&&<button className="btn btn-alt text-[22px]" onClick={()=>game.abandon()}><span>Bỏ tuần này</span></button>}</div>
      {Object.keys(s.ups).length+s.relics.length>0&&<BuildStrip ups={s.ups} relics={s.relics} size={34} tip="up"/>}
      <Settings s={s} game={game} inked/>
      <div className="flex flex-wrap gap-3 text-sm font-bold"><span><Key>J</Key> Quét • nện chổi liên hoàn</span><span><Key>Space</Key> Lướt qua vết bẩn • né dép</span><span><Key>C</Key> Nhảy • cưỡi robot • đu quạt</span><span><Key>R</Key> Xả Nộ</span></div>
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
