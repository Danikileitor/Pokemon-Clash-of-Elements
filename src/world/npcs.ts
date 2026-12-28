import {
  AMBAR_AGAIN,
  AMBAR_FAILED,
  AMBAR_FINE,
  AMBAR_FIRST,
  AMBAR_HEALED,
  ALTAR_VISION,
  ARDAN_AFTER,
  ARDAN_AGAIN,
  ARDAN_FIRST,
  ARDAN_WAIT,
  BRASA_AGAIN,
  BRASA_INTRO,
  CENIZO_TALK,
  CHISPA_TALK,
  LUMEN_AGAIN,
  LUMEN_FIRST,
  LUMEN_LOST,
  LUMEN_RETRY,
  LUMEN_WON,
} from '@/story/chapter2';
import {
  ARTICUNO_AFTER,
  ARTICUNO_FIRST,
  ARTICUNO_INTRO,
  ARTICUNO_LOST,
  ARTICUNO_RETRY,
  ARTICUNO_WAIT,
  ARTICUNO_WON,
  CUMBRE_ARRIVAL,
  GELIDA_CHALLENGE,
  GELIDA_HINT,
  GELIDA_LOST,
  GELIDA_RETRY,
  GELIDA_PASS,
  GELIDA_WON,
  GARRA_ESCARCHA,
  GARRA_ESCARCHA_AGAIN,
  NIVEA_AGAIN,
  NIVEA_FAILED,
  NIVEA_FINE,
  NIVEA_FIRST,
  NIVEA_HEALED,
} from '@/story/chapter6';
import { RUINAS_ARRIVAL, SILENCIO_AFTER, SILENCIO_FIRST, SILENCIO_INTRO, SILENCIO_LOST, SILENCIO_RETRY, SILENCIO_WON } from '@/story/chapter10';
import {
  PELUSA_AGAIN,
  PELUSA_FAILED,
  PELUSA_FINE,
  PELUSA_FIRST,
  PELUSA_HEALED,
  RAIKOU_AFTER,
  RAIKOU_INTRO,
  RAIKOU_LOST,
  RAIKOU_RETRY,
  RAIKOU_WAIT,
  RAIKOU_FIRST,
  RAIKOU_WON,
  RAYO_ARRIVAL,
  VISLUMBRE_CHALLENGE,
  VISLUMBRE_HINT,
  VISLUMBRE_LOST,
  VISLUMBRE_PASS,
  VISLUMBRE_RETRY,
  VISLUMBRE_WON,
} from '@/story/chapter9';
import {
  ARDAN_GRIETA, ARTICUNO_PRE, ASKA_GRIETA, BOREAL_GRIETA, BRASA_GRIETA, CALMA_AGAIN, CALMA_FAILED, CALMA_FINE, CALMA_FIRST, CALMA_HEALED,
  CIERZO_GRIETA, ENTEI_PRE, GRIETA_ARRIVAL, GRIETA_CHOICE, LUMEN_GRIETA, MOLTRES_PRE, NIMBO_GRIETA, PAIRS, RAIKOU_PRE, SUICUNE_PRE, ZAPDOS_PRE,
  chosen, pairTalk, TORMENTA_FIRST, TORMENTA_INTRO, TORMENTA_LOST, TORMENTA_RETRY, TORMENTA_WON,
} from '@/story/chapter11';
import { ENDING_IMPOSE, ENDING_LISTEN, ENDING_MEDIATE, ENDING_SEVENTH, warnedEnding } from '@/story/chapter12';
import type { GuardianId } from '@/battle/aidDefs';
import { TRUST } from '@/story/trust';
import { endingOf, LUMEN_EVOLVES, LUMEN_FORM, lumenSpecies, postScript } from '@/story/postgame';
import {
  CENTELLA_CHALLENGE,
  CENTELLA_HINT,
  CENTELLA_LOST,
  CENTELLA_PASS,
  CENTELLA_RETRY,
  CENTELLA_WON,
  FARO_AGAIN,
  FARO_FAILED,
  FARO_FINE,
  FARO_FIRST,
  FARO_HEALED,
  GARRA_TRUENO,
  GARRA_TRUENO_AGAIN,
  TORMENTA_ARRIVAL,
  ZAPDOS_AFTER,
  ZAPDOS_FIRST,
  ZAPDOS_INTRO,
  ZAPDOS_LOST,
  ZAPDOS_RETRY,
  ZAPDOS_WAIT,
  ZAPDOS_WON,
} from '@/story/chapter8';
import {
  AURORA_ARRIVAL,
  CALA_CHALLENGE,
  CALA_HINT,
  CALA_LOST,
  CALA_PASS,
  CALA_RETRY,
  CALA_WON,
  MAREA_AGAIN,
  MAREA_FAILED,
  MAREA_FINE,
  MAREA_FIRST,
  MAREA_HEALED,
  SUICUNE_AFTER,
  SUICUNE_FIRST,
  SUICUNE_INTRO,
  SUICUNE_LOST,
  SUICUNE_RETRY,
  SUICUNE_WAIT,
  SUICUNE_WON,
} from '@/story/chapter7';
import {
  CALDERA_ARRIVAL,
  ENTEI_AFTER,
  ENTEI_FIRST,
  ENTEI_INTRO,
  ENTEI_LOST,
  ENTEI_RETRY,
  ENTEI_WAIT,
  ENTEI_WON,
  FORJA_CHALLENGE,
  FORJA_HINT,
  FORJA_LOST,
  FORJA_RETRY,
  FORJA_PASS,
  FORJA_WON,
  FUMAROLA_AGAIN,
  FUMAROLA_FAILED,
  FUMAROLA_FINE,
  FUMAROLA_FIRST,
  FUMAROLA_HEALED,
} from '@/story/chapter5';
import {
  ASCUA_CHALLENGE,
  ASCUA_HINT,
  ASCUA_LOST,
  ASCUA_RETRY,
  ASCUA_PASS,
  ASCUA_WON,
  GARRA_ALBA,
  GARRA_ALBA_AGAIN,
  HELIANA_AGAIN,
  HELIANA_FAILED,
  HELIANA_FINE,
  HELIANA_FIRST,
  HELIANA_HEALED,
  MOLTRES_AFTER,
  MOLTRES_FIRST,
  MOLTRES_INTRO,
  MOLTRES_LOST,
  MOLTRES_RETRY,
  MOLTRES_WAIT,
  MOLTRES_WON,
  SANCTUARY_ARRIVAL,
} from '@/story/chapter4';
import type { DuelDef } from '@/game/duel';
import type { HealScripts } from '@/game/heal';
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
  SAVIA_FAILED,
  SAVIA_FINE,
  SAVIA_FIRST,
  SAVIA_HEALED,
} from '@/story/chapter1';

