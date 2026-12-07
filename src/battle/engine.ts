// Motor de combate por turnos (sin dependencias de render ni de red, para poder probarlo en Node).
//
// Cada bando tiene un equipo de hasta 8: las posiciones 0-3 combaten y 4-7 son la reserva.
// Un Pokémon debilitado se queda en su hueco hasta que se cambia por uno de la reserva.
// Cada turno todos los activos eligen una acción; se ordenan por prioridad y velocidad y se resuelven.
// De momento los movimientos de estado no hacen nada (los efectos llegarán más adelante).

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

export interface BattleMove {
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
}

export interface Combatant {
  speciesId: number;
  name: string;
  types: string[];
  level: number;
  stats: Stats; // estadísticas ya calculadas (hp = PS máximos)
  hp: number;
  moves: BattleMove[];
}

export interface BattleState {
  teams: Record<Side, Combatant[]>;
  /** Cuántos del principio del equipo combaten a la vez (el resto es reserva). */
  active: Record<Side, number>;
  turn: number;
  winner: Side | null;
}

export type Target = { side: Side; slot: number };

export type Action =
  | { kind: 'move'; slot: number; moveIndex: number; target: Target }
  | { kind: 'switch'; slot: number; with: number };

export type BattleEvent =
  | { type: 'turn'; turn: number }
  | { type: 'move'; side: Side; slot: number; move: string }
  | { type: 'miss'; side: Side; slot: number }
  | { type: 'damage'; side: Side; slot: number; amount: number; hp: number; effectiveness: number; crit: boolean }
  | { type: 'noEffect'; side: Side; slot: number }
  | { type: 'status'; side: Side; slot: number; move: string }
  | { type: 'faint'; side: Side; slot: number; name: string }
  | { type: 'switch'; side: Side; slot: number; with: number; from: string; to: string }
  | { type: 'noPp'; side: Side; slot: number }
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

export function typeMultiplier(chart: Effectiveness, moveType: string, defenderTypes: string[]): number {
  return defenderTypes.reduce((m, t) => m * chart(moveType, t), 1);
}

export interface DamageResult {
  damage: number;
  effectiveness: number;
  crit: boolean;
}

/** Daño de un movimiento ofensivo. Devuelve 0 si el defensor es inmune. */
export function calcDamage(
  attacker: Combatant,
  defender: Combatant,
  move: BattleMove,
  chart: Effectiveness,
  rng: Rng,
): DamageResult {
  const power = move.power ?? 0;
  const physical = move.category === 'physical';
  const atk = physical ? attacker.stats.attack : attacker.stats.spAttack;
  const def = physical ? defender.stats.defense : defender.stats.spDefense;

  const effectiveness = typeMultiplier(chart, move.type, defender.types);
  if (effectiveness === 0) return { damage: 0, effectiveness, crit: false };

  const crit = rng() < CRIT_CHANCE;
  const base = Math.floor((Math.floor((2 * attacker.level) / 5 + 2) * power * atk) / def / 50) + 2;
  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  const roll = 0.85 + rng() * 0.15;
  const damage = Math.max(1, Math.floor(base * (crit ? 1.5 : 1) * stab * effectiveness * roll));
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
  options: { enemyActive?: number } = {},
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
  };
}

const clone = (c: Combatant): Combatant => ({ ...c, stats: { ...c.stats }, moves: c.moves.map((m) => ({ ...m })) });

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
    if (ev) out.push(ev);
  }
  return out;
}

const hasAnyAlive = (team: Combatant[]) => team.some(isAlive);

/** Movimientos que se pueden usar ahora (con PP). Si no queda ninguno, se usa Forcejeo. */
export const usableMoves = (c: Combatant) => c.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.pp > 0);

const STRUGGLE: BattleMove = {
  id: 0, name: 'struggle', type: 'typeless', category: 'physical',
  power: 50, accuracy: null, pp: 1, maxPp: 1, priority: 0,
};

// ---------- IA enemiga ----------

/** El enemigo elige, para cada activo vivo, el movimiento con más daño esperado contra un objetivo al azar. */
export function chooseEnemyActions(state: BattleState, chart: Effectiveness, rng: Rng): Action[] {
  const actions: Action[] = [];
  const targets = liveActive(state, 'player');
  if (targets.length === 0) return actions;

  for (const slot of liveActive(state, 'enemy')) {
    const me = state.teams.enemy[slot];
    const slotTarget = targets[Math.floor(rng() * targets.length)];
    const foe = state.teams.player[slotTarget];

    let best = -1;
    let bestScore = -1;
    for (const { m, i } of usableMoves(me)) {
      if (m.category === 'status' || !m.power) continue;
      const acc = (m.accuracy ?? 100) / 100;
      const stab = me.types.includes(m.type) ? 1.5 : 1;
      const score = m.power * acc * stab * typeMultiplier(chart, m.type, foe.types) * (0.9 + rng() * 0.2);
      if (score > bestScore) { bestScore = score; best = i; }
    }
    // Sin movimientos ofensivos útiles: usa el primero con PP (o Forcejeo si no queda ninguno)
    if (best < 0) best = usableMoves(me)[0]?.i ?? -1;
    actions.push({ kind: 'move', slot, moveIndex: best, target: { side: 'player', slot: slotTarget } });
  }
  return actions;
}

