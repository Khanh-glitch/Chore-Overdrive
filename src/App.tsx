import { useEffect, useRef, useState } from 'react';
import { useHud } from './game/core/store';
import { boot, type Game } from './game/Game';
import { FinishCount, HudLayer } from './ui/Hud';
import { Banner, Caption, Chat, ErrorScreen, Loading, Pause, Results, Scan, Title, Upgrade } from './ui/Screens';

export default function App() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const screen = useHud((h) => h.screen);
  useEffect(() => { if (ref.current) setGame(boot(ref.current)); }, []);
  return (
    <main className="fixed inset-0 select-none overflow-hidden bg-ink">
      <canvas ref={ref} className="absolute inset-0 h-full w-full touch-none" aria-label="Chore Overdrive: căn hộ cần dọn trong 3 phút" />
      {(screen === 'play' || screen === 'upgrade' || screen === 'pause') && <HudLayer game={game} />}
      {screen === 'ult' && <FinishCount />}
      {screen === 'load' && <Loading />}
      {screen === 'error' && <ErrorScreen />}
      {screen === 'title' && <Title game={game} />}
      {screen === 'upgrade' && <Upgrade game={game} />}
      {screen === 'pause' && <Pause game={game} />}
      {(screen === 'win' || screen === 'lose') && <Results game={game} />}
      <Banner /><Chat /><Caption /><Scan />
    </main>
  );
}
