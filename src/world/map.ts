/**
 * Mapas del mundo: una cuadrícula de texto donde cada carácter es una casilla de 1×1 unidades.
 *   .  hierba      :  camino      #  árbol (bloquea)      ~  agua (bloquea)
 *   o  roca (bloquea)             *  flores (decoración)  @  punto de salida (sobre camino)
 *   ,  ceniza (suelo de la aldea, sin encuentros)  W  muro de casa (bloquea)  ^  brasero (bloquea)
 *   ;  nieve (suelo del camino helado, con encuentros)
 *   =  losa de piedra (suelo del Paso de los Vigías, sin encuentros)  T  torre (bloquea)  F  estandarte (bloquea)
 *   L  lava (bloquea)   I  hielo (resbala, sin encuentros)
 *   d  duna (arena de la Ruta de la Ceniza, con encuentros)
 *   r  suelo en ruinas (el patio de la Torre Ceniza, con encuentros)
 * Las casillas dinámicas de las pruebas (verjas que se abren, lava o agua que se vuelven pisables) no tienen carácter:
 * las pone `objects.ts` encima del mapa.
 * El mapa se centra en el origen del mundo: la casilla (0,0) es la esquina noroeste.
 */

export type Tile = 'grass' | 'path' | 'tree' | 'water' | 'rock' | 'flower' | 'ash' | 'wall' | 'ember' | 'snow' | 'stone' | 'tower' | 'banner' | 'lava' | 'ice' | 'gate' | 'dune' | 'ruin';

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
  ',': 'ash',
  W: 'wall',
  '^': 'ember',
  ';': 'snow',
  '=': 'stone',
  T: 'tower',
  F: 'banner',
  L: 'lava',
  I: 'ice',
  d: 'dune',
  r: 'ruin',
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
  '.............:......o.......',
  ':..::::::::::::::::::::::..:',
  '.............:........####..',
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

/** Aldea de Ceniza: el primer pueblo de la Manada de las Brasas. */
export const ALDEA = parseMap('Aldea de Ceniza', [
  '############:::#############',
  '#............::............#',
  '#..,,,,,,,,,,@:,,,,,,,,,,..#',
  '#..,,,,,,,,,,::,,,,,,,,,,..#',
  '#..,,WWWW,,,,::,,,,WWWW,,..#',
  '#..,,WWWW,,,,::,,,,WWWW,,..#',
  '#..,,WWWW,,,,::,,,,WWWW,,..#',
  '#..,,,,,,,,,,::,,,,,,,,,,..#',
  '#.o,,,,,,,,,,::,,,,,,,,,,o.#',
  '#..,,,,,,,,,,::,,,,,,,,,,..#',
  '#..,,,,,,,,,,::,,,,,,,,,,..#',
  '#..,,,,,^::::::::::^,,,,,..#',
  ':..,,,,,:::::^^:::::::::::::',
  ':..,,,,,::::::::::::::::::::',
  ':..,,,,,::::::::::::::::::::',
  '#..,,,,,^::::::::::^,,,,,..#',
  '#.o,,,,,,,,,,,,,,,,,,,,,,o.#',
  '#..,,,,,,,,,,,,,,,,,,,,,,..#',
  '#..,,WWWW,,,,,,,,,,WWWW,,..#',
  '#..,,WWWW,,,,,,,,,,WWWW,,..#',
  '#..,,WWWW,,,,,,,,,,WWWW,,..#',
  '#..,,,,,,,,,,,,,,,,,,,,,,..#',
  '#............::............#',
  '#############::#############',
]);

