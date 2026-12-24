#!/usr/bin/env node
// Puesta en marcha de Pokémon: Clash of Elements: junta en un solo comando lo que hay que hacer la primera vez que se monta
// el servidor (comprobar el entorno, configurar .env.local, aplicar las migraciones, cargar los datos de PokéAPI, crear
// la cuenta de administrador y verificarlo todo). Se puede repetir: cada paso comprueba si ya está hecho.
//
//   npm run setup                    asistente
//   npm run setup -- --yes           sin preguntas (variables de entorno o .env.local)
//   npm run setup -- --help          todas las opciones
//
// La clave secreta y la cadena de conexión a la base de datos solo se usan aquí, en tu ordenador: nunca van al navegador.

import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

import * as core from './lib/setup-core.mjs';
import { appliedVersions, applyMigration, ensureTracking, recordMigration } from './lib/migrate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV_FILE = process.env.SETUP_ENV_FILE || join(ROOT, '.env.local');
const MIGRATIONS = join(ROOT, 'supabase', 'migrations');

// ------------------------------------------------------------------------------------------------------ salida
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (t) => (color ? `\x1b[${code}m${t}\x1b[0m` : t);
const bold = paint('1'), dim = paint('2'), red = paint('31'), green = paint('32'), yellow = paint('33'), cyan = paint('36');
const say = (t = '') => console.log(t);
const ok = (t) => say(`  ${green('✔')} ${t}`);
const warn = (t) => say(`  ${yellow('!')} ${t}`);
const bad = (t) => say(`  ${red('✘')} ${t}`);
const note = (t) => say(`  ${dim(t)}`);

class Fatal extends Error {}
const fatal = (msg) => {
  throw new Fatal(msg);
};

// ------------------------------------------------------------------------------------------------------ preguntas
function makePrompter() {
  let muted = false;
  const out = new Writable({
    write(chunk, enc, cb) {
      if (!muted) process.stdout.write(chunk, enc);
      cb();
    },
  });
  const rl = createInterface({ input: process.stdin, output: out, terminal: true });
  return {
    async ask(question, { secret = false } = {}) {
      if (secret) {
        process.stdout.write(question);
        muted = true;
        const a = await rl.question('');
        muted = false;
        process.stdout.write('\n');
        return a.trim();
      }
      return (await rl.question(question)).trim();
    },
    async confirm(question, def = false) {
      const a = (await rl.question(`${question} ${def ? '[S/n]' : '[s/N]'} `)).trim().toLowerCase();
      return a === '' ? def : ['s', 'si', 'sí', 'y', 'yes'].includes(a);
    },
    close: () => rl.close(),
  };
}

// ------------------------------------------------------------------------------------------------------ contexto
const VARS = [
  {
    key: 'VITE_SUPABASE_URL', alias: ['SUPABASE_URL'], required: true,
    ask: 'URL del proyecto de Supabase', help: 'Supabase → Project Settings → Data API. Ej.: https://abcdefgh.supabase.co',
  },
  {
    key: 'VITE_SUPABASE_PUBLISHABLE_KEY', required: true,
    ask: 'Clave publicable (sb_publishable_…)', help: 'Supabase → Project Settings → API Keys → «Publishable key». Es pública: va en el navegador.',
  },
  {
    key: 'SUPABASE_SECRET_KEY', alias: ['SUPABASE_SERVICE_ROLE_KEY'], required: true, secret: true,
    ask: 'Clave secreta (sb_secret_…)', help: 'Supabase → Project Settings → API Keys → «Secret key». Solo se usa en este ordenador para cargar los datos; nunca se sube.',
  },
  {
    key: 'SUPABASE_DB_URL', alias: ['DATABASE_URL'], required: false, secret: true,
    ask: 'Cadena de conexión a la base de datos (postgresql://…)',
    help: 'Supabase → botón «Connect» → «Session pooler» → URI, con la contraseña de la base de datos (Project Settings → Database). Solo para aplicar las migraciones.',
  },
  { key: 'VITE_LEGAL_OWNER_NAME', optional: true, ask: 'Nombre o alias de la persona responsable (política de privacidad)', help: 'Aparece en la Política de privacidad y las Condiciones. Enter para omitir.' },
  { key: 'VITE_LEGAL_CONTACT_EMAIL', optional: true, ask: 'Correo de contacto (privacidad y borrado de cuentas)', help: 'Enter para omitir.' },
];

