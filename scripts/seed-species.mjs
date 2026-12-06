// Carga las 1025 especies desde PokéAPI en Supabase.
// Uso (desde tu ordenador, con acceso a internet):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-species.mjs
// La secret key (sb_secret_...) NUNCA debe ir en el cliente ni subirse al repositorio.
// Por compatibilidad también se acepta la antigua SUPABASE_SERVICE_ROLE_KEY.

import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Faltan SUPABASE_URL (o VITE_SUPABASE_URL) y SUPABASE_SECRET_KEY.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
const API = 'https://pokeapi.co/api/v2';
const TOTAL = 1025;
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

// Recorre la cadena evolutiva: devuelve {id -> fase} y el nº de fases (profundidad máxima).
function analyseChain(chain) {
  const stageById = new Map();
  let depth = 0;
  const walk = (node, stage) => {
    stageById.set(idFromUrl(node.species.url), stage);
    depth = Math.max(depth, stage);
    node.evolves_to.forEach((n) => walk(n, stage + 1));
  };
  walk(chain, 1);
  return { stageById, depth };
}

console.log('Descargando especies…');
const ids = Array.from({ length: TOTAL }, (_, i) => i + 1);

const speciesData = await mapLimit(ids, CONCURRENCY, (id) => getJson(`${API}/pokemon-species/${id}`));
const pokemonData = await mapLimit(ids, CONCURRENCY, (id) => getJson(`${API}/pokemon/${id}`));

const chainUrls = [...new Set(speciesData.map((s) => s.evolution_chain.url))];
console.log(`Descargando ${chainUrls.length} cadenas evolutivas…`);
const chains = await mapLimit(chainUrls, CONCURRENCY, (u) => getJson(u));
const chainInfo = new Map(chainUrls.map((u, i) => [u, analyseChain(chains[i].chain)]));

const rows = ids.map((id, i) => {
  const sp = speciesData[i];
  const pk = pokemonData[i];
  const { stageById, depth } = chainInfo.get(sp.evolution_chain.url);
  const stat = (name) => pk.stats.find((s) => s.stat.name === name).base_stat;
  return {
    id,
    name: sp.name,
    types: pk.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    hp: stat('hp'),
    attack: stat('attack'),
    defense: stat('defense'),
    sp_attack: stat('special-attack'),
    sp_defense: stat('special-defense'),
    speed: stat('speed'),
    evolves_from: sp.evolves_from_species ? idFromUrl(sp.evolves_from_species.url) : null,
    evolution_stage: stageById.get(id) ?? 1,
    chain_length: depth,
    is_legendary: sp.is_legendary,
    is_mythical: sp.is_mythical,
  };
});

console.log('Insertando en Supabase…');
for (let i = 0; i < rows.length; i += 200) {
  const { error } = await supabase.from('species').upsert(rows.slice(i, i + 200));
  if (error) {
    console.error(error);
    process.exit(1);
  }
}

const starters = rows.filter(
  (r) => r.evolution_stage === 1 && r.chain_length >= 3 && !r.is_legendary && !r.is_mythical,
);
console.log(`Listo: ${rows.length} especies, ${starters.length} candidatas a inicial.`);
