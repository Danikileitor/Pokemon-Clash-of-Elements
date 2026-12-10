import { describe, expect, it } from 'vitest';
import {
  MAX_TEAM,
  autoReplace,
  calcDamage,
  calcStats,
  createBattle,
  effectiveSpeed,
  endRound,
  itemUsable,
  liveActive,
  liveReserve,
  performAction,
  replaceFainted,
  resolveTurn,
  seededRng,
  startRound,
  turnOrder,
  typeMultiplier,
  type Action,
  type BattleEvent,
} from './engine';
import { ITEMS } from './items';
import { attack, chart, effects, flatChart, mon, move, noop } from '@/test/battleHelpers';

const kinds = (events: BattleEvent[]) => events.map((e) => e.type);

/** Un duelo 1 contra 1 en el que ambos usan su primer movimiento. */
function duel(a: ReturnType<typeof move>, b: ReturnType<typeof move>, enemyTypes = ['normal'], turns = 1, seed = 1) {
  const state = createBattle([mon('A', [a])], [mon('B', [b], enemyTypes, 10)]);
  const rng = seededRng(seed);
  const events: BattleEvent[] = [];
  for (let i = 0; i < turns; i++) {
    events.push(...resolveTurn(state, [attack(0, 0)], flatChart, rng, [attack(0, 0, 'player')]));
  }
  return { state, events };
}

describe('estadísticas', () => {
  it('suben con el nivel y la base', () => {
    const base = { hp: 60, attack: 60, defense: 60, spAttack: 60, spDefense: 60, speed: 60 };
    expect(calcStats(base, 50).attack).toBeGreaterThan(calcStats(base, 10).attack);
    expect(calcStats({ ...base, attack: 120 }, 30).attack).toBeGreaterThan(calcStats(base, 30).attack);
  });

  it('los PS son mayores que el resto de estadísticas con la misma base', () => {
    const s = calcStats({ hp: 80, attack: 80, defense: 80, spAttack: 80, spDefense: 80, speed: 80 }, 50);
    expect(s.hp).toBeGreaterThan(s.attack);
  });
});

describe('tipos y daño', () => {
  it('multiplica contra doble tipo y respeta la inmunidad', () => {
    expect(typeMultiplier(chart, 'water', ['fire'])).toBe(2);
    expect(typeMultiplier(chart, 'fire', ['water'])).toBe(0.5);
    expect(typeMultiplier(chart, 'water', ['fire', 'fire'])).toBe(4);
    expect(typeMultiplier(chart, 'electric', ['ground', 'water'])).toBe(0);
  });

  it('supereficaz > neutro > poco eficaz, e inmune no hace daño', () => {
    const water = move('surf', { type: 'water', category: 'special', power: 90 });
    const attacker = mon('A', [water], ['water']);
    const hit = (types: string[]) => calcDamage(attacker, mon('D', [], types), water, chart, seededRng(1));
    expect(hit(['fire']).damage).toBeGreaterThan(hit(['normal']).damage);
    expect(hit(['normal']).damage).toBeGreaterThan(hit(['water']).damage);
    const thunder = move('thunder', { type: 'electric', category: 'special', power: 90 });
    expect(calcDamage(attacker, mon('G', [], ['ground']), thunder, chart, seededRng(1)).damage).toBe(0);
  });

  it('el mismo tipo que el atacante da bonificación (STAB)', () => {
    const tackle = move('tackle', { type: 'fire' });
    const fire = calcDamage(mon('A', [tackle], ['fire']), mon('D', []), tackle, flatChart, seededRng(3));
    const normal = calcDamage(mon('A', [tackle], ['normal']), mon('D', []), tackle, flatChart, seededRng(3));
    expect(fire.damage).toBeGreaterThan(normal.damage);
  });

  it('subir el ataque aumenta el daño', () => {
    const m = move('tackle');
    const a = mon('A', [m]);
    const base = calcDamage(a, mon('D', []), m, flatChart, seededRng(2)).damage;
    a.stages.attack = 2;
    expect(calcDamage(a, mon('D', []), m, flatChart, seededRng(2)).damage).toBeGreaterThan(base);
  });

  it('es determinista con la misma semilla', () => {
    const run = (seed: number) => JSON.stringify(duel(move('a', { accuracy: 90 }), move('b', { accuracy: 90 }), ['normal'], 3, seed).events);
    expect(run(5)).toBe(run(5));
  });
});

