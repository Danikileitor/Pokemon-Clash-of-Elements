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

/** Partidas que puede tener un jugador a la vez (el servidor lo comprueba en `create_game`). */
export const MAX_SAVES = 10;

/** Una partida tal como se ve en la lista de «Cargar partida». */
export interface SaveSummary extends SaveData {
  /** Cuándo se abrió por última vez (al continuar o cargarla). */
  lastPlayedAt: string;
  createdAt: string;
  money: number;
  flags: Record<string, boolean>;
  /** El inicial tal como está ahora: su especie actual (puede haber evolucionado), su mote y su nivel. */
  starter: { speciesId: number; nickname: string | null; level: number } | null;
}

async function currentUserId(): Promise<string | null> {
  const { data: sessionData } = await client().auth.getSession();
  return sessionData.session?.user.id ?? null;
}

/**
 * Las partidas del jugador con sesión iniciada, la última jugada primero. Filtra por usuario de forma explícita
 * (además de la seguridad por filas): así nunca se abre una partida ajena, ni siquiera siendo administrador.
 */
export async function loadSaves(): Promise<SaveSummary[]> {
  const db = client();
  const userId = await currentUserId();
  if (!userId) return [];
  const { data, error } = await db
    .from('saves')
    .select('id, starter_species_id, zone_id, money, story_flags, last_played_at, created_at')
    .eq('user_id', userId)
    .order('last_played_at', { ascending: false })
    .limit(MAX_SAVES);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const starters = new Map<string, { speciesId: number; nickname: string | null; level: number }>();
  if (rows.length > 0) {
    const { data: members, error: mErr } = await db
      .from('party_members')
      .select('save_id, species_id, nickname, level')
      .in('save_id', rows.map((r) => r.id))
      .eq('is_starter', true);
    if (mErr) throw new Error(mErr.message);
    for (const m of members ?? []) starters.set(m.save_id, { speciesId: m.species_id, nickname: m.nickname, level: m.level });
  }
  return rows.map((r) => ({
    id: r.id,
    starterSpeciesId: r.starter_species_id,
    zoneId: r.zone_id,
    lastPlayedAt: r.last_played_at,
    createdAt: r.created_at,
    money: r.money,
    flags: (r.story_flags as Record<string, boolean> | null) ?? {},
    starter: starters.get(r.id) ?? null,
  }));
}

/** La última partida jugada (la que abre «Continuar»); null si no hay ninguna. */
export async function loadLatestSave(): Promise<SaveData | null> {
  const db = client();
  const userId = await currentUserId();
  if (!userId) return null;
  const { data, error } = await db
    .from('saves')
    .select('id, starter_species_id, zone_id')
    .eq('user_id', userId)
    .order('last_played_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { id: data.id, starterSpeciesId: data.starter_species_id, zoneId: data.zone_id } : null;
}

/** Marca la partida como jugada ahora (el servidor solo lo hace con las propias). */
export async function openSave(saveId: string): Promise<void> {
  const { error } = await client().rpc('open_save', { p_save: saveId });
  if (error) throw new Error(error.message);
}

/** Borra una partida con todo lo suyo (equipo, mochila, cofres y duelos). El servidor solo borra las propias. */
export async function deleteSave(saveId: string): Promise<void> {
  const { error } = await client().rpc('delete_save', { p_save: saveId });
  if (error) throw new Error(error.message);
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