function loadConfig() {
  const file = existsSync(ENV_FILE) ? core.parseEnv(readFileSync(ENV_FILE, 'utf8')) : {};
  const cfg = {};
  for (const v of VARS) {
    for (const k of [v.key, ...(v.alias ?? [])]) {
      const val = process.env[k] || file[k];
      if (val) {
        cfg[v.key] = val;
        break;
      }
    }
  }
  return cfg;
}

// ------------------------------------------------------------------------------------------- Supabase y base de datos
let supabaseModule = null;
async function supabaseClient(ctx) {
  if (ctx.supabase) return ctx.supabase;
  supabaseModule ??= await import('@supabase/supabase-js');
  ctx.supabase = supabaseModule.createClient(ctx.cfg.VITE_SUPABASE_URL, ctx.cfg.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  return ctx.supabase;
}

/**
 * Número de filas de una tabla, o null si la tabla no existe o no se puede leer. `where` es `{ isNull: col }` o
 * `{ notNull: col }`. Con SUPABASE_DB_URL se cuenta por SQL (no depende de la API REST ni de su caché de esquema);
 * sin ella, por la API REST con la clave secreta.
 */
async function count(ctx, table, where) {
  if (ctx.cfg.SUPABASE_DB_URL) {
    const db = await dbClient(ctx);
    const col = where && (where.isNull ?? where.notNull);
    const cond = !where ? '' : ` where ${col} is ${where.isNull ? '' : 'not '}null`;
    try {
      return Number((await db.query(`select count(*) as n from public.${table}${cond}`)).rows[0].n);
    } catch {
      return null;
    }
  }
  const sb = await supabaseClient(ctx);
  let q = sb.from(table).select('*', { count: 'exact', head: true });
  if (where?.isNull) q = q.is(where.isNull, null);
  if (where?.notNull) q = q.not(where.notNull, 'is', null);
  const { count: n, error } = await q;
  return error ? null : n;
}

async function dbClient(ctx) {
  if (ctx.db) return ctx.db;
  let pg;
  try {
    pg = (await import('pg')).default;
  } catch {
    fatal('Falta la dependencia «pg». Ejecuta primero: npm install');
  }
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(ctx.cfg.SUPABASE_DB_URL);
  const client = new pg.Client({ connectionString: ctx.cfg.SUPABASE_DB_URL, ssl: local ? false : { rejectUnauthorized: false } });
  try {
    await client.connect();
  } catch (e) {
    fatal(`No he podido conectar con la base de datos: ${e.message}\n    Revisa SUPABASE_DB_URL (contraseña y host). Si usas la conexión directa y falla, prueba el «Session pooler».`);
  }
  ctx.db = client;
  ctx.run = { exec: (sql) => client.query(sql), query: (sql, params) => client.query(sql, params) };
  return client;
}

// ----------------------------------------------------------------------------------------------------- los pasos
const DONE = {
  species: async (ctx) => {
    const n = await count(ctx, 'species');
    return { done: core.meets('species', n), detail: `${n ?? 0} especies` };
  },
  moves: async (ctx) => {
    const m = await count(ctx, 'moves');
    const sm = await count(ctx, 'species_moves');
    return { done: core.meets('moves', m) && core.meets('species_moves', sm), detail: `${m ?? 0} movimientos, ${sm ?? 0} aprendizajes` };
  },
  names: async (ctx) => {
    const spTotal = await count(ctx, 'species');
    const spNo = await count(ctx, 'species', { isNull: 'name_es' });
    const mvNo = await count(ctx, 'moves', { isNull: 'name_es' });
    const mvTotal = await count(ctx, 'moves');
    const done = core.meets('species', spTotal) && core.meets('moves', mvTotal) && spNo === 0 && mvNo === 0;
    return { done, detail: done ? 'todos tienen nombre en español' : `faltan ${spNo ?? '?'} especies y ${mvNo ?? '?'} movimientos` };
  },
  effects: async (ctx) => {
    const n = await count(ctx, 'moves', { notNull: 'effect_category' });
    return { done: core.meets('move_effects', n), detail: `${n ?? 0} movimientos con efecto` };
  },
  abilities: async (ctx) => {
    const a = await count(ctx, 'abilities');
    const sa = await count(ctx, 'species_abilities');
    return { done: core.meets('abilities', a) && core.meets('species_abilities', sa), detail: `${a ?? 0} habilidades, ${sa ?? 0} asignaciones` };
  },
  evolutions: async (ctx) => {
    const n = await count(ctx, 'species', { notNull: 'evolution_level' });
    return { done: core.meets('evolution_levels', n), detail: `${n ?? 0} especies con nivel de evolución` };
  },
};
const PREREQ = { moves: ['species'], names: ['species', 'moves'], effects: ['moves'], abilities: ['species'], evolutions: ['species'] };

async function stepCheck(ctx) {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22) fatal(`Hace falta Node.js 22 o superior (tienes ${process.versions.node}).`);
  ok(`Node.js ${process.versions.node}`);
  for (const dep of ['@supabase/supabase-js', 'pg']) {
    if (!existsSync(join(ROOT, 'node_modules', dep))) fatal(`Falta la dependencia ${dep}. Ejecuta primero: npm install`);
  }
  ok('Dependencias instaladas');
  if (ctx.steps.some((s) => s.seed)) {
    try {
      const r = await fetch('https://pokeapi.co/api/v2/pokemon/1', { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      ok('PokéAPI accesible');
    } catch (e) {
      const msg = `No llego a PokéAPI (${e.message}). Los datos se descargan de allí: hace falta conexión a internet.`;
      if (ctx.opts.dryRun) warn(msg);
      else fatal(msg);
    }
  }
}

async function stepEnv(ctx) {
  const missing = VARS.filter((v) => !ctx.cfg[v.key]);
  const entered = {};
  // 1) lo que ya hay se valida (una clave cambiada de sitio es el error más común)
  for (const v of VARS) {
    const val = ctx.cfg[v.key];
    if (!val) continue;
    const err = core.validate(v.key, val);
    if (err) {
      if (!ctx.interactive) fatal(`${v.key}: ${err}`);
      bad(`${v.key}: ${err}`);
      delete ctx.cfg[v.key];
      missing.push(v);
    } else {
      ok(`${v.key}${v.secret ? ` (${core.mask(val)})` : ''}`);
    }
  }
  // 2) lo que falta, se pregunta (o se falla si no hay a quién preguntar)
  const needsDb = ctx.steps.some((s) => s.phase);
  for (const v of missing) {
    const required = v.required || (v.key === 'SUPABASE_DB_URL' && needsDb);
    if (ctx.cfg[v.key]) continue;
    if (!ctx.interactive) {
      if (v.required) fatal(`Falta ${v.key}. Defínela como variable de entorno o en .env.local (ver .env.example).`);
      continue;
    }
    if (v.optional && ctx.opts.only) continue;
    say();
    say(`  ${bold(v.ask)}`);
    note(v.help);
    for (let tries = 0; ; tries++) {
      const a = await ctx.prompt.ask(`  ${cyan('›')} `, { secret: v.secret });
      if (a === '') {
        if (v.required) {
          bad('Es obligatorio.');
          if (tries >= 4) fatal(`Falta ${v.key}.`);
          continue;
        }
        if (v.key === 'SUPABASE_DB_URL' && required) warn('Sin esto no puedo aplicar las migraciones; solo se comprobará si ya están aplicadas.');
        break;
      }
      const err = core.validate(v.key, a);
      if (err) {
        bad(err);
        if (tries >= 4) fatal(`${v.key}: ${err}`);
        continue;
      }
      const w = v.key === 'SUPABASE_DB_URL' ? core.dbUrlWarning(a) : null;
      if (w) warn(w);
      ctx.cfg[v.key] = a;
      entered[v.key] = a;
      break;
    }
  }
  // 3) se guarda en .env.local (el asistente guarda lo que se ha escrito; --write-env, también lo que venía del entorno)
  const toSave = ctx.interactive ? entered : ctx.opts.writeEnv ? Object.fromEntries(VARS.filter((v) => ctx.cfg[v.key]).map((v) => [v.key, ctx.cfg[v.key]])) : {};
  if (Object.keys(toSave).length && !ctx.opts.dryRun) {
    const before = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : '';
    writeFileSync(ENV_FILE, core.mergeEnv(before, toSave), { mode: 0o600 });
    ok(`Guardado en .env.local (${Object.keys(toSave).length} valores). Ese archivo no se sube a git.`);
  }
}

async function stepConnect(ctx) {
  const url = ctx.cfg.VITE_SUPABASE_URL.replace(/\/$/, '');
  const probe = async (path, key, label) => {
    let res;
    try {
      res = await fetch(`${url}${path}`, { headers: { apikey: key, authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15000) });
    } catch (e) {
      fatal(`No llego a ${url} (${e.message}). Revisa la URL del proyecto.`);
    }
    if (res.status === 401 || res.status === 403) fatal(`Supabase rechaza la ${label}. Cópiala de nuevo desde Project Settings → API Keys.`);
    if (!res.ok) fatal(`Respuesta inesperada de Supabase al comprobar la ${label}: HTTP ${res.status}.`);
  };
  await probe('/auth/v1/settings', ctx.cfg.VITE_SUPABASE_PUBLISHABLE_KEY, 'clave publicable');
  ok('Clave publicable válida');
  await probe('/rest/v1/', ctx.cfg.SUPABASE_SECRET_KEY, 'clave secreta');
  ok(`Clave secreta válida (${new URL(url).hostname})`);
}

async function stepMigrate(ctx, phase) {
  const batch = core.splitPhases(core.listMigrations(MIGRATIONS))[phase];
  const label = phase === 'schema' ? 'esquema' : 'historia y reglas';
  const presentViaApi = async () => {
    if (phase === 'schema') return (await count(ctx, 'species')) !== null;
    return core.meets('duels', await count(ctx, 'duels'));
  };

  if (!ctx.cfg.SUPABASE_DB_URL) {
    if (await presentViaApi()) {
      ok(`Migraciones de ${label}: ya están aplicadas (comprobado por la API).`);
      return;
    }
    fatal(`Faltan las migraciones de ${label} y no hay SUPABASE_DB_URL para aplicarlas.\n    Añádela a .env.local (Connect → Session pooler → URI) y repite: npm run setup`);
  }

  const db = await dbClient(ctx);
  await ensureTracking(ctx.run);
  const applied = await appliedVersions(ctx.run);
  const hasSchema = (await db.query("select to_regclass('public.species') as t")).rows[0].t !== null;

  if (hasSchema && !batch.some((m) => applied.has(m.version)) && phase === 'schema') {
    if (!ctx.opts.baseline) {
      fatal('La base de datos ya tiene tablas del juego, pero no consta que se hayan aplicado las migraciones (se hicieron a mano o con otra herramienta).\n    Si sabes que están todas aplicadas, márcalas sin ejecutarlas: npm run setup -- --baseline');
    }
  }
  if (ctx.opts.baseline) {
    if (!hasSchema) fatal('--baseline solo vale si la base de datos ya tiene las tablas del juego.');
    const all = core.listMigrations(MIGRATIONS).filter((m) => !applied.has(m.version));
    if (ctx.opts.dryRun) {
      note(`[simulado] marcaría ${all.length} migraciones como aplicadas`);
      for (const m of all) applied.add(m.version);
    } else {
      for (const m of all) {
        await recordMigration(ctx.run, m);
        applied.add(m.version);
      }
      ok(`${all.length} migraciones marcadas como aplicadas (sin ejecutarlas).`);
    }
  }

  const todo = core.pending(batch, applied);
  if (todo.length === 0) {
    ok(`Migraciones de ${label}: al día (${batch.length}).`);
    return;
  }
  if (phase === 'data') {
    const miss = [];
    for (const [step, k] of [['species', 'species'], ['moves', 'moves'], ['abilities', 'abilities']]) {
      if (!core.meets(k, await count(ctx, k))) miss.push(step);
    }
    if (miss.length && ctx.opts.dryRun) {
      note(`[simulado] esta tanda se aplicará cuando estén cargados los datos (${miss.join(', ')})`);
      return;
    }
    if (miss.length) fatal(`Esta tanda comprueba que las especies, movimientos y habilidades existen, y aún faltan datos (${miss.join(', ')}).\n    Carga antes los datos: npm run setup -- --only seeds`);
  }
  if (ctx.opts.dryRun) {
    note(`[simulado] aplicaría ${todo.length} migraciones de ${label}: ${todo[0].version} … ${todo[todo.length - 1].version}`);
    return;
  }
  say(`  Aplicando ${todo.length} migraciones de ${label}…`);
  for (const m of todo) {
    try {
      await applyMigration(ctx.run, m);
    } catch (e) {
      fatal(`Falló la migración ${m.version}_${m.name}: ${e.message}\n    Se ha deshecho esa migración; las anteriores siguen aplicadas. Corrige el problema y repite: npm run setup`);
    }
    note(`· ${m.version} ${m.name}`);
  }
  ok(`${todo.length} migraciones aplicadas.`);
}

function runSeed(ctx, script) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [join(ROOT, 'scripts', script)], {
      stdio: 'inherit',
      env: { ...process.env, SUPABASE_URL: ctx.cfg.VITE_SUPABASE_URL, SUPABASE_SECRET_KEY: ctx.cfg.SUPABASE_SECRET_KEY },
    });
    child.on('exit', (code) => resolve(code ?? 1));
    child.on('error', () => resolve(1));
  });
}

