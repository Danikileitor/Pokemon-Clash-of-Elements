import { describe, expect, it } from 'vitest';
import { BASIN, RELIEF, SKIRT_MARGIN, SKIRT_Y, SUBDIV, TERRAIN_TILES, WATER_Y, baseGround, buildSkirt, buildTerrain, buildWater, tileGroundColor, tileRelief, waterDepths } from '@/engine/models/terrain';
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
        // El relieve decorativo no pasa de ±RELIEF; solo el fondo de las balsas de agua baja más (hasta -BASIN)
        expect(y, `${id}: relieve`).toBeLessThanOrEqual(RELIEF + 1e-6);
        expect(y, `${id}: fondo`).toBeGreaterThanOrEqual(-BASIN - 1e-6);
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
      if (tile === 'water') continue; // el agua no es suelo: tiene su propia superficie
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

describe('agua', () => {
  const lake = parseMap('lago', ['.......', '.~~~~~.', '.~~~~~.', '.~~~~~.', '.......']);

  it('el mapa sin agua no tiene superficie', () => {
    expect(buildWater(meadowish)).toBeNull();
  });

  it('una losa por casilla de agua, a la altura del agua y de cara hacia arriba', () => {
    const w = buildWater(lake)!;
    expect(w.indices.length).toBe(15 * 6);
    for (let k = 0; k < w.vertexCount; k++) {
      expect(w.positions[k * 3 + 1]).toBeCloseTo(WATER_Y, 6);
      expect(w.normals[k * 3 + 1]).toBe(1);
    }
    for (let k = 0; k < w.indices.length; k += 3) {
      const [a, b, c] = [w.indices[k], w.indices[k + 1], w.indices[k + 2]].map((i) => [w.positions[i * 3], w.positions[i * 3 + 2]]);
      expect((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])).toBeGreaterThan(0);
    }
  });

  it('la profundidad crece desde la orilla hacia el centro', () => {
    const d = waterDepths(lake);
    expect(d[1][1]).toBe(1);
    expect(d[2][3]).toBe(2);
    expect(d[2][3]).toBeGreaterThan(d[1][1]);
    expect(d[0][0]).toBe(0);
  });

  it('el agua se aclara junto a la orilla y se oscurece en el centro', () => {
    const big = parseMap('lago grande', ['.........', '.~~~~~~~.', '.~~~~~~~.', '.~~~~~~~.', '.~~~~~~~.', '.~~~~~~~.', '.........']);
    const w = buildWater(big)!;
    const redAt = (x: number, z: number) => {
      for (let k = 0; k < w.vertexCount; k++) {
        if (Math.abs(w.positions[k * 3] - (x - 4.5)) < 1e-6 && Math.abs(w.positions[k * 3 + 2] - (z - 3.5)) < 1e-6) return w.colors[k * 4];
      }
      throw new Error('sin vértice');
    };
    // La esquina de la orilla (1,1) es más clara (más roja en el agua azul) que el centro (4,3)
    expect(redAt(1, 1)).toBeGreaterThan(redAt(4, 3));
  });

  it('el fondo se hunde bajo el agua, plano en tierra firme, y la orilla se oscurece', () => {
    const t = buildTerrain(lake);
    const nx = 7 * SUBDIV + 1;
    const at = (i: number, j: number) => t.positions[(i + j * nx) * 3 + 1];
    // centro de la casilla de agua (3,2): vértice (7,5)
    expect(at(7, 5)).toBeCloseTo(-BASIN, 6);
    expect(at(7, 5)).toBeLessThan(WATER_Y); // el fondo queda bajo la superficie
    // una esquina de tierra lejos del agua no se hunde
    expect(at(0, 0)).toBeGreaterThan(-RELIEF - 1e-6);
    expect(at(1, 1)).toBeGreaterThan(-BASIN);
    // el color de la orilla es más oscuro que el de la hierba lejana
    const col = (i: number, j: number) => t.colors[(i + j * nx) * 4 + 1];
    expect(col(2, 5)).toBeLessThan(col(0, 0));
  });

  it('los 20 mapas con agua tienen una superficie por cada casilla de agua', () => {
    for (const [id, map] of maps) {
      let water = 0;
      map.tiles.forEach((row) => row.forEach((t) => (t === 'water' ? water++ : 0)));
      const w = buildWater(map);
      expect(w ? w.indices.length / 6 : 0, id).toBe(water);
    }
  });
});

