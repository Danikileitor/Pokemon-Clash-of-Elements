import { lazy, Suspense } from 'react';
import { useGame } from '@/game/store';
import { TitleScreen } from '@/ui/TitleScreen';
import { QuizScreen } from '@/ui/QuizScreen';

// PlayCanvas pesa bastante: solo se descarga al entrar en el mundo.
const GameScene = lazy(() =>
  import('@/engine/GameScene').then((m) => ({ default: m.GameScene })),
);

export function App() {
  const screen = useGame((s) => s.screen);

  if (screen === 'title') return <TitleScreen />;
  if (screen === 'quiz') return <QuizScreen />;

  return (
    <div className="stage">
      <Suspense fallback={<p style={{ padding: '1rem' }}>Cargando…</p>}>
        <GameScene />
      </Suspense>
    </div>
  );
}
