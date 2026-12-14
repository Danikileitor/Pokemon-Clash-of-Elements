import { describe, expect, it } from 'vitest';
import { countEmbers, EMBERS, emberFlag, EMBER_BY_ID } from './embers';
import { advance, start } from './runner';
import { ember, say, L } from './types';

describe('Brasas del Eco', () => {
  it('hay seis, una por Guardián, con nombre en las dos lenguas y colores distintos', () => {
    expect(EMBERS.map((e) => e.id)).toEqual(['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou']);
    expect(new Set(EMBERS.map((e) => e.color)).size).toBe(6);
    for (const e of EMBERS) {
      expect(e.name.es && e.name.en && e.blurb.es && e.blurb.en && e.guardian.es && e.guardian.en).toBeTruthy();
      expect(EMBER_BY_ID[e.id]).toBe(e);
    }
  });

  it('la bandera de cada una es ember_<id>', () => {
    expect(emberFlag('raikou')).toBe('ember_raikou');
  });

  it('se cuentan según las banderas, y las ajenas no cuentan', () => {
    expect(countEmbers({})).toBe(0);
    expect(countEmbers({ ember_moltres: true, ember_zapdos: true, chapter3_done: true })).toBe(2);
    expect(countEmbers(Object.fromEntries(EMBERS.map((e) => [emberFlag(e.id), true])))).toBe(6);
  });

  it('el guion marca la bandera al llegar a la carta, y la carta se muestra', () => {
    const flags: string[] = [];
    const runner = start([say('narrator', L('a', 'a')), ember('entei'), say('narrator', L('b', 'b'))], (f) => flags.push(f));
    expect(flags).toEqual([]); // todavía en la primera línea
    const next = advance(runner.queue, (f) => flags.push(f));
    expect(next.current).toEqual({ kind: 'ember', id: 'entei' });
    expect(flags).toEqual(['ember_entei']);
    expect(advance(next.queue, (f) => flags.push(f)).current?.kind).toBe('say');
    expect(flags).toEqual(['ember_entei']); // no se repite
  });
});
