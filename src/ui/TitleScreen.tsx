import { useGame } from '@/game/store';
import { useAuth } from '@/game/auth';
import { enterGame } from '@/game/flow';
import { signOut } from '@/data/auth';
import emblem from '@/assets/title-emblem.webp';
import { LegalLinks } from '@/ui/LegalLinks';
import { VersionBadge } from '@/ui/VersionBadge';
import { useT } from '@/i18n';

export function TitleScreen() {
  const setScreen = useGame((s) => s.setScreen);
  const notice = useGame((s) => s.notice);
  const status = useAuth((s) => s.status);
  const username = useAuth((s) => s.username);
  const isAdmin = useAuth((s) => s.isAdmin);
  const t = useT();

  const play = () => {
    if (status === 'ready') void enterGame();
    else setScreen('auth');
  };

  return (
    <main className="title">
      <div className="title__bg" aria-hidden="true">
        <img className="title__emblem" src={emblem} alt="" draggable={false} />
      </div>
      <h1 className="logo" aria-label="Pokémon">
        <span className="logo__fill" aria-hidden="true">Pokémon</span>
        <span className="logo__outline" aria-hidden="true">Pokémon</span>
      </h1>
      <h2 className="title__subtitle">Clash of Elements</h2>
      <button onClick={play} disabled={status === 'loading'}>
        {status === 'ready' ? t('title.play') : t('title.signInToPlay')}
      </button>
      {notice && <p className="title__notice" role="alert">{notice}</p>}
      {status === 'ready' && (
        <p className="title__user">
          {t('title.sessionOf', { name: '' }).trimEnd()} <strong>{username}</strong> ·{' '}
          <button className="link" onClick={() => void signOut()}>{t('title.signOut')}</button>
        </p>
      )}
      <LegalLinks />
      <VersionBadge />
      {status === 'ready' && isAdmin === true && (
        <a className="admin-link" href="/admin">{t('admin.open')}</a>
      )}
    </main>
  );
}
