import { afterEach, describe, expect, it } from 'vitest';
import { BUY_PRICES, DEFAULT_BUY_PRICES, DEFAULT_SHOP_STOCK, SHOP_STOCK, applyShopConfig, buyPrice, resetShopConfig, sellPrice, stockFor } from '@/battle/shop';
import { parsePrice } from '@/ui/admin/shopPrice';

afterEach(() => resetShopConfig());

describe('tienda de Garra: lo que cambia un administrador', () => {
  it('un precio cambiado se usa al comprar y al vender (la mitad)', () => {
    applyShopConfig({ prices: { potion: 100 } });
    expect(BUY_PRICES.potion).toBe(100);
    expect(buyPrice('potion')).toBe(100);
    expect(sellPrice('potion')).toBe(50);
    expect(BUY_PRICES.revive).toBe(DEFAULT_BUY_PRICES.revive);
  });

  it('ignora objetos desconocidos y precios no válidos', () => {
    applyShopConfig({ prices: { 'master-ball': 1, potion: 0, antidote: Number.NaN } });
    expect(BUY_PRICES['master-ball']).toBeUndefined();
    expect(BUY_PRICES.potion).toBe(DEFAULT_BUY_PRICES.potion);
    expect(BUY_PRICES.antidote).toBe(DEFAULT_BUY_PRICES.antidote);
  });

  it('el surtido cambiado sustituye al de la tienda, sin repetidos ni objetos desconocidos, en el orden de siempre', () => {
    applyShopConfig({ stock: { meadow: ['revive', 'potion', 'potion', 'master-ball'] } });
    expect(stockFor('meadow')).toEqual(['potion', 'revive']);
    expect(stockFor('trueno')).toEqual([]); // sin filas en la base de datos = tienda vacía
  });

  it('una tienda vacía es posible, y una zona sin tienda sigue sin tenerla', () => {
    applyShopConfig({ stock: { meadow: [] } });
    expect(stockFor('meadow')).toEqual([]);
    applyShopConfig({ stock: { ceniza: ['potion'] } });
    expect(stockFor('ceniza')).toEqual([]);
    expect(Object.keys(SHOP_STOCK).sort()).toEqual(Object.keys(DEFAULT_SHOP_STOCK).sort());
  });

  it('sin cambios no toca nada, y reset vuelve a lo de siempre', () => {
    applyShopConfig({});
    expect(SHOP_STOCK).toEqual(DEFAULT_SHOP_STOCK);
    applyShopConfig({ prices: { potion: 7 }, stock: { meadow: [] } });
    resetShopConfig();
    expect(BUY_PRICES).toEqual(DEFAULT_BUY_PRICES);
    expect(SHOP_STOCK).toEqual(DEFAULT_SHOP_STOCK);
  });
});

describe('precio escrito en el panel', () => {
  it('acepta enteros de 1 a 100000', () => {
    expect(parsePrice('30')).toBe(30);
    expect(parsePrice(' 100000 ')).toBe(100000);
    expect(parsePrice('1')).toBe(1);
  });
  it('rechaza lo demás', () => {
    for (const bad of ['', '0', '-5', '1.5', '100001', 'abc', '1e3x']) expect(parsePrice(bad), bad).toBeNull();
  });
});