async function stepSeed(ctx, step) {
  if ((await count(ctx, 'species')) === null) fatal('No encuentro las tablas del juego. Aplica antes las migraciones: npm run setup -- --only schema');
  for (const dep of PREREQ[step.id] ?? []) {
    if (!(await DONE[dep](ctx)).done && !ctx.opts.dryRun) {
      fatal(`Este paso necesita antes los datos de «${dep}». Ejecuta: npm run setup -- --only ${dep}`);
    }
  }
  const before = await DONE[step.id](ctx);
  if (before.done && !ctx.opts.force) {
    ok(`Ya cargado (${before.detail}). Usa --force para repetirlo.`);
    return;
  }
  if (ctx.opts.dryRun) {
    note(`[simulado] ejecutaría scripts/${step.seed} (${before.detail})`);
    return;
  }
  say(`  Descargando de PokéAPI y cargando en Supabase (puede tardar unos minutos)…`);
  const t = Date.now();
  const code = await runSeed(ctx, step.seed);
  if (code !== 0) fatal(`El script ${step.seed} ha fallado (código ${code}). El progreso se conserva: repite npm run setup -- --only ${step.id}`);
  const after = await DONE[step.id](ctx);
  if (!after.done) fatal(`${step.seed} terminó, pero los datos no están completos (${after.detail}). Repite npm run setup -- --only ${step.id} --force`);
  ok(`${after.detail} (${core.duration(Date.now() - t)})`);
}

