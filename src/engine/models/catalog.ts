/**
 * Catálogo de modelos 3D del mundo. Cada pieza es un `.glb` en `public/models/generated/<id>.glb`. Los genera
 * `npm run models:generate`; para cambiar uno por un modelo hecho en Blender, se sustituye el archivo con el mismo
 * nombre (guía y reglas en tools/models/README.md) y se comprueba con `npm run models:check`.
 *
 * Convenciones: 1 unidad = 1 casilla, origen en el centro de la base (y = 0), +Y arriba, la parte delantera mira a +Z
 * (hacia la cámara inicial), colores por vértice (sin texturas), una sola malla y un presupuesto de triángulos y de peso.
 */
export type PieceCategory = 'tree' | 'plant' | 'rock' | 'building' | 'prop' | 'terrain' | 'object';

export interface PieceSpec {
  category: PieceCategory;
  /** Triángulos como máximo. */
  maxTris: number;
  /** Peso del archivo como máximo, en KB. */
  maxKB: number;
  /** Lado de la huella, en casillas: nada se sale de ±huella/2 en x ni en z. */
  footprint: number;
  /** Altura máxima, en casillas. */
  maxHeight: number;
  /** La pieza no apoya en el suelo (p. ej. una llama flotante): se salta la regla de la base en y = 0. */
  floating?: boolean;
  /** Admite texturas (un modelo de Blender con textura propia). Por defecto, solo colores de vértice. */
  allowTextures?: boolean;
  /**
   * El archivo lo ha hecho una persona (p. ej. en Blender) y sustituye al generado por código: `npm run
   * models:generate` no lo toca y no se compara con el generador.
   */
  custom?: boolean;
}

export const MODELS_BASE_PATH = '/models/generated/';

const scenery = (category: PieceCategory, maxHeight: number): PieceSpec => ({ category, maxTris: 800, maxKB: 100, footprint: 1.3, maxHeight });

