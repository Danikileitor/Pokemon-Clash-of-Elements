import { describe, expect, it } from 'vitest';
import { applyMoveOrder } from './moveOrder';

const moves = [1, 2, 3, 4].map((id) => ({ id }));
const ids = (list: { id: number }[]) => list.map((m) => m.id);

describe('orden de movimientos', () => {
  it('aplica un orden completo', () => expect(ids(applyMoveOrder(moves, [3, 1, 2, 4]))).toEqual([3, 1, 2, 4]));
  it('con un orden parcial, el resto va detrás en su orden original', () =>
    expect(ids(applyMoveOrder(moves, [4, 2]))).toEqual([4, 2, 1, 3]));
  it('ignora identificadores desconocidos', () => expect(ids(applyMoveOrder(moves, [9, 3]))).toEqual([3, 1, 2, 4]));
  it('sin orden guardado deja el original', () => {
    expect(ids(applyMoveOrder(moves, null))).toEqual([1, 2, 3, 4]);
    expect(ids(applyMoveOrder(moves, undefined))).toEqual([1, 2, 3, 4]);
  });
  it('no modifica la lista de entrada', () => {
    applyMoveOrder(moves, [4, 3, 2, 1]);
    expect(ids(moves)).toEqual([1, 2, 3, 4]);
  });
});
