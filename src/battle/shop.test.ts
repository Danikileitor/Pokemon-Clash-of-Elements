import { describe, expect, it } from 'vitest';
import { EVOLUTION_ITEMS, HELD_ITEMS, ITEMS, MATERIALS } from './items';
import { BUY_PRICES, RECIPES, buy, canCraft, changedItems, craft, moneyForDefeated, sell, sellPrice } from './shop';

const wallet = (bag: Record<string, number>, money: number) => ({ bag, money });

describe('tienda', () => {
  it('comprar gasta dinero y suma a la mochila sin tocar la entrada', () => {
    const w = wallet({ potion: 1 }, 100);
    const r = buy(w, 'potion', 2)!;
    expect(r).toEqual({ bag: { potion: 3 }, money: 40 });
    expect(w).toEqual({ bag: { potion: 1 }, money: 100 });
  });

  it('no se puede comprar sin dinero ni lo que no está a la venta', () => {
    expect(buy(wallet({}, 100), 'revive')).toBeNull();
    expect(buy(wallet({}, 9999), 'mat-fire')).toBeNull();
  });

  it('vender da la mitad del precio y no deja vender más de lo que se tiene', () => {
    const r = sell(wallet({ potion: 1 }, 100), 'potion')!;
    expect(r.money).toBe(115);
    expect(r.bag.potion).toBe(0);
    expect(sell(wallet({ potion: 1 }, 100), 'potion', 2)).toBeNull();
  });

  it('los materiales se venden a 8 y lo desconocido no se vende', () => {
    expect(sellPrice('mat-fire')).toBe(8);
    expect(sellPrice('nope')).toBeNull();
  });

  it('las esquirlas por derrotar rivales dependen de su nivel', () => {
    expect(moneyForDefeated([5, 10])).toBe(90);
    expect(moneyForDefeated([])).toBe(0);
  });
});

describe('taller', () => {
  it('fabrica un objeto gastando los materiales', () => {
    const bag = { 'mat-grass': 1, 'mat-normal': 1 };
    expect(canCraft(bag, RECIPES[0])).toBe(true);
    const r = craft(wallet(bag, 5), RECIPES[0])!;
    expect(r.bag.potion).toBe(2);
    expect(r.bag['mat-grass']).toBe(0);
    expect(r.money).toBe(5);
  });

  it('no fabrica si faltan materiales', () => {
    expect(craft(wallet({}, 5), RECIPES[0])).toBeNull();
  });

  it('changedItems devuelve solo lo que cambió', () => {
    expect(changedItems({ a: 1, b: 2 }, { a: 1, b: 1, c: 1 }).sort()).toEqual(['b', 'c']);
  });
});

describe('catálogo', () => {
  const known = new Set([...ITEMS, ...HELD_ITEMS, ...EVOLUTION_ITEMS, ...MATERIALS].map((i) => i.id));

  it('todo lo que tiene precio existe en el catálogo', () => {
    expect(Object.keys(BUY_PRICES).every((id) => known.has(id))).toBe(true);
  });

  it('las recetas solo usan objetos del catálogo', () => {
    expect(RECIPES.every((r) => known.has(r.output) && Object.keys(r.inputs).every((id) => known.has(id)))).toBe(true);
  });

  it('no hay objetos repetidos', () => {
    expect(known.size).toBe([...ITEMS, ...HELD_ITEMS, ...EVOLUTION_ITEMS, ...MATERIALS].length);
  });
});
