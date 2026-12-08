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
}

export const newStages = (): Stages => ({ attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0, accuracy: 0, evasion: 0 });
export const newVolatile = (): Volatile => ({ status: null, sleepTurns: 0, confusion: 0, stages: newStages(), flinched: false });

export interface Combatant extends Volatile {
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
export function effectiveSpeed(c: Combatant): number {
  return Math.max(1, Math.floor(c.stats.speed * stageMultiplier(c.stages.speed) * (c.status === 'paralysis' ? 0.5 : 1)));
}

export interface DamageResult {
  damage: number;
  effectiveness: number;
  crit: boolean;
}

/** Daño de un golpe de un movimiento ofensivo. Devuelve 0 si el defensor es inmune. */
export function calcDamage(
  attacker: Combatant,
  defender: Combatant,
  move: BattleMove,
  chart: Effectiveness,
  rng: Rng,
): DamageResult {
  const power = move.power ?? 0;
  const physical = move.category === 'physical';

  const effectiveness = typeMultiplier(chart, move.type, defender.types);
  if (effectiveness === 0) return { damage: 0, effectiveness, crit: false };

  const crit = rng() < critChance(move.effects?.critRate ?? 0);
  // En un crítico se ignoran las etapas desfavorables al atacante
  const atkStage = attacker.stages[physical ? 'attack' : 'spAttack'];
  const defStage = defender.stages[physical ? 'defense' : 'spDefense'];
  let atk = (physical ? attacker.stats.attack : attacker.stats.spAttack) * stageMultiplier(crit ? Math.max(0, atkStage) : atkStage);
  const def = (physical ? defender.stats.defense : defender.stats.spDefense) * stageMultiplier(crit ? Math.min(0, defStage) : defStage);
  if (physical && attacker.status === 'burn') atk *= 0.5;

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
    if (ev) out.push(ev);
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
function applyAilment(
  state: BattleState, side: Side, slot: number, ailment: Ailment | 'confusion', rng: Rng, events: BattleEvent[],
): boolean {
  const c = state.teams[side][slot];
  if (!isAlive(c)) return false;
  if (ailment === 'confusion') {
    if (c.confusion > 0) return false;
    c.confusion = rand(rng, 2, 4);
    events.push({ type: 'confused', side, slot });
    return true;
  }
  if (c.status || c.types.some((t) => IMMUNE[ailment]?.includes(t))) return false;
  c.status = ailment;
  c.sleepTurns = ailment === 'sleep' ? rand(rng, 1, 3) : 0;
  events.push({ type: 'ailment', side, slot, ailment });
  return true;
}

/** Sube o baja una estadística; devuelve si cambió algo. */
function changeStage(
  state: BattleState, side: Side, slot: number, stat: StageStat, change: number, events: BattleEvent[],
): boolean {
  const c = state.teams[side][slot];
  if (!isAlive(c) || change === 0) return false;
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

/** El enemigo elige, para cada activo vivo, el movimiento más útil (daño esperado o un buen estado) contra un objetivo al azar. */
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
      let score: number;
      if (m.category === 'status' || !m.power) {
        score = statusScore(me, foe, m, chart);
      } else {
        const acc = (m.accuracy ?? 100) / 100;
        const stab = me.types.includes(m.type) ? 1.5 : 1;
        const hits = m.effects ? ((m.effects.minHits ?? 1) + (m.effects.maxHits ?? 1)) / 2 : 1;
        score = m.power * acc * stab * hits * typeMultiplier(chart, m.type, foe.types);
        if (m.effects) score += statusScore(me, foe, m, chart) * 0.3;
      }
      score *= 0.9 + rng() * 0.2;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    // Nada útil que hacer: el primer movimiento con PP (o Forcejeo si no queda ninguno)
    if (best < 0 || bestScore <= 0) best = usableMoves(me)[0]?.i ?? -1;
    actions.push({ kind: 'move', slot, moveIndex: best, target: { side: 'player', slot: slotTarget } });
  }
  return actions;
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
  const queue: Queued[] = [];
  const seen = new Set<string>();
  for (const [side, actions] of [['player', playerActions], ['enemy', enemyActions]] as const) {
    for (const action of actions) {
      const user = state.teams[side][action.slot];
      const key = `${side}:${action.slot}`;
      if (action.slot < 0 || action.slot >= state.active[side] || !isAlive(user) || seen.has(key)) continue;
      seen.add(key);
      const move = action.kind === 'move' ? user.moves[action.moveIndex] ?? STRUGGLE : null;
      queue.push({ action, side, slot: action.slot, priority: action.kind === 'switch' ? 100 : move!.priority, speed: effectiveSpeed(user) });
    }
  }
  // Los activos sin orden (aún no elegida) cuentan con prioridad normal
  for (const side of ['player', 'enemy'] as const) {
    for (const slot of liveActive(state, side)) {
      if (seen.has(`${side}:${slot}`)) continue;
      queue.push({ action: null, side, slot, priority: 0, speed: effectiveSpeed(state.teams[side][slot]) });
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

  const queue = buildQueue(state, playerActions, enemyActions).filter((q) => q.action);

  for (const q of queue) {
    if (state.winner) break;
    const a = q.action!;
    const team = state.teams[q.side];
    const user = team[a.slot];
    if (!isAlive(user)) continue; // lo debilitaron antes de actuar

    if (a.kind === 'switch') {
      const incoming = team[a.with];
      if (a.with < state.active[q.side] || a.with >= MAX_TEAM || !isAlive(incoming)) continue;
      // Al retirarse se pierden los cambios de estadísticas y la confusión (el estado persistente se queda)
      user.stages = newStages();
      user.confusion = 0;
      user.flinched = false;
      team[a.slot] = incoming;
      team[a.with] = user;
      events.push({ type: 'switch', side: q.side, slot: a.slot, with: a.with, from: user.name, to: incoming.name });
      continue;
    }

    if (!canAct(state, q.side, a.slot, rng, events)) continue;
    if (state.winner) break;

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

    const targets = pickTargets(state, q.side, a, move, rng);
    if (targets.length === 0) continue;
    const fx = move.effects;
    const damaging = move.category !== 'status' && !!move.power;
    let acted = false; // ¿hizo algo el movimiento?
    let totalDamage = 0;

    for (const t of targets) {
      const target = state.teams[t.side][t.slot];
      if (!isAlive(target)) continue;
      const self = t.side === q.side && t.slot === a.slot;

      // Precisión (los efectos sobre uno mismo no fallan)
      if (!self && move.accuracy !== null) {
        const mult = accuracyMultiplier(user.stages.accuracy - target.stages.evasion);
        if (rng() * 100 >= move.accuracy * mult) {
          events.push({ type: 'miss', side: q.side, slot: a.slot });
          continue;
        }
      }

      if (damaging) {
        const chartFor: Effectiveness = move === STRUGGLE ? () => 1 : chart;
        const hits = fx && fx.maxHits && fx.maxHits > 1 ? rand(rng, fx.minHits ?? 1, fx.maxHits) : 1;
        let landed = 0;
        let dealt = 0;
        for (let h = 0; h < hits && isAlive(target); h++) {
          const { damage, effectiveness, crit } = calcDamage(user, target, move, chartFor, rng);
          if (effectiveness === 0) {
            if (landed === 0) events.push({ type: 'noEffect', side: t.side, slot: t.slot });
            break;
          }
          dealt += hurt(state, t.side, t.slot, damage, events);
          landed += 1;
          events.push({ type: 'damage', side: t.side, slot: t.slot, amount: damage, hp: target.hp, effectiveness, crit });
        }
        if (landed === 0) continue;
        acted = true;
        totalDamage += dealt;
        if (landed > 1) events.push({ type: 'hits', count: landed });
        if (target.hp === 0) {
          checkFaint(state, t.side, t.slot, events);
          if (state.winner) break;
          continue; // un caído no sufre efectos secundarios
        }
      }

      // Efectos sobre el objetivo (estado, retroceso, cambios de estadísticas)
      if (fx) {
        const sure = !damaging; // los movimientos de estado aplican sus efectos con 100 % si no indican otra cosa
        const ail = asAilment(fx.ailment);
        if (ail) {
          const chance = sure ? fx.ailmentChance || 100 : fx.ailmentChance;
          if (chance > 0 && rng() * 100 < chance) {
            if (applyAilment(state, t.side, t.slot, ail, rng, events)) acted = true;
            else if (sure) events.push({ type: 'failed', side: t.side, slot: t.slot });
          }
        }
        if (damaging && fx.flinchChance > 0 && rng() * 100 < fx.flinchChance) target.flinched = true;
        if (fx.statChanges.length && fx.statTarget === 'target') {
          const chance = fx.statChance || 100;
          if (rng() * 100 < chance) for (const c of fx.statChanges) if (changeStage(state, t.side, t.slot, c.stat, c.change, events)) acted = true;
        }
      }
    }
    if (state.winner) break;

    // Efectos sobre el propio usuario
    if (fx && isAlive(user)) {
      if (fx.statChanges.length && fx.statTarget === 'user' && (!damaging || totalDamage > 0 || targets.some((t) => t.side === q.side))) {
        if (rng() * 100 < (fx.statChance || 100)) for (const c of fx.statChanges) if (changeStage(state, q.side, a.slot, c.stat, c.change, events)) acted = true;
      }
      if (fx.healing > 0) {
        const amount = Math.min(user.stats.hp - user.hp, Math.max(1, Math.floor((user.stats.hp * fx.healing) / 100)));
        if (amount > 0) { user.hp += amount; events.push({ type: 'heal', side: q.side, slot: a.slot, amount, hp: user.hp }); acted = true; }
        else events.push({ type: 'failed', side: q.side, slot: a.slot });
      }
      if (fx.drain !== 0 && totalDamage > 0) {
        const amount = Math.max(1, Math.floor((totalDamage * Math.abs(fx.drain)) / 100));
        if (fx.drain > 0) {
          const gain = Math.min(user.stats.hp - user.hp, amount);
          if (gain > 0) { user.hp += gain; events.push({ type: 'heal', side: q.side, slot: a.slot, amount: gain, hp: user.hp }); }
        } else {
          const lost = hurt(state, q.side, a.slot, amount, events);
          events.push({ type: 'recoil', side: q.side, slot: a.slot, amount: lost, hp: user.hp });
          checkFaint(state, q.side, a.slot, events);
        }
      }
    }
    if (move === STRUGGLE && totalDamage > 0 && isAlive(user)) {
      const lost = hurt(state, q.side, a.slot, Math.max(1, Math.floor(user.stats.hp / 4)), events);
      events.push({ type: 'recoil', side: q.side, slot: a.slot, amount: lost, hp: user.hp });
      checkFaint(state, q.side, a.slot, events);
    }
    if (!damaging && !acted && !fx) events.push({ type: 'status', side: q.side, slot: a.slot, move: move.name });
    else if (!damaging && !acted && fx && !events.some((e, i) => i > events.length - 6 && (e.type === 'failed' || e.type === 'miss' || e.type === 'statLimit'))) {
      events.push({ type: 'status', side: q.side, slot: a.slot, move: move.name });
    }
  }

  // Fin del turno: quemaduras y veneno; se acaba el retroceso
  if (!state.winner) {
    for (const o of turnOrder(state)) {
      const c = state.teams[o.side][o.slot];
      c.flinched = false;
      if (!isAlive(c) || (c.status !== 'burn' && c.status !== 'poison')) continue;
      const amount = hurt(state, o.side, o.slot, Math.max(1, Math.floor(c.stats.hp / (c.status === 'burn' ? 16 : 8))), events);
      events.push({ type: 'statusDamage', side: o.side, slot: o.slot, ailment: c.status, amount, hp: c.hp });
      checkFaint(state, o.side, o.slot, events);
      if (state.winner) break;
    }
  }
  return events;
}
