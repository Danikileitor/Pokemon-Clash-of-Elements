// Motor de combate por turnos (sin dependencias de render ni de red, para poder probarlo en Node).
//
// Cada bando tiene un equipo de hasta 8: las posiciones 0-3 combaten y 4-7 son la reserva.
// Un Pokémon debilitado se queda en su hueco hasta que se cambia por uno de la reserva.
// Cada turno todos los activos eligen una acción; se ordenan por prioridad y velocidad y se resuelven.
// De momento los movimientos de estado no hacen nada (los efectos llegarán más adelante).

import { itemById, type ItemDef } from './items.ts';
import { AID_NUMBERS, type AidDef, type AidKind, type AidState, type GuardianId } from './aidDefs.ts';
import {
  SOLAR_MOVES, WEATHER_ABILITIES, WEATHER_MOVES, WEATHER_NEGATING, WEATHER_TURNS, effectiveMoveType, isIcy, solarPowerMod,
  takesWeatherDamage, weatherAccuracy, weatherHealPercent, weatherPowerMod, weatherSpeedMod, type Weather,
} from './weather';

export type Side = 'player' | 'enemy';
export type Category = 'physical' | 'special' | 'status';

export interface Stats {
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
}

/** Estadísticas que suben o bajan durante el combate (etapas de -6 a +6). */
export type StageStat = 'attack' | 'defense' | 'spAttack' | 'spDefense' | 'speed' | 'accuracy' | 'evasion';
export const STAGE_STATS: StageStat[] = ['attack', 'defense', 'spAttack', 'spDefense', 'speed', 'accuracy', 'evasion'];
export type Stages = Record<StageStat, number>;

/** Estados persistentes: un Pokémon solo puede tener uno a la vez. */
export type Ailment = 'paralysis' | 'burn' | 'poison' | 'sleep' | 'freeze';
const AILMENTS: readonly string[] = ['paralysis', 'burn', 'poison', 'sleep', 'freeze'];

/** A quién afecta un movimiento. */
export type MoveTarget = 'selected' | 'user' | 'all-opponents' | 'random-opponent';

export interface MoveEffects {
  target: MoveTarget;
  /** «paralysis», «burn», «poison», «sleep», «freeze», «confusion»… (otros se ignoran). */
  ailment: string | null;
  /** Porcentaje; 0 en un movimiento de estado significa siempre. */
  ailmentChance: number;
  flinchChance: number;
  statChanges: { stat: StageStat; change: number }[];
  statChance: number;
  /** Quién recibe los cambios de estadísticas. */
  statTarget: 'user' | 'target';
  /** >0 cura ese % del daño causado; <0 retroceso. */
  drain: number;
  /** % de PS máximos que recupera el usuario. */
  healing: number;
  /** 0 normal, 1 alta, 2+ muy alta probabilidad de crítico. */
  critRate: number;
  minHits: number | null;
  maxHits: number | null;
}

export interface BattleMove {
  /** Identificador de PokéAPI (`sunny-day`, `thunder`…); lo usan los movimientos que dependen del clima. */
  slug?: string;
  id: number;
  name: string;
  type: string;
  category: Category;
  power: number | null;
  /** null = no falla nunca */
  accuracy: number | null;
  pp: number;
  maxPp: number;
  priority: number;
  effects?: MoveEffects;
}

/** Lo que cambia durante un combate en cada Pokémon. */
export interface Volatile {
  status: Ailment | null;
  /** Turnos de sueño que le quedan. */
  sleepTurns: number;
  /** Turnos de confusión que le quedan (0 = no confuso). */
  confusion: number;
  stages: Stages;
  flinched: boolean;
  /** Absorbió un ataque de fuego con Absorbe Fuego: sus ataques de fuego salen potenciados hasta que se retire. */
  flashFire?: boolean;
}

export const newStages = (): Stages => ({ attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0, accuracy: 0, evasion: 0 });
export const newVolatile = (): Volatile => ({ status: null, sleepTurns: 0, confusion: 0, stages: newStages(), flinched: false, flashFire: false });

export interface Combatant extends Volatile {
  speciesId: number;
  name: string;
  types: string[];
  level: number;
  stats: Stats; // estadísticas ya calculadas (hp = PS máximos)
  hp: number;
  moves: BattleMove[];
  /** Objeto equipado (id de `items.ts`); null/ausente = ninguno. Una baya se consume al usarse. */
  heldItem?: string | null;
  /** Habilidad (nombre de PokéAPI: `blaze`, `intimidate`…); null/ausente = ninguna. Ver `abilities.ts`. */
  ability?: string | null;
  /** Nombre de la habilidad en el idioma del jugador (para los mensajes). */
  abilityName?: string | null;
  /** Rival de jefe (un Guardián): se dibuja más grande. No cambia nada del combate. */
  boss?: boolean;
}

export interface BattleState {
  teams: Record<Side, Combatant[]>;
  /** Cuántos del principio del equipo combaten a la vez (el resto es reserva). */
  active: Record<Side, number>;
  turn: number;
  winner: Side | null;
  /** Clima del campo y rondas que le quedan (null = despejado). Ver `weather.ts`. */
  /** Clima del campo. `turns: null` = permanente (el clima base de la zona, que no se agota). */
  weather: { kind: Weather; turns: number | null } | null;
  /** Clima propio del lugar del combate: es el que vuelve cuando se acaba un clima provocado. */
  baseWeather: Weather | null;
  /** Ayudas de los Guardianes (solo en el combate final): se disparan al final de la ronda según la vida del jefe. */
  aids?: AidState[];
  /** Posición del rival al que miran las ayudas (el jefe). */
  aidBoss?: number;
  /** Raikou: en la ronda siguiente todo el bando indicado actúa antes que el otro. Se limpia al acabar esa ronda. */
  firstNext?: Side | null;
}

export type Target = { side: Side; slot: number };

export type Action =
  | { kind: 'move'; slot: number; moveIndex: number; target: Target }
  | { kind: 'switch'; slot: number; with: number }
  /** Usar un objeto sobre un miembro del propio equipo (`target` = posición en el equipo, 0-7). */
  | { kind: 'item'; slot: number; itemId: string; target: number };

export type BattleEvent =
  | { type: 'turn'; turn: number }
  | { type: 'move'; side: Side; slot: number; move: string; moveType: string; category: Category; targets: { side: Side; slot: number }[] }
  | { type: 'miss'; side: Side; slot: number }
  | { type: 'damage'; side: Side; slot: number; amount: number; hp: number; effectiveness: number; crit: boolean }
  | { type: 'noEffect'; side: Side; slot: number }
  | { type: 'status'; side: Side; slot: number; move: string } // el movimiento no hizo nada
  | { type: 'failed'; side: Side; slot: number } // el efecto no pudo aplicarse
  | { type: 'faint'; side: Side; slot: number; name: string }
  | { type: 'switch'; side: Side; slot: number; with: number; from: string; to: string }
  | { type: 'noPp'; side: Side; slot: number }
  | { type: 'ailment'; side: Side; slot: number; ailment: Ailment }
  | { type: 'cured'; side: Side; slot: number; ailment: Ailment } // despierta o se descongela
  | { type: 'confused'; side: Side; slot: number }
  | { type: 'confusionEnd'; side: Side; slot: number }
  | { type: 'confusionHit'; side: Side; slot: number; amount: number; hp: number }
  | { type: 'cantMove'; side: Side; slot: number; reason: 'paralysis' | 'sleep' | 'freeze' | 'flinch' }
  | { type: 'statusDamage'; side: Side; slot: number; ailment: 'burn' | 'poison'; amount: number; hp: number }
  | { type: 'stat'; side: Side; slot: number; stat: StageStat; change: number; stage: number }
  | { type: 'statLimit'; side: Side; slot: number; stat: StageStat; up: boolean }
  | { type: 'heal'; side: Side; slot: number; amount: number; hp: number }
  | { type: 'recoil'; side: Side; slot: number; amount: number; hp: number }
  | { type: 'hits'; count: number }
  | { type: 'item'; side: Side; slot: number; item: string; target: number }
  | { type: 'revive'; side: Side; slot: number; hp: number }
  /** Una habilidad entra en juego: anula un golpe (`immune`), lo absorbe (`absorb`) o salta su efecto (`trigger`). */
  | { type: 'ability'; side: Side; slot: number; ability: string; name: string; reason: 'immune' | 'absorb' | 'trigger' }
  /** El clima cambia (`start`), se mantiene una ronda más (`tick`), termina (`end`) o no pudo cambiar (`fail`). */
  | { type: 'weather'; weather: Weather | null; turns: number | null; reason: 'start' | 'tick' | 'end' | 'restore' | 'fail' }
  | { type: 'weatherDamage'; side: Side; slot: number; weather: Weather; amount: number; hp: number }
  /** Un Guardián ayuda al Eco entre turnos (los efectos que provoca vienen como eventos aparte). */
  | { type: 'aid'; guardian: GuardianId; kind: AidKind }
  | { type: 'end'; winner: Side };

