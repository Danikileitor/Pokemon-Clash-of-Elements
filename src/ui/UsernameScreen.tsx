import { useState, type FormEvent } from 'react';
import { useAuth, refreshProfile } from '@/game/auth';
import { createProfile, signOut, USERNAME_HINT, USERNAME_RE } from '@/data/auth';

/** Se muestra a quien ha iniciado sesión (p. ej. con Google) pero aún no tiene nombre de usuario. */
export function UsernameScreen() {
  const session = useAuth((s) => s.session);
  const loadError = useAuth((s) => s.error);

  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setError(null);
    setBusy(true);
    try {
      await createProfile(session.user.id, username.trim());
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="quiz">
      <h2>Elige tu nombre de usuario</h2>
      <p className="quiz__count">Así te conocerán en el juego.</p>

      <form className="quiz__form" onSubmit={submit}>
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
        <button type="submit" disabled={busy || !USERNAME_RE.test(username.trim())}>
          {busy ? 'Guardando…' : 'Continuar'}
        </button>
      </form>

      {(error ?? loadError) && (
        <p className="quiz__msg quiz__msg--error" role="alert">{error ?? loadError}</p>
      )}

      <button className="secondary" onClick={() => void signOut()} disabled={busy}>
        Cerrar sesión
      </button>
    </main>
  );
}
