import { getSetting } from '@/game/settings';
import { supabase } from '@/lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { localName, type NameSet } from '@/data/names';
import { autoEvolutions, itemEvolutions, type EvolutionRow } from '@/battle/evolution';
import { STARTER_KIT } from '@/battle/items';
import { applyMoveOrder } from '@/battle/moveOrder';
import type { DropRow } from '@/battle/loot';
import {
  calcStats,
  newVolatile,
  type BattleMove,
  type Combatant,
  type Effectiveness,
  type MoveEffects,
  type Ailment,
  type MoveTarget,
  type StageStat,
} from '@/battle/engine';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}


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
  name_es: string | null;
  name_en: string | null;
  type: string;
  category: 'physical' | 'special' | 'status';
  power: number | null;
  accuracy: number | null;
  pp: number;
  priority: number;
  ailment: string | null;
  ailment_chance: number | null;
  flinch_chance: number | null;
  stat_chance: number | null;
  stat_changes: { stat: string; change: number }[] | null;
  effect_category: string | null;
  target: string | null;
  drain: number | null;
  healing: number | null;
  crit_rate: number | null;
  min_hits: number | null;
  max_hits: number | null;
}

const MOVE_COLUMNS =
  'id, name, name_es, name_en, type, category, power, accuracy, pp, priority, ailment, ailment_chance, flinch_chance, stat_chance, stat_changes, effect_category, target, drain, healing, crit_rate, min_hits, max_hits';

const STAT_NAMES: Record<string, StageStat> = {
  attack: 'attack',
  defense: 'defense',
  'special-attack': 'spAttack',
  'special-defense': 'spDefense',
  speed: 'speed',
  accuracy: 'accuracy',
  evasion: 'evasion',
};

function mapTarget(t: string | null): MoveTarget {
  switch (t) {
    case 'user':
    case 'user-or-ally':
    case 'users-field':
      return 'user';
    case 'all-opponents':
    case 'all-other-pokemon':
    case 'all-pokemon':
      return 'all-opponents';
    case 'random-opponent':
      return 'random-opponent';
    default:
      return 'selected';
  }
}

/** Convierte las columnas de efectos de un movimiento en lo que entiende el motor. */
function toEffects(m: MoveRow): MoveEffects {
  const target = mapTarget(m.target);
  const cat = m.effect_category ?? '';
  const statChanges = (m.stat_changes ?? []).flatMap((c) => {
    const stat = STAT_NAMES[c.stat];
    return stat && c.change ? [{ stat, change: c.change }] : [];
  });
  return {
    target,
    ailment: m.ailment && m.ailment !== 'none' ? m.ailment : null,
    ailmentChance: m.ailment_chance ?? 0,
    flinchChance: m.flinch_chance ?? 0,
    statChanges,
    statChance: m.stat_chance ?? 0,
    statTarget: cat === 'damage+raise' ? 'user' : cat === 'damage+lower' ? 'target' : target === 'user' ? 'user' : 'target',
    drain: m.drain ?? 0,
    healing: m.healing ?? 0,
    critRate: m.crit_rate ?? 0,
    minHits: m.min_hits,
    maxHits: m.max_hits,
  };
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
    name: localName(m),
    type: m.type,
    category: m.category,
    power: m.power,
    accuracy: m.accuracy,
    pp: m.pp,
    maxPp: m.pp,
    priority: m.priority,
    effects: toEffects(m),
  }));
}

/** Construye los combatientes (con estadísticas y movimientos) a partir de especie y nivel. */
export async function loadCombatants(specs: CombatantSpec[]): Promise<Combatant[]> {
  if (specs.length === 0) return [];
  const ids = [...new Set(specs.map((s) => s.speciesId))];
  const db = client();

  // Una consulta por especie: cada una cabe de sobra en el límite de 1000 filas de la API
  const [speciesRes, ...movesRes] = await Promise.all([
    db.from('species').select('id, name, name_es, name_en, types, hp, attack, defense, sp_attack, sp_defense, speed').in('id', ids),
    ...ids.map((id) => db.from('species_moves').select(`species_id, learn_level, moves(${MOVE_COLUMNS})`).eq('species_id', id)),
  ]);
  if (speciesRes.error) throw new Error(speciesRes.error.message);
  for (const r of movesRes) if (r.error) throw new Error(r.error.message);

  const bySpecies = new Map(speciesRes.data.map((s) => [s.id, s]));
  const learnsets = new Map<number, { level: number; move: MoveRow }[]>();
  for (const row of movesRes.flatMap((r) => r.data ?? [])) {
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
      ...newVolatile(),
      speciesId,
      name: localName(sp),
      types: sp.types,
      level,
      stats,
      hp: stats.hp,
      moves: pickMoves(learnsets.get(speciesId) ?? [], level),
    };
  });
}

/** Los movimientos de un miembro del equipo (los que usa en combate), en el orden elegido por el jugador. */
export async function loadMemberMoves(speciesId: number, level: number, order: number[] | null): Promise<BattleMove[]> {
  const [c] = await loadCombatants([{ speciesId, level }]);
  return applyMoveOrder(c.moves, order);
}