/** El jugador combate con 4 y tiene hasta 4 en reserva. */
export const PLAYER_ACTIVE = 4;
export const MAX_TEAM = 8;

/** Generador pseudoaleatorio con semilla (mulberry32): permite repetir un combate exacto en las pruebas. */
export type Rng = () => number;
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Multiplicador de tipos: (tipo atacante, tipo defensor) → 0, 0.5, 1 o 2. */
export type Effectiveness = (attacking: string, defending: string) => number;

// ---------- Estadísticas ----------

/** Estadísticas de nivel L con IV 31, sin EV y naturaleza neutra (fórmula de los juegos). */
export function calcStats(base: Stats, level: number): Stats {
  const other = (b: number) => Math.floor(((2 * b + 31) * level) / 100) + 5;
  return {
    hp: Math.floor(((2 * base.hp + 31) * level) / 100) + level + 10,
    attack: other(base.attack),
    defense: other(base.defense),
    spAttack: other(base.spAttack),
    spDefense: other(base.spDefense),
    speed: other(base.speed),
  };
}

// ---------- Daño ----------

export const CRIT_CHANCE = 1 / 24;
/** Probabilidad de crítico según el nivel de probabilidad del movimiento (0, 1, 2, 3+). */
const critChance = (rate: number) => [CRIT_CHANCE, 1 / 8, 1 / 2, 1][Math.max(0, Math.min(3, rate))];

export function typeMultiplier(chart: Effectiveness, moveType: string, defenderTypes: string[]): number {
  return defenderTypes.reduce((m, t) => m * chart(moveType, t), 1);
}

/** Multiplicador de una etapa de ataque/defensa/velocidad: +1 = ×1.5, +2 = ×2… -1 = ×2/3… */
export const stageMultiplier = (n: number) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
/** Multiplicador de precisión/evasión: +1 = ×4/3… */
export const accuracyMultiplier = (n: number) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n));

/** Velocidad real: etapas y parálisis. */
export function effectiveSpeed(c: Combatant, weather: Weather | null = null): number {
  return Math.max(1, Math.floor(c.stats.speed * stageMultiplier(c.stages.speed) * (c.status === 'paralysis' ? 0.5 : 1) * weatherSpeedMod(c, weather)));
}

export interface DamageResult {
  damage: number;
  effectiveness: number;
  crit: boolean;
}

/**
 * Clima que se nota ahora mismo: el del campo, salvo que un Pokémon activo lleve Aclimatación o Bucle aire,
 * que lo anulan mientras estén en combate.
 */
export function activeWeather(state: BattleState): Weather | null {
  if (!state.weather) return null;
  for (const side of ['player', 'enemy'] as const) {
    for (const slot of liveActive(state, side)) {
      const ab = state.teams[side][slot].ability;
      if (ab && WEATHER_NEGATING.includes(ab)) return null;
    }
  }
  return state.weather.kind;
}

/**
 * Cambia el clima del campo. Dura `WEATHER_TURNS` rondas, salvo que sea el clima base del lugar, que es permanente.
 * Devuelve false si ya era ese.
 */
export function setWeather(state: BattleState, kind: Weather, events: BattleEvent[]): boolean {
  if (state.weather?.kind === kind) return false;
  const turns = kind === state.baseWeather ? null : WEATHER_TURNS;
  state.weather = { kind, turns };
  events.push({ type: 'weather', weather: kind, turns, reason: 'start' });
  return true;
}

/** Habilidades que anulan o absorben los golpes de un tipo, y qué hacen al recibirlos. */
const ABSORB: Record<string, { type: string; kind: 'immune' | 'heal' | 'flash' | 'boost'; stat?: StageStat }> = {
  'levitate': { type: 'ground', kind: 'immune' },
  'flash-fire': { type: 'fire', kind: 'flash' },
  'water-absorb': { type: 'water', kind: 'heal' },
  'dry-skin': { type: 'water', kind: 'heal' },
  'volt-absorb': { type: 'electric', kind: 'heal' },
  'lightning-rod': { type: 'electric', kind: 'boost', stat: 'spAttack' },
  'storm-drain': { type: 'water', kind: 'boost', stat: 'spAttack' },
  'sap-sipper': { type: 'grass', kind: 'boost', stat: 'attack' },
  'motor-drive': { type: 'electric', kind: 'boost', stat: 'speed' },
};
const absorbRule = (c: Combatant, moveType: string) => {
  const r = c.ability ? ABSORB[c.ability] : undefined;
  return r && r.type === moveType ? r : null;
};
const has = (c: Combatant, ...slugs: string[]) => !!c.ability && slugs.includes(c.ability);

/** Daño de un golpe de un movimiento ofensivo. Devuelve 0 si el defensor es inmune (por tipo o por habilidad). */
export function calcDamage(
  attacker: Combatant,
  defender: Combatant,
  move: BattleMove,
  chart: Effectiveness,
  rng: Rng,
  weather: Weather | null = null,
): DamageResult {
  // Meteorobola cambia de tipo con el clima y dobla su potencia
  const mtype = effectiveMoveType(move.slug, move.type, weather);
  let power = (move.power ?? 0) * (move.slug === 'weather-ball' && weather ? 2 : 1);
  const physical = move.category === 'physical';
  const struggle = move === STRUGGLE;

  const effectiveness = typeMultiplier(chart, mtype, defender.types);
  if (effectiveness === 0) return { damage: 0, effectiveness, crit: false };
  if (absorbRule(defender, mtype)) return { damage: 0, effectiveness: 0, crit: false };
  // Superviviente nato (Wonder Guard): solo le hacen daño los golpes supereficaces
  if (!struggle && has(defender, 'wonder-guard') && effectiveness <= 1) return { damage: 0, effectiveness: 0, crit: false };

  // Potencia: Técnico y las habilidades de apuro (con un tercio de vida o menos) y Absorbe Fuego
  if (!struggle) {
    power *= weatherPowerMod(weather, mtype); // el sol potencia el fuego y la lluvia el agua
    if (move.slug && SOLAR_MOVES.includes(move.slug)) power *= solarPowerMod(weather);
    if (has(attacker, 'sand-force') && weather === 'sand' && (mtype === 'rock' || mtype === 'ground' || mtype === 'steel')) power *= 1.3;
    if (has(attacker, 'technician') && power <= 60) power *= 1.5;
    const pinch = attacker.hp * 3 <= attacker.stats.hp;
    if (pinch && ((has(attacker, 'blaze') && mtype === 'fire') || (has(attacker, 'torrent') && mtype === 'water')
      || (has(attacker, 'overgrow') && mtype === 'grass') || (has(attacker, 'swarm') && mtype === 'bug'))) power *= 1.5;
    if (attacker.flashFire && mtype === 'fire') power *= 1.5;
  }

  const crit = rng() < critChance(move.effects?.critRate ?? 0);
  // En un crítico se ignoran las etapas desfavorables al atacante
  const atkStage = attacker.stages[physical ? 'attack' : 'spAttack'];
  const defStage = defender.stages[physical ? 'defense' : 'spDefense'];
  let atk = (physical ? attacker.stats.attack : attacker.stats.spAttack) * stageMultiplier(crit ? Math.max(0, atkStage) : atkStage);
  let def = (physical ? defender.stats.defense : defender.stats.spDefense) * stageMultiplier(crit ? Math.min(0, defStage) : defStage);
  if (physical && has(attacker, 'huge-power', 'pure-power')) atk *= 2;
  if (!physical && weather === 'sun' && has(attacker, 'solar-power')) atk *= 1.5;
  if (physical && attacker.status) {
    if (has(attacker, 'guts')) atk *= 1.5; // con Agallas un estado potencia el ataque y la quemadura no lo reduce
    else if (attacker.status === 'burn') atk *= 0.5;
  }
  if (physical && defender.status && has(defender, 'marvel-scale')) def *= 1.5;
  if (physical && has(defender, 'fur-coat')) def *= 2;
  // La tormenta de arena protege a los de roca (Def. esp. ×1,5) y la nieve a los de hielo (Defensa ×1,5)
  if (!physical && weather === 'sand' && defender.types.includes('rock')) def *= 1.5;
  if (physical && weather === 'snow' && defender.types.includes('ice')) def *= 1.5;

  const base = Math.floor((Math.floor((2 * attacker.level) / 5 + 2) * power * atk) / def / 50) + 2;
  const stab = attacker.types.includes(mtype) ? (has(attacker, 'adaptability') ? 2 : 1.5) : 1;
  const roll = 0.85 + rng() * 0.15;

  // Modificadores finales según la habilidad de quien recibe el golpe y la del que lo da
  let mod = 1;
  if (has(defender, 'thick-fat') && (mtype === 'fire' || mtype === 'ice')) mod *= 0.5;
  if (has(defender, 'heatproof') && mtype === 'fire') mod *= 0.5;
  if (has(defender, 'dry-skin') && mtype === 'fire') mod *= 1.25;
  if (has(defender, 'multiscale') && defender.hp === defender.stats.hp) mod *= 0.5;
  if (has(defender, 'solid-rock', 'filter') && effectiveness > 1) mod *= 0.75;
  if (has(attacker, 'tinted-lens') && effectiveness < 1) mod *= 2;

  const damage = Math.max(1, Math.floor(base * (crit ? 1.5 : 1) * stab * effectiveness * roll * mod));
  return { damage, effectiveness, crit };
}

