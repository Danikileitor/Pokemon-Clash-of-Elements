import { supabase } from '@/lib/supabase';
import { t } from '@/i18n';

export const USERNAME_RE = /^[A-Za-z0-9_]{3,16}$/;

function client() {
  if (!supabase) {
    throw new Error(t('err.supabase'));
  }
  return supabase;
}

/** Traduce los errores más habituales de Supabase Auth. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return t('auth.err.invalid');
  if (m.includes('email not confirmed')) return t('auth.err.unconfirmed');
  if (m.includes('already registered') || m.includes('already been registered')) {
    return t('auth.err.exists');
  }
  if (m.includes('password') && m.includes('characters')) return t('auth.err.short');
  if (m.includes('rate limit')) return t('auth.err.rate');
  return message;
}

export async function usernameAvailable(name: string): Promise<boolean> {
  const { data, error } = await client().rpc('username_available', { name });
  if (error) throw new Error(friendly(error.message));
  return data === true;
}

/** Devuelve `needsConfirmation: true` si hay que confirmar el correo antes de poder entrar. */
export async function signUpWithEmail(email: string, password: string, username: string) {
  if (!USERNAME_RE.test(username)) throw new Error(t('auth.usernameHint'));
  if (!(await usernameAvailable(username))) throw new Error(t('auth.usernameTaken'));

  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { data: { username }, emailRedirectTo: window.location.origin },
  });
  if (error) throw new Error(friendly(error.message));
  return { needsConfirmation: data.session === null };
}

export async function signInWithEmail(email: string, password: string) {
  const { error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error.message));
}

export async function signInWithGoogle() {
  const { error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  });
  if (error) throw new Error(friendly(error.message));
}

export async function signOut() {
  const { error } = await client().auth.signOut();
  if (error) throw new Error(friendly(error.message));
}

/** Crea el perfil de quien aún no tiene nombre de usuario (p. ej. tras entrar con Google). */
export async function createProfile(userId: string, username: string) {
  if (!USERNAME_RE.test(username)) throw new Error(t('auth.usernameHint'));
  if (!(await usernameAvailable(username))) throw new Error(t('auth.usernameTaken'));

  const { error } = await client().from('profiles').insert({ id: userId, username });
  if (error) {
    if (error.code === '23505') throw new Error(t('auth.usernameTaken'));
    throw new Error(error.message);
  }
}

export async function fetchProfile(userId: string): Promise<string | null> {
  const { data, error } = await client()
    .from('profiles')
    .select('username')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.username ?? null;
}
