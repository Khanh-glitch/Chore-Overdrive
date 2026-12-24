import { useEffect, useRef, type PointerEvent } from 'react';
import type { Btn } from '../game/core/input';
import { CHAR } from '../game/data/loadout';
import { COMBO_WORDS, DAY_NAMES } from '../game/data/lines';
import { MOD } from '../game/data/modifiers';
import { elemCount } from '../game/data/upgrades';
import { SPECIALS, STAGES, ULTS, type Game, type Hud } from '../game/game';
import { BuildStrip, Coin, Hearts, Key, mmss, Portrait, sw } from './kit';
import { Markers, Radar } from './Radar';

const Slipper = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 20" className={className} aria-hidden>
    <path d="M3 11c0-5 6-6 12-5 6 0 10-3 16-3 5 0 7 3 7 7s-3 7-8 7c-6 0-10-2-15-2-7 0-12 1-12-4z" fill="#f6e7ba" stroke="#0d0a14" strokeWidth="2.4" />
    <path d="M18 5c3-3 9-4 13-2 2 4 2 9-1 13-5 0-9-1-12-2 2-3 2-6 0-9z" fill="#c39a70" stroke="#0d0a14" strokeWidth="2.4" />
  </svg>
);

const ICON = [
  <path key="0" d="M12 3c6 0 9 4 9 8s-3 7-8 7-7-3-7-6 2-5 5-5 4 2 4 4-1 3-3 3" />,
  <path key="1" d="M2 18c4 0 4-3 6-7s6-7 10-6c3 1 4 4 2 6-1-2-4-2-5 0-1 3 2 5 7 5M2 21h20" />,
  <path key="2" d="M4 16c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4zM6 12c0-2 3-4 6-4s6 2 6 4M8 8c0-2 2-3 4-3s4 1 4 3" />,
];

function Clock({ s }: { s: Hud }) {
  const hot = s.time <= (s.mode === 'classic' ? 30 : 15), k = Math.min(1, Math.max(0, 1 - s.time / (s.duration || 180)));
  const mod = s.mod ? MOD[s.mod] : null;
  return (
    <div className="safe-top absolute left-1/2 w-[clamp(170px,24vw,280px)] -translate-x-1/2 text-center max-sm:w-[140px]">
      {s.mode !== 'classic' && (
        <div className="inked -mb-1 text-[12px] font-extrabold uppercase tracking-wide max-sm:text-[10px]" style={sw(4)}>
          {s.momFight ? 'Chủ nhật' : DAY_NAMES[s.day - 1]}{s.week > 1 ? ` · tuần ${s.week}` : ''}{mod ? <span title={mod.desc}> · {mod.icon} {mod.name}</span> : null}
        </div>
      )}
      <div role="timer" aria-label={`Còn ${s.time} giây`} className={`font-display inked leading-none tabular-nums text-[clamp(36px,6vh,60px)] ${hot ? 'text-alarm' : 'text-paper'}`} style={{ ...sw(9), animation: hot ? 'throb 1s infinite' : undefined }}>{mmss(s.time)}</div>
      <div className="relative mx-2 mt-1.5 h-[5px] bg-ink/70">
        <div className={`absolute inset-y-0 left-0 ${hot ? 'bg-alarm' : 'bg-paper'}`} style={{ width: `${k * 100}%`, transition: 'width 1s linear' }} />
        <span className="absolute -top-[9px] w-8 -translate-x-1/2" style={{ left: `${k * 100}%`, transition: 'left 1s linear' }}><Slipper className="w-8" /></span>
        <span className="absolute -right-4 -top-[9px] text-[16px]">🚪</span>
      </div>
      {!s.momFight && <div className="inked mt-2 text-[12px] font-extrabold max-sm:hidden" style={sw(4)}>Mẹ: {STAGES[s.stage].toLowerCase()}</div>}
      {s.boss && (
        <aside className="mx-auto mt-2 w-[min(340px,56vw)] -translate-x-[calc((min(340px,56vw)-100%)/2)] border-[3px] border-ink bg-ink px-2 py-1 text-paper shadow-[4px_4px_0_rgb(13_10_20/.5)]">
          <div className="flex items-center justify-between gap-2 text-[12px] font-extrabold"><b className="font-display text-[13px]">{s.boss.mom ? '👩 ' : '👹 '}{s.boss.name}</b><span className="tabular-nums">{s.boss.hp}/{s.boss.max}</span></div>
          <div key={s.boss.hp} className="mt-0.5 h-3 border-2 border-paper/80 bg-paper/10" style={{ animation: 'shake .18s both' }}><div className={`h-full ${s.boss.mom ? 'bg-[#ff4f8b]' : 'bg-alarm'}`} style={{ width: `${Math.min(100, (s.boss.hp / s.boss.max) * 100)}%`, transition: 'width .25s' }} /></div>
          {s.boss.mom && <div className="mt-0.5 text-[10px] font-bold opacity-80">Dọn dẹp làm mẹ nguôi · Quét đúng nhịp để PHẢN DÉP · Lướt qua sóng âm</div>}
        </aside>
      )}
    </div>
  );
}