/** Camino de Escarcha: la ruta de nieve y roca que sube de la Aldea de Ceniza al Paso de los Vigías. */
export const CAMINO = parseMap('Camino de Escarcha', [
  '##################################',
  '#;;;;;;##;;;;;;;;;;;;;;;;;;;;;;;;#',
  '#;####;##;;;~~~~;;;;;;;;;;#####;;#',
  '#;####;##;;~~~~~~;;;;;;;;;#####;;#',
  '#;####;;;;;~~~~~~;;;;;;;;;#####;;#',
  '#;####;;;;;~~~~~~;;;oo;;;;;;;;;;;#',
  '#;;;;;;;;;;~~~~~~;;;;o;;;;;;;;;;;#',
  '#;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;#',
  '#;;;;o;;;oo;;;;;;;;;;;;;;;;;o;;;;#',
  '#;;;;;;;;;;;;;;;;o;;;;;;oo;;;;;;;#',
  ':;;;;;;;;;;;;;;;;;:::::::::;;;o;;:',
  '::@::::::::;;;;;;;::::::::::::::::',
  ':::::::::::::::::::;;;;;;;::::::::',
  '#;;;;;;;;;:::::::::;;;;;;;;;;;;;;#',
  '#;;;;;;;;;;;;oo;;;;;;;;;;;;;;###;#',
  '#;#####;;;;;;;;;;;~~~~~;;;;;;###;#',
  '#;#####;;;;;;;;;;;~~~~~###;;;###;#',
  '#;#####;o;;;;;;;;;~~~~~###;;;###;#',
  '#;#####;;;;;;;;;;;~~~~~###;;;###;#',
  '#;#####;;;;;;;;;;;;;;;####;;;###;#',
  '#;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;#',
  '##################################',
]);

/** Paso de los Vigías: el pueblo de piedra y estandartes de los devotos de las Aves, con el Mirador de los Vientos al norte. */
export const VIGIAS = parseMap('Paso de los Vigías', [
  '#############===#############',
  '#oooooT===============Tooooo#',
  '#ooooo===F=========F===ooooo#',
  '#ooooo=================ooooo#',
  '#ooooo===F=========F===ooooo#',
  '#oooooT===============Tooooo#',
  '#oooooFTFTFTFT:TFTFTFTFooooo#',
  '#============:::============#',
  '#==WWWW=====F:::F=====WWWW==#',
  '#==WWWW==T===:::===T==WWWW==#',
  '#==WWWW=====F:::F=====WWWW==#',
  ':::::::::::::::::::::::::::::',
  '::@::::::::::::::::::::::::::',
  ':::::::::::::::::::::::::::::',
  '#============:::============#',
  '#==WWWW=WWWWF:::FWWWW=WWWW==#',
  '#==WWWW=WWWW=:::=WWWW=WWWW==#',
  '#==WWWW=WWWWF:::FWWWW=WWWW==#',
  '#============:::============#',
  '#o=======T==F:::F==T=======o#',
  '#====T=======:::=======T====#',
  '#=o=========F:::F=========o=#',
  '#==o=========:::=========o==#',
  '#############################',
]);

/** Risco del Alba: la ruta de roca y hierba que sube al oeste de la Aldea de Ceniza hacia el santuario de Moltres. */
export const ALBA = parseMap('Risco del Alba', [
  '####:::###########################',
  '#ooo:::oo.ooooooo...ooooooooooooo#',
  '#ooo:::oo.ooooooo...ooooooooooooo#',
  '#oooo:::o.ooooooo...ooooooooooooo#',
  '#oooo:::o...........ooooooooooooo#',
  '#....:::............ooooooooooooo#',
  '#.###:::..........####...........#',
  '#.###:::.*......*.####..####.....#',
  '#.###:::...........###..####.....#',
  '#.###:::::...:::::......####.....#',
  '#......:::::.:::::.:::::::::::::::',
  '#.........::.:::::.::::::::::::@::',
  '#.........::.:::::..........::::::',
  '#..........*.::..................#',
  '#............::...........*......#',
  '#........*...::.......ooooooooooo#',
  '#ooooooo##o..::.......ooooooooooo#',
  '#ooooooo##o::::.......ooooooooooo#',
  '#ooooooo##o::::.......ooooooooooo#',
  '#oooooooooo...........ooooooooooo#',
  '#oooooooooo...........ooooooooooo#',
  '##################################',
]);

/** Santuario del Alba: la plaza de piedra de los cuatro braseros y, tras la verja del norte, el altar de Moltres. */
export const SANTUARIO_ALBA = parseMap('Santuario del Alba', [
  '########################',
  '#####T=F==F==F==F=T#####',
  '#####==============#####',
  '#####==============#####',
  '#####==============#####',
  '##TTTTTTTTT==TTTTTTTTT##',
  '##T==================T##',
  '##=o================o=##',
  '##F==================F##',
  '##====================##',
  '##====================##',
  '##====================##',
  '##F==================F##',
  '##====================##',
  '##====================##',
  '##====================##',
  '##=o================o=##',
  '##T==================T##',
  '##########:@::##########',
  '##########::::##########',
]);

