import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Cliente falso: apunta las condiciones de la consulta y devuelve lo que se le diga. */
const calls: { table: string; eq: [string, unknown][] }[] = [];
let session: { user: { id: string } } | null = { user: { id: 'user-1' } };
const rpcCalls: { fn: string; args: unknown }[] = [];
let rpcResult: unknown = null;
let rpcError: { message: string } | null = null;
let row: unknown = { id: 's1', starter_species_id: 25, zone_id: 'meadow' };

vi.mock('@/lib/supabase', () => {
  const builder = (table: string) => {
    const call = { table, eq: [] as [string, unknown][] };
    calls.push(call);
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.order = () => q;
    q.limit = () => q;
    q.eq = (k: string, v: unknown) => (call.eq.push([k, v]), q);
    q.maybeSingle = async () => ({ data: row, error: null });
    return q;
  };
  return {
    supabase: {
      from: builder,
      rpc: async (fn: string, args: unknown) => (rpcCalls.push({ fn, args }), { data: rpcResult, error: rpcError }),
      auth: { getSession: async () => ({ data: { session } }) },
    },
  };
});

import { MAX_SAVES, createNewGame, deleteSave, loadLatestSave, openSave, saveZone } from './saves';

beforeEach(() => {
  calls.length = 0;
  rpcCalls.length = 0;
  rpcResult = null;
  rpcError = null;
  session = { user: { id: 'user-1' } };
  row = { id: 's1', starter_species_id: 25, zone_id: 'meadow' };
});

describe('loadLatestSave', () => {
  it('pide solo las partidas del usuario con sesión (nunca confía solo en la seguridad por filas)', async () => {
    const save = await loadLatestSave();
    expect(save).toEqual({ id: 's1', starterSpeciesId: 25, zoneId: 'meadow' });
    expect(calls).toHaveLength(1);
    expect(calls[0].table).toBe('saves');
    expect(calls[0].eq).toContainEqual(['user_id', 'user-1']);
  });

  it('sin sesión no consulta nada y devuelve null', async () => {
    session = null;
    expect(await loadLatestSave()).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('sin partidas devuelve null', async () => {
    row = null;
    expect(await loadLatestSave()).toBeNull();
  });
});

describe('escrituras: solo por funciones del servidor', () => {
  const starter = { id: 25 } as Parameters<typeof createNewGame>[0];

  it('crear partida llama a create_game con el inicial y no toca ninguna tabla', async () => {
    rpcResult = { id: 'new-1', zone_id: 'meadow' };
    expect(await createNewGame(starter)).toEqual({ id: 'new-1', starterSpeciesId: 25, zoneId: 'meadow' });
    expect(rpcCalls).toEqual([{ fn: 'create_game', args: { p_starter: 25 } }]);
    expect(calls).toHaveLength(0);
  });

  it('si el servidor rechaza la partida nueva, el error llega al jugador', async () => {
    rpcError = { message: 'Has alcanzado el máximo de partidas' };
    await expect(createNewGame(starter)).rejects.toThrow('máximo de partidas');
  });

  it('viajar llama a set_zone', async () => {
    await saveZone('s1', 'sendero');
    expect(rpcCalls).toEqual([{ fn: 'set_zone', args: { p_save: 's1', p_zone: 'sendero' } }]);
    expect(calls).toHaveLength(0);
  });
});

describe('varias partidas', () => {
  it('el máximo coincide con el del servidor (create_game)', () => {
    expect(MAX_SAVES).toBe(10);
  });

  it('openSave llama a open_save con la partida y propaga el error del servidor', async () => {
    await openSave('s9');
    expect(rpcCalls.at(-1)).toEqual({ fn: 'open_save', args: { p_save: 's9' } });
    rpcError = { message: 'No es tu partida' };
    await expect(openSave('s9')).rejects.toThrow('No es tu partida');
  });

  it('deleteSave llama a delete_save con la partida y propaga el error del servidor', async () => {
    await deleteSave('s9');
    expect(rpcCalls.at(-1)).toEqual({ fn: 'delete_save', args: { p_save: 's9' } });
    rpcError = { message: 'No es tu partida' };
    await expect(deleteSave('s9')).rejects.toThrow('No es tu partida');
  });
});
