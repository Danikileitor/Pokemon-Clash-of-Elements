import { loadCombatants } from '@/data/battleData';
import { startDuelTicket } from '@/data/battles';
import { playScript } from '@/game/dialogue';
import { useGame } from '@/game/store';
import type { Script, Text } from '@/story/types';

/** Un duelo: rivales fijos y lo que dicen según el resultado. Sin huida ni reclutamiento. */
export interface DuelDef {
  /** Identificador del duelo en el servidor (tabla `duels`): ahí están los rivales. */
  id: string;
  onWin: Script;
  onLose: Script;
  /** Mensaje con el que empieza el combate (por ejemplo, la entrada de un Guardián). */
  intro?: Text;
}

/** Empieza un combate guionizado. */
export async function startDuel(def: DuelDef): Promise<void> {
  try {
    const saveId = useGame.getState().saveId;
    if (!saveId) throw new Error('No hay partida abierta.');
    const ticket = await startDuelTicket(saveId, def.id);
    const enemies = await loadCombatants(ticket.enemies);
    useGame.getState().setDuel({ onWin: def.onWin, onLose: def.onLose, ...(def.intro ? { intro: def.intro } : {}) });
    useGame.getState().startBattle(enemies, ticket.id);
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
