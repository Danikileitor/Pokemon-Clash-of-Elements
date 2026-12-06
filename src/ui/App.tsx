import { lazy, Suspense } from 'react';
import { useGame } from '@/game/store';
import { TitleScreen } from '@/ui/TitleScreen';

// PlayCanvas pesa bastante: solo se descarga al salir de la pantalla de título.
const GameScene = lazy(() =>
  import('@/engine/GameScene').then((m) => ({ default: m.GameScene })),
);

export function App() {
  const screen = useGame((s) => s.screen);

  if (screen === 'title') return <TitleScreen />;

  // El cuestionario del Pokémon inicial se implementa en el siguiente hito.
  return (
    <div className="stage">
      <Suspense fallback={<p style={{ padding: '1rem' }}>Cargando…</p>}>
        <GameScene />
      </Suspense>
    </div>
  );
}
