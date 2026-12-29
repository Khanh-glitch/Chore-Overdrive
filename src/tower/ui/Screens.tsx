import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import sauUrl from '@/assets/cosau.jpg';
import wallUrl from '@/assets/wall.jpg';
import { BOSS, type Door, type Lotto, MUTS, REWARDS, SAU, THEMES, TIPS } from '../game/floors';
import { RANKS, type Game, type Hud } from '../game/game';
import { HATS, PERKS, QUEST, WEAPONS } from '../game/meta';
import { ELEM, EVOS, fusion, UP } from '../game/upgrades';
import { HeroFace, Key, mmss, MomFace, Phieu, sw } from './bits';

function Settings({ s, game, mono }: { s: Hud; game: Game; mono?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[14px] font-extrabold">
      <label className="inline-flex items-center gap-2.5"><span className="inked" style={sw(4)}>Âm lượng</span><input type="range" className="vol" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => game.setVolume(Number(e.target.value))} /></label>
      <button type="button" role="switch" aria-checked={s.music > 0} className="switch" onClick={() => game.setMusic(s.music > 0 ? 0 : 1)}><i /><span className="inked" style={sw(4)}>Nhạc</span></button>
      <button type="button" role="switch" aria-checked={s.reduce} className="switch" onClick={() => game.setReduce(!s.reduce)}><i /><span className="inked" style={sw(4)}>Giảm chớp sáng</span></button>
      {mono && <button type="button" role="switch" aria-checked={s.mono} className="switch" onClick={() => game.setMono(!s.mono)}><i /><span className="inked" style={sw(4)}>Soi nét (tắt màu)</span></button>}
    </div>
  );
}

/* ================================================================== title */

export function Title({ s, game }: { s: Hud; game: Game }) {
  const { save: v } = s, open = s.menu !== 'main', done = v.quests.filter((q) => q.p >= QUEST(q.id).n).length;
  return (
    <>
      <section className={`dep-cursor absolute inset-0 flex flex-col justify-end p-[clamp(16px,4vw,58px)] max-sm:justify-between max-sm:pt-[max(26px,env(safe-area-inset-top))] ${open ? 'max-lg:invisible' : ''}`}>
        <h1 className="font-display inked leading-[0.9] text-paper text-[clamp(46px,min(9.4vw,16.5vh),150px)]" style={sw(16)}>
          <span className="slant block">MOM'S</span><span className="slant block">COMING</span><span className="slant block text-glove">HOME</span>
        </h1>
        <div>
          <p className="font-display slant mt-[1.4vh] inline-block bg-alarm px-[0.55em] pb-[0.22em] pt-[0.16em] text-[clamp(17px,min(2.9vw,4.4vh),40px)] leading-none text-paper shadow-[5px_5px_0_#0d0a14]">NHÀ ỐNG VÔ TẬN</p>
          {v.runs > 0 && <p className="inked mt-2 hidden text-[13px] font-extrabold max-sm:block" style={sw(5)}>🎫 {v.phieu} phiếu, kỷ lục tầng {v.floor}</p>}
          <p className="inked mt-[2vh] max-w-[36ch] text-[clamp(14px,2.1vh,19px)] font-extrabold leading-snug max-sm:hidden" style={sw(5)}>Mẹ đang leo cầu thang sau lưng bạn. Dọn sạch từng tầng, chọn cửa, chạy tiếp. Nhà mình mấy lầu? Không ai biết.</p>
          <div className="mt-[2.4vh] flex flex-wrap items-center gap-x-4 gap-y-3.5">
            <button type="button" className="btn text-[clamp(20px,3.3vh,32px)]" onClick={() => game.startRun()} autoFocus><span>Bắt đầu dọn</span></button>
            <button type="button" className="btn btn-alt text-[clamp(14px,2.1vh,19px)]" onClick={() => game.menu('gear')}><span>Đồ nghề</span></button>
            <button type="button" className="btn btn-alt text-[clamp(14px,2.1vh,19px)]" onClick={() => game.menu('shop')}><span>Tiệm cô Sáu</span></button>
            <button type="button" className="btn btn-alt text-[clamp(14px,2.1vh,19px)]" onClick={() => game.menu('quest')}><span>Nhiệm vụ{done ? ` (${done})` : ''}</span></button>
          </div>
          <div className="mt-[2.4vh]"><Settings s={s} game={game} /></div>
          <ul className="mt-[2vh] flex flex-wrap gap-x-5 gap-y-2.5 text-[13px] font-extrabold pointer-coarse:hidden">
            {([[['W', 'A', 'S', 'D'], 'chạy'], [['J'], 'giữ để quét'], [['Space'], 'lướt, né đòn'], [['R'], 'xả nồi Nộ'], [['1', '2', '3'], 'đổi chiêu']] as const).map(([k, t]) => <li key={t} className="flex items-center gap-1.5">{k.map((x) => <Key key={x}>{x}</Key>)}<span className="inked ml-1" style={sw(4)}>{t}</span></li>)}
          </ul>
        </div>
      </section>
      {!open && v.runs > 0 && (
        <aside className="absolute right-[clamp(12px,2.4vw,34px)] top-[max(18px,env(safe-area-inset-top))] rotate-[2deg] border-[4px] border-ink bg-paper px-4 py-2.5 text-[14px] text-ink shadow-[5px_5px_0_#0d0a14] max-sm:hidden">
          <div className="flex items-center justify-between gap-5"><span>Phiếu bé ngoan</span><Phieu n={v.phieu} /></div><div className="flex justify-between gap-5"><span>Tầng cao nhất</span><b className="font-extrabold">{v.floor}</b></div><div className="flex justify-between gap-5"><span>Điểm cao nhất</span><b className="font-extrabold tabular-nums">{v.best.toLocaleString('vi-VN')}</b></div>
        </aside>
      )}
      {open && <Panel s={s} game={game} />}
    </>
  );
}