// ---------- Estado del combate ----------

/**
 * El jugador lleva hasta 8 (4 activos + reserva). El enemigo lleva de 1 a 8 y, salvo que se indique
 * `enemyActive`, todos combaten a la vez, sin reserva.
 */
export function createBattle(
  player: Combatant[],
  enemy: Combatant[],
  options: { enemyActive?: number; weather?: Weather | null; aids?: readonly AidDef[]; aidBoss?: number } = {},
): BattleState {
  for (const [name, team] of [['jugador', player], ['enemigo', enemy]] as const) {
    if (team.length === 0 || team.length > MAX_TEAM) throw new Error(`Equipo ${name} no válido (${team.length}).`);
  }
  const enemyActive = Math.min(options.enemyActive ?? enemy.length, enemy.length);
  return {
    teams: { player: player.map(clone), enemy: enemy.map(clone) },
    active: { player: Math.min(PLAYER_ACTIVE, player.length), enemy: enemyActive },
    turn: 0,
    winner: null,
    weather: options.weather ? { kind: options.weather, turns: null } : null,
    baseWeather: options.weather ?? null,
    ...(options.aids ? { aids: options.aids.map((def) => ({ def, fired: false })), aidBoss: options.aidBoss ?? 0 } : {}),
  };
}

const clone = (c: Combatant): Combatant => ({
  ...newVolatile(),
  ...c,
  stats: { ...c.stats },
  stages: { ...newStages(), ...(c.stages ?? {}) },
  moves: c.moves.map((m) => ({ ...m })),
});

export const isAlive = (c: Combatant | undefined) => !!c && c.hp > 0;

/** Posiciones activas (0-3) que siguen en pie. */
export function liveActive(state: BattleState, side: Side): number[] {
  return state.teams[side]
    .slice(0, state.active[side])
    .map((c, i) => (isAlive(c) ? i : -1))
    .filter((i) => i >= 0);
}

/** Posiciones de reserva (4-7) con un Pokémon vivo. */
export function liveReserve(state: BattleState, side: Side): number[] {
  return state.teams[side]
    .map((c, i) => (i >= state.active[side] && isAlive(c) ? i : -1))
    .filter((i) => i >= 0);
}

/**
 * Sustituye a un activo debilitado por uno vivo de la reserva. Es gratuito y se hace entre turnos
 * (el jugador elige a quién sacar; el enemigo saca al primero vivo con `autoReplace`).
 */
export function replaceFainted(state: BattleState, side: Side, slot: number, withSlot: number): BattleEvent | null {
  const team = state.teams[side];
  if (slot < 0 || slot >= state.active[side] || isAlive(team[slot])) return null;
  if (withSlot < state.active[side] || withSlot >= MAX_TEAM || !isAlive(team[withSlot])) return null;
  const from = team[slot]?.name ?? '';
  [team[slot], team[withSlot]] = [team[withSlot], team[slot]];
  return { type: 'switch', side, slot, with: withSlot, from, to: team[slot].name };
}

/** Rellena con la reserva todos los huecos debilitados de un bando (lo usa el enemigo). */
export function autoReplace(state: BattleState, side: Side): BattleEvent[] {
  const out: BattleEvent[] = [];
  for (let slot = 0; slot < state.active[side]; slot++) {
    const reserve = liveReserve(state, side)[0];
    if (reserve === undefined) break;
    const ev = replaceFainted(state, side, slot, reserve);
    if (ev) out.push(ev, ...entryEvents(state, side, slot));
  }
  return out;
}

const hasAnyAlive = (team: Combatant[]) => team.some(isAlive);

/** Movimientos que se pueden usar ahora (con PP). Si no queda ninguno, se usa Forcejeo. */
export const usableMoves = (c: Combatant) => c.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.pp > 0);



export const STRUGGLE: BattleMove = {
  id: 0, name: 'struggle', type: 'typeless', category: 'physical',
  power: 50, accuracy: null, pp: 1, maxPp: 1, priority: 0,
};

/** ¿Hay que elegir objetivo? (los movimientos sobre uno mismo o sobre todos los rivales no lo piden) */
export const needsTarget = (m: BattleMove) => !m.effects || m.effects.target === 'selected';

// ---------- Estados ----------

/** Tipos inmunes a cada estado. */
const IMMUNE: Record<string, string[]> = {
  burn: ['fire'],
  paralysis: ['electric'],
  freeze: ['ice'],
  poison: ['poison', 'steel'],
};

const asAilment = (a: string | null): Ailment | 'confusion' | null =>
  a === 'confusion' ? 'confusion' : a && AILMENTS.includes(a) ? (a as Ailment) : null;

const rand = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

/** Intenta aplicar un estado; añade el suceso correspondiente. Devuelve si se aplicó. */
/** Habilidades que impiden cada estado. */
const STATUS_GUARD: Record<string, string[]> = {
  paralysis: ['limber'],
  poison: ['immunity'],
  sleep: ['insomnia', 'vital-spirit'],
  burn: ['water-veil'],
  freeze: ['magma-armor'],
  confusion: ['own-tempo'],
};

