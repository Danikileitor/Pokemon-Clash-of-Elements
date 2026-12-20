import { BRASEROS_SOLVED, WEST_BLOCKED } from '@/story/chapter4';
import { PLATAFORMAS_SOLVED, SOUTH_BLOCKED } from '@/story/chapter5';
import { HIELO_SOLVED, NORTH_BLOCKED } from '@/story/chapter6';
import { COMPUERTAS_SOLVED, ORILLA_BLOCKED } from '@/story/chapter7';
import { PARARRAYOS_SOLVED, TRUENO_BLOCKED } from '@/story/chapter8';
import { LLANURA_BLOCKED, POSTES_SOLVED } from '@/story/chapter9';
import { RUINAS_BLOCKED } from '@/story/chapter10';
import { GRIETA_BLOCKED } from '@/story/chapter11';
import { L, say, type Script, type Text } from '@/story/types';
import type { Weather } from '@/battle/weather';
import type { ObjectDef, PuzzleDef } from '@/world/objects';
import { ALBA, ALDEA, CALDERA, CAMINO, CAMINO_GRIETA, CENIZA, CUMBRE_ESCARCHA, CUMBRE_TORMENTA, ESCARCHA, GRIETA, LLANURA, RUINAS, MEADOW, ORILLA, SANTUARIO_ALBA, SANTUARIO_AURORA, SANTUARIO_RAYO, TRUENO, SENDERO, VIGIAS, type WorldMapData } from '@/world/map';
import { withPostgame, ALBA_NPCS, ALDEA_NPCS, CALDERA_NPCS, CAMINO_GRIETA_NPCS, GRIETA_NPCS, GRIETA_TRIGGERS, CALDERA_TRIGGERS, CENIZA_NPCS, CUMBRE_NPCS, CUMBRE_TRIGGERS, ESCARCHA_NPCS, SANTUARIO_ALBA_NPCS, SANTUARIO_ALBA_TRIGGERS, ALDEA_TRIGGERS, MEADOW_NPCS, MEADOW_TRIGGERS, CUMBRE_TORMENTA_NPCS, CUMBRE_TORMENTA_TRIGGERS, LLANURA_NPCS, ORILLA_NPCS, RUINAS_NPCS, RUINAS_TRIGGERS, SANTUARIO_RAYO_NPCS, SANTUARIO_RAYO_TRIGGERS, TRUENO_NPCS, SANTUARIO_AURORA_NPCS, SANTUARIO_AURORA_TRIGGERS, VIGIAS_NPCS, VIGIAS_TRIGGERS, type Flags, type NpcDef, type TriggerDef } from '@/world/npcs';

export type ZoneId = 'meadow' | 'sendero' | 'aldea' | 'camino' | 'vigias' | 'alba' | 'santuario_alba' | 'ceniza' | 'caldera' | 'escarcha' | 'cumbre_escarcha' | 'orilla' | 'santuario_aurora' | 'trueno' | 'cumbre_tormenta' | 'llanura' | 'santuario_rayo' | 'ruinas' | 'camino_grieta' | 'grieta';

/** Una salida: al pisar el rectángulo de casillas se viaja a otra zona. */
export interface ExitDef {
  id: string;
  /** Rectángulo de casillas, ambos extremos incluidos. */
  tx0: number;
  tx1: number;
  tz0: number;
  tz1: number;
  /** Zona de destino y casilla donde se aparece (con la fila de la hoja de sprites hacia la que se mira). */
  to: ZoneId;
  arrive: { tx: number; tz: number; direction: number };
  /** Si no se cumple, la salida está cerrada y se muestra `blocked`. Sin `when`, siempre está abierta. */
  when?: (flags: Flags) => boolean;
  blocked?: Script;
}

/** Un campamento con curandera: si se ha conocido (su bandera), es un destino de viaje rápido desde el mapa del mundo. */
export interface CampDef {
  /** Bandera de historia que se marca al hablar por primera vez con su curandera. Debe existir en el servidor. */
  flag: string;
  /** Casilla donde se aparece al viajar (junto a la curandera, fuera de cualquier salida). */
  arrive: { tx: number; tz: number; direction: number };
}

