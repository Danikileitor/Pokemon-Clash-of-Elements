import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { appliedVersions, applyMigration, ensureTracking, recordMigration } from './lib/migrate.mjs';
import * as core from './lib/setup-core.mjs';

const MIGRATIONS = join(import.meta.dirname, '..', 'supabase', 'migrations');
const PUBLISHABLE = 'sb_publishable_abcdefghijklmnop';
const SECRET = 'sb_secret_abcdefghijklmnopqrstuv';
const jwt = (role) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;

describe('parseArgs', () => {
  it('sin argumentos deja todo por defecto', () => {
    const { opts } = core.parseArgs([]);
    expect(opts).toMatchObject({ yes: false, only: null, skip: [], force: false, baseline: false, admin: null, dryRun: false });
  });

  it('acepta las formas «--x v» y «--x=v» y expande los grupos', () => {
    expect(core.parseArgs(['--only', 'seeds']).opts.only).toEqual(['species', 'moves', 'names', 'effects', 'abilities', 'evolutions']);
    expect(core.parseArgs(['--only=verify,env']).opts.only).toEqual(['verify', 'env']);
    expect(core.parseArgs(['--skip=seeds']).opts.skip).toContain('evolutions');
    expect(core.parseArgs(['--admin=Ash']).opts.admin).toBe('Ash');
    expect(core.parseArgs(['--admin', 'Ash', '-y', '--dry-run']).opts).toMatchObject({ admin: 'Ash', yes: true, dryRun: true });
  });

  it('rechaza opciones y pasos desconocidos o valores que faltan', () => {
    expect(core.parseArgs(['--nada']).error).toMatch(/desconocida/);
    expect(core.parseArgs(['--only', 'foo']).error).toMatch(/Paso desconocido/);
    expect(core.parseArgs(['--admin']).error).toMatch(/Falta el valor/);
    expect(core.parseArgs(['--admin', '--yes']).error).toMatch(/Falta el valor/);
  });
});

describe('selectSteps', () => {
  const ids = (opts, interactive) => core.selectSteps(core.parseArgs(opts).opts, interactive).map((s) => s.id);

  it('el orden es el canónico y el paso de administrador no entra solo', () => {
    const all = ids([], false);
    expect(all).toEqual(core.STEP_IDS.filter((id) => id !== 'admin'));
    expect(all.indexOf('schema')).toBeLessThan(all.indexOf('species'));
    expect(all.indexOf('evolutions')).toBeLessThan(all.indexOf('data'));
    expect(all.indexOf('data')).toBeLessThan(all.indexOf('verify'));
  });

  it('el administrador entra con --admin, o en el asistente sin --only', () => {
    expect(ids(['--admin', 'Ash'], false)).toContain('admin');
    expect(ids([], true)).toContain('admin');
    expect(ids(['--only', 'verify'], true)).toEqual(['verify']);
  });

  it('--skip quita pasos y --only deja solo los pedidos, siempre en orden', () => {
    expect(ids(['--skip', 'seeds'], false)).not.toContain('moves');
    expect(ids(['--only', 'data,schema'], false)).toEqual(['schema', 'data']);
  });
});

