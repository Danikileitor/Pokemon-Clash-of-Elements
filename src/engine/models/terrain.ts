import type { Tile, WorldMapData } from '@/world/map';
import { tileNoise } from '@/engine/models/noise';

/**
 * Terreno del dibujo mejorado: una sola malla con color por vértice que sustituye al suelo plano y a las losetas del
 * dibujo clásico. Los colores de casillas vecinas se mezclan (transiciones suaves) y el suelo natural lleva un relieve
 * decorativo de pocos centímetros. Es solo aspecto: las colisiones y el sprite del jugador siguen contando con un suelo en y = 0.
 */

/** Casillas cuyo suelo dibuja la malla del terreno (el dibujo clásico no las pinta cuando se usa esta malla). */
export const TERRAIN_TILES: ReadonlySet<Tile> = new Set<Tile>(['path', 'ash', 'snow', 'dune', 'ruin', 'stone', 'water']);

/** Cuánto se hunde el fondo de una balsa de agua, en casillas (el fondo no se ve: lo cubre la superficie). */
export const BASIN = 0.12;

/** Altura de la superficie del agua: un poco por debajo del suelo. */
export const WATER_Y = -0.04;

/** Subdivisiones por casilla (2 = un vértice en cada esquina, cada borde y cada centro). */
export const SUBDIV = 2;

/** Altura máxima del relieve, en casillas: el suelo sube o baja como mucho esto. */
export const RELIEF = 0.045;

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hex = (color: string): Rgb => {
  const n = parseInt(color.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255)) as Rgb;
};

type Rgb = [number, number, number];

/** Mismos colores que el dibujo clásico (`COLORS` en WorldMapClassic), para que el cambio de dibujo no cambie el tono. */
const GROUND: Record<string, Rgb> = {
  grass: hex('#4f9a4a'),
  path: hex('#c9b27c'),
  ash: hex('#76727a'),
  dune: hex('#d4b26c'),
  ruin: hex('#4a4654'),
  scorch: hex('#2b2321'),
  snow: hex('#e6edf4'),
  stone: hex('#a3a6b3'),
  /** Piedra de los mapas oscuros (ruinas, lava): más apagada para no quedar como un parche pálido sobre suelo casi negro. */
  stoneDark: hex('#5e5b6b'),
};

/** El suelo «de fondo» del mapa, igual que decide el dibujo clásico. */
export function baseGround(map: WorldMapData): keyof typeof GROUND {
  const has = (t: Tile) => map.tiles.some((row) => row.includes(t));
  const scorched = has('lava');
  if (scorched || has('ruin')) return 'scorch';
  if (has('dune')) return 'dune';
  if (!scorched && (has('snow') || has('stone'))) return 'snow';
  return 'grass';
}

/** Color de suelo de una casilla (las que no son suelo, como árboles o rocas, se apoyan en el suelo de fondo). */
export function tileGroundColor(tile: Tile, base: keyof typeof GROUND): Rgb {
  switch (tile) {
    case 'path':
    case 'ember': // la plaza de los braseros
      return GROUND.path;
    case 'ash':
    case 'dune':
    case 'ruin':
    case 'snow':
      return GROUND[tile];
    case 'stone':
    case 'tower':
    case 'banner':
    case 'gate':
      return base === 'scorch' ? GROUND.stoneDark : GROUND.stone;
    default:
      return GROUND[base];
  }
}

/** Cuánto relieve admite el suelo de cada casilla (0 = plano). Caminos, piedra y los pies de las construcciones, planos. */
export function tileRelief(tile: Tile): number {
  switch (tile) {
    case 'grass':
    case 'tree':
    case 'rock':
    case 'flower':
    case 'snow':
      return 1;
    case 'dune':
      return 1.3;
    case 'ash':
      return 0.8;
    case 'ruin':
      return 0.5;
    default:
      return 0; // path, stone, wall, tower, banner, ember, gate, water, lava, ice
  }
}

