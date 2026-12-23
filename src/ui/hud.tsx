import { useEffect, useRef } from 'react';
import { cn } from '../utils/cn';
import { useHud } from '../game/store';
import { RARITY, UPS, type UpId } from '../game/upgrades';
import { RANK_NAMES } from '../game/game';
import { Btn, Face, clock, useGame, useT } from './kit';

function HeroCard() {
  const hp = useHud((s) => s.hp), max = useHud((s) => s.maxHp), hurt = useHud((s) => s.hurtT);
  const worry = useHud((s) => s.time < 20 || s.hp <= 1), fire = useHud((s) => s.flow >= 100 || s.combo >= 40), happy = useHud((s) => s.combo >= 12);
  const level = useHud((s) => s.level), xp = useHud((s) => s.xp), dashes = useHud((s) => s.dashes), maxD = useHud((s) => s.maxDashes);
  const face = hurt ? 'heroHurt' : worry ? 'heroWorry' : fire ? 'heroFire' : happy ? 'heroHappy' : 'heroNormal';
  return (
    <div className="flex items-start gap-2">
      <div className="relative">
        <div className={cn('h-16 w-16 -rotate-3 overflow-hidden rounded-2xl border-[3px] border-ink bg-grape shadow-[4px_4px_0_var(--color-ink)] sm:h-24 sm:w-24', hurt ? 'anim-shake ring-4 ring-slipper' : fire && 'ring-4 ring-sun anim-flame')}>
          <Face k={face} className="h-full w-full" />
        </div>
        <span className="absolute -bottom-2 -right-2 rounded-full border-[3px] border-ink bg-soap px-2 font-display text-xs text-ink">Lv{level}</span>
      </div>
      <div className="space-y-1.5 pt-1">
        <div className="flex max-w-[9.5rem] flex-wrap gap-0.5 sm:max-w-[16rem]">
          {Array.from({ length: max }, (_, i) => (
            <span key={i} className={cn('text-base sm:text-2xl drop-ink', i >= hp && 'opacity-25 grayscale', hp === 1 && i === 0 && 'anim-heart inline-block')}>❤️</span>
          ))}
        </div>
        <div className="flex gap-1">
          {Array.from({ length: maxD }, (_, i) => <span key={i} className={cn('h-2.5 w-7 -skew-x-12 rounded-sm border-2 border-ink transition-colors', i < dashes ? 'bg-soap' : 'bg-ink/50')} />)}
        </div>
        <div className="h-2.5 w-28 overflow-hidden rounded-full border-2 border-ink bg-ink/60 sm:w-40"><div className="h-full bg-gradient-to-r from-[#7dff9a] to-soap transition-[width]" style={{ width: `${xp * 100}%` }} /></div>
      </div>
    </div>
  );
}

const COARSE = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

