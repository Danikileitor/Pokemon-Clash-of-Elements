import type { Tile, WorldMapData } from '@/world/map';
import { MODELLED_TILES, type Placement } from '@/engine/models/placements';
import { TERRAIN_TILES } from '@/engine/models/terrain';

/** Casillas que el dibujo clásico no debe pintar en el mejorado porque ya las cubren los modelos o el terreno. */
export const CLASSIC_SKIP: ReadonlySet<Tile> = new Set<Tile>([...MODELLED_TILES, ...TERRAIN_TILES]);

/** Quién dibuja una casilla en el dibujo mejorado. */
export type Drawer = 'water' | 'house' | 'model' | 'terrain' | 'classic' | 'none';

/**
 * Quién dibuja la casilla (tx, tz) en el dibujo mejorado: el agua (malla propia), una casa (4×3 casillas `wall`), un
 * modelo colocado sobre ella, el terreno (suelo con color por vértice) o, si ninguno, el dibujo clásico (que pinta
 * lo que `CLASSIC_SKIP` y las casas no cubren: por ejemplo un muro suelto que no es una casa). `none` es una casilla
 * con modelo que se quedó sin él; una prueba comprueba que no hay ninguna.
 */
export function drawerOf(
  map: WorldMapData,
  tx: number,
  tz: number,
  placements: readonly Placement[],
  coveredAt: ReadonlySet<string>,
  tileToWorld: (map: WorldMapData, tx: number, tz: number) => { x: number; z: number },
): Drawer {
  const tile = map.tiles[tz][tx];
  if (tile === 'water') return 'water';
  if (tile === 'wall' && coveredAt.has(`${tx},${tz}`)) return 'house';
  if (MODELLED_TILES.has(tile)) {
    const c = tileToWorld(map, tx, tz);
    const here = placements.some((p) => Math.abs(p.x - c.x) <= 0.5 && Math.abs(p.z - c.z) <= 0.5 && p.y < 0.5);
    return here ? 'model' : 'none';
  }
  // un muro que no es una casa de 4×3 no lo cubre ningún modelo: lo pinta el dibujo clásico
  if (tile === 'wall') return 'classic';
  // el resto (hierba, camino, ceniza, nieve, dunas, ruinas, piedra) es suelo: la malla del terreno cubre todas las casillas
  return 'terrain';
}
