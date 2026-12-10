/**
 * Mapas del mundo: una cuadrícula de texto donde cada carácter es una casilla de 1×1 unidades.
 *   .  hierba      :  camino      #  árbol (bloquea)      ~  agua (bloquea)
 *   o  roca (bloquea)             *  flores (decoración)  @  punto de salida (sobre camino)
 * El mapa se centra en el origen del mundo: la casilla (0,0) es la esquina noroeste.
 */

export type Tile = 'grass' | 'path' | 'tree' | 'water' | 'rock' | 'flower';

export interface WorldMapData {
  name: string;
  width: number;
  height: number;
  /** tiles[z][x] */
  tiles: Tile[][];
  /** Casilla de salida del jugador. */
  spawn: { tx: number; tz: number };
}

const LEGEND: Record<string, Tile> = {
  '.': 'grass',
  ':': 'path',
  '#': 'tree',
  '~': 'water',
  o: 'rock',
  '*': 'flower',
  '@': 'path',
};

export function parseMap(name: string, rows: string[]): WorldMapData {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  let spawn: WorldMapData['spawn'] | null = null;

  const tiles = rows.map((row, tz) => {
    if (row.length !== width) {
      throw new Error(`Mapa «${name}»: la fila ${tz} mide ${row.length} y debería medir ${width}.`);
    }
    return Array.from(row, (ch, tx) => {
      const tile = LEGEND[ch];
      if (!tile) throw new Error(`Mapa «${name}»: carácter desconocido «${ch}» en (${tx}, ${tz}).`);
      if (ch === '@') spawn = { tx, tz };
      return tile;
    });
  });

  return { name, width, height, tiles, spawn: spawn ?? { tx: width >> 1, tz: height >> 1 } };
}

/** Centro de una casilla en coordenadas de mundo. */
export const tileToWorld = (map: WorldMapData, tx: number, tz: number) => ({
  x: tx - map.width / 2 + 0.5,
  z: tz - map.height / 2 + 0.5,
});

/** Tipo de casilla en un punto del mundo (null fuera del mapa). */
export const tileAt = (map: WorldMapData, x: number, z: number): Tile | null =>
  map.tiles[Math.floor(z + map.height / 2)]?.[Math.floor(x + map.width / 2)] ?? null;

/** Prado inicial: la primera zona del juego (el nombre definitivo llegará con la historia). */
export const MEADOW = parseMap('Prado inicial', [
  '############################',
  '#..........o...o...........#',
  '#.####..*..o.:*o...~~~~....#',
  '#.####...##o.:.o..~~~~~~...#',
  '#.####...##.*:...~~~~~~~~..#',
  '#........##*.:*..~~~~~~~~..#',
  '#............:.o..~~~~~~...#',
  '#...*........:...*.~~~~....#',
  '#.**....oo...:.............#',
  '#............:......o......#',
  '#..::::::::::::::::::::::..#',
  '#............:........####.#',
  '#...*........:........####.#',
  '#..####......:..###*..####.#',
  '#..####....o.:*.###...####.#',
  '#..####......:..###........#',
  '#..####......@..###........#',
  '#......o.....:..........o..#',
  '#.**.........:.............#',
  '############:::#############',
]);

/** Sendero de las Brasas: el camino hacia el sur que sale del Prado Albor, rumbo a la Aldea de Ceniza. */
export const SENDERO = parseMap('Sendero de las Brasas', [
  '############:::#############',
  '#............::............#',
  '#...###....*.@:......#.#...#',
  '#...####.....::o....###.#..#',
  '#..#.###.....::.....####...#',
  '#..##.##.....::*.....####..#',
  '#...##.......:::....*.##...#',
  '#.....#.#......::..........#',
  '#.....##........:::........#',
  '#.....###........::........#',
  '#...~~~~.........::.o.###..#',
  '#..~~~~~~........::...####.#',
  '#..~~~~~~..o.....::*.#.###.#',
  '#..~~~~~~........::..##.##.#',
  '#...~~~~........:::...##...#',
  '#..*..........:::..........#',
  '#.......o...:::...o........#',
  '#.........:::..........o...#',
  '#...##....::...............#',
  '#.##.##..*::...............#',
  '#.###.#...::..o............#',
  '#.####....::.......~~~~~...#',
  '#..###....::*......~~~~~.*.#',
  '#.........::.......~~~~~...#',
  '#....o....::...............#',
  '#.....##...::...*....##....#',
  '#...##.##...::.....##.##...#',
  '#...###.#....::....###.#...#',
  '#...####.....::....####....#',
  '############:::#############',
]);