export interface ZoneDef {
  id: ZoneId;
  name: Text;
  /** Bandera que abre la zona en el servidor (`game_zones.requires_flag`); sin ella, está abierta desde el principio. Se descubre en el mapa al cumplirse. */
  opensWith?: string;
  /** Campamento con curandera: destino de viaje rápido. */
  camp?: CampDef;
  map: WorldMapData;
  npcs: NpcDef[];
  triggers: TriggerDef[];
  exits: ExitDef[];
  /** Nivel de los Pokémon salvajes de la zona (ambos incluidos). */
  wildLevels?: { min: number; max: number };
  /** Clima propio del lugar: todo combate empieza con él y vuelve a él cuando se acaba uno provocado. */
  weather?: Weather;
  /** Cofres, interruptores, verjas y tramos de la zona (las pruebas de los santuarios). */
  objects?: ObjectDef[];
  /** Qué pasa al resolver cada grupo de interruptores: su bandera de historia y su escena. */
  puzzles?: Record<string, PuzzleDef>;
}

/** Filas de la hoja de sprites: 0 abajo (hacia la cámara) y 4 arriba. */
const DOWN = 0;
const UP = 4;
const RIGHT = 2;
const LEFT = 6;

const MIST_BLOCKED: Script = [
  say('hero', L(
    'Una niebla espesa cierra el camino. Todavía no es el momento de seguir.',
    'A thick mist closes the road. It is not yet time to go on.',
  ), 'Worried'),
];

const EAST_BLOCKED: Script = [
  say('hero', L(
    'El camino del este duerme bajo una niebla que no se mueve. Aún no es la hora de despertarlo.',
    'The eastern road sleeps beneath a mist that does not stir. It is not yet time to wake it.',
  ), 'Worried'),
];