export const PIECES = {
  'tree-round-a': scenery('tree', 2.2),
  'tree-pine-a': scenery('tree', 2.4),
  'bush-a': scenery('plant', 0.7),
  'rock-a': scenery('rock', 0.7),
  // Edificios de 4×3 casillas (la huella de las `W` de los mapas)
  'house-a': { category: 'building', maxTris: 1200, maxKB: 120, footprint: 4.3, maxHeight: 2.7 },
  'house-b': { category: 'building', maxTris: 1200, maxKB: 120, footprint: 4.3, maxHeight: 2.7 },
  // Una casilla: torre, estandarte, brasero
  'tower-a': { category: 'prop', maxTris: 500, maxKB: 60, footprint: 1.2, maxHeight: 2.7 },
  'banner-a': { category: 'prop', maxTris: 300, maxKB: 40, footprint: 1.2, maxHeight: 1.9 },
  'brazier-a': { category: 'prop', maxTris: 300, maxKB: 40, footprint: 1, maxHeight: 1.05 },
  // Adornos del suelo (no estorban)
  'flowers-a': { category: 'plant', maxTris: 400, maxKB: 50, footprint: 1, maxHeight: 0.4 },
  'tuft-a': { category: 'plant', maxTris: 120, maxKB: 20, footprint: 0.6, maxHeight: 0.4 },
  // Zonas de fuego: rocas de otros biomas, lava y adornos de dunas y ceniza
  'rock-b': { category: 'rock', maxTris: 500, maxKB: 60, footprint: 1.3, maxHeight: 1.3 },
  'rock-c': { category: 'rock', maxTris: 300, maxKB: 40, footprint: 1.3, maxHeight: 0.85 },
  'lava-a': { category: 'terrain', maxTris: 200, maxKB: 30, footprint: 1.02, maxHeight: 0.1 },
  'drygrass-a': { category: 'plant', maxTris: 100, maxKB: 20, footprint: 0.6, maxHeight: 0.4 },
  'pebbles-a': { category: 'plant', maxTris: 100, maxKB: 20, footprint: 0.7, maxHeight: 0.15 },
  // Zonas de hielo y agua
  'rock-d': { category: 'rock', maxTris: 800, maxKB: 100, footprint: 1.3, maxHeight: 0.7 },
  'ice-a': { category: 'terrain', maxTris: 120, maxKB: 20, footprint: 1.02, maxHeight: 0.08 },
  'snowmound-a': { category: 'plant', maxTris: 150, maxKB: 20, footprint: 0.8, maxHeight: 0.2 },
  'icecrystal-a': { category: 'plant', maxTris: 120, maxKB: 20, footprint: 0.5, maxHeight: 0.55 },
  'reeds-a': { category: 'plant', maxTris: 200, maxKB: 30, footprint: 0.8, maxHeight: 0.9 },
  'lilypad-a': { category: 'plant', maxTris: 150, maxKB: 20, footprint: 0.8, maxHeight: 0.1 },
  // Zonas de rayo, ruinas y La Grieta
  'rock-e': { category: 'rock', maxTris: 400, maxKB: 50, footprint: 1.3, maxHeight: 0.7 },
  'tree-dead-a': { category: 'tree', maxTris: 400, maxKB: 50, footprint: 1.2, maxHeight: 1.8 },
  'rubble-a': { category: 'plant', maxTris: 250, maxKB: 30, footprint: 0.9, maxHeight: 0.3 },
  'column-a': { category: 'prop', maxTris: 400, maxKB: 50, footprint: 1.2, maxHeight: 1.1 },
  'stormcrystal-a': { category: 'plant', maxTris: 150, maxKB: 20, footprint: 0.5, maxHeight: 0.6 },
  'scorch-a': { category: 'terrain', maxTris: 200, maxKB: 30, footprint: 1.02, maxHeight: 0.1 },
  // Objetos del mundo: verja, cofre (cuerpo y tapa con bisagra) e interruptores en sus dos estados
  'gate-a': { category: 'object', maxTris: 500, maxKB: 60, footprint: 1.02, maxHeight: 1.5 },
  'chest-a': { category: 'object', maxTris: 200, maxKB: 30, footprint: 1, maxHeight: 0.4 },
  'chestlid-a': { category: 'object', maxTris: 200, maxKB: 30, footprint: 1, maxHeight: 0.2 },
  'sw-brazier-off': { category: 'object', maxTris: 300, maxKB: 40, footprint: 0.7, maxHeight: 0.6 },
  'sw-brazier-on': { category: 'object', maxTris: 300, maxKB: 40, footprint: 0.7, maxHeight: 1 },
  'sw-rod-off': { category: 'object', maxTris: 300, maxKB: 40, footprint: 0.7, maxHeight: 1.3 },
  'sw-rod-on': { category: 'object', maxTris: 300, maxKB: 40, footprint: 0.7, maxHeight: 1.3 },
  'sw-plate-off': { category: 'object', maxTris: 200, maxKB: 30, footprint: 0.8, maxHeight: 0.2 },
  'sw-plate-on': { category: 'object', maxTris: 200, maxKB: 30, footprint: 0.8, maxHeight: 0.2 },
  'sw-wheel-off': { category: 'object', maxTris: 400, maxKB: 50, footprint: 0.7, maxHeight: 1 },
  'sw-wheel-on': { category: 'object', maxTris: 400, maxKB: 50, footprint: 0.7, maxHeight: 1 },
} as const satisfies Record<string, PieceSpec>;

export type PieceId = keyof typeof PIECES;

export const PIECE_IDS = Object.keys(PIECES) as PieceId[];

export const pieceFile = (id: PieceId): string => `${id}.glb`;

/** Dirección del modelo (el sitio puede servirse desde una subruta con `import.meta.env.BASE_URL`). */
export const pieceUrl = (id: PieceId, base = ''): string => `${base}${MODELS_BASE_PATH}${pieceFile(id)}`;
