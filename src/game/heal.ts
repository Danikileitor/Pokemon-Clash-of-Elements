import { healPartyOnServer } from '@/data/itemsServer';
import { playScript } from '@/game/dialogue';
import { sfx } from '@/game/sfx';
import { useGame } from '@/game/store';
import type { Script } from '@/story/types';

/** Lo que dice un curandero según cómo vaya la curación. */
export interface HealScripts {
  healed: Script;
  fine: Script;
  failed: Script;
}

let healing = false;

/** Cura a todo el equipo en un lugar de curación y lo cuenta con un diálogo. */
export async function healTeam(scripts: HealScripts): Promise<void> {
  const saveId = useGame.getState().saveId;
  if (!saveId || healing) return;
  healing = true;
  try {
    const changed = await healPartyOnServer(saveId);
    if (changed > 0) sfx.cue('heal');
    await playScript(changed > 0 ? scripts.healed : scripts.fine);
  } catch (e) {
    console.error('[Curación] No se pudo curar al equipo:', e);
    await playScript(scripts.failed);
  } finally {
    healing = false;
  }
}
