// Lógica pura de `npm run setup` (sin red ni disco salvo lo que se le pasa): se prueba aparte en scripts/setup.test.mjs.

import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * La primera migración que necesita datos ya cargados: desde ella, el servidor comprueba que las especies, movimientos
 * y habilidades de cada duelo existen (`check_duel_enemies`). Por eso la puesta en marcha aplica las migraciones en dos
 * tandas: las anteriores a esta (el esquema que necesitan los seeds), luego los seeds, y por último esta y las siguientes.
 * Si algún día un seed necesita una migración posterior a esta, hay que mover la barrera más allá (nunca antes).
 */
export const SEED_BARRIER = '20261215020000';

/** Lo mínimo que debe haber para dar un seed por hecho (calibrado con la base real: 1025 / 920 / 13 494 / 315 / 2 411). */
export const THRESHOLDS = {
  species: 1025,
  moves: 900,
  species_moves: 10000,
  abilities: 250,
  species_abilities: 2000,
  move_effects: 700, // movimientos con categoría de efecto (los 93 sin efecto secundario no cuentan)
  evolution_levels: 300, // especies con nivel de evolución
  duels: 20,
  game_zones: 15,
  story_flag_defs: 90,
};

/** Pasos en orden. `seed` indica el script de `scripts/` que carga los datos. */
export const STEPS = [
  { id: 'check', title: 'Comprobar el entorno' },
  { id: 'env', title: 'Configuración (.env.local)' },
  { id: 'connect', title: 'Conexión con Supabase' },
  { id: 'schema', title: 'Migraciones: esquema', phase: 'schema' },
  { id: 'species', title: 'Datos: 1025 especies', seed: 'seed-species.mjs' },
  { id: 'moves', title: 'Datos: movimientos y qué aprende cada especie', seed: 'seed-moves.mjs' },
  { id: 'names', title: 'Datos: nombres en español e inglés', seed: 'seed-names.mjs' },
  { id: 'effects', title: 'Datos: efectos de los movimientos', seed: 'seed-move-effects.mjs' },
  { id: 'abilities', title: 'Datos: habilidades', seed: 'seed-abilities.mjs' },
  { id: 'evolutions', title: 'Datos: evoluciones', seed: 'seed-evolutions.mjs' },
  { id: 'data', title: 'Migraciones: historia, tienda y reglas del servidor', phase: 'data' },
  { id: 'admin', title: 'Cuenta de administrador' },
  { id: 'verify', title: 'Verificación final' },
];
export const STEP_IDS = STEPS.map((s) => s.id);
export const GROUPS = {
  seeds: ['species', 'moves', 'names', 'effects', 'abilities', 'evolutions'],
  migrate: ['schema', 'data'],
};

export const HELP = `Puesta en marcha de Pokémon: Clash of Elements (primera vez, o para completar lo que falte).

Uso: npm run setup [-- opciones]

  (sin opciones)       asistente: pregunta lo que falta, aplica las migraciones, carga los datos y verifica
  -y, --yes            no pregunta nada: usa las variables de entorno y .env.local (para servidores y CI)
  --only a,b           hace solo esos pasos (ids o grupos: seeds, migrate)
  --skip a,b           se salta esos pasos
  --force              repite los datos aunque parezcan ya cargados
  --baseline           marca las migraciones como aplicadas sin ejecutarlas (la base ya tenía el esquema)
  --admin <usuario>    hace administradora a esa cuenta (ya registrada en la web)
  --write-env          con --yes, guarda también en .env.local lo que venga del entorno
  --dry-run            solo comprueba y cuenta lo que haría, sin cambiar nada
  --list               muestra los pasos
  -h, --help           esta ayuda

Pasos: ${STEP_IDS.join(', ')}
Variables: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, SUPABASE_DB_URL
(y, opcionales, VITE_LEGAL_OWNER_NAME y VITE_LEGAL_CONTACT_EMAIL).`;

/** Interpreta los argumentos. Devuelve { opts } o { error }. */
export function parseArgs(argv) {
  const opts = { yes: false, only: null, skip: [], force: false, baseline: false, admin: null, writeEnv: false, dryRun: false, list: false, help: false };
  const expand = (csv) => csv.split(',').map((s) => s.trim()).filter(Boolean).flatMap((s) => GROUPS[s] ?? [s]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`Falta el valor de ${a}`);
      return v;
    };
    try {
      if (a === '-y' || a === '--yes') opts.yes = true;
      else if (a === '--force') opts.force = true;
      else if (a === '--baseline') opts.baseline = true;
      else if (a === '--write-env') opts.writeEnv = true;
      else if (a === '--dry-run') opts.dryRun = true;
      else if (a === '--list') opts.list = true;
      else if (a === '-h' || a === '--help') opts.help = true;
      else if (a === '--admin') opts.admin = val();
      else if (a === '--only') opts.only = expand(val());
      else if (a === '--skip') opts.skip = expand(val());
      else if (a.startsWith('--only=')) opts.only = expand(a.slice(7));
      else if (a.startsWith('--skip=')) opts.skip = expand(a.slice(7));
      else if (a.startsWith('--admin=')) opts.admin = a.slice(8);
      else return { error: `Opción desconocida: ${a}` };
    } catch (e) {
      return { error: e.message };
    }
  }
  for (const id of [...(opts.only ?? []), ...opts.skip]) {
    if (!STEP_IDS.includes(id)) return { error: `Paso desconocido: ${id}. Pasos: ${STEP_IDS.join(', ')}` };
  }
  return { opts };
}

/**
 * Pasos que se ejecutan, en orden. El de administrador solo entra con `--admin` o, en el asistente (interactivo y sin
 * `--only`), para preguntar si se quiere hacer administradora a alguna cuenta.
 */
