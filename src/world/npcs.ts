import type { Script } from '@/story/types';
import {
  ASKA_AFTER,
  ASKA_FIRST,
  ASKA_REMINDER,
  BOREAL_AGAIN,
  BOREAL_FIRST,
  CIRCLE_VISION,
  GARRA_AGAIN,
  GARRA_FIRST,
  SAVIA_AGAIN,
  SAVIA_FIRST,
} from '@/story/chapter1';

export type Flags = Record<string, boolean>;

/** Un personaje del mundo: un Pokémon quieto al que se le habla con E. */
export interface NpcDef {
  id: string;
  speciesId: number;
  /** Casilla del mapa. */
  tx: number;
  tz: number;
  /** Fila de la hoja de sprites hacia la que mira al principio (0 = hacia la cámara). */
  facing: number;
  /** ¿Está en el mapa con estas banderas? */
  when: (flags: Flags) => boolean;
  /** Qué dice al hablarle. */
  talk: (flags: Flags) => Script;
  /** Si es un mercader: al terminar de hablar se abre su tienda. */
  opensShop?: boolean;
  /** Si es un curandero: al terminar de hablar cura a todo el equipo. */
  heals?: boolean;
}

/** Una zona que lanza una escena al pisarla (si `when` se cumple). */
export interface TriggerDef {
  id: string;
  /** Rectángulo de casillas, ambos extremos incluidos. */
  tx0: number;
  tx1: number;
  tz0: number;
  tz1: number;
  when: (flags: Flags) => boolean;
  script: Script;
}

/** Personajes del Prado Albor. */
export const MEADOW_NPCS: NpcDef[] = [
  {
    id: 'garra-prado',
    speciesId: 52, // Meowth
    tx: 15,
    tz: 12,
    facing: 6,
    when: () => true,
    talk: (f) => (f.met_garra ? GARRA_AGAIN : GARRA_FIRST),
    opensShop: true,
  },
  {
    id: 'savia-prado',
    speciesId: 113, // Chansey
    tx: 17,
    tz: 9,
    facing: 6,
    when: () => true,
    talk: (f) => (f.met_savia ? SAVIA_AGAIN : SAVIA_FIRST),
    heals: true,
  },
  {
    id: 'aska-prado',
    speciesId: 38, // Ninetales
    tx: 11,
    tz: 13,
    facing: 1,
    when: (f) => !f.circle_reached,
    talk: (f) => (f.met_aska ? ASKA_REMINDER : ASKA_FIRST),
  },
  {
    id: 'boreal-prado',
    speciesId: 17, // Pidgeotto
    tx: 12,
    tz: 8,
    facing: 0,
    when: (f) => !!f.met_aska && !f.circle_reached,
    talk: (f) => (f.met_boreal ? BOREAL_AGAIN : BOREAL_FIRST),
  },
  {
    id: 'aska-circulo',
    speciesId: 38,
    tx: 13,
    tz: 5,
    facing: 4,
    when: (f) => !!f.circle_reached,
    talk: () => ASKA_AFTER,
  },
];

export const MEADOW_TRIGGERS: TriggerDef[] = [
  {
    id: 'circulo-de-piedra',
    tx0: 12,
    tx1: 14,
    tz0: 1,
    tz1: 3,
    when: (f) => !!f.met_aska && !f.circle_reached,
    script: CIRCLE_VISION,
  },
];