/** Color del barro de la orilla (lineal), que se oscurece según lo cerca del agua que esté. */
const BANK: Rgb = hex('#8a7a55');

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Ruido de valores suave (0 a 1) sobre una rejilla de vértices: lomas anchas más un temblor fino. */
function relief(i: number, j: number): number {
  const sample = (gi: number, gj: number, ch: number) => tileNoise(gi + 4096, gj + 4096, 8 + ch);
  const wide = (cell: number, ch: number) => {
    const fi = i / cell;
    const fj = j / cell;
    const i0 = Math.floor(fi);
    const j0 = Math.floor(fj);
    const u = smooth(fi - i0);
    const v = smooth(fj - j0);
    const a = sample(i0, j0, ch);
    const b = sample(i0 + 1, j0, ch);
    const c = sample(i0, j0 + 1, ch);
    const d = sample(i0 + 1, j0 + 1, ch);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return wide(6, 0) * 0.7 + wide(2.5, 1) * 0.3;
}

export interface TerrainMesh {
  vertexCount: number;
  /** x, y, z por vértice. */
  positions: Float32Array;
  normals: Float32Array;
  /** r, g, b, a por vértice, en espacio lineal. */
  colors: Float32Array;
  indices: Uint32Array;
}

/**
 * Malla del terreno de un mapa. Vértices en una rejilla de `SUBDIV` por casilla; cada vértice toma:
 *  - su color, mezcla de las casillas que lo rodean (más un leve moteado), de ahí las transiciones suaves;
 *  - su altura, relieve decorativo atenuado a 0 si alguna de esas casillas es plana (caminos, piedra, edificios).
 */
export function buildTerrain(map: WorldMapData): TerrainMesh {
  const { width, height } = map;
  const nx = width * SUBDIV + 1;
  const nz = height * SUBDIV + 1;
  const base = baseGround(map);
  const vertexCount = nx * nz;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4);
  const heights = new Float32Array(vertexCount);

  const tileAt = (tx: number, tz: number): Tile | null =>
    tx < 0 || tz < 0 || tx >= width || tz >= height ? null : map.tiles[tz][tx];

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      // Casillas que tocan este vértice: una (centro), dos (borde) o cuatro (esquina)
      const txs = i % SUBDIV === 0 ? [i / SUBDIV - 1, i / SUBDIV] : [Math.floor(i / SUBDIV)];
      const tzs = j % SUBDIV === 0 ? [j / SUBDIV - 1, j / SUBDIV] : [Math.floor(j / SUBDIV)];
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      let flat = false;
      let wet = 0;
      for (const tz of tzs) {
        for (const tx of txs) {
          const tile = tileAt(tx, tz);
          if (!tile) continue; // fuera del mapa
          const c = tileGroundColor(tile, base);
          r += c[0];
          g += c[1];
          b += c[2];
          n++;
          if (tileRelief(tile) === 0) flat = true;
          if (tile === 'water') wet++;
        }
      }
      if (n === 0) {
        n = 1;
        [r, g, b] = GROUND[base];
      }
      const k = i + j * nx;
      // Moteado: el suelo natural varía un poco de tono para no verse plano
      const rel = relief(i, j);
      const speckle = 0.94 + tileNoise(i, j, 20) * 0.12 + (rel - 0.5) * 0.12;
      const natural = !flat;
      const f = natural ? speckle : 1;
      let cr = (r / n) * f;
      let cg = (g / n) * f;
      let cb = (b / n) * f;
      const wetness = wet / n;
      if (wetness > 0) {
        // Orilla: el suelo junto al agua se oscurece y se vuelve barro; el fondo, aún más oscuro
        const mud = 0.45 + wetness * 0.25;
        const t = Math.min(1, wetness * 1.3);
        cr += (BANK[0] * mud - cr) * t;
        cg += (BANK[1] * mud - cg) * t;
        cb += (BANK[2] * mud - cb) * t;
      }
      colors[k * 4] = cr;
      colors[k * 4 + 1] = cg;
      colors[k * 4 + 2] = cb;
      colors[k * 4 + 3] = 1;
      // Relieve: ±RELIEF, solo donde todo lo que rodea al vértice lo admite
      let amount = 1;
      for (const tz of tzs) for (const tx of txs) {
        const tile = tileAt(tx, tz);
        if (tile) amount = Math.min(amount, tileRelief(tile));
      }
      heights[k] = natural ? (rel - 0.5) * 2 * RELIEF * amount : 0 - BASIN * wetness;
      positions[k * 3] = i / SUBDIV - width / 2;
      positions[k * 3 + 1] = heights[k];
      positions[k * 3 + 2] = j / SUBDIV - height / 2;
    }
  }

  // Normales por diferencias centrales de la altura (suaves, sin costuras)
  const normals = new Float32Array(vertexCount * 3);
  const step = 1 / SUBDIV;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const hl = heights[Math.max(i - 1, 0) + j * nx];
      const hr = heights[Math.min(i + 1, nx - 1) + j * nx];
      const hd = heights[i + Math.max(j - 1, 0) * nx];
      const hu = heights[i + Math.min(j + 1, nz - 1) * nx];
      const dx = (hr - hl) / ((Math.min(i + 1, nx - 1) - Math.max(i - 1, 0)) * step);
      const dz = (hu - hd) / ((Math.min(j + 1, nz - 1) - Math.max(j - 1, 0)) * step);
      const len = Math.hypot(dx, 1, dz);
      const k = (i + j * nx) * 3;
      normals[k] = -dx / len;
      normals[k + 1] = 1 / len;
      normals[k + 2] = -dz / len;
    }
  }

  // Dos triángulos por celda, de cara hacia arriba (sentido antihorario visto desde +Y)
  const indices = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let t = 0;
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = i + j * nx;
      const b = i + (j + 1) * nx;
      const c = i + 1 + j * nx;
      const d = i + 1 + (j + 1) * nx;
      indices[t++] = a;
      indices[t++] = b;
      indices[t++] = c;
      indices[t++] = c;
      indices[t++] = b;
      indices[t++] = d;
    }
  }
  return { vertexCount, positions, normals, colors, indices };
}

