import { describe, expect, it } from 'vitest';
import { PIECES } from '@/engine/models/catalog';
import { groupByPiece, placeAll } from '@/engine/models/placements';
import { buildTerrain, buildWater } from '@/engine/models/terrain';
import { ZONES } from '@/world/zones';

/**
 * Presupuesto del dibujo mejorado por mapa (ver «Presupuesto y medidas» en docs/graphics.md). Los triángulos de modelos
 * son una cota superior (el máximo del catálogo de cada pieza por las veces que se coloca); los reales medidos en el
 * navegador, sombras incluidas, quedan por debajo (el máximo medido fue de unos 213 000 por fotograma).
 */
const MAX_MODEL_TRIS = 400_000;
const MAX_TERRAIN_TRIS = 10_000;
const MAX_WATER_TRIS = 1_000;
const MAX_PIECES = 700;
/** Llamadas de dibujo de modelos: una por pieza distinta y material, nunca una por colocación. */
const MAX_PIECE_KINDS = 40;

describe('presupuesto del dibujo mejorado (20 mapas)', () => {
  for (const z of Object.values(ZONES)) {
    it(`${z.id} cabe en el presupuesto`, () => {
      const { placements } = placeAll(z.map);
      const modelTris = placements.reduce((n, p) => n + PIECES[p.piece].maxTris, 0);
      expect(modelTris, 'triángulos de modelos').toBeLessThanOrEqual(MAX_MODEL_TRIS);
      expect(buildTerrain(z.map).indices.length / 3, 'triángulos del terreno').toBeLessThanOrEqual(MAX_TERRAIN_TRIS);
      expect((buildWater(z.map)?.indices.length ?? 0) / 3, 'triángulos del agua').toBeLessThanOrEqual(MAX_WATER_TRIS);
      expect(placements.length, 'piezas colocadas').toBeLessThanOrEqual(MAX_PIECES);
      expect(groupByPiece(placements).size, 'tipos de pieza distintos').toBeLessThanOrEqual(MAX_PIECE_KINDS);
    });
  }

  it('cada pieza del catálogo respeta su propio límite y el global', () => {
    for (const [id, spec] of Object.entries(PIECES)) {
      expect(spec.maxTris, id).toBeLessThanOrEqual(1500);
      expect(spec.maxKB, id).toBeLessThanOrEqual(120);
    }
  });
});