describe('estados y efectos de movimientos', () => {
  it('un movimiento de estado paraliza, salvo a los de tipo eléctrico', () => {
    const wave = move('thunder-wave', { category: 'status', power: null, effects: effects({ ailment: 'paralysis' }) });
    expect(duel(wave, noop()).state.teams.enemy[0].status).toBe('paralysis');
    const immune = duel(wave, noop(), ['electric']);
    expect(immune.state.teams.enemy[0].status).toBeNull();
    expect(kinds(immune.events)).toContain('failed');
  });

  it('la parálisis reduce la velocidad efectiva a la mitad', () => {
    const c = mon('A', [], ['normal'], 100);
    const normal = effectiveSpeed(c);
    c.status = 'paralysis';
    expect(effectiveSpeed(c)).toBe(Math.floor(normal / 2));
  });

  it('las etapas de estadística suben y bajan con tope en ±6', () => {
    const dance = move('swords-dance', {
      category: 'status',
      power: null,
      effects: effects({ target: 'user', statTarget: 'user', statChanges: [{ stat: 'attack', change: 2 }] }),
    });
    expect(duel(dance, noop()).state.teams.player[0].stages.attack).toBe(2);
    const growl = move('growl', {
      category: 'status',
      power: null,
      effects: effects({ target: 'all-opponents', statChanges: [{ stat: 'attack', change: -1 }] }),
    });
    const r = duel(growl, noop(), ['normal'], 8);
    expect(r.state.teams.enemy[0].stages.attack).toBe(-6);
    expect(kinds(r.events)).toContain('statLimit');
  });

  it('la quemadura se aplica y hace daño al final de cada ronda', () => {
    const ember = move('ember', { type: 'fire', effects: effects({ ailment: 'burn', ailmentChance: 100 }) });
    const r = duel(ember, noop(), ['normal'], 3);
    expect(r.state.teams.enemy[0].status).toBe('burn');
    expect(kinds(r.events)).toContain('statusDamage');
  });

  it('el veneno hace más daño que la quemadura (1/8 frente a 1/16)', () => {
    const state = createBattle([mon('A', [noop()])], [mon('B', [noop()])]);
    state.teams.player[0].status = 'poison';
    state.teams.enemy[0].status = 'burn';
    const events = endRound(state);
    const dmg = (side: string) => (events.find((e) => e.type === 'statusDamage' && e.side === side) as { amount: number }).amount;
    expect(dmg('player')).toBeGreaterThan(dmg('enemy'));
  });

  it('el sueño impide actuar o termina por despertar', () => {
    const spore = move('spore', { category: 'status', power: null, effects: effects({ ailment: 'sleep' }) });
    const r = duel(spore, noop(), ['normal'], 4, 3);
    expect(kinds(r.events).some((k) => k === 'cantMove' || k === 'cured')).toBe(true);
  });

  it('los golpes múltiples dan al menos dos impactos', () => {
    const fury = move('fury', { power: 15, effects: effects({ minHits: 2, maxHits: 5 }) });
    const r = duel(fury, noop(), ['normal'], 1, 5);
    expect(kinds(r.events).filter((k) => k === 'damage').length).toBeGreaterThanOrEqual(2);
    expect(kinds(r.events)).toContain('hits');
  });

  it('drenar cura al usuario con parte del daño que hace', () => {
    const state = createBattle([mon('A', [move('drain', { effects: effects({ drain: 50 }) })])], [mon('B', [noop()])]);
    const user = state.teams.player[0];
    user.hp -= 30;
    const before = user.hp;
    const events: BattleEvent[] = [];
    performAction(state, 'player', attack(0, 0), flatChart, seededRng(1), events);
    expect(kinds(events)).toContain('heal');
    expect(user.hp).toBeGreaterThan(before);
  });

  it('el retroceso hiere al usuario', () => {
    const r = duel(move('double-edge', { power: 120, effects: effects({ drain: -33 }) }), noop());
    expect(kinds(r.events)).toContain('recoil');
    expect(r.state.teams.player[0].hp).toBeLessThan(r.state.teams.player[0].stats.hp);
  });

  it('recuperar cura la mitad de los PS máximos', () => {
    const recover = move('recover', { category: 'status', power: null, effects: effects({ target: 'user', healing: 50 }) });
    const state = createBattle([mon('A', [recover])], [mon('B', [noop()])]);
    const user = state.teams.player[0];
    user.hp = 1;
    performAction(state, 'player', attack(0, 0), flatChart, seededRng(1), []);
    expect(user.hp).toBe(1 + Math.floor(user.stats.hp / 2));
  });
});

