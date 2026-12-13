import { describe, expect, it } from 'vitest';
import { autoReplace, createBattle, endRound, enterAll, entryEvents, performAction, type BattleEvent, type BattleState, type Combatant, type Rng } from './engine';
import { attack, effects, flatChart, mon, move } from '@/test/battleHelpers';

const withAbility = (c: Combatant, ability: string, extra: Partial<Combatant> = {}): Combatant => ({ ...c, ability, abilityName: ability.toUpperCase(), ...extra });
const low: Rng = () => 0.1; // siempre «ocurre» lo que tiene probabilidad
const high: Rng = () => 0.9; // nunca ocurre

const A = (moves = [move('golpe')], ability?: string) => (ability ? withAbility(mon('A', moves), ability) : mon('A', moves));
const B = (ability?: string, types = ['normal']) => (ability ? withAbility(mon('B', [move('golpe')], types), ability) : mon('B', [move('golpe')], types));

/** Un golpe de A (jugador) sobre B (enemigo). */
function run(a: Combatant, d: Combatant, m: ReturnType<typeof move>, rng: Rng = low) {
  a.moves = [m];
  const state = createBattle([a], [d]);
  const events: BattleEvent[] = [];
  performAction(state, 'player', attack(0, 0), flatChart, rng, events);
  return { state, events, user: state.teams.player[0], foe: state.teams.enemy[0] };
}
const types = (events: BattleEvent[]) => events.map((e) => e.type);
const abil = (events: BattleEvent[], reason?: string) => events.filter((e) => e.type === 'ability' && (!reason || e.reason === reason));
const statusMove = (ailment: string) => move('estado', { category: 'status', power: null, effects: effects({ ailment: ailment as never, ailmentChance: 100 }) });

describe('habilidades: al entrar en combate', () => {
  it('Intimidación baja el Ataque de los rivales activos al empezar', () => {
    const state = createBattle([withAbility(mon('A', [move('x')]), 'intimidate')], [mon('B1', [move('x')]), mon('B2', [move('x')])]);
    const ev = enterAll(state);
    expect(state.teams.enemy.map((c) => c.stages.attack)).toEqual([-1, -1]);
    expect(state.teams.player[0].stages.attack).toBe(0);
    expect(abil(ev, 'trigger')).toHaveLength(1);
  });

  it('también cuando es el rival el que intimida', () => {
    const state = createBattle([mon('A', [move('x')])], [withAbility(mon('B', [move('x')]), 'intimidate')]);
    enterAll(state);
    expect(state.teams.player[0].stages.attack).toBe(-1);
  });

  it('Cuerpo Puro, Humo Blanco, Corte Fuerte y Foco interno lo frenan; Vista Lince no', () => {
    for (const [ab, blocked] of [['clear-body', true], ['white-smoke', true], ['hyper-cutter', true], ['inner-focus', true], ['keen-eye', false]] as const) {
      const state = createBattle([withAbility(mon('A', [move('x')]), 'intimidate')], [withAbility(mon('B', [move('x')]), ab)]);
      const ev = enterAll(state);
      expect(state.teams.enemy[0].stages.attack).toBe(blocked ? 0 : -1);
      expect(abil(ev, 'immune')).toHaveLength(blocked ? 1 : 0);
    }
  });

  it('actúa al cambiar de Pokémon y al sustituir a un caído', () => {
    const team = [mon('A', [move('x')]), mon('R1', [move('x')]), mon('R2', [move('x')]), mon('R3', [move('x')]), withAbility(mon('Intim', [move('x')]), 'intimidate')];
    const state = createBattle(team, [mon('B', [move('x')])]);
    const ev: BattleEvent[] = [];
    performAction(state, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, low, ev);
    expect(state.teams.enemy[0].stages.attack).toBe(-1);
    expect(types(ev)).toEqual(['switch', 'ability', 'stat']);
    // sustituto de un caído
    const s2 = createBattle(team, [mon('B', [move('x')])]);
    s2.teams.player[0].hp = 0;
    const out = autoReplace(s2, 'player');
    expect(s2.teams.enemy[0].stages.attack).toBe(-1);
    expect(types(out)).toEqual(['switch', 'ability', 'stat']);
  });

  it('sin habilidad no pasa nada y un caído no intimida', () => {
    const state = createBattle([mon('A', [move('x')])], [mon('B', [move('x')])]);
    expect(enterAll(state)).toEqual([]);
    const dead = withAbility(mon('A', [move('x')]), 'intimidate', { hp: 0 });
    expect(entryEvents(createBattle([dead, mon('R', [move('x')])], [mon('B', [move('x')])]), 'player', 0)).toEqual([]);
  });
});

