import { describe, expect, it } from 'vitest';
import { PIECE_IDS } from '@/engine/models/catalog';
import { MODELLED_TILES, groupByPiece, instanceMatrices, placeScenery, placementMatrix, tileNoise, treeStyle } from '@/engine/models/placements';
import { ZONES } from '@/world/zones';
import { parseMap, tileToWorld, type WorldMapData } from '@/world/map';

const maps = Object.values(ZONES).map((z) => [z.id, z.map] as const);

const small = (): WorldMapData => parseMap('prueba', ['#####', '#...#', '#.o.#', '#.#.#', '#####']);

describe('tileNoise', () => {
  it('es estable y está entre 0 y 1', () => {
    for (let i = 0; i < 200; i++) {
      const v = tileNoise(i, i * 3, i % 5);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      expect(tileNoise(i, i * 3, i % 5)).toBe(v);
    }
    expect(tileNoise(1, 2, 0)).not.toBe(tileNoise(2, 1, 0));
  });
});

describe('placeScenery', () => {
  it('es determinista: el mismo mapa da siempre las mismas piezas', () => {
    for (const [, map] of maps) expect(placeScenery(map)).toEqual(placeScenery(map));
  });

  it('solo usa piezas del catálogo y números finitos', () => {
    for (const [id, map] of maps) {
      for (const p of placeScenery(map)) {
        expect(PIECE_IDS, `${id}: ${p.piece}`).toContain(p.piece);
        for (const n of [p.x, p.y, p.z, p.rotY, p.scale]) expect(Number.isFinite(n)).toBe(true);
        expect(p.scale).toBeGreaterThan(0.8);
        expect(p.scale).toBeLessThan(1.6);
      }
    }
  });

  it('cada pieza queda dentro de su casilla (o de su vecina inmediata, en los árboles del borde)', () => {
    for (const [id, map] of maps) {
      const tiles = new Set<string>();
      map.tiles.forEach((row, tz) => row.forEach((t, tx) => MODELLED_TILES.has(t) && tiles.add(`${tx},${tz}`)));
      for (const p of placeScenery(map)) {
        const tx = Math.round(p.x - tileToWorld(map, 0, 0).x);
        const tz = Math.round(p.z - tileToWorld(map, 0, 0).z);
        expect(tiles.has(`${tx},${tz}`), `${id}: pieza fuera de una casilla con modelo (${tx},${tz})`).toBe(true);
      }
    }
  });

  it('un árbol interior es una pieza y uno del borde son dos; una roca es una', () => {
    const map = small();
    const placed = placeScenery(map);
    const edgeTrees = 16; // el marco de 5×5
    const inner = 1; // el árbol de (2,3)
    const rocks = 1;
    expect(placed.filter((p) => p.piece !== 'rock-a')).toHaveLength(edgeTrees * 2 + inner);
    expect(placed.filter((p) => p.piece === 'rock-a')).toHaveLength(rocks);
  });

  it('las casillas sin modelo no generan piezas', () => {
    expect(placeScenery(parseMap('vacío', ['...', '.W.', '...']))).toEqual([]);
  });

  it('cubre todas las casillas de árbol y de roca de los 20 mapas (nada se queda sin dibujar)', () => {
    for (const [id, map] of maps) {
      let trees = 0;
      let rocks = 0;
      map.tiles.forEach((row) => row.forEach((t) => (t === 'tree' ? trees++ : t === 'rock' ? rocks++ : 0)));
      const placed = placeScenery(map);
      expect(placed.filter((p) => p.piece === 'rock-a').length, `${id}: rocas`).toBe(rocks);
      expect(placed.filter((p) => p.piece !== 'rock-a').length, `${id}: árboles`).toBeGreaterThanOrEqual(trees);
    }
  });
});

describe('treeStyle', () => {
  it('pinos en mapas helados o de piedra y copa redonda en el resto (y con lava, redonda)', () => {
    expect(treeStyle(small())).toBe('tree-round-a');
    expect(treeStyle(parseMap('nieve', ['...', '.;.', '...']))).toBe('tree-pine-a');
    expect(treeStyle(parseMap('piedra', ['...', '.=.', '...']))).toBe('tree-pine-a');
    expect(treeStyle(parseMap('lava', ['.;.', '.L.', '...']))).toBe('tree-round-a');
  });
});

describe('groupByPiece e instanceMatrices', () => {
  it('agrupa por pieza sin perder ninguna', () => {
    const placed = placeScenery(small());
    const groups = groupByPiece(placed);
    expect([...groups.values()].reduce((n, l) => n + l.length, 0)).toBe(placed.length);
    expect([...groups.keys()].sort()).toEqual(['rock-a', 'tree-round-a']);
  });

  it('la matriz lleva escala, giro en Y y posición (por columnas)', () => {
    const m = placementMatrix({ piece: 'rock-a', x: 3, y: 0, z: -2, rotY: 90, scale: 2 });
    expect(m[12]).toBe(3);
    expect(m[13]).toBe(0);
    expect(m[14]).toBe(-2);
    expect(m[5]).toBe(2);
    // Girar 90° mueve el eje X local hacia -Z, con escala 2
    expect(m[0]).toBeCloseTo(0, 9);
    expect(m[2]).toBeCloseTo(-2, 9);
    expect(m[15]).toBe(1);
  });

  it('el búfer de instancias son 16 números por pieza', () => {
    const placed = placeScenery(small());
    const buf = instanceMatrices(placed);
    expect(buf).toBeInstanceOf(Float32Array);
    expect(buf.length).toBe(placed.length * 16);
    expect(buf[12]).toBeCloseTo(placed[0].x, 5);
  });
});
