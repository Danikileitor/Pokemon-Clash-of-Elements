import { describe, expect, it } from 'vitest';
import { autoEvolutions, itemEvolutions, type EvolutionMethod, type EvolutionRow } from './evolution';

const row = (id: number, method: EvolutionMethod, level: number | null = null, item: string | null = null): EvolutionRow => ({
  id,
  name: `x${id}`,
  evolution_level: level,
  evolution_method: method,
  evolution_item: item,
});
const rows = [row(1, 'level', 16), row(2, 'friendship'), row(3, 'item', null, 'fire-stone'), row(4, 'item', null, 'water-stone'), row(5, 'trade')];
const ids = (list: EvolutionRow[]) => list.map((r) => r.id);

describe('evoluciones', () => {
  it('por nivel: solo al llegar al nivel', () => {
    expect(ids(autoEvolutions(rows, 15, 0))).toEqual([]);
    expect(ids(autoEvolutions(rows, 16, 0))).toEqual([1]);
  });

  it('por amistad: solo con amistad suficiente, sin importar el nivel', () => {
    expect(ids(autoEvolutions(rows, 5, 255))).toEqual([2]);
    expect(ids(autoEvolutions(rows, 5, 219))).toEqual([]);
    expect(ids(autoEvolutions(rows, 20, 220))).toEqual([1, 2]);
  });

  it('las piedras y el intercambio nunca son automáticas', () => {
    expect(ids(autoEvolutions(rows, 99, 255)).every((id) => id === 1 || id === 2)).toBe(true);
  });

  it('cada piedra evoluciona solo a lo suyo', () => {
    expect(ids(itemEvolutions(rows, 'fire-stone'))).toEqual([3]);
    expect(ids(itemEvolutions(rows, 'water-stone'))).toEqual([4]);
    expect(ids(itemEvolutions(rows, 'moon-stone'))).toEqual([]);
  });

  it('el Cable Enlace evoluciona a las especies de intercambio', () => {
    expect(ids(itemEvolutions(rows, 'link-cable'))).toEqual([5]);
  });
});
