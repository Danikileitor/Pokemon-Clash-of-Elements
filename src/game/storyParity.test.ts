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

/** `update public.story_flag_defs set <columna> = '{a,b}' ... where flag = 'x';` -> bandera -> lista (excludes / requires_any). */
function flagLists(column: 'excludes' | 'requires_any') {
  const out = new Map<string, string[]>();
  for (const m of sql.matchAll(/update public\.story_flag_defs set ([^;]*?) where flag = '([a-z0-9_]+)';/g)) {
    const col = m[1].split(/,\s*(?=[a-z_]+ = )/).find((c) => c.startsWith(`${column} = `));
    if (!col) continue;
    const list = /'\{([a-z0-9_,]*)\}'/.exec(col)?.[1] ?? '';
    out.set(m[2], list ? list.split(',') : []);
  }
  return out;
}

/**
 * Banderas del Acto III que el servidor ya conoce pero que el guion todavía no usa. Cada capítulo las va quitando de aquí
 * al escribir su guion; la revisión final del Acto III exige que esta lista esté vacía.
 */
const ACT3_PENDING = new Set([
  'grieta_arrived', 'choice_impose', 'choice_mediate', 'choice_listen',
  'choque_fuego_done', 'choque_hielo_done', 'choque_rayo_done', 'choque_tormenta_done', 'chapter11_done',
  'eco_moltres', 'eco_entei', 'eco_articuno', 'eco_suicune', 'eco_zapdos', 'eco_raikou',
  'ending_impose', 'ending_mediate', 'ending_listen', 'ending_seventh', 'game_complete',
  'trust_moltres', 'trust_entei', 'trust_articuno', 'trust_suicune', 'trust_zapdos', 'trust_raikou',
]);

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

  it('todas las banderas que usa el código existen en el servidor (y al revés, salvo las del Acto III aún sin guion)', () => {
    const code = codeFlags();
    const onlyServer = [...server.keys()].filter((f) => !code.has(f));
    const onlyCode = [...code].filter((f) => !server.has(f));
    expect(onlyCode).toEqual([]);
    expect(onlyServer.filter((f) => !ACT3_PENDING.has(f)).sort()).toEqual([]);
    // Lo que ya usa el código no debe seguir en la lista de pendientes.
    expect([...ACT3_PENDING].filter((f) => code.has(f)).sort()).toEqual([]);
    // Y la lista no puede nombrar banderas que el servidor no tiene.
    expect([...ACT3_PENDING].filter((f) => !server.has(f)).sort()).toEqual([]);
  });

  it('excludes y requires_any nombran banderas que existen, y las exclusiones son simétricas', () => {
    const excludes = flagLists('excludes');
    const any = flagLists('requires_any');
    for (const [flag, list] of [...excludes, ...any]) {
      expect(server.has(flag), `${flag} no existe`).toBe(true);
      for (const r of list) expect(server.has(r), `${flag} nombra ${r}`).toBe(true);
    }
    for (const [flag, list] of excludes) {
      expect(list.includes(flag), `${flag} se excluye a sí misma`).toBe(false);
      for (const other of list) expect(excludes.get(other)?.includes(flag), `${flag} excluye ${other} pero no al revés`).toBe(true);
    }
    // Una bandera no puede exigir a la vez algo que ella misma excluye.
    for (const [flag, list] of excludes) {
      for (const r of [...(server.get(flag) ?? []), ...(any.get(flag) ?? [])]) {
        expect(list.includes(r), `${flag} exige y excluye ${r}`).toBe(false);
      }
    }
  });

  it('la elección del capítulo 11 y los finales son mutuamente excluyentes; el oculto pide los seis Ecos', () => {
    const excludes = flagLists('excludes');
    const group = (flags: string[]) => {
      for (const f of flags) expect([...(excludes.get(f) ?? [])].sort(), f).toEqual(flags.filter((o) => o !== f).sort());
    };
    group(['choice_impose', 'choice_mediate', 'choice_listen']);
    group(['ending_impose', 'ending_mediate', 'ending_listen', 'ending_seventh']);
    const eco = ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou'].map((g) => `eco_${g}`);
    for (const e of eco) expect(server.get('ending_seventh')).toContain(e);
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