describe('habilidades: contacto', () => {
  it('Estática, Punto Tóxico y Cuerpo Llama pueden dejar su estado a quien golpea cuerpo a cuerpo', () => {
    for (const [ab, st] of [['static', 'paralysis'], ['poison-point', 'poison'], ['flame-body', 'burn']] as const) {
      const r = run(A(), B(ab), move('golpe'), low);
      expect(r.user.status).toBe(st);
      expect(abil(r.events, 'trigger')).toHaveLength(1);
    }
  });

  it('no actúan con un golpe especial ni si falla la probabilidad', () => {
    expect(run(A(), B('static'), move('onda', { category: 'special' }), low).user.status).toBeNull();
    expect(run(A(), B('static'), move('golpe'), high).user.status).toBeNull();
  });

  it('Efecto Espora deja uno de sus tres estados', () => {
    const r = run(A(), B('effect-spore'), move('golpe'), low);
    expect(['poison', 'paralysis', 'sleep']).toContain(r.user.status);
  });

  it('un atacante que ya tiene estado no recibe otro, y no se avisa de nada', () => {
    const r = run(A([move('golpe')], undefined), B('static'), move('golpe'), low);
    const again = run({ ...A(), status: 'burn' }, B('static'), move('golpe'), low);
    expect(r.user.status).toBe('paralysis');
    expect(again.user.status).toBe('burn');
    expect(abil(again.events)).toHaveLength(0);
  });

  it('Piel Tosca y Punta Acero hieren un octavo de los PS; Muro Mágico lo evita', () => {
    for (const ab of ['rough-skin', 'iron-barbs']) {
      const r = run(A(), B(ab), move('golpe'));
      expect(r.user.hp).toBe(r.user.stats.hp - Math.floor(r.user.stats.hp / 8));
    }
    const guarded = run(A([move('golpe')], 'magic-guard'), B('rough-skin'), move('golpe'));
    expect(guarded.user.hp).toBe(guarded.user.stats.hp);
  });
});

