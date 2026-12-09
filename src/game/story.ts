import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

/** Banderas de la historia de la partida actual (se guardan en `saves.story_flags`). */
interface StoryState {
  flags: Record<string, boolean>;
  setAll: (flags: Record<string, boolean>) => void;
}

export const useStory = create<StoryState>((set) => ({ flags: {}, setAll: (flags) => set({ flags }) }));

export const hasFlag = (flag: string): boolean => !!useStory.getState().flags[flag];

/** Carga las banderas de una partida. */
export async function loadStory(saveId: string): Promise<void> {
  useStory.getState().setAll({});
  if (!supabase) return;
  const { data, error } = await supabase.from('saves').select('story_flags').eq('id', saveId).single();
  if (error) throw new Error(error.message);
  useStory.getState().setAll((data.story_flags as Record<string, boolean> | null) ?? {});
}

/** Marca una bandera y la guarda (si falla, se queda en memoria y se reintenta con la siguiente). */
export function setFlag(saveId: string | null, flag: string): void {
  const flags = { ...useStory.getState().flags, [flag]: true };
  useStory.getState().setAll(flags);
  if (!saveId || !supabase) return;
  void supabase
    .from('saves')
    .update({ story_flags: flags })
    .eq('id', saveId)
    .then(({ error }) => {
      if (error) console.error('[Historia] No se pudo guardar el progreso:', error.message);
    });
}