/** Un Pokémon del equipo tal y como está guardado. */
export interface PartyRow {
  id: string;
  slot: number;
  speciesId: number;
  level: number;
  exp: number;
  /** PS actuales guardados. */
  hp: number;
  status: Ailment | null;
  nickname: string | null;
  /** Objeto equipado. */
  heldItem: string | null;
  /** Amistad (0-255). */
  friendship: number;
}

/**
 * Equipo guardado del jugador por orden de hueco (0-3 activos, 4-7 reserva). `combatants[i]` y `rows[i]`
 * son el mismo Pokémon. La vida se guarda entre combates (`current_hp`).
 */
export async function loadPlayerParty(saveId: string): Promise<{ combatants: Combatant[]; rows: PartyRow[] }> {
  const { data, error } = await client()
    .from('party_members')
    .select('id, slot, species_id, level, exp, current_hp, status, nickname, held_item, move_order, friendship')
    .eq('save_id', saveId)
    .order('slot');
  if (error) throw new Error(error.message);
  const rows = data.map((m) => ({ id: m.id, slot: m.slot, speciesId: m.species_id, level: m.level, exp: m.exp, hp: m.current_hp, status: (m.status as Ailment | null) ?? null, nickname: m.nickname, heldItem: m.held_item as string | null, friendship: m.friendship }));
  const combatants = await loadCombatants(rows.map((r) => ({ speciesId: r.speciesId, level: r.level })));
  // La vida guardada nunca pasa del máximo (por ejemplo, si el nivel cambió)
  combatants.forEach((c, i) => {
    c.hp = Math.max(0, Math.min(c.stats.hp, rows[i].hp));
    rows[i].hp = c.hp;
    if (rows[i].nickname) c.name = rows[i].nickname!;
    c.heldItem = rows[i].heldItem;
    c.moves = applyMoveOrder(c.moves, data[i].move_order); // el orden elegido en el menú de equipo
    // Los caídos no arrastran estados; quien se durmió sigue dormido unos turnos más
    c.status = c.hp > 0 ? rows[i].status : null;
    if (c.status === 'sleep') c.sleepTurns = 2;
  });
  return { combatants, rows };
}

