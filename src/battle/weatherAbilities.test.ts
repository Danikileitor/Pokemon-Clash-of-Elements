import { describe, expect, it } from 'vitest';
import {
  autoReplace, calcDamage, chooseEnemyAction, createBattle, effectiveSpeed, endRound, enterAll, performAction, turnOrder,
  type BattleEvent, type BattleState, type Combatant, type Rng,
} from './engine';
import { WEATHER_TURNS, type Weather } from './weather';
import { attack, chart, effects, flatChart, mon, move, noop } from '@/test/battleHelpers';

const withAbility = (c: Combatant, ability: string, extra: Partial<Combatant> = {}): Combatant => ({ ...c, ability, abilityName: ability, ...extra });
const fixed: Rng = () => 0.5;
const types = (events: BattleEvent[]) => events.map((e) => e.type);
const weatherMove = (slug: string) => move(slug, { slug, category: 'status', power: null, effects: effects({ target: 'user' }) });

const duel = (weather: Weather | null, a: Combatant, b: Combatant = mon('B', [noop()])): BattleState => {
  const s = createBattle([a], [b]);
  if (weather) s.weather = { kind: weather, turns: WEATHER_TURNS };
  return s;
};
const lost = (c: Combatant) => c.stats.hp - c.hp;

describe('habilidades de clima: al entrar en combate', () => {
  it('Sequía, Llovizna, Chorro Arena y Nevada cambian el clima al empezar', () => {
    for (const [ab, kind] of [['drought', 'sun'], ['drizzle', 'rain'], ['sand-stream', 'sand'], ['snow-warning', 'snow']] as const) {
      const s = createBattle([withAbility(mon('A', [noop()]), ab)], [mon('B', [noop()])]);
      const ev = enterAll(s);
      expect(s.weather).toEqual({ kind, turns: WEATHER_TURNS });
      expect(types(ev)).toEqual(['ability', 'weather']);
    }
  });

  it('no repite si el clima ya es ese, y sustituye a otro distinto', () => {
    const same = duel('sun', withAbility(mon('A', [noop()]), 'drought'));
    expect(enterAll(same)).toEqual([]);
    const other = duel('rain', withAbility(mon('A', [noop()]), 'drought'));
    enterAll(other);
    expect(other.weather?.kind).toBe('sun');
  });

  it('actúa al cambiar de Pokémon y al sustituir a un caído', () => {
    const team = [mon('A', [noop()]), mon('R1', [noop()]), mon('R2', [noop()]), mon('R3', [noop()]), withAbility(mon('Rain', [noop()]), 'drizzle')];
    const s = createBattle(team, [mon('B', [noop()])]);
    performAction(s, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, fixed, []);
    expect(s.weather?.kind).toBe('rain');
    const s2 = createBattle(team, [mon('B', [noop()])]);
    s2.teams.player[0].hp = 0;
    autoReplace(s2, 'player');
    expect(s2.weather?.kind).toBe('rain');
  });

  it('Escupe arena levanta una tormenta de arena al recibir un golpe', () => {
    const s = duel(null, mon('A', [move('golpe')]), withAbility(mon('B', [noop()]), 'sand-spit'));
    const ev: BattleEvent[] = [];
    performAction(s, 'player', attack(0, 0), flatChart, fixed, ev);
    expect(s.weather?.kind).toBe('sand');
    expect(types(ev)).toContain('weather');
    // con la arena ya puesta no se repite
    const again: BattleEvent[] = [];
    performAction(s, 'player', attack(0, 0), flatChart, fixed, again);
    expect(types(again)).not.toContain('weather');
  });
});

