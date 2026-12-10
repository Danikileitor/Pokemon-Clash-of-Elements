import { describe, expect, it } from 'vitest';
import { seededRng } from './engine';
import { rollLoot, type DropRow } from './loot';

const table: DropRow[] = [
  { speciesId: 25, itemId: 'mat-electric', chance: 60, minQty: 1, maxQty: 2 },
  { speciesId: 25, itemId: 'potion', chance: 12, minQty: 1, maxQty: 1 },
  { speciesId: 144, itemId: 'revive', chance: 100, minQty: 1, maxQty: 1 },
];

describe('botín', () => {
  it('respeta las probabilidades de cada fila', () => {
    const rng = seededRng(7);
    const N = 20000;
    let electric = 0;
    let potion = 0;
    for (let i = 0; i < N; i++) {
      const loot = rollLoot([25], table, rng);
      if (loot['mat-electric']) electric++;
      if (loot.potion) potion++;
    }
    expect(electric / N).toBeGreaterThan(0.57);
    expect(electric / N).toBeLessThan(0.63);
    expect(potion / N).toBeGreaterThan(0.1);
    expect(potion / N).toBeLessThan(0.14);
  });

  it('la cantidad queda entre el mínimo y el máximo', () => {
    const rng = seededRng(3);
    for (let i = 0; i < 500; i++) {
      const qty = rollLoot([25], table, rng)['mat-electric'];
      if (qty !== undefined) expect([1, 2]).toContain(qty);
    }
  });

  it('solo suelta lo de la especie derrotada', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 200; i++) expect(rollLoot([25], table, rng).revive).toBeUndefined();
  });

  it('una probabilidad del 100 % siempre suelta, y varios rivales suman', () => {
    expect(rollLoot([144, 144], table, seededRng(9))).toEqual({ revive: 2 });
  });

  it('sin rivales no hay botín', () => {
    expect(rollLoot([], table, seededRng(1))).toEqual({});
  });
});
