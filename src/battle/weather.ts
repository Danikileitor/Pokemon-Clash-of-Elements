import type { Combatant } from './engine';

/**
 * Climas del combate: reglas puras (tablas y funciones sin estado). El motor (`engine.ts`) guarda el clima en el
 * `BattleState` y las usa; la interfaz las usa para el texto y los efectos visuales.
 *
 * Hay cinco: sol, lluvia, tormenta de arena, granizo (daña) y nieve (no daña, protege a los de hielo).
 */
export type Weather = 'sun' | 'rain' | 'sand' | 'hail' | 'snow';
export const WEATHERS: readonly Weather[] = ['sun', 'rain', 'sand', 'hail', 'snow'];

/** Rondas que dura un clima, lo cause un movimiento o una habilidad. */
export const WEATHER_TURNS = 5;

/** Movimientos que cambian el clima (por su identificador de PokéAPI). */
export const WEATHER_MOVES: Record<string, Weather> = {
  'sunny-day': 'sun',
  'rain-dance': 'rain',
  'sandstorm': 'sand',
  'hail': 'hail',
  'snowscape': 'snow',
};

/** Habilidades que cambian el clima al entrar en combate. */
export const WEATHER_ABILITIES: Record<string, Weather> = {
  'drought': 'sun',
  'drizzle': 'rain',
  'sand-stream': 'sand',
  'snow-warning': 'snow',
};

/** Habilidades que anulan el clima mientras estén en combate. */
export const WEATHER_NEGATING: readonly string[] = ['cloud-nine', 'air-lock'];

export const isIcy = (w: Weather | null) => w === 'hail' || w === 'snow';

/** Multiplicador de potencia del clima según el tipo del movimiento: el sol potencia el fuego, la lluvia el agua. */
export function weatherPowerMod(w: Weather | null, moveType: string): number {
  if (w === 'sun') return moveType === 'fire' ? 1.5 : moveType === 'water' ? 0.5 : 1;
  if (w === 'rain') return moveType === 'water' ? 1.5 : moveType === 'fire' ? 0.5 : 1;
  return 1;
}

/** Tipo y potencia de Meteorobola (`weather-ball`) según el clima. */
export const WEATHER_BALL_TYPE: Record<Weather, string> = { sun: 'fire', rain: 'water', sand: 'rock', hail: 'ice', snow: 'ice' };
export const WEATHER_BALL_BASE = 50;

/** Tipo con el que golpea un movimiento: Meteorobola (`weather-ball`) toma el del clima; el resto, el suyo. */
export const effectiveMoveType = (slug: string | undefined, type: string, w: Weather | null) =>
  slug === 'weather-ball' && w ? WEATHER_BALL_TYPE[w] : type;

/** Rayo Solar y Cuchilla Solar: sin sol (y con otro clima) pierden la mitad de potencia. */
export const SOLAR_MOVES: readonly string[] = ['solar-beam', 'solar-blade'];
export const solarPowerMod = (w: Weather | null) => (w && w !== 'sun' ? 0.5 : 1);

/**
 * Precisión de movimientos que dependen del clima. Devuelve `undefined` si el movimiento no depende de él;
 * `null` si no puede fallar (la lluvia con Trueno y Vendaval, la nieve y el granizo con Ventisca) y un número si cambia.
 */
export function weatherAccuracy(slug: string | undefined, w: Weather | null): number | null | undefined {
  if (slug === 'thunder' || slug === 'hurricane') return w === 'rain' ? null : w === 'sun' ? 50 : undefined;
  if (slug === 'blizzard') return isIcy(w) ? null : undefined;
  return undefined;
}

/** Movimientos de curación que cambian con el clima: la fracción de PS que recuperan (como porcentaje). */
export const HEAL_BY_WEATHER: readonly string[] = ['synthesis', 'morning-sun', 'moonlight'];
export function weatherHealPercent(slug: string | undefined, base: number, w: Weather | null): number {
  if (slug && HEAL_BY_WEATHER.includes(slug)) return w === 'sun' ? 67 : w ? 25 : base;
  if (slug === 'shore-up') return w === 'sand' ? 67 : base;
  return base;
}

/** Habilidades que duplican la Velocidad con su clima. */
export const SPEED_ABILITIES: Record<string, readonly Weather[]> = {
  'chlorophyll': ['sun'],
  'swift-swim': ['rain'],
  'sand-rush': ['sand'],
  'slush-rush': ['hail', 'snow'],
};
export function weatherSpeedMod(c: Pick<Combatant, 'ability'>, w: Weather | null): number {
  const list = c.ability ? SPEED_ABILITIES[c.ability] : undefined;
  return list && w && list.includes(w) ? 2 : 1;
}

/** ¿Le hace daño el clima a este Pokémon al final de la ronda? Solo la tormenta de arena y el granizo. */
export function takesWeatherDamage(c: Pick<Combatant, 'types' | 'ability'>, w: Weather | null): boolean {
  const a = c.ability ?? '';
  if (w === 'sand') {
    return !c.types.some((t) => t === 'rock' || t === 'ground' || t === 'steel')
      && !['sand-veil', 'sand-rush', 'sand-force', 'overcoat', 'magic-guard'].includes(a);
  }
  if (w === 'hail') {
    return !c.types.includes('ice') && !['ice-body', 'snow-cloak', 'slush-rush', 'overcoat', 'magic-guard'].includes(a);
  }
  return false;
}

/** Símbolo de cada clima para el indicador de la interfaz. */
export const WEATHER_ICON: Record<Weather, string> = { sun: '☀', rain: '☂', sand: '≋', hail: '◆', snow: '❄' };