describe('habilidades de clima: velocidad', () => {
  it('duplican la Velocidad solo con su clima', () => {
    const base = withAbility(mon('A', [noop()], ['normal'], 40), 'chlorophyll');
    expect(effectiveSpeed(base, 'sun')).toBe(80);
    expect(effectiveSpeed(base, 'rain')).toBe(40);
    expect(effectiveSpeed(withAbility(base, 'swift-swim'), 'rain')).toBe(80);
    expect(effectiveSpeed(withAbility(base, 'sand-rush'), 'sand')).toBe(80);
    expect(effectiveSpeed(withAbility(base, 'slush-rush'), 'hail')).toBe(80);
    expect(effectiveSpeed(withAbility(base, 'slush-rush'), 'snow')).toBe(80);
  });

  it('cambian el orden de turno', () => {
    const slow = withAbility(mon('A', [move('golpe')], ['normal'], 40), 'chlorophyll');
    const fast = mon('B', [move('golpe')], ['normal'], 60);
    const none = duel(null, slow, fast);
    expect(turnOrder(none)[0].side).toBe('enemy');
    const sun = duel('sun', { ...slow, stats: { ...slow.stats } }, { ...fast, stats: { ...fast.stats } });
    expect(turnOrder(sun)[0].side).toBe('player');
  });
});

describe('habilidades de clima: daño', () => {
  const dmg = (a: Combatant, d: Combatant, m: ReturnType<typeof move>, w: Weather | null) => calcDamage(a, d, m, flatChart, fixed, w).damage;

  it('Poder Arena potencia roca, tierra y acero solo en la tormenta de arena', () => {
    for (const type of ['rock', 'ground', 'steel']) {
      const m = move('x', { type, power: 100 });
      const a = mon('A', [m]);
      const d = mon('B', [noop()]);
      expect(dmg(withAbility(a, 'sand-force'), d, m, 'sand')).toBeGreaterThan(dmg(a, d, m, 'sand'));
      expect(dmg(withAbility(a, 'sand-force'), d, m, null)).toBe(dmg(a, d, m, null));
    }
    const normal = move('x', { power: 100 });
    expect(dmg(withAbility(mon('A', [normal]), 'sand-force'), mon('B', [noop()]), normal, 'sand')).toBe(dmg(mon('A', [normal]), mon('B', [noop()]), normal, 'sand'));
  });

  it('Poder Solar sube el Ataque especial con sol, no el físico', () => {
    const special = move('onda', { category: 'special', power: 100 });
    const physical = move('golpe', { power: 100 });
    const a = mon('A', [special]);
    const d = mon('B', [noop()]);
    expect(dmg(withAbility(a, 'solar-power'), d, special, 'sun')).toBeGreaterThan(dmg(a, d, special, 'sun'));
    expect(dmg(withAbility(a, 'solar-power'), d, physical, 'sun')).toBe(dmg(a, d, physical, 'sun'));
    expect(dmg(withAbility(a, 'solar-power'), d, special, 'rain')).toBe(dmg(a, d, special, 'rain'));
  });
});

describe('habilidades de clima: precisión', () => {
  const shaky = move('x', { accuracy: 100 });
  const tryHit = (w: Weather | null, defender: Combatant, rng: Rng) => {
    const s = duel(w, mon('A', [shaky]), defender);
    const ev: BattleEvent[] = [];
    performAction(s, 'player', attack(0, 0), flatChart, rng, ev);
    return types(ev).includes('miss');
  };

  it('Velo Arena evade más en la tormenta de arena y Manto Níveo con granizo o nieve', () => {
    const high: Rng = () => 0.9; // 90: acierta con 100 y falla con 80
    expect(tryHit('sand', mon('B', [noop()]), high)).toBe(false);
    expect(tryHit('sand', withAbility(mon('B', [noop()]), 'sand-veil'), high)).toBe(true);
    expect(tryHit('rain', withAbility(mon('B', [noop()]), 'sand-veil'), high)).toBe(false);
    for (const w of ['hail', 'snow'] as const) {
      expect(tryHit(w, withAbility(mon('B', [noop()]), 'snow-cloak'), high), w).toBe(true);
    }
    expect(tryHit('sand', withAbility(mon('B', [noop()]), 'snow-cloak'), high)).toBe(false);
  });
});