const TAB: [Exclude<Hud['menu'], 'main'>, string][] = [['gear', 'Đồ nghề'], ['shop', 'Tiệm cô Sáu'], ['quest', 'Nhiệm vụ']];
function Panel({ s, game }: { s: Hud; game: Game }) {
  return (
    <section className="dep-cursor absolute inset-y-0 right-0 flex w-[min(640px,100%)] flex-col border-l-[6px] border-ink text-ink" style={{ animation: 'panel .24s cubic-bezier(.2,.9,.3,1) both' }} aria-label="Menu">
      <header className="flex items-end gap-1.5 bg-ink px-3 pt-3">
        {TAB.map(([id, n]) => <button key={id} type="button" onClick={() => game.menu(id)} className={`font-display px-3 pb-2.5 pt-2.5 text-[clamp(13px,1.9vh,17px)] leading-none ${s.menu === id ? 'bg-[#fffdf6] text-ink' : 'bg-paper/20 text-paper hover:bg-paper/35'}`}>{n}</button>)}
        <span className="ml-auto pb-2.5 text-[17px] text-paper"><Phieu n={s.save.phieu} /></span>
        <button type="button" aria-label="Đóng" onClick={() => game.menu('main')} className="font-display mb-1.5 ml-1 grid size-9 place-items-center bg-alarm text-paper">X</button>
      </header>
      <div className="oly min-h-0 flex-1 overflow-y-auto px-[clamp(14px,2vw,24px)] py-4" style={{ touchAction: 'pan-y' }}>{s.menu === 'gear' ? <Gear s={s} game={game} /> : s.menu === 'shop' ? <Shop s={s} game={game} /> : <Quests s={s} />}</div>
    </section>
  );
}

