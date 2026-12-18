import { loadCombatants } from '@/data/battleData';
import { startDuelTicket } from '@/data/battles';
import { playScript } from '@/game/dialogue';
import { useGame } from '@/game/store';
import type { Script, Text } from '@/story/types';

/** Un duelo: rivales fijos y lo que dicen según el resultado. Sin huida ni reclutamiento. */
export interface DuelDef {
  /** Identificador del duelo en el servidor (tabla `duels`): ahí están los rivales. */
  id: string;
  /** Lo que dice el rival al ganar: aquí (y solo aquí) avanza la historia. */
  onWin: Script;
  /** Lo que dice al perder: nunca marca banderas ni da recompensas; el duelo se puede repetir hasta ganar. */
  onLose: Script;
  /** Lo que dice al volver a hablarle tras una derrota (sin repetir su presentación). */
  retry?: Script;
  /** Mensaje con el que empieza el combate (por ejemplo, la entrada de un Guardián). */
  intro?: Text;
  /** Combate final: los seis Guardianes ayudan entre turnos según la vida del rival (ver `aidDefs.ts`). */
  aids?: boolean;
}

/** Empieza un combate guionizado. */
export async function startDuel(def: DuelDef): Promise<void> {
  try {
    const saveId = useGame.getState().saveId;
    if (!saveId) throw new Error('No hay partida abierta.');
    const ticket = await startDuelTicket(saveId, def.id);
    const enemies = await loadCombatants(ticket.enemies);
    useGame.getState().setDuel({ id: def.id, onWin: def.onWin, onLose: def.onLose, ...(def.intro ? { intro: def.intro } : {}), ...(def.aids ? { aids: true } : {}) });
    useGame.getState().startBattle(enemies, ticket.id);
  } catch (e) {
    console.error('[Duelo] No se pudo preparar el combate:', e);
    useGame.getState().setDuel(null);
  }
}

/** Duelos perdidos en esta sesión: al volver a hablar con el rival se salta su presentación. */
const lostDuels = new Set<string>();
export const hasLostDuel = (id: string): boolean => lostDuels.has(id);

/**
 * Al volver al mundo tras un duelo, el rival reacciona. Solo ganar avanza la historia (sus banderas viven en `onWin`):
 * si pierdes, el rival te anima a volver y el duelo sigue disponible hasta que lo ganes.
 */
export function finishDuel(won: boolean): void {
  const duel = useGame.getState().duel;
  if (!duel) return;
  useGame.getState().setDuel(null);
  if (won) lostDuels.delete(duel.id);
  else lostDuels.add(duel.id);
  void playScript(won ? duel.onWin : duel.onLose);
}