describe('habilidades: estados y bajadas de estadísticas', () => {
  it('cada habilidad bloquea su estado', () => {
    for (const [ab, st] of [['limber', 'paralysis'], ['immunity', 'poison'], ['insomnia', 'sleep'], ['vital-spirit', 'sleep'], ['water-veil', 'burn'], ['magma-armor', 'freeze'], ['own-tempo', 'confusion']] as const) {
      const r = run(A(), B(ab), statusMove(st));
      expect(r.foe.status, ab).toBeNull();
      expect(r.foe.confusion, ab).toBe(0);
      expect(abil(r.events, 'immune'), ab).toHaveLength(1);
      expect(types(r.events), ab).not.toContain('failed');
    }
  });

  it('sin la habilidad el mismo movimiento sí aplica el estado', () => {
    expect(run(A(), B(), statusMove('paralysis')).foe.status).toBe('paralysis');
    expect(run(A(), B('limber'), statusMove('burn')).foe.status).toBe('burn'); // otra habilidad no vale
  });

  it('Foco interno ignora el retroceso', () => {
    const flinch = move('mordisco', { effects: effects({ flinchChance: 100 }) });
    expect(run(A(), B(), flinch).foe.flinched).toBe(true);
    const r = run(A(), B('inner-focus'), flinch);
    expect(r.foe.flinched).toBe(false);
    expect(abil(r.events, 'immune')).toHaveLength(1);
  });

  it('las bajadas de un rival se frenan, las propias no', () => {
    const growl = move('gruñido', { category: 'status', power: null, effects: effects({ statChanges: [{ stat: 'attack', change: -1 }], statChance: 100 }) });
    for (const ab of ['clear-body', 'white-smoke', 'hyper-cutter']) expect(run(A(), B(ab), growl).foe.stages.attack, ab).toBe(0);
    // Foco interno solo para la Intimidación: un Gruñido sí le baja el Ataque
    expect(run(A(), B('inner-focus'), growl).foe.stages.attack).toBe(-1);
    expect(run(A(), B('hyper-cutter'), move('x', { category: 'status', power: null, effects: effects({ statChanges: [{ stat: 'defense', change: -1 }], statChance: 100 }) })).foe.stages.defense).toBe(-1);
    expect(run(A(), B('keen-eye'), move('x', { category: 'status', power: null, effects: effects({ statChanges: [{ stat: 'accuracy', change: -1 }], statChance: 100 }) })).foe.stages.accuracy).toBe(0);
    // un movimiento que baja la defensa del propio usuario no se frena
    const selfDrop = move('x', { effects: effects({ statChanges: [{ stat: 'defense', change: -1 }], statChance: 100, statTarget: 'user' }) });
    expect(run(A([selfDrop], 'clear-body'), B(), selfDrop).user.stages.defense).toBe(-1);
  });

  it('Sincronía devuelve quemadura, veneno y parálisis a quien los provocó', () => {
    const r = run(A(), B('synchronize'), statusMove('paralysis'));
    expect(r.foe.status).toBe('paralysis');
    expect(r.user.status).toBe('paralysis');
    // el sueño no se devuelve
    expect(run(A(), B('synchronize'), statusMove('sleep')).user.status).toBeNull();
  });
});

describe('habilidades: probabilidades y golpes', () => {
  it('Gracia serena dobla las probabilidades de los efectos secundarios', () => {
    const flinch = move('mordisco', { effects: effects({ flinchChance: 30 }) });
    const mid: Rng = () => 0.5;
    expect(run(A(), B(), flinch, mid).foe.flinched).toBe(false);
    expect(run(A([flinch], 'serene-grace'), B(), flinch, mid).foe.flinched).toBe(true);
  });

  it('Ojo compuesto sube la precisión un 30 %', () => {
    const shaky = move('x', { accuracy: 70 });
    const mid: Rng = () => 0.8; // 80 ≥ 70 falla; 80 < 91 acierta
    expect(types(run(A(), B(), shaky, mid).events)).toContain('miss');
    expect(types(run(A([shaky], 'compound-eyes'), B(), shaky, mid).events)).not.toContain('miss');
  });

  it('Vista lince no se ve frenada por la evasión del rival', () => {
    const shaky = move('x', { accuracy: 70 });
    const evasive = B();
    evasive.stages.evasion = 6;
    const mid: Rng = () => 0.5;
    expect(types(run(A(), evasive, shaky, mid).events)).toContain('miss');
    expect(types(run(A([shaky], 'keen-eye'), { ...evasive, stages: { ...evasive.stages } }, shaky, mid).events)).not.toContain('miss');
  });

  it('Encadenado da siempre el máximo de golpes', () => {
    const multi = move('multi', { effects: effects({ minHits: 2, maxHits: 5 }) });
    const r = run(A([multi], 'skill-link'), withAbility(B(), 'levitate', { hp: 9999, stats: { ...B().stats, hp: 9999 } }), multi, () => 0);
    expect(r.events.filter((e) => e.type === 'damage')).toHaveLength(5);
    const plain = run(A([multi]), B(), multi, () => 0);
    expect(plain.events.filter((e) => e.type === 'damage').length).toBeLessThan(5);
  });

  it('Cabeza Roca y Muro Mágico evitan el retroceso de un movimiento', () => {
    const recoil = move('doble filo', { effects: effects({ drain: -33 }) });
    expect(run(A([recoil]), B(), recoil).user.hp).toBeLessThan(A().stats.hp);
    for (const ab of ['rock-head', 'magic-guard']) {
      const r = run(A([recoil], ab), B(), recoil);
      expect(r.user.hp).toBe(r.user.stats.hp);
    }
  });

  it('Autoestima: tumbar a un rival sube el Ataque (si el combate sigue)', () => {
    const big = move('golpe', { power: 400 });
    const mk = (ability?: string) => createBattle([ability ? withAbility(mon('A', [big]), ability) : mon('A', [big])], [{ ...mon('B1', [big]), hp: 1 }, mon('B2', [big])]);
    const s = mk('moxie');
    const ev: BattleEvent[] = [];
    performAction(s, 'player', attack(0, 0), flatChart, low, ev);
    expect(s.teams.enemy[0].hp).toBe(0);
    expect(s.teams.player[0].stages.attack).toBe(1);
    expect(abil(ev, 'trigger')).toHaveLength(1);
    // sin la habilidad no sube, y sin tumbarlo tampoco
    const plain = mk();
    performAction(plain, 'player', attack(0, 0), flatChart, low, []);
    expect(plain.teams.player[0].stages.attack).toBe(0);
    expect(run(A([], 'moxie'), B(), move('golpe')).user.stages.attack).toBe(0);
  });
});

