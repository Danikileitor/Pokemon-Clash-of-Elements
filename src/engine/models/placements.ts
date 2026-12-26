import type { PieceId } from '@/engine/models/catalog';
import type { Tile, WorldMapData } from '@/world/map';
import { tileToWorld } from '@/world/map';
import { WATER_Y, waterDepths } from '@/engine/models/terrain';
import { tileNoise } from '@/engine/models/noise';

export { tileNoise };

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
export const MODELLED_TILES: ReadonlySet<Tile> = new Set<Tile>(['tree', 'rock', 'flower', 'tower', 'banner', 'ember', 'lava', 'ice', 'gate']);

/** Los mapas helados y de piedra llevan pinos; el resto, árboles de copa redonda. */
export function treeStyle(map: WorldMapData): 'tree-round-a' | 'tree-pine-a' | 'tree-dead-a' {
  if (map.tiles.some((row) => row.includes('ruin'))) return 'tree-dead-a';
  const scorched = map.tiles.some((row) => row.includes('lava'));
  const snowy = !scorched && map.tiles.some((row) => row.includes('snow') || row.includes('stone'));
  return snowy ? 'tree-pine-a' : 'tree-round-a';
}

/** La roca de cada bioma: volcánica donde hay lava, helada donde hay nieve o hielo, de arenisca donde hay dunas y gris con musgo en el resto. */
/** Los mapas de rayo (nombres de `parseMap`): llevan cristales de tormenta y losas chamuscadas. Una prueba comprueba que existen. */
export const ELECTRIC_MAPS: ReadonlySet<string> = new Set(['Senda del Trueno', 'Llanura de la Tormenta', 'Cumbre de la Tormenta', 'Santuario del Rayo']);

export function rockStyle(map: WorldMapData): 'rock-a' | 'rock-b' | 'rock-c' | 'rock-d' | 'rock-e' {
  const has = (t: Tile) => map.tiles.some((row) => row.includes(t));
  if (has('lava')) return 'rock-c';
  if (has('ruin')) return 'rock-e';
  if (has('snow') || has('ice')) return 'rock-d';
  if (has('dune')) return 'rock-b';
  return 'rock-a';
}

const isEdge = (map: WorldMapData, tx: number, tz: number) => tx === 0 || tz === 0 || tx === map.width - 1 || tz === map.height - 1;

/**
 * Qué modelos van en cada casilla de un mapa. Función pura y determinista (sin azar real): no cambia nada de la
 * jugabilidad, que sigue decidiéndola `collides`; esto solo dice qué se ve.
 *  - árbol: un árbol, algo girado y de tamaño variable; en el borde del mapa, dos árboles más grandes que cierran el bosque;
 *  - roca: una roca girada;
 *  - flor: una mata de flores; torre, estandarte y brasero: su pieza, una por casilla.
 * Las casas (`wall`) y los adornos del suelo se colocan aparte: `placeBuildings` y `placeDecor`.
 */
export function placeScenery(map: WorldMapData): Placement[] {
  const out: Placement[] = [];
  const trees = treeStyle(map);
  const rocks = rockStyle(map);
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
          out.push({ piece: rocks, x, y: 0, z, rotY, scale: 0.95 + tileNoise(tx, tz, 4) * 0.3 });
          break;
        case 'flower':
          out.push({ piece: 'flowers-a', x, y: 0, z, rotY, scale: 1 });
          break;
        case 'tower':
          out.push({ piece: 'tower-a', x, y: 0, z, rotY: Math.floor(tileNoise(tx, tz, 5) * 4) * 90, scale: 1 });
          break;
        case 'banner':
          // El paño cuelga a un lado del poste: se alterna el lado para que no parezcan una fila de clones
          out.push({ piece: 'banner-a', x, y: 0, z, rotY: (tx + tz) % 2 ? 180 : 0, scale: 1 });
          break;
        case 'ember':
          out.push({ piece: 'brazier-a', x, y: 0, z, rotY, scale: 1 });
          break;
        case 'lava':
          out.push({ piece: 'lava-a', x, y: 0, z, rotY: 0, scale: 1 });
          break;
        case 'gate':
          out.push({ piece: 'gate-a', x, y: 0, z, rotY: 0, scale: 1 });
          break;
        case 'ice':
          out.push({ piece: 'ice-a', x, y: 0, z, rotY: Math.floor(tileNoise(tx, tz, 6) * 4) * 90, scale: 1 });
          break;
      }
    }),
  );
  return out;
}

