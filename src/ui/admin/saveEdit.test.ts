import { describe, expect, it } from 'vitest';
import { changesToPatch, diffFields, matchesSearch, parseFlags, parseIntIn } from './saveEdit';

describe('parseIntIn', () => {
  it('acepta enteros dentro del rango', () => {
    expect(parseIntIn(' 50 ', 1, 100)).toEqual({ ok: true, value: 50 });
    expect(parseIntIn('0', 0, 10)).toEqual({ ok: true, value: 0 });
  });
  it('rechaza vacío, texto, decimales y fuera de rango', () => {
    expect(parseIntIn('', 0, 5)).toEqual({ ok: false, error: 'nan' });
    expect(parseIntIn('x', 0, 5)).toEqual({ ok: false, error: 'nan' });
    expect(parseIntIn('2.5', 0, 5)).toEqual({ ok: false, error: 'integer' });
    expect(parseIntIn('101', 1, 100)).toEqual({ ok: false, error: 'range' });
    expect(parseIntIn('-1', 0, 5)).toEqual({ ok: false, error: 'range' });
  });
});

describe('parseFlags', () => {
  it('acepta un objeto de banderas booleanas', () => {
    expect(parseFlags('{"met_aska":true,"chapter1_done":false}')).toEqual({ ok: true, value: { met_aska: true, chapter1_done: false } });
    expect(parseFlags('{}')).toEqual({ ok: true, value: {} });
  });
  it('rechaza JSON roto, no objetos y valores que no son booleanos', () => {
    expect(parseFlags('{')).toEqual({ ok: false, error: 'json' });
    expect(parseFlags('[]')).toEqual({ ok: false, error: 'shape' });
    expect(parseFlags('null')).toEqual({ ok: false, error: 'shape' });
    expect(parseFlags('{"a":1}')).toEqual({ ok: false, error: 'shape' });
    expect(parseFlags('{"A B":true}')).toEqual({ ok: false, error: 'shape' });
  });
});

describe('diffFields', () => {
  it('devuelve solo lo que cambia', () => {
    const d = diffFields({ money: 100, zone: 'meadow', flags: { a: true } }, { money: 250, zone: 'meadow', flags: { a: true } });
    expect(d).toEqual({ money: { from: 100, to: 250 } });
    expect(changesToPatch(d)).toEqual({ money: 250 });
  });
  it('compara objetos por contenido y detecta null → valor', () => {
    expect(diffFields({ f: { a: true } }, { f: { a: false } })).toEqual({ f: { from: { a: true }, to: { a: false } } });
    expect(diffFields({ n: null as string | null }, { n: 'Chispa' })).toEqual({ n: { from: null, to: 'Chispa' } });
    expect(diffFields({ a: 1 }, { a: 1 })).toEqual({});
  });
});

describe('matchesSearch', () => {
  it('sin texto coincide todo; con texto, sin distinguir mayúsculas', () => {
    expect(matchesSearch(['Danikileitor', null], '')).toBe(true);
    expect(matchesSearch(['Danikileitor', 'Pichu'], 'DANI')).toBe(true);
    expect(matchesSearch(['Danikileitor', 'Pichu'], 'pich')).toBe(true);
    expect(matchesSearch(['Danikileitor', null], 'zzz')).toBe(false);
  });
});
