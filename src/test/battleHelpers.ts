import {
  calcStats,
  newVolatile,
  type BattleMove,
  type Combatant,
  type Effectiveness,
  type MoveEffects,
} from '@/battle/engine';

/** Ayudas para escribir pruebas del motor de combate. No forman parte del juego. */

export const BASE_STATS = calcStats({ hp: 60, attack: 60, defense: 60, spAttack: 60, spDefense: 60, speed: 60 }, 20);

/** Tabla de tipos mínima: lo justo para probar supereficaz, poco eficaz e inmune. */
const CHART: Record<string, number> = {
  'water,fire': 2,
  'fire,water': 0.5,
  'water,water': 0.5,
  'fire,grass': 2,
  'electric,water': 2,
  'electric,ground': 0,
};
export const chart: Effectiveness = (attacking, defending) => CHART[`${attacking},${defending}`] ?? 1;
export const flatChart: Effectiveness = () => 1;

export const effects = (o: Partial<MoveEffects> = {}): MoveEffects => ({
  target: 'selected',
  ailment: null,
  ailmentChance: 0,
  flinchChance: 0,
  statChanges: [],
  statChance: 0,
  statTarget: 'target',
  drain: 0,
  healing: 0,
  critRate: 0,
  minHits: null,
  maxHits: null,
  ...o,
});

export const move = (name: string, o: Partial<BattleMove> = {}): BattleMove => ({
  id: 1,
  name,
  type: 'normal',
  category: 'physical',
  power: 40,
  accuracy: null, // null = no falla
  pp: 30,
  maxPp: 30,
  priority: 0,
  ...o,
});

/** Un movimiento de estado que no hace nada: sirve para dejar pasar turnos. */
export const noop = (): BattleMove => move('noop', { category: 'status', power: null, effects: effects() });

export const mon = (name: string, moves: BattleMove[], types: string[] = ['normal'], speed = 60, level = 20): Combatant => {
  const stats = { ...calcStats({ hp: 60, attack: 60, defense: 60, spAttack: 60, spDefense: 60, speed: 60 }, level), speed };
  return { ...newVolatile(), speciesId: 1, name, types, level, stats, hp: stats.hp, moves };
};

export const attack = (slot: number, target: number, side: 'player' | 'enemy' = 'enemy', moveIndex = 0) =>
  ({ kind: 'move' as const, slot, moveIndex, target: { side, slot: target } });
