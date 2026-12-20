import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const MIGRATIONS = 'supabase/migrations';
const sql = readdirSync(MIGRATIONS).sort().map((f) => readFileSync(join(MIGRATIONS, f), 'utf8')).join('\n');
const npcs = readFileSync('src/world/npcs.ts', 'utf8');

/** Duelos que conoce el servidor: filas `('id', '[...]')` de los `insert into public.duels`. */
const serverDuels = new Map(
  [...sql.matchAll(/insert into public\.duels[^;]*;/g)]
    .flatMap((b) => [...b[0].matchAll(/\('([a-z0-9_]+)',\s*'(\[.*?\])'\)/g)])
    .map((m) => [m[1], JSON.parse(m[2]) as { species_id: number; level: number; boss?: boolean }[]] as const),
);
/** Duelos que lanza el juego: `{ id: 'x', onWin: ..., onLose: ... }`. */
const codeDuels = [
  ...[...npcs.matchAll(/\{\s*id:\s*'([a-z0-9_]+)',\s*onWin:/g)].map((m) => m[1]),
  // La Prueba de Confianza de cada Guardián: `id: `trust_${g}``
  ...(/id:\s*`trust_\$\{g\}`/.test(npcs) ? ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou'].map((g) => `trust_${g}`) : []),
];

describe('duelos guionizados', () => {
  it('todos los duelos del juego existen en el servidor', () => {
    expect(codeDuels.length).toBeGreaterThan(0);
    for (const id of codeDuels) expect(serverDuels.has(id), `duelo ${id} sin fila en las migraciones`).toBe(true);
  });

  it('el servidor no tiene duelos que el juego no use', () => {
    for (const id of serverDuels.keys()) expect(codeDuels.includes(id), `duelo ${id} no se usa`).toBe(true);
  });

  it('los tres duelos dobles del Choque llevan dos jefes con los Guardianes de su pareja y suben de nivel', () => {
    const pairs: [string, number[], number][] = [
      ['choque_fuego', [146, 244], 40],
      ['choque_hielo', [144, 245], 43],
      ['choque_rayo', [145, 243], 46],
    ];
    for (const [id, species, level] of pairs) {
      const e = serverDuels.get(id);
      expect(e, id).toBeDefined();
      expect(e!.map((x) => x.species_id), id).toEqual(species);
      for (const x of e!) {
        expect(x.boss, `${id} ${x.species_id}`).toBe(true);
        expect(x.level).toBe(level);
      }
    }
  });

  it('los jefes (Guardianes) llevan la marca boss y un solo rival', () => {
    for (const id of ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou', 'silencio', 'choque_tormenta']) {
      const e = serverDuels.get(id);
      expect(e, id).toBeDefined();
      expect(e!.length).toBe(1);
      expect(e![0].boss).toBe(true);
    }
  });
});
