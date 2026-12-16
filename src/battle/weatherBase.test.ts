import { describe, expect, it } from 'vitest';
import { activeWeather, calcDamage, createBattle, endRound, enterAll, performAction, type BattleEvent, type Combatant } from './engine';
import { WEATHER_TURNS, type Weather } from './weather';
import { ZONES } from '@/world/zones';
import { attack, effects, flatChart, mon, move } from '@/test/battleHelpers';

const fixed = () => 0.5;
const withAbility = (c: Combatant, ability: string): Combatant => ({ ...c, ability, abilityName: ability });
const weatherMove = (slug: string) => move(slug, { slug, category: 'status', power: null, effects: effects({ target: 'user' }) });
const weatherEvents = (events: BattleEvent[]) => events.filter((e) => e.type === 'weather');

/** Un duelo 1 contra 1 en un lugar con clima propio. */
const duelAt = (base: Weather | null, a = mon('A', [move('golpe')]), b = mon('B', [move('golpe')])) =>
  createBattle([a], [b], { weather: base });

describe('clima base del lugar', () => {
  it('el combate empieza con el clima del lugar, y es permanente', () => {
    const state = duelAt('snow');
    expect(state.baseWeather).toBe('snow');
    expect(state.weather).toEqual({ kind: 'snow', turns: null });
    expect(activeWeather(state)).toBe('snow');
  });

  it('sin clima en el lugar sigue empezando despejado', () => {
    const state = duelAt(null);
    expect(state.baseWeather).toBeNull();
    expect(state.weather).toBeNull();
  });

  it('el clima base no se agota ni avisa cada ronda', () => {
    const state = duelAt('snow');
    const log: BattleEvent[] = [];
    for (let i = 0; i < WEATHER_TURNS * 3; i++) log.push(...endRound(state, fixed));
    expect(state.weather).toEqual({ kind: 'snow', turns: null });
    expect(weatherEvents(log)).toEqual([]);
  });

  it('el clima base sí hace efecto: la tormenta de arena hiere cada ronda', () => {
    const state = duelAt('sand');
    const before = state.teams.player[0].hp;
    const log = endRound(state, fixed);
    expect(log.some((e) => e.type === 'weatherDamage')).toBe(true);
    expect(state.teams.player[0].hp).toBeLessThan(before);
  });

  it('el clima base cambia el daño como cualquier otro', () => {
    const state = duelAt('rain');
    const water = move('chorro', { type: 'water' });
    const base = calcDamage(state.teams.player[0], state.teams.enemy[0], water, flatChart, fixed, null).damage;
    const rainy = calcDamage(state.teams.player[0], state.teams.enemy[0], water, flatChart, fixed, activeWeather(state)).damage;
    expect(rainy).toBeGreaterThan(base);
  });
});

describe('clima provocado sobre el clima base', () => {
  it('un movimiento lo sustituye durante 5 rondas y después vuelve el del lugar', () => {
    const state = duelAt('snow', mon('A', [weatherMove('rain-dance')]));
    const events: BattleEvent[] = [];
    performAction(state, 'player', attack(0, 0), flatChart, fixed, events);
    expect(state.weather).toEqual({ kind: 'rain', turns: WEATHER_TURNS });
    expect(activeWeather(state)).toBe('rain');

    const log: BattleEvent[] = [];
    for (let i = 0; i < WEATHER_TURNS; i++) log.push(...endRound(state, fixed));
    const kinds = weatherEvents(log).map((e) => (e.type === 'weather' ? e.reason : ''));
    expect(kinds).toEqual(['tick', 'tick', 'tick', 'tick', 'tick', 'end', 'restore']);
    expect(state.weather).toEqual({ kind: 'snow', turns: null });
    expect(activeWeather(state)).toBe('snow');
    // el último aviso es el regreso de la nieve
    expect(weatherEvents(log).at(-1)).toEqual({ type: 'weather', weather: 'snow', turns: null, reason: 'restore' });
  });

  it('en un lugar sin clima, al acabarse el provocado queda despejado', () => {
    const state = duelAt(null, mon('A', [weatherMove('rain-dance')]));
    performAction(state, 'player', attack(0, 0), flatChart, fixed, []);
    const log: BattleEvent[] = [];
    for (let i = 0; i < WEATHER_TURNS; i++) log.push(...endRound(state, fixed));
    expect(state.weather).toBeNull();
    expect(weatherEvents(log).some((e) => e.type === 'weather' && e.reason === 'restore')).toBe(false);
  });

  it('usar el clima del lugar cuando ya es ese falla; con otro encima lo recupera permanente', () => {
    const same = duelAt('snow', mon('A', [weatherMove('snowscape')]));
    const failed: BattleEvent[] = [];
    performAction(same, 'player', attack(0, 0), flatChart, fixed, failed);
    expect(failed.some((e) => e.type === 'failed')).toBe(true);
    expect(same.weather).toEqual({ kind: 'snow', turns: null });

    const over = duelAt('snow', mon('A', [weatherMove('snowscape')]));
    over.weather = { kind: 'rain', turns: 3 };
    performAction(over, 'player', attack(0, 0), flatChart, fixed, []);
    expect(over.weather).toEqual({ kind: 'snow', turns: null });
  });

  it('la habilidad que invoca un clima también es temporal sobre el base', () => {
    const state = createBattle([withAbility(mon('A', [move('golpe')]), 'drought')], [mon('B', [move('golpe')])], { weather: 'snow' });
    enterAll(state);
    expect(state.weather).toEqual({ kind: 'sun', turns: WEATHER_TURNS });
    for (let i = 0; i < WEATHER_TURNS; i++) endRound(state, fixed);
    expect(state.weather).toEqual({ kind: 'snow', turns: null });
  });

  it('Aviso de nieve en un lugar nevado no cambia nada', () => {
    const state = createBattle([withAbility(mon('A', [move('golpe')]), 'snow-warning')], [mon('B', [move('golpe')])], { weather: 'snow' });
    expect(weatherEvents(enterAll(state))).toEqual([]);
    expect(state.weather).toEqual({ kind: 'snow', turns: null });
  });

  it('Nubes y Bloqueo aéreo también anulan el clima base', () => {
    const state = createBattle([withAbility(mon('A', [move('golpe')]), 'cloud-nine')], [mon('B', [move('golpe')])], { weather: 'snow' });
    expect(activeWeather(state)).toBeNull();
  });
});

describe('zonas con clima', () => {
  it('cada zona tiene el clima que le toca y las demás no tienen clima', () => {
    // Se amplía al construir cada santuario (docs/world.md, §3)
    const expected: Record<string, string> = { camino: 'snow', alba: 'sun', santuario_alba: 'sun', ceniza: 'sand', caldera: 'sun', escarcha: 'hail', cumbre_escarcha: 'snow', orilla: 'rain', trueno: 'rain', cumbre_tormenta: 'rain', llanura: 'sand', santuario_rayo: 'rain' };
    for (const [id, z] of Object.entries(ZONES)) expect(z.weather, id).toBe(expected[id]);
  });
});
