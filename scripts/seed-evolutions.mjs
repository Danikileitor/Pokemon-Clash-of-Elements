// Carga cómo y cuándo evoluciona cada especie (species.evolution_method / evolution_item / evolution_level) desde las cadenas evolutivas de PokéAPI.
// Guarda cómo evoluciona cada especie: por nivel, por amistad, con una piedra o por intercambio (ver `methodFor`).
// Lo que no encaja en esos casos (hora del día, lugar…) usa un nivel fijo: 16 desde una cría, 30 en la 2.ª etapa, 40 desde la 3.ª.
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

const STONES = new Set(['fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone', 'sun-stone', 'shiny-stone', 'dusk-stone', 'dawn-stone', 'ice-stone']);

/**
 * Cómo evoluciona un nodo de la cadena:
 *  · piedra evolutiva del juego → método «item» (y qué piedra);
 *  · intercambio → «trade» (en el juego se hace con el Cable Enlace);
 *  · subir de nivel con amistad → «friendship»;
 *  · subir de nivel a un nivel concreto → «level»;
 *  · cualquier otra cosa (hora del día, lugar, otros objetos…) → «level» con un nivel fijo según la etapa.
 */
function methodFor(node, parent, stage) {
  const d = node.evolution_details;
  const stone = d.find((x) => x.trigger?.name === 'use-item' && x.item && STONES.has(x.item.name));
  if (stone) return { method: 'item', item: stone.item.name, level: null };
  if (d.some((x) => x.trigger?.name === 'trade')) return { method: 'trade', item: null, level: null };
  if (d.some((x) => x.trigger?.name === 'level-up' && (x.min_happiness || x.min_affection))) return { method: 'friendship', item: null, level: null };
  const byLevel = d.find((x) => x.trigger?.name === 'level-up' && x.min_level);
  if (byLevel) return { method: 'level', item: null, level: Math.min(100, Math.max(2, byLevel.min_level)) };
  if (parent.is_baby) return { method: 'level', item: null, level: 16 };
  return { method: 'level', item: null, level: stage <= 2 ? 30 : 40 };
}

const found = new Map(); // id de especie → { method, item, level }
function walk(node, parent, stage) {
  for (const next of node.evolves_to) {
    found.set(idFromUrl(next.species.url), methodFor(next, node, stage + 1));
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
const count = (m) => entries.filter(([, e]) => e.method === m).length;
console.log(`${entries.length} evoluciones: ${count('level')} por nivel, ${count('friendship')} por amistad, ${count('item')} con piedra, ${count('trade')} por intercambio.`);
let done = 0;
await mapLimit(entries, CONCURRENCY, async ([id, e0]) => {
  const { error: e } = await supabase.from('species').update({ evolution_method: e0.method, evolution_item: e0.item, evolution_level: e0.level }).eq('id', id);
  if (e) {
    console.error(id, e);
    process.exit(1);
  }
  if (++done % 100 === 0) console.log(`  ${done}/${entries.length}`);
});
console.log('Listo.');
