import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpcCalls: { fn: string; args: unknown }[] = [];
let rpcResult: unknown = null;
let rpcError: { message: string } | null = null;

// party.ts importa la capa de idioma, que toca `document` al cargarse: se sustituye por un doble mínimo.
vi.mock('@/data/names', () => ({ localName: (n: string) => n }));
vi.mock('@/i18n', () => ({ useLang: { getState: () => ({ lang: 'es' }) } }));
vi.mock('@/lib/supabase', () => ({
  supabase: { rpc: async (fn: string, args: unknown) => (rpcCalls.push({ fn, args }), { data: rpcResult, error: rpcError }) },
}));

import { releaseMember, saveMoveOrder, saveNickname, swapPartySlots } from './party';

beforeEach(() => {
  rpcCalls.length = 0;
  rpcResult = null;
  rpcError = null;
});

describe('equipo: todo pasa por funciones del servidor', () => {
  it('el mote se limpia y se guarda con rename_member (el servidor devuelve el mote final)', async () => {
    rpcResult = 'Rayo';
    expect(await saveNickname('m1', '  Rayo  ')).toBe('Rayo');
    expect(rpcCalls).toEqual([{ fn: 'rename_member', args: { p_member: 'm1', p_nickname: 'Rayo' } }]);
  });

  it('un mote vacío quita el mote (null)', async () => {
    rpcResult = null;
    expect(await saveNickname('m1', '   ')).toBeNull();
    expect(rpcCalls[0].args).toEqual({ p_member: 'm1', p_nickname: '' });
  });

  it('el orden de movimientos, el intercambio y liberar llaman a sus funciones', async () => {
    await saveMoveOrder('m1', [33, 45]);
    await swapPartySlots('a', 'b');
    await releaseMember('m2');
    expect(rpcCalls.map((c) => c.fn)).toEqual(['set_move_order', 'swap_party_slots', 'release_party_member']);
    expect(rpcCalls[0].args).toEqual({ p_member: 'm1', p_order: [33, 45] });
  });

  it('si el servidor rechaza algo, el error llega al jugador', async () => {
    rpcError = { message: 'El Pokémon inicial no se puede liberar' };
    await expect(releaseMember('m1')).rejects.toThrow('inicial');
  });
});
