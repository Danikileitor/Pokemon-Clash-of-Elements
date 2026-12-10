import { loadCombatants } from '@/data/battleData';
import { playScript } from '@/game/dialogue';
import { useGame } from '@/game/store';
import type { Script } from '@/story/types';

/** Un duelo: rivales fijos y lo que dicen según el resultado. Sin huida ni reclutamiento. */
export interface DuelDef {
  enemies: { speciesId: number; level: number }[];
  onWin: Script;
  onLose: Script;
}

/** Empieza un combate guionizado. */
export async function startDuel(def: DuelDef): Promise<void> {
  try {
    const enemies = await loadCombatants(def.enemies);
    useGame.getState().setDuel({ onWin: def.onWin, onLose: def.onLose });
    useGame.getState().startBattle(enemies);
  } catch (e) {
    console.error('[Duelo] No se pudo preparar el combate:', e);
    useGame.getState().setDuel(null);
  }
}

/** Al volver al mundo tras un duelo, el rival reacciona. */
export function finishDuel(won: boolean): void {
  const duel = useGame.getState().duel;
  if (!duel) return;
  useGame.getState().setDuel(null);
  void playScript(won ? duel.onWin : duel.onLose);
}
