import { describe, expect, it } from 'vitest';
import { activeWeather, calcDamage, createBattle, endRound, performAction, setWeather, type BattleEvent, type Combatant } from './engine';
import { WEATHER_TURNS, type Weather } from './weather';
import { attack, effects, flatChart, mon, move } from '@/test/battleHelpers';

const fixed = () => 0.5;
const withAbility = (c: Combatant, ability: string): Combatant => ({ ...c, ability, abilityName: ability });
const weatherMove = (slug: string) => move(slug, { slug, category: 'status', power: null, effects: effects({ target: 'user' }) });
const types = (events: BattleEvent[]) => events.map((e) => e.type);

/** Un duelo 1 contra 1 con un clima ya puesto. */
const duelIn = (weather: Weather | null, a = mon('A', [move('golpe')]), b = mon('B', [move('golpe')])) => {
  const state = createBattle([a], [b]);
  if (weather) state.weather = { kind: weather, turns: WEATHER_TURNS };
  return state;
};
const dmg = (a: Combatant, d: Combatant, m = move('golpe'), w: Weather | null = null) => calcDamage(a, d, m, flatChart, fixed, w).damage;

describe('climas: cambiar el clima', () => {
  it('un combate empieza despejado', () => {
    expect(createBattle([mon('A', [move('x')])], [mon('B', [move('x')])]).weather).toBeNull();
  });

  it('los movimientos de clima lo ponen durante 5 rondas, sin pedir rival', () => {
    const cases: [string, Weather][] = [['sunny-day', 'sun'], ['rain-dance', 'rain'], ['sandstorm', 'sand'], ['hail', 'hail'], ['snowscape', 'snow']];
    for (const [slug, kind] of cases) {
      const state = duelIn(null, mon('A', [weatherMove(slug)]));
      const events: BattleEvent[] = [];
      performAction(state, 'player', attack(0, 0), flatChart, fixed, events);
      expect(state.weather).toEqual({ kind, turns: WEATHER_TURNS });
      expect(events.find((e) => e.type === 'weather')).toEqual({ type: 'weather', weather: kind, turns: WEATHER_TURNS, reason: 'start' });
      expect(types(events)).not.toContain('damage');
    }
  });

  it('repetir el mismo clima falla, y otro lo sustituye', () => {
    const state = duelIn('rain', mon('A', [weatherMove('rain-dance')]));
    const again: BattleEvent[] = [];
    performAction(state, 'player', attack(0, 0), flatChart, fixed, again);
    expect(types(again)).toContain('failed');
    expect(state.weather?.kind).toBe('rain');
    const sun = duelIn('rain', mon('A', [weatherMove('sunny-day')]));
    performAction(sun, 'player', attack(0, 0), flatChart, fixed, []);
    expect(sun.weather?.kind).toBe('sun');
  });

  it('un movimiento sin identificador de clima no lo cambia', () => {
    const state = duelIn(null, mon('A', [move('golpe')]));
    performAction(state, 'player', attack(0, 0), flatChart, fixed, []);
    expect(state.weather).toBeNull();
    expect(setWeather(state, 'sun', [])).toBe(true);
    expect(setWeather(state, 'sun', [])).toBe(false);
  });
});

describe('climas: duración y fin de ronda', () => {
  it('cada ronda avisa, gasta una y a la quinta termina', () => {
    const state = duelIn('sun');
    const log: BattleEvent[] = [];
    for (let i = 0; i < WEATHER_TURNS; i++) log.push(...endRound(state, fixed));
    const ws = log.filter((e) => e.type === 'weather');
    expect(ws.filter((e) => e.type === 'weather' && e.reason === 'tick')).toHaveLength(WEATHER_TURNS);
    expect(ws[ws.length - 1]).toEqual({ type: 'weather', weather: null, turns: 0, reason: 'end' });
    expect(state.weather).toBeNull();
    // sin clima ya no hay avisos
    expect(types(endRound(state, fixed))).not.toContain('weather');
  });

  it('el aviso lleva las rondas que quedan', () => {
    const state = duelIn('rain');
    const first = endRound(state, fixed).find((e) => e.type === 'weather');
    expect(first).toMatchObject({ reason: 'tick', turns: WEATHER_TURNS });
    expect(state.weather?.turns).toBe(WEATHER_TURNS - 1);
  });

  it('el clima sobrevive a un cambio de Pokémon', () => {
    const team = [mon('A', [move('x')]), mon('R1', [move('x')]), mon('R2', [move('x')]), mon('R3', [move('x')]), mon('R4', [move('x')])];
    const state = createBattle(team, [mon('B', [move('x')])]);
    state.weather = { kind: 'sand', turns: 3 };
    performAction(state, 'player', { kind: 'switch', slot: 0, with: 4 }, flatChart, fixed, []);
    expect(state.weather).toEqual({ kind: 'sand', turns: 3 });
  });
});