function PlayerCard({ s }: { s: Hud }) {
  const week = s.mode !== 'classic';
  return (
    <div className="safe-top absolute left-[clamp(10px,1.6vw,24px)] flex items-start gap-2 max-sm:left-[62px] pointer-coarse:left-[62px] max-sm:!left-2 max-sm:!top-[66px]">
      <Portrait id={s.char} size={58} />
      <div className="min-w-0 pt-0.5">
        <div className="inked flex items-center gap-2 text-[13px] font-extrabold leading-none" style={sw(4)}>{CHAR[s.char]?.name}{week && <span className="text-glove">Lv{s.level}</span>}</div>
        {week && <div className="mt-1 max-w-[190px]"><Hearts hp={s.hp} max={s.hpMax} size={19} shield={s.shield} /></div>}
        {week && !s.momFight && <div className="mt-1 h-[7px] w-[150px] border-2 border-ink bg-ink/60" role="meter" aria-label="Kinh nghiệm" aria-valuenow={s.xp} aria-valuemin={0} aria-valuemax={s.xpNext}><div className="h-full bg-[#8ff0ff]" style={{ width: `${Math.min(100, (s.xp / s.xpNext) * 100)}%`, transition: 'width .2s' }} /></div>}
        <div className="mt-1 flex items-center gap-1.5">
          {Array.from({ length: s.dashMax }, (_, i) => <span key={i} className={`h-[9px] w-5 -skew-x-12 border-2 border-ink ${i < s.dashes ? 'bg-paper' : 'bg-ink/50'}`} />)}
          {week && <span key={s.coins} className="chip ml-1 !py-0 text-[13px] !shadow-none" style={{ animation: 'bump .2s both' }}><Coin size={14} /> <span className="tabular-nums">{s.coins}</span></span>}
        </div>
      </div>
    </div>
  );
}

function Clean({ s, game }: { s: Hud; game: Game }) {
  const rows: [string, string, number][] = [['🗑️', 'Rác', s.left[0]], ['🟤', 'Vết bẩn', s.left[1]], ['🍽️', 'Chén', s.left[2]]];
  const need = s.goal, met = !s.momFight && s.pct >= need;
  return (
    <div className="safe-top absolute right-[clamp(10px,1.6vw,24px)] flex flex-col items-end gap-1.5 text-right">
      <div className="inked font-display leading-none text-[clamp(26px,4.4vh,42px)] tabular-nums" style={sw(7)}><span className={met ? 'text-glove' : ''}>{s.pct}</span><span className="text-[0.55em]">%</span></div>
      {!s.momFight && (
        <>
          <div className="relative h-[10px] w-[150px] border-2 border-ink bg-ink/60 max-sm:w-[90px]">
            <div className={`h-full ${met ? 'bg-glove' : 'bg-paper'}`} style={{ width: `${s.pct}%`, transition: 'width .25s' }} />
            <span className="absolute -bottom-1 -top-1 w-[3px] bg-alarm" style={{ left: `${need}%` }} />
          </div>
          <div className="inked text-[11px] font-extrabold" style={sw(4)}>{met ? 'Đạt rồi! Giữ vững' : `mẹ cần ${need}%`}</div>
        </>
      )}
      <ul className="flex gap-2 text-[13px] font-extrabold max-sm:flex-col max-sm:items-end max-sm:gap-0.5 max-sm:text-[11px]">
        {rows.map(([icon, n, c]) => <li key={n} title={n} className={`inked ${c ? '' : 'text-glove'}`} style={sw(4)}>{icon} <span className="tabular-nums">{c || '✓'}</span></li>)}
      </ul>
      {s.rival != null && (
        <div className="mt-1 w-[160px] border-[3px] border-ink bg-paper px-2 py-1 text-left text-ink shadow-[3px_3px_0_#0d0a14] max-sm:hidden">
          <div className="text-[11px] font-extrabold">🏆 Con nhà người ta: {s.rival}%</div>
          <div className="mt-0.5 h-2 border border-ink bg-ink/15"><div className="h-full bg-[#2673d9]" style={{ width: `${s.rival}%` }} /></div>
          <div className="text-[10px] font-bold">{s.pct > s.rival ? 'Đang hơn! Ngầu!' : 'Đang thua… mẹ buồn'}</div>
        </div>
      )}
      <button type="button" className="btn-sm pointer-events-auto !px-2 !py-1 text-[11px] pointer-coarse:hidden" onClick={() => game.pause()} aria-label="Tạm dừng">⏸ Esc</button>
    </div>
  );
}

