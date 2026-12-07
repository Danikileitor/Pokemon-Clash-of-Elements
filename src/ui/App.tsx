import { lazy, Suspense, useEffect } from 'react';
import { useGame } from '@/game/store';
import { takePendingPlay, useAuth } from '@/game/auth';
import { enterGame } from '@/game/flow';
import { TitleScreen } from '@/ui/TitleScreen';
import { AuthScreen } from '@/ui/AuthScreen';
import { UsernameScreen } from '@/ui/UsernameScreen';
import { QuizScreen } from '@/ui/QuizScreen';
import { BattleScreen } from '@/ui/battle/BattleScreen';
import { MusicButton } from '@/ui/MusicButton';
import { attachMusic, playTrack } from '@/game/music';

// PlayCanvas pesa bastante: solo se descarga al entrar en el mundo.
const GameScene = lazy(() =>
  import('@/engine/GameScene').then((m) => ({ default: m.GameScene })),
);

export function App() {
  return (
    <>
      <Screens />
      <MusicButton />
    </>
  );
}

function Screens() {
  const screen = useGame((s) => s.screen);
  const setScreen = useGame((s) => s.setScreen);
  const status = useAuth((s) => s.status);

  // Música: la de menú en portada, acceso y cuestionario; la del prado en el mundo.
  useEffect(() => attachMusic(), []);
  useEffect(() => {
    const inGame = status === 'ready';
    playTrack(inGame && screen === 'battle' ? 'battle' : inGame && screen === 'world' ? 'meadow' : 'menu');
  }, [screen, status]);

  useEffect(() => {
    if (status === 'ready') {
      // Tras iniciar sesión en la pantalla de acceso, o al volver de Google, se entra al juego.
      const pending = takePendingPlay();
      if (screen === 'auth' || pending) void enterGame();
    } else if (status === 'signedOut' && (screen === 'quiz' || screen === 'world' || screen === 'battle')) {
      setScreen('title'); // se cerró la sesión
    }
    // Solo reacciona a cambios de sesión; `screen` se lee en ese momento a propósito.
  }, [status]);

  if (status === 'loading') return <main className="title"><p>Cargando…</p></main>;
  if (status === 'needsUsername') return <UsernameScreen />;

  if (screen === 'auth') return <AuthScreen />;
  // Quiz y mundo solo con sesión completa.
  if (status !== 'ready' || screen === 'title') return <TitleScreen />;
  if (screen === 'quiz') return <QuizScreen />;
  if (screen === 'battle') return <BattleScreen />;

  return (
    <div className="stage">
      <Suspense fallback={<p style={{ padding: '1rem' }}>Cargando…</p>}>
        <GameScene />
      </Suspense>
    </div>
  );
}
