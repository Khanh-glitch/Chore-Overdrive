import { useState } from 'react';
import { cn } from '../utils/cn';
import { useHud } from '../game/store';
import { ACHIEVEMENTS, BANDS, PERMS, QUESTS, WEAPONS, buyBand, buyPerm, buyWeapon, commit, meta, resetSave, today } from '../game/meta';
import { RARITY, UPS } from '../game/upgrades';
import { Btn, Coins, Face, Modal, useGame, useMeta, useT } from './kit';

export function Loading() {
  const p = useHud((s) => s.progress);
  const tips = ['Mẹ đang dắt xe ra khỏi chợ…', 'Đang giấu tất dưới gầm giường…', 'Đang vắt cây lau nhà…', 'Đang mượn chổi của hàng xóm…', 'Đang học thuộc câu “Con dọn rồi ạ!”'];
  return (
    <div className="halftone-light absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[radial-gradient(circle_at_50%_40%,#4c2f66,#120d1a_70%)] p-6 text-paper">
      <div className="panel anim-wiggle w-52 rounded-sm bg-[#ffe27a] p-4 text-center" style={{ background: '#ffe27a' }}>
        <div className="mx-auto -mt-7 mb-1 h-5 w-5 rounded-full border-[3px] border-ink bg-slipper" />
        <p className="font-display text-3xl text-slipper">MẸ VỀ<br />17:30!</p>
        <p className="mt-2 text-sm font-extrabold">Nhớ dọn nhà nghe con!!!</p>
      </div>
      <div className="h-6 w-72 overflow-hidden rounded-full border-[3px] border-ink bg-paper shadow-[4px_4px_0_var(--color-ink)]">
        <div className="h-full bg-[repeating-linear-gradient(45deg,#ffc928_0_12px,#ff7a2a_12px_24px)] transition-[width] duration-300" style={{ width: `${Math.round(p * 100)}%` }} />
      </div>
      <p className="text-sm font-bold text-paper/80">{tips[Math.min(tips.length - 1, Math.floor(p * tips.length))]} {Math.round(p * 100)}%</p>
    </div>
  );
}

type Sheet = null | 'classic' | 'shop' | 'records' | 'theater' | 'settings' | 'help';

