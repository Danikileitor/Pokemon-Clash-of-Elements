import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EVOLUTION_ITEMS, HELD_ITEMS, ITEMS, STARTER_KIT } from '@/battle/items';

const rpc = vi.fn();
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { ensureBag, equipItem, evolveOnServer, healPartyOnServer, useItemOn } from '@/data/itemsServer';

const SQL = readFileSync('supabase/migrations/20261212030000_server_rules_items.sql', 'utf8');

describe('objetos: servidor y cliente coinciden', () => {
  it('mismos objetos con el mismo efecto', () => {
    const block = SQL.slice(SQL.indexOf('insert into public.item_defs'), SQL.indexOf('-- Comprueba que el miembro'));
    const server = [...block.matchAll(/\('([a-z-]+)', '([a-z]+)', (\d+), (null|'[a-z]+')\)/g)].map((m) => ({
      id: m[1], kind: m[2], amount: Number(m[3]), cures: m[4] === 'null' ? undefined : m[4].replaceAll("'", ''),
    }));
    const client = [...ITEMS, ...HELD_ITEMS, ...EVOLUTION_ITEMS].map((i) => ({ id: i.id, kind: i.kind, amount: i.amount, cures: i.cures }));
    expect(server.sort((a, b) => a.id.localeCompare(b.id))).toEqual(client.sort((a, b) => a.id.localeCompare(b.id)));
  });

  it('mismo kit inicial', () => {
    const block = SQL.slice(SQL.indexOf('create or replace function public.ensure_bag'), SQL.indexOf('-- Usar un objeto sobre un miembro'));
    const server = Object.fromEntries([...block.matchAll(/\(p_save, '([a-z-]+)', (\d+)\)/g)].map((m) => [m[1], Number(m[2])]));
    expect(server).toEqual(STARTER_KIT);
  });
});

describe('llamadas al servidor', () => {
  beforeEach(() => rpc.mockReset());

  it('usar un objeto solo dice cuál y sobre quién; el efecto lo calcula el servidor', async () => {
    rpc.mockResolvedValue({ data: { hp: 40, status: null, quantity: 1 }, error: null });
    expect(await useItemOn('m1', 'potion')).toEqual({ hp: 40, status: null, quantity: 1 });
    expect(rpc).toHaveBeenCalledWith('use_item', { p_member: 'm1', p_item: 'potion' });
  });

  it('equipar y quitar', async () => {
    rpc.mockResolvedValue({ data: { held_item: 'leftovers', items: { leftovers: 0 } }, error: null });
    expect(await equipItem('m1', 'leftovers')).toEqual({ heldItem: 'leftovers', items: { leftovers: 0 } });
    await equipItem('m1', null);
    expect(rpc).toHaveBeenLastCalledWith('equip_item', { p_member: 'm1', p_item: null });
  });

  it('evolucionar con y sin objeto', async () => {
    rpc.mockResolvedValue({ data: { species_id: 136, hp: 45, items: { 'fire-stone': 1 } }, error: null });
    expect(await evolveOnServer('m1', 136, 'fire-stone')).toEqual({ speciesId: 136, hp: 45, items: { 'fire-stone': 1 } });
    expect(rpc).toHaveBeenLastCalledWith('evolve_member', { p_member: 'm1', p_to: 136, p_item: 'fire-stone' });
    await evolveOnServer('m1', 136);
    expect(rpc).toHaveBeenLastCalledWith('evolve_member', { p_member: 'm1', p_to: 136, p_item: null });
  });

  it('curandera, mochila inicial y errores', async () => {
    rpc.mockResolvedValue({ data: 3, error: null });
    expect(await healPartyOnServer('s1')).toBe(3);
    expect(rpc).toHaveBeenLastCalledWith('heal_party', { p_save: 's1' });
    await ensureBag('s1');
    expect(rpc).toHaveBeenLastCalledWith('ensure_bag', { p_save: 's1' });
    rpc.mockResolvedValue({ data: null, error: { message: 'Esa evolución no es posible' } });
    await expect(evolveOnServer('m1', 1)).rejects.toThrow('Esa evolución no es posible');
  });
});
