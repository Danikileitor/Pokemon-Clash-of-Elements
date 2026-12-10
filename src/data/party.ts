import { supabase } from '@/lib/supabase';
import { calcStats, type Ailment, type Stats } from '@/battle/engine';
import { expForLevel, totalExp } from '@/battle/progress';
import { localName } from '@/data/names';
import { useLang } from '@/i18n';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

/** Un miembro del equipo con todo lo necesario para mostrarlo en el menú. */
export interface PartyMemberInfo {
  id: string;
  slot: number;
  speciesId: number;
  /** Lo que se muestra: el mote si lo tiene o el nombre de la especie. */
  name: string;
  speciesName: string;
  nickname: string | null;
  types: string[];
  level: number;
  /** Experiencia total y la necesaria para el nivel actual y el siguiente. */
  exp: number;
  expThis: number;
  expNext: number;
  stats: Stats;
  /** PS actuales guardados. */
  hp: number;
  status: Ailment | null;
  /** Habilidad de la especie (la primera normal) con su descripción; null si aún no se han cargado las habilidades. */
  ability: { name: string; desc: string | null } | null;
  /** Objeto equipado (id del catálogo) o null. */
  heldItem: string | null;
  /** Amistad (0-255). */
  friendship: number;
  /** Orden elegido de sus movimientos (ids), o null = el de por defecto. */
  moveOrder: number[] | null;
  /** El Pokémon inicial: no se puede liberar. */
  isStarter: boolean;
  /** Unido por la historia: no se puede liberar. */
  storyLocked: boolean;
}

interface AbilityRow {
  name: string;
  name_es: string | null;
  name_en: string | null;
  desc_es: string | null;
  desc_en: string | null;
}

/**
 * Habilidad de cada especie: la primera normal (hueco 1, o el 2 si falta). Si las habilidades aún no se han
 * cargado (npm run seed:abilities) o la consulta falla, devuelve un mapa vacío en vez de romper el menú.
 */
async function loadAbilities(speciesIds: number[]): Promise<Map<number, { name: string; desc: string | null }>> {
  const out = new Map<number, { name: string; desc: string | null }>();
  const { data, error } = await client()
    .from('species_abilities')
    .select('species_id, slot, abilities(name, name_es, name_en, desc_es, desc_en)')
    .in('species_id', speciesIds)
    .eq('is_hidden', false)
    .order('slot');
  if (error || !data) return out;
  const lang = useLang.getState().lang;
  for (const row of data as unknown as { species_id: number; abilities: AbilityRow | null }[]) {
    if (out.has(row.species_id) || !row.abilities) continue;
    const a = row.abilities;
    out.set(row.species_id, { name: localName(a), desc: (lang === 'es' ? (a.desc_es ?? a.desc_en) : a.desc_en) ?? null });
  }
  return out;
}

/** Equipa (o quita, con null) el objeto de un miembro del equipo. */
export async function saveHeldItem(id: string, itemId: string | null): Promise<void> {
  const { error } = await client().from('party_members').update({ held_item: itemId }).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Equipo guardado, ordenado por hueco (0-3 activos, 4-7 reserva). */
export async function loadPartyInfo(saveId: string): Promise<PartyMemberInfo[]> {
  const db = client();
  const { data: rows, error } = await db
    .from('party_members')
    .select('id, slot, species_id, level, exp, current_hp, status, nickname, held_item, is_starter, story_locked, move_order, friendship')
    .eq('save_id', saveId)
    .order('slot');
  if (error) throw new Error(error.message);
  if (rows.length === 0) return [];

  const { data: species, error: spError } = await db
    .from('species')
    .select('id, name, name_es, name_en, types, hp, attack, defense, sp_attack, sp_defense, speed')
    .in('id', [...new Set(rows.map((r) => r.species_id))]);
  if (spError) throw new Error(spError.message);
  const byId = new Map(species.map((s) => [s.id, s]));
  const abilities = await loadAbilities([...byId.keys()]);

  return rows.map((r) => {
    const sp = byId.get(r.species_id);
    if (!sp) throw new Error(`Especie ${r.species_id} no encontrada.`);
    return {
      id: r.id,
      slot: r.slot,
      speciesId: r.species_id,
      name: r.nickname ?? localName(sp),
      speciesName: localName(sp),
      nickname: r.nickname,
      types: sp.types,
      level: r.level,
      exp: totalExp(r.level, r.exp),
      expThis: expForLevel(r.level),
      expNext: expForLevel(r.level + 1),
      stats: calcStats(
        { hp: sp.hp, attack: sp.attack, defense: sp.defense, spAttack: sp.sp_attack, spDefense: sp.sp_defense, speed: sp.speed },
        r.level,
      ),
      ability: abilities.get(r.species_id) ?? null,
      heldItem: (r.held_item as string | null) ?? null,
      friendship: r.friendship,
      moveOrder: (r.move_order as number[] | null) ?? null,
      isStarter: r.is_starter,
      storyLocked: r.story_locked,
      status: r.current_hp > 0 ? ((r.status as Ailment | null) ?? null) : null,
      hp: Math.max(0, Math.min(r.current_hp, calcStats({ hp: sp.hp, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 }, r.level).hp)),
    };
  });
}

/** Guarda la vida y el estado alterado de un miembro del equipo. */
export async function saveMemberState(id: string, state: { hp: number; status: Ailment | null }): Promise<void> {
  const { error } = await client()
    .from('party_members')
    .update({ current_hp: state.hp, status: state.hp > 0 ? state.status : null })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

/** Pone o quita el mote de un miembro del equipo (vacío = vuelve al nombre de la especie). */
export async function saveNickname(id: string, nickname: string): Promise<string | null> {
  const clean = cleanNickname(nickname);
  const { error } = await client().from('party_members').update({ nickname: clean }).eq('id', id);
  if (error) throw new Error(error.message);
  return clean;
}

export const NICKNAME_MAX = 16;

/** Mote saneado: sin espacios de más ni caracteres de control, de 1 a 16 letras; null si queda vacío. */
export function cleanNickname(raw: string): string | null {
  // eslint-disable-next-line no-control-regex
  const clean = raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, NICKNAME_MAX).trim();
  return clean || null;
}

/** Intercambia dos miembros de hueco (atómico, en el servidor). */
export async function swapPartySlots(a: string, b: string): Promise<void> {
  const { error } = await client().rpc('swap_party_slots', { a, b });
  if (error) throw new Error(error.message);
}

/** Nombre del protagonista: el mote (o la especie) de tu Pokémon inicial. */
export async function loadHeroName(saveId: string, starterSpeciesId: number): Promise<string | null> {
  const info = await loadPartyInfo(saveId);
  return (info.find((m) => m.speciesId === starterSpeciesId) ?? info[0])?.name ?? null;
}

/** Especie del Pokémon en el primer hueco del equipo (el que se ve andando por el mundo). */
export async function loadLeadSpecies(saveId: string): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('party_members')
    .select('species_id')
    .eq('save_id', saveId)
    .eq('slot', 0)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.species_id as number | undefined) ?? null;
}

/** Libera a un miembro del equipo (su objeto equipado vuelve a la mochila y los huecos se recolocan). */
export async function releaseMember(id: string): Promise<void> {
  const { error } = await client().rpc('release_party_member', { p_member: id });
  if (error) throw new Error(error.message);
}

/** Guarda el orden de los movimientos de un miembro del equipo. */
export async function saveMoveOrder(id: string, order: number[]): Promise<void> {
  const { error } = await client().from('party_members').update({ move_order: order }).eq('id', id);
  if (error) throw new Error(error.message);
}