import {
  BOREAL_VIGIAS_END,
  BOREAL_VIGIAS_FIRST,
  BOREAL_VIGIAS_TRIAL,
  CEFIRA_AGAIN,
  CEFIRA_FAILED,
  CEFIRA_FINE,
  CEFIRA_FIRST,
  CEFIRA_HEALED,
  CIERZO_AFTER,
  CIERZO_END,
  CIERZO_FIRST,
  CIERZO_WAIT,
  CRESTA_CHALLENGE,
  CRESTA_LOST,
  CRESTA_RETRY,
  CRESTA_PASS,
  CRESTA_TALK,
  CRESTA_WON,
  GARRA_VIGIAS,
  GARRA_VIGIAS_AGAIN,
  MIRADOR_VISION,
  NIMBO_TALK,
  VIGIAS_ARRIVAL,
} from '@/story/chapter3';

export type Flags = Record<string, boolean>;

/** Un personaje del mundo: un Pokémon quieto al que se le habla con E. */
export interface NpcDef {
  id: string;
  speciesId: number;
  /** Si su especie cambia con la historia (Lumen evoluciona), la especie que le toca con estas banderas. */
  speciesFor?: (flags: Flags) => number;
  /** Todas las especies que puede llegar a tener, para precargar sus sprites antes de que salgan. */
  forms?: number[];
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
  /** Si es un curandero: al terminar de hablar cura a todo el equipo y dice lo que corresponda. */
  heals?: HealScripts;
  /** Si al terminar de hablar pide unirse al equipo (un Guardián que ha superado su Prueba de Confianza). */
  recruit?: (flags: Flags) => GuardianId | null;
  /** Si al terminar de hablar reta a un duelo (solo si devuelve un duelo para el estado actual de la historia). */
  duel?: (flags: Flags) => DuelDef | null;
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
  /** El guion, o una función que lo elige según las banderas del momento (por ejemplo, para contar los Ecos). */
  script: Script | ((flags: Flags) => Script);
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
    heals: { healed: SAVIA_HEALED, fine: SAVIA_FINE, failed: SAVIA_FAILED },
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

/** Personajes de la Aldea de Ceniza. */
export const ALDEA_NPCS: NpcDef[] = [
  { id: 'brasa-aldea', speciesId: 58, tx: 16, tz: 3, facing: 6, when: () => true, talk: () => BRASA_AGAIN },
  {
    id: 'lumen-aldea',
    speciesId: 133, // Eevee
    tx: 10,
    tz: 13,
    facing: 2,
    when: () => true,
    talk: (f) => (f.lumen_duel_done ? LUMEN_AGAIN : LUMEN_FIRST),
    duel: (f) => (f.lumen_duel_done ? null : { id: 'lumen', onWin: LUMEN_WON, onLose: LUMEN_LOST, retry: LUMEN_RETRY }),
  },
  {
    id: 'ardan-aldea',
    speciesId: 59, // Arcanine
    tx: 17,
    tz: 12,
    facing: 6,
    when: () => true,
    talk: (f) => (!f.lumen_duel_done ? ARDAN_WAIT : !f.ardan_spoke ? ARDAN_FIRST : f.altar_done ? ARDAN_AFTER : ARDAN_AGAIN),
  },
  {
    id: 'ambar-aldea',
    speciesId: 241, // Miltank
    tx: 9,
    tz: 16,
    facing: 2,
    when: () => true,
    talk: (f) => (f.met_ambar ? AMBAR_AGAIN : AMBAR_FIRST),
    heals: { healed: AMBAR_HEALED, fine: AMBAR_FINE, failed: AMBAR_FAILED },
  },
  { id: 'cenizo-aldea', speciesId: 228, tx: 23, tz: 12, facing: 6, when: () => true, talk: () => CENIZO_TALK },
  { id: 'chispa-aldea', speciesId: 240, tx: 20, tz: 17, facing: 0, when: () => true, talk: () => CHISPA_TALK },
];

export const ALDEA_TRIGGERS: TriggerDef[] = [
  // Al llegar a la aldea, Brasa sale al encuentro
  { id: 'brasa-intro', tx0: 12, tx1: 15, tz0: 2, tz1: 4, when: (f) => !f.met_brasa, script: BRASA_INTRO },
  // El Altar de la Llama: solo después de hablar con Ardan
  { id: 'altar-vision', tx0: 12, tx1: 15, tz0: 13, tz1: 13, when: (f) => !!f.ardan_spoke && !f.altar_done, script: ALTAR_VISION },
];

/** Personajes del Paso de los Vigías. */
export const VIGIAS_NPCS: NpcDef[] = [
  {
    id: 'garra-vigias',
    speciesId: 52, // Meowth
    tx: 18,
    tz: 12,
    facing: 6,
    when: () => true,
    talk: (f) => (f.met_garra_vigias ? GARRA_VIGIAS_AGAIN : GARRA_VIGIAS),
    opensShop: true,
  },
  {
    id: 'cefira-vigias',
    speciesId: 334, // Altaria
    tx: 11,
    tz: 9,
    facing: 2,
    when: () => true,
    talk: (f) => (f.met_cefira ? CEFIRA_AGAIN : CEFIRA_FIRST),
    heals: { healed: CEFIRA_HEALED, fine: CEFIRA_FINE, failed: CEFIRA_FAILED },
  },
  { id: 'nimbo-vigias', speciesId: 333, tx: 20, tz: 14, facing: 0, when: () => true, talk: () => NIMBO_TALK }, // Swablu
  {
    id: 'boreal-vigias',
    speciesId: 17, // Pidgeotto
    tx: 12,
    tz: 12,
    facing: 2,
    when: (f) => !!f.vigias_arrived,
    talk: (f) => (f.chapter3_done ? BOREAL_VIGIAS_END : f.vigias_trial_done ? BOREAL_VIGIAS_TRIAL : BOREAL_VIGIAS_FIRST),
  },
  {
    id: 'cierzo-vigias',
    speciesId: 227, // Skarmory
    tx: 11,
    tz: 7,
    facing: 2,
    when: (f) => !!f.vigias_arrived,
    talk: (f) => (f.chapter3_done ? CIERZO_END : f.vigias_trial_done ? CIERZO_AFTER : f.met_cierzo ? CIERZO_WAIT : CIERZO_FIRST),
  },
  {
    // Cresta cierra la escalera del Mirador hasta superar la Prueba del Aire.
    id: 'cresta-guardia',
    speciesId: 22, // Fearow
    tx: 14,
    tz: 7,
    facing: 4,
    when: (f) => !f.vigias_trial_done,
    talk: (f) => (f.met_cierzo ? CRESTA_CHALLENGE : CRESTA_TALK),
    duel: (f) => (f.met_cierzo && !f.vigias_trial_done ? { id: 'cresta', onWin: CRESTA_WON, onLose: CRESTA_LOST, retry: CRESTA_RETRY } : null),
  },
  { id: 'cresta-vigias', speciesId: 22, tx: 17, tz: 7, facing: 6, when: (f) => !!f.vigias_trial_done, talk: () => CRESTA_PASS },
];

export const VIGIAS_TRIGGERS: TriggerDef[] = [
  // Al llegar al Paso, Boreal sale al encuentro
  { id: 'vigias-llegada', tx0: 1, tx1: 3, tz0: 11, tz1: 13, when: (f) => !f.vigias_arrived, script: VIGIAS_ARRIVAL },
  // El Mirador de los Vientos: solo después de la Prueba del Aire
  { id: 'mirador-vision', tx0: 7, tx1: 21, tz0: 1, tz1: 5, when: (f) => !!f.vigias_trial_done && !f.mirador_done, script: MIRADOR_VISION },
];

/** Personajes del Risco del Alba. */
export const ALBA_NPCS: NpcDef[] = [
  {
    id: 'heliana-alba',
    speciesId: 192, // Sunflora
    tx: 15,
    tz: 9,
    facing: 2,
    when: () => true,
    talk: (f) => (f.met_heliana ? HELIANA_AGAIN : HELIANA_FIRST),
    heals: { healed: HELIANA_HEALED, fine: HELIANA_FINE, failed: HELIANA_FAILED },
  },
  {
    id: 'garra-alba',
    speciesId: 52, // Meowth
    tx: 16,
    tz: 12,
    facing: 6,
    when: () => true,
    talk: (f) => (f.met_garra_alba ? GARRA_ALBA_AGAIN : GARRA_ALBA),
    opensShop: true,
  },
];

/** Personajes del Santuario del Alba. */
export const SANTUARIO_ALBA_NPCS: NpcDef[] = [
  {
    id: 'ascua',
    speciesId: 663, // Talonflame
    tx: 9,
    tz: 7,
    facing: 0,
    when: () => true,
    talk: (f) => (f.moltres_trial_done ? ASCUA_PASS : f.alba_braseros ? ASCUA_CHALLENGE : ASCUA_HINT),
    duel: (f) => (f.alba_braseros && !f.moltres_trial_done ? { id: 'ascua', onWin: ASCUA_WON, onLose: ASCUA_LOST, retry: ASCUA_RETRY } : null),
  },
  {
    id: 'moltres',
    speciesId: 146,
    tx: 11,
    tz: 2,
    facing: 0,
    // Se ve desde que se abre la verja
    when: (f) => !!f.alba_braseros,
    talk: (f) => (f.moltres_duel_done ? MOLTRES_AFTER : f.moltres_trial_done ? MOLTRES_FIRST : MOLTRES_WAIT),
    duel: (f) =>
      f.moltres_trial_done && !f.moltres_duel_done ? { id: 'moltres', onWin: MOLTRES_WON, onLose: MOLTRES_LOST, retry: MOLTRES_RETRY, intro: MOLTRES_INTRO } : null,
  },
];

export const SANTUARIO_ALBA_TRIGGERS: TriggerDef[] = [
  // Al pisar la plaza por primera vez, Ascua sale al paso
  { id: 'alba-llegada', tx0: 8, tx1: 15, tz0: 14, tz1: 17, when: (f) => !f.met_ascua, script: SANCTUARY_ARRIVAL },
];

/** Personajes de la Ruta de la Ceniza. */
export const CENIZA_NPCS: NpcDef[] = [
  {
    id: 'fumarola',
    speciesId: 219, // Magcargo
    tx: 15,
    tz: 11,
    facing: 0,
    when: () => true,
    talk: (f) => (f.met_fumarola ? FUMAROLA_AGAIN : FUMAROLA_FIRST),
    heals: { healed: FUMAROLA_HEALED, fine: FUMAROLA_FINE, failed: FUMAROLA_FAILED },
  },
];

/** Personajes de la Caldera de Entei. */
export const CALDERA_NPCS: NpcDef[] = [
  {
    id: 'forja',
    speciesId: 126, // Magmar
    tx: 9,
    tz: 4,
    facing: 0,
    when: () => true,
    talk: (f) => (f.entei_trial_done ? FORJA_PASS : f.caldera_plataformas ? FORJA_CHALLENGE : FORJA_HINT),
    duel: (f) => (f.caldera_plataformas && !f.entei_trial_done ? { id: 'forja', onWin: FORJA_WON, onLose: FORJA_LOST, retry: FORJA_RETRY } : null),
  },
  {
    id: 'entei',
    speciesId: 244,
    tx: 11,
    tz: 2,
    facing: 0,
    // Se ve desde que se tiende el segundo puente
    when: (f) => !!f.caldera_plataformas,
    talk: (f) => (f.entei_duel_done ? ENTEI_AFTER : f.entei_trial_done ? ENTEI_FIRST : ENTEI_WAIT),
    duel: (f) =>
      f.entei_trial_done && !f.entei_duel_done ? { id: 'entei', onWin: ENTEI_WON, onLose: ENTEI_LOST, retry: ENTEI_RETRY, intro: ENTEI_INTRO } : null,
  },
];

export const CALDERA_TRIGGERS: TriggerDef[] = [
  // Al pisar la orilla sur por primera vez, Forja grita desde la otra orilla
  { id: 'caldera-llegada', tx0: 6, tx1: 17, tz0: 15, tz1: 19, when: (f) => !f.met_forja, script: CALDERA_ARRIVAL },
];

/** Personajes de la Senda de Escarcha. */
export const ESCARCHA_NPCS: NpcDef[] = [
  {
    id: 'nivea',
    speciesId: 131, // Lapras
    tx: 9,
    tz: 14,
    facing: 0,
    when: () => true,
    talk: (f) => (f.met_nivea ? NIVEA_AGAIN : NIVEA_FIRST),
    heals: { healed: NIVEA_HEALED, fine: NIVEA_FINE, failed: NIVEA_FAILED },
  },
  {
    id: 'garra-escarcha',
    speciesId: 52, // Meowth
    tx: 11,
    tz: 14,
    facing: 6,
    when: () => true,
    talk: (f) => (f.met_garra_escarcha ? GARRA_ESCARCHA_AGAIN : GARRA_ESCARCHA),
    opensShop: true,
  },
];

/** Personajes de la Cumbre de Escarcha. */
export const CUMBRE_NPCS: NpcDef[] = [
  {
    id: 'gelida',
    speciesId: 362, // Glalie
    tx: 9,
    tz: 7,
    facing: 0,
    when: () => true,
    talk: (f) => (f.articuno_trial_done ? GELIDA_PASS : f.cumbre_hielo ? GELIDA_CHALLENGE : GELIDA_HINT),
    duel: (f) => (f.cumbre_hielo && !f.articuno_trial_done ? { id: 'gelida', onWin: GELIDA_WON, onLose: GELIDA_LOST, retry: GELIDA_RETRY } : null),
  },
  {
    id: 'articuno',
    speciesId: 144,
    tx: 11,
    tz: 2,
    facing: 0,
    // Se ve desde que se abre la verja
    when: (f) => !!f.cumbre_hielo,
    talk: (f) => (f.articuno_duel_done ? ARTICUNO_AFTER : f.articuno_trial_done ? ARTICUNO_FIRST : ARTICUNO_WAIT),
    duel: (f) =>
      f.articuno_trial_done && !f.articuno_duel_done ? { id: 'articuno', onWin: ARTICUNO_WON, onLose: ARTICUNO_LOST, retry: ARTICUNO_RETRY, intro: ARTICUNO_INTRO } : null,
  },
];

export const CUMBRE_TRIGGERS: TriggerDef[] = [
  // Al pisar la orilla sur por primera vez, Gélida sale al paso
  { id: 'cumbre-llegada', tx0: 6, tx1: 17, tz0: 16, tz1: 18, when: (f) => !f.met_gelida, script: CUMBRE_ARRIVAL },
];

/** Personajes de la Orilla de la Aurora. */
export const ORILLA_NPCS: NpcDef[] = [
  {
    id: 'marea',
    speciesId: 134, // Vaporeon
    tx: 15,
    tz: 12,
    facing: 0,
    when: () => true,
    talk: (f) => (f.met_marea ? MAREA_AGAIN : MAREA_FIRST),
    heals: { healed: MAREA_HEALED, fine: MAREA_FINE, failed: MAREA_FAILED },
  },
];

/** Personajes del Santuario de la Aurora. */
export const SANTUARIO_AURORA_NPCS: NpcDef[] = [
  {
    id: 'cala',
    speciesId: 230, // Kingdra
    tx: 9,
    tz: 4,
    facing: 0,
    when: () => true,
    talk: (f) => (f.suicune_trial_done ? CALA_PASS : f.aurora_compuertas ? CALA_CHALLENGE : CALA_HINT),
    duel: (f) => (f.aurora_compuertas && !f.suicune_trial_done ? { id: 'cala', onWin: CALA_WON, onLose: CALA_LOST, retry: CALA_RETRY } : null),
  },
  {
    id: 'suicune',
    speciesId: 245,
    tx: 11,
    tz: 2,
    facing: 0,
    // Se ve desde que baja el lago
    when: (f) => !!f.aurora_compuertas,
    talk: (f) => (f.suicune_duel_done ? SUICUNE_AFTER : f.suicune_trial_done ? SUICUNE_FIRST : SUICUNE_WAIT),
    duel: (f) =>
      f.suicune_trial_done && !f.suicune_duel_done ? { id: 'suicune', onWin: SUICUNE_WON, onLose: SUICUNE_LOST, retry: SUICUNE_RETRY, intro: SUICUNE_INTRO } : null,
  },
];

export const SANTUARIO_AURORA_TRIGGERS: TriggerDef[] = [
  // Al pisar la plaza por primera vez, Cala sale al paso
  { id: 'aurora-llegada', tx0: 4, tx1: 19, tz0: 16, tz1: 18, when: (f) => !f.met_cala, script: AURORA_ARRIVAL },
];

/** Personajes de la Senda del Trueno. */
export const TRUENO_NPCS: NpcDef[] = [
  {
    id: 'faro',
    speciesId: 181, // Ampharos
    tx: 11,
    tz: 14,
    facing: 0,
    when: () => true,
    talk: (f) => (f.met_faro ? FARO_AGAIN : FARO_FIRST),
    heals: { healed: FARO_HEALED, fine: FARO_FINE, failed: FARO_FAILED },
  },
  {
    id: 'garra-trueno',
    speciesId: 52, // Meowth
    tx: 13,
    tz: 14,
    facing: 6,
    when: () => true,
    talk: (f) => (f.met_garra_trueno ? GARRA_TRUENO_AGAIN : GARRA_TRUENO),
    opensShop: true,
  },
];

/** Personajes de la Cumbre de la Tormenta. */
export const CUMBRE_TORMENTA_NPCS: NpcDef[] = [
  {
    id: 'centella',
    speciesId: 310, // Manectric
    tx: 9,
    tz: 4,
    facing: 0,
    when: () => true,
    talk: (f) => (f.zapdos_trial_done ? CENTELLA_PASS : f.tormenta_pararrayos ? CENTELLA_CHALLENGE : CENTELLA_HINT),
    duel: (f) => (f.tormenta_pararrayos && !f.zapdos_trial_done ? { id: 'centella', onWin: CENTELLA_WON, onLose: CENTELLA_LOST, retry: CENTELLA_RETRY } : null),
  },
  {
    id: 'zapdos',
    speciesId: 145,
    tx: 11,
    tz: 2,
    facing: 0,
    // Se ve desde que se abre la verja
    when: (f) => !!f.tormenta_pararrayos,
    talk: (f) => (f.zapdos_duel_done ? ZAPDOS_AFTER : f.zapdos_trial_done ? ZAPDOS_FIRST : ZAPDOS_WAIT),
    duel: (f) =>
      f.zapdos_trial_done && !f.zapdos_duel_done ? { id: 'zapdos', onWin: ZAPDOS_WON, onLose: ZAPDOS_LOST, retry: ZAPDOS_RETRY, intro: ZAPDOS_INTRO } : null,
  },
];

export const CUMBRE_TORMENTA_TRIGGERS: TriggerDef[] = [
  // Al pisar la meseta por primera vez, Centella sale al paso
  { id: 'tormenta-llegada', tx0: 4, tx1: 19, tz0: 16, tz1: 18, when: (f) => !f.met_centella, script: TORMENTA_ARRIVAL },
];

/** Personajes de la Llanura de la Tormenta. */
export const LLANURA_NPCS: NpcDef[] = [
  {
    id: 'pelusa',
    speciesId: 417, // Pachirisu
    tx: 14,
    tz: 13,
    facing: 0,
    when: () => true,
    talk: (f) => (f.met_pelusa ? PELUSA_AGAIN : PELUSA_FIRST),
    heals: { healed: PELUSA_HEALED, fine: PELUSA_FINE, failed: PELUSA_FAILED },
  },
];

/** Personajes del Santuario del Rayo: Vislumbre (el Vigía) y Raikou. */
export const SANTUARIO_RAYO_NPCS: NpcDef[] = [
  {
    id: 'vislumbre',
    speciesId: 405, // Luxray
    tx: 10,
    tz: 4,
    facing: 0,
    when: () => true,
    talk: (f) => (f.raikou_trial_done ? VISLUMBRE_PASS : f.rayo_postes ? VISLUMBRE_CHALLENGE : VISLUMBRE_HINT),
    duel: (f) =>
      f.rayo_postes && !f.raikou_trial_done ? { id: 'vislumbre', onWin: VISLUMBRE_WON, onLose: VISLUMBRE_LOST, retry: VISLUMBRE_RETRY } : null,
  },
  {
    id: 'raikou',
    speciesId: 243,
    tx: 12,
    tz: 2,
    facing: 0,
    // Se ve desde que se abre la verja
    when: (f) => !!f.rayo_postes,
    talk: (f) => (f.raikou_duel_done ? RAIKOU_AFTER : f.raikou_trial_done ? RAIKOU_FIRST : RAIKOU_WAIT),
    duel: (f) =>
      f.raikou_trial_done && !f.raikou_duel_done ? { id: 'raikou', onWin: RAIKOU_WON, onLose: RAIKOU_LOST, retry: RAIKOU_RETRY, intro: RAIKOU_INTRO } : null,
  },
];

export const SANTUARIO_RAYO_TRIGGERS: TriggerDef[] = [
  // Al pisar la plaza por primera vez, Vislumbre sale al paso
  { id: 'rayo-llegada', tx0: 4, tx1: 21, tz0: 16, tz1: 18, when: (f) => !f.met_vislumbre, script: RAYO_ARRIVAL },
];

/** Personajes de las Ruinas de la Torre Ceniza: El Silencio, en la sala interior (aparece al llegar). */
/** Calma, una Blissey, curandera del Camino de la Grieta. */
export const CAMINO_GRIETA_NPCS: NpcDef[] = [
  {
    id: 'calma',
    speciesId: 242, // Blissey
    tx: 8,
    tz: 7,
    facing: 0,
    when: () => true,
    talk: (f) => (f.met_calma ? CALMA_AGAIN : CALMA_FIRST),
    heals: { healed: CALMA_HEALED, fine: CALMA_FINE, failed: CALMA_FAILED },
  },
];

/** Los Seis y las dos facciones en La Grieta del Día Partido: las Aves al norte, las Bestias al sur, Lumen en el cráter. */
const grietaNpc = (id: string, speciesId: number, tx: number, tz: number, facing: number, talk: (f: Flags) => Script, duel?: (f: Flags) => DuelDef | null): NpcDef => ({
  id,
  speciesId,
  tx,
  tz,
  facing,
  when: () => true,
  talk,
  ...(duel ? { duel } : {}),
});

/** Los tres duelos dobles del Choque («Los Seis, por parejas»): solo ganar marca la bandera de la pareja. */
const CHOQUE_FUEGO_DUEL: DuelDef = { id: 'choque_fuego', onWin: PAIRS.fuego.won, onLose: PAIRS.fuego.lost, retry: PAIRS.fuego.retry, intro: PAIRS.fuego.intro };
const CHOQUE_HIELO_DUEL: DuelDef = { id: 'choque_hielo', onWin: PAIRS.hielo.won, onLose: PAIRS.hielo.lost, retry: PAIRS.hielo.retry, intro: PAIRS.hielo.intro };
const CHOQUE_RAYO_DUEL: DuelDef = { id: 'choque_rayo', onWin: PAIRS.rayo.won, onLose: PAIRS.rayo.lost, retry: PAIRS.rayo.retry, intro: PAIRS.rayo.intro };
/** Un duelo de pareja está disponible con la elección hecha, sin ganarlo aún y con la pareja anterior ya vencida. */
const pairDuel = (def: DuelDef, done: string, prev: string | null) => (f: Flags): DuelDef | null =>
  chosen(f) && !f[done] && (!prev || f[prev]) ? def : null;
const fuegoDuel = pairDuel(CHOQUE_FUEGO_DUEL, 'choque_fuego_done', null);
const hieloDuel = pairDuel(CHOQUE_HIELO_DUEL, 'choque_hielo_done', 'choque_fuego_done');
const rayoDuel = pairDuel(CHOQUE_RAYO_DUEL, 'choque_rayo_done', 'choque_hielo_done');

/** La tormenta del Día Partido: aparece en el cráter al vencer el tercer duelo doble y se va al vencerla. */
const CHOQUE_TORMENTA_DUEL: DuelDef = { id: 'choque_tormenta', onWin: TORMENTA_WON, onLose: TORMENTA_LOST, retry: TORMENTA_RETRY, intro: TORMENTA_INTRO, aids: true };

export const GRIETA_NPCS: NpcDef[] = [
  {
    id: 'tormenta-grieta',
    speciesId: 890, // Eternatus
    tx: 17,
    tz: 13,
    facing: 6,
    when: (f) => !!f.choque_rayo_done && !f.choque_tormenta_done,
    talk: () => TORMENTA_FIRST,
    duel: (f) => (f.choque_rayo_done && !f.choque_tormenta_done ? CHOQUE_TORMENTA_DUEL : null),
  },
  grietaNpc('lumen-grieta', 133, 19, 14, 6, LUMEN_GRIETA), // Eevee
  // Risco del norte: las Aves y los Vigías del Cielo (miran al sur)
  grietaNpc('moltres-grieta', 146, 8, 4, 0, pairTalk('fuego', 0, MOLTRES_PRE, null), fuegoDuel),
  grietaNpc('articuno-grieta', 144, 18, 4, 0, pairTalk('hielo', 0, ARTICUNO_PRE, 'choque_fuego_done'), hieloDuel),
  grietaNpc('zapdos-grieta', 145, 28, 4, 0, pairTalk('rayo', 0, ZAPDOS_PRE, 'choque_hielo_done'), rayoDuel),
  grietaNpc('cierzo-grieta', 227, 13, 6, 0, CIERZO_GRIETA), // Skarmory
  grietaNpc('boreal-grieta', 17, 23, 6, 0, BOREAL_GRIETA), // Pidgeotto
  grietaNpc('nimbo-grieta', 333, 31, 5, 0, () => NIMBO_GRIETA), // Swablu
  // Risco del sur: las Bestias y la Manada de las Brasas (miran al norte)
  grietaNpc('entei-grieta', 244, 8, 23, 4, pairTalk('fuego', 1, ENTEI_PRE, null), fuegoDuel),
  grietaNpc('suicune-grieta', 245, 18, 23, 4, pairTalk('hielo', 1, SUICUNE_PRE, 'choque_fuego_done'), hieloDuel),
  grietaNpc('raikou-grieta', 243, 28, 23, 4, pairTalk('rayo', 1, RAIKOU_PRE, 'choque_hielo_done'), rayoDuel),
  grietaNpc('aska-grieta', 38, 13, 21, 4, ASKA_GRIETA), // Ninetales
  grietaNpc('ardan-grieta', 59, 23, 21, 4, ARDAN_GRIETA), // Arcanine
  grietaNpc('brasa-grieta', 58, 31, 22, 4, () => BRASA_GRIETA), // Growlithe
];

/** Los seis Ecos Perdidos recogidos: abren el final secreto. */
export const allEcos = (f: Flags): boolean =>
  ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou'].every((g) => !!f[`eco_${g}`]);

/**
 * Tras el final el mundo cambia: todos tienen una frase nueva según el final alcanzado y Lumen evoluciona.
 * Solo cambia lo que dicen y la especie de Lumen: curar, comerciar y el resto siguen igual.
 */
export const withPostgame = (defs: NpcDef[]): NpcDef[] =>
  defs.map((d) => {
    const g = TRUST_NPC[d.id];
    const away = AWAY_WHEN_RECRUITED[d.id];
    return {
      ...d,
      // Un Guardián que se ha unido a tu equipo ya no está esperando en su santuario ni en La Grieta
      ...(away ? { when: (f: Flags) => d.when(f) && !f[`recruited_${away}`] } : {}),
      talk: (f) => (g ? trustTalk(g, f) : null) ?? postScript(d.id, f) ?? d.talk(f),
      ...(d.id.startsWith('lumen') ? { speciesFor: lumenSpecies, forms: Object.values(LUMEN_FORM) } : {}),
      // Postjuego: cada Guardián de su santuario propone su Prueba de Confianza y, superada, se une al equipo
      ...(g
        ? {
            duel: (f: Flags) => (f.game_complete ? trustDuel(g, f) : d.duel?.(f) ?? null),
            recruit: (f: Flags) => (f.game_complete && f[`trust_${g}`] && !f[`recruited_${g}`] ? g : null),
          }
        : {}),
    };
  });

/** Dónde está cada Guardián (santuario y La Grieta): al unirse a tu equipo desaparece de ambos sitios. */
const AWAY_WHEN_RECRUITED: Record<string, GuardianId> = {
  moltres: 'moltres', entei: 'entei', articuno: 'articuno', suicune: 'suicune', zapdos: 'zapdos', raikou: 'raikou',
  'moltres-grieta': 'moltres', 'entei-grieta': 'entei', 'articuno-grieta': 'articuno',
  'suicune-grieta': 'suicune', 'zapdos-grieta': 'zapdos', 'raikou-grieta': 'raikou',
};

/** Los Guardianes de sus santuarios (los de La Grieta solo conversan). */
const TRUST_NPC: Record<string, GuardianId> = { moltres: 'moltres', entei: 'entei', articuno: 'articuno', suicune: 'suicune', zapdos: 'zapdos', raikou: 'raikou' };

/** Su Prueba de Confianza, mientras no la hayas superado. */
const trustDuel = (g: GuardianId, f: Flags): DuelDef | null =>
  f[`trust_${g}`] ? null : { id: `trust_${g}`, onWin: TRUST[g].won, onLose: TRUST[g].lost, retry: TRUST[g].retry };

/** Qué dice un Guardián tras el final: la prueba, la oferta de unirse o, si ya se unió, su frase de siempre (null). */
const trustTalk = (g: GuardianId, f: Flags): Script | null => {
  if (!f.game_complete) return null;
  if (!f[`trust_${g}`]) return TRUST[g].intro;
  if (!f[`recruited_${g}`]) return TRUST[g].offer;
  return null;
};

export const GRIETA_TRIGGERS: TriggerDef[] = [
  // Nada más entrar: el cielo partido, los Seis y las dos facciones
  { id: 'grieta-llegada', tx0: 1, tx1: 4, tz0: 12, tz1: 14, when: (f) => !f.grieta_arrived, script: GRIETA_ARRIVAL },
  // Al pisar el cráter (por cualquier camino hacia las escaleras): la elección que fija el final
  { id: 'grieta-eleccion', tx0: 12, tx1: 23, tz0: 9, tz1: 18, when: (f) => !!f.grieta_arrived && !f.choice_impose && !f.choice_mediate && !f.choice_listen, script: GRIETA_CHOICE },
  // Tras los créditos, al volver a pisar el cráter: Lumen evoluciona según el final
  ...(['impose', 'mediate', 'listen', 'seventh'] as const).map((id): TriggerDef => ({
    id: `grieta-lumen-${id}`,
    tx0: 12, tx1: 23, tz0: 9, tz1: 18,
    when: (f) => !!f.game_complete && !f.lumen_evolved && endingOf(f) === id,
    script: LUMEN_EVOLVES[id],
  })),
  // Tras vencer a la tormenta, al pisar el cráter: el final que corresponde a lo que has hecho (solo uno se cumple)
  ...(
    [
      ['impose', ENDING_IMPOSE, (f: Flags) => !!f.choice_impose],
      ['mediate', warnedEnding(ENDING_MEDIATE), (f: Flags) => !!f.choice_mediate && !allEcos(f)],
      ['listen', warnedEnding(ENDING_LISTEN), (f: Flags) => !!f.choice_listen && !allEcos(f)],
      ['seventh', ENDING_SEVENTH, (f: Flags) => (!!f.choice_mediate || !!f.choice_listen) && allEcos(f)],
    ] as const
  ).map(([id, script, ok]): TriggerDef => ({
    id: `grieta-final-${id}`,
    tx0: 12, tx1: 23, tz0: 9, tz1: 18,
    when: (f) => !!f.chapter11_done && !f.game_complete && ok(f),
    script,
  })),
];

export const RUINAS_NPCS: NpcDef[] = [
  {
    id: 'silencio',
    speciesId: 442, // Spiritomb
    tx: 26,
    tz: 11,
    facing: 6,
    when: (f) => !!f.ruinas_arrived,
    talk: (f) => (f.silencio_duel_done ? SILENCIO_AFTER : SILENCIO_FIRST),
    duel: (f) =>
      !f.silencio_duel_done ? { id: 'silencio', onWin: SILENCIO_WON, onLose: SILENCIO_LOST, retry: SILENCIO_RETRY, intro: SILENCIO_INTRO } : null,
  },
];

export const RUINAS_TRIGGERS: TriggerDef[] = [
  // Al pisar el patio por primera vez, La Voz presenta la quietud de la Torre
  { id: 'ruinas-llegada', tx0: 1, tx1: 6, tz0: 11, tz1: 13, when: (f) => !f.ruinas_arrived, script: RUINAS_ARRIVAL },
];
