import { useGame } from '@/game/store';
import { t } from '@/i18n';
import { rollWildEncounter } from '@/data/battleData';
import { ZONES } from '@/world/zones';
import { wildLevels } from '@/game/settings';

let loading = false;

/** Lanza un combate salvaje: carga los rivales y cambia a la pantalla de combate. */
export async function triggerWildEncounter(): Promise<void> {
  if (loading) return;
  loading = true;
  try {
    const enemies = await rollWildEncounter(wildLevels(useGame.getState().zoneId, ZONES[useGame.getState().zoneId].wildLevels));
    useGame.getState().startBattle(enemies);
  } catch (e) {
    useGame.getState().setNotice(t('err.encounter', { error: e instanceof Error ? e.message : String(e) }));
  } finally {
    loading = false;
  }
}

export const encounterLoading = () => loading;