export function Title() {
  const g = useGame();
  const t = useT();
  useMeta();
  const [sheet, setSheet] = useState<Sheet>(null);
  const lang = useHud((s) => s.lang);
  const best = meta.best.endless, daily = meta.best['d' + today()];
  const questDone = meta.quests.list.filter((q) => q.done).length;
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="absolute inset-y-0 left-0 w-[min(100%,30rem)] bg-gradient-to-r from-ink/85 via-ink/50 to-transparent" />
      <div className="scrollbar-thin anim-slide-l pointer-events-auto absolute inset-y-0 left-0 flex w-[min(100%,27rem)] flex-col gap-2.5 overflow-y-auto px-4 py-3 sm:px-8 [@media(max-height:620px)]:gap-1.5 [@media(max-height:430px)]:[&_button]:py-1 [&>*:first-child]:mt-auto [&>*:last-child]:mb-auto">
        <div className="mb-1">
          <p className="ml-1 inline-block -rotate-3 rounded border-[3px] border-ink bg-soap px-2 text-xs font-extrabold tracking-widest text-ink">CHORE OVERDRIVE</p>
          <h1 className="font-display leading-[1.02] drop-ink">
            <span className="outline-text block -rotate-2 text-[clamp(1.6rem,7.5vh,4rem)] text-sun">MẸ SẮP</span>
            <span className="outline-text block rotate-1 pl-6 text-[clamp(2.2rem,10vh,5.6rem)] text-slipper">VỀ!!!</span>
          </h1>
          <p className="mt-0.5 -rotate-1 text-sm font-extrabold italic text-paper">{t('Dọn nhà hoặc ăn dép. Không có lựa chọn thứ ba.', 'Clean the house or eat the slipper.')}</p>
        </div>
        <Btn big tone="sun" onClick={() => g?.start('endless')} className="text-left">
          <span className="block">♾️ {t('CHỦ NHẬT VÔ TẬN', 'ENDLESS SUNDAY')}</span>
          <span className="block font-sans text-xs font-bold opacity-80">{best ? t(`Kỷ lục: ngày ${best.day} · ${best.score.toLocaleString('vi-VN')} điểm`, `Best: day ${best.day} · ${best.score.toLocaleString()} pts`) : t('Roguelite: lên cấp, trùm, Mẹ đếm đến 3', 'Roguelite: level up, bosses, 3 strikes')}</span>
        </Btn>
        <Btn tone="grape" onClick={() => g?.start('daily')} className="text-left">
          📅 {t('Thử thách hôm nay', 'Daily challenge')}
          <span className="ml-2 font-sans text-xs font-bold opacity-80">{daily ? `★ ${daily.score.toLocaleString('vi-VN')}` : t('MỚI!', 'NEW!')}</span>
        </Btn>
        <Btn tone="teal" onClick={() => setSheet('classic')} className="text-left">⏱️ {t('Ca trực cổ điển (3 / 5 / 10 phút)', 'Classic shift (3 / 5 / 10 min)')}</Btn>
        <div className="grid grid-cols-2 gap-2.5">
          <Btn onClick={() => setSheet('shop')}>🏪 {t('Tạp hoá', 'Shop')}</Btn>
          <Btn onClick={() => setSheet('records')}>🏅 {t('Huy hiệu', 'Awards')} {questDone > 0 && <span className="rounded-full bg-slipper px-1.5 text-xs text-paper">{questDone}</span>}</Btn>
          <Btn onClick={() => setSheet('theater')}>🎬 {t('Rạp bựa', 'Theater')}</Btn>
          <Btn onClick={() => setSheet('help')}>❓ {t('Cách chơi', 'How to')}</Btn>
        </div>
        <div className="flex gap-2.5">
          <Btn onClick={() => setSheet('settings')} className="flex-1">⚙️ {t('Cài đặt', 'Settings')}</Btn>
          <Btn onClick={() => { meta.settings.lang = lang === 'vi' ? 'en' : 'vi'; commit(); g?.applySettings(); }}>{lang === 'vi' ? '🇻🇳 VI' : '🇬🇧 EN'}</Btn>
        </div>
      </div>

      <div className="absolute right-4 top-3 flex flex-col items-end gap-2">
        <Coins n={meta.coins} className="pointer-events-auto text-lg" />
      </div>
      <div className="panel anim-slide-r absolute bottom-4 right-4 hidden w-72 rotate-1 rounded-xl p-3 md:block [@media(max-height:520px)]:hidden">
        <p className="mb-1 font-display text-sm">📋 {t('Việc mẹ giao hôm nay', "Mum's chores today")}</p>
        {meta.quests.list.map((q) => {
          const d = QUESTS.find((x) => x.id === q.id)!;
          return (
            <div key={q.id} className="mb-1.5">
              <div className="flex justify-between text-xs font-bold"><span className={cn(q.done && 'line-through opacity-60')}>{lang === 'vi' ? d.vi(q.goal) : d.en(q.goal)}</span><span>{q.done ? '✅' : `+${q.reward}🪙`}</span></div>
              <div className="h-2 overflow-hidden rounded-full border-2 border-ink bg-white"><div className="h-full bg-teal" style={{ width: `${(q.prog / q.goal) * 100}%` }} /></div>
            </div>
          );
        })}
      </div>

      {sheet === 'classic' && (
        <Modal title={t('Ca trực cổ điển', 'Classic shift')} icon="⏱️" onClose={() => setSheet(null)}>
          <p className="mb-3 text-sm font-bold">{t('Dọn sạch 100% trước khi Mẹ về. Kết thúc bằng màn Mẹ mở cửa huyền thoại.', 'Clear 100% before Mum gets home. Ends with the legendary door.')}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {([[3, 'Ca Chớp Nhoáng', 'Blitz', 'sun'], [5, 'Ca Tiêu Chuẩn', 'Standard', 'teal'], [10, 'Ca Tổng Vệ Sinh', 'Deep Clean', 'red']] as const).map(([m, vi, en, tone]) => (
              <Btn key={m} tone={tone} big onClick={() => g?.start('classic', m)} className="py-5 text-center">
                <span className="block text-4xl">{m}′</span>
                <span className="block text-sm">{t(vi, en)}</span>
                <span className="block font-sans text-xs">{meta.best['c' + m] ? `★ ${meta.best['c' + m].score.toLocaleString('vi-VN')}` : '—'}</span>
              </Btn>
            ))}
          </div>
        </Modal>
      )}
      {sheet === 'shop' && <MetaShop onClose={() => setSheet(null)} />}
      {sheet === 'records' && <Records onClose={() => setSheet(null)} />}
      {sheet === 'theater' && <Theater onClose={() => setSheet(null)} />}
      {sheet === 'settings' && <Settings onClose={() => setSheet(null)} />}
      {sheet === 'help' && <Help onClose={() => setSheet(null)} />}
    </div>
  );
}

