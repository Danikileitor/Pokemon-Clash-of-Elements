import { openChest } from '@/data/chests';
import { playScript } from '@/game/dialogue';
import { pressSwitch, solveGroup, usePuzzle } from '@/game/puzzle';
import { sfx } from '@/game/sfx';
import { useGame } from '@/game/store';
import { setFlag, useStory } from '@/game/story';
import { t, type TextKey } from '@/i18n';
import { ECO_SCRIPTS } from '@/story/chapter12';
import { say, type Script, type Text } from '@/story/types';
import type { ChestDef, SwitchDef } from '@/world/objects';
import type { ZoneDef } from '@/world/zones';

/** Un texto que ya está en el idioma actual (los mensajes dinámicos no tienen las dos versiones a mano). */
const now = (key: TextKey, params?: Record<string, string | number>): Text => {
  const s = t(key, params);
  return { es: s, en: s };
};
const narrate = (key: TextKey, params?: Record<string, string | number>): Script => [say('narrator', now(key, params))];

let busy = false;

/** Abre un cofre: el servidor da los objetos y se cuentan en un mensaje. */
export async function useChest(def: ChestDef): Promise<void> {
  const { opened, setOpened } = usePuzzle.getState();
  if (busy || opened.includes(def.id)) return;
  const saveId = useGame.getState().saveId;
  if (!saveId) return;
  busy = true;
  try {
    const items = await openChest(saveId, def.id);
    setOpened([...usePuzzle.getState().opened, def.id]);
    sfx.cue('chest');
    // Un Eco Perdido: el servidor ya marcó su bandera al abrir el cofre; aquí solo se refleja en la partida abierta
    if (def.flag) {
      useStory.getState().setAll({ ...useStory.getState().flags, [def.flag]: true });
      const echo = ECO_SCRIPTS[def.flag];
      if (echo) await playScript(echo);
    }
    const list = items.map((i) => `${t(`item.${i.item}` as TextKey)} ×${i.qty}`).join(', ');
    await playScript(narrate('chest.found', { items: list }));
  } catch (e) {
    console.error('[Cofre] No se pudo abrir:', e);
    await playScript(narrate('chest.error'));
  } finally {
    busy = false;
  }
}

/** Activa un interruptor: suena, cuenta para su grupo y, al completarlo, se resuelve la prueba. */
export async function useSwitch(def: SwitchDef, zone: ZoneDef): Promise<void> {
  const objects = zone.objects ?? [];
  const store = usePuzzle.getState();
  const { state, result } = pressSwitch(store.state, objects, def.id);
  if (result === 'already') return;
  store.set(state);
  if (result === 'pressed') {
    sfx.cue('switch');
    return;
  }
  if (result === 'wrong') {
    sfx.cue('puzzleWrong');
    await playScript(narrate('puzzle.wrong'));
    return;
  }
  await solvePuzzle(def.group, zone);
}

/** Resuelve un grupo: su bandera de historia (así sigue resuelto al volver) y su escena. */
export async function solvePuzzle(group: string, zone: ZoneDef): Promise<void> {
  const store = usePuzzle.getState();
  store.set(solveGroup(store.state, group));
  sfx.cue('puzzleSolved');
  const def = zone.puzzles?.[group];
  if (def?.flag) setFlag(useGame.getState().saveId, def.flag);
  await playScript(def?.onSolved ?? narrate('puzzle.solved'));
}
