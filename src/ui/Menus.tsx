import { useState } from 'react';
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
      <button type="button" role="switch" aria-checked={s.reduce} className="switch" onClick={() => game.setReduce(!s.reduce)}><i /><span className={t} style={sw(4)}>Giảm chớp sáng</span></button>
      {game.voice.available && <button type="button" role="switch" aria-checked={s.voiceOn} className="switch" onClick={() => game.setVoice(!s.voiceOn)}><i /><span className={t} style={sw(4)}>Giọng Mẹ đọc thoại</span></button>}
      <button type="button" role="switch" aria-checked={s.shakeOn} className="switch" onClick={() => game.setShake(!s.shakeOn)}><i /><span className={t} style={sw(4)}>Rung màn hình</span></button>
      <button type="button" role="switch" aria-checked={s.mono} className="switch" onClick={() => game.setMono(!s.mono)}><i /><span className={t} style={sw(4)}>Truyện tranh đen trắng</span></button>
    </div>
  );
}

function Loadout({ s, game, onStart }: { s: Hud; game: Game; onStart?: () => void }) {
  const save = s.save;
  return (
    <div className="space-y-4">
      <section>
        <h3 className="font-display mb-2 text-[18px]">1 · Ai ở nhà dọn?</h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {CHARS.map((c) => {
            const open = isUnlocked(save, 'char', c.id, c.unlock), on = save.char === c.id;
            return (
              <button key={c.id} type="button" onClick={() => (open ? game.chooseLoadout(c.id, save.weapon, save.heat) : game.buyUnlock('char', c.id))} className={`card-hover relative flex items-start gap-2.5 border-[4px] border-ink p-2.5 text-left shadow-[4px_4px_0_#0d0a14] ${on ? 'bg-glove' : 'bg-paper'} ${open ? '' : 'saturate-[.25]'}`} aria-pressed={on}>
                <Portrait id={c.id} size={54} />
                <span className="min-w-0"><b className="font-display block text-[15px] leading-tight">{c.name}</b><span className="block text-[11px] font-extrabold uppercase opacity-70">{c.title} · ❤{c.hp}</span><span className="block text-[12px] font-bold leading-snug">{c.desc}</span>{!open && <span className="mt-1 inline-block bg-ink px-1.5 text-[11px] font-extrabold text-paper">{unlockText(c.unlock)}</span>}</span>
                {on && <span className="absolute -right-2 -top-3 rotate-12 text-[22px]">📌</span>}
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <h3 className="font-display mb-2 text-[18px]">2 · Vũ khí dọn dẹp</h3>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {WEAPONS.map((w) => {
            const open = isUnlocked(save, 'weapon', w.id, w.unlock), on = save.weapon === w.id;
            return (
              <button key={w.id} type="button" onClick={() => (open ? game.chooseLoadout(save.char, w.id, save.heat) : game.buyUnlock('weapon', w.id))} className={`card-hover flex items-center gap-2 border-[3px] border-ink p-2 text-left shadow-[3px_3px_0_#0d0a14] ${on ? 'bg-glove' : 'bg-paper'} ${open ? '' : 'saturate-[.25]'}`} aria-pressed={on}>
                <span className="text-[30px]">{w.icon}</span>
                <span className="min-w-0"><b className="block text-[13px] leading-tight">{w.name}</b><span className="block text-[11px] font-bold leading-snug opacity-80">{w.desc}</span>{!open && <span className="inline-block bg-ink px-1 text-[10px] font-extrabold text-paper">{unlockText(w.unlock)}</span>}</span>
              </button>
            );
          })}
        </div>
      </section>
      {onStart && (
        <section className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-dashed border-ink pt-3">
          <div className="flex items-center gap-3">
            <span className="font-display text-[18px]">3 · Độ khó tính</span>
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

function Perks({ s, game }: { s: Hud; game: Game }) {
  return (
    <>
      <p className="mb-3 text-[13px] font-bold">Đập heo đất để tu luyện. Áp dụng cho Tuần Lễ Sinh Tồn (Thử Thách Hôm Nay giữ công bằng).</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {PERKS.map((p) => {
          const lv = s.save.perks[p.id] ?? 0, cost = p.cost[lv];
          return (
            <button key={p.id} type="button" disabled={cost === undefined || s.save.bank < cost} onClick={() => game.buyPerk(p.id)} className="card-hover flex items-center gap-3 border-[3px] border-ink bg-paper p-2.5 text-left shadow-[3px_3px_0_#0d0a14] disabled:opacity-60">
              <span className="tile size-12 shrink-0 text-[26px]">{p.icon}</span>
              <span className="min-w-0 flex-1"><b className="block text-[14px]">{p.name}</b><span className="block text-[12px] font-bold opacity-80">{p.desc}</span><span className="mt-1 flex gap-1">{p.cost.map((_, i) => <i key={i} className={`h-2 w-5 border-2 border-ink ${i < lv ? 'bg-glove' : ''}`} />)}</span></span>
              <span className="shrink-0 font-display text-[15px]">{cost === undefined ? 'MAX' : <>{cost} <Coin /></>}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Achievements({ s }: { s: Hud }) {
  const got = s.save.ach.length;
  return (
    <>
      <p className="mb-3 font-extrabold">Đã nhận {got}/{ACHIEVEMENTS.length} giấy khen. Mẹ sẽ dán lên tủ lạnh.</p>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a) => {
          const ok = s.save.ach.includes(a.id);
          return (
            <div key={a.id} className={`border-[3px] border-ink p-1 ${ok ? 'bg-[#fff1c2] shadow-[4px_4px_0_#0d0a14]' : 'bg-paper opacity-55 grayscale'}`}>
              <div className="flex h-full flex-col items-center border-2 border-dashed border-[#c4851a] p-2 text-center">
                <span className="text-[32px]">{ok ? a.icon : '❔'}</span>
                <b className="font-display text-[14px] leading-tight">{a.name}</b>
                <span className="text-[11px] font-bold leading-snug">{a.desc}</span>
                <span className="mt-auto pt-1 text-[11px] font-extrabold">{ok ? '✔ Đã nhận' : <>Thưởng {a.reward} <Coin size={11} /></>}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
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

function Codex({ s }: { s: Hud }) {
  const [tab, set] = useState<'up' | 'relic' | 'duo' | 'foe' | 'mod' | 'log'>('up');
  const seen = new Set(s.save.seen);
  const tabs = [['up', 'Bản Năng'], ['duo', 'Tuyệt Phối'], ['relic', 'Gia Bảo'], ['foe', 'Quái & Trùm'], ['mod', 'Điều kiện ngày'], ['log', 'Lịch sử']] as const;
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">{tabs.map(([k, n]) => <button key={k} type="button" className={`btn-sm ${tab === k ? '!bg-glove' : ''}`} onClick={() => set(k)}>{n}</button>)}</div>
      {tab === 'up' && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{UPGRADES.map((u) => { const k = seen.has(u.id); return (
        <div key={u.id} className={`flex gap-2 border-[3px] border-ink p-2 ${k ? 'bg-paper' : 'bg-ink/10'}`}>
          <span className="tile size-10 shrink-0 text-[22px]" style={{ borderBottomColor: ELEM[u.el].col, borderBottomWidth: 5 }}>{k ? u.icon : '?'}</span>
          <span className="min-w-0"><b className="block text-[13px] leading-tight">{k ? u.name : '??? chưa gặp'}</b><span className="flex items-center gap-1"><RarityTag r={u.rarity} /><span className="text-[11px] font-extrabold" style={{ color: ELEM[u.el].col }}>{ELEM[u.el].name}</span></span>{k && <span className="block text-[11px] font-bold leading-snug">{u.desc(u.max)}</span>}</span>
        </div>); })}</div>}
      {tab === 'duo' && <div className="grid gap-2 sm:grid-cols-2">{DUOS.map((d) => (
        <div key={d.id} className="flex items-center gap-3 border-[3px] border-ink bg-paper p-2">
          <span className="tile size-12 shrink-0 text-[26px]" style={{ background: '#e7dcff' }}>{d.icon}</span>
          <span><b className="block text-[14px]">{d.name}</b><span className="block text-[12px] font-bold">{d.desc}</span><span className="text-[11px] font-extrabold opacity-70">{UP[d.needs[0]].icon} {UP[d.needs[0]].name} + {UP[d.needs[1]].icon} {UP[d.needs[1]].name}</span></span>
        </div>))}</div>}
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

export function MenuPanel({ panel, s, game, close }: { panel: Panel; s: Hud; game: Game; close: () => void }) {
  const bank = <span className="chip ml-2 align-middle text-[14px]"><Coin /> {s.save.bank}</span>;
  if (panel === 'setup') return <Modal wide title={<>Chuẩn bị Tuần Lễ Sinh Tồn {bank}</>} onClose={close}><Loadout s={s} game={game} onStart={() => { close(); game.startWeek('week'); }} /></Modal>;
  if (panel === 'wardrobe') return <Modal wide title={<>Tủ Đồ {bank}</>} onClose={close}><Loadout s={s} game={game} /></Modal>;
  if (panel === 'perks') return <Modal title={<>Tu Luyện {bank}</>} onClose={close}><Perks s={s} game={game} /></Modal>;
  if (panel === 'ach') return <Modal wide title="Bằng Khen" onClose={close}><Achievements s={s} /></Modal>;
  if (panel === 'codex') return <Modal wide title="Sổ Tay Sinh Tồn" onClose={close}><Codex s={s} /></Modal>;
  if (panel === 'help') return <Modal wide title="Cách chơi" onClose={close}><Help /></Modal>;
  return <Modal title="Cài đặt" onClose={close}><Settings s={s} game={game} /></Modal>;
}
