/** Cofres del mundo: el servidor decide qué da cada uno y que se abran una sola vez (función `open_chest`). */
import { supabase } from '@/lib/supabase';

export interface ChestItem {
  item: string;
  qty: number;
}

/** Cofres que esta partida ya ha abierto. */
export async function loadOpenedChests(saveId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('save_chests').select('chest_id').eq('save_id', saveId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => r.chest_id as string);
}

/** Abre un cofre: lo que da va a la mochila. Falla si ya está abierto, si no está en esta zona o si no existe. */
export async function openChest(saveId: string, chestId: string): Promise<ChestItem[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.rpc('open_chest', { p_save: saveId, p_chest: chestId });
  if (error) throw new Error(error.message);
  if (!Array.isArray(data)) throw new Error('Respuesta de cofre no válida.');
  return (data as ChestItem[]).map((i) => ({ item: i.item, qty: i.qty }));
}
