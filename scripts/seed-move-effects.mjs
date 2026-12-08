// Carga los efectos secundarios de los movimientos (estados, cambios de estadísticas, drenaje, curación,
// golpes múltiples, objetivo…) desde PokéAPI. Requiere haber cargado antes los movimientos (seed-moves.mjs).
// Uso (desde tu ordenador, con acceso a internet):
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/seed-move-effects.mjs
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

/** Lee todas las filas de una tabla por páginas (el servidor corta cada respuesta a 1000 filas). */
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
console.log(`Descargando efectos de ${moves.length} movimientos…`);

const ailments = new Map();
let done = 0;
await mapLimit(moves, CONCURRENCY, async ({ id }) => {
  const m = await getJson(`${API}/move/${id}`);
  const meta = m.meta ?? {};
  const ailment = meta.ailment?.name ?? 'none';
  ailments.set(ailment, (ailments.get(ailment) ?? 0) + 1);

  const row = {
    ailment,
    ailment_chance: meta.ailment_chance ?? 0,
    flinch_chance: meta.flinch_chance ?? 0,
    stat_chance: meta.stat_chance ?? 0,
    stat_changes: (m.stat_changes ?? []).map((s) => ({ stat: s.stat.name, change: s.change })),
    effect_category: meta.category?.name ?? null,
    target: m.target?.name ?? null,
    drain: meta.drain ?? 0,
    healing: meta.healing ?? 0,
    crit_rate: meta.crit_rate ?? 0,
    min_hits: meta.min_hits ?? null,
    max_hits: meta.max_hits ?? null,
  };
  const { error } = await supabase.from('moves').update(row).eq('id', id);
  if (error) {
    console.error('moves', id, error);
    process.exit(1);
  }
  if (++done % 200 === 0) console.log(`  ${done}/${moves.length}`);
});

console.log(`Listo: ${moves.length} movimientos actualizados.`);
console.log('Estados encontrados:', Object.fromEntries([...ailments].sort((a, b) => b[1] - a[1])));