/** `from`: quién lo provoca con un movimiento (para Sincronía). */
function applyAilment(
  state: BattleState, side: Side, slot: number, ailment: Ailment | 'confusion', rng: Rng, events: BattleEvent[],
  from?: { side: Side; slot: number },
): boolean {
  const c = state.teams[side][slot];
  if (!isAlive(c)) return false;
  const blocked = () => {
    // Defensa Hoja: con sol, ningún estado (la confusión sí entra)
    const leaf = ailment !== 'confusion' && has(c, 'leaf-guard') && activeWeather(state) === 'sun';
    if (!leaf && (!c.ability || !STATUS_GUARD[ailment]?.includes(c.ability))) return false;
    events.push(abilityEvent(c, side, slot, 'immune'));
    return true;
  };
  if (ailment === 'confusion') {
    if (c.confusion > 0 || blocked()) return false;
    c.confusion = rand(rng, 2, 4);
    events.push({ type: 'confused', side, slot });
    return true;
  }
  if (c.status || c.types.some((t) => IMMUNE[ailment]?.includes(t)) || blocked()) return false;
  c.status = ailment;
  c.sleepTurns = ailment === 'sleep' ? rand(rng, 1, 3) : 0;
  events.push({ type: 'ailment', side, slot, ailment });
  // Sincronía: quemadura, veneno o parálisis se devuelven a quien los provocó
  if (from && has(c, 'synchronize') && (ailment === 'paralysis' || ailment === 'burn' || ailment === 'poison')) {
    const source = state.teams[from.side][from.slot];
    if (isAlive(source) && !source.status) {
      const echo: BattleEvent[] = [];
      if (applyAilment(state, from.side, from.slot, ailment, rng, echo)) events.push(abilityEvent(c, side, slot, 'trigger'), ...echo);
    }
  }
  return true;
}

/** Sube o baja una estadística; devuelve si cambió algo. */
function changeStage(
  state: BattleState, side: Side, slot: number, stat: StageStat, change: number, events: BattleEvent[], fromFoe: false | 'move' | 'intimidate' = false,
): boolean {
  const c = state.teams[side][slot];
  if (!isAlive(c) || change === 0) return false;
  // Cuerpo Puro y Humo Blanco frenan toda bajada de un rival; Corte Fuerte, la del Ataque; Foco interno, solo la de Intimidación; Vista Lince, la de Precisión
  if (fromFoe && change < 0 && (has(c, 'clear-body', 'white-smoke') || (has(c, 'hyper-cutter') && stat === 'attack') || (has(c, 'inner-focus') && fromFoe === 'intimidate') || (has(c, 'keen-eye') && stat === 'accuracy'))) {
    events.push(abilityEvent(c, side, slot, 'immune'));
    return false;
  }
  const now = c.stages[stat];
  const next = Math.max(-6, Math.min(6, now + change));
  if (next === now) {
    events.push({ type: 'statLimit', side, slot, stat, up: change > 0 });
    return false;
  }
  c.stages[stat] = next;
  events.push({ type: 'stat', side, slot, stat, change: next - now, stage: next });
  return true;
}

/** Resta vida y avisa si se debilita (y si con ello acaba el combate). */
function hurt(state: BattleState, side: Side, slot: number, amount: number, _events: BattleEvent[]): number {
  const c = state.teams[side][slot];
  const real = Math.min(c.hp, amount);
  c.hp -= real;
  return real;
}

function checkFaint(state: BattleState, side: Side, slot: number, events: BattleEvent[]) {
  const c = state.teams[side][slot];
  if (c.hp > 0) return;
  events.push({ type: 'faint', side, slot, name: c.name });
  if (!hasAnyAlive(state.teams[side]) && !state.winner) {
    state.winner = side === 'player' ? 'enemy' : 'player';
    events.push({ type: 'end', winner: state.winner });
  }
}

// ---------- IA enemiga ----------

/** Cuánto vale (en «puntos de daño») un movimiento de estado para quien lo usa contra `foe`. */
function statusScore(me: Combatant, foe: Combatant, m: BattleMove, chart: Effectiveness): number {
  const e = m.effects;
  if (!e) return 0;
  const acc = (m.accuracy ?? 100) / 100;
  let score = 0;
  const ail = asAilment(e.ailment);
  const onSelf = e.target === 'user';
  if (ail && !onSelf) {
    const blocked = ail === 'confusion' ? foe.confusion > 0 : foe.status !== null || foe.types.some((t) => IMMUNE[ail]?.includes(t));
    if (!blocked) score += 45 * acc;
  }
  if (e.statChanges.length) {
    const who = e.statTarget === 'user' ? me : foe;
    const good = e.statChanges.filter((c) => (e.statTarget === 'user' ? c.change > 0 : c.change < 0) && Math.abs(who.stages[c.stat] + c.change) <= 6 && (e.statTarget === 'user' ? who.stages[c.stat] < 6 : who.stages[c.stat] > -6));
    if (good.length) score += 30 * acc;
  }
  if (e.healing > 0 && me.hp < me.stats.hp * 0.5) score += 70;
  void chart;
  return score;
}

/** Elección del enemigo en `slot`: el movimiento más útil (daño esperado o un buen estado) contra un objetivo al azar. */
export function chooseEnemyAction(state: BattleState, slot: number, chart: Effectiveness, rng: Rng): Action | null {
  const targets = liveActive(state, 'player');
  const me = state.teams.enemy[slot];
  if (targets.length === 0 || !isAlive(me)) return null;
  const slotTarget = targets[Math.floor(rng() * targets.length)];
  const foe = state.teams.player[slotTarget];

  let best = -1;
  let bestScore = -1;
  for (const { m, i } of usableMoves(me)) {
    let score: number;
    const makes = m.slug ? WEATHER_MOVES[m.slug] : undefined;
    if (makes) {
      score = state.weather?.kind === makes ? 0 : 35; // cambiar el clima solo si aún no es ese
    } else if (m.category === 'status' || !m.power) {
      score = statusScore(me, foe, m, chart);
    } else {
      const w = activeWeather(state);
      const wAcc = weatherAccuracy(m.slug, w);
      const acc = (wAcc === undefined ? m.accuracy ?? 100 : wAcc ?? 100) / 100;
      const mt = effectiveMoveType(m.slug, m.type, w);
      const stab = me.types.includes(mt) ? 1.5 : 1;
      const hits = m.effects ? ((m.effects.minHits ?? 1) + (m.effects.maxHits ?? 1)) / 2 : 1;
      const power = m.power * weatherPowerMod(w, mt) * (m.slug === 'weather-ball' && w ? 2 : 1) * (m.slug && SOLAR_MOVES.includes(m.slug) ? solarPowerMod(w) : 1);
      score = power * acc * stab * hits * typeMultiplier(chart, mt, foe.types);
      if (m.effects) score += statusScore(me, foe, m, chart) * 0.3;
    }
    score *= 0.9 + rng() * 0.2;
    if (score > bestScore) { bestScore = score; best = i; }
  }
  // Nada útil que hacer: el primer movimiento con PP (o Forcejeo si no queda ninguno)
  if (best < 0 || bestScore <= 0) best = usableMoves(me)[0]?.i ?? -1;
  return { kind: 'move', slot, moveIndex: best, target: { side: 'player', slot: slotTarget } };
}

/** Elecciones de todos los activos enemigos a la vez (para simulaciones). */
export function chooseEnemyActions(state: BattleState, chart: Effectiveness, rng: Rng): Action[] {
  return liveActive(state, 'enemy').flatMap((slot) => chooseEnemyAction(state, slot, chart, rng) ?? []);
}

// ---------- Orden de turno ----------

interface Queued {
  action: Action | null;
  side: Side;
  slot: number;
  priority: number;
  speed: number;
}

function buildQueue(state: BattleState, playerActions: Action[], enemyActions: Action[]): Queued[] {
  const weather = activeWeather(state);
  const queue: Queued[] = [];
  const seen = new Set<string>();
  for (const [side, actions] of [['player', playerActions], ['enemy', enemyActions]] as const) {
    for (const action of actions) {
      const user = state.teams[side][action.slot];
      const key = `${side}:${action.slot}`;
      if (action.slot < 0 || action.slot >= state.active[side] || !isAlive(user) || seen.has(key)) continue;
      seen.add(key);
      const move = action.kind === 'move' ? user.moves[action.moveIndex] ?? STRUGGLE : null;
      queue.push({ action, side, slot: action.slot, priority: (state.firstNext === side ? 200 : 0) + (action.kind === 'switch' ? 100 : move!.priority), speed: effectiveSpeed(user, weather) });
    }
  }
  // Los activos sin orden (aún no elegida) cuentan con prioridad normal
  for (const side of ['player', 'enemy'] as const) {
    for (const slot of liveActive(state, side)) {
      if (seen.has(`${side}:${slot}`)) continue;
      queue.push({ action: null, side, slot, priority: state.firstNext === side ? 200 : 0, speed: effectiveSpeed(state.teams[side][slot], weather) });
    }
  }
  // Empates: primero el jugador y luego por posición, así el orden es siempre el mismo
  return queue.sort(
    (a, b) => b.priority - a.priority || b.speed - a.speed || (a.side === b.side ? a.slot - b.slot : a.side === 'player' ? -1 : 1),
  );
}

