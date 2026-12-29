import { GoTrueClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';

/**
 * Cliente mínimo de Supabase: inicio de sesión (`auth`) y consultas a la base de datos (`from`, `rpc`).
 *
 * El juego no usa tiempo real, almacenamiento ni funciones de borde, y `createClient` de `supabase-js` los trae
 * siempre consigo (unos 300 KB de código sin comprimir en el paquete principal). Aquí se monta lo único que se usa,
 * con el mismo cableado que `supabase-js`: mismas cabeceras (`apikey` y `Authorization`, con el token de la sesión si
 * la hay), misma clave de almacenamiento de la sesión (`sb-<proyecto>-auth-token`, para no cerrar la sesión a nadie)
 * y los mismos valores por defecto de `auth`.
 */
export interface LiteClient {
  auth: GoTrueClient;
  from: PostgrestClient['from'];
  rpc: PostgrestClient['rpc'];
}

export interface LiteOptions {
  /** Si se da, se usa este token en lugar de la sesión propia y no hay `auth` (el cliente del panel de administración). */
  accessToken?: () => Promise<string | null>;
  /** Cabeceras extra en todas las peticiones. */
  headers?: Record<string, string>;
  /** Para pruebas: el `fetch` con el que se hacen las peticiones. */
  fetch?: typeof fetch;
}

/** Misma clave que usa `supabase-js` para guardar la sesión: `sb-` + primer trozo del dominio + `-auth-token`. */
export const sessionStorageKey = (url: string): string => `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;

/** Cabeceras de una petición: la clave pública y el token de la sesión (o la propia clave si no hay sesión). */
export function authHeaders(key: string, token: string | null, given: HeadersInit | undefined): Headers {
  const headers = new Headers(given);
  if (!headers.has('apikey')) headers.set('apikey', key);
  if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${token ?? key}`);
  return headers;
}

export function createLiteClient(url: string, key: string, options: LiteOptions = {}): LiteClient {
  const base = new URL(url);
  const extra = options.headers ?? {};
  const auth = options.accessToken
    ? (new Proxy({}, {
        get: (_, prop) => {
          throw new Error(`Este cliente usa un token propio: supabase.auth.${String(prop)} no está disponible`);
        },
      }) as GoTrueClient)
    : new GoTrueClient({
        url: new URL('auth/v1', base).href,
        headers: { Authorization: `Bearer ${key}`, apikey: key, ...extra },
        storageKey: sessionStorageKey(url),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'implicit',
        fetch: options.fetch,
      });

  const sessionToken = async (): Promise<string | null> =>
    options.accessToken ? options.accessToken() : ((await auth.getSession()).data.session?.access_token ?? null);

  const rest = new PostgrestClient(new URL('rest/v1', base).href, {
    headers: extra,
    schema: 'public',
    fetch: options.fetch,
    wrapFetch: (inner) => async (input, init) => inner(input, { ...init, headers: authHeaders(key, await sessionToken(), init?.headers) }),
  });

  return { auth, from: rest.from.bind(rest), rpc: rest.rpc.bind(rest) };
}