async function stepAdmin(ctx) {
  let name = ctx.opts.admin;
  if (!name && ctx.interactive) {
    say();
    note('Para ser administradora, la cuenta tiene que estar ya registrada en la web (se crea al registrarse la primera vez).');
    name = await ctx.prompt.ask(`  ${cyan('›')} Nombre de usuario de la cuenta administradora (Enter para omitir): `);
  }
  if (!name) {
    note('Omitido. Cuando te registres: npm run setup -- --only admin --admin TuUsuario');
    return;
  }
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) fatal(`«${name}» no es un nombre de usuario válido (3-16 caracteres: letras, números y _).`);
  const sb = await supabaseClient(ctx);
  const escaped = name.replace(/[\\%_]/g, '\\$&');
  const { data: prof, error } = await sb.from('profiles').select('id, username').ilike('username', escaped).maybeSingle();
  if (error) fatal(`No he podido buscar la cuenta: ${error.message}`);
  if (!prof) {
    warn(`Todavía no existe ninguna cuenta llamada «${name}». Regístrate en la web y repite: npm run setup -- --only admin --admin ${name}`);
    return;
  }
  const { data: already } = await sb.from('admins').select('user_id').eq('user_id', prof.id).maybeSingle();
  if (already) {
    ok(`${prof.username} ya es administradora.`);
    return;
  }
  if (ctx.opts.dryRun) {
    note(`[simulado] haría administradora a ${prof.username}`);
    return;
  }
  const { error: insErr } = await sb.from('admins').insert({ user_id: prof.id });
  if (insErr) fatal(`No he podido hacerla administradora: ${insErr.message}`);
  ok(`${prof.username} es ahora administradora (verá el botón del panel en la portada).`);
}