/** Orden en que actuarán los Pokémon en pie este turno (con las órdenes que se conozcan). */
export function turnOrder(state: BattleState, playerActions: Action[] = [], enemyActions: Action[] = []): { side: Side; slot: number }[] {
  return buildQueue(state, playerActions, enemyActions).map(({ side, slot }) => ({ side, slot }));
}

// ---------- Resolución de un turno ----------

/** Daño de la confusión: golpe físico de potencia 40 contra uno mismo. */
function confusionDamage(c: Combatant, rng: Rng): number {
  const base = Math.floor((Math.floor((2 * c.level) / 5 + 2) * 40 * c.stats.attack * stageMultiplier(c.stages.attack)) / (c.stats.defense * stageMultiplier(c.stages.defense)) / 50) + 2;
  return Math.max(1, Math.floor(base * (0.85 + rng() * 0.15)));
}

/** Comprueba si un Pokémon puede actuar (sueño, congelación, retroceso, confusión, parálisis). */
function canAct(state: BattleState, side: Side, slot: number, rng: Rng, events: BattleEvent[]): boolean {
  const c = state.teams[side][slot];
  if (c.status === 'sleep') {
    c.sleepTurns -= 1;
    if (c.sleepTurns > 0) { events.push({ type: 'cantMove', side, slot, reason: 'sleep' }); return false; }
    c.status = null;
    events.push({ type: 'cured', side, slot, ailment: 'sleep' });
  } else if (c.status === 'freeze') {
    if (rng() < 0.2) { c.status = null; events.push({ type: 'cured', side, slot, ailment: 'freeze' }); }
    else { events.push({ type: 'cantMove', side, slot, reason: 'freeze' }); return false; }
  }
  if (c.flinched) {
    c.flinched = false;
    events.push({ type: 'cantMove', side, slot, reason: 'flinch' });
    return false;
  }
  if (c.confusion > 0) {
    c.confusion -= 1;
    if (c.confusion === 0) events.push({ type: 'confusionEnd', side, slot });
    else if (rng() < 1 / 3) {
      const amount = hurt(state, side, slot, confusionDamage(c, rng), events);
      events.push({ type: 'confusionHit', side, slot, amount, hp: c.hp });
      checkFaint(state, side, slot, events);
      return false;
    }
  }
  if (c.status === 'paralysis' && rng() < 0.25) {
    events.push({ type: 'cantMove', side, slot, reason: 'paralysis' });
    return false;
  }
  return true;
}

/** Elige los objetivos reales de un movimiento (si el elegido cayó, otro vivo del mismo bando). */
function pickTargets(state: BattleState, side: Side, a: Extract<Action, { kind: 'move' }>, move: BattleMove, rng: Rng): { side: Side; slot: number }[] {
  const target = move.effects?.target ?? 'selected';
  const foe: Side = side === 'player' ? 'enemy' : 'player';
  if (target === 'user') return [{ side, slot: a.slot }];
  const alive = liveActive(state, foe);
  if (alive.length === 0) return [];
  if (target === 'all-opponents') return alive.map((slot) => ({ side: foe, slot }));
  if (target === 'random-opponent') return [{ side: foe, slot: alive[Math.floor(rng() * alive.length)] }];
  let { side: tSide, slot: tSlot } = a.target;
  if (tSlot >= state.active[tSide] || !isAlive(state.teams[tSide][tSlot])) {
    const pool = liveActive(state, tSide);
    if (pool.length === 0) return [];
    tSlot = pool[Math.floor(rng() * pool.length)];
  }
  return [{ side: tSide, slot: tSlot }];
}

/** ¿Puede usarse el objeto sobre este Pokémon? (la interfaz lo comprueba antes de gastarlo) */
export function itemUsable(item: ItemDef, c: Combatant | undefined): boolean {
  if (!c || item.kind === 'material') return false;
  if (item.kind === 'revive') return c.hp === 0;
  if (c.hp === 0) return false;
  if (item.kind === 'heal') return c.hp < c.stats.hp;
  if (item.cures === 'confusion') return c.confusion > 0;
  if (item.cures === 'all') return c.status !== null || c.confusion > 0;
  return c.status === item.cures;
}

function useItem(state: BattleState, side: Side, a: Extract<Action, { kind: 'item' }>, events: BattleEvent[]) {
  const item = itemById(a.itemId);
  const target = state.teams[side][a.target];
  events.push({ type: 'item', side, slot: a.slot, item: a.itemId, target: a.target });
  if (!item || !itemUsable(item, target)) {
    events.push({ type: 'failed', side, slot: a.target });
    return;
  }
  if (item.kind === 'heal') {
    const amount = Math.min(target.stats.hp - target.hp, item.amount);
    target.hp += amount;
    events.push({ type: 'heal', side, slot: a.target, amount, hp: target.hp });
  } else if (item.kind === 'revive') {
    target.hp = Math.max(1, Math.floor((target.stats.hp * item.amount) / 100));
    target.status = null;
    events.push({ type: 'revive', side, slot: a.target, hp: target.hp });
  } else {
    if (target.status && (item.cures === 'all' || item.cures === target.status)) {
      const ailment = target.status;
      target.status = null;
      target.sleepTurns = 0;
      events.push({ type: 'cured', side, slot: a.target, ailment });
    }
    if (target.confusion > 0 && (item.cures === 'all' || item.cures === 'confusion')) {
      target.confusion = 0;
      events.push({ type: 'confusionEnd', side, slot: a.target });
    }
  }
}

/**
 * Resuelve UNA acción de un Pokémon (atacar, cambiar o usar un objeto) y añade los sucesos a `events`.
 * Es lo que usa el combate turno a turno: cada Pokémon actúa cuando le toca.
 */
const abilityLabel = (c: Combatant) => c.abilityName ?? c.ability ?? '';
const abilityEvent = (c: Combatant, side: Side, slot: number, reason: 'immune' | 'absorb' | 'trigger'): BattleEvent =>
  ({ type: 'ability', side, slot, ability: c.ability ?? '', name: abilityLabel(c), reason });

/**
 * Habilidades que actúan con el clima al final de la ronda: Cura Lluvia, Gélido, Piel Seca, Hidratación y Poder Solar.
 * Devuelve false si el Pokémon cae por el camino.
 */
function weatherAbilities(state: BattleState, side: Side, slot: number, weather: Weather, events: BattleEvent[]): boolean {
  const c = state.teams[side][slot];
  const heal = (div: number) => {
    const amount = Math.min(c.stats.hp - c.hp, Math.max(1, Math.floor(c.stats.hp / div)));
    if (amount > 0) {
      c.hp += amount;
      events.push(abilityEvent(c, side, slot, 'trigger'), { type: 'heal', side, slot, amount, hp: c.hp });
    }
  };
  const sting = (div: number) => {
    if (has(c, 'magic-guard')) return;
    events.push(abilityEvent(c, side, slot, 'trigger'));
    const amount = hurt(state, side, slot, Math.max(1, Math.floor(c.stats.hp / div)), events);
    events.push({ type: 'weatherDamage', side, slot, weather, amount, hp: c.hp });
    checkFaint(state, side, slot, events);
  };
  if (has(c, 'rain-dish') && weather === 'rain') heal(16);
  if (has(c, 'ice-body') && isIcy(weather)) heal(16);
  if (has(c, 'dry-skin')) {
    if (weather === 'rain') heal(8);
    else if (weather === 'sun') sting(8);
  }
  if (has(c, 'solar-power') && weather === 'sun') sting(8);
  if (isAlive(c) && has(c, 'hydration') && weather === 'rain' && c.status) {
    const ailment = c.status;
    c.status = null;
    c.sleepTurns = 0;
    events.push(abilityEvent(c, side, slot, 'trigger'), { type: 'cured', side, slot, ailment });
  }
  return isAlive(c);
}

