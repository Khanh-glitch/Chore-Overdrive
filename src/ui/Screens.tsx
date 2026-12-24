import { useEffect, useRef, type CSSProperties } from 'react';
import { NEED, ULTS, type Game, type Hud } from '../game/game';
import { ELEM, UPGRADES } from '../game/upgrades';
import { Key } from './Hud';
import { ModeMenu } from './MetaOverlay';

const sw = (px: number) => ({ '--sw': `${px}px` }) as CSSProperties;

function Settings({ s, game, mono }: { s: Hud; game: Game; mono?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-1 text-[14px] font-extrabold">
      <button type="button" role="switch" aria-checked={s.reduce} className="switch" onClick={() => game.setReduce(!s.reduce)}><i /><span className="inked" style={sw(4)}>Giảm chớp sáng</span></button>
      {mono && <button type="button" role="switch" aria-checked={s.mono} className="switch" onClick={() => game.setMono(!s.mono)}><i /><span className="inked" style={sw(4)}>Soi nét (tắt màu)</span></button>}
      <label className="inline-flex items-center gap-3"><span className="inked" style={sw(4)}>Âm lượng</span><input type="range" className="vol" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => game.setVolume(Number(e.target.value))} /></label>
    </div>
  );
}

export function Title({ s, game }: { s: Hud; game: Game }) {
  return (
    <section className="absolute inset-0 flex flex-col justify-end p-[clamp(18px,4.4vw,64px)] max-sm:justify-between max-sm:pt-[max(26px,env(safe-area-inset-top))]">
      <h1 className="font-display inked leading-[0.9] text-paper text-[clamp(52px,min(10.6vw,18.5vh),168px)]" style={sw(16)}>
        <span className="slant block">MOM'S</span>
        <span className="slant block">COMING</span>
        <span className="slant block text-glove">HOME</span>
      </h1>
      <div>
        <p className="font-display slant mt-[1.6vh] inline-block bg-alarm px-[0.55em] pb-[0.22em] pt-[0.16em] text-[clamp(20px,min(3.5vw,5.4vh),50px)] leading-none text-paper shadow-[5px_5px_0_#0d0a14]">CHORE OVERDRIVE</p>
        <p className="inked mt-[2.4vh] max-w-[34ch] text-[clamp(15px,2.3vh,20px)] font-extrabold leading-snug" style={sw(5)}>Mẹ về trong 3 phút. Căn hộ như bãi chiến trường. Bạn có một cây chổi.</p>
        <div className="mt-[2.6vh] flex flex-wrap items-center gap-x-8 gap-y-4">
          <button type="button" className="btn text-[clamp(20px,3.3vh,32px)]" onClick={() => game.startRun('classic')} autoFocus><span>Bắt đầu dọn</span></button>
          <Settings s={s} game={game} />
        </div>
        <ModeMenu s={s} game={game}/>
        <ul className="mt-[2.8vh] flex flex-wrap gap-x-6 gap-y-3 text-[13px] font-extrabold pointer-coarse:hidden">
          {([[['W', 'A', 'S', 'D'], 'chạy'], [['J'], 'quét (chuột trái)'], [['Space'], 'lướt lau sàn'], [['R'], 'Ultimate'], [['1', '2', '3'], 'đổi chiêu']] as const).map(([k, t]) => (
            <li key={t} className="flex items-center gap-1.5">{k.map((x) => <Key key={x}>{x}</Key>)}<span className="inked ml-1" style={sw(4)}>{t}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Pick({ s, game }: { s: Hud; game: Game }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <section className="absolute inset-0 grid content-center justify-items-center gap-[3vh] overflow-y-auto bg-ink/60 px-5 py-8" aria-label="Chọn bản năng">
      <h2 className="font-display inked text-[clamp(26px,5.4vh,54px)] leading-none" style={{ ...sw(10), animation: 'pop .2s both' }}>Bản năng sinh tồn</h2>
      <div className="flex w-full max-w-[1080px] justify-center gap-[clamp(12px,2.2vw,30px)] max-md:flex-col max-md:items-center">
        {s.choices.map((u, i) => {
          const c = u.curse, e = ELEM[u.el], r = [-1.6, 0.9, -0.7][i];
          return (
            <button key={u.id} ref={i === 0 ? first : undefined} type="button" onClick={() => game.choose(i)} className={`group relative flex flex-1 flex-col overflow-hidden border-[4px] border-ink text-left shadow-[7px_7px_0_#0d0a14] transition-transform duration-150 hover:-translate-y-2 focus-visible:-translate-y-2 max-md:w-full max-md:max-w-[440px] max-md:flex-none ${c ? 'bg-[#1c1424] text-paper' : 'bg-paper text-ink'}`} style={{ rotate: `${r}deg`, animation: `deal .28s ${i * 0.06}s cubic-bezier(.2,.9,.3,1.2) backwards` }}>
              <span className="tone absolute -right-10 -top-10 size-44 rounded-full opacity-70 max-md:size-28" style={{ color: c ? '#ff2e3c' : e.col }} aria-hidden />
              <span className="relative flex flex-1 flex-col px-5 pb-5 pt-4 max-md:py-3">
                <span className="flex items-center gap-2.5"><Key>{i + 1}</Key><span className="text-[13px] font-extrabold" style={{ color: c ? '#ff7a80' : e.col }}>{c ? 'Đánh cược' : `Hệ ${e.name}`}</span></span>
                <span className={`mt-[3.4vh] block font-display text-[clamp(21px,2.3vw,30px)] leading-[1.16] max-md:mt-2.5 ${c ? 'text-alarm' : ''}`}>{u.name}</span>
                <span className="mt-3 block text-[15px] leading-snug max-md:mt-1.5 max-md:text-[14px]">{u.desc}</span>
                <span className={`mt-auto block pt-5 text-[12.5px] font-extrabold max-md:hidden ${c ? 'text-paper/70' : 'text-ink/65'}`}>Hai bản năng cùng hệ: {ULTS.find((x) => x.el === u.el)!.name} hoàn lại Nộ</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Report({ s, game }: { s: Hud; game: Game }) {
  const r = s.result!, again = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = window.setTimeout(() => again.current?.focus({ preventScroll: true }), 700); return () => window.clearTimeout(t); }, []);
  const rows: [string, string][] = [['Độ sạch', `${r.pct}% (cần ${s.goal||NEED}%)`], ['Thời gian còn dư', `${r.left} giây`], ['Món đã dọn', `${r.cleaned}`], ['Liên hoàn dài nhất', `${r.combo}`], ['Ultimate đã tung', `${r.ults}`], ['Chén làm vỡ', r.broken ? `${r.broken} cái` : 'không']];
  return (
    <section className="absolute inset-0 flex items-center overflow-y-auto p-[clamp(14px,3.4vw,54px)] max-sm:items-end" aria-label="Kết quả">
      <div className="relative w-[min(100%,470px)] -rotate-[1.4deg]" style={{ animation: 'sheet .34s cubic-bezier(.2,.9,.3,1.15) both' }}>
        <div className="oly border-[4px] border-ink px-6 pb-6 pt-5 text-ink shadow-[9px_9px_0_#0d0a14] max-sm:px-5 max-sm:pb-4">
          <div className="border-l-[3px] border-pen/60 pl-4">
            <div className="text-[13px] font-extrabold">Sổ liên lạc gia đình. Môn: Việc nhà</div>
            <h2 className={`mt-1 font-display text-[clamp(38px,7.4vh,66px)] leading-[1.06] ${r.win ? 'text-ink' : 'text-pen'}`}>{r.win ? 'NGOAN!' : 'ĂN DÉP!'}</h2>
            <dl className="mt-3 space-y-[3px] text-[15px] max-sm:text-[13.5px]">
              {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd className="font-extrabold tabular-nums">{v}</dd></div>)}
            </dl>
            <div className="mt-3.5 text-[13px] font-extrabold">Lời phê của mẹ</div>
            <p className="font-hand text-[clamp(23px,3.5vh,30px)] leading-[1.15] text-pen">{r.line}</p>
            {r.ups.length > 0 && <p className="mt-2.5 text-[13px]">Bản năng: {r.ups.map((id) => UPGRADES.find((u) => u.id === id)!.name).join(', ')}</p>}
            <p className="mt-1 text-[13px]">Điểm <b className="font-extrabold tabular-nums">{r.score.toLocaleString('vi-VN')}</b>{r.best && <b className="font-extrabold text-pen"> (kỷ lục mới)</b>}</p>
          </div>
        </div>
        <div className={`absolute -right-5 top-6 grid size-[118px] place-items-center rounded-full border-[6px] border-pen font-display text-pen max-sm:-right-1 max-sm:top-3 max-sm:size-[88px] ${r.rank.length > 1 ? 'text-[34px] max-sm:text-[25px]' : 'text-[70px] max-sm:text-[50px]'}`} style={{ animation: 'stamp .3s .42s cubic-bezier(.3,1.3,.5,1) both' }} aria-label={`Xếp loại ${r.rank}`}><span className="leading-none">{r.rank}</span></div>
        <div className="mt-6 flex flex-wrap gap-5 max-sm:mt-4">
          <button ref={again} type="button" className="btn text-[clamp(18px,2.8vh,25px)]" onClick={() => game.startRun()}><span>Dọn lại từ đầu</span></button>
          <button type="button" className="btn btn-alt text-[clamp(18px,2.8vh,25px)]" onClick={() => game.toTitle()}><span>Về màn hình chính</span></button>
        </div>
      </div>
    </section>
  );
}

export function Pause({ s, game }: { s: Hud; game: Game }) {
  return (
    <section className="absolute inset-0 grid content-center justify-items-start gap-6 bg-ink/70 p-[clamp(22px,8vw,120px)]" aria-label="Tạm dừng">
      <h2 className="font-display text-[clamp(40px,9vh,88px)] leading-none">Tạm dừng</h2>
      <p className="max-w-[40ch] text-[16px]">Mẹ cũng dừng theo. Chuyện này chỉ có trong game.</p>
      <div className="flex flex-wrap gap-5">
        <button type="button" className="btn text-[22px]" onClick={() => game.pause(false)} autoFocus><span>Dọn tiếp</span></button>
        <button type="button" className="btn btn-alt text-[22px]" onClick={() => game.startRun()}><span>Làm lại</span></button>
        <button type="button" className="btn btn-alt text-[22px]" onClick={() => game.toTitle()}><span>Bỏ cuộc</span></button>
      </div>
      <Settings s={s} game={game} mono />
    </section>
  );
}

export const Loading = ({ error }: { error: string | null }) => (
  <section className="absolute inset-0 grid place-items-center bg-ink p-8 text-center">
    {error ? <p className="max-w-[44ch] text-[17px] leading-relaxed">{error}</p> : <p className="font-display text-[clamp(20px,4vh,34px)]" style={{ animation: 'blink 1.1s infinite' }}>Đang bày bừa căn hộ</p>}
  </section>
);
