// Carga el nivel al que evoluciona cada especie (species.evolution_level) desde las cadenas evolutivas de PokéAPI.
// Reglas: si la evolución es por nivel se usa ese nivel; si es por otro método (piedra, intercambio, amistad,
// hora del día…) se usa un nivel fijo: 16 si evoluciona de una cría, 30 si es la 2.ª etapa y 40 de la 3.ª en adelante.
// Requiere haber cargado antes las especies (seed-species.mjs) y aplicado la migración correspondiente.
// Uso (desde tu ordenador, con acceso a internet):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-evolutions.mjs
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
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

const idFromUrl = (u) => Number(u.split('/').filter(Boolean).pop());

/** Nivel de una evolución: el de subida de nivel si lo hay y, si no, uno fijo según la etapa. */
function levelFor(node, parent, stage) {
  const byLevel = node.evolution_details.find((d) => d.trigger?.name === 'level-up' && d.min_level);
  if (byLevel) return Math.min(100, Math.max(2, byLevel.min_level));
  if (parent.is_baby) return 16;
  return stage <= 2 ? 30 : 40;
}

const found = new Map(); // id de especie → nivel
function walk(node, parent, stage) {
  for (const next of node.evolves_to) {
    found.set(idFromUrl(next.species.url), levelFor(next, node, stage + 1));
    walk(next, next, stage + 1);
  }
}

const list = await getJson(`${API}/evolution-chain?limit=1000`);
console.log(`Descargando ${list.results.length} cadenas evolutivas…`);
const chains = await mapLimit(list.results, CONCURRENCY, (r) => getJson(r.url));
for (const c of chains) walk(c.chain, c.chain, 1);

const { data: existing, error } = await supabase.from('species').select('id').range(0, 999);
const { data: more } = await supabase.from('species').select('id').range(1000, 1999);
if (error) throw error;
const ids = new Set([...existing, ...(more ?? [])].map((r) => r.id));

const entries = [...found].filter(([id]) => ids.has(id));
console.log(`${entries.length} evoluciones con nivel.`);
let done = 0;
await mapLimit(entries, CONCURRENCY, async ([id, level]) => {
  const { error: e } = await supabase.from('species').update({ evolution_level: level }).eq('id', id);
  if (e) {
    console.error(id, e);
    process.exit(1);
  }
  if (++done % 100 === 0) console.log(`  ${done}/${entries.length}`);
});
console.log('Listo.');
