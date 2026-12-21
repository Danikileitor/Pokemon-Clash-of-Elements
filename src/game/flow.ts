import { loadGameSettings } from '@/data/admin';
import { loadShopConfig } from '@/data/shopConfig';
import { useGame } from '@/game/store';
import { MAX_SAVES, loadLatestSave, loadMoney, loadSaves, openSave, type SaveData } from '@/data/saves';
import { loadHeroName } from '@/data/party';
import { loadStory, useStory } from '@/game/story';
import { worldPosition } from '@/game/worldState';
import { DEFAULT_ZONE, isZoneId } from '@/world/zones';
import { t } from '@/i18n';

/**
 * Entrar al juego desde la portada. Hay tres caminos: continuar la última partida jugada, cargar una de las guardadas y
 * empezar una nueva. Si no se puede consultar lo guardado no se avanza (evita crear una partida duplicada).
 */

/** Deja el juego como al arrancar: nada de la partida anterior se arrastra a la siguiente. */
export function resetSession() {
  useGame.setState({
    saveId: null, starterId: null, leadId: null, heroName: null, money: 0, zoneId: DEFAULT_ZONE,
    duel: null, enemies: null, ticket: null, teamOpen: false, shopOpen: false, mapOpen: false, guardianPick: null,
  });
  useStory.getState().setAll({});
  worldPosition.current = null;
}

/** Ajustes del juego y tienda del servidor (si fallan, los de por defecto y los de siempre). */
async function prepareSession() {
  await loadGameSettings();
  await loadShopConfig();
}

/** Abre una partida concreta y entra al mundo. */
async function enterSave(save: SaveData) {
  const game = useGame.getState();
  resetSession();
  await openSave(save.id);
  game.setSaveId(save.id);
  game.setStarter(save.starterSpeciesId ?? 0);
  game.setHeroName(await loadHeroName(save.id, save.starterSpeciesId ?? 0).catch(() => null));
  game.setMoney(await loadMoney(save.id).catch(() => 0));
  // Se continúa en la zona guardada, en su punto de salida (no donde se estuviera en otra partida).
  game.setZoneId(isZoneId(save.zoneId) ? save.zoneId : DEFAULT_ZONE);
  await loadStory(save.id).catch((e) => console.error('[Historia] No se pudo cargar el progreso:', e));
  game.setScreen('world');
}

/** Un aviso que se muestra tal cual en la portada (no es un fallo al cargar). */
class Notice extends Error {}

async function run(action: () => Promise<void>) {
  const game = useGame.getState();
  game.setNotice(null);
  try {
    await prepareSession();
    await action();
  } catch (e) {
    game.setNotice(e instanceof Notice ? e.message : t('err.loadSave', { error: e instanceof Error ? e.message : String(e) }));
    game.setScreen('title');
  }
}

/** «Continuar»: la última partida que se jugó. */
export const continueGame = () =>
  run(async () => {
    const save = await loadLatestSave();
    if (!save?.starterSpeciesId) throw new Notice(t('title.noSaves'));
    await enterSave(save);
  });

/** «Cargar partida»: la que se haya elegido en la lista. */
export const loadGame = (saveId: string) =>
  run(async () => {
    const save = (await loadSaves()).find((s) => s.id === saveId);
    if (!save?.starterSpeciesId) throw new Notice(t('title.noSaves'));
    await enterSave(save);
  });

/** «Nueva partida»: el cuestionario del inicial. No se crea nada hasta que se acepta un Pokémon. */
export const startNewGame = () =>
  run(async () => {
    if ((await loadSaves()).length >= MAX_SAVES) throw new Notice(t('title.saveLimit', { n: MAX_SAVES }));
    resetSession();
    useGame.getState().setScreen('quiz');
  });