describe('piedra en mapas oscuros (#205)', () => {
  const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  it('en los mapas con suelo oscuro la piedra es más apagada que en el resto', () => {
    for (const tile of ['stone', 'tower', 'banner', 'gate'] as const) {
      expect(lum(tileGroundColor(tile, 'scorch'))).toBeLessThan(lum(tileGroundColor(tile, 'snow')));
      expect(tileGroundColor(tile, 'grass')).toEqual(tileGroundColor(tile, 'snow'));
    }
  });
  it('sigue siendo más clara que el suelo oscuro, para que se lea como piedra', () => {
    expect(lum(tileGroundColor('stone', 'scorch'))).toBeGreaterThan(lum(tileGroundColor('ruin', 'scorch')));
    expect(lum(tileGroundColor('stone', 'scorch'))).toBeGreaterThan(lum(tileGroundColor('lava', 'scorch')));
  });
});

describe('marco de suelo (buildSkirt)', () => {
  const maps = Object.values(ZONES).map((z) => ({ id: z.id, map: z.map }));

  it('son cuatro rectángulos de cara hacia arriba, bajo el relieve más bajo', () => {
    for (const { id, map } of maps) {
      const s = buildSkirt(map);
      expect(s.indices.length / 3, id).toBe(8);
      for (let v = 0; v < s.vertexCount; v++) {
        expect(s.positions[v * 3 + 1], id).toBeCloseTo(SKIRT_Y, 5);
        expect(s.normals[v * 3 + 1], id).toBe(1);
      }
      expect(SKIRT_Y).toBeLessThan(-RELIEF);
      for (let t = 0; t < s.indices.length; t += 3) {
        const p = (k: number) => [0, 1, 2].map((c) => s.positions[s.indices[t + k] * 3 + c]);
        const [a, b, c] = [p(0), p(1), p(2)];
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const ny = e1[2] * e2[0] - e1[0] * e2[2];
        expect(ny, `${id} triángulo ${t / 3} mira hacia arriba`).toBeGreaterThan(0);
      }
    }
  });

  it('rodea el mapa por los cuatro lados hasta SKIRT_MARGIN y solo se mete medio metro bajo el borde', () => {
    for (const { id, map } of maps) {
      const s = buildSkirt(map);
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let v = 0; v < s.vertexCount; v++) {
        minX = Math.min(minX, s.positions[v * 3]);
        maxX = Math.max(maxX, s.positions[v * 3]);
        minZ = Math.min(minZ, s.positions[v * 3 + 2]);
        maxZ = Math.max(maxZ, s.positions[v * 3 + 2]);
      }
      expect(minX, id).toBe(-map.width / 2 - SKIRT_MARGIN);
      expect(maxX, id).toBe(map.width / 2 + SKIRT_MARGIN);
      expect(minZ, id).toBe(-map.height / 2 - SKIRT_MARGIN);
      expect(maxZ, id).toBe(map.height / 2 + SKIRT_MARGIN);
      // ningún vértice cae en el interior del mapa más allá del solape (0,5)
      for (let v = 0; v < s.vertexCount; v++) {
        const x = s.positions[v * 3];
        const z = s.positions[v * 3 + 2];
        const inside = Math.abs(x) < map.width / 2 - 0.5 && Math.abs(z) < map.height / 2 - 0.5;
        expect(inside, `${id} vértice ${v}`).toBe(false);
      }
    }
  });

  it('cada lado toma el color medio de su borde (válido y con alfa 1)', () => {
    for (const { id, map } of maps) {
      const s = buildSkirt(map);
      for (let v = 0; v < s.vertexCount; v++) {
        for (let c = 0; c < 3; c++) {
          const x = s.colors[v * 4 + c];
          expect(Number.isFinite(x) && x >= 0 && x <= 1, `${id} color ${v}`).toBe(true);
        }
        expect(s.colors[v * 4 + 3]).toBe(1);
      }
    }
    // El prado tiene hierba en el borde sur: el marco sur es verde (el canal verde domina)
    const m = ZONES.meadow.map;
    const s = buildSkirt(m);
    const southStart = 1 * 4; // segundo rectángulo
    expect(s.colors[southStart * 4 + 1]).toBeGreaterThan(s.colors[southStart * 4]);
    expect(s.colors[southStart * 4 + 1]).toBeGreaterThan(s.colors[southStart * 4 + 2]);
  });
});
