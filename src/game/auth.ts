import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { fetchProfile } from '@/data/auth';

/**
 * loading        -> aún no sabemos si hay sesión
 * signedOut      -> sin sesión
 * needsUsername  -> sesión iniciada (p. ej. con Google) pero sin nombre de usuario elegido
 * ready          -> sesión y perfil completos
 */
export type AuthStatus = 'loading' | 'signedOut' | 'needsUsername' | 'ready';

interface AuthState {
  status: AuthStatus;
  session: Session | null;
  username: string | null;
  /** Error al cargar el perfil (para mostrarlo en pantalla). */
  error: string | null;
}

export const useAuth = create<AuthState>(() => ({
  status: 'loading',
  session: null,
  username: null,
  error: null,
}));

async function sync(session: Session | null) {
  if (!session) {
    useAuth.setState({ status: 'signedOut', session: null, username: null, error: null });
    return;
  }
  try {
    const username = await fetchProfile(session.user.id);
    useAuth.setState({
      session,
      username,
      status: username ? 'ready' : 'needsUsername',
      error: null,
    });
  } catch (e) {
    useAuth.setState({
      session,
      username: null,
      status: 'needsUsername',
      error: e instanceof Error ? e.message : String(e),
    });
  }
}

/** Marca que el jugador quería jugar, para continuar tras volver de Google. */
const PENDING_KEY = 'pcoe:pending-play';
export const markPendingPlay = () => {
  try { sessionStorage.setItem(PENDING_KEY, '1'); } catch { /* sin almacenamiento */ }
};
export const takePendingPlay = (): boolean => {
  try {
    const v = sessionStorage.getItem(PENDING_KEY) === '1';
    sessionStorage.removeItem(PENDING_KEY);
    return v;
  } catch {
    return false;
  }
};

let started = false;

/** Se llama una sola vez al arrancar la aplicación. */
export function initAuth() {
  if (started) return;
  started = true;
  if (!supabase) {
    useAuth.setState({ status: 'signedOut' });
    return;
  }
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'TOKEN_REFRESHED') return;
    // No se hacen llamadas a Supabase dentro del callback: se aplazan para evitar bloqueos.
    setTimeout(() => void sync(session), 0);
  });
}

/** Vuelve a cargar el perfil (p. ej. tras crearlo). */
export async function refreshProfile() {
  const session = useAuth.getState().session;
  await sync(session);
}
