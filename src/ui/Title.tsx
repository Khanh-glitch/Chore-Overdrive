import { useState } from 'react';
import { DAY_NAMES, TIPS } from '../game/data/lines';
import type { Game, Hud } from '../game/game';
import { todayKey } from '../game/rogue/run';
import { Coin, Portrait, sw } from './kit';
import { MenuPanel, type Panel } from './Menus';

export function Title({ s, game }: { s: Hud; game: Game }) {
  const [panel, set] = useState<Panel | null>(null);
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  const saved = s.save.run;
  const savedRow = saved?.at ? Math.min(7, Number(saved.at.split('-')[0]) + 2) : 1;
  const daily = s.save.daily[todayKey()];
  const open = (p: Panel) => { game.setHelped(); set(p); };
  const menu: [Panel, string, string][] = [['perks', '💪', 'Tu Luyện'], ['wardrobe', '🎒', 'Tủ Đồ'], ['ach', '📜', 'Bằng Khen'], ['codex', '📖', 'Sổ Tay'], ['help', '❓', 'Cách chơi'], ['settings', '⚙️', 'Cài đặt']];
  return (
    <section className="absolute inset-0 z-10 flex flex-col justify-between overflow-y-auto p-[clamp(14px,3vw,44px)]">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[58%] bg-gradient-to-r from-ink/55 to-transparent max-sm:w-full" />
      <div className="relative">
        <h1 className="font-display inked leading-[0.88] text-paper text-[clamp(40px,min(8vw,13vh),128px)]" style={sw(14)}>
          <span className="slant block">MOM'S</span>
          <span className="slant block">COMING <span className="text-glove">HOME</span></span>
        </h1>
        <p className="font-display slant mt-[1.2vh] inline-block bg-alarm px-[0.55em] pb-[0.2em] pt-[0.14em] text-[clamp(17px,min(2.8vw,4.4vh),40px)] leading-none text-paper shadow-[5px_5px_0_#0d0a14]">CHORE OVERDRIVE</p>
        <p className="inked mt-[1.4vh] max-w-[38ch] text-[clamp(13px,2vh,17px)] font-extrabold leading-snug short:hidden" style={sw(4)}>Bản roguelite: sống sót 7 ngày dọn nhà. Chủ Nhật, đối mặt trùm cuối — MẸ.</p>
      </div>

      <div className="relative mt-3 flex w-[min(440px,100%)] flex-col gap-2.5 short:mt-1 short:gap-1.5">
        <div className="flex items-stretch gap-2.5">
          {saved ? (
            <button type="button" className="btn flex-1 text-left text-[clamp(17px,2.8vh,24px)]" onClick={() => game.continueRun()} autoFocus>
              <span className="flex items-center gap-3"><Portrait id={saved.char} size={40} />Tiếp tục tuần {saved.week}<br />· {DAY_NAMES[Math.min(6, savedRow - 1)]}</span>
            </button>
          ) : (
            <button type="button" className="btn flex-1 text-left text-[clamp(19px,3.2vh,28px)] short:!py-2" onClick={() => open('setup')} autoFocus><span>🗓️ Tuần Lễ Sinh Tồn</span></button>
          )}
          {saved && <button type="button" className="btn-sm text-[13px]" onClick={() => open('setup')}>Tuần mới</button>}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="btn-sm py-2.5 text-left text-[clamp(13px,2vh,16px)]" onClick={() => game.startClassic()}>⏱️ <span className="font-display">3 Phút Huyền Thoại</span><span className="block text-[11px] opacity-70 short:hidden">Bản gốc: đạt 95% trước khi mẹ về</span></button>
          <button type="button" className="btn-sm !bg-[#ffe9a0] py-2.5 text-left text-[clamp(13px,2vh,16px)]" onClick={() => game.startWeek('daily')}>🎲 <span className="font-display">Thử Thách Hôm Nay</span><span className="block text-[11px] opacity-70 short:hidden">{daily != null ? `Kỷ lục hôm nay: ${daily} ngày` : 'Cùng 1 lịch cho cả xóm'}</span></button>
        </div>
        <nav className="grid grid-cols-6 gap-1.5 max-sm:grid-cols-3" aria-label="Menu phụ">
          {menu.map(([p, i, n]) => <button key={p} type="button" className="btn-sm flex flex-col items-center !px-1 !py-1.5 text-[11px] short:!py-0.5 short:text-[10px]" onClick={() => open(p)}><span className="text-[20px]">{i}</span>{n}</button>)}
        </nav>
        <p className="inked mt-1 text-[12px] font-extrabold max-sm:hidden short:hidden" style={sw(4)}>💡 {tip}</p>
      </div>

      <div className="absolute right-[clamp(12px,2.4vw,34px)] top-[clamp(12px,2.4vw,30px)] flex flex-col items-end gap-2">
        <span className="chip text-[16px]"><Coin size={18} /> <span className="tabular-nums">{s.save.bank}</span></span>
        {s.save.total.runs > 0 && <span className="chip text-[12px] max-sm:hidden">🏆 {s.save.total.wins} tuần thắng · 📜 {s.save.ach.length}</span>}
      </div>
      {panel && <MenuPanel panel={panel} s={s} game={game} close={() => set(null)} />}
    </section>
  );
}
