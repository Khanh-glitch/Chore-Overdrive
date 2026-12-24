import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import familyUrl from '@/assets/family.jpg';
import { CHAR, WEAPON } from '../game/data/loadout';
import { RELIC } from '../game/data/relics';
import { activeDuos, ELEM, RARITY, UP } from '../game/data/upgrades';
import type { Game } from '../game/game';

export const useHud = (game: Game) => useSyncExternalStore(game.hud.sub, game.hud.get);
export const sw = (px: number) => ({ '--sw': `${px}px` }) as CSSProperties;
export const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export const Key = ({ children }: { children: ReactNode }) => <kbd className="key font-sans">{children}</kbd>;

export const MomFace = ({ size = 48, className = '', style }: { size?: number; className?: string; style?: CSSProperties }) => (
  <span role="img" aria-label="Mẹ" className={`inline-block shrink-0 overflow-hidden rounded-full border-[3px] border-ink bg-glove ${className}`} style={{ width: size, height: size, backgroundImage: `url(${familyUrl})`, backgroundSize: '270%', backgroundPosition: '20% 21%', ...style }} />
);

/** Hand-drawn character portraits, coloured like their in-game outfits. */
export function Portrait({ id, size = 56, dead }: { id: string; size?: number; dead?: boolean }) {
  const c = CHAR[id] ?? CHAR.ti, shirt = hex(c.colors[0]), accent = hex(c.colors[2]), hair = c.hair;
  const bg = { ti: '#ffd426', na: '#ffc0d4', beo: '#bfe59a', teo: '#ffb77a' }[c.id] ?? '#ffd426';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <circle cx="32" cy="32" r="30" fill={bg} stroke="#0d0a14" strokeWidth="3.5" />
      <clipPath id={`pc-${c.id}`}><circle cx="32" cy="32" r="28.5" /></clipPath>
      <g clipPath={`url(#pc-${c.id})`} stroke="#0d0a14" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M10 64 C12 49 21 45 32 45 C43 45 52 49 54 64Z" fill={shirt} />
        <path d="M24 47 L32 55 L40 47" fill="none" stroke={accent} strokeWidth="3" />
        {c.id === 'na' && <><circle cx="11" cy="28" r="8" fill={hair} /><circle cx="53" cy="28" r="8" fill={hair} /></>}
        <ellipse cx="32" cy="32" rx={c.id === 'beo' ? 18 : 15} ry={c.id === 'beo' ? 16 : 15.5} fill="#ffd6ae" />
        {c.id === 'ti' && <path d="M15 30 C12 14 22 9 28 12 L27 6 L34 11 L40 6 L40 13 C50 11 53 22 49 30 C46 22 42 21 38 23 C34 17 28 25 22 22 C19 23 17 26 15 30Z" fill={hair} />}
        {c.id === 'na' && <path d="M16 30 C14 14 24 12 32 12 C40 12 50 14 48 30 C44 22 38 20 34 20 L30 24 L28 19 C24 21 19 24 16 30Z" fill={hair} />}
        {c.id === 'beo' && <path d="M14 28 C14 14 24 12 32 12 C40 12 50 14 50 28 C46 21 40 19 32 19 C24 19 18 21 14 28Z" fill={hair} />}
        {c.id === 'teo' && <><path d="M16 27 C16 12 48 12 48 27Z" fill={accent} /><path d="M44 24 C52 22 58 24 58 28 L45 29Z" fill={accent} /><path d="M18 26 C22 30 24 27 26 26" fill={hair} /></>}
        {c.id !== 'teo' && <path d="M16.5 26 C24 21.5 40 21.5 47.5 26" fill="none" stroke="#e0263a" strokeWidth="4" />}
        {dead ? <g strokeWidth="2"><path d="M22 31l6 5M28 31l-6 5M36 31l6 5M42 31l-6 5" /></g> : <><ellipse cx="25.5" cy="34" rx="2.6" ry="3.4" fill="#0d0a14" /><ellipse cx="38.5" cy="34" rx="2.6" ry="3.4" fill="#0d0a14" /><circle cx="26.4" cy="32.8" r="0.9" fill="#fff" stroke="none" /><circle cx="39.4" cy="32.8" r="0.9" fill="#fff" stroke="none" /></>}
        <path d={dead ? 'M27 43 Q32 39 37 43' : c.id === 'teo' ? 'M27 41 Q34 45 39 39' : 'M27 40 Q32 45 37 40'} fill="none" />
        {c.id === 'na' && <><circle cx="21" cy="39" r="2.5" fill="#ff8aa8" stroke="none" /><circle cx="43" cy="39" r="2.5" fill="#ff8aa8" stroke="none" /></>}
      </g>
    </svg>
  );
}

export function Hearts({ hp, max, size = 22, shield }: { hp: number; max: number; size?: number; shield?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-[3px]" role="meter" aria-label={`Máu ${hp} trên ${max}`} aria-valuenow={hp} aria-valuemin={0} aria-valuemax={max}>
      {Array.from({ length: Math.max(max, hp) }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" style={i < hp && hp === 1 ? { animation: 'beat 0.9s infinite' } : undefined}>
          <path d="M12 21C5 16 2 12.5 2 8.5 2 5.4 4.4 3 7.3 3c2 0 3.7 1.1 4.7 2.8C13 4.1 14.7 3 16.7 3 19.6 3 22 5.4 22 8.5c0 4-3 7.5-10 12.5Z" fill={i < hp ? '#ff2e3c' : 'rgb(13 10 20 / .55)'} stroke="#0d0a14" strokeWidth="2.6" />
          {i < hp && <path d="M6 8c0-1.4 1-2.4 2.3-2.4" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
        </svg>
      ))}
      {shield && <span className="ml-1 text-[18px]" title="Khiên bong bóng">🫧</span>}
    </div>
  );
}