function Clock() {
  const t = useT();
  const time = useHud((s) => s.time), tracker = useHud((s) => s.tracker);
  const clean = useHud((s) => s.clean), goal = useHud((s) => s.goal), mode = useHud((s) => s.mode), day = useHud((s) => s.day), wave = useHud((s) => s.wave), waves = useHud((s) => s.waves);
  const low = time < 20, k = Math.max(0, Math.min(1, tracker.k));
  return (
    <div className="flex w-[min(94vw,26rem)] flex-col items-center gap-1.5 sm:w-[min(50vw,26rem)]">
      <div className={cn('panel flex w-full items-center gap-2 rounded-2xl px-2 py-1', low && 'anim-shake motion-reduce:animate-none')} style={low ? { background: '#ffd2cc' } : undefined}>
        <Face k={k > 0.72 ? 'momAngry' : 'momCalm'} className="hidden h-11 w-11 shrink-0 rounded-full border-[3px] border-ink sm:block" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[10px] font-extrabold uppercase tracking-wide opacity-70 sm:text-xs">📍 {tracker.text}</span>
            <span role="timer" className={cn('font-display whitespace-nowrap text-[clamp(1.5rem,4vw,2.4rem)] leading-none tabular-nums', low && 'text-slipper anim-heart motion-reduce:animate-none')}>{clock(time)}</span>
          </div>
          <div className="relative mt-1 flex h-5 items-center gap-1" role="meter" aria-label={t('Mẹ đang về', 'Mum is on the way')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)}>
            <div className="relative h-2 flex-1 rounded-full border-2 border-ink bg-ink/80" aria-hidden="true">
              <div className={cn('h-full rounded-full', low ? 'bg-slipper' : 'bg-ember')} style={{ width: `${k * 100}%` }} />
              <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-base leading-none drop-shadow transition-[left] duration-200 motion-reduce:transition-none" style={{ left: `${Math.max(4, Math.min(96, k * 100))}%` }}>🩴</span>
            </div>
            <span className="shrink-0 text-base leading-none" aria-hidden="true">🚪</span>
          </div>
        </div>
      </div>
      <div className="flex w-full items-center gap-2">
        <span className="rounded-md border-[3px] border-ink bg-grape px-1.5 font-display text-[10px] text-paper sm:text-xs">{mode === 'classic' ? `${t('ĐỢT', 'WAVE')} ${wave}/${waves}` : `${t('NGÀY', 'DAY')} ${day} · ${wave}/${waves}`}</span>
        <div className="relative h-4 flex-1 overflow-hidden rounded-full border-[3px] border-ink bg-ink/70">
          <div className={cn('h-full transition-[width] duration-300', clean >= goal ? 'bg-gradient-to-r from-[#7dff9a] to-[#b8ff6a]' : 'bg-gradient-to-r from-soap to-[#48b9d8]')} style={{ width: `${clean * 100}%` }} />
          {goal < 1 && <div className="absolute inset-y-0 w-1 bg-sun" style={{ left: `${goal * 100}%` }} />}
          <span className="outline-thin absolute inset-0 flex items-center justify-center font-display text-[10px] text-paper">✨ {Math.floor(clean * 100)}%{goal < 1 && ` / ${Math.round(goal * 100)}%`}</span>
        </div>
      </div>
    </div>
  );
}

function BossBar() {
  const boss = useHud((s) => s.boss);
  if (!boss || boss.k <= 0) return null;
  const hp = Math.round(Math.min(1, boss.k) * 100);
  return (
    <div key={boss.name} className="anim-pop mt-1 w-[min(76vw,25rem)] motion-reduce:animate-none">
      <div className="mb-0.5 flex items-baseline justify-between gap-2 px-1.5">
        <p className="outline-thin truncate font-display text-xs text-paper sm:text-sm">👑 {boss.name}</p>
        <span className="outline-thin shrink-0 font-display text-[10px] tabular-nums text-paper sm:text-xs">{hp}%</span>
      </div>
      <div role="meter" aria-label={boss.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={hp} className="relative h-3 -skew-x-12 overflow-hidden rounded border-2 border-ink bg-ink/90 ring-1 ring-paper/80 sm:h-4">
        <div className="absolute inset-y-0 left-0 bg-paper/90 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${hp}%` }} />
        <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-grape via-slipper to-ember transition-[width] duration-100 motion-reduce:transition-none" style={{ width: `${hp}%` }} />
      </div>
    </div>
  );
}

function TopRight() {
  const g = useGame();
  const t = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const score = useHud((s) => s.score), coins = useHud((s) => s.coins), counts = useHud((s) => s.counts), mode = useHud((s) => s.mode);
  const trash = useHud((s) => s.trash), stain = useHud((s) => s.stain), dish = useHud((s) => s.dish);
  useEffect(() => { if (g) g.radar = ref.current; return () => { if (g) g.radar = null; }; }, [g]);
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-2">
        <div className="text-right leading-none">
          <p className="outline-thin font-display text-lg text-paper sm:text-2xl">{score.toLocaleString('vi-VN')}</p>
          <p className="outline-thin font-display text-xs text-sun sm:text-sm">🪙 {coins}</p>
        </div>
        <Btn onClick={() => g?.pause(true)} className="px-2.5 py-1.5 text-base">⏸</Btn>
      </div>
      {mode !== 'classic' && (
        <div className="flex items-center gap-1 rounded-lg border-[3px] border-ink bg-paper/95 px-2 py-0.5">
          <span className="font-display text-[10px]">{t('MẸ ĐẾM', 'COUNT')}</span>
          {[1, 2, 3].map((i) => <span key={i} className={cn('flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink font-display text-[10px]', i <= counts ? 'bg-slipper text-paper anim-pop' : 'bg-white text-ink/40')}>{i}</span>)}
        </div>
      )}
      <div className="flex gap-1">
        {([['🗑️', trash], ['💧', stain], ['🍽️', dish]] as const).map(([ic, n]) => (
          <span key={ic} className={cn('rounded-md border-2 border-ink px-1.5 text-xs font-extrabold', n ? 'bg-paper text-ink' : 'bg-[#7dff9a] text-ink')}>{ic}{n || '✓'}</span>
        ))}
      </div>
      <canvas ref={ref} width={200} height={112} className="hidden rounded-lg border-[3px] border-ink opacity-90 shadow-[4px_4px_0_var(--color-ink)] md:block [@media(max-height:560px)]:hidden" />
    </div>
  );
}

