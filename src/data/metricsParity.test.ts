import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const MIGRATIONS = 'supabase/migrations';
const sql = readdirSync(MIGRATIONS).sort().map((f) => readFileSync(join(MIGRATIONS, f), 'utf8')).join('\n');

/** Claves del catálogo: filas `('clave', 'categoría', ...)` del `insert into public.metric_defs`. */
const defsBlock = sql.match(/insert into public\.metric_defs[^;]*;/)?.[0] ?? '';
const catalog = new Set([...defsBlock.matchAll(/\('([a-z0-9_]+)',\s*'[a-z]+',/g)].map((m) => m[1]));
/** Funciones del servidor que registran métricas: todo el SQL salvo el catálogo y la primera migración (rellenado inicial). */
const hooks = readdirSync(MIGRATIONS).sort()
  .filter((f) => !f.endsWith('_metrics.sql'))
  .map((f) => readFileSync(join(MIGRATIONS, f), 'utf8'))
  .join('\n');
const calls = hooks.match(/(?:bump|max|set)_metric\(/g)?.length ?? 0;
/** Claves entre comillas que aparecen en esas funciones. */
const mentioned = (key: string) => hooks.includes(`'${key}'`);
/** Las del tiempo de juego las registrará la función de latido (tarea 3/6). */
const pending = new Set(['play_seconds', 'sessions']);

describe('métricas de jugadores', () => {
  it('el catálogo tiene las 30 métricas previstas', () => {
    expect(catalog.size).toBe(30);
  });

  it('toda métrica que registra el servidor está en el catálogo', () => {
    expect(calls).toBeGreaterThan(20);
    for (const m of hooks.matchAll(/(?:bump|max|set)_metric\([^,]+,\s*'([a-z0-9_]+)'/g)) {
      expect(catalog.has(m[1]), `la métrica «${m[1]}» no está en metric_defs`).toBe(true);
    }
  });

  it('toda métrica del catálogo se registra en alguna función del servidor', () => {
    for (const key of catalog) {
      if (pending.has(key)) continue;
      expect(mentioned(key), `la métrica «${key}» nunca se registra`).toBe(true);
    }
  });
});
