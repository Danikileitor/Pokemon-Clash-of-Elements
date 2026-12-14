import { create } from 'zustand';
import { saveZone } from '@/data/saves';
import { useGame } from '@/game/store';
import { graceSteps, worldPosition } from '@/game/worldState';
import { tileToWorld } from '@/world/map';
import { ZONES, type ExitDef, type ZoneId } from '@/world/zones';

/** Fundido entre zonas: `out` oscurece, se cambia el mapa, `in` aclara. */
export const useTravel = create<{ phase: 'idle' | 'out' | 'in'; banner: ZoneId | null }>(() => ({ phase: 'idle', banner: null }));

/** ¿Se está viajando entre zonas? (el mundo se pausa mientras tanto) */
export const traveling = () => useTravel.getState().phase !== 'idle';

const FADE_MS = 350;
const BANNER_MS = 2400;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Cambia de zona por una salida: fundido, mapa nuevo, aparición en la casilla de llegada y cartel con el nombre. */
export const travel = (exit: ExitDef): Promise<void> => travelTo(exit.to, exit.arrive);

/** Lo mismo desde cualquier sitio (el viaje rápido del mapa del mundo usa las casillas de llegada del campamento). */
export async function travelTo(to: ZoneId, arrive: ExitDef['arrive']): Promise<void> {
  if (traveling()) return;
  const exit = { to, arrive };
  useTravel.setState({ phase: 'out', banner: null });
  await sleep(FADE_MS);

  const dest = ZONES[exit.to];
  const p = tileToWorld(dest.map, exit.arrive.tx, exit.arrive.tz);
  worldPosition.current = { x: p.x, z: p.z, direction: exit.arrive.direction, grassSteps: graceSteps() };
  const game = useGame.getState();
  game.setZoneId(exit.to);
  if (game.saveId) {
    saveZone(game.saveId, exit.to).catch((e) => console.error('[Mundo] No se pudo guardar la zona:', e));
  }

  await sleep(150); // da tiempo a montar el mapa nuevo antes de aclarar
  useTravel.setState({ phase: 'in', banner: exit.to });
  await sleep(FADE_MS);
  useTravel.setState({ phase: 'idle' });
  await sleep(BANNER_MS);
  if (!traveling()) useTravel.setState({ banner: null });
}