async function stepVerify(ctx) {
  const rows = [
    ['Especies', 'species', await count(ctx, 'species')],
    ['Movimientos', 'moves', await count(ctx, 'moves')],
    ['Aprendizajes por nivel', 'species_moves', await count(ctx, 'species_moves')],
    ['Habilidades', 'abilities', await count(ctx, 'abilities')],
    ['Habilidades por especie', 'species_abilities', await count(ctx, 'species_abilities')],
    ['Movimientos con efecto', 'move_effects', await count(ctx, 'moves', { notNull: 'effect_category' })],
    ['Especies con nivel de evolución', 'evolution_levels', await count(ctx, 'species', { notNull: 'evolution_level' })],
    ['Zonas', 'game_zones', await count(ctx, 'game_zones')],
    ['Duelos', 'duels', await count(ctx, 'duels')],
    ['Banderas de historia', 'story_flag_defs', await count(ctx, 'story_flag_defs')],
  ];
  let failed = 0;
  for (const [label, key, n] of rows) {
    const good = core.meets(key, n);
    if (!good) failed++;
    say(`  ${good ? green('✔') : red('✘')} ${label.padEnd(34)} ${String(n ?? 'falta la tabla').padStart(6)}  ${dim(`(mínimo ${core.THRESHOLDS[key]})`)}`);
  }
  const admins = await count(ctx, 'admins');
  note(`Administradoras: ${admins ?? '?'}`);
  if (failed) fatal(`${failed} comprobaciones no pasan. Repite npm run setup: continúa por donde se quedó.`);
}