describe('.env', () => {
  it('lee valores con y sin comillas e ignora comentarios', () => {
    const env = core.parseEnv('# nota\nA=1\n B = "dos palabras" \nC=\'x\'\n#D=4\nE=a=b\n');
    expect(env).toEqual({ A: '1', B: 'dos palabras', C: 'x', E: 'a=b' });
  });

  it('mergeEnv conserva comentarios y orden, actualiza lo existente y añade lo nuevo', () => {
    const before = '# Supabase\nVITE_SUPABASE_URL=https://old.supabase.co\n\n# otra cosa\nFOO=bar\n';
    const after = core.mergeEnv(before, { VITE_SUPABASE_URL: 'https://new.supabase.co', SUPABASE_SECRET_KEY: SECRET });
    expect(after).toBe(`# Supabase\nVITE_SUPABASE_URL=https://new.supabase.co\n\n# otra cosa\nFOO=bar\nSUPABASE_SECRET_KEY=${SECRET}\n`);
    expect(core.parseEnv(after)).toMatchObject({ VITE_SUPABASE_URL: 'https://new.supabase.co', FOO: 'bar' });
  });

  it('mergeEnv sobre un archivo vacío y con valores que piden comillas (ida y vuelta)', () => {
    const out = core.mergeEnv('', { A: 'hola mundo', B: 'x#y', C: 'sin-nada' });
    expect(core.parseEnv(out)).toEqual({ A: 'hola mundo', B: 'x#y', C: 'sin-nada' });
    expect(out.endsWith('\n')).toBe(true);
  });

  it('no toca una línea comentada que menciona la misma variable', () => {
    const out = core.mergeEnv('#A=viejo\n', { A: 'nuevo' });
    expect(out).toBe('#A=viejo\nA=nuevo\n');
  });
});

describe('claves y validación', () => {
  it('mask enseña el principio de un secreto y oculta el resto', () => {
    expect(core.mask('')).toBe('');
    expect(core.mask('corta')).toBe('••••');
    expect(core.mask(SECRET)).toBe('sb_secre…••••');
    expect(core.mask(SECRET)).not.toContain(SECRET.slice(12));
  });

  it('keyKind reconoce el formato nuevo y el antiguo (JWT)', () => {
    expect(core.keyKind(PUBLISHABLE)).toBe('publishable');
    expect(core.keyKind(SECRET)).toBe('secret');
    expect(core.keyKind(jwt('anon'))).toBe('publishable');
    expect(core.keyKind(jwt('service_role'))).toBe('secret');
    expect(core.keyKind(jwt('otro'))).toBeNull();
    expect(core.keyKind('basura')).toBeNull();
    expect(core.keyKind(undefined)).toBeNull();
  });

  it('valida la dirección del proyecto', () => {
    expect(core.validate('VITE_SUPABASE_URL', 'https://abcd.supabase.co')).toBeNull();
    expect(core.validate('VITE_SUPABASE_URL', 'http://127.0.0.1:54321')).toBeNull();
    expect(core.validate('VITE_SUPABASE_URL', 'http://abcd.supabase.co')).toMatch(/https/);
    expect(core.validate('VITE_SUPABASE_URL', 'https://abcd.supabase.co/rest/v1')).toMatch(/sin rutas/);
    expect(core.validate('VITE_SUPABASE_URL', 'abcd')).toMatch(/válida/);
    expect(core.validate('VITE_SUPABASE_URL', '')).toMatch(/vacío/);
  });

  it('no deja poner la clave secreta donde va la publicable, ni al revés', () => {
    expect(core.validate('VITE_SUPABASE_PUBLISHABLE_KEY', PUBLISHABLE)).toBeNull();
    expect(core.validate('VITE_SUPABASE_PUBLISHABLE_KEY', SECRET)).toMatch(/SECRETA/);
    expect(core.validate('VITE_SUPABASE_PUBLISHABLE_KEY', 'x')).toMatch(/publicable/);
    expect(core.validate('SUPABASE_SECRET_KEY', SECRET)).toBeNull();
    expect(core.validate('SUPABASE_SECRET_KEY', PUBLISHABLE)).toMatch(/publicable/);
    expect(core.validate('SUPABASE_SECRET_KEY', 'x')).toMatch(/secreta/);
  });

  it('valida la cadena de conexión y avisa de la conexión directa (solo IPv6)', () => {
    expect(core.validate('SUPABASE_DB_URL', 'postgresql://u:p@aws-0-eu.pooler.supabase.com:5432/postgres')).toBeNull();
    expect(core.validate('SUPABASE_DB_URL', 'postgresql://postgres:[YOUR-PASSWORD]@db.abcd.supabase.co:5432/postgres')).toMatch(/Sustituye/);
    expect(core.validate('SUPABASE_DB_URL', 'mysql://x')).toMatch(/postgresql/);
    expect(core.dbUrlWarning('postgresql://postgres:p@db.abcdefgh.supabase.co:5432/postgres')).toMatch(/IPv6/);
    expect(core.dbUrlWarning('postgresql://u:p@aws-0-eu.pooler.supabase.com:5432/postgres')).toBeNull();
    expect(core.dbUrlWarning('no es una url')).toBeNull();
  });

  it('las variables opcionales y desconocidas no dan error', () => {
    expect(core.validate('VITE_LEGAL_OWNER_NAME', 'Dani')).toBeNull();
  });
});

