import { useGame } from '@/game/store';
import { loadLatestSave } from '@/data/saves';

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
      game.setScreen('world');
    } else {
      game.setScreen('quiz');
    }
  } catch (e) {
    game.setNotice(`No se pudo cargar tu partida: ${e instanceof Error ? e.message : String(e)}`);
    game.setScreen('title');
  }
}
