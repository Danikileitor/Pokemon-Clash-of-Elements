import type { ZoneId } from '@/world/zones';

/**
 * Qué suena en cada sitio. Las pistas compuestas con `tools/music/compose.py` están en
 * `public/audio/music/generated/<id>.ogg`; sustituir una es sustituir su archivo (mismo nombre). Las tres de siempre
 * (`menu`, `meadow` y `battle`) siguen en `public/audio/music/`: `menu` suena en los menús y `meadow` y `battle` ya solo
 * sirven de respaldo si falta alguna pista compuesta.
 */
export type TrackId = string;

/** Tipo de zona: da la música de andar por ella y la del combate normal. */
export type ZoneGroup = 'prado' | 'sendero' | 'aldea' | 'camino' | 'vigias' | 'fire' | 'ice' | 'water' | 'thunder' | 'ruins';

export const ZONE_GROUP: Record<ZoneId, ZoneGroup> = {
  meadow: 'prado',
  sendero: 'sendero',
  aldea: 'aldea',
  camino: 'camino',
  vigias: 'vigias',
  alba: 'fire',
  santuario_alba: 'fire',
  ceniza: 'fire',
  caldera: 'fire',
  escarcha: 'ice',
  cumbre_escarcha: 'ice',
  orilla: 'water',
  santuario_aurora: 'water',
  trueno: 'thunder',
  cumbre_tormenta: 'thunder',
  llanura: 'thunder',
  santuario_rayo: 'thunder',
  ruinas: 'ruins',
  camino_grieta: 'ruins',
  grieta: 'ruins',
};

/** Música de andar por cada tipo de zona. */
export const WORLD_TRACK: Record<ZoneGroup, TrackId> = {
  prado: 'world-prado',
  sendero: 'world-sendero',
  aldea: 'world-aldea',
  camino: 'world-camino',
  vigias: 'world-vigias',
  fire: 'world-fire',
  ice: 'world-ice',
  water: 'world-water',
  thunder: 'world-thunder',
  ruins: 'world-ruins',
};

/** Los seis santuarios tienen su propio tema, en lugar del de su tipo de zona. */
export const SANCTUARY_TRACK: Partial<Record<ZoneId, TrackId>> = {
  santuario_alba: 'sanctuary-alba',
  caldera: 'sanctuary-caldera',
  cumbre_escarcha: 'sanctuary-escarcha',
  santuario_aurora: 'sanctuary-aurora',
  cumbre_tormenta: 'sanctuary-tormenta',
  santuario_rayo: 'sanctuary-rayo',
};

/** Música del combate normal (salvajes) en cada tipo de zona. */
export const BATTLE_TRACK: Record<ZoneGroup, TrackId> = {
  prado: 'battle-prado',
  sendero: 'battle-sendero',
  aldea: 'battle-aldea',
  camino: 'battle-camino',
  vigias: 'battle-vigias',
  fire: 'battle-fire',
  ice: 'battle-ice',
  water: 'battle-water',
  thunder: 'battle-thunder',
  ruins: 'battle-ruins',
};

/** Los duelos de la historia: cada uno suena con su propia pista (`duel-<id>`, con guiones en vez de guiones bajos). */
export const DUEL_IDS = [
  'lumen', 'cresta', 'ascua', 'forja', 'gelida', 'cala', 'centella', 'vislumbre',
  'moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou', 'silencio',
  'choque_fuego', 'choque_hielo', 'choque_rayo', 'choque_tormenta',
  'trust_moltres', 'trust_entei', 'trust_articuno', 'trust_suicune', 'trust_zapdos', 'trust_raikou',
] as const;

export const duelTrack = (id: string): TrackId | null =>
  (DUEL_IDS as readonly string[]).includes(id) ? `duel-${id.replaceAll('_', '-')}` : null;

export const worldTrack = (zone: ZoneId): TrackId => SANCTUARY_TRACK[zone] ?? WORLD_TRACK[ZONE_GROUP[zone]];

export const battleTrack = (zone: ZoneId, duelId: string | null): TrackId =>
  (duelId ? duelTrack(duelId) : null) ?? BATTLE_TRACK[ZONE_GROUP[zone]];

export interface MusicContext {
  /** Con sesión iniciada; sin ella siempre suena la de los menús. */
  inGame: boolean;
  screen: string;
  zoneId: ZoneId;
  /** El duelo de historia en curso, si el combate es uno. */
  duelId: string | null;
}

/** La pista que toca ahora: menús fuera del juego; en el mundo la de la zona; en combate la del duelo o la de la zona. */
export function trackFor({ inGame, screen, zoneId, duelId }: MusicContext): TrackId {
  if (!inGame) return 'menu';
  if (screen === 'battle') return battleTrack(zoneId, duelId);
  if (screen === 'world') return worldTrack(zoneId);
  return 'menu';
}

/** Si el archivo de una pista falta o no se puede reproducir, suena la de siempre más parecida. */
export function fallbackTrack(id: TrackId): TrackId {
  if (id === 'menu' || id === 'meadow' || id === 'battle') return id;
  return id.startsWith('battle-') || id.startsWith('duel-') ? 'battle' : 'meadow';
}

/** Las pistas de siempre, que no genera el compositor y viven fuera de `generated/`. */
export const ORIGINAL_TRACKS: readonly TrackId[] = ['menu', 'meadow', 'battle'];

/** Ruta del archivo de una pista, relativa a la raíz de la web. */
export const trackFile = (id: TrackId): string =>
  ORIGINAL_TRACKS.includes(id) ? `audio/music/${id}.ogg` : `audio/music/generated/${id}.ogg`;

/** Todas las pistas que el juego puede pedir (para comprobar que cada una tiene su archivo). */
export function allTracks(): TrackId[] {
  const ids = new Set<TrackId>(ORIGINAL_TRACKS);
  for (const t of Object.values(WORLD_TRACK)) ids.add(t);
  for (const t of Object.values(SANCTUARY_TRACK)) ids.add(t!);
  for (const t of Object.values(BATTLE_TRACK)) ids.add(t);
  for (const d of DUEL_IDS) ids.add(duelTrack(d)!);
  return [...ids];
}
