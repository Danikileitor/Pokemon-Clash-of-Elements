/**
 * Mezcla de volúmenes: hay un volumen general y uno por categoría (música, efectos y gritos).
 * Lo que se oye de cada sonido es general × su categoría. Lógica pura, sin tocar el audio.
 */
export type Channel = 'music' | 'sfx' | 'cries';

export const CHANNELS: Channel[] = ['music', 'sfx', 'cries'];

/** Ganancia extra de cada categoría sobre la mezcla (los efectos y gritos se oyen algo más bajos que la música). */
export const CHANNEL_BOOST: Record<Channel, number> = { music: 1, sfx: 1.2, cries: 1.1 };

export const DEFAULT_MASTER = 0.45;
/** Las categorías empiezan al máximo: al principio el sonido es el de siempre y se baja lo que moleste. */
export const DEFAULT_CHANNEL = 1;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Un valor guardado (texto) convertido en volumen válido de 0 a 1; si no sirve, el de respaldo. */
export function parseLevel(raw: string | null | undefined, fallback: number): number {
  if (raw === null || raw === undefined || raw.trim() === '') return fallback;
  const v = Number(raw);
  return Number.isFinite(v) ? clamp01(v) : fallback;
}

/** Volumen final (0 a 1) de una categoría: general × categoría × su ganancia, sin pasar de 1. */
export const mixGain = (master: number, channelLevel: number, channel: Channel): number =>
  clamp01(clamp01(master) * clamp01(channelLevel) * CHANNEL_BOOST[channel]);
