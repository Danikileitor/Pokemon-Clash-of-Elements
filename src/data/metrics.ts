/** Latido del tiempo de juego: el servidor acredita como mucho el tiempo real transcurrido. */
import { supabase } from '@/lib/supabase';

export async function trackPlay(seconds: number): Promise<number> {
  if (!supabase) return 0;
  const { data, error } = await supabase.rpc('track_play', { p_seconds: Math.max(0, Math.floor(seconds)) });
  if (error) throw new Error(error.message);
  return (data as number | null) ?? 0;
}
