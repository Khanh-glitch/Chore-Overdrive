import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import { useHud } from '../game/store';
import { metaVersion, onMeta } from '../game/meta';
import type { Game } from '../game/game';

export const GameCtx = createContext<Game | null>(null);
export const useGame = () => useContext(GameCtx);
export const useMeta = () => useSyncExternalStore(onMeta, () => metaVersion);
export function useT() {
  const lang = useHud((s) => s.lang);
  return (vi: string, en: string) => (lang === 'vi' ? vi : en);
}
export const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

export function Btn({ children, onClick, className, tone, disabled, big }: { children: ReactNode; onClick?: () => void; className?: string; tone?: 'sun' | 'red' | 'teal' | 'grape'; disabled?: boolean; big?: boolean }) {
  const g = useGame();
  return (
    <button
      type="button"
      disabled={disabled}
      onMouseEnter={() => !disabled && g?.sfx.ui('move')}
      onClick={(e) => { g?.sfx.unlock(); g?.sfx.ui('ok'); (e.currentTarget as HTMLButtonElement).blur(); onClick?.(); }}
      className={cn('btn pointer-events-auto rounded-xl', big ? 'px-6 py-3 text-lg sm:text-xl' : 'px-4 py-2 text-sm', tone && 'btn-' + tone, className)}
    >
      {children}
    </button>
  );
}

export function Modal({ title, icon, onClose, children, wide }: { title: string; icon: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-ink/60 p-3 backdrop-blur-[2px]" onClick={onClose}>
      <div className={cn('panel anim-pop flex max-h-full w-full flex-col rounded-2xl', wide ? 'max-w-4xl' : 'max-w-xl')} onClick={(e) => e.stopPropagation()}>
        <div className="halftone-light flex items-center justify-between rounded-t-xl border-b-[3px] border-ink bg-grape px-4 py-2 text-paper">
          <h2 className="font-display text-lg sm:text-2xl"><span className="mr-2">{icon}</span>{title}</h2>
          <Btn onClick={onClose} className="px-3 py-1">✕</Btn>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export const Coins = ({ n, className }: { n: number; className?: string }) => (
  <span className={cn('inline-flex items-center gap-1 rounded-full border-[3px] border-ink bg-sun px-3 py-0.5 font-display text-ink shadow-[3px_3px_0_var(--color-ink)]', className)}>🪙 {n.toLocaleString('vi-VN')}</span>
);

export const Face = ({ k, className }: { k: string; className?: string }) => {
  const src = useHud((s) => s.portraits[k]);
  return src ? <img src={src} alt="" className={cn('object-cover', className)} draggable={false} /> : <div className={cn('flex items-center justify-center bg-grape text-2xl', className)}>🙂</div>;
};
