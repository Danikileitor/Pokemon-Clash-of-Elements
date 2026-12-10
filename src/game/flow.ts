import { useGame } from '@/game/store';
import { loadLatestSave, loadMoney } from '@/data/saves';
import { loadHeroName } from '@/data/party';
import { loadStory } from '@/game/story';
import { t } from '@/i18n';

/**
 * Entrada al juego con la sesión ya iniciada:
 * si hay una partida guardada se continúa; si no, empieza el cuestionario del inicial.
 * Si no se puede consultar la partida guardada, no se avanza (evita crear una partida duplicada).
 */
export async function enterGame() {
  const game = useGame.getState();
  game.setNotice(null);
  try {
    const save = await loadLatestSave();
    if (save?.starterSpeciesId) {
      game.setSaveId(save.id);
      game.setStarter(save.starterSpeciesId);
      game.setHeroName(await loadHeroName(save.id, save.starterSpeciesId).catch(() => null));
      game.setMoney(await loadMoney(save.id).catch(() => 0));
      await loadStory(save.id).catch((e) => console.error('[Historia] No se pudo cargar el progreso:', e));
      game.setScreen('world');
    } else {
      game.setScreen('quiz');
    }
  } catch (e) {
    game.setNotice(t('err.loadSave', { error: e instanceof Error ? e.message : String(e) }));
    game.setScreen('title');
  }
}