/** Ruta de la Ceniza: dunas de arena oscura y roca que bajan al sur de la Aldea de Ceniza hacia la caldera de Entei. */
export const CENIZA = parseMap('Ruta de la Ceniza', [
  'ooooooooooooo:::oooooooooooooo',
  'ooooooooodddd:@:ddddoooooooooo',
  'ooooooooodddd:::ddddoooooooooo',
  'ooooooooodddd:::ddddoooooooooo',
  'oooooooooddd:::::dddoooooooooo',
  'oooooooooddd:::::ddddddddddddo',
  'oddddddddddd:::::ddd*ddddddddo',
  'odd*ddddd::::::::ddddddddddddo',
  'odddddddd::::::::ddd*ddddddddo',
  'odddooodd::::::::ddddddooooddo',
  'odddoooddddd:::::::ddddooooddo',
  'odddoooddddd:::::::ddddooooddo',
  'oddd*ddddddd:::::::ddddddddddo',
  'oddddddddddd:::::::::::dd:::::',
  'oddddddddddd::::::::::::::::::',
  'oddddddddddd::::::::::::::::::',
  'odddd*dddddd:::::ddddd:::ddddo',
  'oddddddddddd:::::ddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooodddd:::dddddooooooooo',
  'ooooooooooooo:::oooooooooooooo',
]);

/** Caldera de Entei: tres orillas separadas por dos ríos de lava; la prueba tiende las plataformas de roca. */
export const CALDERA = parseMap('Caldera de Entei', [
  'oooooooooooooooooooooooo',
  'oo,,,,,,========,,,,,,oo',
  'oo,o,,,,========,,,,o,oo',
  'oo,,,^,,========,,^,,,oo',
  'oo,,,,,,,,,,,,,,,,,,,,oo',
  'ooLLLLLLLLLLLLLLLLLLLLoo',
  'ooLLLLLLLLLLLLLLLLLLLLoo',
  'oo====================oo',
  'oo==========o======o==oo',
  'oo====================oo',
  'oo====================oo',
  'ooLLLLLLLLLLLLLLLLLLLLoo',
  'ooLLLLLLLLLLLLLLLLLLLLoo',
  'oo,,,,,,,,,,,,,,,,,,,,oo',
  'oo,,,,,,,,,,,,,,,,,,,,oo',
  'oo,,,,,,,,,,,,,,,,,,,,oo',
  'oo,,,,,,,,,,,,,,,,,,,,oo',
  'oo,,,^,,,,,,,,,,,,^,,,oo',
  'oo,,,,,,,,,,,,,,,,,,,,oo',
  'oo,o,,,,,,,@,,,,,,,,o,oo',
  'oo,,,,,,,,::::,,,,,,,,oo',
  'oooooooooo::::oooooooooo',
]);

/** Senda de Escarcha: la ruta de nieve que sube al norte del Mirador de los Vientos hacia la cumbre de Articuno. */
export const ESCARCHA = parseMap('Senda de Escarcha', [
  '#####################:::######',
  '#;;;o#;;;;;;;;;;;#;;o:::;;;;##',
  '#;;;##;;;;o;;;;;;;;;#:::;;;;##',
  '#;;#;;#;#o;;#;#;;;;;;:::#;#;;#',
  '#;;o;;;;;;;;;;;#;o;;#:::##;;o#',
  '#;;o;;;o;;#;;;;;;;;;;:::;;;;;#',
  '##;##;#;;;;##;;;;;;;#:::;#;;##',
  '#;##;;;;;#;#;;;;;;;#;:::;;;;;#',
  '#;#;;;;#;;;;;##;;;##;:::#;;;;#',
  '#;#;;;;;;;;;;;#;;;##;:::#;#;##',
  '#;;;;;;;;;;;;oo;;;#;o:::;;;#;#',
  '#;;;;;:::::::::::::::::::::::#',
  '#;;;;;:::::::::::::::::::::::#',
  '#;;;;;:::::::::::::::::::::::#',
  '#;;;;;:::;;;;;;;;#;;##;#;;;;;#',
  '##;;;;:::;;;;#;;o;;;;;;#;;;;;#',
  '###;;;:::;;;;;#;;;;;;;o;;;o;o#',
  '#;;;;;:::;#;#;#;#;;;;#####;#;#',
  '#;#;#;:::;;;;;;#;#;;;;;;#;;;;#',
  '#;;;;;::::::::::#;;;;o#;;;#;##',
  '#;;;#;::::::::::#;;;;;;;;;;;;#',
  '#;;###::::::::::;;#;#;;#;;#;##',
  '#;;##;;;;#;;;:::;;;;;;#;#;;#;#',
  '#;;;#;;;#;;;#:::;;#;#;;;;##;;#',
  '#;;;o;;;;;;;#:@:;;;#;;;###o;##',
  '#############:::##############',
]);

