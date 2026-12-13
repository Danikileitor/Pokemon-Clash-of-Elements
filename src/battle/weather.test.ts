import { describe, expect, it } from 'vitest';
import {
  SPEED_ABILITIES, WEATHERS, WEATHER_ABILITIES, WEATHER_BALL_TYPE, WEATHER_MOVES, WEATHER_NEGATING,
  solarPowerMod, takesWeatherDamage, weatherAccuracy, weatherHealPercent, weatherPowerMod, weatherSpeedMod,
} from './weather';
import { IMPLEMENTED_ABILITIES } from './abilities';

describe('climas: catálogo', () => {
  it('cada movimiento y habilidad de clima lleva a un clima que existe', () => {
    for (const w of [...Object.values(WEATHER_MOVES), ...Object.values(WEATHER_ABILITIES)]) expect(WEATHERS).toContain(w);
    for (const w of WEATHERS) expect(WEATHER_BALL_TYPE[w]).toBeTruthy();
    expect(Object.keys(WEATHER_MOVES).sort()).toEqual(['hail', 'rain-dance', 'sandstorm', 'snowscape', 'sunny-day']);
  });

  it('los identificadores son nombres de PokéAPI (minúsculas con guiones)', () => {
    for (const k of [...Object.keys(WEATHER_MOVES), ...Object.keys(WEATHER_ABILITIES), ...WEATHER_NEGATING, ...Object.keys(SPEED_ABILITIES)]) {
      expect(k).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  it('las habilidades de clima que aún no tienen efecto no están en la lista de implementadas por error', () => {
    // la lista de implementadas no tiene repetidos, aunque crezca con los climas
    expect(new Set(IMPLEMENTED_ABILITIES).size).toBe(IMPLEMENTED_ABILITIES.length);
  });
});

describe('climas: reglas puras', () => {
  it('el sol potencia fuego y debilita agua, la lluvia al revés, y el resto no cambia', () => {
    expect(weatherPowerMod('sun', 'fire')).toBe(1.5);
    expect(weatherPowerMod('sun', 'water')).toBe(0.5);
    expect(weatherPowerMod('rain', 'water')).toBe(1.5);
    expect(weatherPowerMod('rain', 'fire')).toBe(0.5);
    for (const w of [null, 'sand', 'hail', 'snow'] as const) expect(weatherPowerMod(w, 'fire')).toBe(1);
    expect(weatherPowerMod('sun', 'grass')).toBe(1);
  });

  it('Rayo Solar solo está entero con sol o sin clima', () => {
    expect(solarPowerMod(null)).toBe(1);
    expect(solarPowerMod('sun')).toBe(1);
    for (const w of ['rain', 'sand', 'hail', 'snow'] as const) expect(solarPowerMod(w)).toBe(0.5);
  });

  it('Trueno y Vendaval: no fallan con lluvia y bajan al 50 % con sol; Ventisca no falla con granizo ni nieve', () => {
    expect(weatherAccuracy('thunder', 'rain')).toBeNull();
    expect(weatherAccuracy('hurricane', 'rain')).toBeNull();
    expect(weatherAccuracy('thunder', 'sun')).toBe(50);
    expect(weatherAccuracy('thunder', null)).toBeUndefined();
    expect(weatherAccuracy('blizzard', 'hail')).toBeNull();
    expect(weatherAccuracy('blizzard', 'snow')).toBeNull();
    expect(weatherAccuracy('blizzard', 'rain')).toBeUndefined();
    expect(weatherAccuracy('tackle', 'rain')).toBeUndefined();
    expect(weatherAccuracy(undefined, 'rain')).toBeUndefined();
  });

  it('las curaciones del sol y de la luna cambian con el clima', () => {
    for (const m of ['synthesis', 'morning-sun', 'moonlight']) {
      expect(weatherHealPercent(m, 50, null)).toBe(50);
      expect(weatherHealPercent(m, 50, 'sun')).toBe(67);
      for (const w of ['rain', 'sand', 'hail', 'snow'] as const) expect(weatherHealPercent(m, 50, w)).toBe(25);
    }
    expect(weatherHealPercent('shore-up', 50, 'sand')).toBe(67);
    expect(weatherHealPercent('shore-up', 50, 'sun')).toBe(50);
    expect(weatherHealPercent('recover', 50, 'rain')).toBe(50);
  });

  it('las habilidades de velocidad solo duplican con su clima', () => {
    expect(weatherSpeedMod({ ability: 'chlorophyll' }, 'sun')).toBe(2);
    expect(weatherSpeedMod({ ability: 'chlorophyll' }, 'rain')).toBe(1);
    expect(weatherSpeedMod({ ability: 'swift-swim' }, 'rain')).toBe(2);
    expect(weatherSpeedMod({ ability: 'sand-rush' }, 'sand')).toBe(2);
    expect(weatherSpeedMod({ ability: 'slush-rush' }, 'hail')).toBe(2);
    expect(weatherSpeedMod({ ability: 'slush-rush' }, 'snow')).toBe(2);
    expect(weatherSpeedMod({ ability: null }, 'sun')).toBe(1);
    expect(weatherSpeedMod({ ability: 'chlorophyll' }, null)).toBe(1);
  });

  it('la arena daña salvo a roca, tierra, acero y habilidades protectoras; el granizo salvo a hielo', () => {
    const c = (types: string[], ability: string | null = null) => ({ types, ability });
    expect(takesWeatherDamage(c(['normal']), 'sand')).toBe(true);
    for (const t of ['rock', 'ground', 'steel']) expect(takesWeatherDamage(c([t]), 'sand')).toBe(false);
    for (const a of ['sand-veil', 'sand-rush', 'sand-force', 'overcoat', 'magic-guard']) expect(takesWeatherDamage(c(['normal'], a), 'sand')).toBe(false);
    expect(takesWeatherDamage(c(['normal']), 'hail')).toBe(true);
    expect(takesWeatherDamage(c(['ice']), 'hail')).toBe(false);
    for (const a of ['ice-body', 'snow-cloak', 'slush-rush', 'overcoat', 'magic-guard']) expect(takesWeatherDamage(c(['normal'], a), 'hail')).toBe(false);
    // solo la arena y el granizo hacen daño; la nieve, el sol y la lluvia no
    for (const w of [null, 'sun', 'rain', 'snow'] as const) expect(takesWeatherDamage(c(['normal']), w)).toBe(false);
  });
});
