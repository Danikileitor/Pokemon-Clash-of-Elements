import { supabase } from '@/lib/supabase';
import { calcStats, type Stats } from '@/battle/engine';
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
  name: string;
  types: string[];
  level: number;
  /** Experiencia total y la necesaria para el nivel actual y el siguiente. */
  exp: number;
  expThis: number;
  expNext: number;
  stats: Stats;
  /** PS actuales guardados. */
  hp: number;
}

/** Equipo guardado, ordenado por hueco (0-3 activos, 4-7 reserva). */
export async function loadPartyInfo(saveId: string): Promise<PartyMemberInfo[]> {
  const db = client();
  const { data: rows, error } = await db
    .from('party_members')
    .select('id, slot, species_id, level, exp, current_hp')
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
      name: localName(sp),
      types: sp.types,
      level: r.level,
      exp: totalExp(r.level, r.exp),
      expThis: expForLevel(r.level),
      expNext: expForLevel(r.level + 1),
      stats: calcStats(
        { hp: sp.hp, attack: sp.attack, defense: sp.defense, spAttack: sp.sp_attack, spDefense: sp.sp_defense, speed: sp.speed },
        r.level,
      ),
      hp: Math.max(0, Math.min(r.current_hp, calcStats({ hp: sp.hp, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 }, r.level).hp)),
    };
  });
}

/** Guarda los PS actuales de un miembro del equipo. */
export async function saveMemberHp(id: string, hp: number): Promise<void> {
  const { error } = await client().from('party_members').update({ current_hp: hp }).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Intercambia dos miembros de hueco (atómico, en el servidor). */
export async function swapPartySlots(a: string, b: string): Promise<void> {
  const { error } = await client().rpc('swap_party_slots', { a, b });
  if (error) throw new Error(error.message);
}
