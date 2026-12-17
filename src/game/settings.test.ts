import { afterEach, describe, expect, it } from 'vitest';
import { ZONES } from '@/world/zones';
import { applySettings, getSetting, parseSetting, resetSettings, SETTING_DEFS, settingDef, wildLevels } from './settings';
import { EXP_PER_ENEMY_LEVEL, RECRUIT_CHANCE, expForDefeated } from '@/battle/progress';
import { FRIENDSHIP_PER_LEVEL_UP, FRIENDSHIP_PER_WIN, FRIENDSHIP_START, FRIENDSHIP_TO_EVOLVE } from '@/battle/evolution';
import { MATERIAL_SELL_PRICE, MONEY_PER_ENEMY_LEVEL, SELL_RATIO, buyPrice, moneyForDefeated, sellPrice } from '@/battle/shop';

afterEach(resetSettings);

describe('valores por defecto', () => {
  it('coinciden con las constantes de siempre del juego', () => {
    expect(getSetting('exp.per_enemy_level')).toBe(EXP_PER_ENEMY_LEVEL);
    expect(getSetting('recruit.chance')).toBe(RECRUIT_CHANCE);
    expect(getSetting('money.per_enemy_level')).toBe(MONEY_PER_ENEMY_LEVEL);
    expect(getSetting('shop.sell_ratio')).toBe(SELL_RATIO);
    expect(getSetting('shop.material_price')).toBe(MATERIAL_SELL_PRICE);
    expect(getSetting('friendship.start')).toBe(FRIENDSHIP_START);
    expect(getSetting('friendship.per_win')).toBe(FRIENDSHIP_PER_WIN);
    expect(getSetting('friendship.per_level_up')).toBe(FRIENDSHIP_PER_LEVEL_UP);
    expect(getSetting('friendship.to_evolve')).toBe(FRIENDSHIP_TO_EVOLVE);
  });
  it('los niveles salvajes por defecto son los de cada zona', () => {
    for (const z of Object.values(ZONES)) {
      if (z.wildLevels) expect(wildLevels(z.id, { min: 0, max: 0 })).toEqual(z.wildLevels);
    }
  });
  it('una zona sin niveles salvajes no tiene ajustes ni casillas con encuentros (así el servidor tampoco da encuentros)', () => {
    for (const z of Object.values(ZONES).filter((z) => !z.wildLevels)) {
      expect(SETTING_DEFS.some((d) => d.key === `wild.${z.id}.min`), z.id).toBe(false);
      expect(z.map.tiles.flat().some((t) => t === 'grass' || t === 'snow' || t === 'dune' || t === 'ruin'), z.id).toBe(false);
    }
  });
  it('cada ajuste tiene un valor por defecto dentro de su propio rango', () => {
    for (const d of SETTING_DEFS) {
      expect(parseSetting(d, d.default).ok, d.key).toBe(true);
    }
  });
  it('no hay claves repetidas', () => {
    expect(new Set(SETTING_DEFS.map((d) => d.key)).size).toBe(SETTING_DEFS.length);
  });
});

describe('parseSetting', () => {
  const exp = settingDef('exp.per_enemy_level')!;
  const chance = settingDef('recruit.chance')!;
  it('acepta números válidos, también con coma decimal y espacios', () => {
    expect(parseSetting(exp, ' 20 ')).toEqual({ ok: true, value: 20 });
    expect(parseSetting(chance, '0,5')).toEqual({ ok: true, value: 0.5 });
  });
  it('rechaza lo que no es un número', () => {
    for (const bad of ['', 'abc', 'NaN', 'Infinity', '1e999']) expect(parseSetting(exp, bad).ok, bad).toBe(false);
  });
  it('rechaza fuera de rango y decimales en enteros', () => {
    expect(parseSetting(chance, '1.5')).toEqual({ ok: false, error: 'range' });
    expect(parseSetting(exp, '-1')).toEqual({ ok: false, error: 'range' });
    expect(parseSetting(exp, '2.5')).toEqual({ ok: false, error: 'integer' });
  });
});

describe('applySettings', () => {
  it('un ajuste cambiado se nota en el juego', () => {
    applySettings([{ key: 'exp.per_enemy_level', value: 20 }, { key: 'money.per_enemy_level', value: 10 }]);
    expect(expForDefeated([5, 10])).toBe(300);
    expect(moneyForDefeated([5, 10])).toBe(150);
  });
  it('lo desconocido, inválido o de tipo incorrecto se ignora', () => {
    applySettings([
      { key: 'no.existe', value: 1 },
      { key: 'recruit.chance', value: 7 },
      { key: 'exp.per_enemy_level', value: '20' },
      { key: 'money.per_enemy_level', value: null },
    ]);
    expect(getSetting('recruit.chance')).toBe(0.35);
    expect(getSetting('exp.per_enemy_level')).toBe(12);
    expect(getSetting('money.per_enemy_level')).toBe(6);
  });
  it('volver a aplicar sustituye a lo anterior (un ajuste borrado vuelve al valor por defecto)', () => {
    applySettings([{ key: 'recruit.chance', value: 1 }]);
    expect(getSetting('recruit.chance')).toBe(1);
    applySettings([]);
    expect(getSetting('recruit.chance')).toBe(0.35);
  });
  it('getSetting con una clave desconocida avisa', () => {
    expect(() => getSetting('nope')).toThrow();
  });
});

describe('precios de la tienda', () => {
  it('el multiplicador cambia el precio de compra y nunca baja de 1', () => {
    expect(buyPrice('potion')).toBe(30);
    applySettings([{ key: 'shop.buy_multiplier', value: 2 }]);
    expect(buyPrice('potion')).toBe(60);
    applySettings([{ key: 'shop.buy_multiplier', value: 0.1 }]);
    expect(buyPrice('antidote')).toBe(3);
    expect(buyPrice('nope')).toBeNull();
  });
  it('vender usa la proporción y el precio de materiales configurados', () => {
    applySettings([{ key: 'shop.sell_ratio', value: 1 }, { key: 'shop.material_price', value: 20 }]);
    expect(sellPrice('potion')).toBe(30);
    expect(sellPrice('mat-fire')).toBe(20);
  });
});

describe('niveles salvajes', () => {
  it('el máximo nunca queda por debajo del mínimo', () => {
    applySettings([{ key: 'wild.meadow.min', value: 20 }, { key: 'wild.meadow.max', value: 5 }]);
    expect(wildLevels('meadow', { min: 3, max: 6 })).toEqual({ min: 20, max: 20 });
  });
  it('una zona sin ajuste usa el valor de respaldo', () => {
    expect(wildLevels('otra', { min: 7, max: 9 })).toEqual({ min: 7, max: 9 });
  });
});
