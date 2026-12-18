/**
 * Ayudas de los Guardianes en el combate final contra la tormenta del Día Partido (capítulo 11).
 *
 * Cada ayuda se dispara una sola vez, al final de la ronda en que la vida del jefe baja de su umbral. Ninguna puede
 * debilitar al jefe: el último golpe siempre es del jugador. Los números están aquí para ajustarlos en un solo sitio.
 */
export const GUARDIANS = ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou'] as const;
export type GuardianId = (typeof GUARDIANS)[number];

/** Especie (número de la Pokédex) de cada Guardián, para su retrato. */
export const GUARDIAN_SPECIES: Record<GuardianId, number> = { moltres: 146, entei: 244, articuno: 144, suicune: 245, zapdos: 145, raikou: 243 };
/** Tipo del efecto visual cuando un Guardián ayuda. */
export const GUARDIAN_ELEMENT: Record<GuardianId, string> = { moltres: 'fire', entei: 'fire', articuno: 'ice', suicune: 'water', zapdos: 'electric', raikou: 'electric' };

export type AidKind = 'heal-team' | 'boost-team' | 'weaken-boss' | 'cure-revive' | 'bolt' | 'big-bolt';

export interface AidDef {
  guardian: GuardianId;
  kind: AidKind;
  /** Se dispara cuando la vida del jefe es de este porcentaje o menos. */
  threshold: number;
}

/** De la menos urgente a la más: el orden de los umbrales (de mayor a menor vida) es el orden en que saltan. */
export const GUARDIAN_AIDS: readonly AidDef[] = [
  { guardian: 'moltres', kind: 'heal-team', threshold: 85 },
  { guardian: 'entei', kind: 'boost-team', threshold: 70 },
  { guardian: 'articuno', kind: 'weaken-boss', threshold: 55 },
  { guardian: 'suicune', kind: 'cure-revive', threshold: 40 },
  { guardian: 'zapdos', kind: 'bolt', threshold: 25 },
  { guardian: 'raikou', kind: 'big-bolt', threshold: 10 },
];

export const AID_NUMBERS = {
  /** Moltres: fracción de los PS máximos que cura a cada miembro del equipo. */
  healFraction: 0.25,
  /** Suicune: fracción de los PS máximos con la que vuelve el debilitado. */
  reviveFraction: 0.5,
  /** Zapdos y Raikou: daño fijo, como fracción de los PS máximos del jefe. */
  boltFraction: 0.08,
  bigBoltFraction: 0.15,
} as const;

/** Estado de las ayudas de un combate: cuáles faltan por disparar y qué rival es «el jefe». */
export interface AidState {
  def: AidDef;
  fired: boolean;
}
