import type { PieceId } from '@/engine/models/catalog';
import type { Tile, WorldMapData } from '@/world/map';
import { tileToWorld } from '@/world/map';

/** Una pieza colocada en el mundo. `rotY` va en grados. */
export interface Placement {
  piece: PieceId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

/**
 * Casillas que ya dibujan modelos 3D. El resto las sigue dibujando el dibujo clásico (suelo, agua, lava…) hasta que les
 * toque a ellas; el dibujo mejorado le pasa esta lista a `WorldMapClassic` para que no las dibuje dos veces.
 */
export const MODELLED_TILES: ReadonlySet<Tile> = new Set<Tile>(['tree', 'rock']);

/** Número pseudoaleatorio estable por casilla y por «canal» (0 a 1): mismo mapa, mismo bosque, siempre. */
export function tileNoise(tx: number, tz: number, channel = 0): number {
  let h = Math.imul(tx + 1, 374761393) ^ Math.imul(tz + 1, 668265263) ^ Math.imul(channel + 1, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Los mapas helados y de piedra llevan pinos; el resto, árboles de copa redonda. */
export function treeStyle(map: WorldMapData): 'tree-round-a' | 'tree-pine-a' {
  const scorched = map.tiles.some((row) => row.includes('lava'));
  const snowy = !scorched && map.tiles.some((row) => row.includes('snow') || row.includes('stone'));
  return snowy ? 'tree-pine-a' : 'tree-round-a';
}

const isEdge = (map: WorldMapData, tx: number, tz: number) => tx === 0 || tz === 0 || tx === map.width - 1 || tz === map.height - 1;

/**
 * Qué modelos van en cada casilla de un mapa. Función pura y determinista (sin azar real): no cambia nada de la
 * jugabilidad, que sigue decidiéndola `collides`; esto solo dice qué se ve.
 *  - árbol: un árbol, algo girado y de tamaño variable; en el borde del mapa, dos árboles más grandes que cierran el bosque;
 *  - roca: una roca girada.
 */
export function placeScenery(map: WorldMapData): Placement[] {
  const out: Placement[] = [];
  const trees = treeStyle(map);
  map.tiles.forEach((row, tz) =>
    row.forEach((tile, tx) => {
      if (!MODELLED_TILES.has(tile)) return;
      const { x, z } = tileToWorld(map, tx, tz);
      const rotY = tileNoise(tx, tz, 1) * 360;
      switch (tile) {
        case 'tree':
          if (isEdge(map, tx, tz)) {
            // Muro de árboles del borde: dos por casilla, grandes y desplazados, para que parezca un bosque cerrado
            for (const [k, [dx, dz]] of (
              [[-0.24, -0.2], [0.24, 0.2]] as const
            ).entries()) {
              out.push({ piece: trees, x: x + dx, y: 0, z: z + dz, rotY: tileNoise(tx, tz, 2 + k) * 360, scale: 1.2 + tileNoise(tx, tz, 4 + k) * 0.25 });
            }
          } else {
            out.push({ piece: trees, x: x + (tileNoise(tx, tz, 2) - 0.5) * 0.16, y: 0, z: z + (tileNoise(tx, tz, 3) - 0.5) * 0.16, rotY, scale: 0.95 + tileNoise(tx, tz, 4) * 0.3 });
          }
          break;
        case 'rock':
          out.push({ piece: 'rock-a', x, y: 0, z, rotY, scale: 0.95 + tileNoise(tx, tz, 4) * 0.3 });
          break;
      }
    }),
  );
  return out;
}

/** Las colocaciones agrupadas por pieza (una llamada de dibujo por pieza y material). */
export function groupByPiece(placements: readonly Placement[]): Map<PieceId, Placement[]> {
  const groups = new Map<PieceId, Placement[]>();
  for (const p of placements) {
    const list = groups.get(p.piece);
    if (list) list.push(p);
    else groups.set(p.piece, [p]);
  }
  return groups;
}

/** Matriz 4×4 (por columnas, como la de PlayCanvas) de una colocación: escala, giro en Y y traslación. */
export function placementMatrix(p: Placement): number[] {
  const a = (p.rotY * Math.PI) / 180;
  const c = Math.cos(a) * p.scale;
  const s = Math.sin(a) * p.scale;
  return [c, 0, -s, 0, 0, p.scale, 0, 0, s, 0, c, 0, p.x, p.y, p.z, 1];
}

/** Las matrices de una lista de colocaciones, una detrás de otra (16 números cada una), listas para el búfer de instancias. */
export function instanceMatrices(placements: readonly Placement[]): Float32Array {
  const out = new Float32Array(placements.length * 16);
  placements.forEach((p, i) => out.set(placementMatrix(p), i * 16));
  return out;
}