/** Cumbre de Escarcha: el campo de hielo con la rueda del centro y, tras la verja del norte, el altar de Articuno. */
export const CUMBRE_ESCARCHA = parseMap('Cumbre de Escarcha', [
  '########################',
  '#####T============T#####',
  '#####==============#####',
  '#####=F==========F=#####',
  '#####==============#####',
  '##TTTTTTTTT==TTTTTTTTT##',
  '##====================##',
  '##====================##',
  '##IIIIIIIIIIoIIoIIIIII##',
  '##IIoIIIIIIIIIIIIIIoII##',
  '##IIIIIII======IIIIIII##',
  '##IIIIoII======IIIIIII##',
  '##IIIIIII======IIoIIII##',
  '##IIIIIII======IIIIIII##',
  '##IIoIIIIIIIIIIIIIIoII##',
  '##IIIIIIoIIoIIIIIIIIII##',
  '##====================##',
  '##=o================o=##',
  '##====================##',
  '##########:@::##########',
  '##########::::##########',
  '##########::::##########',
]);

/** Orilla de la Aurora: la ruta de agua y lluvia al oeste del Prado Albor, hacia el santuario de Suicune. */
export const ORILLA = parseMap('Orilla de la Aurora', [
  '####:::#######################',
  '#...:::......................#',
  '#.#.:::..~~~~~~~~............#',
  '#..#:::..~~~~~~~~...~~~~~~...#',
  '#.#.:::..~~~~~~~~...~~~~~~...#',
  '#...:::..~~~~~~~~...~~~~~~...#',
  '#...:::..~~~~~~~~...~~~~~~...#',
  '#...:::.............~~~~~~...#',
  '#...:::...*...o..............#',
  '#..*:::.##..#...........::::::',
  '#...::::::::::::::::::::::@:::',
  '#...:::.................::::::',
  '##...........................#',
  '#.#....o.........##.*.#....#.#',
  '##........................#..#',
  '#.......~~~~~~~............#.#',
  '#.....*.~~~~~~~..............#',
  '#.......~~~~~~~.o.......*....#',
  '#....#..~~~~~~~..............#',
  '#...#...~~~~~~~....~~~~~~~o..#',
  '#....#.............~~~~~~~...#',
  '#..................~~~~~~~...#',
  '#..........o.*...............#',
  '##############################',
]);

/** Santuario de la Aurora: el lago con las tres compuertas y, al norte, el altar de Suicune. */
export const SANTUARIO_AURORA = parseMap('Santuario de la Aurora', [
  '########################',
  '#####T============T#####',
  '#####==============#####',
  '#####=F==========F=#####',
  '#####==============#####',
  '##~~~~~~~~~~~~~~~~~~~~##',
  '##~~~~~~~~~~~~~~~~~~~~##',
  '##====================##',
  '##==*===============*=##',
  '##====================##',
  '##==~~~~~======~~~~~==##',
  '##==~~~~~======~~~~~==##',
  '##==~~~~~==*===~~~~~==##',
  '##====================##',
  '##=o==============o===##',
  '##====================##',
  '##=*======o=======*===##',
  '##====================##',
  '##=o================o=##',
  '##########:@::##########',
  '##########::::##########',
  '##########::::##########',
]);

