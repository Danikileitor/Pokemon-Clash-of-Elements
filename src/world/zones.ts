import { L, say, type Script, type Text } from '@/story/types';
import { MEADOW, SENDERO, type WorldMapData } from '@/world/map';
import { MEADOW_NPCS, MEADOW_TRIGGERS, type Flags, type NpcDef, type TriggerDef } from '@/world/npcs';

export type ZoneId = 'meadow' | 'sendero';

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

export interface ZoneDef {
  id: ZoneId;
  name: Text;
  map: WorldMapData;
  npcs: NpcDef[];
  triggers: TriggerDef[];
  exits: ExitDef[];
  /** Nivel de los Pokémon salvajes de la zona (ambos incluidos). */
  wildLevels: { min: number; max: number };
}

/** Filas de la hoja de sprites: 0 abajo (hacia la cámara) y 4 arriba. */
const DOWN = 0;
const UP = 4;

const MIST_BLOCKED: Script = [
  say('hero', L(
    'Una niebla espesa cierra el camino. Todavía no es el momento de seguir.',
    'A thick mist closes the road. It is not yet time to go on.',
  ), 'Worried'),
];

export const ZONES: Record<ZoneId, ZoneDef> = {
  meadow: {
    id: 'meadow',
    name: L('Prado Albor', 'Dawn Meadow'),
    map: MEADOW,
    npcs: MEADOW_NPCS,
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
    ],
    wildLevels: { min: 3, max: 6 },
  },
  sendero: {
    id: 'sendero',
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
        // La Aldea de Ceniza llegará con el capítulo 2: hasta entonces la niebla cierra este extremo.
        id: 'sendero-sur',
        tx0: 12,
        tx1: 14,
        tz0: 29,
        tz1: 29,
        to: 'meadow',
        arrive: { tx: 13, tz: 18, direction: UP },
        when: () => false,
        blocked: MIST_BLOCKED,
      },
    ],
    wildLevels: { min: 5, max: 8 },
  },
};

export const DEFAULT_ZONE: ZoneId = 'meadow';

export const isZoneId = (id: string): id is ZoneId => id in ZONES;