/** Al entrar en combate: las habilidades de clima lo cambian e Intimidación baja el Ataque de los rivales activos. */
export function entryEvents(state: BattleState, side: Side, slot: number): BattleEvent[] {
  const events: BattleEvent[] = [];
  const c = state.teams[side][slot];
  if (!isAlive(c)) return events;
  // Sequía, Llovizna, Chorro Arena y Nevada cambian el clima al entrar
  const makes = c.ability ? WEATHER_ABILITIES[c.ability] : undefined;
  if (makes && state.weather?.kind !== makes) {
    events.push(abilityEvent(c, side, slot, 'trigger'));
    setWeather(state, makes, events);
  }
  if (!has(c, 'intimidate')) return events;
  const foe: Side = side === 'player' ? 'enemy' : 'player';
  const targets = liveActive(state, foe);
  if (targets.length === 0) return events;
  events.push(abilityEvent(c, side, slot, 'trigger'));
  for (const t of targets) changeStage(state, foe, t, 'attack', -1, events, 'intimidate');
  return events;
}

/** Al empezar el combate entran todos los activos, del más rápido al más lento. */
export function enterAll(state: BattleState): BattleEvent[] {
  return turnOrder(state).flatMap((o) => entryEvents(state, o.side, o.slot));
}

/** Al retirarse por un cambio: Cura Natural quita el estado y Regeneración devuelve un tercio de los PS. */
function leaveEvents(state: BattleState, side: Side, slot: number, events: BattleEvent[]) {
  const c = state.teams[side][slot];
  if (!isAlive(c)) return;
  if (has(c, 'natural-cure') && c.status) {
    const ailment = c.status;
    c.status = null;
    c.sleepTurns = 0;
    events.push(abilityEvent(c, side, slot, 'trigger'), { type: 'cured', side, slot, ailment });
  }
  if (has(c, 'regenerator') && c.hp < c.stats.hp) {
    const amount = Math.min(c.stats.hp - c.hp, Math.max(1, Math.floor(c.stats.hp / 3)));
    c.hp += amount;
    events.push(abilityEvent(c, side, slot, 'trigger'), { type: 'heal', side, slot, amount, hp: c.hp });
  }
}

/**
 * Habilidades que anulan o absorben un golpe: Levitación, Absorbe Agua/Elec/Fuego, Pararrayos, Colector,
 * Herbívoro, Motor Eléctrico, Piel Seca y Superviviente nato. Devuelve si el golpe quedó anulado.
 */
function abilityBlock(state: BattleState, side: Side, slot: number, move: BattleMove, mtype: string, chart: Effectiveness, events: BattleEvent[]): boolean {
  const c = state.teams[side][slot];
  if (!c.ability) return false;
  const base = { side, slot, ability: c.ability, name: abilityLabel(c) };
  const rule = absorbRule(c, mtype);
  if (!rule) {
    // Solo cuenta como habilidad si el tipo por sí solo no lo habría anulado ya
    if (c.ability === 'wonder-guard' && move !== STRUGGLE && typeMultiplier(chart, mtype, c.types) > 0) {
      events.push({ type: 'ability', ...base, reason: 'immune' });
      return true;
    }
    return false;
  }
  events.push({ type: 'ability', ...base, reason: rule.kind === 'immune' ? 'immune' : 'absorb' });
  if (rule.kind === 'heal') {
    const amount = Math.min(c.stats.hp - c.hp, Math.max(1, Math.floor(c.stats.hp / 4)));
    if (amount > 0) { c.hp += amount; events.push({ type: 'heal', side, slot, amount, hp: c.hp }); }
  } else if (rule.kind === 'flash') c.flashFire = true;
  else if (rule.kind === 'boost' && rule.stat) changeStage(state, side, slot, rule.stat, 1, events);
  return true;
}

