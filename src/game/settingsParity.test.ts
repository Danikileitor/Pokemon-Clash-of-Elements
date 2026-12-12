import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { calcStats } from '@/battle/engine';
import { expForLevel } from '@/battle/progress';
import { SETTING_DEFS } from '@/game/settings';

const MIGRATIONS = 'supabase/migrations';

/** Lee de las migraciones las filas insertadas en `game_setting_defaults` (lo que usa el servidor). */
function serverDefaults() {
  const rows: RegExpMatchArray[] = [];
  for (const file of readdirSync(MIGRATIONS).sort()) {
    const sql = readFileSync(join(MIGRATIONS, file), 'utf8');
    for (const insert of sql.matchAll(/insert into public\.game_setting_defaults[^;]*;/g)) {
      rows.push(...insert[0].matchAll(/\('([a-z0-9_.]+)', ([\d.]+), ([\d.]+), ([\d.]+), (true|false)\)/g));
    }
  }
  return new Map(rows.map((m) => [m[1], { def: Number(m[2]), min: Number(m[3]), max: Number(m[4]), integer: m[5] === 'true' }]));
}

describe('ajustes: servidor y cliente coinciden', () => {
  const server = serverDefaults();

  it('el servidor tiene exactamente los mismos ajustes que el cliente', () => {
    expect([...server.keys()].sort()).toEqual(SETTING_DEFS.map((d) => d.key).sort());
  });

  it.each(SETTING_DEFS.map((d) => [d.key, d] as const))('%s: valor por defecto, rango y tipo', (key, d) => {
    expect(server.get(key)).toEqual({ def: d.default, min: d.min, max: d.max, integer: !!d.integer });
  });
});

describe('fórmulas: el servidor usa las del motor', () => {
  // Valores comprobados contra la base de datos real (calc_max_hp / exp_for_level).
  it('PS máximos', () => {
    const hp = (base: number, level: number) => calcStats({ hp: base, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 }, level).hp;
    expect(hp(35, 5)).toBe(20);
    expect(hp(160, 50)).toBe(235);
    expect(hp(45, 100)).toBe(231);
  });
  it('experiencia por nivel', () => {
    expect(expForLevel(6)).toBe(216);
    expect(expForLevel(100)).toBe(1_000_000);
  });
});