describe('orden de turnos', () => {
  it('actúa primero quien tiene más velocidad', () => {
    const state = createBattle(
      [mon('Rápido', [noop()], ['normal'], 100), mon('Lento', [noop()], ['normal'], 5)],
      [mon('Medio', [noop()], ['normal'], 50)],
    );
    const order = turnOrder(state);
    expect(order.map((o) => `${o.side}${o.slot}`)).toEqual(['player0', 'enemy0', 'player1']);
  });

  it('los empates se resuelven siempre igual (primero el jugador)', () => {
    const state = createBattle([mon('A', [noop()], ['normal'], 60)], [mon('B', [noop()], ['normal'], 60)]);
    expect(turnOrder(state)[0].side).toBe('player');
    expect(turnOrder(state)).toEqual(turnOrder(state));
  });

  it('un Pokémon debilitado no aparece en el orden', () => {
    const state = createBattle([mon('A', [noop()]), mon('B', [noop()])], [mon('C', [noop()])]);
    state.teams.player[1].hp = 0;
    expect(turnOrder(state).some((o) => o.side === 'player' && o.slot === 1)).toBe(false);
  });
});

describe('turno a turno', () => {
  it('startRound numera la ronda y devuelve el orden', () => {
    const state = createBattle([mon('A', [noop()])], [mon('B', [noop()])]);
    const { events, order } = startRound(state);
    expect(state.turn).toBe(1);
    expect(events[0]).toEqual({ type: 'turn', turn: 1 });
    expect(order).toHaveLength(2);
  });

  it('un Pokémon debilitado antes de su turno no actúa', () => {
    const state = createBattle([mon('A', [move('tackle')])], [mon('B', [noop()])]);
    state.teams.player[0].hp = 0;
    const events: BattleEvent[] = [];
    performAction(state, 'player', attack(0, 0), flatChart, seededRng(1), events);
    expect(events).toEqual([]);
  });

  it('cambiar de Pokémon intercambia el activo con la reserva', () => {
    const team = Array.from({ length: 5 }, (_, i) => mon(`P${i}`, [noop()]));
    const state = createBattle(team, [mon('E', [noop()])]);
    const events: BattleEvent[] = [];
    performAction(state, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, seededRng(1), events);
    expect(state.teams.player[0].name).toBe('P4');
    expect(state.teams.player[4].name).toBe('P0');
  });
});

describe('objetos', () => {
  const item = (id: string) => ITEMS.find((i) => i.id === id)!;

  it('la poción solo sirve si faltan PS, y no sirve con el Pokémon debilitado', () => {
    const c = mon('A', []);
    expect(itemUsable(item('potion'), c)).toBe(false);
    c.hp -= 5;
    expect(itemUsable(item('potion'), c)).toBe(true);
    c.hp = 0;
    expect(itemUsable(item('potion'), c)).toBe(false);
  });

  it('revivir solo sirve con un Pokémon debilitado', () => {
    const c = mon('A', []);
    expect(itemUsable(item('revive'), c)).toBe(false);
    c.hp = 0;
    expect(itemUsable(item('revive'), c)).toBe(true);
  });

  it('el antídoto solo sirve contra el veneno y la cura total contra cualquier estado', () => {
    const c = mon('A', []);
    expect(itemUsable(item('antidote'), c)).toBe(false);
    c.status = 'burn';
    expect(itemUsable(item('antidote'), c)).toBe(false);
    expect(itemUsable(item('full-heal'), c)).toBe(true);
    c.status = 'poison';
    expect(itemUsable(item('antidote'), c)).toBe(true);
  });

  it('usar una poción en combate cura sin pasar de los PS máximos', () => {
    const state = createBattle([mon('A', [noop()])], [mon('B', [noop()])]);
    const a = state.teams.player[0];
    a.hp = a.stats.hp - 5;
    const events: BattleEvent[] = [];
    const action: Action = { kind: 'item', slot: 0, itemId: 'potion', target: 0 };
    performAction(state, 'player', action, flatChart, seededRng(1), events);
    expect(a.hp).toBe(a.stats.hp);
  });

  it('un objeto inútil falla y no cambia nada', () => {
    const state = createBattle([mon('A', [noop()])], [mon('B', [noop()])]);
    const events: BattleEvent[] = [];
    performAction(state, 'player', { kind: 'item', slot: 0, itemId: 'potion', target: 0 }, flatChart, seededRng(1), events);
    expect(kinds(events)).toContain('failed');
  });
});

