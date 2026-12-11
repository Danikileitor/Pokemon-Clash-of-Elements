import { supabase } from '@/lib/supabase';
import type { StarterCandidate } from '@/data/types';

export interface SaveData {
  id: string;
  starterSpeciesId: number | null;
  /** Zona en la que se dejó la partida. */
  zoneId: string;
}

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

/**
 * Última partida del jugador con sesión iniciada. Filtra por usuario de forma explícita (además de la seguridad por
 * filas): así nunca se abre una partida ajena, ni siquiera siendo administrador.
 */
export async function loadLatestSave(): Promise<SaveData | null> {
  const db = client();
  const { data: sessionData } = await db.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return null;
  const { data, error } = await db
    .from('saves')
    .select('id, starter_species_id, zone_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { id: data.id, starterSpeciesId: data.starter_species_id, zoneId: data.zone_id } : null;
}

/** PS aproximados de un Pokémon de nivel 5 a partir de su PS base. */
const startingHp = (baseHp: number) => Math.floor(baseHp / 10) + 15;

/** Crea la partida y mete al Pokémon inicial en la primera casilla del equipo activo. */
export async function createNewGame(starter: StarterCandidate, playerName: string): Promise<SaveData> {
  const db = client();

  const { data: save, error } = await db
    .from('saves')
    .insert({ player_name: playerName, starter_species_id: starter.id })
    .select('id')
    .single();
  if (error) throw new Error(error.message);

  const { error: memberError } = await db.from('party_members').insert({
    save_id: save.id,
    slot: 0,
    species_id: starter.id,
    level: 5,
    exp: 0,
    current_hp: startingHp(starter.stats.hp),
    is_starter: true, // el inicial nunca se puede liberar (ni al evolucionar: sigue siendo el mismo miembro)
  });
  if (memberError) {
    await db.from('saves').delete().eq('id', save.id); // no dejar una partida sin Pokémon
    throw new Error(memberError.message);
  }

  return { id: save.id, starterSpeciesId: starter.id, zoneId: 'meadow' };
}

/** Guarda la zona del mapa en la que está el jugador. */
export async function saveZone(saveId: string, zoneId: string): Promise<void> {
  const { error } = await client().from('saves').update({ zone_id: zoneId }).eq('id', saveId);
  if (error) throw new Error(error.message);
}

/** Esquirlas (la moneda) de una partida. */
export async function loadMoney(saveId: string): Promise<number> {
  const { data, error } = await client().from('saves').select('money').eq('id', saveId).single();
  if (error) throw new Error(error.message);
  return data.money;
}

/** Guarda las esquirlas de una partida. */
export async function saveMoney(saveId: string, money: number): Promise<void> {
  const { error } = await client().from('saves').update({ money }).eq('id', saveId);
  if (error) throw new Error(error.message);
}