describe('migraciones y barrera', () => {
  const all = core.listMigrations(MIGRATIONS);

  it('lista todas las migraciones del repositorio, en orden y sin repetir versiones', () => {
    const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql'));
    expect(all).toHaveLength(files.length);
    const versions = all.map((m) => m.version);
    expect(versions).toEqual([...versions].sort());
    expect(new Set(versions).size).toBe(versions.length);
  });

  it('la barrera existe y parte la lista en dos tandas que suman el total', () => {
    expect(all.some((m) => m.version === core.SEED_BARRIER)).toBe(true);
    const { schema, data } = core.splitPhases(all);
    expect(schema.length + data.length).toBe(all.length);
    expect(schema.every((m) => m.version < core.SEED_BARRIER)).toBe(true);
    expect(data[0].version).toBe(core.SEED_BARRIER);
  });

  it('pending devuelve solo lo que falta', () => {
    const { schema } = core.splitPhases(all);
    const applied = new Set(schema.slice(0, 5).map((m) => m.version));
    expect(core.pending(schema, applied)).toHaveLength(schema.length - 5);
    expect(core.pending(schema, new Set(schema.map((m) => m.version)))).toEqual([]);
  });

  it('meets exige un número y que alcance el umbral', () => {
    expect(core.meets('species', 1025)).toBe(true);
    expect(core.meets('species', 1024)).toBe(false);
    expect(core.meets('species', null)).toBe(false);
    expect(core.meets('species', undefined)).toBe(false);
  });

  it('duration formatea segundos y minutos', () => {
    expect(core.duration(4200)).toBe('4 s');
    expect(core.duration(65000)).toBe('1 min 05 s');
  });
});

// ------------------------------------------------------------------------------------------------ repetición completa
// Se aplican las migraciones sobre una base de datos vacía (PGlite = Postgres en memoria) con lo que Supabase ya trae
// (roles y auth), exactamente en el orden en que lo hace `npm run setup`: esquema → datos de la PokéAPI → historia.
// Los datos de la PokéAPI se sustituyen por especies, movimientos y habilidades de relleno, que es lo único que las
// migraciones de historia comprueban (el disparador `check_duel_enemies`).

const SUPABASE_STUBS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

/** Nombres de movimientos y habilidades que citan las migraciones de historia (los duelos y las tablas de botín). */
function harvest() {
  const moves = new Set();
  const abilities = new Set();
  for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql'))) {
    const sql = readFileSync(join(MIGRATIONS, f), 'utf8');
    for (const m of sql.matchAll(/"moves"\s*:\s*\[([^\]]*)\]/g)) for (const x of m[1].matchAll(/"([a-z0-9-]+)"/g)) moves.add(x[1]);
    for (const m of sql.matchAll(/"ability"\s*:\s*"([a-z0-9-]+)"/g)) abilities.add(m[1]);
  }
  return { moves: [...moves], abilities: [...abilities] };
}

