import { healParty } from '@/data/battleData';
import { playScript } from '@/game/dialogue';
import { sfx } from '@/game/sfx';
import { useGame } from '@/game/store';
import { SAVIA_FAILED, SAVIA_FINE, SAVIA_HEALED } from '@/story/chapter1';

let healing = false;

/** Cura a todo el equipo en un lugar de curación y lo cuenta con un diálogo. */
export async function healTeam(): Promise<void> {
  const saveId = useGame.getState().saveId;
  if (!saveId || healing) return;
  healing = true;
  try {
    const changed = await healParty(saveId);
    if (changed > 0) sfx.cue('heal');
    await playScript(changed > 0 ? SAVIA_HEALED : SAVIA_FINE);
  } catch (e) {
    console.error('[Curación] No se pudo curar al equipo:', e);
    await playScript(SAVIA_FAILED);
  } finally {
    healing = false;
  }
}
