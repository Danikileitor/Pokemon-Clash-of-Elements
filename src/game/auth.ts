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
  /** ¿Es administrador? null mientras no se sabe. Lo decide la base de datos (`is_admin()`), no el cliente. */
  isAdmin: boolean | null;
}

export const useAuth = create<AuthState>(() => ({
  status: 'loading',
  session: null,
  username: null,
  error: null,
  isAdmin: null,
}));

async function sync(session: Session | null) {
  if (!session) {
    useAuth.setState({ status: 'signedOut', session: null, username: null, error: null, isAdmin: false });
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
    if (username) await checkAdmin(session.user.id);
    else useAuth.setState({ isAdmin: false });
  } catch (e) {
    useAuth.setState({
      session,
      username: null,
      status: 'needsUsername',
      error: e instanceof Error ? e.message : String(e),
      isAdmin: false,
    });
  }
}

/**
 * Pregunta a la base de datos si esta cuenta es administradora. Solo sirve para mostrar u ocultar el botón y la
 * página: lo que protege los datos son las políticas RLS, que comprueban lo mismo en cada consulta.
 */
async function checkAdmin(userId: string) {
  let isAdmin = false;
  try {
    const { data, error } = await supabase!.rpc('is_admin');
    isAdmin = !error && data === true;
  } catch {
    isAdmin = false;
  }
  // Si mientras tanto cambió la sesión, se ignora la respuesta
  if (useAuth.getState().session?.user.id === userId) useAuth.setState({ isAdmin });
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
