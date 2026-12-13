import { describe, expect, it } from 'vitest';
import { IMPLEMENTED_ABILITIES, isImplementedAbility, pickAbilityIndex } from './abilities';

describe('habilidades: reparto estable', () => {
  it('con una sola habilidad, siempre esa', () => {
    expect(pickAbilityIndex('cualquiera', 1)).toBe(0);
    expect(pickAbilityIndex('cualquiera', 0)).toBe(0);
  });

  it('el mismo Pokémon siempre tiene la misma habilidad', () => {
    const id = '9f1c2e7a-3b44-4d1e-8a52-0c6d7e5b1a90';
    expect(pickAbilityIndex(id, 2)).toBe(pickAbilityIndex(id, 2));
  });

  it('con dos habilidades se reparten de forma pareja entre muchos Pokémon', () => {
    const counts = [0, 0];
    for (let i = 0; i < 2000; i++) counts[pickAbilityIndex(`member-${i}-${i * 7919}`, 2)] += 1;
    expect(counts[0]).toBeGreaterThan(800);
    expect(counts[1]).toBeGreaterThan(800);
  });

  it('el índice nunca se sale de las opciones', () => {
    for (let i = 0; i < 200; i++) expect(pickAbilityIndex(`x${i}`, 3)).toBeLessThan(3);
  });
});

describe('habilidades: catálogo', () => {
  it('no hay habilidades repetidas y todas son nombres de PokéAPI (minúsculas con guiones)', () => {
    expect(new Set(IMPLEMENTED_ABILITIES).size).toBe(IMPLEMENTED_ABILITIES.length);
    for (const a of IMPLEMENTED_ABILITIES) expect(a).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it('isImplementedAbility distingue las que tienen efecto', () => {
    expect(isImplementedAbility('intimidate')).toBe(true);
    expect(isImplementedAbility('trace')).toBe(false);
    expect(isImplementedAbility(null)).toBe(false);
  });
});
