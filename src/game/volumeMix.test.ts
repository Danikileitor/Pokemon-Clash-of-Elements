import { describe, expect, it } from 'vitest';
import { CHANNELS, CHANNEL_BOOST, clamp01, mixGain, parseLevel } from './volumeMix';

describe('mixGain', () => {
  it('es general × categoría, igual en las tres (el nivel de cada sonido ya está igualado en audioLevels.ts)', () => {
    expect(mixGain(0.5, 0.5, 'music')).toBeCloseTo(0.25);
    expect(mixGain(0.5, 1, 'sfx')).toBeCloseTo(0.5);
    expect(mixGain(0.5, 1, 'cries')).toBeCloseTo(0.5);
    for (const c of CHANNELS) expect(mixGain(0.7, 0.4, c), c).toBeCloseTo(0.28);
  });
  it('ninguna categoría lleva ganancia extra: los tres deslizadores significan lo mismo', () => {
    for (const c of CHANNELS) expect(CHANNEL_BOOST[c], c).toBe(1);
  });
  it('con el general a 0 o la categoría a 0, no suena nada', () => {
    for (const c of CHANNELS) {
      expect(mixGain(0, 1, c)).toBe(0);
      expect(mixGain(1, 0, c)).toBe(0);
    }
  });
  it('nunca pasa de 1', () => {
    for (const c of CHANNELS) expect(mixGain(1, 1, c), c).toBe(1);
  });
  it('bajar una categoría no cambia las demás', () => {
    expect(mixGain(0.8, 0.2, 'sfx')).toBeLessThan(mixGain(0.8, 1, 'sfx'));
    expect(mixGain(0.8, 1, 'music')).toBeCloseTo(0.8);
  });
  it('valores fuera de rango se recortan', () => {
    expect(mixGain(5, 5, 'music')).toBe(1);
    expect(mixGain(-1, 1, 'music')).toBe(0);
  });
});

describe('parseLevel', () => {
  it('lee números válidos y los recorta a 0–1', () => {
    expect(parseLevel('0.3', 1)).toBe(0.3);
    expect(parseLevel('7', 1)).toBe(1);
    expect(parseLevel('-2', 1)).toBe(0);
  });
  it('lo que no sirve (vacío, texto, null) usa el valor de respaldo', () => {
    for (const bad of [null, undefined, '', '  ', 'abc', 'NaN', 'Infinity']) expect(parseLevel(bad, 0.45)).toBe(0.45);
  });
});

describe('clamp01', () => {
  it('limita a 0–1', () => {
    expect(clamp01(1.5)).toBe(1);
    expect(clamp01(-0.1)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
  });
});
