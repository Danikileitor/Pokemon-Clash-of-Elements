import { useState, type FormEvent } from 'react';
import { useGame } from '@/game/store';
import { markPendingPlay } from '@/game/auth';
import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  USERNAME_RE,
} from '@/data/auth';
import { useT } from '@/i18n';

type Mode = 'login' | 'register';

export function AuthScreen() {
  const setScreen = useGame((s) => s.setScreen);
  const t = useT();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const { needsConfirmation } = await signUpWithEmail(email.trim(), password, username.trim());
        if (needsConfirmation) {
          setInfo(t('auth.created'));
          setMode('login');
          setPassword('');
        }
        // Si no hace falta confirmar, la sesión se inicia sola y la aplicación continúa.
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      markPendingPlay(); // al volver de Google, la partida continúa sola
      await signInWithGoogle(); // redirige a Google
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  const usernameOk = mode === 'login' || USERNAME_RE.test(username.trim());

  return (
    <main className="quiz">
      <h2>{mode === 'login' ? t('auth.login') : t('auth.register')}</h2>
      <p className="quiz__count">{t('auth.needAccount')}</p>

      <div className="quiz__actions">
        <button className={mode === 'login' ? '' : 'secondary'} onClick={() => switchMode('login')} disabled={busy}>
          {t('auth.enter')}
        </button>
        <button className={mode === 'register' ? '' : 'secondary'} onClick={() => switchMode('register')} disabled={busy}>
          {t('auth.registerBtn')}
        </button>
      </div>

      <button className="google" onClick={google} disabled={busy}>
        {t('auth.google')}
      </button>
      <p className="quiz__legal">
        {t('auth.acceptBefore')}<a href={t('legal.termsPath')} target="_blank" rel="noopener">{t('legal.terms')}</a>
        {t('auth.acceptMid')}<a href={t('legal.privacyPath')} target="_blank" rel="noopener">{t('legal.privacy')}</a>{t('auth.acceptAfter')}
      </p>
      <p className="quiz__count">{t('auth.orEmail')}</p>

      <form className="quiz__form" onSubmit={submit}>
        {mode === 'register' && (
          <>
            <input
              type="text"
              placeholder={t('auth.username')}
              autoComplete="username"
              value={username}
              maxLength={16}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <small>{t('auth.usernameHint')}</small>
          </>
        )}
        <input
          type="email"
          placeholder={t('auth.email')}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder={t('auth.password')}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          minLength={mode === 'register' ? 8 : undefined}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {mode === 'register' && <small>{t('auth.passwordMin')}</small>}
        <button type="submit" disabled={busy || !usernameOk}>
          {busy ? t('common.moment') : mode === 'login' ? t('auth.enter') : t('auth.createAccount')}
        </button>
      </form>

      {error && <p className="quiz__msg quiz__msg--error" role="alert">{error}</p>}
      {info && <p className="quiz__msg" role="status">{info}</p>}

      <button className="secondary" onClick={() => setScreen('title')} disabled={busy}>
        {t('common.back')}
      </button>
    </main>
  );
}
