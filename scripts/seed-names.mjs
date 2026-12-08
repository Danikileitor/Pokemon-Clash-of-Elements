// Carga los nombres oficiales de movimientos y especies en español de España («es») e inglés («en») desde PokéAPI.
// Se usa estrictamente el idioma «es» (castellano), NO «es-419» (español latino).
// Requiere haber cargado antes especies y movimientos (seed-species.mjs y seed-moves.mjs).
// Uso (desde tu ordenador, con acceso a internet):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-names.mjs
// La secret key (sb_secret_...) NUNCA debe ir en el cliente ni subirse al repositorio.
// Se puede repetir sin problema.

import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Faltan SUPABASE_URL (o VITE_SUPABASE_URL) y SUPABASE_SECRET_KEY.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
const API = 'https://pokeapi.co/api/v2';
const CONCURRENCY = 8;

async function getJson(u, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(u);
    if (res.ok) return res.json();
    await new Promise((r) => setTimeout(r, 500 * (i + 1)));
  }
  throw new Error(`Fallo al pedir ${u}`);
}

async function mapLimit(items, limit, fn) {
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        await fn(items[i], i);
      }
    }),
  );
}

const pick = (names, lang) => names.find((n) => n.language.name === lang)?.name ?? null;

async function load(table, ids, endpoint) {
  let withEs = 0;
  let done = 0;
  await mapLimit(ids, CONCURRENCY, async (id) => {
    const data = await getJson(`${API}/${endpoint}/${id}`);
    const es = pick(data.names, 'es');
    const en = pick(data.names, 'en');
    if (es) withEs++;
    const { error } = await supabase.from(table).update({ name_es: es, name_en: en }).eq('id', id);
    if (error) {
      console.error(table, id, error);
      process.exit(1);
    }
    if (++done % 200 === 0) console.log(`  ${table}: ${done}/${ids.length}`);
  });
  console.log(`${table}: ${ids.length} actualizados, ${withEs} con nombre en español (el resto usará el inglés).`);
}

/** Lee todas las filas por páginas (el servidor corta cada respuesta a 1000 filas). */
async function fetchAll(table, columns) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

const moves = await fetchAll('moves', 'id');
const species = await fetchAll('species', 'id');

console.log('Descargando nombres de movimientos…');
await load('moves', moves.map((m) => m.id), 'move');
console.log('Descargando nombres de especies…');
await load('species', species.map((s) => s.id), 'pokemon-species');
console.log('Listo.');
