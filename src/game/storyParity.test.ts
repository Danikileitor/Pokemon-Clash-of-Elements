import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ZONES } from '@/world/zones';

const MIGRATIONS = 'supabase/migrations';
/** Todo el SQL de las migraciones, en orden: las banderas y zonas se van añadiendo capítulo a capítulo. */
const sql = readdirSync(MIGRATIONS).sort().map((f) => readFileSync(join(MIGRATIONS, f), 'utf8')).join('\n');

/** Filas `('a', ...)` de los `insert into <tabla>` de todas las migraciones. */
const inserted = (table: string) => [...sql.matchAll(new RegExp(`insert into public\\.${table}[^;]*;`, 'g'))].map((m) => m[0]);

/** Banderas del servidor: nombre -> requisitos. */
function serverFlags() {
  return new Map(
    inserted('story_flag_defs').flatMap((block) => [...block.matchAll(/\('([a-z0-9_]+)', '\{([a-z0-9_,]*)\}'\)/g)]).map((m) => [m[1], m[2] ? m[2].split(',') : []]),
  );
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
  });
}

/** Banderas que usa el código: `flag('x')`, `setFlag(id, 'x')`, `f.x` / `flags.x` en condiciones. */
function codeFlags() {
  const found = new Set<string>();
  for (const file of sourceFiles('src')) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/\b(?:flag|setFlag)\((?:[^,()]+,\s*)?'([a-z0-9_]+)'\)/g)) found.add(m[1]);
    for (const m of text.matchAll(/\b(?:f|flags)\.([a-z]+_[a-z0-9_]+)\b/g)) found.add(m[1]);
    // La bandera de una prueba de interactuables: `puzzles: { grupo: { flag: 'x' } }`
    for (const m of text.matchAll(/\bflag:\s*'([a-z0-9_]+)'/g)) found.add(m[1]);
    // `ember('moltres')` marca la bandera `ember_moltres`
    for (const m of text.matchAll(/\bember\('([a-z]+)'\)/g)) found.add(`ember_${m[1]}`);
  }
  return found;
}

describe('historia: el servidor conoce las banderas del juego', () => {
  const server = serverFlags();

  it('todas las banderas que usa el código existen en el servidor (y al revés)', () => {
    expect([...server.keys()].sort()).toEqual([...codeFlags()].sort());
  });

  it('los requisitos de cada bandera son otras banderas que existen', () => {
    for (const [flag, requires] of server) {
      for (const r of requires) expect(server.has(r), `${flag} requiere ${r}`).toBe(true);
    }
  });

  it('no hay ciclos de requisitos', () => {
    const visit = (flag: string, seen: string[]) => {
      expect(seen.includes(flag), `ciclo en ${[...seen, flag].join(' > ')}`).toBe(false);
      for (const r of server.get(flag) ?? []) visit(r, [...seen, flag]);
    };
    for (const flag of server.keys()) visit(flag, []);
  });
});

describe('zonas: el servidor conoce las del mapa y lo que las abre', () => {
  const rows = inserted('game_zones').flatMap((block) => [...block.matchAll(/\('([a-z0-9_]+)', (null|'[a-z0-9_]+')\)/g)]);
  const server = new Map(rows.map((m) => [m[1], m[2] === 'null' ? null : m[2].slice(1, -1)]));

  it('las mismas zonas que el cliente', () => {
    expect([...server.keys()].sort()).toEqual(Object.keys(ZONES).sort());
  });

  it('opensWith de cada zona coincide con la bandera del servidor; la del campamento existe', () => {
    const flags = serverFlags();
    for (const zone of Object.values(ZONES)) {
      expect(zone.opensWith ?? null, zone.id).toBe(server.get(zone.id) ?? null);
      if (zone.camp) expect(flags.has(zone.camp.flag), `${zone.id}: bandera de campamento ${zone.camp.flag}`).toBe(true);
    }
  });

  it('la bandera que abre cada zona coincide con la condición de la salida que lleva hasta ella', () => {
    for (const zone of Object.values(ZONES)) {
      for (const exit of zone.exits) {
        const need = server.get(exit.to) ?? null;
        if (!exit.when) continue;
        const open = (flags: Record<string, boolean>) => exit.when!(flags);
        const everything = Object.fromEntries([...serverFlags().keys()].map((k) => [k, true]));
        if (!open(everything)) continue; // salida cerrada a propósito hasta un capítulo futuro: no abre ninguna zona todavía
        if (need) expect(open({ [need]: true }), `${zone.id} -> ${exit.to} con ${need}`).toBe(true);
        expect(open({}), `${zone.id} -> ${exit.to} sin banderas`).toBe(false);
      }
    }
  });
});