describe('habilidades de clima: fin de ronda', () => {
  const tick = (w: Weather, c: Combatant) => {
    const s = duel(w, c, mon('B', [noop()], ['rock']));
    const ev = endRound(s, fixed);
    return { c: s.teams.player[0], ev };
  };
  const hurtMon = (ab: string) => withAbility(mon('A', [noop()], ['normal']), ab, { hp: 30 });

  it('Cura Lluvia, Gélido y Piel Seca curan con su clima', () => {
    const max = mon('A', [noop()]).stats.hp;
    expect(tick('rain', hurtMon('rain-dish')).c.hp).toBe(30 + Math.floor(max / 16));
    expect(tick('sun', hurtMon('rain-dish')).c.hp).toBe(30);
    for (const w of ['hail', 'snow'] as const) expect(tick(w, hurtMon('ice-body')).c.hp, w).toBe(30 + Math.floor(max / 16));
    expect(tick('rain', hurtMon('dry-skin')).c.hp).toBe(30 + Math.floor(max / 8));
  });

  it('Piel Seca y Poder Solar pierden un octavo con sol; Muro Mágico lo evita', () => {
    const max = mon('A', [noop()]).stats.hp;
    for (const ab of ['dry-skin', 'solar-power']) {
      expect(lost(tick('sun', withAbility(mon('A', [noop()]), ab)).c), ab).toBe(Math.floor(max / 8));
      expect(lost(tick('rain', withAbility(mon('A', [noop()]), ab)).c), `${ab} lluvia`).toBe(0);
    }
    expect(tick('sun', withAbility(mon('A', [noop()]), 'solar-power')).ev.some((e) => e.type === 'weatherDamage')).toBe(true);
    // Poder Solar con Muro Mágico no se puede tener a la vez: la protección es de la propia habilidad
    expect(lost(tick('sun', withAbility(mon('A', [noop()]), 'magic-guard')).c)).toBe(0);
  });

  it('Hidratación cura el estado con lluvia y no con otro clima', () => {
    const sick = withAbility(mon('A', [noop()]), 'hydration', { status: 'burn' });
    expect(tick('rain', sick).c.status).toBeNull();
    expect(types(tick('rain', { ...sick, status: 'burn' }).ev)).toContain('cured');
    expect(tick('sun', { ...sick, status: 'burn' }).c.status).toBe('burn');
  });

  it('Funda y las habilidades de arena y granizo evitan el daño del clima', () => {
    expect(lost(tick('sand', mon('A', [noop()])).c)).toBeGreaterThan(0);
    for (const ab of ['overcoat', 'sand-veil', 'sand-rush', 'sand-force']) expect(lost(tick('sand', withAbility(mon('A', [noop()]), ab)).c), ab).toBe(0);
    for (const ab of ['overcoat', 'ice-body', 'snow-cloak', 'slush-rush']) expect(lost(tick('hail', withAbility(mon('A', [noop()]), ab)).c), ab).toBe(0);
  });
});

describe('habilidades de clima: estados y anulación', () => {
  const paralyze = move('onda', { category: 'status', power: null, effects: effects({ ailment: 'paralysis', ailmentChance: 100 }) });
  const confuse = move('supersónico', { category: 'status', power: null, effects: effects({ ailment: 'confusion', ailmentChance: 100 }) });
  const apply = (w: Weather | null, m: ReturnType<typeof move>, d: Combatant) => {
    const s = duel(w, mon('A', [m]), d);
    performAction(s, 'player', attack(0, 0), flatChart, fixed, []);
    return s.teams.enemy[0];
  };

  it('Defensa Hoja impide los estados con sol, pero no la confusión', () => {
    const leaf = withAbility(mon('B', [noop()]), 'leaf-guard');
    expect(apply('sun', paralyze, leaf).status).toBeNull();
    expect(apply('rain', paralyze, { ...leaf }).status).toBe('paralysis');
    expect(apply(null, paralyze, { ...leaf }).status).toBe('paralysis');
    expect(apply('sun', confuse, { ...leaf }).confusion).toBeGreaterThan(0);
  });

  it('Aclimatación y Bucle aire anulan el clima en todo: velocidad, daño y ticks', () => {
    for (const ab of ['cloud-nine', 'air-lock']) {
      const quick = withAbility(mon('A', [move('golpe')], ['normal'], 40), 'chlorophyll');
      const s = duel('sun', quick, withAbility(mon('B', [move('golpe')], ['normal'], 60), ab));
      expect(turnOrder(s)[0].side, ab).toBe('enemy');
      const fire = move('llama', { type: 'fire', category: 'special', power: 120 });
      const hit = (st: BattleState) => { performAction(st, 'player', attack(0, 0), flatChart, fixed, []); return lost(st.teams.enemy[0]); };
      const withFire = duel('sun', mon('A', [fire]), withAbility(mon('B', [noop()]), ab));
      const clear = duel(null, mon('A', [fire]), withAbility(mon('B', [noop()]), ab));
      expect(hit(withFire), ab).toBe(hit(clear));
    }
  });
});