function printNext(ctx) {
  const url = ctx.cfg.VITE_SUPABASE_URL ?? 'https://<tu-proyecto>.supabase.co';
  say();
  say(bold('Lo que queda por hacer a mano (no se puede automatizar):'));
  say(`  1. ${bold('Supabase → Authentication → URL Configuration')}: «Site URL» con la dirección de tu web y, en «Redirect URLs»,`);
  say('     esa dirección y http://localhost:5173.');
  say(`  2. ${bold('Google (opcional)')}: Authentication → Providers → Google, con un Client ID y Secret de Google Cloud; el URI de redirección`);
  say(`     autorizado es ${url}/auth/v1/callback`);
  say(`  3. ${bold('Netlify → Site configuration → Environment variables')}: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY y, si quieres los`);
  say('     textos legales, VITE_LEGAL_OWNER_NAME y VITE_LEGAL_CONTACT_EMAIL. La clave secreta NO hace falta allí: no la pongas.');
  say(`  4. ${bold('Probar en local')}: npm run dev   ·   ${bold('Publicar')}: sube el repositorio a GitHub y conéctalo a Netlify (usa netlify.toml).`);
  say(`  5. ${bold('Tu cuenta de administradora')}: regístrate en la web y ejecuta npm run setup -- --only admin --admin TuUsuario`);
  say(`  6. ${bold('Sprites')}: por defecto se piden a GitHub; para producción conviene alojarlos y definir VITE_SPRITES_BASE_URL (ver README).`);
}