export const ZONES: Record<ZoneId, ZoneDef> = {
  meadow: {
    id: 'meadow',
    camp: { flag: 'met_savia', arrive: { tx: 16, tz: 10, direction: LEFT } },
    name: L('Prado Albor', 'Dawn Meadow'),
    map: MEADOW,
    npcs: withPostgame(MEADOW_NPCS),
    triggers: MEADOW_TRIGGERS,
    exits: [
      {
        id: 'prado-sur',
        tx0: 12,
        tx1: 14,
        tz0: 19,
        tz1: 19,
        to: 'sendero',
        arrive: { tx: 13, tz: 1, direction: DOWN },
        // Aska abre el camino del sur cuando el Eco se ha encendido en el Círculo de Piedra.
        when: (f) => !!f.circle_reached,
        blocked: [
          say('hero', L(
            'Una niebla espesa cierra el camino del sur. Aska dijo que el Eco debe despertar primero.',
            'A thick mist closes the southern road. Aska said the Echo must awaken first.',
          ), 'Worried'),
        ],
      },
      {
        id: 'prado-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 9,
        tz1: 11,
        to: 'orilla',
        arrive: { tx: 26, tz: 10, direction: LEFT },
        // La Brasa de Articuno abre el camino de las aguas.
        when: (f) => !!f.chapter6_done,
        blocked: ORILLA_BLOCKED,
      },
      {
        id: 'prado-este',
        tx0: 27,
        tx1: 27,
        tz0: 9,
        tz1: 11,
        to: 'llanura',
        arrive: { tx: 2, tz: 10, direction: RIGHT },
        // La Brasa de Zapdos abre el camino de la llanura.
        when: (f) => !!f.chapter8_done,
        blocked: LLANURA_BLOCKED,
      },
    ],
    wildLevels: { min: 3, max: 6 },
  },
  sendero: {
    id: 'sendero',
    opensWith: 'circle_reached',
    name: L('Sendero de las Brasas', 'Ember Trail'),
    map: SENDERO,
    npcs: [],
    triggers: [],
    exits: [
      {
        id: 'sendero-norte',
        tx0: 12,
        tx1: 14,
        tz0: 0,
        tz1: 0,
        to: 'meadow',
        arrive: { tx: 13, tz: 18, direction: UP },
      },
      {
        id: 'sendero-sur',
        tx0: 12,
        tx1: 14,
        tz0: 29,
        tz1: 29,
        to: 'aldea',
        arrive: { tx: 13, tz: 1, direction: DOWN },
        // Aska lo dijo: la niebla del camino del sur se alza cuando el Eco se enciende.
        when: (f) => !!f.circle_reached,
        blocked: MIST_BLOCKED,
      },
    ],
    wildLevels: { min: 5, max: 8 },
  },
  aldea: {
    id: 'aldea',
    opensWith: 'circle_reached',
    camp: { flag: 'met_ambar', arrive: { tx: 10, tz: 17, direction: LEFT } },
    name: L('Aldea de Ceniza', 'Ashen Village'),
    map: ALDEA,
    npcs: withPostgame(ALDEA_NPCS),
    triggers: ALDEA_TRIGGERS,
    exits: [
      {
        id: 'aldea-norte',
        tx0: 12,
        tx1: 14,
        tz0: 0,
        tz1: 0,
        to: 'sendero',
        arrive: { tx: 13, tz: 27, direction: UP },
      },
      {
        id: 'aldea-este',
        tx0: 27,
        tx1: 27,
        tz0: 12,
        tz1: 14,
        // El camino del este se abre cuando Entei ha hablado en el Altar: lleva a la escarcha y al Paso de los Vigías.
        to: 'camino',
        arrive: { tx: 1, tz: 11, direction: RIGHT },
        when: (f) => !!f.chapter2_done,
        blocked: EAST_BLOCKED,
      },
      {
        id: 'aldea-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 12,
        tz1: 14,
        // El camino del oeste se abre cuando el Paso de los Vigías ha hablado: lleva al Risco del Alba y a Moltres.
        to: 'alba',
        arrive: { tx: 32, tz: 11, direction: LEFT },
        when: (f) => !!f.chapter3_done,
        blocked: WEST_BLOCKED,
      },
      {
        id: 'aldea-sur',
        tx0: 13,
        tx1: 14,
        tz0: 23,
        tz1: 23,
        // El camino del sur se abre con la Brasa de Moltres: lleva a la Ruta de la Ceniza y a Entei.
        to: 'ceniza',
        arrive: { tx: 14, tz: 2, direction: DOWN },
        when: (f) => !!f.chapter4_done,
        blocked: SOUTH_BLOCKED,
      },
    ],
    wildLevels: { min: 6, max: 9 },
  },
  camino: {
    id: 'camino',
    opensWith: 'chapter2_done',
    name: L('Camino de Escarcha', 'Frost Road'),
    weather: 'snow',
    map: CAMINO,
    npcs: [],
    triggers: [],
    exits: [
      {
        id: 'camino-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 10,
        tz1: 12,
        to: 'aldea',
        arrive: { tx: 26, tz: 13, direction: LEFT },
      },
      {
        id: 'camino-este',
        tx0: 33,
        tx1: 33,
        tz0: 10,
        tz1: 12,
        to: 'vigias',
        arrive: { tx: 1, tz: 12, direction: RIGHT },
        when: (f) => !!f.chapter2_done,
        blocked: EAST_BLOCKED,
      },
    ],
    wildLevels: { min: 8, max: 11 },
  },
  vigias: {
    id: 'vigias',
    opensWith: 'chapter2_done',
    camp: { flag: 'met_cefira', arrive: { tx: 11, tz: 10, direction: UP } },
    name: L('Paso de los Vigías', 'Watchers’ Pass'),
    map: VIGIAS,
    npcs: withPostgame(VIGIAS_NPCS),
    triggers: VIGIAS_TRIGGERS,
    exits: [
      {
        id: 'vigias-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 11,
        tz1: 13,
        to: 'camino',
        arrive: { tx: 32, tz: 11, direction: LEFT },
      },
      {
        id: 'vigias-norte',
        tx0: 13,
        tx1: 15,
        tz0: 0,
        tz1: 0,
        to: 'escarcha',
        arrive: { tx: 14, tz: 24, direction: UP },
        // El camino que sube desde el Mirador se abre con la Brasa de Entei
        when: (f) => !!f.chapter5_done,
        blocked: NORTH_BLOCKED,
      },
      {
        id: 'vigias-este',
        tx0: 28,
        tx1: 28,
        tz0: 11,
        tz1: 13,
        to: 'trueno',
        arrive: { tx: 2, tz: 12, direction: RIGHT },
        // La Brasa de Suicune abre el camino del trueno.
        when: (f) => !!f.chapter7_done,
        blocked: TRUENO_BLOCKED,
      },
    ],
    // Sin `wildLevels`: el pueblo no tiene encuentros salvajes (todo su suelo es de piedra).
  },
  alba: {
    id: 'alba',
    opensWith: 'chapter3_done',
    camp: { flag: 'met_heliana', arrive: { tx: 14, tz: 11, direction: UP } },
    name: L('Risco del Alba', 'Dawn Cliff'),
    weather: 'sun',
    map: ALBA,
    npcs: withPostgame(ALBA_NPCS),
    triggers: [],
    exits: [
      {
        id: 'alba-este',
        tx0: 33,
        tx1: 33,
        tz0: 10,
        tz1: 12,
        to: 'aldea',
        arrive: { tx: 1, tz: 13, direction: RIGHT },
      },
      {
        id: 'alba-santuario',
        tx0: 4,
        tx1: 6,
        tz0: 0,
        tz1: 0,
        to: 'santuario_alba',
        arrive: { tx: 11, tz: 17, direction: UP },
      },
    ],
    objects: [{ kind: 'chest', id: 'alba_cofre_ruta', tx: 12, tz: 17 }],
    wildLevels: { min: 11, max: 14 },
  },
  santuario_alba: {
    id: 'santuario_alba',
    opensWith: 'chapter3_done',
    name: L('Santuario del Alba', 'Sanctuary of the Dawn'),
    weather: 'sun',
    map: SANTUARIO_ALBA,
    npcs: withPostgame(SANTUARIO_ALBA_NPCS),
    triggers: SANTUARIO_ALBA_TRIGGERS,
    exits: [
      {
        id: 'santuario-sur',
        tx0: 10,
        tx1: 13,
        tz0: 19,
        tz1: 19,
        to: 'alba',
        arrive: { tx: 5, tz: 1, direction: DOWN },
      },
    ],
    // La prueba del Alba: los cuatro braseros, en el orden del sol (sale por el sureste, sube y cruza hacia el oeste)
    objects: [
      { kind: 'switch', id: 'alba_b1', tx: 19, tz: 14, group: 'braseros', order: 1, style: 'brazier' },
      { kind: 'switch', id: 'alba_b2', tx: 19, tz: 9, group: 'braseros', order: 2, style: 'brazier' },
      { kind: 'switch', id: 'alba_b3', tx: 4, tz: 9, group: 'braseros', order: 3, style: 'brazier' },
      { kind: 'switch', id: 'alba_b4', tx: 4, tz: 14, group: 'braseros', order: 4, style: 'brazier' },
      { kind: 'gate', id: 'alba_verja1', tx: 11, tz: 5, group: 'braseros', open: 'stone' },
      { kind: 'gate', id: 'alba_verja2', tx: 12, tz: 5, group: 'braseros', open: 'stone' },
      { kind: 'chest', id: 'alba_cofre', tx: 6, tz: 16 },
      { kind: 'chest', id: 'eco_moltres_cofre', tx: 6, tz: 3, flag: 'eco_moltres' },
    ],
    puzzles: { braseros: { flag: 'alba_braseros', onSolved: BRASEROS_SOLVED } },
  },
  ceniza: {
    id: 'ceniza',
    opensWith: 'chapter4_done',
    camp: { flag: 'met_fumarola', arrive: { tx: 14, tz: 12, direction: UP } },
    name: L('Ruta de la Ceniza', 'Ash Road'),
    weather: 'sand',
    map: CENIZA,
    npcs: withPostgame(CENIZA_NPCS),
    triggers: [],
    exits: [
      {
        id: 'ceniza-norte',
        tx0: 13,
        tx1: 15,
        tz0: 0,
        tz1: 0,
        to: 'aldea',
        arrive: { tx: 13, tz: 22, direction: UP },
      },
      {
        id: 'ceniza-caldera',
        tx0: 13,
        tx1: 15,
        tz0: 25,
        tz1: 25,
        to: 'caldera',
        arrive: { tx: 11, tz: 19, direction: UP },
      },
      {
        id: 'ceniza-este',
        tx0: 29,
        tx1: 29,
        tz0: 13,
        tz1: 15,
        to: 'ruinas',
        arrive: { tx: 1, tz: 12, direction: RIGHT },
        // Las seis Brasas abren el camino de la Torre Ceniza.
        when: (f) => !!f.chapter9_done,
        blocked: RUINAS_BLOCKED,
      },
    ],
    objects: [{ kind: 'chest', id: 'ceniza_cofre', tx: 23, tz: 15 }],
    wildLevels: { min: 14, max: 17 },
  },
  caldera: {
    id: 'caldera',
    opensWith: 'chapter4_done',
    name: L('Caldera de Entei', 'Entei\'s Caldera'),
    weather: 'sun',
    map: CALDERA,
    npcs: withPostgame(CALDERA_NPCS),
    triggers: CALDERA_TRIGGERS,
    exits: [
      {
        id: 'caldera-sur',
        tx0: 10,
        tx1: 13,
        tz0: 21,
        tz1: 21,
        to: 'ceniza',
        arrive: { tx: 14, tz: 24, direction: UP },
      },
    ],
    // La prueba de la caldera: dos ríos de lava, dos plataformas de roca. Cada interruptor tiende la siguiente.
    objects: [
      { kind: 'switch', id: 'caldera_a', tx: 7, tz: 15, group: 'plataforma1', style: 'plate' },
      { kind: 'span', id: 'caldera_puente1', group: 'plataforma1', tiles: [{ tx: 11, tz: 11 }, { tx: 12, tz: 11 }, { tx: 11, tz: 12 }, { tx: 12, tz: 12 }], to: 'stone' },
      { kind: 'switch', id: 'caldera_b', tx: 7, tz: 9, group: 'plataforma2', style: 'plate' },
      { kind: 'span', id: 'caldera_puente2', group: 'plataforma2', tiles: [{ tx: 11, tz: 5 }, { tx: 12, tz: 5 }, { tx: 11, tz: 6 }, { tx: 12, tz: 6 }], to: 'stone' },
      { kind: 'chest', id: 'caldera_cofre', tx: 18, tz: 9 },
      { kind: 'chest', id: 'eco_entei_cofre', tx: 4, tz: 4, flag: 'eco_entei' },
    ],
    puzzles: { plataforma1: {}, plataforma2: { flag: 'caldera_plataformas', onSolved: PLATAFORMAS_SOLVED } },
  },
  escarcha: {
    id: 'escarcha',
    opensWith: 'chapter5_done',
    camp: { flag: 'met_nivea', arrive: { tx: 9, tz: 15, direction: UP } },
    name: L('Senda de Escarcha', 'Frost Trail'),
    weather: 'hail',
    map: ESCARCHA,
    npcs: withPostgame(ESCARCHA_NPCS),
    triggers: [],
    exits: [
      {
        id: 'escarcha-sur',
        tx0: 13,
        tx1: 15,
        tz0: 25,
        tz1: 25,
        to: 'vigias',
        arrive: { tx: 14, tz: 1, direction: DOWN },
      },
      {
        id: 'escarcha-cumbre',
        tx0: 21,
        tx1: 23,
        tz0: 0,
        tz1: 0,
        to: 'cumbre_escarcha',
        arrive: { tx: 11, tz: 19, direction: UP },
      },
    ],
    objects: [{ kind: 'chest', id: 'escarcha_cofre', tx: 26, tz: 14 }],
    wildLevels: { min: 17, max: 20 },
  },
  cumbre_escarcha: {
    id: 'cumbre_escarcha',
    opensWith: 'chapter5_done',
    name: L('Cumbre de Escarcha', 'Frost Summit'),
    weather: 'snow',
    map: CUMBRE_ESCARCHA,
    npcs: withPostgame(CUMBRE_NPCS),
    triggers: CUMBRE_TRIGGERS,
    exits: [
      {
        id: 'cumbre-sur',
        tx0: 10,
        tx1: 13,
        tz0: 21,
        tz1: 21,
        to: 'escarcha',
        arrive: { tx: 22, tz: 1, direction: DOWN },
      },
    ],
    // La prueba de la Escarcha: cruzar el hielo resbaladizo hasta la rueda de la isla del centro. Abre la verja del altar.
    objects: [
      { kind: 'switch', id: 'cumbre_rueda', tx: 11, tz: 11, group: 'hielo', style: 'wheel' },
      { kind: 'gate', id: 'cumbre_verja1', tx: 11, tz: 5, group: 'hielo', open: 'stone' },
      { kind: 'gate', id: 'cumbre_verja2', tx: 12, tz: 5, group: 'hielo', open: 'stone' },
      { kind: 'chest', id: 'cumbre_cofre', tx: 4, tz: 17 },
      { kind: 'chest', id: 'eco_articuno_cofre', tx: 6, tz: 4, flag: 'eco_articuno' },
    ],
    puzzles: { hielo: { flag: 'cumbre_hielo', onSolved: HIELO_SOLVED } },
  },
  orilla: {
    id: 'orilla',
    opensWith: 'chapter6_done',
    name: L('Orilla de la Aurora', 'Dawnshore'),
    camp: { flag: 'met_marea', arrive: { tx: 15, tz: 13, direction: UP } },
    weather: 'rain',
    map: ORILLA,
    npcs: withPostgame(ORILLA_NPCS),
    triggers: [],
    exits: [
      {
        id: 'orilla-este',
        tx0: 29,
        tx1: 29,
        tz0: 9,
        tz1: 11,
        to: 'meadow',
        arrive: { tx: 1, tz: 10, direction: RIGHT },
      },
      {
        id: 'orilla-norte',
        tx0: 4,
        tx1: 6,
        tz0: 0,
        tz1: 0,
        to: 'santuario_aurora',
        arrive: { tx: 11, tz: 19, direction: UP },
      },
    ],
    objects: [{ kind: 'chest', id: 'orilla_cofre', tx: 25, tz: 17 }],
    wildLevels: { min: 20, max: 23 },
  },
  santuario_aurora: {
    id: 'santuario_aurora',
    opensWith: 'chapter6_done',
    name: L('Santuario de la Aurora', 'Dawn Sanctuary'),
    map: SANTUARIO_AURORA,
    npcs: withPostgame(SANTUARIO_AURORA_NPCS),
    triggers: SANTUARIO_AURORA_TRIGGERS,
    exits: [
      {
        id: 'aurora-sur',
        tx0: 10,
        tx1: 13,
        tz0: 21,
        tz1: 21,
        to: 'orilla',
        arrive: { tx: 5, tz: 2, direction: DOWN },
      },
    ],
    // La prueba de las aguas: tres ruedas bajan el lago y dejan al descubierto la calzada hacia el altar.
    objects: [
      { kind: 'switch', id: 'aurora_rueda1', tx: 3, tz: 9, group: 'compuertas', style: 'wheel' },
      { kind: 'switch', id: 'aurora_rueda2', tx: 20, tz: 9, group: 'compuertas', style: 'wheel' },
      { kind: 'switch', id: 'aurora_rueda3', tx: 12, tz: 12, group: 'compuertas', style: 'wheel' },
      {
        kind: 'span',
        id: 'aurora_calzada',
        group: 'compuertas',
        tiles: [10, 11, 12, 13].flatMap((tx) => [5, 6].map((tz) => ({ tx, tz }))),
        to: 'stone',
      },
      { kind: 'chest', id: 'aurora_cofre', tx: 20, tz: 17 },
      { kind: 'chest', id: 'eco_suicune_cofre', tx: 17, tz: 4, flag: 'eco_suicune' },
    ],
    puzzles: { compuertas: { flag: 'aurora_compuertas', onSolved: COMPUERTAS_SOLVED } },
  },
  trueno: {
    id: 'trueno',
    opensWith: 'chapter7_done',
    name: L('Senda del Trueno', 'Thunder Trail'),
    camp: { flag: 'met_faro', arrive: { tx: 11, tz: 15, direction: UP } },
    weather: 'rain',
    map: TRUENO,
    npcs: withPostgame(TRUENO_NPCS),
    triggers: [],
    exits: [
      {
        id: 'trueno-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 11,
        tz1: 13,
        to: 'vigias',
        arrive: { tx: 27, tz: 12, direction: LEFT },
      },
      {
        id: 'trueno-norte',
        tx0: 22,
        tx1: 24,
        tz0: 0,
        tz1: 0,
        to: 'cumbre_tormenta',
        arrive: { tx: 11, tz: 19, direction: UP },
      },
    ],
    objects: [{ kind: 'chest', id: 'trueno_cofre', tx: 25, tz: 18 }],
    wildLevels: { min: 23, max: 26 },
  },
  cumbre_tormenta: {
    id: 'cumbre_tormenta',
    opensWith: 'chapter7_done',
    name: L('Cumbre de la Tormenta', 'Storm Summit'),
    weather: 'rain',
    map: CUMBRE_TORMENTA,
    npcs: withPostgame(CUMBRE_TORMENTA_NPCS),
    triggers: CUMBRE_TORMENTA_TRIGGERS,
    exits: [
      {
        id: 'tormenta-sur',
        tx0: 10,
        tx1: 13,
        tz0: 21,
        tz1: 21,
        to: 'trueno',
        arrive: { tx: 23, tz: 2, direction: DOWN },
      },
    ],
    // La prueba de los pararrayos: cuatro pararrayos que hay que conectar en zigzag, de abajo arriba. Abre la verja del altar.
    objects: [
      { kind: 'switch', id: 'tormenta_rayo1', tx: 5, tz: 16, group: 'pararrayos', order: 1, style: 'rod' },
      { kind: 'switch', id: 'tormenta_rayo2', tx: 18, tz: 16, group: 'pararrayos', order: 2, style: 'rod' },
      { kind: 'switch', id: 'tormenta_rayo3', tx: 5, tz: 9, group: 'pararrayos', order: 3, style: 'rod' },
      { kind: 'switch', id: 'tormenta_rayo4', tx: 18, tz: 9, group: 'pararrayos', order: 4, style: 'rod' },
      { kind: 'gate', id: 'tormenta_verja1', tx: 11, tz: 5, group: 'pararrayos', open: 'stone' },
      { kind: 'gate', id: 'tormenta_verja2', tx: 12, tz: 5, group: 'pararrayos', open: 'stone' },
      { kind: 'chest', id: 'tormenta_cofre', tx: 20, tz: 15 },
      { kind: 'chest', id: 'eco_zapdos_cofre', tx: 6, tz: 4, flag: 'eco_zapdos' },
    ],
    puzzles: { pararrayos: { flag: 'tormenta_pararrayos', onSolved: PARARRAYOS_SOLVED } },
  },
  llanura: {
    id: 'llanura',
    opensWith: 'chapter8_done',
    name: L('Llanura de la Tormenta', 'Storm Plain'),
    camp: { flag: 'met_pelusa', arrive: { tx: 14, tz: 14, direction: UP } },
    weather: 'sand',
    map: LLANURA,
    npcs: withPostgame(LLANURA_NPCS),
    triggers: [],
    exits: [
      {
        id: 'llanura-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 9,
        tz1: 11,
        to: 'meadow',
        arrive: { tx: 26, tz: 10, direction: LEFT },
      },
      {
        id: 'llanura-sur',
        tx0: 24,
        tx1: 26,
        tz0: 23,
        tz1: 23,
        to: 'santuario_rayo',
        arrive: { tx: 12, tz: 19, direction: UP },
      },
    ],
    objects: [{ kind: 'chest', id: 'llanura_cofre', tx: 28, tz: 20 }],
    wildLevels: { min: 26, max: 29 },
  },
  santuario_rayo: {
    id: 'santuario_rayo',
    opensWith: 'chapter8_done',
    name: L('Santuario del Rayo', 'Bolt Sanctuary'),
    weather: 'rain',
    map: SANTUARIO_RAYO,
    npcs: withPostgame(SANTUARIO_RAYO_NPCS),
    triggers: SANTUARIO_RAYO_TRIGGERS,
    exits: [
      {
        id: 'rayo-sur',
        tx0: 11,
        tx1: 14,
        tz0: 21,
        tz1: 21,
        to: 'llanura',
        arrive: { tx: 25, tz: 21, direction: UP },
      },
    ],
    // La prueba de los postes: tres postes que hay que encender siguiendo la huella quemada del rayo. Abre la verja del altar.
    objects: [
      { kind: 'switch', id: 'rayo_poste1', tx: 6, tz: 17, group: 'postes', order: 1, style: 'rod' },
      { kind: 'switch', id: 'rayo_poste2', tx: 20, tz: 14, group: 'postes', order: 2, style: 'rod' },
      { kind: 'switch', id: 'rayo_poste3', tx: 6, tz: 10, group: 'postes', order: 3, style: 'rod' },
      { kind: 'gate', id: 'rayo_verja1', tx: 12, tz: 5, group: 'postes', open: 'stone' },
      { kind: 'gate', id: 'rayo_verja2', tx: 13, tz: 5, group: 'postes', open: 'stone' },
      { kind: 'chest', id: 'rayo_cofre', tx: 21, tz: 16 },
      { kind: 'chest', id: 'eco_raikou_cofre', tx: 19, tz: 4, flag: 'eco_raikou' },
    ],
    puzzles: { postes: { flag: 'rayo_postes', onSolved: POSTES_SOLVED } },
  },
  ruinas: {
    id: 'ruinas',
    opensWith: 'chapter9_done',
    name: L('Ruinas de la Torre Ceniza', 'Ruins of Ash Tower'),
    map: RUINAS,
    npcs: withPostgame(RUINAS_NPCS),
    triggers: RUINAS_TRIGGERS,
    exits: [
      {
        id: 'ruinas-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 11,
        tz1: 13,
        to: 'ceniza',
        arrive: { tx: 27, tz: 14, direction: LEFT },
      },
      {
        id: 'ruinas-este',
        tx0: 31,
        tx1: 31,
        tz0: 11,
        tz1: 13,
        to: 'camino_grieta',
        arrive: { tx: 1, tz: 11, direction: RIGHT },
        // Solo cuando El Silencio ha sido oído se abre el camino hacia donde se rompió el cielo.
        when: (f) => !!f.act2_done,
        blocked: GRIETA_BLOCKED,
      },
    ],
    objects: [{ kind: 'chest', id: 'ruinas_cofre', tx: 16, tz: 19 }],
    wildLevels: { min: 30, max: 34 },
  },
  camino_grieta: {
    id: 'camino_grieta',
    opensWith: 'act2_done',
    name: L('Camino de la Grieta', 'Rift Road'),
    camp: { flag: 'met_calma', arrive: { tx: 8, tz: 8, direction: UP } },
    map: CAMINO_GRIETA,
    npcs: withPostgame(CAMINO_GRIETA_NPCS),
    triggers: [],
    exits: [
      {
        id: 'camino-grieta-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 10,
        tz1: 12,
        to: 'ruinas',
        arrive: { tx: 30, tz: 12, direction: LEFT },
      },
      {
        id: 'camino-grieta-este',
        tx0: 29,
        tx1: 29,
        tz0: 10,
        tz1: 12,
        to: 'grieta',
        arrive: { tx: 1, tz: 13, direction: RIGHT },
      },
    ],
    objects: [{ kind: 'chest', id: 'camino_grieta_cofre', tx: 25, tz: 3 }],
    wildLevels: { min: 36, max: 40 },
  },
  grieta: {
    id: 'grieta',
    opensWith: 'act2_done',
    name: L('La Grieta del Día Partido', 'The Rift of the Sundered Day'),
    map: GRIETA,
    npcs: withPostgame(GRIETA_NPCS),
    triggers: GRIETA_TRIGGERS,
    exits: [
      {
        id: 'grieta-oeste',
        tx0: 0,
        tx1: 0,
        tz0: 12,
        tz1: 14,
        to: 'camino_grieta',
        arrive: { tx: 28, tz: 11, direction: LEFT },
      },
    ],
    objects: [{ kind: 'chest', id: 'grieta_cofre', tx: 30, tz: 24 }],
  },
};

export const DEFAULT_ZONE: ZoneId = 'meadow';

export const isZoneId = (id: string): id is ZoneId => id in ZONES;