describe('movimientos que dependen del clima', () => {
  const ball = move('meteorobola', { slug: 'weather-ball', type: 'normal', category: 'special', power: 50 });
  const run = (w: Weather | null, m: ReturnType<typeof move>, defender: Combatant, rng: Rng = fixed, user: Combatant = mon('A', [m])) => {
    user.moves = [m];
    const s = duel(w, user, defender);
    const ev: BattleEvent[] = [];
    performAction(s, 'player', attack(0, 0), chart, rng, ev);
    return { s, ev, foe: s.teams.enemy[0], me: s.teams.player[0] };
  };
  const moveType = (ev: BattleEvent[]) => (ev.find((e) => e.type === 'move') as { moveType: string }).moveType;

  it('Meteorobola cambia de tipo con el clima y dobla su potencia', () => {
    const expected: [Weather | null, string][] = [[null, 'normal'], ['sun', 'fire'], ['rain', 'water'], ['sand', 'rock'], ['hail', 'ice'], ['snow', 'ice']];
    for (const [w, type] of expected) expect(moveType(run(w, ball, mon('B', [noop()])).ev), String(w)).toBe(type);
    // un usuario sin el tipo del movimiento (ni normal ni roca) no tiene bonus de tipo en ningún caso: queda la potencia doble
    const noStab = () => mon('A', [ball], ['ghost']);
    const none = run(null, ball, mon('B', [noop()]), fixed, noStab());
    const sand = run('sand', ball, mon('B', [noop()]), fixed, noStab());
    expect(lost(sand.foe)).toBeGreaterThan(lost(none.foe) * 1.7);
  });

  it('Meteorobola usa su tipo del clima también contra la defensa (y las absorciones)', () => {
    const rainBall = run('rain', ball, mon('B', [noop()], ['fire'])); // agua contra fuego: supereficaz
    const sunBall = run('sun', ball, mon('B', [noop()], ['fire'])); // fuego contra fuego: neutro
    expect(lost(rainBall.foe)).toBeGreaterThan(lost(sunBall.foe));
    const absorbed = run('rain', ball, withAbility(mon('B', [noop()]), 'water-absorb', { hp: 10 }));
    expect(absorbed.foe.hp).toBeGreaterThan(10);
    expect(types(absorbed.ev)).toContain('ability');
  });

  it('Rayo Solar solo hace todo su daño con sol o sin clima', () => {
    const beam = move('rayo solar', { slug: 'solar-beam', type: 'grass', category: 'special', power: 120 });
    const full = lost(run(null, beam, mon('B', [noop()])).foe);
    expect(lost(run('sun', beam, mon('B', [noop()])).foe)).toBeGreaterThanOrEqual(full);
    for (const w of ['rain', 'sand', 'hail', 'snow'] as const) expect(lost(run(w, beam, mon('B', [noop()])).foe), w).toBeLessThan(full * 0.65);
    const blade = move('cuchilla solar', { slug: 'solar-blade', type: 'grass', category: 'physical', power: 125 });
    expect(lost(run('rain', blade, mon('B', [noop()])).foe)).toBeLessThan(lost(run(null, blade, mon('B', [noop()])).foe) * 0.65);
  });

  it('Trueno y Vendaval: con lluvia no fallan, con sol aciertan la mitad', () => {
    for (const slug of ['thunder', 'hurricane']) {
      const m = move(slug, { slug, type: slug === 'thunder' ? 'electric' : 'flying', category: 'special', power: 110, accuracy: 70 });
      const sure: Rng = () => 0.99;
      expect(types(run('rain', m, mon('B', [noop()]), sure).ev), slug).not.toContain('miss');
      expect(types(run(null, m, mon('B', [noop()]), () => 0.8).ev), slug).toContain('miss'); // 80 ≥ 70
      expect(types(run('sun', m, mon('B', [noop()]), () => 0.6).ev), slug).toContain('miss'); // 60 ≥ 50
      expect(types(run('sun', m, mon('B', [noop()]), () => 0.4).ev), slug).not.toContain('miss');
    }
  });

  it('Ventisca no falla con granizo ni con nieve', () => {
    const m = move('ventisca', { slug: 'blizzard', type: 'ice', category: 'special', power: 110, accuracy: 70 });
    for (const w of ['hail', 'snow'] as const) expect(types(run(w, m, mon('B', [noop()]), () => 0.99).ev), w).not.toContain('miss');
    expect(types(run('rain', m, mon('B', [noop()]), () => 0.99).ev)).toContain('miss');
  });

  it('Fotosíntesis, Sol matinal y Luz lunar curan según el clima; Recogearena con arena', () => {
    const heal = (slug: string, w: Weather | null) => {
      const m = move(slug, { slug, category: 'status', power: null, effects: effects({ target: 'user', healing: 50 }) });
      const user = mon('A', [m]);
      user.hp = 1;
      return run(w, m, mon('B', [noop()]), fixed, user).me.hp - 1;
    };
    const max = mon('A', [noop()]).stats.hp;
    for (const slug of ['synthesis', 'morning-sun', 'moonlight']) {
      expect(heal(slug, null), slug).toBe(Math.floor(max / 2));
      expect(heal(slug, 'sun'), slug).toBe(Math.floor((max * 67) / 100));
      for (const w of ['rain', 'sand', 'hail', 'snow'] as const) expect(heal(slug, w), `${slug} ${w}`).toBe(Math.floor(max / 4));
    }
    expect(heal('shore-up', 'sand')).toBe(Math.floor((max * 67) / 100));
    expect(heal('shore-up', null)).toBe(Math.floor(max / 2));
    expect(heal('recover', 'rain')).toBe(Math.floor(max / 2)); // un movimiento sin relación con el clima
  });

  it('Desarrollo sube el doble con sol', () => {
    const growth = move('desarrollo', { slug: 'growth', category: 'status', power: null, effects: effects({ target: 'user', statTarget: 'user', statChanges: [{ stat: 'attack', change: 1 }, { stat: 'spAttack', change: 1 }], statChance: 100 }) });
    const normal = run(null, growth, mon('B', [noop()])).me;
    const sun = run('sun', growth, mon('B', [noop()])).me;
    expect([normal.stages.attack, normal.stages.spAttack]).toEqual([1, 1]);
    expect([sun.stages.attack, sun.stages.spAttack]).toEqual([2, 2]);
  });
});

