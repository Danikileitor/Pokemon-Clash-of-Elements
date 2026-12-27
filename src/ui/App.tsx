import { WorldLoader } from '@/ui/WorldLoader';
import { Component, Fragment, lazy, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGame } from '@/game/store';
import { useDialogue } from '@/game/dialogue';
import { takePendingPlay, useAuth } from '@/game/auth';
import { TitleScreen } from '@/ui/TitleScreen';
import { LoadScreen } from '@/ui/LoadScreen';
import { NicknameScreen } from '@/ui/NicknameScreen';
import { DialogueBox } from '@/ui/DialogueBox';
import { StoryDirector } from '@/ui/StoryDirector';
import { WorldPrompt } from '@/ui/WorldPrompt';
import { ZoneFade } from '@/ui/ZoneFade';
import { TouchControls } from '@/ui/TouchControls';
import { wantsTouchControls } from '@/game/touch';
import { ShopScreen } from '@/ui/ShopScreen';
import { WorldMapScreen } from '@/ui/WorldMapScreen';
import { AuthScreen } from '@/ui/AuthScreen';
import { UsernameScreen } from '@/ui/UsernameScreen';
import { QuizScreen } from '@/ui/QuizScreen';
import { BattleScreen } from '@/ui/battle/BattleScreen';
import { TeamMenu } from '@/ui/TeamMenu';
import { GuardianRecruit } from '@/ui/GuardianRecruit';
import { MusicButton } from '@/ui/MusicButton';
import { GraphicsButton } from '@/ui/GraphicsButton';
import { LanguageSelector } from '@/ui/LanguageSelector';
import { useT } from '@/i18n';
import { attachMusic, playTrack } from '@/game/music';
import { trackFor } from '@/game/musicCatalog';
import { startPlayTracking } from '@/game/playClock';
import { trackPlay } from '@/data/metrics';

// PlayCanvas pesa bastante: solo se descarga al entrar en el mundo.
const GameScene = lazy(() =>
  import('@/engine/GameScene').then((m) => ({ default: m.GameScene })),
);

/** Red de seguridad: si algo revienta al desmontar una pantalla, se vuelve a montar todo en vez de dejar la página en blanco. */
class Recover extends Component<{ children: ReactNode }, { key: number }> {
  state = { key: 0 };
  static getDerivedStateFromError() {
    return null;
  }
  componentDidCatch(error: unknown) {
    console.error('[App] Error recuperado:', error);
    this.setState((s) => ({ key: s.key + 1 }));
  }
  render() {
    return <Fragment key={this.state.key}>{this.props.children}</Fragment>;
  }
}

export function App() {
  return (
    <Recover>
      <Screens />
      <LanguageSelector />
      <MusicButton />
      <GraphicsButton />
    </Recover>
  );
}

function Screens() {
  const screen = useGame((s) => s.screen);
  const teamOpen = useGame((s) => s.teamOpen);
  const shopOpen = useGame((s) => s.shopOpen);
  const mapOpen = useGame((s) => s.mapOpen);
  const talking = useDialogue((s) => s.runner !== null);
  const touch = useMemo(wantsTouchControls, []);
  const setScreen = useGame((s) => s.setScreen);
  const status = useAuth((s) => s.status);
  const zoneId = useGame((s) => s.zoneId);
  const duelId = useGame((s) => s.duel?.id ?? null);
  const t = useT();

  // Música: la de menú fuera del juego; en el mundo la de la zona; en combate la del duelo o, si es normal, la de la zona.
  useEffect(() => attachMusic(), []);
  // Estadística de tiempo de juego: solo mientras se está en el mundo o en un combate con la sesión iniciada.
  const playing = status === 'ready' && (screen === 'world' || screen === 'battle');
  useEffect(() => (playing ? startPlayTracking(trackPlay) : undefined), [playing]);
  useEffect(() => {
    playTrack(trackFor({ inGame: status === 'ready', screen, zoneId, duelId }));
  }, [screen, status, zoneId, duelId]);

  useEffect(() => {
    if (status === 'ready') {
      // Tras iniciar sesión en la pantalla de acceso, o al volver de Google, se vuelve a la portada (con sus tres botones).
      const pending = takePendingPlay();
      if (screen === 'auth' || pending) setScreen('title');
    } else if (status === 'signedOut' && (screen === 'load' || screen === 'quiz' || screen === 'nickname' || screen === 'world' || screen === 'battle')) {
      setScreen('title'); // se cerró la sesión
    }
    // Solo reacciona a cambios de sesión; `screen` se lee en ese momento a propósito.
  }, [status]);

  if (status === 'loading') return <main className="title"><p>{t('common.loading')}</p></main>;
  if (status === 'needsUsername') return <UsernameScreen />;

  if (screen === 'auth') return <AuthScreen />;
  // Quiz y mundo solo con sesión completa.
  if (status !== 'ready' || screen === 'title') return <TitleScreen />;
  if (screen === 'load') return <LoadScreen />;
  if (screen === 'quiz') return <QuizScreen />;
  if (screen === 'nickname') return <NicknameScreen />;

  // El mundo 3D se queda montado durante el combate (oculto y sin dibujar): desmontar PlayCanvas
  // a mitad de partida da errores al liberar la GPU y deja la pantalla en blanco.
  return (
    <>
      <div className={screen === 'battle' ? 'stage stage--hidden' : 'stage'}>
      <Suspense fallback={<p className="loading-center">{t('common.loading')}</p>}>
        <GameScene />
      </Suspense>
      </div>
      {screen === 'battle' && <BattleScreen />}
      {(screen === 'world' || screen === 'battle') && <WorldLoader />}
      {screen === 'world' && <TeamMenu />}
      {screen === 'world' && <StoryDirector />}
      {screen === 'world' && <WorldPrompt />}
      {screen === 'world' && <ZoneFade />}
      {screen === 'world' && touch && !teamOpen && !shopOpen && !mapOpen && !talking && <TouchControls />}
      {screen === 'world' && <ShopScreen />}
      {screen === 'world' && <GuardianRecruit />}
      {screen === 'world' && <WorldMapScreen />}
      <DialogueBox />
    </>
  );
}
