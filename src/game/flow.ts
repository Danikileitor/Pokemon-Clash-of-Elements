import { loadGameSettings } from '@/data/admin';
import { loadShopConfig } from '@/data/shopConfig';
import { useGame } from '@/game/store';
import { loadLatestSave, loadMoney } from '@/data/saves';
import { loadHeroName } from '@/data/party';
import { loadStory } from '@/game/story';
import { worldPosition } from '@/game/worldState';
import { DEFAULT_ZONE, isZoneId } from '@/world/zones';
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
    await loadGameSettings(); // ajustes del juego (si fallan, los de por defecto)
    await loadShopConfig(); // precios y surtido de las tiendas (si fallan, los de siempre)
    const save = await loadLatestSave();
    if (save?.starterSpeciesId) {
      game.setSaveId(save.id);
      game.setStarter(save.starterSpeciesId);
      game.setHeroName(await loadHeroName(save.id, save.starterSpeciesId).catch(() => null));
      game.setMoney(await loadMoney(save.id).catch(() => 0));
      // Se continúa en la zona guardada, en su punto de salida (no donde se estuviera en otra partida).
      worldPosition.current = null;
      game.setZoneId(isZoneId(save.zoneId) ? save.zoneId : DEFAULT_ZONE);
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
