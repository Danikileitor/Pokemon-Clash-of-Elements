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

/** Crea la partida en el servidor: valida el inicial, usa el nombre del perfil y mete al inicial en el primer hueco del equipo. */
export async function createNewGame(starter: StarterCandidate): Promise<SaveData> {
  const { data, error } = await client().rpc('create_game', { p_starter: starter.id });
  if (error) throw new Error(error.message);
  const row = data as { id: string; zone_id: string };
  return { id: row.id, starterSpeciesId: starter.id, zoneId: row.zone_id };
}

/** Guarda la zona del mapa en la que está el jugador (el servidor comprueba que ya pueda ir). */
export async function saveZone(saveId: string, zoneId: string): Promise<void> {
  const { error } = await client().rpc('set_zone', { p_save: saveId, p_zone: zoneId });
  if (error) throw new Error(error.message);
}

/** Esquirlas (la moneda) de una partida. */
export async function loadMoney(saveId: string): Promise<number> {
  const { data, error } = await client().from('saves').select('money').eq('id', saveId).single();
  if (error) throw new Error(error.message);
  return data.money;
}