describe('climas: daño y defensa', () => {
  it('el sol potencia el fuego y debilita el agua; la lluvia al revés', () => {
    const fire = move('llama', { type: 'fire', category: 'special' });
    const water = move('chorro', { type: 'water', category: 'special' });
    const a = mon('A', [fire]);
    const d = mon('B', [fire]);
    expect(dmg(a, d, fire, 'sun')).toBeGreaterThan(dmg(a, d, fire, null));
    expect(dmg(a, d, water, 'sun')).toBeLessThan(dmg(a, d, water, null));
    expect(dmg(a, d, water, 'rain')).toBeGreaterThan(dmg(a, d, water, null));
    expect(dmg(a, d, fire, 'rain')).toBeLessThan(dmg(a, d, fire, null));
    // el resto de climas no toca fuego ni agua
    for (const w of ['sand', 'hail', 'snow'] as const) expect(dmg(a, d, fire, w)).toBe(dmg(a, d, fire, null));
  });

  it('en el combate el daño usa el clima del campo', () => {
    const fire = move('llama', { type: 'fire', category: 'special', power: 120 });
    const hit = (w: Weather | null) => {
      const state = duelIn(w, mon('A', [fire]));
      performAction(state, 'player', attack(0, 0), flatChart, fixed, []);
      return state.teams.enemy[0].stats.hp - state.teams.enemy[0].hp;
    };
    expect(hit('sun')).toBeGreaterThan(hit(null));
    expect(hit('rain')).toBeLessThan(hit(null));
  });

  it('la arena sube la Def. esp. de los de roca y la nieve la Defensa de los de hielo', () => {
    const special = move('onda', { category: 'special', power: 150 });
    const physical = move('golpe', { power: 150 });
    const a = mon('A', [special]);
    expect(dmg(a, mon('R', [special], ['rock']), special, 'sand')).toBeLessThan(dmg(a, mon('R', [special], ['rock']), special, null));
    expect(dmg(a, mon('R', [special], ['rock']), physical, 'sand')).toBe(dmg(a, mon('R', [special], ['rock']), physical, null));
    expect(dmg(a, mon('I', [special], ['ice']), physical, 'snow')).toBeLessThan(dmg(a, mon('I', [special], ['ice']), physical, null));
    expect(dmg(a, mon('I', [special], ['ice']), special, 'snow')).toBe(dmg(a, mon('I', [special], ['ice']), special, null));
    // el granizo no da esa defensa
    expect(dmg(a, mon('I', [special], ['ice']), physical, 'hail')).toBe(dmg(a, mon('I', [special], ['ice']), physical, null));
  });
});

describe('climas: daño de fin de ronda', () => {
  const hpLost = (weather: Weather, c: Combatant) => {
    const state = createBattle([c], [mon('B', [move('x')], ['rock', 'ground'])]);
    state.weather = { kind: weather, turns: 5 };
    const events = endRound(state, fixed);
    return { lost: c.stats.hp - state.teams.player[0].hp, events };
  };

  it('la tormenta de arena hiere un dieciseisavo, salvo a roca, tierra y acero', () => {
    const normal = mon('A', [move('x')]);
    const r = hpLost('sand', normal);
    expect(r.lost).toBe(Math.floor(normal.stats.hp / 16));
    expect(r.events.find((e) => e.type === 'weatherDamage')).toMatchObject({ weather: 'sand', side: 'player' });
    for (const t of ['rock', 'ground', 'steel']) expect(hpLost('sand', mon('A', [move('x')], [t])).lost, t).toBe(0);
  });

  it('el granizo hiere salvo a los de hielo, y la nieve, el sol y la lluvia no hieren', () => {
    expect(hpLost('hail', mon('A', [move('x')])).lost).toBeGreaterThan(0);
    expect(hpLost('hail', mon('A', [move('x')], ['ice'])).lost).toBe(0);
    for (const w of ['snow', 'sun', 'rain'] as const) expect(hpLost(w, mon('A', [move('x')])).lost, w).toBe(0);
  });

  it('el daño del clima puede debilitar y acabar el combate', () => {
    const weak = mon('A', [move('x')]);
    weak.hp = 1;
    const state = createBattle([weak], [mon('B', [move('x')], ['rock'])]);
    state.weather = { kind: 'sand', turns: 5 };
    const events = endRound(state, fixed);
    expect(types(events)).toEqual(expect.arrayContaining(['weatherDamage', 'faint', 'end']));
    expect(state.winner).toBe('enemy');
  });
});

describe('climas: Aclimatación y Bucle aire', () => {
  it('anulan el clima mientras estén en combate, sin cambiar el del campo', () => {
    for (const ab of ['cloud-nine', 'air-lock']) {
      const state = duelIn('sun', mon('A', [move('x')]), withAbility(mon('B', [move('x')]), ab));
      expect(state.weather?.kind).toBe('sun');
      expect(activeWeather(state)).toBeNull();
      expect(types(endRound(state, fixed))).not.toContain('weather');
    }
    expect(activeWeather(duelIn('sun'))).toBe('sun');
    expect(activeWeather(duelIn(null))).toBeNull();
  });

  it('con un clima anulado el daño de arena no se aplica', () => {
    const state = duelIn('sand', mon('A', [move('x')]), withAbility(mon('B', [move('x')]), 'cloud-nine'));
    expect(types(endRound(state, fixed))).not.toContain('weatherDamage');
  });

  it('si el que lo anula está en la reserva, el clima se nota', () => {
    const team = [mon('A', [move('x')]), mon('R1', [move('x')]), mon('R2', [move('x')]), mon('R3', [move('x')]), withAbility(mon('R4', [move('x')]), 'cloud-nine')];
    const state = createBattle(team, [mon('B', [move('x')])]);
    state.weather = { kind: 'rain', turns: 5 };
    expect(activeWeather(state)).toBe('rain');
  });
});