export const Coin = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-label="xu" className="inline-block shrink-0 align-[-2px]"><circle cx="10" cy="10" r="8.4" fill="#ffd426" stroke="#0d0a14" strokeWidth="2.4" /><rect x="7.4" y="7.4" width="5.2" height="5.2" fill="#8a5a12" stroke="#0d0a14" strokeWidth="1.2" /></svg>
);

export function UpTile({ id, lv, size = 40, tip = 'up' }: { id: string; lv: number; size?: number; tip?: 'up' | 'down' | 'none' }) {
  const u = UP[id];
  if (!u) return null;
  return (
    <span className="group pointer-events-auto relative inline-block" tabIndex={tip === 'none' ? -1 : 0}>
      <span className="tile" style={{ width: size, height: size, fontSize: size * 0.52, background: u.rarity === 'nguyen' ? '#3a1020' : undefined, borderBottomColor: ELEM[u.el].col, borderBottomWidth: 6 }}>{u.icon}</span>
      {u.max > 1 && <b className="absolute -right-1 -top-1 grid size-[17px] place-items-center rounded-full border-2 border-ink bg-glove text-[10px] text-ink">{lv}</b>}
      {tip !== 'none' && <Tooltip side={tip}><b style={{ color: ELEM[u.el].col }}>{u.name}</b> {u.max > 1 && `· Lv${lv}`}<br /><span className="font-medium">{u.desc(lv)}</span></Tooltip>}
    </span>
  );
}

export function RelicTile({ id, size = 40, tip = 'up' }: { id: string; size?: number; tip?: 'up' | 'down' | 'none' }) {
  const r = RELIC[id];
  if (!r) return null;
  return (
    <span className="group pointer-events-auto relative inline-block" tabIndex={tip === 'none' ? -1 : 0}>
      <span className="tile rounded-full" style={{ width: size, height: size, fontSize: size * 0.52, background: '#ffe9a0' }}>{r.icon}</span>
      {tip !== 'none' && <Tooltip side={tip}><b>{r.name}</b><br /><span className="font-medium">{r.desc}</span></Tooltip>}
    </span>
  );
}

const Tooltip = ({ children, side }: { children: ReactNode; side: 'up' | 'down' }) => (
  <span className={`pointer-events-none absolute right-0 z-50 hidden w-56 border-[3px] border-ink bg-paper p-2 text-left text-[12px] font-extrabold leading-snug text-ink shadow-[4px_4px_0_#0d0a14] group-hover:block group-focus:block ${side === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'}`}>{children}</span>
);

export function BuildStrip({ ups, relics, size = 38, tip = 'up', className = '', hideEmpty }: { ups: Record<string, number>; relics: string[]; size?: number; tip?: 'up' | 'down' | 'none'; className?: string; hideEmpty?: boolean }) {
  const ids = Object.keys(ups).filter((k) => ups[k] > 0);
  const duos = activeDuos(ups);
  if (!ids.length && !relics.length) return hideEmpty ? null : <p className={`text-[12px] font-bold opacity-70 ${className}`}>Chưa có gì. Tay không bắt giặc.</p>;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {relics.map((id) => <RelicTile key={id} id={id} size={size} tip={tip} />)}
      {ids.map((id) => <UpTile key={id} id={id} lv={ups[id]} size={size} tip={tip} />)}
      {duos.map((d) => (
        <span key={d.id} className="group pointer-events-auto relative inline-block" tabIndex={tip === 'none' ? -1 : 0}>
          <span className="tile legend-shine" style={{ width: size, height: size, fontSize: size * 0.52, background: '#d9c2ff' }}>{d.icon}</span>
          {tip !== 'none' && <Tooltip side={tip}><b>Tuyệt phối: {d.name}</b><br /><span className="font-medium">{d.desc}</span></Tooltip>}
        </span>
      ))}
    </div>
  );
}

export const WeaponChip = ({ id, className = '' }: { id: string; className?: string }) => <span className={`chip ${className}`}>{WEAPON[id]?.icon} {WEAPON[id]?.name}</span>;

export const RarityTag = ({ r }: { r: keyof typeof RARITY }) => <span className="border-2 border-ink px-1.5 text-[11px] font-extrabold uppercase leading-[1.6] text-paper" style={{ background: RARITY[r].col }}>{RARITY[r].name}</span>;

export function Modal({ title, onClose, children, wide, tone = 'paper' }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; tone?: 'paper' | 'oly' }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', f, true);
    return () => window.removeEventListener('keydown', f, true);
  }, [onClose]);
  return (
    <div className="modal-wrap" role="dialog" aria-modal="true">
      <div className={`panel relative flex max-h-full w-full flex-col ${wide ? 'max-w-[1060px]' : 'max-w-[680px]'} ${tone === 'oly' ? 'oly' : ''}`} style={{ animation: 'rise .22s both' }}>
        <header className="flex items-center justify-between gap-3 border-b-[4px] border-ink bg-glove px-4 py-2.5 short:py-1">
          <h2 className="font-display text-[clamp(20px,3.4vh,30px)] leading-tight">{title}</h2>
          <button type="button" className="btn-sm" onClick={onClose} aria-label="Đóng">✕</button>
        </header>
        <div className="scroll-y min-h-0 flex-1 p-4 sm:p-5 short:p-2.5">{children}</div>
      </div>
    </div>
  );
}

/** Numbers that count up, like a coin tally. */
export function CountUp({ to, ms = 700 }: { to: number; ms?: number }) {
  const [v, set] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => { const k = Math.min(1, (t - t0) / ms); set(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v}</>;
}