const Buy = ({ on, own, cost, have, go }: { on: boolean; own: boolean; cost: number; have: number; go: () => void }) => (
  <button type="button" onClick={go} disabled={on} className={`font-display shrink-0 border-[3px] border-ink px-3 py-2 text-[14px] leading-none ${on ? 'bg-[#8fd3a8]' : own ? 'bg-paper hover:bg-glove' : have >= cost ? 'bg-glove hover:bg-[#ffe162]' : 'bg-ink/10 text-ink/50'}`}>{on ? 'Đang dùng' : own ? 'Dùng' : <Phieu n={cost} />}</button>
);
function Gear({ s, game }: { s: Hud; game: Game }) {
  const v = s.save;
  return (
    <>
      <h2 className="font-display text-[26px] leading-tight">Chọn đồ nghề</h2>
      <ul className="mt-2 space-y-2">
        {WEAPONS.map((w) => {
          const own = v.weapons.includes(w.id), on = v.weapon === w.id, bars: [string, number][] = [['Nhanh', w.spd / 1.3], ['Rộng', w.range / 1.15], ['Đau', w.dmg / 2], ['Lau', w.scrub / 2]];
          return (
            <li key={w.id} className={`flex items-center gap-3 border-[3px] border-ink px-3 py-2 ${on ? 'bg-[#fff1b8]' : 'bg-white/85'}`}>
              <span className={`sticker text-[36px] leading-none ${own ? '' : 'grayscale'}`}>{w.ic}</span>
              <div className="min-w-0 flex-1"><b className="font-display block text-[16px] font-normal leading-tight">{w.name}</b><p className="text-[13px] leading-snug">{w.desc}</p><div className="mt-1 flex gap-2.5 text-[10.5px] font-extrabold">{bars.map(([n, k]) => <span key={n} className="flex-1">{n}<i className="mt-0.5 block h-[5px] bg-ink/15"><i className="block h-full bg-ink" style={{ width: `${Math.min(1, k) * 100}%` }} /></i></span>)}</div></div>
              <Buy on={on} own={own} cost={w.cost} have={v.phieu} go={() => game.gear('weapon', w.id)} />
            </li>
          );
        })}
      </ul>
      <h2 className="font-display mt-5 text-[26px] leading-tight">Đội gì lên đầu</h2>
      <ul className="mt-2 grid grid-cols-2 gap-2 max-sm:grid-cols-1">
        {HATS.map((h) => { const own = v.hats.includes(h.id), on = v.hat === h.id; return <li key={h.id} className={`flex items-center gap-2.5 border-[3px] border-ink px-2.5 py-2 ${on ? 'bg-[#fff1b8]' : 'bg-white/85'}`}><span className={`sticker text-[28px] leading-none ${own ? '' : 'grayscale'}`}>{h.ic}</span><div className="min-w-0 flex-1"><b className="block text-[14px] font-extrabold leading-tight">{h.name}</b><p className="text-[12px] leading-snug">{h.desc}</p></div><Buy on={on} own={own} cost={h.cost} have={v.phieu} go={() => game.gear('hat', h.id)} /></li>; })}
      </ul>
    </>
  );
}
function Shop({ s, game }: { s: Hud; game: Game }) {
  const [line, set] = useState(() => Math.floor(Math.random() * SAU.length));
  return (
    <>
      <div className="relative flex h-[150px] items-start overflow-hidden border-[4px] border-ink bg-[#ffd32c]"><img src={sauUrl} alt="Cô Sáu bán hàng" className="h-[215px] w-auto shrink-0 self-start object-cover" /><p className="mr-3 mt-4 flex-1 rounded-[18px] rounded-bl-[3px] border-[3px] border-ink bg-white px-3.5 py-2.5 text-[15px] font-extrabold leading-snug">{SAU[line]}</p></div>
      <p className="mt-3 text-[14px] leading-snug">Phiếu bé ngoan có được sau mỗi ván và khi xong nhiệm vụ. Mua ở đây là giữ luôn, không mất khi ăn dép.</p>
      <ul className="mt-2 space-y-2">
        {PERKS.map((p) => {
          const l = s.save.perks[p.id] ?? 0, max = l >= p.max, c = p.cost(l);
          return (
            <li key={p.id} className="flex items-center gap-3 border-[3px] border-ink bg-white/85 px-3 py-2">
              <span className="sticker text-[30px] leading-none">{p.ic}</span>
              <div className="min-w-0 flex-1"><b className="font-display block text-[16px] font-normal leading-tight">{p.name}</b><p className="text-[13px] leading-snug">{p.desc}</p><div className="mt-1 flex gap-1">{Array.from({ length: p.max }, (_, i) => <i key={i} className={`h-[7px] w-[22px] border-2 border-ink ${i < l ? 'bg-glove' : 'bg-white'}`} />)}</div></div>
              <button type="button" disabled={max} onClick={() => { game.buyPerk(p.id); set((line + 1) % SAU.length); }} className={`font-display border-[3px] border-ink px-3 py-2 text-[14px] leading-none ${max ? 'bg-[#8fd3a8]' : s.save.phieu >= c ? 'bg-glove hover:bg-[#ffe162]' : 'bg-ink/10 text-ink/50'}`}>{max ? 'Tối đa' : <Phieu n={c} />}</button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
function Quests({ s }: { s: Hud }) {
  return (
    <>
      <h2 className="font-display text-[26px] leading-tight">Mẹ dặn</h2>
      <ul className="mt-2 space-y-2">{s.save.quests.map((q) => { const d = QUEST(q.id), ok = q.p >= d.n; return <li key={q.id} className="border-[3px] border-ink bg-white/85 px-3 py-2"><div className="flex items-center justify-between gap-3"><b className={`text-[15px] font-extrabold ${ok ? 'line-through' : ''}`}>{d.text}</b><Phieu n={`+${d.pay}`} className="text-[15px]" /></div><div className="mt-1.5 flex items-center gap-2 text-[12px] font-extrabold tabular-nums"><i className="h-[10px] flex-1 border-2 border-ink bg-white"><i className="block h-full bg-glove" style={{ width: `${(q.p / d.n) * 100}%` }} /></i>{q.p}/{d.n}</div></li>; })}</ul>
      <h2 className="font-display mt-5 text-[26px] leading-tight">Sổ tay hợp thể <span className="text-[16px]">({s.save.evo.length}/{EVOS.length})</span></h2>
      <p className="text-[13px] leading-snug">Gom đủ hai bản năng đúng cấp, tờ rơi hợp thể sẽ tự xuất hiện.</p>
      <ul className="mt-2 space-y-1.5">{EVOS.map((u) => { const [a, b] = u.evo!, ok = s.save.evo.includes(u.id); return <li key={u.id} className={`flex items-center gap-2 border-[3px] border-ink px-2.5 py-1.5 text-[13px] ${ok ? 'bg-[#fff1b8]' : 'bg-white/85'}`}><span className="text-[20px]">{UP(a[0]).ic}</span><span className="flex-1 leading-tight">{UP(a[0]).name} <b className="font-extrabold">cấp {a[1]}</b></span><b className="font-display">+</b><span className="text-[20px]">{UP(b[0]).ic}</span><span className="flex-1 leading-tight">{UP(b[0]).name}</span><b className="font-display">=</b><span className={`w-[132px] text-right font-extrabold leading-tight ${ok ? '' : 'text-ink/45'}`}>{ok ? `${u.ic} ${u.name}` : '???'}</span></li>; })}</ul>
      <Board floor={s.save.floor} className="mt-5" />
    </>
  );
}
/** However high you climb, Mrs Six's kid is one floor above. That is the lore. */
function Board({ floor, className = '' }: { floor: number; className?: string }) {
  const rows = [{ n: 'Con cô Sáu', f: Math.max(9, floor + 1) }, { n: 'Con bác Tư (du học)', f: 7 }, { n: 'Cháu bà Bảy', f: 5 }, { n: 'Lớp trưởng', f: 3 }, { n: 'Con mèo nhà mình', f: 1 }, { n: 'Bạn', f: floor, me: true }].sort((a, b) => b.f - a.f || (a.n === 'Bạn' ? -1 : 1)) as { n: string; f: number; me?: boolean }[];
  return (
    <div className={className}><h3 className="font-display text-[18px] leading-tight">Bảng vàng Con Nhà Người Ta</h3><ol className="mt-1 text-[13.5px]">{rows.map((r, i) => <li key={r.n} className={`flex justify-between px-1.5 ${r.me ? 'bg-glove font-extrabold' : ''}`}><span>{i + 1}. {r.n}</span><span className="tabular-nums">tầng {r.f}</span></li>)}</ol></div>
  );
}

/* ================================================================== picking: flyers on a wall */

const ADS = ['KHOAN CẮT BÊ TÔNG', 'HÚT HẦM CẦU 24/7', 'DẠY KÈM QUÉT NHÀ', 'CHO THUÊ CON NGOAN', 'THU MUA VE CHAI'];
const Wall = ({ children, label }: { children: ReactNode; label: string }) => (
  <section className="dep-cursor absolute inset-0 overflow-y-auto" style={{ touchAction: 'pan-y' }} aria-label={label}>
    <div className="fixed inset-0 bg-cover bg-top" style={{ backgroundImage: `linear-gradient(rgb(13 10 20 / .34), rgb(13 10 20 / .62)), url(${wallUrl})`, animation: 'fade .16s both' }} />
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>{ADS.map((a, i) => <span key={a} className="font-display absolute whitespace-nowrap leading-none" style={{ left: `${[3, 60, 5, 58, 34][i]}%`, top: `${[17, 11, 82, 86, 94][i]}%`, rotate: `${[-5, 3, 4, -3, 1][i]}deg`, fontSize: 'clamp(15px,2.5vw,36px)', color: i % 2 ? '#a3202c' : '#23408f', opacity: 0.42 }}>{a}<br /><span className="text-[0.6em]">0909.{318 + i * 77}.DÉP</span></span>)}</div>
    <div className="relative grid min-h-full content-center justify-items-center gap-[2.6vh] px-4 py-8">{children}</div>
  </section>
);
export function Pick({ s, game }: { s: Hud; game: Game }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = window.setTimeout(() => first.current?.focus({ preventScroll: true }), 900); return () => window.clearTimeout(t); }, [s.choices]);
  return (
    <Wall label="Chọn bản năng">
      <h2 className="font-display inked text-center text-[clamp(26px,5.6vh,56px)] leading-none" style={{ ...sw(11), animation: 'pop .2s both' }}>{s.rare ? 'Tờ rơi hàng xịn' : 'Xé một tờ đi con'}</h2>
      <div className="flex w-full max-w-[1060px] justify-center gap-[clamp(10px,2.2vw,30px)] max-md:flex-col max-md:items-center">
        {s.choices.map((u, i) => {
          const lv = (s.have[u.id] ?? 0) + 1, col = u.curse ? '#b3122a' : u.evo ? '#0d0a14' : ELEM[u.el].col, f = fusion(u.id), mate = f && !s.have[f.id] ? f.evo!.find(([q]) => q !== u.id) : null;
          return (
            <button key={`${u.id}${lv}`} ref={i === 0 ? first : undefined} type="button" onClick={() => game.choose(i)} className={`flyer group relative flex flex-1 flex-col text-left text-ink max-md:w-full max-md:max-w-[460px] max-md:flex-none ${u.evo ? 'bg-glove' : u.curse ? 'bg-[#ffd9dc]' : 'bg-[#fffdf4]'}`} style={{ rotate: `${[-2.2, 1.1, -1][i]}deg`, animation: `deal .3s ${i * 0.07}s cubic-bezier(.2,.9,.3,1.2) backwards` }}>
              <span className="absolute -top-3 left-1/2 z-[1] h-6 w-20 -translate-x-1/2 rotate-[-3deg] bg-[#e9dfae]/85" aria-hidden />
              <span className="flex items-center justify-between px-3.5 pb-1.5 pt-3.5 text-paper" style={{ background: col }}><span className="font-display text-[15px] leading-none">{u.evo ? 'HỢP THỂ' : u.curse ? 'CẨN THẬN LỪA ĐẢO' : `HỆ ${ELEM[u.el].name.toUpperCase()}`}</span><span className="bg-paper px-1.5 py-0.5 text-[12px] font-extrabold leading-none text-ink">{lv > 1 ? `CẤP ${lv}` : u.max > 1 ? 'MỚI' : 'ĐỘC BẢN'}</span></span>
              <span className="flex flex-1 flex-col px-4 pb-3 pt-3 max-md:flex-row max-md:items-center max-md:gap-3">
                <span className="sticker self-center text-[clamp(44px,9.4vh,88px)] leading-none transition-transform duration-150 group-hover:scale-110 group-hover:rotate-6 max-md:text-[40px]">{u.ic}</span>
                <span className="block">
                  <span className="mt-[1.6vh] block font-display text-[clamp(19px,2.05vw,27px)] leading-[1.14] max-md:mt-0">{u.name}</span>
                  <span className="mt-2 block text-[15px] leading-snug max-md:mt-1 max-md:text-[13.5px]">{u.desc(lv)}</span>
                  {mate && <span className="mt-2 block text-[12.5px] font-extrabold leading-snug" style={{ color: col }}>Ghép với {UP(mate[0]).ic} {UP(mate[0]).name} để hợp thể{s.have[mate[0]] ? ' (bạn đang có)' : ''}</span>}
                </span>
              </span>
              <span className="flyer-tabs" aria-hidden>{Array.from({ length: 8 }, (_, k) => <span key={k} style={{ animationDelay: `${k * -0.13}s` }}>{k === 3 ? `PHÍM ${i + 1}` : '0909.XÉ.LẸ'}</span>)}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <button type="button" className="btn btn-alt text-[clamp(14px,2.1vh,19px)] disabled:opacity-45" disabled={s.rolls <= 0} onClick={() => game.reroll()}><span>Tìm tờ khác, còn {s.rolls} lượt <Key>Q</Key></span></button>
        <button type="button" className="btn btn-alt text-[clamp(14px,2.1vh,19px)]" onClick={() => game.skipPick()}><span>Thôi, đưa 12k <Key>X</Key></span></button>
      </div>
    </Wall>
  );
}

/* ================================================================== the landing: three doors, one shopkeeper */

const DoorCard = ({ d, i, go }: { d: Door; i: number; go: () => void }) => {
  const t = THEMES[d.theme], m = MUTS[d.mut], r = REWARDS[d.reward];
  return (
    <button type="button" onClick={go} className="group relative flex min-w-0 flex-1 flex-col items-center text-center max-md:w-full max-md:max-w-[460px]" style={{ animation: `deal .3s ${i * 0.07}s cubic-bezier(.2,.9,.3,1.2) backwards` }}>
      <span className="relative w-full border-[6px] border-b-0 border-ink px-3 pb-3 pt-3 transition-transform duration-150 group-hover:-translate-y-2 group-focus-visible:-translate-y-2 max-md:py-2" style={{ background: t.col }}>
        <span className="pointer-events-none absolute inset-[9px] border-[3px] border-ink/35" aria-hidden /><span className="absolute right-4 top-1/2 size-4 rounded-full border-[3px] border-ink bg-glove" aria-hidden />
        <span className="relative mx-auto block w-[88%] -rotate-1 border-[3px] border-ink bg-paper px-2 pb-1.5 pt-1 text-ink"><b className="font-display block text-[clamp(16px,1.65vw,22px)] font-normal leading-tight">{t.name}</b><span className="block text-[12.5px] leading-tight">{t.note}</span></span>
        <span className="sticker relative my-[1.2vh] block text-[clamp(36px,7.6vh,70px)] leading-none transition-transform group-hover:scale-110 max-md:hidden">{t.ic}</span>
        <span className="relative mx-auto mt-1 block w-[86%] rotate-[1.4deg] bg-[#fff2a8] px-3 pb-2 pt-1.5 text-ink shadow-[3px_3px_0_rgb(13_10_20/.5)]"><b className="block text-[14.5px] font-extrabold leading-tight">{m.ic} {m.name}</b><span className="mt-0.5 block text-[12.5px] leading-snug">{m.desc}</span></span>
        {d.boss && <span className="hazard absolute inset-x-[-10px] bottom-[47%] -rotate-[6deg] py-1 max-md:bottom-auto max-md:top-0"><span className="font-display bg-ink px-2 py-0.5 text-[14px] leading-none text-alarm">{BOSS[d.boss].ic} CÓ TRÙM</span></span>}
      </span>
      <span className="w-full border-[4px] border-ink bg-[#7a4a34] px-2 py-1.5 text-[14px] font-extrabold leading-tight text-paper"><Key>{i + 1}</Key> <span className="ml-1">Dọn xong được: {r.ic} {r.name}</span></span>
    </button>
  );
};
export function Stairs({ s, game }: { s: Hud; game: Game }) {
  const [line, set] = useState(() => Math.floor(Math.random() * SAU.length));
  return (
    <Wall label="Chiếu nghỉ">
      <div className="flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex items-center gap-3"><HeroFace className="size-[54px] rounded-full border-[4px] border-ink bg-white" /><h2 className="font-display inked text-[clamp(22px,4.6vh,44px)] leading-none" style={sw(10)}>{s.won ? 'Phá đảo 5 tầng!' : `Chiếu nghỉ tầng ${s.floor}`}</h2></div>
        <div className="flex items-center gap-5"><span className="font-display inked text-[clamp(20px,4vh,38px)] leading-none text-glove" style={sw(9)}>{s.coins}k</span><span className="inline-flex items-center gap-2"><MomFace i={s.time < 40 ? 1 : 0} className="size-[46px] rounded-full border-[4px] border-ink" /><span className={`font-display inked text-[clamp(20px,4vh,38px)] leading-none tabular-nums ${s.time < 40 ? 'text-alarm' : ''}`} style={sw(9)}>{mmss(s.time)}</span></span></div>
      </div>
      <ul className="flex w-full max-w-[1120px] flex-wrap gap-x-6 gap-y-1 text-[14px] font-extrabold">{s.notes.map((n) => <li key={n} className="inked" style={sw(5)}>{n}</li>)}</ul>
      <div className="flex w-full max-w-[1120px] items-stretch justify-center gap-[clamp(10px,1.8vw,26px)] max-md:flex-col max-md:items-center">{s.doors.map((d, i) => <DoorCard key={i} d={d} i={i} go={() => game.go(i)} />)}</div>
      <div className="flex w-full max-w-[1120px] items-stretch border-[5px] border-ink bg-[#ffd32c] text-ink max-md:flex-col">
        <div className="relative flex w-[34%] shrink-0 overflow-hidden max-md:h-[116px] max-md:w-full"><img src={sauUrl} alt="Cô Sáu" className="h-[196px] w-[210px] shrink-0 object-cover object-top" /><p className="relative -ml-5 mt-3 h-max flex-1 rounded-[16px] rounded-bl-[3px] border-[3px] border-ink bg-white px-2.5 py-1.5 text-[13px] font-extrabold leading-snug">{SAU[line]}</p></div>
        <ul className="grid flex-1 grid-cols-2 gap-2 p-2.5">{s.goods.map((g, i) => { const ok = !g.sold && s.coins >= g.price; return <li key={g.id}><button type="button" disabled={g.sold} onClick={() => { game.buy(i); set((line + 1) % SAU.length); }} className={`flex h-full w-full items-center gap-2.5 border-[3px] border-ink px-2.5 py-2 text-left ${g.sold ? 'bg-ink/15 text-ink/45' : ok ? 'bg-paper hover:bg-white' : 'bg-paper/70'}`}><span className={`text-[27px] leading-none ${g.sold ? 'grayscale' : ''}`}>{g.ic}</span><span className="min-w-0 flex-1"><b className="block text-[14px] font-extrabold leading-tight">{g.name}</b><span className="block text-[12px] leading-tight">{g.sold ? 'Đã mua' : g.desc}</span></span><b className={`font-display text-[17px] font-normal ${ok || g.sold ? '' : 'text-pen'}`}>{g.sold ? '✓' : `${g.price}k`}</b></button></li>; })}</ul>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 text-[14px] font-extrabold"><span className="inked" style={sw(5)}>Chọn một cánh cửa để leo tiếp</span><button type="button" className="btn btn-alt text-[14px]" onClick={() => game.retire()}><span>Nghỉ, xuống ăn cơm (nhận thưởng)</span></button></div>
      {s.ticket && <Scratch t={s.ticket} game={game} />}
    </Wall>
  );
}

/** A real scratch card: rub the silver, then face the truth. */
function Scratch({ t, game }: { t: Lotto; game: Game }) {
  const cv = useRef<HTMLCanvasElement>(null), n = useRef(0), [open, set] = useState(false);
  useEffect(() => {
    const c = cv.current!, g = c.getContext('2d')!; g.fillStyle = '#b9bdcc'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? '#a7abbd' : '#cdd1de'; g.fillRect(Math.random() * c.width, Math.random() * c.height, 60, 5); }
    g.fillStyle = '#5a5570'; g.font = '30px "Dela Gothic One"'; g.textAlign = 'center'; g.fillText('CÀO Ở ĐÂY', c.width / 2, c.height / 2 + 11);
  }, []);
  const rub = (e: PointerEvent<HTMLCanvasElement>) => {
    if (open) return; const c = cv.current!, r = c.getBoundingClientRect(), g = c.getContext('2d')!, x = ((e.clientX - r.left) / r.width) * c.width, y = ((e.clientY - r.top) / r.height) * c.height;
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fill(); game.snd.scratch(); if (++n.current > 26) reveal();
  };
  const reveal = () => { if (open) return; set(true); if (t.win) { game.snd.level(); game.snd.ding(); } else game.snd.timeDown(); };
  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-ink/75 p-5" role="dialog" aria-label="Vé số cào">
      <div className="w-[min(420px,100%)] -rotate-2 border-[5px] border-ink bg-[#ffe9b0] p-4 text-center text-ink shadow-[10px_10px_0_#0d0a14]" style={{ animation: 'slam .26s both' }}>
        <div className="font-display text-[24px] leading-tight text-pen">VÉ SỐ CÔ SÁU</div><div className="text-[13px]">Giải độc đắc 150k. Tỉ lệ trúng: hên xui.</div>
        <div className="relative mt-3 grid h-[130px] place-items-center border-[4px] border-ink bg-white"><div><div className={`font-display text-[36px] leading-none ${t.win ? 'text-pen' : 'text-ink/60'}`}>{t.text}</div><div className="mt-1.5 text-[14px] font-extrabold">{t.sub}</div></div><canvas ref={cv} width={400} height={130} className="absolute inset-0 h-full w-full cursor-pointer touch-none" style={{ opacity: open ? 0 : 1, transition: 'opacity .3s' }} onPointerMove={rub} onPointerDown={rub} /></div>
        <div className="mt-4 flex justify-center gap-4">{open ? <button type="button" className="btn text-[18px]" onClick={() => game.claim()} autoFocus><span>{t.win ? 'Nhận' : 'Thôi kệ'}</span></button> : <button type="button" className="btn btn-alt text-[15px]" onClick={reveal}><span>Lười cào, mở luôn</span></button>}</div>
      </div>
    </div>
  );
}

/* ================================================================== report, pause, loading */

export function Report({ s, game }: { s: Hud; game: Game }) {
  const r = s.result!, again = useRef<HTMLButtonElement>(null), [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]), [carrot] = useState(() => game.meta.carrot());
  useEffect(() => { const t = window.setTimeout(() => again.current?.focus({ preventScroll: true }), 700); return () => window.clearTimeout(t); }, []);
  const rows: [string, string][] = [['Leo tới', `tầng ${r.floor}${r.high ? ' (kỷ lục mới)' : ''}`], ['Món đã dọn', `${r.cleaned}`], ['Quái đã tiễn', `${r.foes}`], ['Liên hoàn dài nhất', `${r.combo}`], ['Hạng cao nhất', RANKS[r.top].n], ['Tiền lẻ nhặt được', `${r.coins}k`], ['Chén con gà đã vỡ', r.broken ? `${r.broken} cái` : 'không cái nào']];
  return (
    <section className="dep-cursor absolute inset-0 flex items-center gap-7 overflow-y-auto p-[clamp(12px,3vw,46px)] max-lg:flex-col max-lg:justify-start" style={{ touchAction: 'pan-y' }} aria-label="Kết quả">
      <div className="relative w-[min(100%,480px)] shrink-0 -rotate-[1.4deg]" style={{ animation: 'sheet .34s cubic-bezier(.2,.9,.3,1.15) both' }}>
        <div className="oly border-[4px] border-ink px-6 pb-5 pt-4 text-ink shadow-[9px_9px_0_#0d0a14] max-sm:px-4">
          <div className="border-l-[3px] border-pen/60 pl-4">
            <div className="text-[13px] font-extrabold">Sổ liên lạc gia đình. Môn: Việc nhà</div>
            <h2 className={`mt-0.5 font-display text-[clamp(34px,6.6vh,60px)] leading-[1.06] ${r.win ? 'text-ink' : 'text-pen'}`}>{r.win ? 'NGOAN!' : 'ĂN DÉP!'}</h2>
            <p className="text-[14px]">Biệt danh: <b className="font-extrabold">{r.nick}</b></p>
            <dl className="mt-2 space-y-[2px] text-[14.5px]">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-4"><dt>{a}</dt><dd className="text-right font-extrabold tabular-nums">{b}</dd></div>)}</dl>
            <div className="mt-2.5 text-[13px] font-extrabold">Lời phê của mẹ</div>
            <p className="font-hand text-[clamp(22px,3.3vh,29px)] leading-[1.15] text-pen">{r.line}</p>
            <p className="mt-1.5 text-[14px]">Điểm <b className="text-[17px] font-extrabold tabular-nums">{r.score.toLocaleString('vi-VN')}</b>{r.best && <b className="font-extrabold text-pen"> (kỷ lục mới)</b>}</p>
            {Object.keys(r.have).length > 0 && <p className="mt-1 text-[22px] leading-tight">{Object.keys(r.have).map((id) => <span key={id} title={UP(id).name}>{UP(id).ic} </span>)}</p>}
          </div>
        </div>
        <div className={`absolute -right-7 -top-6 grid size-[104px] place-items-center rounded-full border-[6px] border-pen font-display text-pen max-sm:right-0 max-sm:-top-3 max-sm:size-[80px] ${r.rank.length > 1 ? 'text-[32px] max-sm:text-[24px]' : 'text-[66px] max-sm:text-[46px]'}`} style={{ animation: 'stamp .3s .42s cubic-bezier(.3,1.3,.5,1) both' }} aria-label={`Xếp loại ${r.rank}`}><span className="leading-none">{r.rank}</span></div>
      </div>
      <div className="w-[min(100%,400px)] shrink-0">
        <div className="rotate-[1deg] border-[4px] border-ink bg-[#ffe9b0] px-5 py-4 text-ink shadow-[7px_7px_0_#0d0a14]" style={{ animation: 'sheet .34s .18s cubic-bezier(.2,.9,.3,1.15) both' }}>
          <div className="flex items-center justify-between"><span className="font-display text-[20px]">Phiếu bé ngoan</span><Phieu n={`+${r.phieu}`} className="font-display text-[24px]" /></div>
          {r.quests.map((q) => <div key={q.id} className="mt-1 flex justify-between gap-3 text-[13.5px]"><span>Nhiệm vụ: {q.text}</span><b className="font-extrabold">+{q.pay}</b></div>)}
          <div className="mt-1 text-[13.5px]">Đang có {s.save.phieu} phiếu.{carrot.now ? <> Đủ mua <b className="font-extrabold">{carrot.now}</b>.</> : ''}{carrot.next ? <> Thêm {carrot.next.lack} phiếu là có <b className="font-extrabold">{carrot.next.name}</b>.</> : ''}</div>
          <Board floor={s.save.floor} className="mt-3" />
        </div>
        <div className="mt-5 flex flex-wrap gap-4">
          <button ref={again} type="button" className="btn text-[clamp(18px,2.8vh,25px)]" onClick={() => game.startRun()}><span>Phục thù ngay</span></button>
          <button type="button" className="btn btn-alt text-[clamp(16px,2.4vh,21px)]" onClick={() => { game.toTitle(); game.menu('shop'); }}><span>Tiêu phiếu</span></button>
          <button type="button" className="btn btn-alt text-[clamp(16px,2.4vh,21px)]" onClick={() => game.toTitle()}><span>Về nhà</span></button>
        </div>
        <p className="inked mt-4 text-[13.5px] font-extrabold leading-snug" style={sw(5)}><span className="text-glove">Mẹo của Út: </span>{tip}</p>
      </div>
    </section>
  );
}

export function Pause({ s, game }: { s: Hud; game: Game }) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  return (
    <section className="dep-cursor absolute inset-0 grid content-center justify-items-start gap-[2.4vh] overflow-y-auto bg-ink/80 p-[clamp(18px,7vw,110px)]" aria-label="Tạm dừng">
      <h2 className="font-display text-[clamp(40px,9vh,88px)] leading-none">Tạm dừng</h2>
      <p className="max-w-[44ch] text-[16px]">Mẹ cũng dừng giữa cầu thang, một chân giơ lên. Chuyện này chỉ có trong game.</p>
      <p className="max-w-[44ch] text-[15px]"><b className="font-extrabold text-glove">Mẹo của Út: </b>{tip}</p>
      <div className="flex flex-wrap gap-5">
        <button type="button" className="btn text-[22px]" onClick={() => game.pause(false)} autoFocus><span>Dọn tiếp</span></button>
        <button type="button" className="btn btn-alt text-[22px]" onClick={() => { game.pause(false); game.startRun(); }}><span>Làm lại</span></button>
        <button type="button" className="btn btn-alt text-[22px]" onClick={() => { game.pause(false); game.toTitle(); }}><span>Bỏ cuộc</span></button>
      </div>
      <ul className="w-full max-w-[520px] space-y-1 text-[14px]"><li className="font-extrabold text-glove">Mẹ dặn</li>{s.save.quests.map((q) => { const d = QUEST(q.id); return <li key={q.id} className="flex justify-between gap-6"><span>{d.text}</span><b className="font-extrabold tabular-nums">{q.p}/{d.n}</b></li>; })}</ul>
      <Settings s={s} game={game} mono />
    </section>
  );
}

export const Loading = ({ error }: { error: string | null }) => (
  <section className="absolute inset-0 grid place-items-center bg-ink p-8 text-center">
    {error ? <p className="max-w-[44ch] text-[17px] leading-relaxed">{error}</p> : <div><MomFace i={0} className="mx-auto size-[120px] rounded-full border-[5px] border-paper" style={{ animation: 'lookout 1.6s ease-in-out infinite' }} /><p className="font-display mt-5 text-[clamp(20px,4vh,34px)]" style={{ animation: 'blink 1.1s infinite' }}>Đang bày bừa căn nhà</p></div>}
  </section>
);