function Combo() {
  const combo = useHud((s) => s.combo), rank = useHud((s) => s.rank), left = useHud((s) => s.comboLeft);
  if (combo < 3) return null;
  const col = ['#fff6e3', '#8ff0ff', '#7dff9a', '#ffc928', '#ff7a2a', '#ff5a3c', '#ff6fae'][rank];
  return (
    <div className="absolute right-3 top-[38%] text-right md:top-[46%]">
      <div key={rank} className="anim-slam font-display leading-none">
        <span className="outline-text text-5xl sm:text-7xl" style={{ color: col }}>{RANK_NAMES[rank]}</span>
      </div>
      <div key={combo} className="anim-pop">
        <span className="outline-thin font-display text-2xl text-paper sm:text-4xl">{combo}</span>
        <span className="outline-thin ml-1 font-display text-xs text-paper">COMBO</span>
      </div>
      <div className="ml-auto h-1.5 w-24 -skew-x-12 overflow-hidden rounded border-2 border-ink bg-ink/60"><div className="h-full" style={{ width: `${left * 100}%`, background: col }} /></div>
    </div>
  );
}

function Ults() {
  const g = useGame();
  const t = useT();
  const flow = useHud((s) => s.flow), trash = useHud((s) => s.trash), stain = useHud((s) => s.stain), dish = useHud((s) => s.dish);
  const ready = flow >= 100, cosmic = useHud((s) => s.cosmos);
  const list = [[1, '🌀', t('Hút Bụi', 'Vacuum'), trash], [2, '🌊', t('Đại Hồng Thủy', 'Flood'), stain], [3, '🍽️', t('Rửa Bát', 'Plates'), dish], [4, '🌌', t('Vũ Trụ', 'Cosmic'), cosmic], [5, '🩴', t('Vạn Dép', 'Vault'), cosmic]] as const;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex gap-2">
        {list.map(([k, ic, name, n]) => (
          <button key={k} type="button" onClick={() => g?.tryUlt(k)} title={k >= 4 ? t('Chung 1 lượt từ hạ trùm · Chọn 4 hoặc 5', 'One shared boss charge · Choose 4 or 5') : undefined} className={cn('btn pointer-events-auto relative flex w-12 flex-col items-center rounded-xl px-1 py-0.5 sm:w-20 sm:py-1', (k >= 4 ? cosmic > 0 : ready && n > 0) ? 'btn-sun anim-bob' : 'opacity-70 saturate-50')}>
            <span className="absolute -left-2 -top-2 rounded border-2 border-ink bg-ink px-1 font-display text-[10px] text-paper">{k}</span>
            <span className="text-xl sm:text-2xl">{ic}</span>
            <span className="truncate text-[9px] sm:text-[11px]">{name}</span>
          </button>
        ))}
      </div>
      {cosmic > 0 && <p className="rounded bg-ink/85 px-2 text-[10px] font-black text-sun">{t('1 LƯỢT ĐẶC BIỆT · CHỌN 4 HOẶC 5','1 SPECIAL CHARGE · CHOOSE 4 OR 5')}</p>}
      <div className="relative h-4 w-[min(56vw,24rem)] -skew-x-12 sm:h-5 overflow-hidden rounded-md border-[3px] border-ink bg-ink/70 shadow-[3px_3px_0_var(--color-ink)]">
        <div className={cn('h-full transition-[width] duration-200', ready ? 'anim-flame bg-[repeating-linear-gradient(45deg,#ffc928_0_10px,#ff6a2c_10px_20px)]' : 'bg-gradient-to-r from-ember to-sun')} style={{ width: `${flow}%` }} />
        <span className="outline-thin absolute inset-0 flex skew-x-12 items-center justify-center font-display text-[11px] text-paper">{ready ? COARSE ? t('🔥 NỘ KHÍ ĐẦY!', '🔥 GAUGE FULL!') : t('🔥 NỘ KHÍ ĐẦY! BẤM 1·2·3', '🔥 FULL! PRESS 1·2·3') : `${t('NỘ KHÍ DỌN NHÀ', 'CLEANING GAUGE')} ${flow}%`}</span>
      </div>
    </div>
  );
}