/** Tamaño de las casas, en casillas: la huella de las `W` de los mapas. */
export const HOUSE_SIZE = { w: 4, h: 3 } as const;

/**
 * Las casas: cada rectángulo de casillas `wall` de 4×3 pasa a una sola pieza (de piedra en los mapas con suelo de piedra,
 * de madera y yeso en el resto), con la puerta hacia el sur. Los rectángulos de otro tamaño no se tocan: `covered` solo
 * lista las casillas que ya cubre un modelo, y el dibujo clásico sigue pintando las demás.
 */
export function placeBuildings(map: WorldMapData): { placements: Placement[]; covered: Set<string> } {
  const placements: Placement[] = [];
  const covered = new Set<string>();
  const seen = new Set<string>();
  const key = (tx: number, tz: number) => `${tx},${tz}`;
  const isWall = (tx: number, tz: number) => map.tiles[tz]?.[tx] === 'wall' && !seen.has(key(tx, tz));
  const stony = map.tiles.some((row) => row.includes('stone'));
  for (let tz = 0; tz < map.height; tz++) {
    for (let tx = 0; tx < map.width; tx++) {
      if (!isWall(tx, tz)) continue;
      let w = 0;
      while (isWall(tx + w, tz)) w++;
      let h = 1;
      const rowOk = (z: number) => Array.from({ length: w }, (_, i) => isWall(tx + i, z)).every(Boolean);
      while (rowOk(tz + h)) h++;
      for (let dz = 0; dz < h; dz++) for (let dx = 0; dx < w; dx++) seen.add(key(tx + dx, tz + dz));
      if (w !== HOUSE_SIZE.w || h !== HOUSE_SIZE.h) continue;
      const a = tileToWorld(map, tx, tz);
      const b = tileToWorld(map, tx + w - 1, tz + h - 1);
      placements.push({ piece: stony ? 'house-b' : 'house-a', x: (a.x + b.x) / 2, y: 0, z: (a.z + b.z) / 2, rotY: 0, scale: 1 });
      for (let dz = 0; dz < h; dz++) for (let dx = 0; dx < w; dx++) covered.add(key(tx + dx, tz + dz));
    }
  }
  return { placements, covered };
}

/** Profundidad de una casilla de agua (1 junto a la orilla), con caché por mapa. */
const depthCache = new WeakMap<WorldMapData, number[][]>();
function waterDepth(map: WorldMapData, tx: number, tz: number): number {
  let d = depthCache.get(map);
  if (!d) depthCache.set(map, (d = waterDepths(map)));
  return d[tz][tx];
}

/**
 * Adornos del suelo: matas y flores en la hierba, cañas en las orillas, nenúfares en el agua, hierba seca en las dunas,
 * guijarros en la ceniza, montones de nieve y cristales de hielo. Solo adorno: no
 * estorban ni cambian las colisiones.
 */