/** Distancia (en casillas, en cruz) de cada casilla de agua a la tierra más cercana: 1 junto a la orilla, más cuanto más al centro. */
export function waterDepths(map: WorldMapData): number[][] {
  const { width, height } = map;
  const depth = map.tiles.map((row) => row.map((t) => (t === 'water' ? Infinity : 0)));
  const queue: [number, number][] = [];
  depth.forEach((row, z) => row.forEach((d, x) => d === 0 && queue.push([x, z])));
  for (let q = 0; q < queue.length; q++) {
    const [x, z] = queue[q];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= width || nz >= height) continue;
      if (depth[nz][nx] === Infinity) {
        depth[nz][nx] = depth[z][x] + 1;
        queue.push([nx, nz]);
      }
    }
  }
  return depth;
}

const SHALLOW = hex('#6cc3dd');
const DEEP = hex('#2d6db4');
const FOAM = hex('#dff4fa');

/**
 * Superficie del agua: una losa por casilla de agua, un poco por debajo del suelo. El color pasa de verde-azulado claro
 * junto a la orilla (con una espuma pálida) a azul profundo hacia el centro, mezclándose entre casillas vecinas.
 * Devuelve `null` si el mapa no tiene agua.
 */
export function buildWater(map: WorldMapData): TerrainMesh | null {
  const { width, height } = map;
  const depth = waterDepths(map);
  const wetTile = (tx: number, tz: number) => map.tiles[tz]?.[tx] === 'water';
  const quads: [number, number][] = [];
  map.tiles.forEach((row, tz) => row.forEach((t, tx) => t === 'water' && quads.push([tx, tz])));
  if (quads.length === 0) return null;

  const vx = width + 1;
  const used = new Map<number, number>();
  const order: number[] = [];
  for (const [tx, tz] of quads) {
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const key = tx + dx + (tz + dz) * vx;
      if (!used.has(key)) {
        used.set(key, order.length);
        order.push(key);
      }
    }
  }
  const positions = new Float32Array(order.length * 3);
  const normals = new Float32Array(order.length * 3);
  const colors = new Float32Array(order.length * 4);
  order.forEach((key, n) => {
    const i = key % vx;
    const j = Math.floor(key / vx);
    // Profundidad media de las casillas de agua que tocan esta esquina
    let sum = 0;
    let count = 0;
    for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) {
      if (wetTile(i + dx, j + dz)) {
        sum += depth[j + dz][i + dx];
        count++;
      }
    }
    const d = sum / Math.max(count, 1);
    const t = Math.min(1, Math.max(0, (d - 1) / 3));
    const foam = Math.max(0, 1.25 - d) * 0.9;
    for (let c = 0; c < 3; c++) {
      const base = SHALLOW[c] + (DEEP[c] - SHALLOW[c]) * t;
      colors[n * 4 + c] = base + (FOAM[c] - base) * foam;
    }
    colors[n * 4 + 3] = 1;
    positions[n * 3] = i - width / 2;
    positions[n * 3 + 1] = WATER_Y;
    positions[n * 3 + 2] = j - height / 2;
    normals[n * 3 + 1] = 1;
  });
  const indices = new Uint32Array(quads.length * 6);
  quads.forEach(([tx, tz], q) => {
    const a = used.get(tx + tz * vx)!;
    const b = used.get(tx + (tz + 1) * vx)!;
    const c = used.get(tx + 1 + tz * vx)!;
    const d = used.get(tx + 1 + (tz + 1) * vx)!;
    indices.set([a, b, c, c, b, d], q * 6);
  });
  return { vertexCount: order.length, positions, normals, colors, indices };
}

