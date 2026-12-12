import { useGame } from '@/game/store';
import { t } from '@/i18n';
import { loadCombatants } from '@/data/battleData';
import { startWildTicket } from '@/data/battles';

let loading = false;

/** Lanza un combate salvaje: carga los rivales y cambia a la pantalla de combate. */
export async function triggerWildEncounter(): Promise<void> {
  if (loading) return;
  loading = true;
  try {
    const saveId = useGame.getState().saveId;
    if (!saveId) throw new Error('No hay partida abierta.');
    // El servidor decide qué sale (especies y niveles según la zona) y emite el ticket del combate
    const ticket = await startWildTicket(saveId);
    const enemies = await loadCombatants(ticket.enemies);
    useGame.getState().startBattle(enemies, ticket.id);
  } catch (e) {
    useGame.getState().setNotice(t('err.encounter', { error: e instanceof Error ? e.message : String(e) }));
  } finally {
    loading = false;
  }
}

export const encounterLoading = () => loading;