describe('objetos equipados', () => {
  const play = (held: string | null, hp: number) => {
    const a = mon('A', [noop()]);
    a.heldItem = held;
    a.hp = hp;
    const state = createBattle([a], [mon('B', [noop()], ['normal'], 10)]);
    const events = resolveTurn(state, [attack(0, 0)], flatChart, seededRng(1), [attack(0, 0, 'player')]);
    return { state, events, max: a.stats.hp };
  };

  it('los Restos curan 1/16 por ronda y se conservan', () => {
    const r = play('leftovers', 10);
    expect(r.state.teams.player[0].hp).toBe(10 + Math.floor(r.max / 16));
    expect(r.state.teams.player[0].heldItem).toBe('leftovers');
  });

  it('los Restos no hacen nada con los PS al máximo', () => {
    expect(kinds(play('leftovers', BASE_HP).events)).not.toContain('heal');
  });

  it('la Baya Aranja cura 1/4 con la mitad de PS o menos y se gasta', () => {
    const half = Math.floor(BASE_HP / 2);
    const r = play('oran-berry', half);
    expect(r.state.teams.player[0].hp).toBe(half + Math.floor(r.max / 4));
    expect(r.state.teams.player[0].heldItem).toBeNull();
  });

  it('la Baya Aranja no se gasta con más de la mitad de PS', () => {
    expect(play('oran-berry', BASE_HP - 1).state.teams.player[0].heldItem).toBe('oran-berry');
  });
});
const BASE_HP = mon('x', []).stats.hp;

describe('combates completos', () => {
  it('los combates 8 contra 8 acaban siempre con un ganador', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = seededRng(seed);
      const team = (p: string) => Array.from({ length: MAX_TEAM }, (_, i) => mon(`${p}${i}`, [move('tackle', { accuracy: 95 })], ['normal'], 50 + i * 5, 30));
      const state = createBattle(team('P'), team('E'));
      while (!state.winner && state.turn < 300) {
        for (const slot of [0, 1, 2, 3]) {
          const reserve = liveReserve(state, 'player');
          if (state.teams.player[slot].hp === 0 && reserve.length) replaceFainted(state, 'player', slot, reserve[0]);
        }
        const actions = liveActive(state, 'player').map((slot) => attack(slot, liveActive(state, 'enemy')[0] ?? 0));
        resolveTurn(state, actions, flatChart, rng);
        autoReplace(state, 'enemy');
      }
      expect(state.winner, `semilla ${seed}`).not.toBeNull();
    }
  });

  it('hay como máximo cuatro activos por bando y los rivales pueden ser menos', () => {
    const state = createBattle(Array.from({ length: 8 }, (_, i) => mon(`P${i}`, [noop()])), [mon('E', [noop()])]);
    expect(liveActive(state, 'player')).toHaveLength(4);
    expect(liveReserve(state, 'player')).toHaveLength(4);
    expect(liveActive(state, 'enemy')).toHaveLength(1);
  });

  it('gana el jugador cuando todos los rivales caen', () => {
    const state = createBattle([mon('A', [move('hit', { power: 200 })], ['normal'], 100)], [mon('B', [noop()], ['normal'], 1, 5)]);
    for (let i = 0; i < 5 && !state.winner; i++) resolveTurn(state, [attack(0, 0)], flatChart, seededRng(i + 1));
    expect(state.winner).toBe('player');
  });
});
