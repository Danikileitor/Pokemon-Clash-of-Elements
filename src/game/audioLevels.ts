import { gainToTarget } from '@/game/loudness';
import { MUSIC_LEVELS, SFX_LEVELS } from '@/game/audioLevels.data';

/**
 * Nivel común del sonido. La música, los efectos y los gritos se grabaron o sintetizaron a niveles muy distintos (los
 * efectos, entre −43 y −13 LUFS; la música, a −15; los gritos reales de PokéAPI, a −10 de media), así que el deslizador de
 * cada uno no significaba lo mismo. Cada sonido se lleva a `TARGET_LUFS`: al 100 % de su deslizador suena igual de fuerte
 * que cualquier otro al suyo, y los deslizadores sirven para mezclar de verdad.
 */
export const TARGET_LUFS = -16;

/**
 * Pico máximo de un efecto tras igualarlo (dBFS), antes del limitador de la salida (`audioContext.ts`). Los efectos tienen
 * golpes muy cortos y muy altos sobre un cuerpo bajo: para que su cuerpo llegue al nivel común hay que dejar que el golpe
 * pase de 0 y que el limitador lo recorte; sin él, esos efectos sonarían unos decibelios por debajo del resto.
 */
export const CEILING_DB = 3;
/** Los gritos vienen de fuera y algunos ya llegan al límite: se les deja algo más de margen. */
export const CRY_CEILING_DB = -1;

/**
 * Ajuste fino (dB) de efectos que no deben sonar tan fuertes como el resto aunque se igualen: el blip del texto se oye
 * cada pocas letras y un tictac de quemadura es un aviso, no un golpe.
 */
export const SFX_TRIM_DB: Readonly<Record<string, number>> = { 'cue:blip': -12, 'cue:burnTick': -4 };

const db = (x: number) => 10 ** (x / 20);

/** Escala (nunca más de 1: los navegadores no dejan subir el volumen de una pista) que baja una pista al nivel común. */
export function musicScale(trackId: string): number {
  const level = MUSIC_LEVELS[trackId];
  if (!level) return 1;
  return Math.min(1, db(TARGET_LUFS - level[0]));
}

/** Ganancia que lleva un efecto de sonido al nivel común, sin pasar del pico máximo; 1 si no está medido. */
export function sfxScale(key: string): number {
  const level = SFX_LEVELS[key];
  if (!level) return 1;
  return gainToTarget(level[0], level[1], TARGET_LUFS + (SFX_TRIM_DB[key] ?? 0), CEILING_DB);
}

/** Ganancia que lleva un grito (medido al cargarlo) al nivel común. */
export const cryScale = (lufs: number, peak: number): number => gainToTarget(lufs, peak, TARGET_LUFS, CRY_CEILING_DB);