function Rage({ s, game }: { s: Hud; game: Game }) {
  const u = ULTS[s.ult];
  return (
    <div className="absolute bottom-[clamp(12px,2.6vh,26px)] left-[clamp(10px,1.6vw,24px)] w-[clamp(210px,27vw,360px)] max-sm:bottom-auto max-sm:top-[104px] max-sm:w-[44vw] pointer-coarse:bottom-auto pointer-coarse:top-[96px] pointer-coarse:w-[180px] max-sm:!top-[156px]">
      {s.special > 0 && s.phase === 'play' && (
        <div className="pointer-events-auto mb-2 flex flex-wrap items-center gap-1.5">
          <span className="chip !bg-alarm !text-paper text-[11px]">TUYỆT KỸ x{s.special}</span>
          {SPECIALS.map((x) => <button key={x.key} type="button" className="btn-sm !bg-glove !px-2 !py-1 text-[11px]" onClick={() => game.fireSpecial(x.key)}><Key>{x.key}</Key> {x.key === 4 ? 'Vũ Trụ' : 'Vạn Dép'}</button>)}
        </div>
      )}
      <div className="mb-2 flex items-end gap-2 max-sm:mb-1">
        {ULTS.map((x, i) => {
          const res = elemCount(s.ups, x.group) >= 2;
          return (
            <button type="button" key={x.name} onClick={() => game.setUlt(i)} aria-label={x.name} className={`pointer-events-auto relative grid place-items-center border-[2.5px] border-ink ${i === s.ult ? `size-11 max-sm:size-8 ${s.ready ? 'bg-glove text-ink' : 'bg-paper text-ink'}` : 'size-8 bg-ink/65 text-paper/80 max-sm:size-6'}`}>
              <svg viewBox="0 0 24 24" className="size-[72%] fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICON[i]}</svg>
              {res && <span className="absolute -right-1.5 -top-1.5 text-[11px]" title="Cộng hưởng: hoàn 40 Nộ">✨</span>}
              <span className="absolute -bottom-1 -left-1 bg-ink px-1 text-[9px] font-extrabold leading-tight text-paper max-sm:hidden">{i + 1}</span>
            </button>
          );
        })}
        <span className="inked ml-1 text-[11px] font-extrabold leading-tight max-sm:hidden pointer-coarse:hidden" style={sw(4)}>{u.kick}<br /><span className="font-display text-[14px] font-normal">{u.name}</span></span>
      </div>
      <div className="gauge h-[18px] bg-ink p-[4px] max-sm:h-[13px] max-sm:p-[3px]" role="meter" aria-label="Thanh Nộ" aria-valuenow={s.rage} aria-valuemin={0} aria-valuemax={100}>
        <div className={`gauge h-full ${s.ready ? 'bg-glove' : 'bg-alarm'}`} style={{ width: `${s.rage}%`, transition: 'width .12s linear', animation: s.ready ? 'blink .5s infinite' : undefined }} />
      </div>
      <div className="mt-1.5 h-6 text-[13px] font-extrabold max-sm:hidden pointer-coarse:hidden">
        {s.ready ? <span className="inline-flex items-center gap-2 text-glove"><Key>R</Key><span className="inked" style={sw(4)}>tung Ultimate, quét sạch {u.what}</span></span> : <span className="inked" style={sw(4)}>Nộ {s.rage}</span>}
      </div>
    </div>
  );
}

function Combo({ s }: { s: Hud }) {
  if (s.combo < 4) return null;
  const word = COMBO_WORDS.find(([n]) => s.combo >= n)?.[1];
  return (
    <div className="absolute right-[clamp(16px,6vw,110px)] top-[46%] -rotate-6 text-right max-sm:top-[34%] short:right-[150px] short:top-[30%]">
      <div key={s.combo} className="font-display inked leading-none text-glove text-[clamp(40px,8vh,82px)]" style={{ ...sw(11), animation: 'pop .16s both' }}>{s.combo}</div>
      <div className="font-display inked text-[clamp(13px,2.2vh,20px)] leading-none" style={sw(6)}>{word}</div>
      <div className="ml-auto mt-1 h-[6px] w-24 border-2 border-ink bg-ink/50"><div className="ml-auto h-full bg-glove" style={{ width: `${s.comboK * 100}%` }} /></div>
    </div>
  );
}