/** Guarda nivel, experiencia y vida de varios miembros del equipo. */
export async function savePartyProgress(rows: Pick<PartyRow, 'id' | 'level' | 'exp' | 'hp' | 'status' | 'heldItem' | 'friendship'>[]): Promise<void> {
  const db = client();
  const results = await Promise.all(
    rows.map((r) => db.from('party_members').update({ level: r.level, exp: r.exp, current_hp: r.hp, status: r.hp > 0 ? r.status : null, held_item: r.heldItem, friendship: r.friendship }).eq('id', r.id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
}

/** Añade un Pokémon al primer hueco libre del equipo (0-3 activos, luego 4-7 reserva). */
export async function recruitToParty(saveId: string, current: PartyRow[], speciesId: number, level: number, db: SupabaseClient = client()): Promise<PartyRow> {
  const taken = new Set(current.map((r) => r.slot));
  const slot = [0, 1, 2, 3, 4, 5, 6, 7].find((n) => !taken.has(n));
  if (slot === undefined) throw new Error('El equipo está completo.');
  const combatant = (await loadCombatants([{ speciesId, level }]))[0];
  const exp = level ** 3;
  const { data, error } = await db
    .from('party_members')
    .insert({ save_id: saveId, slot, species_id: speciesId, level, exp, current_hp: combatant.stats.hp })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return { id: data.id, slot, speciesId, level, exp, hp: combatant.stats.hp, status: null, nickname: null, heldItem: null, friendship: getSetting('friendship.start') };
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

/**
 * Cura a todo el equipo: PS al máximo y sin estados (también a los debilitados).
 * Devuelve cuántos Pokémon necesitaban cuidados.
 */
export async function healParty(saveId: string): Promise<number> {
  const db = client();
  const { data, error } = await db.from('party_members').select('id, species_id, level, current_hp, status').eq('save_id', saveId);
  if (error) throw new Error(error.message);
  const healed = await Promise.all(
    data.map(async (m) => {
      const max = await maxHpAt(m.species_id, m.level);
      // current_hp nulo = PS al máximo
      if ((m.current_hp === null || m.current_hp >= max) && !m.status) return 0;
      const { error: e } = await db.from('party_members').update({ current_hp: max, status: null }).eq('id', m.id);
      if (e) throw new Error(e.message);
      return 1;
    }),
  );
  return healed.reduce<number>((a, b) => a + b, 0);
}

/** De 1 a 3 Pokémon salvajes, con el nivel de la zona (por defecto 3-6). */
export async function rollWildEncounter(levels: { min: number; max: number } = { min: 3, max: 6 }): Promise<Combatant[]> {
  const pool = await loadWildPool();
  const roll = Math.random();
  const count = roll < 0.55 ? 1 : roll < 0.9 ? 2 : 3;
  const specs = Array.from({ length: count }, () => ({
    speciesId: pool[Math.floor(Math.random() * pool.length)],
    level: levels.min + Math.floor(Math.random() * (levels.max - levels.min + 1)),
  }));
  return loadCombatants(specs);
}

/** PS máximos de una especie a cierto nivel (para sumar la diferencia al subir de nivel). */
export async function maxHpAt(speciesId: number, level: number): Promise<number> {
  const { data, error } = await client().from('species').select('hp').eq('id', speciesId).single();
  if (error) throw new Error(error.message);
  return calcStats({ hp: data.hp, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 }, level).hp;
}

// ---------- Evoluciones ----------

export interface EvolutionOption {
  id: number;
  name: string;
}

async function loadEvolutionRows(speciesId: number): Promise<(EvolutionRow & NameSet)[]> {
  const { data, error } = await client()
    .from('species')
    .select('id, name, name_es, name_en, evolution_level, evolution_method, evolution_item')
    .eq('evolves_from', speciesId)
    .order('id');
  if (error) throw new Error(error.message);
  return data as (EvolutionRow & NameSet)[];
}

const toOptions = (rows: (EvolutionRow & NameSet)[]): EvolutionOption[] => rows.map((r) => ({ id: r.id, name: localName(r) }));

/**
 * En qué evoluciona sola una especie al subir de nivel: por nivel (`evolution_level`) o por amistad.
 * Los datos se cargan con `npm run seed:evolutions`; sin ellos nada evoluciona.
 */
export async function loadEvolutionOptions(speciesId: number, level: number, friendship: number): Promise<EvolutionOption[]> {
  return toOptions(autoEvolutions(await loadEvolutionRows(speciesId), level, friendship));
}

/** En qué evoluciona una especie al usar una piedra evolutiva (o el Cable Enlace, para las de intercambio). */
export async function loadItemEvolutionOptions(speciesId: number, itemId: string): Promise<EvolutionOption[]> {
  return toOptions(itemEvolutions(await loadEvolutionRows(speciesId), itemId));
}

/**
 * Evoluciona a un miembro del equipo: cambia su especie (mote, nivel y experiencia se conservan). Sus PS
 * máximos suben y la diferencia se suma a los actuales. Devuelve los PS nuevos.
 */
export async function evolveMember(row: PartyRow, toSpeciesId: number): Promise<number> {
  const [oldMax, newMax] = await Promise.all([maxHpAt(row.speciesId, row.level), maxHpAt(toSpeciesId, row.level)]);
  const hp = row.hp > 0 ? Math.min(newMax, row.hp + Math.max(0, newMax - oldMax)) : 0;
  const { error } = await client().from('party_members').update({ species_id: toSpeciesId, current_hp: hp }).eq('id', row.id);
  if (error) throw new Error(error.message);
  return hp;
}

// ---------- Mochila ----------

export type Bag = Record<string, number>;

/** Cantidades de cada objeto. Si la partida aún no tiene mochila se le da el kit inicial. */
export async function loadBag(saveId: string): Promise<Bag> {
  const db = client();
  const { data, error } = await db.from('save_items').select('item_id, quantity').eq('save_id', saveId);
  if (error) throw new Error(error.message);
  if (data.length === 0) {
    const rows = Object.entries(STARTER_KIT).map(([item_id, quantity]) => ({ save_id: saveId, item_id, quantity }));
    const ins = await db.from('save_items').insert(rows);
    if (ins.error) throw new Error(ins.error.message);
    return { ...STARTER_KIT };
  }
  return Object.fromEntries(data.map((r) => [r.item_id, r.quantity]));
}

/** Guarda la cantidad que queda de un objeto. */
export async function saveItemQuantity(saveId: string, itemId: string, quantity: number): Promise<void> {
  const { error } = await client()
    .from('save_items')
    .upsert({ save_id: saveId, item_id: itemId, quantity }, { onConflict: 'save_id,item_id' });
  if (error) throw new Error(error.message);
}

// ---------- Botín ----------

/** Tablas de botín de varias especies. */
export async function loadDropTables(speciesIds: number[]): Promise<DropRow[]> {
  const ids = [...new Set(speciesIds)];
  if (ids.length === 0) return [];
  const { data, error } = await client()
    .from('drop_tables')
    .select('species_id, item_id, chance, min_qty, max_qty')
    .in('species_id', ids);
  if (error) throw new Error(error.message);
  return data.map((r) => ({ speciesId: r.species_id, itemId: r.item_id, chance: Number(r.chance), minQty: r.min_qty, maxQty: r.max_qty }));
}

/** Suma objetos a la mochila (en Supabase) y devuelve las cantidades resultantes. */
export async function addToBag(saveId: string, current: Bag, loot: Record<string, number>): Promise<Bag> {
  const next: Bag = { ...current };
  const entries = Object.entries(loot);
  await Promise.all(entries.map(([id, qty]) => saveItemQuantity(saveId, id, (next[id] = (current[id] ?? 0) + qty))));
  return next;
}
