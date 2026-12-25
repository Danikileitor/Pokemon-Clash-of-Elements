import { describe, expect, it } from 'vitest';
import { RELIEF, SUBDIV, TERRAIN_TILES, baseGround, buildTerrain, tileGroundColor, tileRelief } from '@/engine/models/terrain';
import { ZONES } from '@/world/zones';
import { parseMap, type Tile } from '@/world/map';

const maps = Object.values(ZONES).map((z) => [z.id, z.map] as const);
const meadowish = parseMap('prueba', ['.....', '..:..', '.::..', '..#..', '.....']);

describe('buildTerrain', () => {
  it('tiene los tamaños esperados: una rejilla de vértices y dos triángulos por celda', () => {
    const t = buildTerrain(meadowish);
    const nx = 5 * SUBDIV + 1;
    const nz = 5 * SUBDIV + 1;
    expect(t.vertexCount).toBe(nx * nz);
    expect(t.positions.length).toBe(nx * nz * 3);
    expect(t.normals.length).toBe(nx * nz * 3);
    expect(t.colors.length).toBe(nx * nz * 4);
    expect(t.indices.length).toBe((nx - 1) * (nz - 1) * 6);
    expect(Math.max(...t.indices)).toBe(nx * nz - 1);
  });

  it('es determinista', () => {
    const a = buildTerrain(meadowish);
    const b = buildTerrain(meadowish);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.colors)).toEqual(Array.from(b.colors));
  });

  it('cubre exactamente el mapa, de borde a borde, centrado en el origen', () => {
    const t = buildTerrain(meadowish);
    const xs = Array.from({ length: t.vertexCount }, (_, k) => t.positions[k * 3]);
    const zs = Array.from({ length: t.vertexCount }, (_, k) => t.positions[k * 3 + 2]);
    expect(Math.min(...xs)).toBeCloseTo(-2.5, 9);
    expect(Math.max(...xs)).toBeCloseTo(2.5, 9);
    expect(Math.min(...zs)).toBeCloseTo(-2.5, 9);
    expect(Math.max(...zs)).toBeCloseTo(2.5, 9);
  });

  it('todos los triángulos miran hacia arriba y las normales son unitarias', () => {
    for (const [id, map] of maps) {
      const t = buildTerrain(map);
      for (let k = 0; k < t.indices.length; k += 3) {
        const [a, b, c] = [t.indices[k], t.indices[k + 1], t.indices[k + 2]].map((i) => [t.positions[i * 3], t.positions[i * 3 + 1], t.positions[i * 3 + 2]]);
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const ny = uz * vx - ux * vz;
        expect(ny, `${id}: triángulo ${k / 3} boca abajo`).toBeGreaterThan(0);
        void uy; void vy;
      }
      for (let k = 0; k < t.vertexCount; k++) {
        const len = Math.hypot(t.normals[k * 3], t.normals[k * 3 + 1], t.normals[k * 3 + 2]);
        expect(len).toBeCloseTo(1, 5);
        expect(t.normals[k * 3 + 1]).toBeGreaterThan(0.9);
      }
    }
  });

  it('el relieve no pasa de ±RELIEF y el suelo plano (camino, piedra, edificios) queda a y = 0', () => {
    for (const [id, map] of maps) {
      const t = buildTerrain(map);
      for (let k = 0; k < t.vertexCount; k++) {
        const y = t.positions[k * 3 + 1];
        expect(Math.abs(y), `${id}: relieve`).toBeLessThanOrEqual(RELIEF + 1e-6);
      }
    }
    // En la prueba, el camino y su entorno inmediato están planos
    const t = buildTerrain(meadowish);
    const nx = 5 * SUBDIV + 1;
    // vértice del centro de la casilla de camino (2,1): i = 2*2+1, j = 1*2+1
    expect(t.positions[(5 + 3 * nx) * 3 + 1]).toBe(0);
  });

  it('los colores son finitos, entre 0 y 1 y con alfa 1', () => {
    for (const [id, map] of maps) {
      const t = buildTerrain(map);
      for (let k = 0; k < t.vertexCount; k++) {
        for (let c = 0; c < 3; c++) {
          const v = t.colors[k * 4 + c];
          expect(Number.isFinite(v), id).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
        expect(t.colors[k * 4 + 3]).toBe(1);
      }
    }
  });

  it('entre dos suelos distintos el color pasa por un tono intermedio (transición suave)', () => {
    const map = parseMap('transición', ['.......', '.......', '...:...', '.......', '.......']);
    const t = buildTerrain(map);
    const nx = 7 * SUBDIV + 1;
    const grass = tileGroundColor('grass', 'grass');
    const path = tileGroundColor('path', 'grass');
    // fila de vértices a la altura del centro de la casilla de camino: j = 2*2+1; de la hierba (i=1) al camino (i=7)
    const row = (i: number) => t.colors[(i + 5 * nx) * 4]; // canal rojo
    expect(Math.abs(row(1) - grass[0])).toBeLessThan(0.05); // hierba (con su leve moteado)
    expect(row(7)).toBeCloseTo(path[0], 5); // centro del camino, sin moteado
    const edge = row(6); // borde entre hierba y camino: mezcla de las dos
    expect(edge).toBeGreaterThan(Math.min(grass[0], path[0]));
    expect(edge).toBeLessThan(Math.max(grass[0], path[0]));
  });
});

describe('suelos', () => {
  it('el suelo de fondo sigue la misma regla que el dibujo clásico', () => {
    expect(baseGround(parseMap('h', ['...', '...', '...']))).toBe('grass');
    expect(baseGround(parseMap('n', ['...', '.;.', '...']))).toBe('snow');
    expect(baseGround(parseMap('p', ['...', '.=.', '...']))).toBe('snow');
    expect(baseGround(parseMap('d', ['...', '.d.', '...']))).toBe('dune');
    expect(baseGround(parseMap('l', ['.;.', '.L.', '...']))).toBe('scorch');
    expect(baseGround(parseMap('r', ['...', '.r.', '...']))).toBe('scorch');
  });

  it('cada casilla de suelo del terreno tiene color propio y las demás usan el suelo de fondo', () => {
    for (const tile of TERRAIN_TILES) {
      expect(tileGroundColor(tile, 'grass')).not.toEqual(tileGroundColor('tree', 'grass'));
    }
    expect(tileGroundColor('tree', 'snow')).toEqual(tileGroundColor('snow', 'grass'));
  });

  it('el camino y lo construido son planos; el suelo natural admite relieve', () => {
    const flat: Tile[] = ['path', 'stone', 'wall', 'tower', 'banner', 'ember', 'gate', 'water', 'lava', 'ice'];
    for (const t of flat) expect(tileRelief(t), t).toBe(0);
    for (const t of ['grass', 'snow', 'dune', 'ash', 'tree', 'rock'] as Tile[]) expect(tileRelief(t), t).toBeGreaterThan(0);
  });
});
