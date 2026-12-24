import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Game } from './game/game';
import { PlayHud } from './ui/Hud';
import { MotherExtraOverlay } from './ui/MotherExtraOverlay';
import { MetaOverlay } from './ui/MetaOverlay';
import { Loading, Pause, Pick, Report, Title } from './ui/Screens';

function Shell({ game }: { game: Game }) {
  const s = useSyncExternalStore(game.hud.sub, game.hud.get);
  if (s.phase === 'load') return <Loading error={s.error} />;
  return (
    <>
      <PlayHud s={s} game={game} />
      {s.phase === 'title' && <Title s={s} game={game} />}
      {s.phase === 'pick' && <Pick s={s} game={game} />}
      {s.phase === 'result' && s.result && <Report s={s} game={game} />}
      <MetaOverlay s={s} game={game}/>
      <MotherExtraOverlay s={s} game={game}/>
      {s.paused && <Pause s={s} game={game} />}
    </>
  );
}

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full';
    host.current!.append(canvas);
    const g = new Game(canvas);
    setGame(g);
    void g.load();
    return () => { g.dispose(); canvas.remove(); };
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-ink">
      <div ref={host} className="absolute inset-0" />
      {game && <Shell game={game} />}
    </main>
  );
}
