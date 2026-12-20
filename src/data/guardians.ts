import type { GuardianId } from '@/battle/aidDefs';
import { supabase } from '@/lib/supabase';

/** Pide al servidor que un Guardián se una al equipo (nivel 50, de la historia). Con el equipo lleno hay que indicar a quién liberar. */
export async function recruitGuardianOnServer(saveId: string, guardian: GuardianId, releaseId?: string): Promise<{ id: string; slot: number }> {
  if (!supabase) throw new Error('Sin conexión con el servidor');
  const { data, error } = await supabase.rpc('recruit_guardian', { p_save: saveId, p_guardian: guardian, p_release: releaseId ?? null });
  if (error) throw new Error(error.message);
  return data as { id: string; slot: number };
}
