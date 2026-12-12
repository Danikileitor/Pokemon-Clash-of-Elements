import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BUY_PRICES, RECIPES } from '@/battle/shop';

const rpc = vi.fn();
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { shopBuy, shopCraft, shopSell } from '@/data/shopServer';

const SQL = readFileSync('supabase/migrations/20261212020000_server_rules_shop.sql', 'utf8');

describe('tienda: servidor y cliente coinciden', () => {
  it('mismos precios base', () => {
    const block = SQL.slice(SQL.indexOf('insert into public.shop_items'), SQL.indexOf('create table public.recipes'));
    const server = Object.fromEntries([...block.matchAll(/\('([a-z-]+)', (\d+)\)/g)].map((m) => [m[1], Number(m[2])]));
    expect(server).toEqual(BUY_PRICES);
  });

  it('mismas recetas', () => {
    const block = SQL.slice(SQL.indexOf('insert into public.recipes'), SQL.indexOf('-- Precios'));
    const server = [...block.matchAll(/\('([a-z-]+)', '([a-z-]+)', (\d+), '(\{[^']*\})'\)/g)].map((m) => ({
      id: m[1], output: m[2], qty: Number(m[3]), inputs: JSON.parse(m[4]) as Record<string, number>,
    }));
    expect(server).toEqual(RECIPES);
  });
});

describe('llamadas a la tienda del servidor', () => {
  beforeEach(() => rpc.mockReset());

  it('comprar, vender y fabricar piden solo qué y cuánto: el precio lo pone el servidor', async () => {
    rpc.mockResolvedValue({ data: { money: 70, items: { potion: 6 } }, error: null });
    expect(await shopBuy('s1', 'potion', 2)).toEqual({ money: 70, items: { potion: 6 } });
    expect(rpc).toHaveBeenLastCalledWith('shop_buy', { p_save: 's1', p_item: 'potion', p_qty: 2 });
    await shopSell('s1', 'mat-fire');
    expect(rpc).toHaveBeenLastCalledWith('shop_sell', { p_save: 's1', p_item: 'mat-fire', p_qty: 1 });
    await shopCraft('s1', 'revive');
    expect(rpc).toHaveBeenLastCalledWith('shop_craft', { p_save: 's1', p_recipe: 'revive' });
    expect(JSON.stringify(rpc.mock.calls)).not.toMatch(/price|money/i);
  });

  it('el error del servidor llega tal cual y una respuesta rara se rechaza', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'No tienes suficientes esquirlas' } });
    await expect(shopBuy('s1', 'leftovers')).rejects.toThrow('No tienes suficientes esquirlas');
    rpc.mockResolvedValue({ data: { nope: 1 }, error: null });
    await expect(shopBuy('s1', 'potion')).rejects.toThrow('no válida');
  });
});