/** Senda del Trueno: la ruta de lluvia y relámpagos al este del Paso de los Vigías, hacia la cumbre de Zapdos. */
export const TRUENO = parseMap('Senda del Trueno', [
  '######################:::#####',
  '#.....................:::....#',
  '#.....................:::....#',
  '#.#..~~~~~~~..#.......:::....#',
  '#..#.~~~~~~~...#......:::....#',
  '#....~~~~~~~..........:::....#',
  '#.#..~~~~~~~........*.:::.#..#',
  '#.............#.......:::..#.#',
  '#.....*.....o.........:::....#',
  '#.......##.........o..:::.#..#',
  '#.....................:::....#',
  ':::::::::::::::::::::::::....#',
  '::@::::::::::::::::::::::....#',
  ':::::::::::::::::::::::::....#',
  '#...o......................#.#',
  '#.......................*.#..#',
  '##...........................#',
  '#.#..............~~~~~~~.....#',
  '#......#.........~~~~~~~.....#',
  '##....#......#...~~~~~~~....o#',
  '#................~~~~~~~.....#',
  '#..*...#....*............#...#',
  '#.........o..................#',
  '##############################',
]);

/** Cumbre de la Tormenta: la meseta con los cuatro pararrayos y, tras la verja del norte, el altar de Zapdos. */
export const CUMBRE_TORMENTA = parseMap('Cumbre de la Tormenta', [
  '########################',
  '#####T============T#####',
  '#####==============#####',
  '#####=F==========F=#####',
  '#####==============#####',
  '##TTTTTTTTT==TTTTTTTTT##',
  '##====================##',
  '##====================##',
  '##=~~===============~=##',
  '##====================##',
  '##====================##',
  '##===o==========o=====##',
  '##====================##',
  '##====================##',
  '##=~~~==========~~~===##',
  '##====================##',
  '##====================##',
  '##====o========o======##',
  '##=~=============~====##',
  '##########:@::##########',
  '##########::::##########',
  '##########::::##########',
]);

/** Llanura de la Tormenta: la ruta de arena y relámpagos bajos al este del Prado Albor, hacia el santuario de Raikou. */
export const LLANURA = parseMap('Llanura de la Tormenta', [
  '################################',
  '#..............................#',
  '#.....ddddddd.....ddddd........#',
  '#.#...ddddddd.#...ddddd........#',
  '#..#..ddddddd..#..ddddd........#',
  '#.....ddddddd.....ddddd...#....#',
  '#.#...ddddddd.....ddddd........#',
  '#...*.........#.........o....#.#',
  '#...........o..............#...#',
  '::::.o..............*...:::....#',
  '::@::::::::::::::::::::::::....#',
  '::::....................:::....#',
  '#.......................:::dddd#',
  '##......*............o..:::dddd#',
  '#.#.....................:::dddd#',
  '#...ddddddo.............:::dddd#',
  '##..dddddd.....#.ddddd..:::....#',
  '#...dddddd.......ddddd..:::....#',
  '#...dddddd.......ddddd..:::.#..#',
  '#...........#....ddddd..:::..#.#',
  '#..........#.....ddddd..:::....#',
  '#..o.........#..........:::.#..#',
  '#............*........o.:::....#',
  '#.......................:::....#',
]);

/** Santuario del Rayo: la losa con la huella del rayo y los tres postes y, tras la verja del norte, el altar de Raikou. */
export const SANTUARIO_RAYO = parseMap('Santuario del Rayo', [
  '##########################',
  '#####T==============T#####',
  '#####================#####',
  '#####=F============F=#####',
  '#####================#####',
  '##TTTTTTTTTT==TTTTTTTTTT##',
  '##======================##',
  '##=~~================~~=##',
  '##==o==========o=====o==##',
  '##======================##',
  '##=====,,,,,,,,,,,,,====##',
  '##=================,====##',
  '##========o========,==o=##',
  '##=o===============,====##',
  '##=====,,,,,,,,,,,,,====##',
  '##=====,================##',
  '##==o==,=======o========##',
  '##=====,,,,,,========o==##',
  '##=~========,=========~=##',
  '###########:@::###########',
  '###########::::###########',
  '###########::::###########',
]);