export function performAction(
  state: BattleState,
  side: Side,
  a: Action,
  chart: Effectiveness,
  rng: Rng,
  events: BattleEvent[],
): void {
  const team = state.teams[side];
  const user = team[a.slot];
  if (!isAlive(user)) return; // lo debilitaron antes de actuar

  if (a.kind === 'switch') {
    const incoming = team[a.with];
    if (a.with < state.active[side] || a.with >= MAX_TEAM || !isAlive(incoming)) return;
    leaveEvents(state, side, a.slot, events);
    // Al retirarse se pierden los cambios de estadísticas y la confusión (el estado persistente se queda)
    user.stages = newStages();
    user.confusion = 0;
    user.flinched = false;
    user.flashFire = false;
    team[a.slot] = incoming;
    team[a.with] = user;
    events.push({ type: 'switch', side: side, slot: a.slot, with: a.with, from: user.name, to: incoming.name });
    events.push(...entryEvents(state, side, a.slot));
    return;
  }

  if (a.kind === 'item') {
    useItem(state, side, a, events);
    return;
  }

  if (!canAct(state, side, a.slot, rng, events)) return;
  if (state.winner) return;
  const weather = activeWeather(state);

  // Si hay PP en algún movimiento pero el elegido no tiene, no se hace nada; si no queda ninguno: Forcejeo.
  const chosen = user.moves[a.moveIndex];
  const anyPp = usableMoves(user).length > 0;
  if (chosen && chosen.pp <= 0 && anyPp) {
    events.push({ type: 'noPp', side: side, slot: a.slot });
    return;
  }
  const move = chosen && chosen.pp > 0 ? chosen : STRUGGLE;
  if (move !== STRUGGLE) move.pp -= 1;
  const targets = pickTargets(state, side, a, move, rng);
  const mtype = effectiveMoveType(move.slug, move.type, weather);
  events.push({ type: 'move', side, slot: a.slot, move: move.name, moveType: mtype, category: move.category, targets });
  // Día soleado, Danza lluvia, Tormenta de arena, Granizo y Paisaje nevado cambian el clima
  const makes = move.slug ? WEATHER_MOVES[move.slug] : undefined;
  if (makes) {
    if (!setWeather(state, makes, events)) events.push({ type: 'failed', side, slot: a.slot });
    return;
  }
  if (targets.length === 0) return;
  const fx = move.effects;
  const damaging = move.category !== 'status' && !!move.power;
  let acted = false; // ¿hizo algo el movimiento?
  let totalDamage = 0;

  for (const t of targets) {
    const target = state.teams[t.side][t.slot];
    if (!isAlive(target)) continue;
    const self = t.side === side && t.slot === a.slot;

    // Precisión (los efectos sobre uno mismo no fallan)
    // Trueno y Vendaval no fallan con lluvia (y bajan con sol); Ventisca no falla con granizo ni nieve
    const wAcc = weatherAccuracy(move.slug, weather);
    const baseAcc = wAcc === undefined ? move.accuracy : wAcc;
    if (!self && baseAcc !== null) {
      // Vista Lince ignora las subidas de evasión del rival; Ojo compuesto sube la precisión un 30 %
      const evasion = has(user, 'keen-eye') ? Math.min(0, target.stages.evasion) : target.stages.evasion;
      let mult = accuracyMultiplier(user.stages.accuracy - evasion) * (has(user, 'compound-eyes') ? 1.3 : 1);
      // Velo Arena (con tormenta de arena) y Manto Níveo (con granizo o nieve) dan un 20 % más de evasión
      if ((has(target, 'sand-veil') && weather === 'sand') || (has(target, 'snow-cloak') && isIcy(weather))) mult *= 0.8;
      if (rng() * 100 >= baseAcc * mult) {
        events.push({ type: 'miss', side: side, slot: a.slot });
        continue;
      }
    }

    if (damaging) {
      const chartFor: Effectiveness = move === STRUGGLE ? () => 1 : chart;
      const hits = fx && fx.maxHits && fx.maxHits > 1 ? (has(user, 'skill-link') ? fx.maxHits : rand(rng, fx.minHits ?? 1, fx.maxHits)) : 1;
      let landed = 0;
      let dealt = 0;
      for (let h = 0; h < hits && isAlive(target); h++) {
        const { damage, effectiveness, crit } = calcDamage(user, target, move, chartFor, rng, weather);
        if (effectiveness === 0) {
          if (landed === 0 && !abilityBlock(state, t.side, t.slot, move, mtype, chart, events)) events.push({ type: 'noEffect', side: t.side, slot: t.slot });
          break;
        }
        // Robustez: a vida completa, un golpe que lo debilitaría lo deja con 1 PS
        let amount = damage;
        const sturdy = has(target, 'sturdy') && target.hp === target.stats.hp && amount >= target.hp;
        if (sturdy) amount = Math.max(0, target.hp - 1);
        dealt += hurt(state, t.side, t.slot, amount, events);
        landed += 1;
        events.push({ type: 'damage', side: t.side, slot: t.slot, amount, hp: target.hp, effectiveness, crit });
        if (sturdy) events.push({ type: 'ability', side: t.side, slot: t.slot, ability: 'sturdy', name: abilityLabel(target), reason: 'trigger' });
      }
      if (landed === 0) continue;
      acted = true;
      totalDamage += dealt;
      if (landed > 1) events.push({ type: 'hits', count: landed });
      const contact = move.category === 'physical' && !self;
      // Piel Tosca y Punta Acero hieren a quien los toca, incluso si caen
      if (contact && has(target, 'rough-skin', 'iron-barbs') && isAlive(user) && !has(user, 'magic-guard')) {
        events.push(abilityEvent(target, t.side, t.slot, 'trigger'));
        const lost = hurt(state, side, a.slot, Math.max(1, Math.floor(user.stats.hp / 8)), events);
        events.push({ type: 'recoil', side, slot: a.slot, amount: lost, hp: user.hp });
        checkFaint(state, side, a.slot, events);
        if (state.winner) break;
      }
      if (target.hp === 0) {
        checkFaint(state, t.side, t.slot, events);
        if (state.winner) break;
        // Autoestima: tumbar a un rival sube el Ataque
        if (has(user, 'moxie') && isAlive(user)) {
          events.push(abilityEvent(user, side, a.slot, 'trigger'));
          changeStage(state, side, a.slot, 'attack', 1, events);
        }
        continue; // un caído no sufre efectos secundarios
      }
      // Escupe arena: al recibir un golpe levanta una tormenta de arena
      if (has(target, 'sand-spit') && state.weather?.kind !== 'sand') {
        events.push(abilityEvent(target, t.side, t.slot, 'trigger'));
        setWeather(state, 'sand', events);
      }
      // Estática, Punto Tóxico, Cuerpo Llama y Efecto Espora: al contacto pueden dejar un estado
      if (contact && isAlive(user) && isAlive(target) && rng() < 0.3) {
        const kind = target.ability;
        const ail: Ailment | null = kind === 'static' ? 'paralysis' : kind === 'poison-point' ? 'poison' : kind === 'flame-body' ? 'burn'
          : kind === 'effect-spore' ? (['poison', 'paralysis', 'sleep'] as const)[Math.floor(rng() * 3)] : null;
        if (ail) {
          const tmp: BattleEvent[] = [];
          if (applyAilment(state, side, a.slot, ail, rng, tmp)) events.push(abilityEvent(target, t.side, t.slot, 'trigger'), ...tmp);
        }
      }
    }

    // Efectos sobre el objetivo (estado, retroceso, cambios de estadísticas)
    if (fx) {
      const sure = !damaging; // los movimientos de estado aplican sus efectos con 100 % si no indican otra cosa
      // Gracia serena dobla las probabilidades de los efectos secundarios de los ataques
      const grace = (n: number) => (damaging && has(user, 'serene-grace') ? Math.min(100, n * 2) : n);
      const ail = asAilment(fx.ailment);
      if (ail) {
        const chance = sure ? fx.ailmentChance || 100 : grace(fx.ailmentChance);
        if (chance > 0 && rng() * 100 < chance) {
          if (applyAilment(state, t.side, t.slot, ail, rng, events, self ? undefined : { side, slot: a.slot })) acted = true;
          else if (sure && events[events.length - 1]?.type !== 'ability') events.push({ type: 'failed', side: t.side, slot: t.slot });
        }
      }
      if (damaging && fx.flinchChance > 0 && rng() * 100 < grace(fx.flinchChance)) {
        if (has(target, 'inner-focus')) events.push(abilityEvent(target, t.side, t.slot, 'immune'));
        else target.flinched = true;
      }
      if (fx.statChanges.length && fx.statTarget === 'target') {
        const chance = grace(fx.statChance || 100);
        if (rng() * 100 < chance) for (const c of fx.statChanges) if (changeStage(state, t.side, t.slot, c.stat, c.change, events, self ? false : 'move')) acted = true;
      }
    }
  }
  if (state.winner) return;

  // Efectos sobre el propio usuario
  if (fx && isAlive(user)) {
    if (fx.statChanges.length && fx.statTarget === 'user' && (!damaging || totalDamage > 0 || targets.some((t) => t.side === side))) {
      const own = damaging && has(user, 'serene-grace') ? Math.min(100, (fx.statChance || 100) * 2) : fx.statChance || 100;
      const boost = move.slug === 'growth' && weather === 'sun' ? 2 : 1; // Desarrollo sube el doble con sol
      if (rng() * 100 < own) for (const c of fx.statChanges) if (changeStage(state, side, a.slot, c.stat, c.change * boost, events)) acted = true;
    }
    if (fx.healing > 0) {
      const percent = weatherHealPercent(move.slug, fx.healing, weather); // Fotosíntesis y similares cambian con el clima
      const amount = Math.min(user.stats.hp - user.hp, Math.max(1, Math.floor((user.stats.hp * percent) / 100)));
      if (amount > 0) { user.hp += amount; events.push({ type: 'heal', side: side, slot: a.slot, amount, hp: user.hp }); acted = true; }
      else events.push({ type: 'failed', side: side, slot: a.slot });
    }
    if (fx.drain !== 0 && totalDamage > 0) {
      const amount = Math.max(1, Math.floor((totalDamage * Math.abs(fx.drain)) / 100));
      if (fx.drain > 0) {
        const gain = Math.min(user.stats.hp - user.hp, amount);
        if (gain > 0) { user.hp += gain; events.push({ type: 'heal', side: side, slot: a.slot, amount: gain, hp: user.hp }); }
      } else if (!has(user, 'rock-head', 'magic-guard')) {
        // Cabeza Roca y Muro Mágico evitan el retroceso de los movimientos
        const lost = hurt(state, side, a.slot, amount, events);
        events.push({ type: 'recoil', side: side, slot: a.slot, amount: lost, hp: user.hp });
        checkFaint(state, side, a.slot, events);
      }
    }
  }
  if (move === STRUGGLE && totalDamage > 0 && isAlive(user)) {
    const lost = hurt(state, side, a.slot, Math.max(1, Math.floor(user.stats.hp / 4)), events);
    events.push({ type: 'recoil', side: side, slot: a.slot, amount: lost, hp: user.hp });
    checkFaint(state, side, a.slot, events);
  }
  if (!damaging && !acted && !fx) events.push({ type: 'status', side: side, slot: a.slot, move: move.name });
  else if (!damaging && !acted && fx && !events.some((e, i) => i > events.length - 6 && (e.type === 'failed' || e.type === 'miss' || e.type === 'statLimit' || e.type === 'ability'))) {
    events.push({ type: 'status', side: side, slot: a.slot, move: move.name });
  }
}

/** Empieza una ronda nueva y devuelve el orden en que actuará cada Pokémon en pie (por velocidad). */
export function startRound(state: BattleState): { events: BattleEvent[]; order: { side: Side; slot: number }[] } {
  state.turn += 1;
  return { events: [{ type: 'turn', turn: state.turn }], order: turnOrder(state) };
}