// ---------- Resolución de un turno ----------

interface Queued {
  action: Action;
  side: Side;
  priority: number;
  speed: number;
  tie: number;
}

/**
 * Resuelve un turno completo. `playerActions` puede llevar una acción por cada activo vivo del jugador
 * (los que no tengan acción pasan el turno). Los cambios van siempre antes que los ataques.
 * Modifica `state` y devuelve los sucesos, en orden, para que la interfaz los muestre.
 */
export function resolveTurn(
  state: BattleState,
  playerActions: Action[],
  chart: Effectiveness,
  rng: Rng,
  enemyActions: Action[] = chooseEnemyActions(state, chart, rng),
): BattleEvent[] {
  const events: BattleEvent[] = [];
  if (state.winner) return events;
  state.turn += 1;
  events.push({ type: 'turn', turn: state.turn });

  const queue: Queued[] = [];
  const seen = new Set<string>();
  for (const [side, actions] of [['player', playerActions], ['enemy', enemyActions]] as const) {
    for (const action of actions) {
      const user = state.teams[side][action.slot];
      const key = `${side}:${action.slot}`;
      if (action.slot < 0 || action.slot >= state.active[side] || !isAlive(user) || seen.has(key)) continue;
      seen.add(key);
      const move = action.kind === 'move' ? user.moves[action.moveIndex] ?? STRUGGLE : null;
      queue.push({
        action,
        side,
        priority: action.kind === 'switch' ? 100 : move!.priority,
        speed: user.stats.speed,
        tie: rng(),
      });
    }
  }
  queue.sort((a, b) => b.priority - a.priority || b.speed - a.speed || a.tie - b.tie);

  for (const q of queue) {
    if (state.winner) break;
    const a = q.action;
    const team = state.teams[q.side];
    const user = team[a.slot];
    if (!isAlive(user)) continue; // lo debilitaron antes de actuar

    if (a.kind === 'switch') {
      const incoming = team[a.with];
      if (a.with < state.active[q.side] || a.with >= MAX_TEAM || !isAlive(incoming)) continue;
      team[a.slot] = incoming;
      team[a.with] = user;
      events.push({ type: 'switch', side: q.side, slot: a.slot, with: a.with, from: user.name, to: incoming.name });
      continue;
    }

    // Si hay PP en algún movimiento pero el elegido no tiene, no se hace nada; si no queda ninguno: Forcejeo.
    const chosen = user.moves[a.moveIndex];
    const anyPp = usableMoves(user).length > 0;
    if (chosen && chosen.pp <= 0 && anyPp) {
      events.push({ type: 'noPp', side: q.side, slot: a.slot });
      continue;
    }
    const move = chosen && chosen.pp > 0 ? chosen : STRUGGLE;
    if (move !== STRUGGLE) move.pp -= 1;
    events.push({ type: 'move', side: q.side, slot: a.slot, move: move.name });

    if (move.category === 'status' || !move.power) {
      events.push({ type: 'status', side: q.side, slot: a.slot, move: move.name });
      continue;
    }

    // Objetivo: si ya no está en pie se elige otro vivo del mismo bando
    let tSide = a.target.side;
    let tSlot = a.target.slot;
    if (!isAlive(state.teams[tSide][tSlot]) || tSlot >= state.active[tSide]) {
      const alive = liveActive(state, tSide);
      if (alive.length === 0) continue;
      tSlot = alive[Math.floor(rng() * alive.length)];
    }
    const target = state.teams[tSide][tSlot];

    if (move.accuracy !== null && rng() * 100 >= move.accuracy) {
      events.push({ type: 'miss', side: q.side, slot: a.slot });
      continue;
    }

    const chartFor: Effectiveness = move === STRUGGLE ? () => 1 : chart;
    const { damage, effectiveness, crit } = calcDamage(user, target, move, chartFor, rng);
    if (effectiveness === 0) {
      events.push({ type: 'noEffect', side: tSide, slot: tSlot });
      continue;
    }
    target.hp = Math.max(0, target.hp - damage);
    events.push({ type: 'damage', side: tSide, slot: tSlot, amount: damage, hp: target.hp, effectiveness, crit });
    if (target.hp === 0) {
      events.push({ type: 'faint', side: tSide, slot: tSlot, name: target.name });
      if (!hasAnyAlive(state.teams[tSide])) {
        state.winner = tSide === 'player' ? 'enemy' : 'player';
        events.push({ type: 'end', winner: state.winner });
      }
    }
  }
  return events;
}