function Build() {
  const ups = useHud((s) => s.upgrades), buffs = useHud((s) => s.buffs);
  const list = Object.entries(ups) as [UpId, number][];
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex gap-1">
        {buffs.map((b) => (
          <span key={b.id} className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-[3px] border-ink bg-paper text-lg">
            <span className="absolute inset-x-0 bottom-0 bg-soap/70" style={{ height: `${b.k * 100}%` }} />
            <span className="relative">{b.icon}</span>
          </span>
        ))}
      </div>
      <div className="flex max-w-[min(38vw,16rem)] flex-wrap gap-1">
        {list.map(([id, lv]) => (
          <span key={id} title={UPS[id].vi[0]} className="relative flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink text-base shadow-[2px_2px_0_var(--color-ink)] sm:h-9 sm:w-9" style={{ background: RARITY[UPS[id].rarity].color }}>
            {UPS[id].icon}
            {lv > 1 && <span className="absolute -bottom-1 -right-1 rounded-full border border-ink bg-paper px-1 text-[9px] font-extrabold">{lv}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function SmsCard() {
  const g = useGame();
  const t = useT();
  const sms = useHud((s) => s.sms);
  if (!sms) return null;
  return (
    <div key={sms.id} className="panel anim-slide-r pointer-events-auto absolute bottom-[10.5rem] right-3 w-64 rounded-2xl p-2 sm:bottom-24 sm:w-72">
      <div className="flex items-center gap-2">
        <Face k="momCalm" className="h-10 w-10 rounded-full border-2 border-ink" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold text-teal">📱 {t('Mẹ Yêu ❤️', 'Mum ❤️')}</p>
          <p className="font-display text-xs leading-snug">{sms.text}</p>
        </div>
      </div>
      <div className="my-1.5 h-1.5 overflow-hidden rounded bg-ink/15"><div className="h-full bg-slipper" style={{ width: `${(sms.left / 8) * 100}%` }} /></div>
      <div className="grid gap-1">
        {sms.options.map((o, i) => (
          <Btn key={i} onClick={() => g?.answer(i as 0 | 1)} className="px-2 py-1 text-left text-[11px]"><kbd className="mr-1 rounded border border-ink bg-white px-1">{i ? 'M' : 'N'}</kbd>{o}</Btn>
        ))}
      </div>
    </div>
  );
}

function Coach() {
  const t = useT();
  const near = useHud((s) => s.near), caption = useHud((s) => s.caption), hint = useHud((s) => s.hint);
  const day = useHud((s) => s.day), wave = useHud((s) => s.wave), mode = useHud((s) => s.mode);
  const clean = useHud((s) => s.clean), full = useHud((s) => s.flow >= 100), phase = useHud((s) => s.phase);
  const cosmos = useHud((s) => s.cosmos), nearText = near === 'sink'
    ? (COARSE ? t('Giữ nút quét để rửa bát', 'Hold Sweep to wash dishes') : t('Giữ J để rửa bát', 'Hold J to wash dishes'))
    : near === 'cat' ? (COARSE ? t('Chạm nút mèo để vuốt', 'Tap the cat button to pet') : t('Bấm E để vuốt mèo', 'Press E to pet the cat')) : '';
  let help = '';
  if (phase === 'play' && day === 1 && hint > 0 && hint < 5) {
    if (full) help = COARSE ? t('Nộ đầy! Chạm một ô tuyệt chiêu', 'Full! Tap an ultimate') : t('Nộ đầy! Bấm 1, 2 hoặc 3', 'Full! Press 1, 2 or 3');
    else if (wave === 1 && clean < 0.06) help = COARSE ? t('Kéo cần trái, giữ nút quét', 'Drag the left stick, hold Sweep') : t('WASD di chuyển · J quét vào thùng', 'WASD to move · J sweeps trash into the bin');
    else if (wave === 1 && clean < 0.19) help = COARSE ? t('Chạm Lau để trượt qua vết bẩn', 'Tap Mop to slide over stains') : t('K trượt qua vết bẩn · Space lướt né', 'K mops stains · Space dodges');
  }
  if (phase === 'play' && cosmos > 0 && !full && mode !== 'classic' && hint < 5) help = COARSE
    ? t('Đã nạp 1 lượt. Chạm Vũ Trụ hoặc Vạn Dép', 'One charge. Tap Cosmic or Vault')
    : t('Đã nạp 1 lượt. Chọn 4 hoặc 5', 'One charge. Choose 4 or 5');
  const text = caption || (phase === 'play' ? nearText || help : '');
  if (!text) return null;
  return <p key={text} role="status" className="anim-pop max-w-[min(84vw,25rem)] rounded-full border-[3px] border-ink bg-paper px-3 py-1 text-center text-[11px] font-extrabold text-ink shadow-[3px_3px_0_var(--color-ink)] motion-reduce:animate-none sm:px-4 sm:text-sm">{text}</p>;
}

function SideJobCard(){
  const job=useHud(s=>s.job),t=useT();if(!job)return null;
  const title=job.state==='won'?t('XONG! +4 GIÂY', 'DONE! +4 SECONDS'):job.state==='lost'?t('HẾT GIỜ VIỆC PHỤ', 'SIDE JOB EXPIRED'):t('VIỆC MẸ GIAO','MUM’S SIDE JOB');
  const task=job.kind==='clean'?t('Dọn đồ','Clean items'):job.kind==='kill'?t('Hạ quái','Beat pests'):t('Giữ chuỗi','Build combo');
  return <div className="pointer-events-none absolute right-3 top-[8.1rem] w-36 rounded-md border-2 border-ink bg-ink/85 p-2 text-paper shadow-[3px_3px_0_var(--color-ink)] sm:right-4 sm:top-[9.2rem] sm:w-44" aria-live="polite">
    <p className="text-[10px] font-black tracking-widest text-sun">{title}</p><div className="mt-1 text-xs font-bold">{task} · {Math.min(job.p,job.n)}/{job.n}</div>
    <div className="mt-1 h-1 bg-white/20"><div className="h-1 bg-soap" style={{width:(100*job.left/job.total)+'%'}} /></div></div>;
}
export function Hud() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="absolute left-2 top-2 sm:left-4 sm:top-3"><HeroCard /></div>
      <div className="absolute left-1/2 top-[7.4rem] flex origin-top -translate-x-1/2 flex-col items-center sm:top-3 [@media(max-height:620px)]:scale-90"><Clock /><BossBar /></div>
      <div className="absolute right-2 top-2 sm:right-4 sm:top-3"><TopRight /></div>
      <Combo />
      <div className="absolute bottom-3 left-3 hidden sm:block"><Build /></div>
      <div className="safe-b absolute bottom-2 left-1/2 flex origin-bottom -translate-x-1/2 flex-col items-center gap-2 [@media(max-height:620px)]:bottom-0 [@media(max-height:620px)]:scale-[.74]"><Coach /><Ults /></div>
      <SideJobCard />
      <SmsCard />
    </div>
  );
}