/** Las Ruinas de la Torre Ceniza: un patio de escombros y columnas rotas que lleva a la sala donde El Silencio se hace oír. */
export const RUINAS = parseMap('Ruinas de la Torre Ceniza', [
  'oooooooooooooooooooooooooooooooo',
  'orrrrrrrrrrrrrrrrrrT===========o',
  'orrrrrrrrrrrrrorrrrT=T=======T=o',
  'orrroorrrrorrrorrrrT===========o',
  'orrrrorrrrrrrrrrrorT===========o',
  'orrTrrrrrrrrrrrTrrrT===========o',
  'orrrrrrrroorrrrrrrrT===========o',
  'orrrrrrrrrrrrrrrrrrT=T=======T=o',
  'orrorrrTrrrrTrrroorT===========o',
  'orrrrrrrorrrrrrrrrrT===========o',
  'orrrrrrrrrrrrrrrrrr============o',
  '::::::rrrrrrrrrrr::=============',
  ':@:::::::::::::::::=============',
  '::::::rrrrrrrrrrr::=============',
  'orrrrrrrrrrrrrrrrrr============o',
  'orrrrrrrrrrrrrrrorrT===========o',
  'orrroorTrrrrTrrrorrT=T=======T=o',
  'orrrrorrrrroorrrrrrT===========o',
  'orrrrrrrrrrrorrrrrrT===========o',
  'orrTrrrrrrrrrrrTrrrT===========o',
  'orrrrrroorrrrrrorrrT===========o',
  'ororrrrrrrrrrrrrrrrT=T=======T=o',
  'orrrrrrrrrrrrrrrrrrT===========o',
  'oooooooooooooooooooooooooooooooo',
]);

export const CAMINO_GRIETA = parseMap('Camino de la Grieta', [
  'oooooooooooooooooooooooooooooo',
  'orrrrrrrrrrrrrrrorrrrrororroro',
  'orrrrrrrrrrrrrrr#rrrrorrrrrrro',
  'o#rrr#rrrrrrorrrrrrrrorrrrrrro',
  'orrrrrrrrrrr#rrrrrrrrorrrrrrro',
  'orrrr=======rrrrrrrororrrrrrro',
  'ororr=======rroorrrorooorroooo',
  'orrrr=======rrrrr#rrrrrrrrr#ro',
  'oorrr=======rrrrrrrrrrrrrrrrro',
  'orrrr=======rrrrrrr#ororrrroro',
  '::::::orrrrrrr:::::::rrrrrrrr:',
  '::::::::::::::::::::::::::::::',
  '::::::::::::::::::::::::::::::',
  'orrrrr::::::::rrrrorr:::::::::',
  'orrrrrrrrrrrrrrrorrrrrrrrrrrro',
  'orrrrrrrrrrrrrrrrrrrrrrrrrrrro',
  'orrrrrrorrrrrrrrrr#rorrrrrrrro',
  'orrorrrrrrrrorrrrrrrrrorrrrrro',
  'orrrrrrrrrrrrrrrrr#rrorrrrrrro',
  'orrrrrrrrrorrrrorrrrrrrrrrrr#o',
  'orrorrrrrrorrrrrrrrrrrororrrro',
  'oooooooooooooooooooooooooooooo',
]);

export const GRIETA = parseMap('La Grieta del Día Partido', [
  'oooooooooooooooooooooooooooooooooooo',
  'o==F===F===F===F===F===F===F===F===o',
  'o=T==============================T=o',
  'o==================================o',
  'o==================================o',
  'o==================================o',
  'o=T==============================T=o',
  'o==================================o',
  'oooooooooooooooo====oooooooooooooooo',
  'ooo,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,==o',
  'ooo,,,LLLL,,,,,,,,,,,,,,,,,LLLL,,==o',
  'ooo,,,LLLL,,,,,,,,,,,,,,,,,LLLL,,==o',
  '::::,,LLLL,,,,,,,,,,,,,,,,,LLLL,,==o',
  '::::,,,,,,,,,,,,,,,,,,,,,,,,,,,,,==o',
  '::::,,,,,,,,,,,,,,,,,,,,,,,,,,,,,==o',
  'ooo,,,,,LLL,,,,,,,,,,,,,,,LLLL,,,==o',
  'ooo,,,,,LLL,,,,,,,,,,,,,,,LLLL,,,==o',
  'ooo,,,,,LLL,,,,,,,,,,,,,,,LLLL,,,==o',
  'ooo,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,==o',
  'oooooooooooooooo====oooooooooooooooo',
  'o==================================o',
  'o=^==============================^=o',
  'o==================================o',
  'o==================================o',
  'o==================================o',
  'o=^==============================^=o',
  'o==^===^===^===^===^===^===^===^===o',
  'oooooooooooooooooooooooooooooooooooo',
]);
