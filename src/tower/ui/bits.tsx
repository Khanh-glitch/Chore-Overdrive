import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import famUrl from '@/assets/fam.jpg';
import familyUrl from '@/assets/family.jpg';
import momUrl from '@/assets/mom.jpg';
import { WHO, type Who } from '../game/chat';

export const sw = (px: number) => ({ '--sw': `${px}px` }) as CSSProperties;
export const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
export const Key = ({ children }: { children: ReactNode }) => <kbd className="key font-sans">{children}</kbd>;

const cell = (url: string, c: number, r: number): CSSProperties => ({ backgroundImage: `url(${url})`, backgroundSize: '300% 200%', backgroundPosition: `${c * 50}% ${r * 100}%` });
/** 0 nghi ngờ, 1 nổi điên, 2 sốc, 3 hài lòng, 4 cầm dép, 5 rưng rưng */
export const MomFace = ({ i, className = '', style }: { i: number; className?: string; style?: CSSProperties }) => <span className={`block bg-no-repeat ${className}`} style={{ ...cell(momUrl, i % 3, Math.floor(i / 3)), ...style }} aria-hidden />;
export const Avatar = ({ who, className = '' }: { who: Who; className?: string }) => {
  const at = WHO[who].at;
  return <span className={`block shrink-0 bg-no-repeat ${className}`} style={at ? cell(famUrl, at[0], at[1]) : cell(momUrl, 0, 0)} role="img" aria-label={WHO[who].name} />;
};
export const HeroFace = ({ className = '' }: { className?: string }) => <span className={`block bg-no-repeat ${className}`} style={{ backgroundImage: `url(${familyUrl})`, backgroundSize: '270%', backgroundPosition: '76% 18%' }} aria-hidden />;

/** HUD clusters are authored at 1240 x 820 and scaled to whatever the player owns. */
export function useScale() {
  const f = () => Math.max(0.54, Math.min(1.14, innerHeight / 820, innerWidth / 1180));
  const [k, set] = useState(f);
  useEffect(() => { const g = () => set(f()); window.addEventListener('resize', g); return () => window.removeEventListener('resize', g); }, []);
  return k;
}

export const Phieu = ({ n, className = '' }: { n: number | string; className?: string }) => <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}><span className="sticker text-[1.15em] leading-none">🎫</span><b className="font-extrabold tabular-nums">{n}</b></span>;