// --------------------------------------------------------------------------------------------------------- main
async function main() {
  const parsed = core.parseArgs(process.argv.slice(2));
  if (parsed.error) {
    console.error(`${parsed.error}\n\n${core.HELP}`);
    return 2;
  }
  const { opts } = parsed;
  if (opts.help) {
    say(core.HELP);
    return 0;
  }
  if (opts.list) {
    for (const s of core.STEPS) say(`  ${s.id.padEnd(10)} ${s.title}`);
    return 0;
  }

  const interactive = !opts.yes && Boolean(process.stdin.isTTY) && Boolean(process.stdout.isTTY);
  if (!opts.yes && !interactive) note('Sin terminal interactivo: se usa el modo --yes (variables de entorno y .env.local).');
  const ctx = { opts, interactive, cfg: loadConfig(), prompt: interactive ? makePrompter() : null, steps: core.selectSteps(opts, interactive), supabase: null, db: null };
  if (opts.dryRun) note('Modo simulación: no se cambia nada.');
  say(bold('\nPokémon: Clash of Elements · puesta en marcha'));
  const started = Date.now();
  // Sin --only, el paso `env` y `connect` hacen falta siempre que haya algo que tocar en Supabase.
  const needs = ctx.steps.some((s) => !['check', 'env'].includes(s.id));
  if (needs) for (const id of ['env', 'connect']) if (!ctx.steps.some((s) => s.id === id)) ctx.steps.unshift(core.STEPS.find((s) => s.id === id));
  ctx.steps.sort((a, b) => core.STEP_IDS.indexOf(a.id) - core.STEP_IDS.indexOf(b.id));

  try {
    for (const [i, step] of ctx.steps.entries()) {
      say(`\n${bold(`[${i + 1}/${ctx.steps.length}] ${step.title}`)}`);
      if (step.id === 'check') await stepCheck(ctx);
      else if (step.id === 'env') await stepEnv(ctx);
      else if (step.id === 'connect') await stepConnect(ctx);
      else if (step.phase) await stepMigrate(ctx, step.phase);
      else if (step.seed) await stepSeed(ctx, step);
      else if (step.id === 'admin') await stepAdmin(ctx);
      else if (step.id === 'verify') await stepVerify(ctx);
    }
    say(`\n${green(bold('Listo.'))} ${dim(`(${core.duration(Date.now() - started)})`)}`);
    if (ctx.steps.some((s) => s.id === 'verify') && !opts.dryRun) printNext(ctx);
    return 0;
  } catch (e) {
    if (e instanceof Fatal) {
      bad(e.message);
      say(`\n${yellow('Se ha detenido.')} Es seguro repetir: npm run setup (continúa por donde se quedó).`);
      return 1;
    }
    throw e;
  } finally {
    ctx.prompt?.close();
    await ctx.db?.end().catch(() => {});
  }
}

process.exit(await main());
