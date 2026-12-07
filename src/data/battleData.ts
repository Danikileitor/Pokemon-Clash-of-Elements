import { supabase } from '@/lib/supabase';
import { calcStats, type BattleMove, type Combatant, type Effectiveness } from '@/battle/engine';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

/** «thunder-shock» → «Thunder shock». Los nombres de la base de datos son identificadores en inglés. */
export const prettyName = (slug: string) => {
  const s = slug.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// ---------- Tabla de tipos ----------

let chartPromise: Promise<Effectiveness> | null = null;

/** Multiplicadores de tipo (se descargan una vez y se guardan). */
export function loadTypeChart(): Promise<Effectiveness> {
  chartPromise ??= (async () => {
    const { data, error } = await client().from('type_effectiveness').select('attacking, defending, multiplier');
    if (error) throw new Error(error.message);
    const table = new Map<string, number>();
    for (const r of data) table.set(`${r.attacking}>${r.defending}`, Number(r.multiplier));
    return (attacking: string, defending: string) => table.get(`${attacking}>${defending}`) ?? 1;
  })().catch((e) => {
    chartPromise = null; // permitir reintentar
    throw e;
  });
  return chartPromise;
}

// ---------- Pokémon de combate ----------

export interface CombatantSpec {
  speciesId: number;
  level: number;
}

interface MoveRow {
  id: number;
  name: string;
  type: string;
  category: 'physical' | 'special' | 'status';
  power: number | null;
  accuracy: number | null;
  pp: number;
  priority: number;
}

/** Hasta 4 movimientos: los últimos que habría aprendido a ese nivel, con al menos uno ofensivo si lo tiene. */
function pickMoves(learned: { level: number; move: MoveRow }[], level: number): BattleMove[] {
  const known = learned.filter((l) => l.level <= level).sort((a, b) => b.level - a.level);
  const unique: MoveRow[] = [];
  for (const { move } of known) if (!unique.some((m) => m.id === move.id)) unique.push(move);

  let chosen = unique.slice(0, 4);
  if (!chosen.some((m) => m.power)) {
    const damaging = unique.find((m) => m.power) ?? learned.map((l) => l.move).find((m) => m.power);
    if (damaging) chosen = [...chosen.slice(0, 3), damaging];
  }
  if (chosen.length === 0 && learned[0]) chosen = [learned[0].move];
  return chosen.map((m) => ({
    id: m.id,
    name: prettyName(m.name),
    type: m.type,
    category: m.category,
    power: m.power,
    accuracy: m.accuracy,
    pp: m.pp,
    maxPp: m.pp,
    priority: m.priority,
  }));
}

/** Construye los combatientes (con estadísticas y movimientos) a partir de especie y nivel. */
export async function loadCombatants(specs: CombatantSpec[]): Promise<Combatant[]> {
  if (specs.length === 0) return [];
  const ids = [...new Set(specs.map((s) => s.speciesId))];
  const db = client();

  const [speciesRes, movesRes] = await Promise.all([
    db.from('species').select('id, name, types, hp, attack, defense, sp_attack, sp_defense, speed').in('id', ids),
    db
      .from('species_moves')
      .select('species_id, learn_level, moves(id, name, type, category, power, accuracy, pp, priority)')
      .in('species_id', ids)
      .limit(5000),
  ]);
  if (speciesRes.error) throw new Error(speciesRes.error.message);
  if (movesRes.error) throw new Error(movesRes.error.message);

  const bySpecies = new Map(speciesRes.data.map((s) => [s.id, s]));
  const learnsets = new Map<number, { level: number; move: MoveRow }[]>();
  for (const row of movesRes.data) {
    const move = row.moves as unknown as MoveRow | null;
    if (!move) continue;
    const list = learnsets.get(row.species_id) ?? [];
    list.push({ level: row.learn_level, move });
    learnsets.set(row.species_id, list);
  }

  return specs.map(({ speciesId, level }) => {
    const sp = bySpecies.get(speciesId);
    if (!sp) throw new Error(`Especie ${speciesId} no encontrada.`);
    const stats = calcStats(
      { hp: sp.hp, attack: sp.attack, defense: sp.defense, spAttack: sp.sp_attack, spDefense: sp.sp_defense, speed: sp.speed },
      level,
    );
    return {
      speciesId,
      name: prettyName(sp.name),
      types: sp.types,
      level,
      stats,
      hp: stats.hp,
      moves: pickMoves(learnsets.get(speciesId) ?? [], level),
    };
  });
}

/** Equipo guardado del jugador, ordenado por hueco (0-3 activos, 4-7 reserva). Siempre con la vida llena por ahora. */
export async function loadPlayerParty(saveId: string): Promise<Combatant[]> {
  const { data, error } = await client()
    .from('party_members')
    .select('slot, species_id, level')
    .eq('save_id', saveId)
    .order('slot');
  if (error) throw new Error(error.message);
  return loadCombatants(data.map((m) => ({ speciesId: m.species_id, level: m.level })));
}

// ---------- Encuentros salvajes ----------

let wildPool: Promise<number[]> | null = null;

/** Especies que pueden aparecer salvajes en el prado: formas básicas de las tres primeras generaciones, sin legendarios. */
function loadWildPool(): Promise<number[]> {
  wildPool ??= (async () => {
    const { data, error } = await client()
      .from('species')
      .select('id')
      .eq('evolution_stage', 1)
      .lte('id', 386)
      .eq('is_legendary', false)
      .eq('is_mythical', false)
      .limit(500);
    if (error) throw new Error(error.message);
    return data.map((r) => r.id);
  })().catch((e) => {
    wildPool = null;
    throw e;
  });
  return wildPool;
}

/** De 1 a 3 Pokémon salvajes de nivel 3-6. */
export async function rollWildEncounter(): Promise<Combatant[]> {
  const pool = await loadWildPool();
  const roll = Math.random();
  const count = roll < 0.55 ? 1 : roll < 0.9 ? 2 : 3;
  const specs = Array.from({ length: count }, () => ({
    speciesId: pool[Math.floor(Math.random() * pool.length)],
    level: 3 + Math.floor(Math.random() * 4),
  }));
  return loadCombatants(specs);
}
