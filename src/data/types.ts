export type ElementType =
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice'
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug'
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy';

export type StatKey = 'hp' | 'attack' | 'defense' | 'spAttack' | 'spDefense' | 'speed';

export type BaseStats = Record<StatKey, number>;

export interface Species {
  id: number; // número de la Pokédex nacional (1-1025)
  name: string;
  types: ElementType[];
  baseStats: BaseStats;
  evolvesFrom: number | null;
  evolvesTo: number[];
  isLegendary: boolean;
  isMythical: boolean;
}

/** Especie que puede ofrecerse como inicial (vista `starter_candidates`). */
export interface StarterCandidate {
  id: number;
  name: string;
  types: ElementType[];
  stats: BaseStats;
}

/** Un Pokémon concreto del jugador. */
export interface PartyMember {
  speciesId: number;
  nickname?: string;
  level: number;
  exp: number;
  currentHp: number;
}

export const MAX_ACTIVE = 4;
export const MAX_RESERVE = 4;
export const MAX_PARTY = MAX_ACTIVE + MAX_RESERVE;