export function selectSteps(opts, interactive = false) {
  return STEPS.filter((s) => {
    if (opts.skip.includes(s.id)) return false;
    if (opts.only) return opts.only.includes(s.id);
    if (s.id === 'admin') return Boolean(opts.admin) || interactive;
    return true;
  });
}

// ----------------------------------------------------------------------------------------------------------- .env
/** Lee un archivo .env: KEY=valor (con comillas opcionales); ignora comentarios y líneas vacías. */
export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trimStart().startsWith('#')) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

/** Pone o cambia claves de un .env conservando comentarios y el resto de líneas; añade al final las nuevas. */
export function mergeEnv(text, values) {
  const lines = text === '' ? [] : text.split(/\r?\n/);
  const pending = new Map(Object.entries(values).filter(([, v]) => v !== undefined && v !== null));
  const quote = (v) => (/[\s#"']/.test(v) ? JSON.stringify(v) : v);
  const out = lines.map((line) => {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (m && pending.has(m[1]) && !line.trimStart().startsWith('#')) {
      const v = pending.get(m[1]);
      pending.delete(m[1]);
      return `${m[1]}=${quote(v)}`;
    }
    return line;
  });
  while (out.length && out[out.length - 1] === '') out.pop();
  for (const [k, v] of pending) out.push(`${k}=${quote(v)}`);
  return out.join('\n') + '\n';
}

/** Enseña el principio de un secreto y oculta el resto. */
export function mask(secret) {
  if (!secret) return '';
  if (secret.length <= 12) return '••••';
  return `${secret.slice(0, 8)}…${'•'.repeat(4)}`;
}

// ------------------------------------------------------------------------------------------------------- validación
function jwtRole(key) {
  try {
    const part = key.split('.')[1];
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')).role ?? null;
  } catch {
    return null;
  }
}

/** 'publishable' | 'secret' | null según el formato de la clave (nuevas sb_… o antiguas JWT anon / service_role). */
export function keyKind(key) {
  if (typeof key !== 'string') return null;
  if (key.startsWith('sb_publishable_')) return 'publishable';
  if (key.startsWith('sb_secret_')) return 'secret';
  const role = key.split('.').length === 3 ? jwtRole(key) : null;
  if (role === 'anon') return 'publishable';
  if (role === 'service_role') return 'secret';
  return null;
}

/** Devuelve un texto de error o null si el valor vale. */
export function validate(name, value) {
  if (!value) return 'Está vacío.';
  if (name === 'VITE_SUPABASE_URL') {
    try {
      const u = new URL(value);
      if (u.protocol !== 'https:' && u.hostname !== 'localhost' && u.hostname !== '127.0.0.1') return 'Debe empezar por https://';
      if (u.pathname !== '/' && u.pathname !== '') return 'Es solo la dirección del proyecto, sin rutas (p. ej. https://abcd.supabase.co).';
      return null;
    } catch {
      return 'No es una dirección válida (p. ej. https://abcd.supabase.co).';
    }
  }
  if (name === 'VITE_SUPABASE_PUBLISHABLE_KEY') {
    const k = keyKind(value);
    if (k === 'secret') return 'Esta es una clave SECRETA; aquí va la publicable (sb_publishable_…).';
    return k === 'publishable' ? null : 'No parece una clave publicable (sb_publishable_… o la clave anon).';
  }
  if (name === 'SUPABASE_SECRET_KEY') {
    const k = keyKind(value);
    if (k === 'publishable') return 'Esta es la clave publicable; aquí va la secreta (sb_secret_…).';
    return k === 'secret' ? null : 'No parece una clave secreta (sb_secret_… o la clave service_role).';
  }
  if (name === 'SUPABASE_DB_URL') {
    if (/\[YOUR-PASSWORD\]|\[PASSWORD\]|<password>/i.test(value)) return 'Sustituye [YOUR-PASSWORD] por la contraseña de la base de datos.';
    if (!/^postgres(ql)?:\/\//.test(value)) return 'Debe empezar por postgresql://';
    return null;
  }
  return null;
}

/** Aviso (no error) sobre una cadena de conexión: el host directo db.<id>.supabase.co solo tiene IPv6. */
export function dbUrlWarning(value) {
  try {
    const host = new URL(value).hostname;
    if (/^db\.[a-z0-9]+\.supabase\.co$/.test(host)) {
      return 'Esta conexión directa solo funciona por IPv6; si falla, usa «Session pooler» (Connect → Session pooler) en su lugar.';
    }
  } catch {
    /* validate() ya lo dice */
  }
  return null;
}

// ------------------------------------------------------------------------------------------------------ migraciones
/** Migraciones del directorio, en orden: [{ version, name, file }]. */
export function listMigrations(dir) {
  return readdirSync(dir)
    .filter((f) => /^\d{14}_.+\.sql$/.test(f))
    .sort()
    .map((file) => ({ version: file.slice(0, 14), name: file.slice(15, -4), file: join(dir, file) }));
}

/** Parte la lista en la tanda de esquema (antes de la barrera) y la de datos (desde ella). */
export function splitPhases(migrations, barrier = SEED_BARRIER) {
  return {
    schema: migrations.filter((m) => m.version < barrier),
    data: migrations.filter((m) => m.version >= barrier),
  };
}

/** Qué falta por aplicar de una tanda, dado el conjunto de versiones ya registradas. */
export const pending = (batch, applied) => batch.filter((m) => !applied.has(m.version));

/** ¿Un número cuenta como «hecho» para ese dato? */
export const meets = (key, n) => typeof n === 'number' && n >= THRESHOLDS[key];

/** Formatea milisegundos como «1 min 05 s». */
export function duration(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
}
