import { useEffect, useRef, useState } from 'react';
import { Game } from './game/game';
import { PlayHud } from './ui/Hud';
import { useHud } from './ui/kit';
import { MapScreen } from './ui/MapScreen';
import { NodeScreen } from './ui/Nodes';
import { Overlays } from './ui/Overlays';
import { Loading, Pause, Report, ResultScreen } from './ui/Results';
import { Pick, RelicPick } from './ui/Rewards';
import { Title } from './ui/Title';

/** Comic-panel swipe between the big beats. */
function Wipe({ phase, calm }: { phase: string; calm: boolean }) {
  const prev = useRef(phase);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (phase !== prev.current && (phase === 'map' || phase === 'intro' || phase === 'result') && prev.current !== 'load') setN((x) => x + 1);
    prev.current = phase;
  }, [phase]);
  return n && !calm ? <div key={n} className="wipe" aria-hidden /> : null;
}

function Shell({ game }: { game: Game }) {
  const s = useHud(game);
  if (s.phase === 'load') return <Loading error={s.error} />;
  return (
    <>
      <PlayHud s={s} game={game} />
      {s.phase === 'title' && <Title s={s} game={game} />}
      {s.phase === 'map' && s.run && <MapScreen key={`${s.run.week}-${s.run.at}`} s={s} game={game} />}
      {s.phase === 'node' && s.node && <NodeScreen s={s} game={game} />}
      {s.phase === 'pick' && <Pick s={s} game={game} />}
      {s.phase === 'relic' && <RelicPick s={s} game={game} />}
      {s.phase === 'report' && s.report && <Report s={s} game={game} />}
      {s.phase === 'result' && s.result && <ResultScreen s={s} game={game} />}
      <Overlays s={s} game={game} />
      {s.paused && <Pause s={s} game={game} />}
      <Wipe phase={s.phase} calm={s.reduce} />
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
