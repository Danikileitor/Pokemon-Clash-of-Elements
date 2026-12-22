import { useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { useAuth } from '@/game/auth';
import { continueGame, startNewGame } from '@/game/flow';
import { loadSaves, type SaveSummary } from '@/data/saves';
import { signOut } from '@/data/auth';
import emblem from '@/assets/title-emblem.webp';
import { LegalLinks } from '@/ui/LegalLinks';
import { VersionBadge } from '@/ui/VersionBadge';
import { useT } from '@/i18n';

export function TitleScreen() {
  const setScreen = useGame((s) => s.setScreen);
  const setNotice = useGame((s) => s.setNotice);
  const notice = useGame((s) => s.notice);
  const status = useAuth((s) => s.status);
  const username = useAuth((s) => s.username);
  const isAdmin = useAuth((s) => s.isAdmin);
  const t = useT();
  const ready = status === 'ready';

  // Las partidas del jugador: deciden qué botones se pueden usar. Sin saberlas no se deja crear una nueva (evita duplicar).
  const [saves, setSaves] = useState<SaveSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!ready) {
      setSaves(null);
      return;
    }
    let cancelled = false;
    setFailed(false);
    loadSaves()
      .then((list) => { if (!cancelled) setSaves(list); })
      .catch((e) => {
        if (cancelled) return;
        setFailed(true);
        setNotice(t('err.loadSave', { error: e instanceof Error ? e.message : String(e) }));
      });
    return () => { cancelled = true; };
    // `t` cambia con el idioma: no hace falta volver a pedir las partidas por eso
  }, [ready, attempt, setNotice]);

  const go = (action: () => Promise<void>) => {
    setBusy(true);
    void action().finally(() => setBusy(false));
  };
  const hasSaves = (saves?.length ?? 0) > 0;
  const loaded = saves !== null;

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
      {ready ? (
        <div className="title__menu">
          <button className="title__btn--continue" onClick={() => go(continueGame)} disabled={busy || !hasSaves}>{t('title.continue')}</button>
          <button className="title__btn--load" onClick={() => setScreen('load')} disabled={busy || !hasSaves}>{t('title.load')}</button>
          <button className="title__btn--new" onClick={() => go(startNewGame)} disabled={busy || !loaded}>{t('title.new')}</button>
          {failed && <button className="link" onClick={() => setAttempt((n) => n + 1)}>{t('title.retry')}</button>}
        </div>
      ) : (
        <button onClick={() => setScreen('auth')} disabled={status === 'loading'}>{t('title.signInToPlay')}</button>
      )}
      {notice && <p className="title__notice" role="alert">{notice}</p>}
      {ready && (
        <p className="title__user">
          {t('title.sessionOf', { name: '' }).trimEnd()} <strong>{username}</strong> ·{' '}
          <button className="link" onClick={() => void signOut()}>{t('title.signOut')}</button>
        </p>
      )}
      <LegalLinks />
      <VersionBadge />
      {ready && isAdmin === true && (
        <a className="admin-link" href="/admin">{t('admin.open')}</a>
      )}
    </main>
  );
}
