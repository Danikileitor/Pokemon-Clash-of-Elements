// Aplicar migraciones y llevar su registro. Funciona con cualquier cliente que dé `{ exec(sql), query(sql, params) }`:
// `pg` en la puesta en marcha y PGlite en las pruebas. El registro usa la misma tabla que la CLI de Supabase
// (supabase_migrations.schema_migrations), así que `supabase db push` y este script se entienden entre sí.

import { readFileSync } from 'node:fs';

export async function ensureTracking(db) {
  await db.exec('create schema if not exists supabase_migrations');
  await db.exec('create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text)');
}

export async function appliedVersions(db) {
  const { rows } = await db.query('select version from supabase_migrations.schema_migrations');
  return new Set(rows.map((r) => r.version));
}

/** Anota una migración como aplicada sin ejecutarla (para bases que ya tenían el esquema). */
export async function recordMigration(db, m) {
  await db.query('insert into supabase_migrations.schema_migrations (version, name, statements) values ($1, $2, $3) on conflict do nothing', [m.version, m.name, []]);
}

/** Ejecuta una migración y la anota, todo en una transacción: o se aplica entera o no se aplica. */
export async function applyMigration(db, m) {
  const sql = readFileSync(m.file, 'utf8');
  try {
    await db.exec('begin');
    await db.exec(sql);
    await db.query('insert into supabase_migrations.schema_migrations (version, name, statements) values ($1, $2, $3)', [m.version, m.name, [sql]]);
    await db.exec('commit');
  } catch (e) {
    await db.exec('rollback').catch(() => {});
    throw e;
  }
}
