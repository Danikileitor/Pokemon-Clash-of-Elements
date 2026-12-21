import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BUY_PRICES, DEFAULT_BUY_PRICES, DEFAULT_SHOP_STOCK, RECIPES, SHOP_STOCK, buy, resetShopConfig, stockFor } from '@/battle/shop';

const rpc = vi.fn();
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { shopBuy, shopCraft, shopSell } from '@/data/shopServer';

const SQL = readFileSync('supabase/migrations/20261212020000_server_rules_shop.sql', 'utf8');

describe('tienda: servidor y cliente coinciden', () => {
  it('mismos precios base', () => {
    const block = SQL.slice(SQL.indexOf('insert into public.shop_items'), SQL.indexOf('create table public.recipes'));
    const server = Object.fromEntries([...block.matchAll(/\('([a-z-]+)', (\d+)\)/g)].map((m) => [m[1], Number(m[2])]));
    expect(server).toEqual(DEFAULT_BUY_PRICES);
  });

  it('mismo surtido por tienda', () => {
    const stock = readFileSync('supabase/migrations/20261227010000_shop_stock.sql', 'utf8');
    const block = stock.slice(stock.indexOf('insert into public.shop_stock'), stock.indexOf('create or replace function'));
    const server: Record<string, string[]> = {};
    for (const m of block.matchAll(/\('([a-z_]+)', '([a-z-]+)'\)/g)) (server[m[1]] ??= []).push(m[2]);
    expect(server).toEqual(DEFAULT_SHOP_STOCK);
  });

  it('todo lo que se compra está a la venta en alguna tienda, y solo objetos con precio', () => {
    const sold = new Set(Object.values(DEFAULT_SHOP_STOCK).flat());
    expect([...sold].sort()).toEqual(Object.keys(DEFAULT_BUY_PRICES).sort());
  });

  it('al empezar, lo que está en uso es lo de siempre', () => {
    resetShopConfig();
    expect(BUY_PRICES).toEqual(DEFAULT_BUY_PRICES);
    expect(SHOP_STOCK).toEqual(DEFAULT_SHOP_STOCK);
  });

  it('cada tienda de Garra de un NPC tiene surtido, y fuera de ellas no se compra', () => {
    const npcs = readFileSync('src/world/npcs.ts', 'utf8');
    const zones = [...npcs.matchAll(/id: 'garra-([a-z]+)'/g)].map((m) => (m[1] === 'prado' ? 'meadow' : m[1]));
    expect(zones.length).toBe(5);
    for (const z of zones) expect(stockFor(z).length, z).toBeGreaterThan(0);
    expect(stockFor('ceniza')).toEqual([]);
    expect(buy({ bag: {}, money: 9999 }, 'potion', 1, 'ceniza')).toBeNull();
    expect(buy({ bag: {}, money: 9999 }, 'leftovers', 1, 'meadow')).toBeNull();
    expect(buy({ bag: {}, money: 9999 }, 'potion', 1, 'meadow')).not.toBeNull();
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
