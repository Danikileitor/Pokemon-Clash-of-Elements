import { useState, type FormEvent } from 'react';
import { useGame } from '@/game/store';
import { markPendingPlay } from '@/game/auth';
import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  USERNAME_HINT,
  USERNAME_RE,
} from '@/data/auth';

type Mode = 'login' | 'register';

export function AuthScreen() {
  const setScreen = useGame((s) => s.setScreen);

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
          setInfo('Cuenta creada. Te hemos enviado un correo: confirma tu dirección y luego inicia sesión.');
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
      <h2>{mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2>
      <p className="quiz__count">Necesitas una cuenta para jugar y guardar tu partida.</p>

      <div className="quiz__actions">
        <button className={mode === 'login' ? '' : 'secondary'} onClick={() => switchMode('login')} disabled={busy}>
          Entrar
        </button>
        <button className={mode === 'register' ? '' : 'secondary'} onClick={() => switchMode('register')} disabled={busy}>
          Registrarme
        </button>
      </div>

      <button className="google" onClick={google} disabled={busy}>
        Continuar con Google
      </button>
      <p className="quiz__legal">
        Al continuar aceptas las <a href="/condiciones" target="_blank" rel="noopener">Condiciones del servicio</a>{' '}
        y la <a href="/privacidad" target="_blank" rel="noopener">Política de privacidad</a>.
      </p>
      <p className="quiz__count">o con tu correo</p>

      <form className="quiz__form" onSubmit={submit}>
        {mode === 'register' && (
          <>
            <input
              type="text"
              placeholder="Nombre de usuario"
              autoComplete="username"
              value={username}
              maxLength={16}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <small>{USERNAME_HINT}</small>
          </>
        )}
        <input
          type="email"
          placeholder="Correo electrónico"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password}
          minLength={mode === 'register' ? 8 : undefined}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {mode === 'register' && <small>Mínimo 8 caracteres.</small>}
        <button type="submit" disabled={busy || !usernameOk}>
          {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
        </button>
      </form>

      {error && <p className="quiz__msg quiz__msg--error" role="alert">{error}</p>}
      {info && <p className="quiz__msg" role="status">{info}</p>}

      <button className="secondary" onClick={() => setScreen('title')} disabled={busy}>
        Volver
      </button>
    </main>
  );
}