async function seedStubs(db) {
  const { moves, abilities } = harvest();
  await db.exec(`insert into public.species (id, name, types, hp, attack, defense, sp_attack, sp_defense, speed)
    select i, 'especie-' || i, array['normal'], 50, 50, 50, 50, 50, 50 from generate_series(1, 1025) i`);
  for (const [i, name] of moves.entries()) {
    await db.query("insert into public.moves (id, name, type, category, power, accuracy, pp) values ($1, $2, 'normal', 'physical', 40, 100, 20)", [i + 1, name]);
  }
  for (const [i, name] of abilities.entries()) await db.query('insert into public.abilities (id, name) values ($1, $2)', [i + 1, name]);
  return { moves: moves.length, abilities: abilities.length };
}

describe('puesta en marcha sobre una base de datos vacía', () => {
  it('aplica el esquema, rellena los datos y aplica la historia, y es repetible', async () => {
    const db = new PGlite();
    const run = { exec: (sql) => db.exec(sql), query: (sql, params) => db.query(sql, params) };
    await db.exec(SUPABASE_STUBS);
    await ensureTracking(run);

    const { schema, data } = core.splitPhases(core.listMigrations(MIGRATIONS));

    // fase 1: el esquema
    for (const m of schema) await applyMigration(run, m);
    expect((await db.query("select to_regclass('public.species') as t")).rows[0].t).not.toBeNull();
    expect((await db.query('select count(*)::int n from public.species')).rows[0].n).toBe(0);

    // sin los datos de la PokéAPI, la historia no puede aplicarse: justo lo que la barrera evita
    await expect(applyMigration(run, data[0])).rejects.toThrow();
    expect((await appliedVersions(run)).has(data[0].version)).toBe(false);

    // fase 2: los datos que escriben los seeds, y la historia
    const stub = await seedStubs(db);
    expect(stub.moves).toBeGreaterThan(20);
    for (const m of data) await applyMigration(run, m);

    const n = async (sql) => (await db.query(sql)).rows[0].n;
    expect(await n('select count(*)::int n from public.game_zones')).toBeGreaterThanOrEqual(core.THRESHOLDS.game_zones);
    expect(await n('select count(*)::int n from public.duels')).toBeGreaterThanOrEqual(core.THRESHOLDS.duels);
    expect(await n('select count(*)::int n from public.story_flag_defs')).toBeGreaterThanOrEqual(core.THRESHOLDS.story_flag_defs);
    expect(await n('select count(*)::int n from public.chests')).toBeGreaterThan(0);

    // el registro coincide con las migraciones y volver a pedir lo pendiente no deja nada
    const applied = await appliedVersions(run);
    expect(applied.size).toBe(schema.length + data.length);
    expect(core.pending(schema, applied)).toEqual([]);
    expect(core.pending(data, applied)).toEqual([]);

    // en una base nueva no hay administradores hasta que se pide --admin
    expect(await n('select count(*)::int n from public.admins')).toBe(0);
  }, 180_000);

  it('recordMigration marca como aplicada sin ejecutar (--baseline) y no duplica', async () => {
    const db = new PGlite();
    const run = { exec: (sql) => db.exec(sql), query: (sql, params) => db.query(sql, params) };
    await ensureTracking(run);
    const [first] = core.listMigrations(MIGRATIONS);
    await recordMigration(run, first);
    await recordMigration(run, first);
    expect([...(await appliedVersions(run))]).toEqual([first.version]);
    expect((await db.query("select to_regclass('public.species') as t")).rows[0].t).toBeNull();
  });

  it('una migración que falla se deshace entera y no queda anotada', async () => {
    const db = new PGlite();
    const run = { exec: (sql) => db.exec(sql), query: (sql, params) => db.query(sql, params) };
    await ensureTracking(run);
    const dir = mkdtempSync(join(tmpdir(), 'setup-mig-'));
    const file = join(dir, '20990101000000_rota.sql');
    writeFileSync(file, 'create table prueba_rota (id int); select 1/0;');
    await expect(applyMigration(run, { version: '20990101000000', name: 'rota', file })).rejects.toThrow();
    expect((await db.query("select to_regclass('public.prueba_rota') as t")).rows[0].t).toBeNull();
    expect((await appliedVersions(run)).size).toBe(0);
  });
});