describe('habilidades: fin de ronda y cambios', () => {
  const stateWith = (c: Combatant): BattleState => createBattle([c], [mon('B', [move('x')])]);

  it('Impulso sube la Velocidad cada ronda hasta el máximo', () => {
    const s = stateWith(withAbility(mon('A', [move('x')]), 'speed-boost'));
    for (let i = 0; i < 8; i++) endRound(s, low);
    expect(s.teams.player[0].stages.speed).toBe(6);
    // al llegar al tope no se repite el aviso
    expect(abil(endRound(s, low))).toHaveLength(0);
  });

  it('Antídoto: el veneno cura un octavo en vez de dañar', () => {
    const c = withAbility(mon('A', [move('x')]), 'poison-heal', { status: 'poison' });
    c.hp = Math.floor(c.stats.hp / 2);
    const before = c.hp;
    const s = stateWith(c);
    const ev = endRound(s, low);
    expect(s.teams.player[0].hp).toBe(before + Math.floor(c.stats.hp / 8));
    expect(types(ev)).not.toContain('statusDamage');
  });

  it('Muro Mágico: sin daño de quemadura ni de veneno', () => {
    for (const status of ['burn', 'poison'] as const) {
      const s = stateWith(withAbility(mon('A', [move('x')]), 'magic-guard', { status }));
      expect(types(endRound(s, low))).not.toContain('statusDamage');
      expect(s.teams.player[0].hp).toBe(s.teams.player[0].stats.hp);
    }
    // sin la habilidad sí hay daño
    expect(types(endRound(stateWith({ ...mon('A', [move('x')]), status: 'burn' }), low))).toContain('statusDamage');
  });

  it('Mudar: a veces se libra del estado', () => {
    const mk = () => stateWith(withAbility(mon('A', [move('x')]), 'shed-skin', { status: 'paralysis' }));
    const cured = mk();
    expect(types(endRound(cured, low))).toContain('cured');
    expect(cured.teams.player[0].status).toBeNull();
    const kept = mk();
    endRound(kept, high);
    expect(kept.teams.player[0].status).toBe('paralysis');
  });

  it('Cura Natural y Regeneración actúan al retirarse con un cambio', () => {
    const mkTeam = (c: Combatant) => createBattle([c, mon('R1', [move('x')]), mon('R2', [move('x')]), mon('R3', [move('x')]), mon('R4', [move('x')])], [mon('B', [move('x')])]);
    const nat = mkTeam(withAbility(mon('A', [move('x')]), 'natural-cure', { status: 'poison' }));
    const ev: BattleEvent[] = [];
    performAction(nat, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, low, ev);
    expect(nat.teams.player[4].status).toBeNull();
    expect(types(ev)).toEqual(['ability', 'cured', 'switch']);

    const reg = withAbility(mon('A', [move('x')]), 'regenerator');
    reg.hp = 1;
    const rs = mkTeam(reg);
    const ev2: BattleEvent[] = [];
    performAction(rs, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, low, ev2);
    expect(rs.teams.player[4].hp).toBe(1 + Math.floor(rs.teams.player[4].stats.hp / 3));
    expect(types(ev2)).toEqual(['ability', 'heal', 'switch']);
  });

  it('un cambio sin esas habilidades no genera sucesos de más', () => {
    const s = createBattle([mon('A', [move('x')]), mon('R1', [move('x')]), mon('R2', [move('x')]), mon('R3', [move('x')]), mon('R4', [move('x')])], [mon('B', [move('x')])]);
    const ev: BattleEvent[] = [];
    performAction(s, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, low, ev);
    expect(types(ev)).toEqual(['switch']);
  });
});

