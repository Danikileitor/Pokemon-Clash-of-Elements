import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { authHeaders, createLiteClient, sessionStorageKey } from './liteClient';

const URL_ = 'https://abcdefghij.supabase.co';
const KEY = 'sb_publishable_testkey0000000000000000000000';

interface Seen { url: string; method: string; headers: Record<string, string>; body: string | null }

/** Un `fetch` falso que anota cada petición y responde con lo mínimo que esperan las dos librerías. */
function recorder(): { fetch: typeof fetch; seen: Seen[] } {
  const seen: Seen[] = [];
  const fake = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
    seen.push({ url: String(input), method: init?.method ?? 'GET', headers, body: typeof init?.body === 'string' ? init.body : null });
    return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { fetch: fake, seen };
}

const withoutClientInfo = (h: Record<string, string>): Record<string, string> => {
  const { 'x-client-info': _ignored, ...rest } = h;
  return rest;
};

describe('cliente ligero de Supabase', () => {
  it('guarda la sesión bajo la misma clave que supabase-js (nadie pierde la sesión al actualizar)', () => {
    const real = createClient(URL_, KEY) as unknown as { storageKey: string };
    expect(sessionStorageKey(URL_)).toBe(real.storageKey);
    expect(sessionStorageKey(URL_)).toBe('sb-abcdefghij-auth-token');
  });

  it('una consulta sin sesión hace la misma petición que supabase-js', async () => {
    const lite = recorder();
    const real = recorder();
    await createLiteClient(URL_, KEY, { fetch: lite.fetch }).from('saves').select('id').eq('user_id', 'u1');
    await createClient(URL_, KEY, { global: { fetch: real.fetch } }).from('saves').select('id').eq('user_id', 'u1');
    expect(lite.seen).toHaveLength(1);
    expect(lite.seen[0].url).toBe(real.seen[0].url);
    expect(lite.seen[0].method).toBe(real.seen[0].method);
    expect(withoutClientInfo(lite.seen[0].headers)).toEqual(withoutClientInfo(real.seen[0].headers));
    expect(lite.seen[0].headers.apikey).toBe(KEY);
    expect(lite.seen[0].headers.authorization).toBe(`Bearer ${KEY}`);
  });

  it('rpc: mismo destino, cuerpo y cabeceras que supabase-js', async () => {
    const lite = recorder();
    const real = recorder();
    await createLiteClient(URL_, KEY, { fetch: lite.fetch }).rpc('username_available', { name: 'ash' });
    await createClient(URL_, KEY, { global: { fetch: real.fetch } }).rpc('username_available', { name: 'ash' });
    expect(lite.seen[0].url).toBe(`${URL_}/rest/v1/rpc/username_available`);
    expect(lite.seen[0].url).toBe(real.seen[0].url);
    expect(lite.seen[0].method).toBe('POST');
    expect(lite.seen[0].body).toBe(real.seen[0].body);
    expect(withoutClientInfo(lite.seen[0].headers)).toEqual(withoutClientInfo(real.seen[0].headers));
  });

  it('el cliente del panel usa su token, añade su cabecera y no tiene sesión propia', async () => {
    const { fetch: f, seen } = recorder();
    const admin = createLiteClient(URL_, KEY, { fetch: f, accessToken: async () => 'tok-123', headers: { 'x-admin-panel': '1' } });
    await admin.from('saves').select('id');
    expect(seen[0].headers.authorization).toBe('Bearer tok-123');
    expect(seen[0].headers['x-admin-panel']).toBe('1');
    expect(seen[0].headers.apikey).toBe(KEY);
    expect(() => admin.auth.getSession()).toThrow(/no está disponible/);
  });

  it('el cliente del panel sin token (sin sesión) cae a la clave pública, como supabase-js', async () => {
    const { fetch: f, seen } = recorder();
    await createLiteClient(URL_, KEY, { fetch: f, accessToken: async () => null }).from('saves').select('id');
    expect(seen[0].headers.authorization).toBe(`Bearer ${KEY}`);
  });

  it('authHeaders respeta lo que la petición ya traiga', () => {
    const h = authHeaders(KEY, 'tok', { Authorization: 'Bearer otro', apikey: 'otra' });
    expect(h.get('Authorization')).toBe('Bearer otro');
    expect(h.get('apikey')).toBe('otra');
    const j = authHeaders(KEY, 'tok', undefined);
    expect(j.get('Authorization')).toBe('Bearer tok');
    expect(j.get('apikey')).toBe(KEY);
  });

  it('el auth del cliente normal apunta a /auth/v1 con la clave pública y sin sesión no devuelve nada', async () => {
    const { fetch: f, seen } = recorder();
    const c = createLiteClient(URL_, KEY, { fetch: f });
    const { data } = await c.auth.getSession();
    expect(data.session).toBeNull();
    await c.auth.signInWithPassword({ email: 'a@b.co', password: 'x' }).catch(() => null);
    const login = seen.find((s) => s.url.includes('/auth/v1/token'));
    expect(login?.url).toBe(`${URL_}/auth/v1/token?grant_type=password`);
    expect(login?.headers.apikey).toBe(KEY);
  });
});