function Pad({ game, s }: { game: Game; s: Hud }) {
  const base = useRef<HTMLDivElement>(null), nub = useRef<HTMLDivElement>(null);
  const mv = (e: PointerEvent) => {
    const r = base.current!.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    game.input.stick = { x, y }; nub.current!.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
  };
  const end = () => { game.input.stick = { x: 0, y: 0 }; if (nub.current) nub.current.style.transform = ''; };
  useEffect(() => () => { game.input.stick = { x: 0, y: 0 }; }, [game]);
  const b = (k: Btn, label: string, c: string) => (
    <button type="button" aria-label={label} className={`pointer-events-auto absolute grid touch-none place-items-center rounded-full border-[3px] border-ink font-display leading-none ${c}`} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game.input.press(k); }} onPointerUp={() => game.input.release(k)} onPointerCancel={() => game.input.release(k)}>{label}</button>
  );
  return (
    <div className="absolute inset-0 hidden pointer-coarse:block">
      <div ref={base} className="pointer-events-auto absolute bottom-[max(22px,env(safe-area-inset-bottom))] left-5 size-32 touch-none rounded-full border-[3px] border-ink bg-paper/25 max-sm:bottom-6" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mv(e); }} onPointerMove={(e) => { if (e.buttons) mv(e); }} onPointerUp={end} onPointerCancel={end}>
        <div ref={nub} className="absolute inset-[30%] rounded-full border-[3px] border-ink bg-paper" />
      </div>
      {b('atk', 'QUÉT', 'bottom-[max(26px,env(safe-area-inset-bottom))] right-6 size-24 bg-paper text-ink text-[17px]')}
      {b('dash', 'LƯỚT', 'bottom-[max(18px,env(safe-area-inset-bottom))] right-[134px] size-[70px] bg-paper/80 text-ink text-[13px]')}
      {b('ult', 'NỘ', `bottom-[136px] right-10 size-[74px] text-[18px] ${s.ready ? 'bg-glove text-ink' : 'bg-ink/55 text-paper/50'}`)}
      <button type="button" aria-label="Tạm dừng" className="pointer-events-auto absolute left-3 top-3 grid size-11 place-items-center border-[3px] border-ink bg-paper font-display text-ink" onClick={() => game.pause()}>II</button>
    </div>
  );
}

export function PlayHud({ s, game }: { s: Hud; game: Game }) {
  const play = s.phase === 'play' || (s.phase === 'pick' && s.pickReason !== 'reward');
  if (!play) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {s.phase === 'play' && <Markers game={game} />}
      {s.hp === 1 && s.mode !== 'classic' && <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 90px 30px rgb(255 46 60 / .45)' }} />}
      {s.hurtId > 0 && <div key={s.hurtId} className="absolute inset-0" style={{ boxShadow: 'inset 0 0 130px 50px rgb(255 30 50 / .8)', animation: 'hurt .7s both' }} />}
      {s.time <= 10 && s.time > 0 && <div className="absolute inset-0" style={{ boxShadow: 'inset 0 0 80px 20px rgb(255 46 60 / .35)', animation: 'blink 1s infinite' }} />}
      <PlayerCard s={s} />
      <Clock s={s} />
      <Clean s={s} game={game} />
      <Rage s={s} game={game} />
      <div className="absolute bottom-[clamp(12px,2.6vh,26px)] right-[clamp(10px,1.6vw,24px)] flex max-w-[min(360px,30vw)] flex-col items-end gap-2 pointer-coarse:bottom-2 pointer-coarse:left-1/2 pointer-coarse:right-auto pointer-coarse:max-w-[46vw] pointer-coarse:-translate-x-1/2 pointer-coarse:items-center">
        {s.canEarly && <button type="button" className="btn pointer-events-auto text-[15px]" style={{ animation: 'bob 1.4s infinite' }} onClick={() => game.callMomEarly()}><span>🛵 Đón mẹ sớm <Key>E</Key></span></button>}
        <BuildStrip ups={s.ups} relics={s.relics} size={34} className="justify-end pointer-coarse:hidden" hideEmpty />
        <div className="max-md:hidden pointer-coarse:hidden"><Radar game={game} /></div>
      </div>
      <Combo s={s} />
      {s.phase === 'play' && s.tip && s.time > s.duration - 9 && (
        <div className="absolute bottom-[clamp(16px,3.4vh,34px)] left-1/2 flex -translate-x-1/2 items-center gap-5 whitespace-nowrap text-[13px] font-extrabold pointer-coarse:hidden max-lg:bottom-[16vh]">
          {([['WASD', 'chạy'], ['J', 'quét'], ['Space', 'lướt lau sàn'], ['R', 'Ultimate']] as const).map(([k, t]) => <span key={k} className="inline-flex items-center gap-2"><Key>{k}</Key><span className="inked" style={sw(4)}>{t}</span></span>)}
        </div>
      )}
      {s.phase === 'play' && <Pad game={game} s={s} />}
    </div>
  );
}
