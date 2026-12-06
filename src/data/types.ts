export type ElementType =
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice'
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug'
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy';

export interface BaseStats {
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
}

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
