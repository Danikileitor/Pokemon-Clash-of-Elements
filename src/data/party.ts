import { supabase } from '@/lib/supabase';
import { calcStats, type Ailment, type Stats } from '@/battle/engine';
import { expForLevel, totalExp } from '@/battle/progress';
import { localName } from '@/data/names';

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
}

/** Equipo guardado, ordenado por hueco (0-3 activos, 4-7 reserva). */
export async function loadPartyInfo(saveId: string): Promise<PartyMemberInfo[]> {
  const db = client();
  const { data: rows, error } = await db
    .from('party_members')
    .select('id, slot, species_id, level, exp, current_hp, status, nickname')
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
