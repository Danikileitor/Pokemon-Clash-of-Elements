import { getSetting } from '@/game/settings';
/**
 * Reglas de evolución (lógica pura, sin base de datos):
 *  · level: al subir de nivel si ya se ha alcanzado `evolution_level`.
 *  · friendship: al subir de nivel con la amistad alta.
 *  · item: usando la piedra evolutiva que pide la especie (desde el menú de equipo).
 *  · trade: no hay intercambio entre jugadores; se hace con el Cable Enlace desde el menú de equipo.
 */
export type EvolutionMethod = 'level' | 'friendship' | 'item' | 'trade';

export interface EvolutionRow {
  id: number;
  name: string;
  evolution_level: number | null;
  evolution_method: EvolutionMethod;
  evolution_item: string | null;
}

/** Amistad necesaria para las evoluciones por amistad. */
export const FRIENDSHIP_TO_EVOLVE = 220;
export const FRIENDSHIP_MAX = 255;
export const FRIENDSHIP_START = 70;
/** Amistad que gana un compañero al ganar un combate, y de más al subir de nivel. */
export const FRIENDSHIP_PER_WIN = 2;
export const FRIENDSHIP_PER_LEVEL_UP = 3;

/** Objeto que sirve para las evoluciones por intercambio. */
export const LINK_ITEM = 'link-cable';

/** Piedras evolutivas del juego (los mismos ids que PokéAPI). */
export const EVOLUTION_STONES = [
  'fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone',
  'sun-stone', 'shiny-stone', 'dusk-stone', 'dawn-stone', 'ice-stone',
] as const;

export const isEvolutionItem = (id: string) => id === LINK_ITEM || (EVOLUTION_STONES as readonly string[]).includes(id);

/** Evoluciones que ocurren solas al subir de nivel. */
export function autoEvolutions(rows: EvolutionRow[], level: number, friendship: number): EvolutionRow[] {
  return rows.filter((r) =>
    r.evolution_method === 'level'
      ? r.evolution_level !== null && r.evolution_level <= level
      : r.evolution_method === 'friendship' && friendship >= getSetting('friendship.to_evolve'),
  );
}

/** Evoluciones que provoca usar un objeto evolutivo (una piedra concreta o el Cable Enlace). */
export function itemEvolutions(rows: EvolutionRow[], itemId: string): EvolutionRow[] {
  return rows.filter((r) => (r.evolution_method === 'item' && r.evolution_item === itemId) || (r.evolution_method === 'trade' && itemId === LINK_ITEM));
}
