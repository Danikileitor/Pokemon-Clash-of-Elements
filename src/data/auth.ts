import { supabase } from '@/lib/supabase';

export const USERNAME_RE = /^[A-Za-z0-9_]{3,16}$/;
export const USERNAME_HINT = 'Entre 3 y 16 caracteres: letras, números y guion bajo.';

function client() {
  if (!supabase) {
    throw new Error('Supabase no está configurado (faltan VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY).');
  }
  return supabase;
}

/** Traduce los errores más habituales de Supabase Auth. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Aún no has confirmado tu correo. Revisa tu bandeja de entrada.';
  if (m.includes('already registered') || m.includes('already been registered')) {
    return 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.';
  }
  if (m.includes('password') && m.includes('characters')) return 'La contraseña es demasiado corta (mínimo 6 caracteres).';
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  return message;
}

export async function usernameAvailable(name: string): Promise<boolean> {
  const { data, error } = await client().rpc('username_available', { name });
  if (error) throw new Error(friendly(error.message));
  return data === true;
}

/** Devuelve `needsConfirmation: true` si hay que confirmar el correo antes de poder entrar. */
export async function signUpWithEmail(email: string, password: string, username: string) {
  if (!USERNAME_RE.test(username)) throw new Error(USERNAME_HINT);
  if (!(await usernameAvailable(username))) throw new Error('Ese nombre de usuario ya está en uso.');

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
  if (!USERNAME_RE.test(username)) throw new Error(USERNAME_HINT);
  if (!(await usernameAvailable(username))) throw new Error('Ese nombre de usuario ya está en uso.');

  const { error } = await client().from('profiles').insert({ id: userId, username });
  if (error) {
    if (error.code === '23505') throw new Error('Ese nombre de usuario ya está en uso.');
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
