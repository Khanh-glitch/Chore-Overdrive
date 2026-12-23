import { useEffect, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import { useHud } from '../game/store';
import { ACHIEVEMENTS, WEAPONS, meta } from '../game/meta';
import { RARITY, UPS, type UpId } from '../game/upgrades';
import { Btn, Coins, Face, clock, useGame, useMeta, useT } from './kit';
import { Help, Settings } from './menus';

/* ------------------------------------------------------------------ level-up cards */
export function Pick() {
  const g = useGame();
  const t = useT();
  const vi = useHud((s) => s.lang) === 'vi';
  const picks = useHud((s) => s.picks), owned = useHud((s) => s.upgrades), rerolls = useHud((s) => s.rerolls), level = useHud((s) => s.level);
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-ink/55 p-3">
      <div className="anim-slam -rotate-2 rounded-xl border-[3px] border-ink bg-sun px-6 py-1 font-display text-xl text-ink shadow-[5px_5px_0_var(--color-ink)] sm:text-3xl">⬆️ {t('LÊN CẤP', 'LEVEL UP')} {level}!</div>
      <div className="flex w-full max-w-3xl flex-col items-stretch justify-center gap-3 sm:flex-row">
        {picks.map((id, i) => {
          const u = UPS[id], lv = owned[id] ?? 0, r = RARITY[u.rarity];
          return (
            <button key={id} type="button" onClick={() => g?.choose(id)} style={{ animationDelay: `${i * 0.08}s` }} className={cn('btn anim-pop pointer-events-auto flex flex-1 items-center gap-3 overflow-hidden rounded-2xl p-0 text-left sm:max-w-60 sm:flex-col sm:items-stretch sm:text-center', u.rarity === 'legend' && 'anim-flame ring-4 ring-sun')}>
              <div className="halftone relative flex w-24 shrink-0 items-center justify-center self-stretch py-3 sm:w-auto sm:py-5" style={{ backgroundColor: r.color }}>
                <span className="text-4xl drop-ink sm:text-6xl">{u.icon}</span>
                <span className="absolute left-1 top-1 hidden rounded border-2 border-ink bg-paper px-1.5 text-[10px] sm:block">{i + 1}</span>
                <span className="absolute right-1 top-1 rounded border-2 border-ink bg-ink px-1 text-[10px] text-paper">{vi ? r.vi : r.en}</span>
              </div>
              <div className="flex flex-1 flex-col gap-1 p-2 sm:p-3">
                <p className="font-display text-sm leading-tight sm:text-base">{(vi ? u.vi : u.en)[0]}</p>
                <p className="font-sans text-xs font-bold opacity-75">{(vi ? u.vi : u.en)[1]}</p>
                <div className="mt-auto flex items-center gap-1 pt-1 sm:justify-center">
                  {lv === 0 && u.max > 1 && <span className="rounded bg-slipper px-1.5 text-[10px] text-paper">{t('MỚI', 'NEW')}</span>}
                  {Array.from({ length: u.max }, (_, k) => <span key={k} className={cn('h-2 w-4 rounded-sm border border-ink', k < lv ? 'bg-ink' : k === lv ? 'bg-sun anim-flame' : 'bg-white')} />)}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex gap-3">
        <Btn tone="grape" disabled={rerolls <= 0} onClick={() => g?.reroll()}>🔁 {t('Đổi thẻ', 'Reroll')} ({rerolls})</Btn>
        <Btn onClick={() => g?.skipPick()}>⏭️ {t('Bỏ qua +15🪙', 'Skip +15🪙')}</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pause */
export function Pause() {
  const g = useGame();
  const t = useT();
  const vi = useHud((s) => s.lang) === 'vi';
  const owned = useHud((s) => s.upgrades);
  const [sheet, setSheet] = useState<null | 'settings' | 'help'>(null);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/60 p-3">
      <div className="panel anim-pop flex max-h-full w-full max-w-lg flex-col gap-3 rounded-2xl p-4">
        <h2 className="text-center font-display text-3xl">⏸️ {t('TẠM DỪNG', 'PAUSED')}</h2>
        <p className="text-center text-xs font-bold opacity-60">{t('Mẹ cũng tạm dừng. Tin tôi đi.', 'Mum is paused too. Trust me.')}</p>
        <div className="scrollbar-thin max-h-40 overflow-y-auto">
          {Object.entries(owned).map(([id, lv]) => (
            <div key={id} className="flex items-center gap-2 border-b-2 border-ink/10 py-1 text-xs font-bold">
              <span className="text-lg">{UPS[id as UpId].icon}</span>
              <span className="flex-1">{(vi ? UPS[id as UpId].vi : UPS[id as UpId].en)[0]}</span>
              <span className="font-display">×{lv}</span>
            </div>
          ))}
        </div>
        <Btn tone="sun" big onClick={() => g?.pause(false)}>▶ {t('Chơi tiếp', 'Resume')}</Btn>
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={() => setSheet('settings')}>⚙️ {t('Cài đặt', 'Settings')}</Btn>
          <Btn onClick={() => setSheet('help')}>❓ {t('Cách chơi', 'Help')}</Btn>
        </div>
        <Btn tone="red" onClick={() => g?.quit()}>🚪 {t('Bỏ nhà ra đi (về menu)', 'Run away (menu)')}</Btn>
      </div>
      {sheet === 'settings' && <Settings onClose={() => setSheet(null)} />}
      {sheet === 'help' && <Help onClose={() => setSheet(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ between days */
export function DayShop() {
  const g = useGame();
  const t = useT();
  const report = useHud((s) => s.report), shop = useHud((s) => s.shop), coins = useHud((s) => s.coins), hp = useHud((s) => s.hp), maxHp = useHud((s) => s.maxHp), counts = useHud((s) => s.counts);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.code === 'Enter') g?.nextDay(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [g]);
  return (
    <div className="scrollbar-thin absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-ink/70 p-3">
      <div className="my-auto grid w-full max-w-4xl gap-3 md:grid-cols-[17rem_1fr]">
        {report && (
          <div className="panel anim-slide-l relative rounded-xl p-4 md:-rotate-1">
            <p className="border-b-[3px] border-ink pb-1 text-center font-display text-sm">📋 {t('PHIẾU CHẤM CỦA MẸ', "MUM'S REPORT CARD")}</p>
            <p className="mt-1 text-center text-xs font-extrabold opacity-60">{t('Ngày', 'Day')} {report.day}</p>
            <div className="my-2 flex justify-center"><Face k={report.pass ? 'momJoy' : 'momAngry'} className="h-28 w-28 rounded-full border-[3px] border-ink" /></div>
            <div className={cn('anim-stamp absolute right-2 top-16 rounded-lg border-4 px-2 py-1 font-display text-xl', report.pass ? 'border-[#1f8f4a] text-[#1f8f4a]' : 'border-slipper text-slipper')}>{report.pass ? (report.perfect ? t('XUẤT SẮC', 'PERFECT') : t('ĐẠT', 'PASS')) : t('TRƯỢT', 'FAIL')}</div>
            <div className="space-y-1 text-sm font-bold">
              <p className="flex justify-between"><span>✨ {t('Độ sạch', 'Clean')}</span><span className={report.clean >= report.goal ? 'text-[#1f8f4a]' : 'text-slipper'}>{report.clean}% / {report.goal}%</span></p>
              <p className="flex justify-between"><span>⏱️ {t('Xong sớm', 'Early')}</span><span>{report.pass ? `${report.early}s` : '—'}</span></p>
              <p className="flex justify-between"><span>☝️ {t('Mẹ đã đếm', 'Counts')}</span><span>{report.counts}/3</span></p>
              <p className="flex justify-between font-display"><span>{t('Thưởng', 'Reward')}</span><span>+{report.coins}🪙</span></p>
            </div>
            <p className="mt-2 rounded-lg border-2 border-dashed border-ink p-2 text-center text-xs font-extrabold italic">{report.pass ? report.quote : t('“Đừng để mẹ phải đếm đến ba!”', '"Do not make me count to three!"')}</p>
          </div>
        )}
        <div className="panel anim-slide-r rounded-xl p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-lg">🛒 {t('CHỢ CHIỀU', 'EVENING MARKET')}</p>
            <div className="flex items-center gap-2 text-sm font-extrabold"><span>❤️ {hp}/{maxHp}</span><Coins n={coins} /></div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {shop.map((it) => (
              <div key={it.id} className={cn('flex items-center gap-2 rounded-xl border-[3px] border-ink p-2', it.bought ? 'bg-ink/10' : 'bg-white')}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink text-2xl" style={{ background: it.up ? RARITY[UPS[it.up].rarity].color : '#ffe08a' }}>{it.icon}</span>
                <div className="min-w-0 flex-1"><p className="font-display text-xs leading-tight">{it.name}</p><p className="line-clamp-2 text-[10px] font-bold opacity-70">{it.desc}</p></div>
                <Btn tone="sun" disabled={it.bought || coins < it.cost || (it.id === 'heal' && hp >= maxHp) || (it.id === 'sorry' && counts === 0)} onClick={() => g?.buy(it.id)} className="px-2 py-1 text-xs">{it.bought ? '✓' : `${it.cost}🪙`}</Btn>
              </div>
            ))}
          </div>
          {report && (
            <p className="mt-3 rounded-lg border-2 border-ink bg-ink px-3 py-1.5 text-center text-xs font-extrabold text-paper">
              {(() => { const next = report.pass ? report.day + 1 : report.day; return next % 3 === 0 ? <span className="text-sun">👑 {t('DỰ BÁO: ngày mai có TRÙM. Chuẩn bị tinh thần!', 'FORECAST: a BOSS tomorrow. Brace yourself!')}</span> : <>🔮 {t(`Ngày ${next}: rác nhiều hơn, gián đông hơn. Trùm kế ở ngày ${Math.ceil(next / 3) * 3}.`, `Day ${next}: more mess, more roaches. Next boss on day ${Math.ceil(next / 3) * 3}.`)}</>; })()}
            </p>
          )}
          <Btn tone="red" big onClick={() => g?.nextDay()} className="mt-3 w-full">{report?.pass ? t(`SANG NGÀY ${report.day + 1} ▶`, `DAY ${report.day + 1} ▶`) : t('LÀM LẠI NGÀY NÀY ▶', 'RETRY THE DAY ▶')}</Btn>
          <p className="mt-1 text-center text-[11px] font-bold opacity-50">Enter ⏎</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ end of run */
function Count({ to }: { to: number }) {
  const [v, setV] = useState(0);
  const g = useGame();
  const ticked = useRef(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const f = (now: number) => { const k = Math.min(1, (now - t0) / 1400), e = 1 - (1 - k) ** 3; setV(Math.round(to * e)); if (now - ticked.current > 70 && k < 1) { ticked.current = now; g?.sfx.tick(); } if (k < 1) raf = requestAnimationFrame(f); else g?.sfx.ding(); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [to, g]);
  return <>{v.toLocaleString('vi-VN')}</>;
}

/** the carrot: whatever you are closest to unlocking */
function NextGoal() {
  const t = useT();
  const vi = useHud((s) => s.lang) === 'vi';
  const weapon = WEAPONS.filter((w) => !meta.weapons.includes(w.id)).sort((a, b) => a.cost - b.cost)[0];
  const ach = ACHIEVEMENTS.filter((a) => !meta.ach[a.id]).map((a) => ({ a, k: a.prog(meta.stats)[0] / a.prog(meta.stats)[1] })).sort((x, y) => y.k - x.k)[0];
  const lines: [string, number][] = [];
  if (weapon) lines.push([meta.coins >= weapon.cost && !(weapon.unlockDay && meta.stats.maxDay < weapon.unlockDay) ? t(`${weapon.icon} Đủ tiền mua ${weapon.vi[0]} rồi đó!`, `${weapon.icon} You can afford ${weapon.en[0]}!`) : weapon.unlockDay && meta.stats.maxDay < weapon.unlockDay ? t(`${weapon.icon} Đến ngày ${weapon.unlockDay} để mở ${weapon.vi[0]}`, `${weapon.icon} Reach day ${weapon.unlockDay} for ${weapon.en[0]}`) : t(`${weapon.icon} Còn ${weapon.cost - meta.coins}🪙 nữa là có ${weapon.vi[0]}`, `${weapon.icon} ${weapon.cost - meta.coins}🪙 to ${weapon.en[0]}`), Math.min(1, meta.coins / Math.max(1, weapon.cost))]);
  if (ach) lines.push([`${ach.a.icon} ${(vi ? ach.a.vi : ach.a.en)[0]} · ${ach.a.prog(meta.stats).join('/')}`, ach.k]);
  if (!lines.length) return null;
  return (
    <div className="mt-2 space-y-1.5">
      <p className="text-[10px] font-extrabold uppercase opacity-50">{t('Sắp đạt được rồi…', 'So close…')}</p>
      {lines.map(([text, k]) => (
        <div key={text}>
          <p className="text-xs font-extrabold">{text}</p>
          <div className="h-2 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-gradient-to-r from-ember to-sun" style={{ width: `${k * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export function Results() {
  const g = useGame();
  const t = useT();
  const r = useHud((s) => s.result);
  useMeta();
  if (!r) return null;
  const endless = r.mode !== 'classic';
  const title = endless ? t(`SỐNG SÓT ĐẾN NGÀY ${r.day}`, `SURVIVED TO DAY ${r.day}`) : r.win ? t('MẸ HÀI LÒNG!', 'MUM IS PLEASED!') : t('ĂN DÉP RỒI…', 'SLIPPERED…');
  const face = r.win || (endless && r.day >= 5) ? 'momJoy' : 'momAngry';
  const stats: [string, string | number][] = [
    [t('Đã dọn', 'Cleaned'), endless ? r.cleaned : `${Math.round(r.cleaned)}%`], [t('Combo max', 'Max combo'), r.combo], [t('Hạ quái', 'Kills'), r.kills], [t('Trùm', 'Bosses'), r.bosses],
    [t('Né đẹp', 'Perfects'), r.perfects], [t('Bí thuật', 'Ultimates'), r.ults], [t('Cấp', 'Level'), r.level], endless ? [t('Sống đến', 'Reached'), `${t('Ngày', 'Day')} ${r.day}`] : [r.win ? t('Còn dư', 'Time left') : t('Còn sót', 'Left'), r.win ? clock(r.time) : r.left],
  ];
  return (
    <div className="scrollbar-thin absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-gradient-to-l from-ink/90 via-ink/55 to-ink/20 p-3 pt-6 md:justify-end md:pr-10">
      <div className="panel anim-slide-r relative my-auto w-full max-w-md rounded-2xl p-4 [@media(max-height:620px)]:p-3">
        <div className="flex items-center gap-3">
          <Face k={face} className="h-16 w-16 rounded-full border-[3px] border-ink" />
          <div className="min-w-0 flex-1 pr-20">
            <h2 className="font-display text-base leading-tight sm:text-xl">{title}</h2>
            <p className="text-xs font-bold opacity-60">{r.mode === 'daily' ? t('Thử thách hôm nay', 'Daily challenge') : r.mode === 'endless' ? t('Chủ Nhật Vô Tận', 'Endless Sunday') : `${t('Ca', 'Shift')} ${r.minutes}′`}</p>
          </div>
        </div>
        <div className="anim-stamp absolute -right-3 -top-4 flex h-24 w-24 items-center justify-center rounded-full border-[5px] border-slipper bg-paper font-display text-3xl text-slipper shadow-[4px_4px_0_var(--color-ink)]">{r.rank}</div>
        <div className="halftone my-3 rounded-xl border-[3px] border-ink bg-sun py-2 text-center [@media(max-height:620px)]:my-1.5 [@media(max-height:620px)]:py-1">
          <p className="font-display text-4xl [@media(max-height:620px)]:text-2xl"><Count to={r.score} /></p>
          <p className="text-xs font-extrabold">{r.record ? '🎉 ' + t('KỶ LỤC MỚI!!!', 'NEW RECORD!!!') : `${t('Kỷ lục', 'Best')}: ${r.best.toLocaleString('vi-VN')}`}</p>
        </div>
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {stats.map(([k, v]) => <div key={k} className="rounded-lg border-2 border-ink bg-white px-1 py-1"><p className="font-display text-sm">{v}</p><p className="text-[9px] font-extrabold uppercase opacity-60">{k}</p></div>)}
        </div>
        {Object.keys(r.upgrades).length > 0 && <div className="mt-2 flex flex-wrap justify-center gap-1">{Object.entries(r.upgrades).map(([id, lv]) => <span key={id} className="rounded-md border-2 border-ink px-1 text-sm" style={{ background: RARITY[UPS[id as UpId].rarity].color }}>{UPS[id as UpId].icon}{lv! > 1 ? lv : ''}</span>)}</div>}
        <div className="mt-3 flex items-center justify-between rounded-xl border-[3px] border-ink bg-white px-3 py-1.5">
          <span className="text-sm font-extrabold">{t('Xu kiếm được', 'Coins earned')}: +{r.coins}</span><Coins n={meta.coins} />
        </div>
        <NextGoal />
        <Btn tone="red" big onClick={() => g?.start(r.mode, r.minutes)} className="anim-heart mt-3 w-full">🔥 {t('CHƠI LẠI NGAY', 'ONE MORE RUN')}</Btn>
        <Btn onClick={() => g?.title()} className="mt-2 w-full">🏠 {t('Về menu / mua đồ', 'Menu / shop')}</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ cinematic overlays */
export function TitleCardView() {
  const card = useHud((s) => s.card);
  if (!card) return null;
  const bg = { boss: 'from-[#2a1038] via-[#5b2a8a] to-[#2a1038]', mom: 'from-[#4a0d10] via-[#c01c24] to-[#4a0d10]', evo: 'from-[#8a4a00] via-[#ff9a1a] to-[#8a4a00]', day: 'from-[#12343a] via-[#2f7780] to-[#12343a]' }[card.tone];
  return (
    <div key={card.id} className="pointer-events-none absolute inset-x-0 top-[62%] z-20 flex justify-center">
      <div className={cn('anim-slam halftone-light w-[108%] border-y-[5px] border-ink bg-gradient-to-r py-2 text-center shadow-[0_8px_0_var(--color-ink)] sm:py-3', bg)}>
        <p className="text-[11px] font-extrabold tracking-[.3em] text-sun sm:text-sm">{card.kicker}</p>
        <p className="outline-text font-display text-3xl leading-tight text-paper sm:text-6xl">{card.name}</p>
        <p className="text-xs font-bold italic text-paper/90 sm:text-base">{card.sub}</p>
      </div>
    </div>
  );
}

export function ComicView() {
  const c = useHud((s) => s.comic);
  const t = useT();
  if (!c) return null;
  if (c.kind === 'count') {
    const n = Number(c.lines[0]);
    return (
      <div key={c.id} className="pointer-events-none absolute left-3 top-1/4 z-20 flex flex-col items-center gap-1">
        <span className="anim-slam outline-text font-display text-8xl leading-none text-sun drop-ink sm:text-[11rem]">{n}</span>
        <span className="-mt-2 flex gap-1 text-3xl sm:text-5xl">{Array.from({ length: n }, (_, i) => <span key={i} className="anim-pop" style={{ animationDelay: `${i * 0.12}s` }}>☝️</span>)}</span>
        <span className="rounded border-[3px] border-ink bg-slipper px-3 font-display text-paper">{c.title} {n}/3</span>
      </div>
    );
  }
  if (c.kind === 'neighbor') {
    return (
      <div key={c.id} className="pointer-events-none absolute right-2 top-[10%] z-20 w-[min(80vw,21rem)]">
        <div className="panel anim-slide-r rotate-2 overflow-hidden rounded-lg">
          <p className="bg-ink px-2 py-1 text-center font-display text-sm text-sun">✨ {c.title} ✨</p>
          <div className="relative flex h-32 items-center justify-center overflow-hidden bg-[#ffe9a8]">
            <div className="absolute h-72 w-72 bg-[repeating-conic-gradient(#ffc928_0_8deg,transparent_8deg_18deg)]" style={{ animation: 'spin-slow 9s linear infinite' }} />
            <Face k="heroHappy" className="relative h-28 w-28 rounded-full border-[3px] border-ink brightness-125 sepia saturate-[3]" />
            <span className="absolute left-6 top-2 text-3xl anim-bob">🎓</span><span className="absolute right-6 top-3 text-3xl anim-bob">💰</span><span className="absolute bottom-1 right-10 text-2xl anim-bob">🏆</span>
          </div>
          <p className="p-2 text-center text-sm font-extrabold italic">{c.lines.join(' ')}</p>
        </div>
      </div>
    );
  }
  if (c.kind === 'csi') {
    return (
      <div key={c.id} className="pointer-events-none absolute inset-0 z-20">
        <div className="absolute inset-6 border-2 border-soap/60" />
        <div className="absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-soap/80" style={{ animation: 'bob 1s ease-in-out infinite' }} />
        <div className="panel-dark anim-slide-l absolute left-8 top-[16%] rounded-lg p-3 font-mono text-xs">
          <p className="font-display text-soap">🔬 {c.title}</p>
          {c.lines.map((l) => <p key={l}>▸ {l}</p>)}
          <p className="anim-flame text-sun">▸ {t('Đang đếm hạt bụi…', 'Counting dust particles…')}</p>
        </div>
      </div>
    );
  }
  return (
    <div key={c.id} className="pointer-events-none absolute right-3 top-[14%] z-20 max-w-xs">
      <div className="panel anim-slide-r flex rotate-1 items-center gap-3 rounded-2xl p-3">
        <Face k="momJoy" className="h-14 w-14 shrink-0 rounded-full border-[3px] border-ink" />
        <div><p className="font-display text-xs text-slipper">{c.title}</p><p className="text-sm font-extrabold italic">{c.lines[0]}</p></div>
      </div>
    </div>
  );
}

export function Phone() {
  const t = useT();
  const phone = useHud((s) => s.phone);
  if (!phone) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-4 z-20 w-72 -translate-x-1/2">
      <div className="panel-dark anim-pop rounded-3xl p-3">
        <div className="flex items-center gap-3">
          <Face k="momAngry" className="h-14 w-14 rounded-full border-[3px] border-paper anim-wiggle" />
          <div><p className="text-xs font-bold text-soap">📞 {t('Cuộc gọi đến…', 'Incoming call…')}</p><p className="font-display text-xl">{t('MẸ YÊU ❤️', 'MUM ❤️')}</p><p className="text-[11px] font-bold text-sun">{t('(nhỡ 17 cuộc)', '(17 missed calls)')}</p></div>
        </div>
      </div>
    </div>
  );
}

export function BannerView() {
  const b = useHud((s) => s.banner);
  if (!b) return null;
  const tone = { jutsu: 'bg-grape', wave: 'bg-ember', king: 'bg-[#4c2f66]', mom: 'bg-slipper', good: 'bg-teal' }[b.tone];
  return (
    <div key={b.id} className="pointer-events-none absolute inset-x-0 top-[24%] z-20 flex justify-center">
      <div className={cn('anim-banner halftone-light border-y-[4px] border-ink px-10 py-1.5 text-center shadow-[6px_6px_0_var(--color-ink)]', tone)}>
        <p className="outline-thin font-display text-xl text-paper sm:text-3xl">{b.title}</p>
        {b.sub && <p className="text-xs font-extrabold text-paper sm:text-sm">{b.sub}</p>}
      </div>
    </div>
  );
}

export function Toasts() {
  const toasts = useHud((s) => s.toasts);
  return (
    <div className="pointer-events-none absolute left-2 top-32 z-40 flex flex-col gap-2 sm:left-4 sm:top-36">
      {toasts.map((x) => (
        <div key={x.id} className="panel anim-slide-l flex items-center gap-2 rounded-xl px-3 py-1.5">
          <span className="text-2xl">{x.icon}</span>
          <div><p className="font-display text-xs">{x.title}</p><p className="text-[11px] font-bold opacity-70">{x.sub}</p></div>
        </div>
      ))}
    </div>
  );
}

export function Skip() {
  const g = useGame();
  const t = useT();
  const skip = useHud((s) => s.skip), phase = useHud((s) => s.phase);
  if (!skip || (phase !== 'cut' && phase !== 'intro' && phase !== 'mom')) return null;
  return <Btn onClick={() => g?.skip()} className="absolute bottom-4 right-4 z-30 opacity-80">{t('Bỏ qua', 'Skip')} ⏭</Btn>;
}

/* ------------------------------------------------------------------ touch */
export function Touch() {
  const g = useGame();
  const [on] = useState(() => typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window));
  const near = useHud((s) => s.near);
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, ox: 0, oy: 0, a: false });
  const id = useRef<number | null>(null);
  type TouchAction = 'attack' | 'mop' | 'dash' | 'use';
  const active = useRef(new Map<TouchAction, number>());
  useEffect(() => {
    if (!on || !g) return;
    const actions = active.current;
    return () => {
      id.current = null;
      g.input.touch.x = g.input.touch.y = 0;
      for (const action of actions.keys()) g.input.release(action);
      actions.clear();
    };
  }, [g, on]);
  if (!on || !g) return null;
  const move = (x: number, y: number, ox: number, oy: number) => {
    let dx = (x - ox) / 50, dy = (y - oy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    g.input.touch.x = dx; g.input.touch.y = dy; setKnob({ x: dx, y: dy, ox, oy, a: true });
  };
  const end = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    g.input.touch.x = g.input.touch.y = 0;
    setKnob((k) => ({ ...k, a: false, x: 0, y: 0 }));
  };
  const press = (action: TouchAction) => {
    const release = (e: React.PointerEvent) => {
      if (active.current.get(action) !== e.pointerId) return;
      active.current.delete(action);
      g.input.release(action);
    };
    return {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (active.current.has(action)) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current.set(action, e.pointerId);
        g.sfx.unlock();
        g.input.press(action);
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
    };
  };
  const B = 'pointer-events-auto touch-none flex items-center justify-center rounded-full border-[3px] border-ink font-display shadow-[3px_3px_0_var(--color-ink)] active:scale-90';
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div ref={base} className="pointer-events-auto touch-none absolute bottom-24 left-0 h-[45%] w-[42%] [@media(max-height:560px)]:bottom-0 [@media(max-height:560px)]:h-[62%] [@media(max-height:560px)]:w-[32%]"
        onPointerDown={(e) => { if (id.current !== null) return; id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX, e.clientY, e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (id.current === e.pointerId) move(e.clientX, e.clientY, knob.ox, knob.oy); }}
        onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        {knob.a && base.current && (
          <div className="absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-paper/70 bg-ink/30" style={{ left: knob.ox - base.current.getBoundingClientRect().left, top: knob.oy - base.current.getBoundingClientRect().top }}>
            <div className="absolute left-1/2 top-1/2 h-11 w-11 rounded-full border-[3px] border-ink bg-sun" style={{ transform: `translate(calc(-50% + ${knob.x * 34}px), calc(-50% + ${knob.y * 34}px))` }} />
          </div>
        )}
      </div>
      <div className="absolute bottom-28 right-3 h-44 w-44 [@media(max-height:560px)]:bottom-3 [@media(max-height:560px)]:scale-90">
        <button type="button" aria-label="Quét / Sweep" {...press('attack')} className={cn(B, 'absolute bottom-0 right-0 h-20 w-20 bg-sun text-3xl text-ink')}>🧹</button>
        <button type="button" aria-label="Lau / Mop" {...press('mop')} className={cn(B, 'absolute bottom-2 right-24 h-16 w-16 bg-soap text-2xl text-ink')}>💧</button>
        <button type="button" aria-label="Lướt / Dash" {...press('dash')} className={cn(B, 'absolute bottom-24 right-3 h-16 w-16 bg-paper text-2xl text-ink')}>💨</button>
        {near === 'cat' && <button type="button" aria-label="Vuốt mèo / Pet the cat" {...press('use')} className={cn(B, 'absolute bottom-24 right-24 h-14 w-14 bg-[#ff9ac8] text-2xl')}>🐈</button>}
      </div>
    </div>
  );
}
