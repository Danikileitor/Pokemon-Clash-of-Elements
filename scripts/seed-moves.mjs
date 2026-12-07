// Carga los movimientos y qué movimientos aprende cada especie (por nivel) desde PokéAPI.
// Requiere haber cargado antes las especies (scripts/seed-species.mjs).
// Uso (desde tu ordenador, con acceso a internet):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-moves.mjs
// La secret key (sb_secret_...) NUNCA debe ir en el cliente ni subirse al repositorio.
// Se puede repetir sin problema: usa upsert.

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

async function upsert(table, rows, onConflict) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 500), { onConflict });
    if (error) {
      console.error(table, error);
      process.exit(1);
    }
  }
}

// --- Tipos válidos en la base de datos (se descartan «stellar», «unknown», «shadow»…)
const { data: typeRows, error: typeErr } = await supabase.from('element_types').select('id');
if (typeErr) throw typeErr;
const validTypes = new Set(typeRows.map((t) => t.id));

// --- Movimientos
console.log('Descargando la lista de movimientos…');
const list = await getJson(`${API}/move?limit=3000`);
const moveIds = list.results.map((m) => idFromUrl(m.url)).filter((id) => id < 10000); // los ≥10000 son de formas especiales
console.log(`Descargando ${moveIds.length} movimientos…`);
const moveData = await mapLimit(moveIds, CONCURRENCY, (id) => getJson(`${API}/move/${id}`));

const moves = moveData
  .filter((m) => validTypes.has(m.type.name))
  .map((m) => ({
    id: m.id,
    name: m.name,
    type: m.type.name,
    category: m.damage_class.name, // physical | special | status
    power: m.power,
    accuracy: m.accuracy, // null = no falla
    pp: m.pp ?? 5,
    priority: m.priority,
  }));
const moveSet = new Set(moves.map((m) => m.id));
await upsert('moves', moves, 'id');
console.log(`Movimientos insertados: ${moves.length}`);

// --- Movimientos por nivel de cada especie, según la última generación en la que la especie tiene alguno
console.log(`Descargando movimientos de ${TOTAL} especies…`);
const ids = Array.from({ length: TOTAL }, (_, i) => i + 1);
const pokemon = await mapLimit(ids, CONCURRENCY, (id) => getJson(`${API}/pokemon/${id}`));

const learned = [];
for (let i = 0; i < ids.length; i++) {
  const entries = [];
  for (const m of pokemon[i].moves) {
    const moveId = idFromUrl(m.move.url);
    if (!moveSet.has(moveId)) continue;
    for (const d of m.version_group_details) {
      if (d.move_learn_method.name !== 'level-up') continue;
      entries.push({ moveId, level: Math.max(d.level_learned_at, 1), vg: idFromUrl(d.version_group.url) });
    }
  }
  if (entries.length === 0) continue;
  const latest = Math.max(...entries.map((e) => e.vg));
  const seen = new Set();
  for (const e of entries) {
    if (e.vg !== latest) continue;
    const key = `${e.moveId}:${e.level}`;
    if (seen.has(key)) continue;
    seen.add(key);
    learned.push({ species_id: ids[i], move_id: e.moveId, learn_level: e.level });
  }
}
await upsert('species_moves', learned, 'species_id,move_id,learn_level');

const withMoves = new Set(learned.map((l) => l.species_id)).size;
console.log(`Listo: ${moves.length} movimientos, ${learned.length} aprendizajes, ${withMoves}/${TOTAL} especies con movimientos.`);