function MetaShop({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const t = useT();
  const vi = useHud((s) => s.lang) === 'vi';
  useMeta();
  const [tab, setTab] = useState<'perm' | 'weapon' | 'band'>('perm');
  const buy = (ok: boolean) => { if (ok) { g?.sfx.ui('pick'); g?.sfx.coin(6); g?.wear(); } else g?.sfx.ui('no'); };
  return (
    <Modal title={t('Tiệm tạp hoá Cô Tư', "Auntie Tư's Shop")} icon="🏪" onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {([['perm', '💪', 'Nội công', 'Perks'], ['weapon', '🧹', 'Binh khí', 'Weapons'], ['band', '🎀', 'Băng đô', 'Headbands']] as const).map(([k, ic, v, e]) => (
            <Btn key={k} tone={tab === k ? 'grape' : undefined} onClick={() => setTab(k)}>{ic} {t(v, e)}</Btn>
          ))}
        </div>
        <Coins n={meta.coins} className="text-lg" />
      </div>
      {tab === 'perm' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {PERMS.map((p) => {
            const lv = meta.perm[p.id], max = lv >= p.max;
            return (
              <div key={p.id} className="panel flex items-center gap-3 rounded-xl p-3">
                <span className="text-4xl">{p.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm">{(vi ? p.vi : p.en)[0]}</p>
                  <p className="text-xs font-bold opacity-70">{(vi ? p.vi : p.en)[1]}</p>
                  <div className="mt-1 flex gap-1">{Array.from({ length: p.max }, (_, i) => <span key={i} className={cn('h-2.5 w-6 rounded border-2 border-ink', i < lv ? 'bg-sun' : 'bg-white')} />)}</div>
                </div>
                <Btn tone="sun" disabled={max || meta.coins < p.cost[lv]} onClick={() => buy(buyPerm(p.id))}>{max ? 'MAX' : `${p.cost[lv]}🪙`}</Btn>
              </div>
            );
          })}
        </div>
      )}
      {tab === 'weapon' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {WEAPONS.map((w) => {
            const own = meta.weapons.includes(w.id), on = meta.weapon === w.id, locked = !!w.unlockDay && meta.stats.maxDay < w.unlockDay;
            return (
              <div key={w.id} className={cn('panel rounded-xl p-3', on && 'ring-4 ring-sun')}>
                <div className="flex items-center gap-3"><span className="text-4xl">{w.icon}</span><p className="font-display text-sm">{(vi ? w.vi : w.en)[0]}</p></div>
                <p className="my-2 text-xs font-bold opacity-75">{(vi ? w.vi : w.en)[1]}</p>
                <Btn tone={on ? 'teal' : 'sun'} disabled={on || (!own && (locked || meta.coins < w.cost))} onClick={() => buy(buyWeapon(w.id))} className="w-full">
                  {on ? t('Đang cầm ✓', 'Equipped ✓') : own ? t('Trang bị', 'Equip') : locked ? t(`🔒 Đến ngày ${w.unlockDay}`, `🔒 Reach day ${w.unlockDay}`) : `${w.cost}🪙`}
                </Btn>
              </div>
            );
          })}
        </div>
      )}
      {tab === 'band' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BANDS.map((b) => {
            const own = meta.bands.includes(b.id), on = meta.band === b.id;
            return (
              <div key={b.id} className={cn('panel rounded-xl p-3 text-center', on && 'ring-4 ring-sun')}>
                <div className="mx-auto mb-2 h-6 w-28 -rotate-3 rounded border-[3px] border-ink" style={{ background: b.color }} />
                <p className="mb-2 font-display text-xs">{vi ? b.vi : b.en}</p>
                <Btn tone={on ? 'teal' : 'sun'} disabled={on || (!own && meta.coins < b.cost)} onClick={() => buy(buyBand(b.id))} className="w-full">{on ? '✓' : own ? t('Đeo', 'Wear') : `${b.cost}🪙`}</Btn>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

function Records({ onClose }: { onClose: () => void }) {
  const t = useT();
  const vi = useHud((s) => s.lang) === 'vi';
  useMeta();
  const s = meta.stats;
  const got = ACHIEVEMENTS.filter((a) => meta.ach[a.id]).length;
  return (
    <Modal title={t('Sổ công trạng', 'Hall of chores')} icon="🏅" onClose={onClose} wide>
      <div className="mb-4 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
        {[[t('Ván', 'Runs'), s.runs], [t('Đã dọn', 'Cleaned'), s.cleaned], [t('Hạ quái', 'Kills'), s.kills], [t('Trùm', 'Bosses'), s.bosses], [t('Ngày max', 'Max day'), s.maxDay], [t('Combo max', 'Max combo'), s.maxCombo]].map(([k, v]) => (
          <div key={k as string} className="panel rounded-lg p-2"><p className="font-display text-lg">{(v as number).toLocaleString('vi-VN')}</p><p className="text-[10px] font-bold uppercase opacity-60">{k}</p></div>
        ))}
      </div>
      <p className="mb-2 font-display">{t('Huy hiệu', 'Achievements')} {got}/{ACHIEVEMENTS.length}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const done = !!meta.ach[a.id], [p, goal] = a.prog(s);
          return (
            <div key={a.id} className={cn('flex items-center gap-3 rounded-xl border-[3px] border-ink p-2', done ? 'bg-sun' : 'bg-white')}>
              <span className={cn('text-3xl', !done && 'opacity-30 grayscale')}>{a.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xs">{(vi ? a.vi : a.en)[0]}</p>
                <p className="text-[11px] font-bold opacity-70">{(vi ? a.vi : a.en)[1]}</p>
                {!done && <div className="mt-1 h-1.5 overflow-hidden rounded bg-ink/15"><div className="h-full bg-grape" style={{ width: `${(p / goal) * 100}%` }} /></div>}
              </div>
              <span className="text-xs font-extrabold">{done ? '✓' : `${a.reward}🪙`}</span>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

function Theater({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const t = useT();
  useMeta();
  const list = [
    ['door', '🚪', 'Mẹ đạp cửa', 'Door Kick', 'momAngry'], ['bike', '🛵', 'Honda xuyên cửa', 'Honda Through Door', 'momAngry'], ['ninja', '🥷', 'Mẹ giáng trần', 'Mum From Above', 'momCalm'],
    ['giant', '🗼', 'Mẹ khổng lồ', 'Colossal Mum', 'momAngry'], ['fail', '☝️', 'Mẹ đếm: BA!!!', 'THREE!!!', 'momAngry'], ['doom', '🩴', 'Vô Hạn Dép Chế', 'Unlimited Slipper Works', 'momAngry'], ['cat', '🐈‍⬛', 'Mèo Mun đẩy bình', 'Cat vs Vase', 'heroWorry'],
  ] as const;
  const unlocked = (id: string) => !!meta.seen[id === 'fail' ? 'door' : id];
  return (
    <Modal title={t('Rạp chiếu bựa', 'Silly Cinema')} icon="🎬" onClose={onClose} wide>
      <p className="mb-3 text-sm font-bold">{t('Chơi vô tận để mở khoá các màn diễn của Mẹ. Xem lại bất cứ lúc nào.', "Play endless mode to unlock Mum's performances.")}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {list.map(([id, ic, vi, en, face]) => {
          const ok = unlocked(id);
          return (
            <button key={id} type="button" disabled={!ok} onClick={() => { g?.sfx.ui('ok'); onClose(); g?.theater(id); }} className="btn overflow-hidden rounded-xl p-0 text-center">
              <div className="relative aspect-square border-b-[3px] border-ink bg-ink">
                <Face k={face} className={cn('h-full w-full', !ok && 'blur-md brightness-[.3]')} />
                <span className="absolute bottom-1 right-1 text-3xl drop-ink">{ok ? ic : '🔒'}</span>
              </div>
              <p className="p-1.5 text-xs">{ok ? t(vi, en) : '???'}</p>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

export function Settings({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const t = useT();
  useMeta();
  const [sure, setSure] = useState(false);
  const s = meta.settings;
  const set = () => { commit(); g?.applySettings(); };
  return (
    <Modal title={t('Cài đặt', 'Settings')} icon="⚙️" onClose={onClose}>
      <div className="space-y-4 text-sm font-bold">
        {([['music', '🎵', 'Nhạc', 'Music'], ['sfx', '🔊', 'Hiệu ứng', 'Effects']] as const).map(([k, ic, vi, en]) => (
          <label key={k} className="flex items-center gap-3">
            <span className="w-28">{ic} {t(vi, en)}</span>
            <input type="range" min={0} max={1} step={0.05} value={s[k]} onChange={(e) => { s[k] = +e.target.value; set(); }} className="flex-1 accent-ember" />
            <span className="w-10 text-right">{Math.round(s[k] * 100)}</span>
          </label>
        ))}
        <div className="flex flex-wrap gap-2">
          <Btn tone={s.muted ? 'red' : undefined} onClick={() => { s.muted = !s.muted; set(); }}>{s.muted ? '🔇 ' + t('Đang tắt tiếng', 'Muted') : '🔈 ' + t('Có tiếng', 'Sound on')}</Btn>
          <Btn onClick={() => { s.shake = !s.shake; set(); }}>📳 {t('Rung màn hình', 'Screen shake')}: {s.shake ? 'ON' : 'OFF'}</Btn>
          <Btn onClick={() => { s.lang = s.lang === 'vi' ? 'en' : 'vi'; set(); }}>🌐 {s.lang === 'vi' ? 'Tiếng Việt' : 'English'}</Btn>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-28">🖥️ {t('Đồ hoạ', 'Graphics')}</span>
          {(['auto', 'high', 'low'] as const).map((q) => <Btn key={q} tone={s.quality === q ? 'grape' : undefined} onClick={() => { s.quality = q; set(); }}>{q === 'auto' ? 'Auto' : q === 'high' ? t('Cao', 'High') : t('Mượt', 'Fast')}</Btn>)}
        </div>
        <div className="border-t-2 border-ink/20 pt-3">
          <Btn tone={sure ? 'red' : undefined} onClick={() => { if (!sure) return setSure(true); resetSave(); g?.wear(); setSure(false); }}>{sure ? t('Bấm lần nữa để xoá sạch!', 'Tap again to wipe!') : '🗑️ ' + t('Xoá dữ liệu', 'Reset save')}</Btn>
        </div>
      </div>
    </Modal>
  );
}

export function Help({ onClose }: { onClose: () => void }) {
  const t = useT();
  const vi = useHud((s) => s.lang) === 'vi';
  const keys: [string, string, string][] = [
    ['WASD / ←↑→↓', 'Di chuyển', 'Move'], ['J / Chuột trái', 'Quét (combo 4 đòn)', 'Sweep (4-hit combo)'], ['K / Chuột phải', 'Lướt lau sàn', 'Mop slide'],
    ['Space / Shift', 'Lướt né (né đúng lúc = NÉ ĐẸP)', 'Dash (time it = PERFECT)'], ['J cạnh bồn rửa', 'Rửa bát', 'Wash dishes'], ['1 · 2 · 3', 'Bí thuật khi đầy nộ khí', 'Ultimates at full gauge'], ['4 / 5', 'Vũ Trụ / Vạn Dép · chung 1 lượt từ hạ trùm', 'Cosmic / Slipper Vault · share one boss charge'],
    ['E / F', 'Vuốt mèo', 'Pet the cat'], ['N · M', 'Trả lời tin nhắn Mẹ', "Answer Mum's texts"], ['Esc / P', 'Tạm dừng', 'Pause'],
  ];
  return (
    <Modal title={t('Bí kíp sinh tồn', 'Survival manual')} icon="❓" onClose={onClose} wide>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          {keys.map(([k, v, e]) => (
            <div key={k} className="flex items-center justify-between gap-2 border-b-2 border-ink/10 py-1 text-sm font-bold">
              <kbd className="rounded-md border-2 border-ink bg-white px-2 py-0.5 font-display text-[11px]">{k}</kbd><span className="text-right">{t(v, e)}</span>
            </div>
          ))}
          <p className="mt-2 text-xs font-bold opacity-70">🎮 Gamepad & 📱 {t('cảm ứng đều chơi được', 'touch supported')}</p>
        </div>
        <ul className="space-y-2 text-sm font-bold">
          <li>♾️ {t('Vô tận: mỗi “ngày” phải đạt % sạch trước khi Mẹ về. Trượt = Mẹ đếm. Đếm đến BA là xong đời.', 'Endless: reach the clean % before Mum arrives. Fail = one count. Three counts and it is over.')}</li>
          <li>📈 {t('Dọn để lên cấp, chọn thẻ. Cày đủ cặp thẻ sẽ TIẾN HOÁ (ví dụ Chổi Nối Cán + Vợt Muỗi).', 'Clean to level up. Max certain pairs to EVOLVE them.')}</li>
          <li>🗑️ {t('Quét rác bay vào thùng = 3 ĐIỂM + xu.', 'Sweep trash into the bin for 3 POINTS + coins.')}</li>
          <li>🍽️ {t('Đĩa bay của Golem đánh trả được (PARRY).', "Parry the golem's flying plates.")}</li>
          <li>📱 {t('Trả lời tin nhắn Mẹ cho khéo để được thêm giờ.', 'Answer texts wisely for more time.')}</li>
          <li className="pt-1">{t('Thẻ:', 'Cards:')} {Object.values(RARITY).map((r) => <span key={r.vi} className="mr-1 inline-block rounded border-2 border-ink px-1 text-xs" style={{ background: r.color }}>{vi ? r.vi : r.en}</span>)} · {Object.keys(UPS).length}+</li>
        </ul>
      </div>
    </Modal>
  );
}
