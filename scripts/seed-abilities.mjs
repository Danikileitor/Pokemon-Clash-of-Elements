// Carga las habilidades (nombre y descripción en español de España e inglés) y las de cada especie desde PokéAPI.
// Requiere haber cargado antes las especies (seed-species.mjs) y aplicado la migración de habilidades.
// Uso (desde tu ordenador, con acceso a internet):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-abilities.mjs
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
      while (next < items.length) await fn(items[next++]);
    }),
  );
}

const clean = (s) => s?.replace(/[\n\f\r]+/g, ' ').replace(/\s+/g, ' ').trim() ?? null;
// Estrictamente «es» (castellano), nunca «es-419».
const byLang = (list, lang, key) => clean([...list].reverse().find((e) => e.language.name === lang)?.[key]);

async function fetchSpeciesIds() {
  const ids = new Set();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('species').select('id').order('id').range(from, from + 999);
    if (error) throw error;
    data.forEach((r) => ids.add(r.id));
    if (data.length < 1000) return ids;
  }
}

const speciesIds = await fetchSpeciesIds();
const list = await getJson(`${API}/ability?limit=1000`);
console.log(`${list.results.length} habilidades en PokéAPI; ${speciesIds.size} especies en la base de datos.`);

const abilities = [];
const links = new Map(); // «especie-hueco» → fila

await mapLimit(list.results, CONCURRENCY, async ({ url: u }) => {
  const a = await getJson(u);
  if (a.is_main_series === false) return;
  abilities.push({
    id: a.id,
    name: a.name,
    name_es: byLang(a.names, 'es', 'name'),
    name_en: byLang(a.names, 'en', 'name'),
    desc_es: byLang(a.flavor_text_entries, 'es', 'flavor_text'),
    desc_en: byLang(a.flavor_text_entries, 'en', 'flavor_text') ?? byLang(a.effect_entries, 'en', 'short_effect'),
  });
  for (const p of a.pokemon) {
    const id = Number(p.pokemon.url.split('/').filter(Boolean).pop());
    if (!speciesIds.has(id) || p.slot > 3) continue; // formas alternativas (ids > 10000) fuera
    links.set(`${id}-${p.slot}`, { species_id: id, ability_id: a.id, slot: p.slot, is_hidden: p.is_hidden });
  }
});

abilities.sort((x, y) => x.id - y.id);
for (let i = 0; i < abilities.length; i += 300) {
  const { error } = await supabase.from('abilities').upsert(abilities.slice(i, i + 300));
  if (error) { console.error(error); process.exit(1); }
}
console.log(`abilities: ${abilities.length} (${abilities.filter((a) => a.name_es).length} con nombre en español).`);

const rows = [...links.values()];
for (let i = 0; i < rows.length; i += 500) {
  const { error } = await supabase.from('species_abilities').upsert(rows.slice(i, i + 500));
  if (error) { console.error(error); process.exit(1); }
}
console.log(`species_abilities: ${rows.length} vínculos.`);
console.log('Listo.');
