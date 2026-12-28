import type { EmberId } from './embers.ts';

/** Texto en las dos lenguas del juego. Puede llevar `{hero}` (el mote del protagonista). */
export interface Text {
  es: string;
  en: string;
}

/** Atajo para escribir un texto bilingüe. */
export const L = (es: string, en: string): Text => ({ es, en });

/** Quién habla: `narrator` es La Voz (sin retrato) y `hero` el protagonista. */
export type SpeakerId = 'narrator' | 'hero' | 'aska' | 'boreal' | 'lumen' | 'brasa' | 'garra' | 'savia' | 'ardan' | 'ambar' | 'cenizo' | 'chispa' | 'entei' | 'cefira' | 'nimbo' | 'cresta' | 'cierzo' | 'articuno' | 'heliana' | 'ascua' | 'moltres' | 'fumarola' | 'forja' | 'nivea' | 'gelida' | 'marea' | 'cala' | 'suicune' | 'faro' | 'centella' | 'zapdos' | 'pelusa' | 'vislumbre' | 'raikou' | 'silencio' | 'calma' | 'tormenta';

/** Una pieza de un guion. */
export type Step =
  /** Una línea de diálogo. `emotion` es la expresión del retrato (SpriteCollab): Normal, Happy, Worried, Determined… */
  | { kind: 'say'; who: SpeakerId; text: Text; emotion?: string }
  /** El jugador elige entre varias respuestas; cada una sigue su propio guion y luego se continúa. */
  | { kind: 'choice'; prompt?: Text; options: { text: Text; then: Step[] }[] }
  /** Marca una bandera de la historia (se guarda en la partida). */
  | { kind: 'flag'; flag: string }
  /** Entrega una Brasa del Eco: muestra su carta y marca la bandera `ember_<id>` al llegar a ella. */
  | { kind: 'ember'; id: EmberId }
  /** Los créditos del juego, con el epílogo del final que ha tomado el jugador. */
  | { kind: 'credits'; ending: EndingId }
  /**
   * Aplaza el disparador de escena que ha lanzado este guion: no vuelve a saltar mientras el jugador siga dentro de su
   * rectángulo; al salir y volver a entrar se ofrece otra vez. No marca ninguna bandera (no existe en el servidor).
   */
  | { kind: 'postpone' };

/** Los cuatro finales del juego (la bandera del servidor es `ending_<id>`). */
export type EndingId = 'impose' | 'mediate' | 'listen' | 'seventh';

export type Script = Step[];

export const say = (who: SpeakerId, text: Text, emotion?: string): Step => ({ kind: 'say', who, text, emotion });
export const flag = (name: string): Step => ({ kind: 'flag', flag: name });
export const ember = (id: EmberId): Step => ({ kind: 'ember', id });
export const credits = (ending: EndingId): Step => ({ kind: 'credits', ending });
export const postpone = (): Step => ({ kind: 'postpone' });