describe('IA enemiga con climas', () => {
  it('usa un movimiento de clima si aún no es ese y no lo repite', () => {
    const mk = (w: Weather | null) => {
      const s = createBattle([mon('P', [noop()])], [mon('E', [noop(), weatherMove('rain-dance')])]);
      if (w) s.weather = { kind: w, turns: 3 };
      return chooseEnemyAction(s, 0, flatChart, () => 0.5);
    };
    expect(mk(null)).toMatchObject({ kind: 'move', moveIndex: 1 });
    expect(mk('rain')).toMatchObject({ kind: 'move', moveIndex: 0 });
    expect(mk('sun')).toMatchObject({ kind: 'move', moveIndex: 1 });
  });

  it('valora Trueno con lluvia mejor que sin ella (no falla)', () => {
    const thunder = move('trueno', { slug: 'thunder', type: 'electric', category: 'special', power: 110, accuracy: 70 });
    const solid = move('golpe', { type: 'fighting', power: 90, accuracy: 100 }); // sin bonus de tipo para igualar la comparación
    const pick = (w: Weather | null) => {
      const s = createBattle([mon('P', [noop()])], [mon('E', [solid, thunder])]);
      if (w) s.weather = { kind: w, turns: 3 };
      return chooseEnemyAction(s, 0, flatChart, () => 0.5);
    };
    expect(pick(null)).toMatchObject({ moveIndex: 0 });
    expect(pick('rain')).toMatchObject({ moveIndex: 1 });
  });
});