describe('habilidades: simulación de combates enteros', () => {
  /** Cuatro Pokémon con tipos, movimientos variados y una habilidad cada uno. */
  const team = (prefix: string, seed: number, abilities: readonly string[]): Combatant[] => {
    const kinds = ['normal', 'fire', 'water', 'electric', 'grass', 'ground'];
    return [0, 1, 2, 3].map((i) => {
      const type = kinds[(seed + i) % kinds.length];
      const moves = [
        move('golpe', { type, power: 60 + (i % 3) * 20 }),
        move('onda', { type: kinds[(seed + i + 1) % kinds.length], category: 'special', power: 50, effects: effects({ ailment: (['paralysis', 'burn', 'poison', 'sleep'] as const)[(seed + i) % 4], ailmentChance: 30, flinchChance: 20 }) }),
        move('rugido', { category: 'status', power: null, effects: effects({ statChanges: [{ stat: 'defense', change: -1 }], statChance: 100 }) }),
        move('multi', { power: 25, effects: effects({ minHits: 2, maxHits: 5, drain: i === 2 ? -25 : 0 }) }),
      ];
      return withAbility(mon(`${prefix}${i}`, moves, [type]), abilities[(seed * 7 + i * 3) % abilities.length]);
    });
  };

  it('cualquier combinación de habilidades acaba sin errores ni valores absurdos', async () => {
    const { IMPLEMENTED_ABILITIES } = await import('./abilities');
    const { resolveTurn, seededRng, liveActive, autoReplace: replace, replaceFainted, liveReserve } = await import('./engine');
    for (let seed = 1; seed <= 60; seed++) {
      const state = createBattle(team('P', seed, IMPLEMENTED_ABILITIES), team('E', seed + 31, IMPLEMENTED_ABILITIES));
      const rng = seededRng(seed);
      enterAll(state);
      let turns = 0;
      while (!state.winner && turns < 400) {
        turns += 1;
        const mine = liveActive(state, 'player').map((slot) => attack(slot, liveActive(state, 'enemy')[0] ?? 0, 'enemy', turns % 4));
        resolveTurn(state, mine, flatChart, rng);
        if (state.winner) break;
        replace(state, 'enemy');
        for (let slot = 0; slot < state.active.player; slot++) {
          const r = liveReserve(state, 'player')[0];
          if (state.teams.player[slot].hp <= 0 && r !== undefined) replaceFainted(state, 'player', slot, r);
        }
      }
      for (const c of [...state.teams.player, ...state.teams.enemy]) {
        expect(Number.isFinite(c.hp), `seed ${seed} hp`).toBe(true);
        expect(c.hp).toBeGreaterThanOrEqual(0);
        expect(c.hp).toBeLessThanOrEqual(c.stats.hp);
        for (const v of Object.values(c.stages)) expect(Math.abs(v)).toBeLessThanOrEqual(6);
      }
      expect(state.winner || turns >= 400, `seed ${seed} no termina`).toBeTruthy();
    }
  });
});
