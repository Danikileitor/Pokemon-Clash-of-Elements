import { GUARDIAN_SPECIES, type GuardianId } from '@/battle/aidDefs';
import { loadPartyInfo } from '@/data/party';
import { recruitGuardianOnServer } from '@/data/guardians';
import { playScript } from '@/game/dialogue';
import { useGame } from '@/game/store';
import { useStory } from '@/game/story';
import { say, L } from '@/story/types';
import { TRUST } from '@/story/trust';

const MAX_TEAM = 8;
let busy = false;

/** El Guardián que ha superado su prueba pide unirse: con hueco entra directo; con el equipo lleno se abre el popup. */
export async function startGuardianRecruit(g: GuardianId): Promise<void> {
  const saveId = useGame.getState().saveId;
  if (!saveId || busy) return;
  busy = true;
  try {
    const team = await loadPartyInfo(saveId);
    if (team.length >= MAX_TEAM) {
      useGame.getState().setGuardianPick(g);
      return;
    }
    await finishGuardianRecruit(g);
  } catch (e) {
    console.error('[Guardianes] No se pudo reclutar:', e);
    await playScript([say('narrator', L('No se ha podido completar la unión. Inténtalo de nuevo.', 'The bond could not be completed. Try again.'))]);
  } finally {
    busy = false;
  }
}

/** Recluta al Guardián (liberando a `releaseId` si el equipo estaba lleno) y lo cuenta con un diálogo. */
export async function finishGuardianRecruit(g: GuardianId, releaseId?: string): Promise<void> {
  const saveId = useGame.getState().saveId;
  if (!saveId) return;
  await recruitGuardianOnServer(saveId, g, releaseId);
  const flags = { ...useStory.getState().flags, [`recruited_${g}`]: true };
  useStory.getState().setAll(flags);
  const t = TRUST[g];
  await playScript([...t.joined, say('narrator', t.joinedText)]);
}

/** El popup se ha cerrado sin dejar hueco: el Guardián espera. */
export async function postponeGuardianRecruit(g: GuardianId): Promise<void> {
  useGame.getState().setGuardianPick(null);
  await playScript(TRUST[g].later);
}

export const guardianSpecies = (g: GuardianId): number => GUARDIAN_SPECIES[g];
