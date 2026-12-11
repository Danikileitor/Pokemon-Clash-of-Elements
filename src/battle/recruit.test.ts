import { describe, expect, it } from 'vitest';
import { hasReleasable, releaseBlock, removeAndCompact } from './recruit';

const m = (id: string, isStarter = false, storyLocked = false) => ({ id, isStarter, storyLocked });

describe('releaseBlock', () => {
  it('el inicial y los de la historia no se pueden liberar', () => {
    expect(releaseBlock(m('a', true))).toBe('starter');
    expect(releaseBlock(m('b', false, true))).toBe('story');
    expect(releaseBlock(m('c'))).toBeNull();
  });
  it('el inicial manda sobre la marca de historia', () => {
    expect(releaseBlock(m('a', true, true))).toBe('starter');
  });
});

describe('hasReleasable', () => {
  it('hay alguien liberable si no todos están protegidos', () => {
    expect(hasReleasable([m('a', true), m('b')])).toBe(true);
    expect(hasReleasable([m('a', true), m('b', false, true)])).toBe(false);
    expect(hasReleasable([])).toBe(false);
  });
});

describe('removeAndCompact', () => {
  it('recoloca los huecos sin dejar vacíos', () => {
    const rows = [0, 1, 2, 3, 4, 5, 6, 7].map((slot) => ({ id: `p${slot}`, slot }));
    const out = removeAndCompact(rows, 'p2');
    expect(out.map((r) => r.id)).toEqual(['p0', 'p1', 'p3', 'p4', 'p5', 'p6', 'p7']);
    expect(out.map((r) => r.slot)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it('quitar un id que no existe no cambia nada', () => {
    const rows = [{ id: 'a', slot: 0 }, { id: 'b', slot: 1 }];
    expect(removeAndCompact(rows, 'x')).toEqual(rows);
  });
  it('respeta el orden por hueco aunque lleguen desordenados', () => {
    const out = removeAndCompact([{ id: 'b', slot: 1 }, { id: 'a', slot: 0 }, { id: 'c', slot: 2 }], 'a');
    expect(out).toEqual([{ id: 'b', slot: 0 }, { id: 'c', slot: 1 }]);
  });
});
