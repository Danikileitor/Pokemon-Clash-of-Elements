import { describe, expect, it } from 'vitest';
import { PIECE_IDS } from '@/engine/models/catalog';
import { ELECTRIC_MAPS, HOUSE_SIZE, MODELLED_TILES, groupByPiece, instanceMatrices, placeAll, placeBuildings, placeDecor, placeScenery, placementMatrix, rockStyle, tileNoise, treeStyle } from '@/engine/models/placements';
import { ZONES } from '@/world/zones';
import { parseMap, tileToWorld, type WorldMapData } from '@/world/map';
import { effectiveMap, isGate, type ObjectDef } from '@/world/objects';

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
      expect(placed.filter((p) => p.piece === rockStyle(map)).length, `${id}: rocas`).toBe(rocks);
      expect(placed.filter((p) => p.piece.startsWith('tree-')).length, `${id}: árboles`).toBeGreaterThanOrEqual(trees);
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

  it('árboles muertos donde hay ruinas', () => {
    expect(treeStyle(parseMap('ruinas', ['...', '.r.', '...']))).toBe('tree-dead-a');
    expect(treeStyle(ZONES.camino_grieta.map)).toBe('tree-dead-a');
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

describe('placeBuildings', () => {
  const village = parseMap('aldea', ['...........', '.WWWW......', '.WWWW..WWWW', '.WWWW..WWWW', '.......WWWW', '...........']);

  it('una casa por cada rectángulo de 4×3, centrada en él y de cara al sur', () => {
    const { placements, covered } = placeBuildings(village);
    expect(placements).toHaveLength(2);
    expect(covered.size).toBe(2 * HOUSE_SIZE.w * HOUSE_SIZE.h);
    const first = placements[0];
    const a = tileToWorld(village, 1, 1);
    const b = tileToWorld(village, 4, 3);
    expect(first.x).toBeCloseTo((a.x + b.x) / 2, 9);
    expect(first.z).toBeCloseTo((a.z + b.z) / 2, 9);
    expect(first.rotY).toBe(0);
  });

  it('solo cubre casillas de casa; los rectángulos de otro tamaño se quedan para el dibujo clásico', () => {
    const odd = parseMap('raro', ['......', '.WW...', '.WW...', '......']);
    const { placements, covered } = placeBuildings(odd);
    expect(placements).toEqual([]);
    expect(covered.size).toBe(0);
    for (const k of placeBuildings(village).covered) {
      const [tx, tz] = k.split(',').map(Number);
      expect(village.tiles[tz][tx]).toBe('wall');
    }
  });

  it('casa de madera y yeso en general y de piedra donde hay suelo de piedra', () => {
    expect(placeBuildings(village).placements.every((p) => p.piece === 'house-a')).toBe(true);
    const stony = parseMap('vigias', ['=======', '=WWWW==', '=WWWW==', '=WWWW==', '=======']);
    expect(placeBuildings(stony).placements.map((p) => p.piece)).toEqual(['house-b']);
  });

  it('en los 20 mapas todas las casillas de casa quedan cubiertas por una casa', () => {
    for (const [id, map] of maps) {
      let walls = 0;
      map.tiles.forEach((row) => row.forEach((t) => (t === 'wall' ? walls++ : 0)));
      expect(placeBuildings(map).covered.size, `${id}: casas sin modelo`).toBe(walls);
    }
  });
});

describe('placeDecor', () => {
  const ON: Record<string, string[]> = { 'tuft-a': ['grass'], 'flowers-a': ['grass'], 'reeds-a': ['grass'], 'drygrass-a': ['dune'], 'pebbles-a': ['ash'], 'snowmound-a': ['snow'], 'icecrystal-a': ['ice'], 'lilypad-a': ['water'], 'rubble-a': ['ruin'], 'column-a': ['ruin'], 'stormcrystal-a': ['grass', 'dune', 'stone'], 'scorch-a': ['ash'] };

  it('cada adorno va en su suelo, lejos del borde, y de forma determinista', () => {
    for (const [id, map] of maps) {
      const a = placeDecor(map);
      expect(a).toEqual(placeDecor(map));
      for (const p of a) {
        expect(Object.keys(ON), id).toContain(p.piece);
        const o = tileToWorld(map, 0, 0);
        const tx = Math.round(p.x - o.x);
        const tz = Math.round(p.z - o.z);
        expect(ON[p.piece], `${id}: ${p.piece} fuera de su suelo (${map.tiles[tz][tx]})`).toContain(map.tiles[tz][tx]);
        expect(tx > 0 && tz > 0 && tx < map.width - 1 && tz < map.height - 1).toBe(true);
      }
    }
  });

  it('es un adorno ligero: menos de una pieza por cada cuatro casillas donde puede ir', () => {
    for (const [id, map] of maps) {
      let ground = 0;
      map.tiles.forEach((row) => row.forEach((t) => (['grass', 'dune', 'ash', 'snow', 'ice', 'water', 'ruin'].includes(t) || (t === 'stone' && ELECTRIC_MAPS.has(map.name)) ? ground++ : 0)));
      expect(placeDecor(map).length, id).toBeLessThanOrEqual(Math.ceil(ground / 4));
    }
  });

  it('las dunas llevan hierba seca y la ceniza, guijarros', () => {
    const decor = new Set(maps.flatMap(([, m]) => placeDecor(m).map((p) => p.piece)));
    expect(decor.has('drygrass-a')).toBe(true);
    expect(decor.has('pebbles-a')).toBe(true);
  });

  it('hay cañas en las orillas, nenúfares en el agua templada, nieve y cristales en el frío', () => {
    const decor = new Set(maps.flatMap(([, m]) => placeDecor(m).map((p) => p.piece)));
    for (const piece of ['reeds-a', 'lilypad-a', 'snowmound-a', 'icecrystal-a']) expect(decor.has(piece as never), piece).toBe(true);
  });

  it('las cañas solo van junto al agua y los nenúfares nunca en mapas con nieve o hielo', () => {
    for (const [id, map] of maps) {
      const o = tileToWorld(map, 0, 0);
      const frozen = map.tiles.some((r) => r.includes('snow') || r.includes('ice'));
      for (const p of placeDecor(map)) {
        const tx = Math.round(p.x - o.x);
        const tz = Math.round(p.z - o.z);
        if (p.piece === 'reeds-a') {
          const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => map.tiles[tz + dz]?.[tx + dx] === 'water');
          expect(near, `${id}: cañas lejos del agua`).toBe(true);
        }
        if (p.piece === 'lilypad-a') expect(frozen, `${id}: nenúfares en agua helada`).toBe(false);
      }
    }
  });
});

describe('zonas de rayo y ruinas', () => {
  const piecesOf = (id: keyof typeof ZONES) => placeDecor(ZONES[id].map).map((p) => p.piece);

  it('los nombres de los mapas de rayo existen y son los de las zonas de rayo', () => {
    const names = new Set(Object.values(ZONES).map((z) => z.map.name));
    for (const n of ELECTRIC_MAPS) expect(names.has(n), n).toBe(true);
    expect([...ELECTRIC_MAPS].sort()).toEqual([ZONES.trueno, ZONES.cumbre_tormenta, ZONES.llanura, ZONES.santuario_rayo].map((z) => z.map.name).sort());
  });

  it('las ruinas llevan escombros y columnas rotas; el camino de la Grieta, escombros', () => {
    expect(piecesOf('ruinas')).toContain('rubble-a');
    expect(piecesOf('ruinas')).toContain('column-a');
    expect(piecesOf('camino_grieta')).toContain('rubble-a');
  });

  it('cada casilla de ceniza del Santuario del Rayo lleva una losa chamuscada, y en ningún otro mapa', () => {
    const ash = ZONES.santuario_rayo.map.tiles.flat().filter((t) => t === 'ash').length;
    expect(ash).toBeGreaterThan(0);
    expect(piecesOf('santuario_rayo').filter((p) => p === 'scorch-a').length).toBe(ash);
    for (const [id, map] of maps) {
      if (ELECTRIC_MAPS.has(map.name)) continue;
      const all = [...placeDecor(map), ...placeScenery(map)].map((p) => p.piece);
      expect(all, id).not.toContain('scorch-a');
      expect(all, id).not.toContain('stormcrystal-a');
    }
  });

  it('hay cristales de tormenta en las zonas de rayo', () => {
    const all = [ZONES.trueno, ZONES.llanura, ZONES.cumbre_tormenta, ZONES.santuario_rayo].flatMap((z) => placeDecor(z.map).map((p) => p.piece));
    expect(all).toContain('stormcrystal-a');
  });
});

describe('rockStyle y lava', () => {
  it('roca volcánica con lava, de arenisca con dunas y gris en el resto', () => {
    expect(rockStyle(parseMap('l', ['.L.', '.@.', '...']))).toBe('rock-c');
    expect(rockStyle(parseMap('d', ['.d.', '.@.', '...']))).toBe('rock-b');
    expect(rockStyle(parseMap('h', ['...', '.@.', '...']))).toBe('rock-a');
    expect(rockStyle(parseMap('lavayduna', ['.L.', '.d.', '...']))).toBe('rock-c');
    expect(rockStyle(parseMap('nieve', ['.;.', '.@.', '...']))).toBe('rock-d');
    expect(rockStyle(parseMap('hielo', ['.I.', '.@.', '...']))).toBe('rock-d');
    expect(rockStyle(parseMap('ruinas', ['.r.', '.@.', '...']))).toBe('rock-e');
    expect(rockStyle(parseMap('lavayruina', ['.L.', '.r.', '...']))).toBe('rock-c');
  });

  it('cada casilla de lava lleva una losa y cada roca, la de su bioma', () => {
    for (const [id, map] of maps) {
      let lava = 0;
      let rocks = 0;
      map.tiles.forEach((row) => row.forEach((t) => (t === 'lava' ? lava++ : t === 'rock' ? rocks++ : 0)));
      const placed = placeScenery(map);
      expect(placed.filter((p) => p.piece === 'lava-a').length, `${id}: lava`).toBe(lava);
      expect(placed.filter((p) => p.piece === rockStyle(map)).length, `${id}: rocas`).toBe(rocks);
    }
  });
});

describe('placeAll', () => {
  it('reúne escenario, casas y adornos, y solo usa piezas del catálogo', () => {
    for (const [id, map] of maps) {
      const { placements, coveredAt } = placeAll(map);
      expect(placements.length, id).toBe(placeScenery(map).length + placeBuildings(map).placements.length + placeDecor(map).length);
      expect(coveredAt.size).toBe(placeBuildings(map).covered.size);
      for (const p of placements) expect(PIECE_IDS).toContain(p.piece);
    }
  });

  it('todos los tipos de casilla con modelo propio tienen su pieza', () => {
    const tiles = parseMap('todo', ['.:#o*', 'WTF^.']);
    const pieces = new Set(placeScenery(tiles).map((p) => p.piece));
    for (const piece of ['tree-round-a', 'rock-a', 'flowers-a', 'tower-a', 'banner-a', 'brazier-a']) expect(pieces.has(piece as never), piece).toBe(true);
  });

  it('cada verja cerrada es una pieza `gate-a` en su casilla, y al abrirse deja de serlo', () => {
    const { map, objects } = ZONES.santuario_alba as unknown as { map: WorldMapData; objects: ObjectDef[] };
    const gates = objects.filter(isGate);
    expect(gates.length).toBeGreaterThan(0);
    const closed = effectiveMap(map, objects, new Set());
    const placed = placeScenery(closed).filter((p) => p.piece === 'gate-a');
    expect(placed.length).toBe(gates.length);
    for (const g of gates) {
      const { x, z } = tileToWorld(closed, g.tx, g.tz);
      expect(placed.some((p) => p.x === x && p.z === z), g.id).toBe(true);
    }
    const open = effectiveMap(map, objects, new Set(gates.map((g) => g.group)));
    expect(placeScenery(open).filter((p) => p.piece === 'gate-a')).toHaveLength(0);
  });
});