/** Cuánto se extiende el marco de suelo por fuera del mapa (en casillas) y a qué altura queda (bajo el relieve más bajo). */
export const SKIRT_MARGIN = 48;
export const SKIRT_Y = -0.06;
/** Cuánto se mete el marco bajo el borde del mapa, para que no quede rendija. */
const SKIRT_OVERLAP = 0.5;

/**
 * Un marco de suelo plano alrededor del mapa, del color medio de cada borde. Sin él, la cámara ve el cielo (color de
 * fondo) pasado el límite del terreno, como una banda clara. Con la niebla del ambiente se funde con el horizonte.
 * Son cuatro rectángulos (norte, sur, oeste y este), de cara hacia arriba.
 */
export function buildSkirt(map: WorldMapData): TerrainMesh {
  const { width, height } = map;
  const base = baseGround(map);
  const avg = (tiles: readonly Tile[]): Rgb => {
    let r = 0;
    let g = 0;
    let b = 0;
    for (const t of tiles) {
      const c = tileGroundColor(t, base);
      r += c[0];
      g += c[1];
      b += c[2];
    }
    const n = Math.max(1, tiles.length);
    return [r / n, g / n, b / n];
  };
  const north = avg(map.tiles[0]);
  const south = avg(map.tiles[height - 1]);
  const west = avg(map.tiles.map((row) => row[0]));
  const east = avg(map.tiles.map((row) => row[width - 1]));

  const x0 = -width / 2;
  const x1 = width / 2;
  const z0 = -height / 2;
  const z1 = height / 2;
  const M = SKIRT_MARGIN;
  const o = SKIRT_OVERLAP;
  // [xa, za, xb, zb, color], con xa < xb y za < zb
  const quads: [number, number, number, number, Rgb][] = [
    [x0 - M, z0 - M, x1 + M, z0 + o, north],
    [x0 - M, z1 - o, x1 + M, z1 + M, south],
    [x0 - M, z0 + o, x0 + o, z1 - o, west],
    [x1 - o, z0 + o, x1 + M, z1 - o, east],
  ];
  const vertexCount = quads.length * 4;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4);
  const indices = new Uint32Array(quads.length * 6);
  quads.forEach(([xa, za, xb, zb, c], q) => {
    const corners = [
      [xa, za],
      [xb, za],
      [xb, zb],
      [xa, zb],
    ];
    corners.forEach(([x, z], k) => {
      const v = q * 4 + k;
      positions.set([x, SKIRT_Y, z], v * 3);
      normals.set([0, 1, 0], v * 3);
      colors.set([c[0], c[1], c[2], 1], v * 4);
    });
    const a = q * 4;
    indices.set([a, a + 3, a + 2, a, a + 2, a + 1], q * 6);
  });
  return { vertexCount, positions, normals, colors, indices };
}