/** Fin de ronda: quemaduras, veneno, objetos equipados y habilidades (Impulso, Mudar, Antídoto). */
export function endRound(state: BattleState, rng: Rng = Math.random): BattleEvent[] {
  const events: BattleEvent[] = [];
  state.firstNext = null; // «actuar primero» de Raikou vale solo para la ronda que acaba de terminar
  if (state.winner) return events;
  const weather = activeWeather(state);
  // El clima base es permanente y no cuenta atrás, así que no avisa cada ronda
  if (state.weather && state.weather.turns !== null && weather) {
    events.push({ type: 'weather', weather, turns: state.weather.turns, reason: 'tick' });
  }
  for (const o of turnOrder(state)) {
    const c = state.teams[o.side][o.slot];
    c.flinched = false;
    if (!isAlive(c)) continue;
    // Tormenta de arena y granizo hieren a 1/16 de los PS a quien no se protege
    if (weather && takesWeatherDamage(c, weather)) {
      const amount = hurt(state, o.side, o.slot, Math.max(1, Math.floor(c.stats.hp / 16)), events);
      events.push({ type: 'weatherDamage', side: o.side, slot: o.slot, weather, amount, hp: c.hp });
      checkFaint(state, o.side, o.slot, events);
      if (state.winner) break;
      if (!isAlive(c)) continue;
    }
    if (weather && !weatherAbilities(state, o.side, o.slot, weather, events)) {
      if (state.winner) break;
      continue;
    }
    if (c.status === 'poison' && has(c, 'poison-heal')) {
      // Antídoto: el veneno cura en lugar de dañar
      const gained = Math.min(c.stats.hp - c.hp, Math.max(1, Math.floor(c.stats.hp / 8)));
      if (gained > 0) { c.hp += gained; events.push(abilityEvent(c, o.side, o.slot, 'trigger'), { type: 'heal', side: o.side, slot: o.slot, amount: gained, hp: c.hp }); }
    } else if ((c.status === 'burn' || c.status === 'poison') && !has(c, 'magic-guard')) {
      const amount = hurt(state, o.side, o.slot, Math.max(1, Math.floor(c.stats.hp / (c.status === 'burn' ? 16 : 8))), events);
      events.push({ type: 'statusDamage', side: o.side, slot: o.slot, ailment: c.status, amount, hp: c.hp });
      checkFaint(state, o.side, o.slot, events);
      if (state.winner) break;
      if (!isAlive(c)) continue;
    }
    // Mudar: un tercio de las veces se libra del estado
    if (c.status && has(c, 'shed-skin') && rng() < 1 / 3) {
      const ailment = c.status;
      c.status = null;
      c.sleepTurns = 0;
      events.push(abilityEvent(c, o.side, o.slot, 'trigger'), { type: 'cured', side: o.side, slot: o.slot, ailment });
    }
    // Impulso: sube la Velocidad cada ronda
    if (has(c, 'speed-boost')) {
      const before = events.length;
      events.push(abilityEvent(c, o.side, o.slot, 'trigger'));
      if (!changeStage(state, o.side, o.slot, 'speed', 1, events)) events.splice(before);
    }
    // Objetos equipados
    const max = c.stats.hp;
    const heldHeal = (amount: number) => {
      const gained = Math.min(amount, max - c.hp);
      if (gained <= 0) return;
      c.hp += gained;
      events.push({ type: 'heal', side: o.side, slot: o.slot, amount: gained, hp: c.hp });
    };
    if (c.heldItem === 'leftovers') heldHeal(Math.max(1, Math.floor(max / 16)));
    else if (c.heldItem === 'oran-berry' && c.hp * 2 <= max) {
      heldHeal(Math.max(1, Math.floor(max / 4)));
      c.heldItem = null; // la baya se consume
    }
  }
  // El clima gasta una ronda y, al agotarse, termina
  if (!state.winner && state.weather && state.weather.turns !== null) {
    state.weather.turns -= 1;
    if (state.weather.turns <= 0) {
      state.weather = null;
      events.push({ type: 'weather', weather: null, turns: 0, reason: 'end' });
      // Si el lugar tiene su propio clima, vuelve en cuanto se acaba el provocado
      if (state.baseWeather) {
        state.weather = { kind: state.baseWeather, turns: null };
        events.push({ type: 'weather', weather: state.baseWeather, turns: null, reason: 'restore' });
      }
    }
  }
  if (!state.winner) applyAids(state, rng, events);
  return events;
}

/**
 * Ayudas de los Guardianes (solo si el combate las trae): al final de la ronda, cada ayuda cuyo umbral de vida del jefe
 * ya se haya cruzado se dispara una sola vez. Ninguna debilita al jefe, así que el último golpe es siempre del jugador.
 */
function applyAids(state: BattleState, rng: Rng, events: BattleEvent[]) {
  if (!state.aids) return;
  const bossSlot = state.aidBoss ?? 0;
  for (const aid of state.aids) {
    const boss = state.teams.enemy[bossSlot];
    if (aid.fired || !isAlive(boss) || boss.hp * 100 > boss.stats.hp * aid.def.threshold) continue;
    aid.fired = true;
    events.push({ type: 'aid', guardian: aid.def.guardian, kind: aid.def.kind });
    const team = state.teams.player;
    switch (aid.def.kind) {
      case 'heal-team':
        team.forEach((c, slot) => {
          if (!isAlive(c)) return;
          const gained = Math.min(c.stats.hp - c.hp, Math.max(1, Math.floor(c.stats.hp * AID_NUMBERS.healFraction)));
          if (gained <= 0) return;
          c.hp += gained;
          events.push({ type: 'heal', side: 'player', slot, amount: gained, hp: c.hp });
        });
        break;
      case 'boost-team':
        for (const slot of liveActive(state, 'player')) {
          changeStage(state, 'player', slot, 'attack', 1, events);
          changeStage(state, 'player', slot, 'defense', 1, events);
        }
        break;
      case 'weaken-boss':
        for (const stat of ['attack', 'spAttack', 'speed'] as const) changeStage(state, 'enemy', bossSlot, stat, -1, events);
        break;
      case 'cure-revive': {
        team.forEach((c, slot) => {
          if (!isAlive(c) || !c.status) return;
          const ailment = c.status;
          c.status = null;
          c.sleepTurns = 0;
          events.push({ type: 'cured', side: 'player', slot, ailment });
        });
        const slot = team.findIndex((c) => !isAlive(c));
        if (slot >= 0) {
          const c = team[slot];
          c.hp = Math.max(1, Math.floor(c.stats.hp * AID_NUMBERS.reviveFraction));
          c.status = null;
          c.sleepTurns = 0;
          c.confusion = 0;
          events.push({ type: 'revive', side: 'player', slot, hp: c.hp });
        }
        break;
      }
      case 'bolt':
      case 'big-bolt': {
        const fraction = aid.def.kind === 'bolt' ? AID_NUMBERS.boltFraction : AID_NUMBERS.bigBoltFraction;
        const amount = Math.min(boss.hp - 1, Math.max(1, Math.floor(boss.stats.hp * fraction)));
        if (amount > 0) {
          boss.hp -= amount;
          events.push({ type: 'damage', side: 'enemy', slot: bossSlot, amount, hp: boss.hp, effectiveness: 1, crit: false });
        }
        if (aid.def.kind === 'bolt') applyAilment(state, 'enemy', bossSlot, 'paralysis', rng, events);
        else state.firstNext = 'player';
        break;
      }
    }
  }
}

/**
 * Resuelve un turno completo de golpe (todas las órdenes a la vez). El juego ya no lo usa —va turno a turno
 * con `performAction`—, pero sirve para simular combates enteros en las pruebas.
 */
export function resolveTurn(
  state: BattleState,
  playerActions: Action[],
  chart: Effectiveness,
  rng: Rng,
  enemyActions: Action[] = chooseEnemyActions(state, chart, rng),
): BattleEvent[] {
  if (state.winner) return [];
  const { events } = startRound(state);
  for (const q of buildQueue(state, playerActions, enemyActions).filter((q) => q.action)) {
    if (state.winner) break;
    performAction(state, q.side, q.action!, chart, rng, events);
  }
  events.push(...endRound(state, rng));
  return events;
}
