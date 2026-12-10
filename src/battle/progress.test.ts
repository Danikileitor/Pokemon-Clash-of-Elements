import { describe, expect, it } from 'vitest';
import { EXP_PER_ENEMY_LEVEL, MAX_LEVEL, applyExp, expForDefeated, expForLevel, expShare, totalExp } from './progress';

describe('experiencia y niveles', () => {
  it('la curva es nivel³', () => {
    expect(expForLevel(5)).toBe(125);
    expect(expForLevel(10)).toBe(1000);
  });

  it('la experiencia guardada nunca baja de la mínima de su nivel', () => {
    expect(totalExp(5, 0)).toBe(125);
    expect(totalExp(5, 500)).toBe(500);
  });

  it('suma experiencia y sube de nivel al cruzar el umbral', () => {
    expect(applyExp(5, 0, 50)).toEqual({ level: 5, exp: 175, gained: 0 });
    expect(applyExp(5, 0, 100)).toMatchObject({ level: 6, gained: 1 });
  });

  it('puede subir varios niveles de golpe', () => {
    expect(applyExp(5, 0, 1000)).toMatchObject({ level: 10, gained: 5 });
  });

  it('no pasa del nivel máximo', () => {
    expect(applyExp(99, expForLevel(99), 10 ** 9).level).toBe(MAX_LEVEL);
  });

  it('ignora experiencia negativa', () => {
    expect(applyExp(5, 200, -50)).toMatchObject({ level: 5, exp: 200 });
  });

  it('cada rival da experiencia según su nivel y se reparte a partes iguales', () => {
    const gain = expForDefeated([3, 6, 4]);
    expect(gain).toBe(13 * EXP_PER_ENEMY_LEVEL);
    expect(expShare(gain, 4)).toBe(Math.floor(gain / 4));
    expect(expShare(gain, 0)).toBe(0);
    expect(expShare(1, 4)).toBe(1); // mínimo 1 por participante
  });
});
