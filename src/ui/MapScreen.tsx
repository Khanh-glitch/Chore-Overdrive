import {THEMES,roomFor} from '../fusion/catalog';
import { useEffect, useState } from 'react';
import { CHAR, HEAT } from '../game/data/loadout';
import { DAY_NAMES } from '../game/data/lines';
import { MOD } from '../game/data/modifiers';
import { type Game, type Hud, xpNeed } from '../game/game';
import { NODE_INFO, type MapNode } from '../game/rogue/run';
import { BuildStrip, Coin, Hearts, Key, Portrait, WeaponChip } from './kit';

const SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const BOSS = { golem: 'Chồng Bát Đĩa', washer: 'Máy Giặt', queen: 'Gián Chúa', cooker: 'Nồi Cơm Thiu' } as const;
const BOSS_ICON = { golem: '🍽️', washer: '🌀', queen: '🪳', cooker: '🍚' } as const;
const pos = (n: MapNode, len: number) => ({ left: `${((n.row + 0.5) / 7) * 100}%`, top: `${len === 1 ? 50 : 14 + n.x * 72}%` });
const xy = (n: MapNode, len: number) => [((n.row + 0.5) / 7) * 100, len === 1 ? 50 : 14 + n.x * 72];

export function MapScreen({ s, game }: { s: Hud; game: Game }) {
  const run = s.run!;
  const [sel, setSel] = useState<string | null>(s.available.length === 1 ? s.available[0] : null);
  const all = run.map.flat();
  const byId = new Map(all.map((n) => [n.id, n]));
  const current = sel ? byId.get(sel) : null;
  const info = current ? NODE_INFO[current.kind] : null;
  const todayRow = run.at ? byId.get(run.at)!.row + 1 : 0;

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && sel && s.available.includes(sel) && (e.target as HTMLElement)?.tagName !== 'BUTTON') { e.preventDefault(); game.enterNode(sel); }
      if (/^Digit[1-4]$/.test(e.code)) { const id = s.available[Number(e.code.slice(5)) - 1]; if (id) setSel(id); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [sel, s.available, game]);

  return (
    <section className="comic-week-map absolute inset-0 z-10 flex gap-3 overflow-auto p-[clamp(8px,1.8vw,22px)] max-lg:flex-col short:!flex-row short:gap-2 short:p-1.5" aria-label="Lịch tuần">
      <div className="panel oly flex min-h-[420px] min-w-0 flex-1 flex-col short:min-h-0" style={{ animation: 'rise .3s both' }}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-[4px] border-ink bg-alarm px-4 py-2 text-paper short:px-2 short:py-0.5">
          <h2 className="font-display text-[clamp(20px,3.4vh,32px)] leading-tight short:text-[16px]">📅 LỊCH TUẦN {run.week}{run.mode === 'daily' ? ' · THỬ THÁCH' : ''}</h2>
          <span className="chip text-[12px]" title={HEAT[run.heat].desc}>🌶️ Độ khó {run.heat}: {HEAT[run.heat].name}</span>
        </header>
        <div className="min-h-0 flex-1 overflow-x-auto">
          <div className="relative h-full min-h-[300px] min-w-[620px] short:min-h-[190px] short:min-w-[460px]">
            <div className="absolute inset-x-0 top-1 grid grid-cols-7 text-center">
              {SHORT.map((d, i) => <div key={d} className={`font-display text-[15px] ${i === todayRow ? 'text-alarm' : i < todayRow ? 'text-ink/35' : 'text-ink'}`}>{d}{i === todayRow && <span className="block text-[9px] font-sans font-extrabold">HÔM NAY</span>}</div>)}
            </div>
            {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="absolute bottom-0 top-0 w-[2px] bg-rule" style={{ left: `${(i / 7) * 100}%` }} />)}
            <div className="absolute inset-x-0 bottom-0 top-9">
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {all.flatMap((n) => n.next.map((id) => {
                  const m = byId.get(id)!, a = xy(n, run.map[n.row].length), b = xy(m, run.map[m.row].length);
                  const walked = run.path.includes(n.id) && run.path.includes(id), open = run.at === n.id && s.available.includes(id);
                  return <line key={n.id + id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={walked ? '#ff2e3c' : open ? '#0d0a14' : '#9a8f9f'} strokeWidth={walked ? 5 : open ? 3.5 : 2} strokeDasharray={walked ? undefined : '7 6'} vectorEffect="non-scaling-stroke" />;
                }))}
              </svg>
              {all.map((n) => {
                const ni = NODE_INFO[n.kind], avail = s.available.includes(n.id), done = run.path.includes(n.id), here = run.at === n.id;
                const physical=['clean','elite','boss','mom'].includes(n.kind), room=THEMES[roomFor(n,run)];
                const big = n.kind === 'mom' || n.kind === 'boss';
                return (
                  <button key={n.id} type="button" disabled={!avail} onClick={() => setSel(n.id)} onDoubleClick={() => avail && game.enterNode(n.id)} title={physical?room.name+" · "+ni.desc:ni.desc} aria-label={`${DAY_NAMES[n.row]}: ${ni.name}`}
                    className={`${physical?"comic-map-door":""} absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[4px] border-ink shadow-[3px_4px_0_#0d0a14] transition-transform ${big ? 'size-[70px] text-[34px] short:size-[48px] short:text-[22px]' : 'size-[54px] text-[26px] short:size-[36px] short:text-[18px]'} ${avail ? 'hover:scale-110' : ''} ${sel === n.id ? 'scale-[1.18] ring-4 ring-glove' : ''} ${!avail && !done ? 'opacity-75' : ''}`}
                    style={{ ...pos(n, run.map[n.row].length), borderRadius:physical?"6px 6px 2px 2px":undefined,borderBottomColor:physical&&!done?room.col:undefined,background:done?"#e9dfcf":physical?room.col:ni.col, animation: avail && sel !== n.id ? 'ring-pulse 1.2s infinite' : undefined }}>
                    <span style={{ animation: avail ? 'wiggle 1.4s infinite' : undefined }} className={done ? 'opacity-40 grayscale' : ''}>{n.kind === 'boss' && n.boss ? BOSS_ICON[n.boss] : ni.icon}</span>
                     {physical&&!done&&!big&&<span className="fusion-room-tab" style={{background:room.col}}>{room.ic}</span>}
                    {physical&&!done&&<i className="comic-doorknob"/>}{done && <span className="absolute -bottom-1 -right-1 text-[20px]">✅</span>}
                    {here && <span className="absolute -top-8"><Portrait id={run.char} size={32} /></span>}
                    {n.mod && !done && <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full border-2 border-ink bg-paper text-[13px]" title={MOD[n.mod].name}>{MOD[n.mod].icon}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <footer className="flex min-h-[96px] flex-wrap items-center gap-3 border-t-[4px] border-ink bg-paper px-4 py-2.5 short:min-h-0 short:gap-2 short:px-2 short:py-1">
          {current && info ? (
            <>
              <span className="tile size-14 shrink-0 text-[30px] short:hidden" style={{ background: info.col }}>{current.kind === 'boss' && current.boss ? BOSS_ICON[current.boss] : info.icon}</span>
              <div className="min-w-[200px] flex-1">
                <h3 className="font-display text-[18px] leading-tight">{DAY_NAMES[current.row]} · {info.name}{current.boss ? `: ${BOSS[current.boss]}` : ''}</h3>
                <p className="text-[13px] font-bold leading-snug short:text-[11px]">{info.desc}</p>
                {['clean','elite','boss','mom'].includes(current.kind)&&<b className="fusion-door" style={{borderColor:THEMES[roomFor(current,run)].col}}>{THEMES[roomFor(current,run)].ic} {THEMES[roomFor(current,run)].name}</b>}
                {current.mod && <p className="text-[12px] font-extrabold text-pen">{MOD[current.mod].icon} {MOD[current.mod].name}: {MOD[current.mod].desc}</p>}
              </div>
              {s.available.includes(current.id) && <button type="button" className="btn text-[20px]" onClick={() => game.enterNode(current.id)} autoFocus><span>{current.kind === 'mom' ? 'Mở cửa…' : 'Vào việc!'}</span></button>}
            </>
          ) : <p className="w-full text-center text-[14px] font-extrabold">👆 Chọn một việc cho {DAY_NAMES[todayRow] ?? 'hôm nay'} <span className="pointer-coarse:hidden">(<Key>1</Key> <Key>2</Key> <Key>3</Key> rồi <Key>Enter</Key>)</span></p>}
        </footer>
      </div>

      <aside className="panel flex w-[290px] shrink-0 flex-col gap-2.5 p-3 max-lg:w-full short:!w-[200px] short:gap-1.5 short:overflow-y-auto short:p-2" style={{ animation: 'rise .4s both' }}>
        <div className="flex items-center gap-3">
          <Portrait id={run.char} size={62} />
          <div><b className="font-display block text-[18px] leading-tight">{CHAR[run.char].name}</b><Hearts hp={s.hp} max={s.hpMax} size={18} /></div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[12px]">
          <span className="chip"><Coin /> {s.coins}</span>
          <WeaponChip id={run.weapon} />
          {s.special > 0 && <span className="chip">🎫 {s.special}</span>}
          {run.rerolls > 0 && <span className="chip">🔁 {run.rerolls}</span>}
        </div>
        <div>
          <div className="flex justify-between text-[11px] font-extrabold"><span>Cấp {run.level}</span><span>{Math.floor(run.xp)}/{xpNeed(run.level)} KN</span></div>
          <div className="h-2.5 border-2 border-ink bg-ink/15"><div className="h-full bg-[#4fd2e8]" style={{ width: `${Math.min(100, (run.xp / xpNeed(run.level)) * 100)}%` }} /></div>
        </div>
        {current&&info&&<section data-donor-door="zip3" className="donor-door-preview">{['clean','elite','boss','mom'].includes(current.kind)?<><div className="relative w-full border-[6px] border-b-0 border-ink px-3 pb-3 pt-3 text-center" style={{background:THEMES[roomFor(current,run)].col}}><span className="pointer-events-none absolute inset-[9px] border-[3px] border-ink/35" aria-hidden/><span className="absolute right-4 top-1/2 size-4 rounded-full border-[3px] border-ink bg-glove" aria-hidden/><span className="relative mx-auto block w-[88%] -rotate-1 border-[3px] border-ink bg-paper px-2 pb-1.5 pt-1 text-ink"><b className="font-display block text-[clamp(16px,1.65vw,22px)] font-normal leading-tight">{THEMES[roomFor(current,run)].name}</b><span className="block text-[12.5px] leading-tight">{THEMES[roomFor(current,run)].note}</span></span><span className="sticker relative my-[1.2vh] block text-[clamp(36px,7.6vh,70px)] leading-none">{THEMES[roomFor(current,run)].ic}</span><span className="relative mx-auto mt-1 block w-[86%] rotate-[1.4deg] bg-[#fff2a8] px-3 pb-2 pt-1.5 text-ink shadow-[3px_3px_0_rgb(13_10_20/.5)]"><b className="block text-[14.5px] font-extrabold leading-tight">{current.mod?MOD[current.mod].icon+' '+MOD[current.mod].name:info.icon+' '+info.name}</b><span className="mt-0.5 block text-[12.5px] leading-snug">{current.mod?MOD[current.mod].desc:info.desc}</span></span></div><div className="w-full border-[4px] border-ink bg-[#7a4a34] px-2 py-1.5 text-[14px] font-extrabold leading-tight text-paper text-center">{info.icon} {info.name}</div></>:<section className="comic-destination"><small>ĐỊA ĐIỂM ĐÃ CHỌN</small><b>{info.name}</b><p>{info.desc}</p></section>}</section>}
        <div className="scroll-y min-h-0 flex-1 overflow-visible short:hidden">
          <h4 className="mb-1 text-[12px] font-extrabold uppercase opacity-70">Đồ nghề đang có</h4>
          <BuildStrip ups={s.ups} relics={s.relics} size={36} tip="down" />
        </div>
        <p className="text-[11px] font-bold opacity-70">Đã qua {run.daysWon}/{run.days} ngày sạch · {run.cleaned} món đã dọn</p>
        <div className="flex gap-2">
          <button type="button" className="btn-sm flex-1 text-[12px]" onClick={() => game.quitToTitle()}>🏠 {run.mode === 'week' ? 'Lưu & về menu' : 'Về menu'}</button>
          <button type="button" className="btn-sm text-[12px]" onClick={() => game.abandon()}>Bỏ tuần</button>
        </div>
      </aside>
    </section>
  );
}