export function placeDecor(map: WorldMapData): Placement[] {
  const out: Placement[] = [];
  map.tiles.forEach((row, tz) =>
    row.forEach((tile, tx) => {
      if (isEdge(map, tx, tz)) return;
      const { x, z } = tileToWorld(map, tx, tz);
      const wet = (dx: number, dz: number) => map.tiles[tz + dz]?.[tx + dx] === 'water';
      const shore = wet(1, 0) || wet(-1, 0) || wet(0, 1) || wet(0, -1);
      const jitter = (c: number) => (tileNoise(tx, tz, c) - 0.5) * 0.6;
      const spin = tileNoise(tx, tz, 34) * 360;
      if (tile === 'water') {
        // Nenúfares solo en aguas templadas (no en mapas con nieve o hielo) y lejos de la orilla
        const frozen = map.tiles.some((r) => r.includes('snow') || r.includes('ice'));
        if (!frozen && tileNoise(tx, tz, 37) < 0.07 && waterDepth(map, tx, tz) >= 2) out.push({ piece: 'lilypad-a', x: x + jitter(32) * 0.5, y: WATER_Y + 0.01, z: z + jitter(33) * 0.5, rotY: spin, scale: 0.9 + tileNoise(tx, tz, 35) * 0.4 });
        return;
      }
      if (tile === 'ruin') {
        if (tileNoise(tx, tz, 43) < 0.14) out.push({ piece: 'rubble-a', x: x + jitter(32), y: 0, z: z + jitter(33), rotY: spin, scale: 0.8 + tileNoise(tx, tz, 35) * 0.6 });
        else if (tileNoise(tx, tz, 44) < 0.025) out.push({ piece: 'column-a', x: x + jitter(32) * 0.4, y: 0, z: z + jitter(33) * 0.4, rotY: spin, scale: 0.85 + tileNoise(tx, tz, 35) * 0.3 });
        return;
      }
      if (ELECTRIC_MAPS.has(map.name)) {
        if (tile === 'ash') {
          out.push({ piece: 'scorch-a', x, y: 0.02, z, rotY: Math.floor(tileNoise(tx, tz, 45) * 4) * 90, scale: 1 });
          return;
        }
        if ((tile === 'grass' || tile === 'dune' || tile === 'stone') && tileNoise(tx, tz, 46) < (tile === 'stone' ? 0.02 : 0.03)) {
          out.push({ piece: 'stormcrystal-a', x: x + jitter(32) * 0.6, y: 0, z: z + jitter(33) * 0.6, rotY: spin, scale: 0.9 + tileNoise(tx, tz, 35) * 0.5 });
          return;
        }
      }
      if (tile === 'snow') {
        if (tileNoise(tx, tz, 38) < 0.08) out.push({ piece: 'snowmound-a', x: x + jitter(32), y: 0, z: z + jitter(33), rotY: spin, scale: 0.9 + tileNoise(tx, tz, 35) * 0.5 });
        return;
      }
      if (tile === 'ice') {
        if (tileNoise(tx, tz, 39) < 0.05) out.push({ piece: 'icecrystal-a', x: x + jitter(32) * 0.6, y: 0, z: z + jitter(33) * 0.6, rotY: spin, scale: 0.9 + tileNoise(tx, tz, 35) * 0.5 });
        return;
      }
      if (tile === 'grass' && shore && tileNoise(tx, tz, 40) < 0.4) {
        out.push({ piece: 'reeds-a', x: x + jitter(32) * 0.5, y: 0, z: z + jitter(33) * 0.5, rotY: spin, scale: 0.9 + tileNoise(tx, tz, 35) * 0.4 });
        return;
      }
      if (tile === 'dune' || tile === 'ash') {
        const dry = tile === 'dune';
        if (tileNoise(tx, tz, 36) < (dry ? 0.1 : 0.08)) {
          out.push({ piece: dry ? 'drygrass-a' : 'pebbles-a', x: x + (tileNoise(tx, tz, 32) - 0.5) * 0.6, y: 0, z: z + (tileNoise(tx, tz, 33) - 0.5) * 0.6, rotY: tileNoise(tx, tz, 34) * 360, scale: 0.9 + tileNoise(tx, tz, 35) * 0.5 });
        }
        return;
      }
      if (tile !== 'grass') return;
      if (tileNoise(tx, tz, 30) < 0.18) {
        out.push({ piece: 'tuft-a', x: x + (tileNoise(tx, tz, 32) - 0.5) * 0.6, y: 0, z: z + (tileNoise(tx, tz, 33) - 0.5) * 0.6, rotY: tileNoise(tx, tz, 34) * 360, scale: 0.9 + tileNoise(tx, tz, 35) * 0.5 });
      } else if (tileNoise(tx, tz, 31) < 0.035) {
        out.push({ piece: 'flowers-a', x: x + (tileNoise(tx, tz, 32) - 0.5) * 0.5, y: 0, z: z + (tileNoise(tx, tz, 33) - 0.5) * 0.5, rotY: tileNoise(tx, tz, 34) * 360, scale: 0.7 });
      }
    }),
  );
  return out;
}

/** Todo lo que el dibujo mejorado coloca en un mapa, y las casillas de casa que ya quedan cubiertas por un modelo. */
export function placeAll(map: WorldMapData): { placements: Placement[]; coveredAt: ReadonlySet<string> } {
  const { placements: houses, covered } = placeBuildings(map);
  return { placements: [...placeScenery(map), ...houses, ...placeDecor(map)], coveredAt: covered };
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
