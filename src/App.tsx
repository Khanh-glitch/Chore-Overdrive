import { useEffect, useRef, useState } from 'react';
import '@fontsource/dela-gothic-one/vietnamese-400.css';
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-700.css';
import '@fontsource/be-vietnam-pro/latin-700.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import { Game } from './game/game';
import { useHud } from './game/store';
import { GameCtx } from './ui/kit';
import { Loading, Title } from './ui/menus';
import { Hud } from './ui/hud';
import { CallView } from './ui/calls';
import { BannerView, ComicView, DayShop, Pause, Phone, Pick, Results, Skip, TitleCardView, Toasts, Touch } from './ui/overlays';

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [error, setError] = useState('');
  const phase = useHud((s) => s.phase);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 h-full w-full';
    box.prepend(canvas);
    let g: Game;
    try {
      g = new Game(canvas, canvas);
    } catch (e) {
      setError(String((e as Error)?.message ?? e));
      canvas.remove();
      return;
    }
    g.layer = layer.current;
    const size = () => { const r = box.getBoundingClientRect(); g.resize(r.width, r.height, Math.min(window.devicePixelRatio || 1, 1.5)); };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(box);
    const hide = () => { if (document.hidden && g.phase === 'play') g.pause(true); };
    document.addEventListener('visibilitychange', hide);
    let dead = false;
    g.init().then(() => { if (dead) return; size(); g.run(); setGame(g); (window as unknown as { G: Game }).G = g; }).catch((e) => { console.error(e); setError(String(e?.message ?? e)); });
    return () => {
      dead = true;
      ro.disconnect();
      document.removeEventListener('visibilitychange', hide);
      g.dispose();
      g.stage.renderer.forceContextLoss();
      canvas.remove();
      setGame(null);
    };
  }, []);

  const inPlay = phase === 'play' || phase === 'pick' || phase === 'pause';
  return (
    <GameCtx.Provider value={game}>
      <div ref={host} className="relative h-full w-full overflow-hidden font-sans">
        <div ref={layer} className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" />
        {game && (
          <>
            {phase === 'title' && <Title />}
            {inPlay && <Hud />}
            {phase === 'play' && <Touch />}
            <BannerView />
            <TitleCardView />
            <ComicView />
            <Phone />
            {phase === 'call' && <CallView />}
            {phase === 'pick' && <Pick />}
            {phase === 'pause' && <Pause />}
            {phase === 'shop' && <DayShop />}
            {(phase === 'win' || phase === 'lose' || phase === 'over') && <Results />}
            <Skip />
            <Toasts />
          </>
        )}
        {(!game || phase === 'loading') && !error && <Loading />}
        {error && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-6">
            <div className="panel max-w-md rounded-2xl p-5 text-center">
              <p className="font-display text-xl">🩴 Ối! / Oops!</p>
              <p className="mt-2 text-sm font-bold">Trình duyệt cần hỗ trợ WebGL2 để chạy game. / This game needs WebGL2.</p>
              <p className="mt-2 break-words text-xs opacity-60">{error}</p>
            </div>
          </div>
        )}
      </div>
    </GameCtx.Provider>
  );
}
