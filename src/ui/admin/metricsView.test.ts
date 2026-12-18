import { describe, expect, it } from 'vitest';
import type { DailyRow, MetricDef, MetricRow } from '@/data/adminMetrics';
import {
  activePlayers, buildPlayers, computeTotals, dailySeries, filterSort, formatValue, pageCount, paginate, playerPositions, ranking, visibleDefs,
} from './metricsView';

const def = (key: string, over: Partial<MetricDef> = {}): MetricDef => ({
  key, category: 'combate', name_es: key, name_en: key, unit: 'count', kind: 'sum', hidden: false, sort_order: 0, ...over,
});
const defs = [def('battles_won'), def('best_streak', { kind: 'max' }), def('play_seconds', { unit: 'seconds' }), def('streak_now', { hidden: true })];
const row = (user: string, metric: string, value: number, updated = '2026-12-10T10:00:00Z'): MetricRow => ({ user_id: user, metric, value, updated_at: updated });
const names = new Map([['a', 'Ana'], ['b', 'Beto'], ['c', 'Carla']]);
const rows = [
  row('a', 'battles_won', 10), row('a', 'best_streak', 4), row('a', 'play_seconds', 3725),
  row('b', 'battles_won', 30), row('b', 'best_streak', 9, '2026-12-17T10:00:00Z'),
  row('c', 'battles_won', 0),
];
const players = buildPlayers(rows, names);

describe('métricas · cálculos del panel', () => {
  it('agrupa las filas por jugador y recuerda su última actividad', () => {
    expect(players).toHaveLength(3);
    expect(players.find((p) => p.userId === 'b')).toMatchObject({ username: 'Beto', lastActive: '2026-12-17T10:00:00Z' });
    expect(buildPlayers([row('z', 'battles_won', 1)], names)[0].username).toBe('—');
  });

  it('las métricas internas no se enseñan', () => {
    expect(visibleDefs(defs).map((d) => d.key)).toEqual(['battles_won', 'best_streak', 'play_seconds']);
  });

  it('suma las de tipo suma y toma el mejor valor en las de tipo máximo', () => {
    const t = Object.fromEntries(computeTotals(visibleDefs(defs), players).map((x) => [x.key, x]));
    expect(t.battles_won).toMatchObject({ total: 40, players: 2, average: 20, topUser: 'Beto', topValue: 30 });
    expect(t.best_streak).toMatchObject({ total: 9, players: 2, topUser: 'Beto' });
    expect(t.play_seconds).toMatchObject({ total: 3725, players: 1, topUser: 'Ana' });
  });

  it('una métrica sin datos sale a cero y sin líder', () => {
    const t = computeTotals([def('chests_opened')], players)[0];
    expect(t).toMatchObject({ total: 0, players: 0, average: 0, topUser: null });
  });

  it('cuenta los jugadores activos en los últimos días', () => {
    const now = Date.parse('2026-12-18T00:00:00Z');
    expect(activePlayers(players, now, 7)).toBe(1);
    expect(activePlayers(players, now, 30)).toBe(3);
  });

  it('busca por nombre sin distinguir mayúsculas', () => {
    expect(filterSort(players, 'BET', 'username', 'asc').map((p) => p.username)).toEqual(['Beto']);
    expect(filterSort(players, '  ', 'username', 'asc')).toHaveLength(3);
  });

  it('ordena por cualquier columna en los dos sentidos', () => {
    expect(filterSort(players, '', 'battles_won', 'desc').map((p) => p.username)).toEqual(['Beto', 'Ana', 'Carla']);
    expect(filterSort(players, '', 'battles_won', 'asc').map((p) => p.username)).toEqual(['Carla', 'Ana', 'Beto']);
    expect(filterSort(players, '', 'username', 'asc').map((p) => p.username)).toEqual(['Ana', 'Beto', 'Carla']);
    expect(filterSort(players, '', 'lastActive', 'desc')[0].username).toBe('Beto');
  });

  it('no altera la lista original al ordenar', () => {
    const copy = players.map((p) => p.username);
    filterSort(players, '', 'username', 'desc');
    expect(players.map((p) => p.username)).toEqual(copy);
  });

  it('pagina', () => {
    const items = Array.from({ length: 53 }, (_, i) => i);
    expect(pageCount(53, 25)).toBe(3);
    expect(pageCount(0, 25)).toBe(1);
    expect(paginate(items, 2, 25)).toHaveLength(3);
    expect(paginate(items, 0, 25)[24]).toBe(24);
  });

  it('da formato a los tiempos y a los números', () => {
    expect(formatValue(45, 'seconds')).toBe('45 s');
    expect(formatValue(600, 'seconds')).toBe('10 min');
    expect(formatValue(3725, 'seconds')).toBe('1 h 2 min');
    expect(formatValue(1234567, 'count', 'en')).toBe('1,234,567');
  });

  it('la evolución diaria rellena con ceros los días sin datos', () => {
    const now = Date.parse('2026-12-18T12:00:00Z');
    const daily: DailyRow[] = [
      { day: '2026-12-18', metric: 'battles_won', total: 7 },
      { day: '2026-12-16', metric: 'battles_won', total: 3 },
      { day: '2026-12-16', metric: 'heals', total: 99 },
    ];
    const s = dailySeries(daily, 'battles_won', 4, now);
    expect(s.map((x) => x.day)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
    expect(s.map((x) => x.total)).toEqual([0, 3, 0, 7]);
  });

  it('el ranking va de mayor a menor y deja fuera a quien no tiene la métrica', () => {
    const r = ranking(players, 'battles_won');
    expect(r.map((e) => [e.rank, e.username, e.value])).toEqual([[1, 'Beto', 30], [2, 'Ana', 10]]);
    expect(ranking(players, 'chests_opened')).toEqual([]);
  });

  it('los empates comparten puesto y el siguiente salta', () => {
    const tied = buildPlayers(
      [row('a', 'battles_won', 20), row('b', 'battles_won', 20), row('c', 'battles_won', 20), row('d', 'battles_won', 5), row('e', 'battles_won', 50)],
      new Map([['a', 'Ana'], ['b', 'Beto'], ['c', 'Carla'], ['d', 'Dani'], ['e', 'Eva']]),
    );
    expect(ranking(tied, 'battles_won').map((e) => [e.rank, e.username])).toEqual([[1, 'Eva'], [2, 'Ana'], [2, 'Beto'], [2, 'Carla'], [5, 'Dani']]);
  });

  it('la posición de un jugador en cada métrica', () => {
    const pos = Object.fromEntries(playerPositions(players, visibleDefs(defs), 'a').map((x) => [x.key, x]));
    expect(pos.battles_won).toEqual({ key: 'battles_won', value: 10, rank: 2, of: 2 });
    expect(pos.best_streak).toMatchObject({ rank: 2, of: 2 });
    expect(pos.play_seconds).toMatchObject({ rank: 1, of: 1 });
    const carla = Object.fromEntries(playerPositions(players, visibleDefs(defs), 'c').map((x) => [x.key, x]));
    expect(carla.battles_won).toEqual({ key: 'battles_won', value: 0, rank: null, of: 2 });
  });
});
