/** Cálculos del panel de métricas (sin interfaz, para poder probarlos). */
import type { DailyRow, MetricDef, MetricRow, MetricUnit } from '@/data/adminMetrics';

export interface Totals {
  key: string;
  /** Suma de todos los jugadores; en las métricas de tipo máximo, el mejor valor de cualquier jugador. */
  total: number;
  /** Jugadores con un valor mayor que 0. */
  players: number;
  /** Media por jugador que tiene la métrica. */
  average: number;
  topUser: string | null;
  topValue: number;
}

export interface PlayerRow {
  userId: string;
  username: string;
  values: Record<string, number>;
  lastActive: string;
}

/** Métricas que se enseñan (se esconden las internas, como la racha actual). */
export const visibleDefs = (defs: MetricDef[]) => defs.filter((d) => !d.hidden);

export function buildPlayers(rows: MetricRow[], names: Map<string, string>): PlayerRow[] {
  const by = new Map<string, PlayerRow>();
  for (const r of rows) {
    let p = by.get(r.user_id);
    if (!p) {
      p = { userId: r.user_id, username: names.get(r.user_id) ?? '—', values: {}, lastActive: r.updated_at };
      by.set(r.user_id, p);
    }
    p.values[r.metric] = r.value;
    if (r.updated_at > p.lastActive) p.lastActive = r.updated_at;
  }
  return [...by.values()];
}

export function computeTotals(defs: MetricDef[], players: PlayerRow[]): Totals[] {
  return defs.map((d) => {
    let total = 0;
    let n = 0;
    let sum = 0;
    let topUser: string | null = null;
    let topValue = 0;
    for (const p of players) {
      const v = p.values[d.key] ?? 0;
      if (v <= 0) continue;
      n += 1;
      sum += v;
      if (v > topValue) {
        topValue = v;
        topUser = p.username;
      }
    }
    total = d.kind === 'max' ? topValue : sum;
    return { key: d.key, total, players: n, average: n > 0 ? sum / n : 0, topUser, topValue };
  });
}

/** Jugadores con alguna métrica anotada en los últimos `days` días. */
export const activePlayers = (players: PlayerRow[], now: number, days = 7) =>
  players.filter((p) => Date.parse(p.lastActive) >= now - days * 86_400_000).length;

export type SortKey = 'username' | 'lastActive' | string;

/** Filtra por nombre de usuario y ordena por una columna (por defecto, de mayor a menor). */
export function filterSort(players: PlayerRow[], query: string, key: SortKey, dir: 'asc' | 'desc'): PlayerRow[] {
  const q = query.trim().toLowerCase();
  const list = q ? players.filter((p) => p.username.toLowerCase().includes(q)) : [...players];
  const val = (p: PlayerRow): number | string => (key === 'username' ? p.username.toLowerCase() : key === 'lastActive' ? p.lastActive : p.values[key] ?? 0);
  const sign = dir === 'asc' ? 1 : -1;
  return list.sort((a, b) => {
    const x = val(a);
    const y = val(b);
    return (x < y ? -1 : x > y ? 1 : a.username.localeCompare(b.username)) * sign;
  });
}

export const paginate = <T,>(items: T[], page: number, size: number): T[] => items.slice(page * size, page * size + size);
export const pageCount = (n: number, size: number) => Math.max(1, Math.ceil(n / size));

/** Segundos como «3 h 12 min», «12 min» o «45 s»; el resto, con separador de miles. */
export function formatValue(value: number, unit: MetricUnit, locale = 'es'): string {
  if (unit === 'seconds') {
    const s = Math.round(value);
    if (s < 60) return `${s} s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    return `${h.toLocaleString(locale)} h ${m % 60} min`;
  }
  return Math.round(value).toLocaleString(locale);
}

/** Total global de una métrica por día de los últimos `days` días (con ceros donde no hay datos). Los días son fechas UTC. */
export function dailySeries(rows: DailyRow[], metric: string, days: number, now: number): { day: string; total: number }[] {
  const byDay = new Map<string, number>();
  for (const r of rows) if (r.metric === metric) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.total);
  const out: { day: string; total: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
    out.push({ day, total: byDay.get(day) ?? 0 });
  }
  return out;
}

export interface RankEntry {
  /** Puesto con empates: dos jugadores con el mismo valor comparten puesto y el siguiente salta (1, 2, 2, 4). */
  rank: number;
  userId: string;
  username: string;
  value: number;
}

/** Ranking de jugadores en una métrica, de mayor a menor. Quien no tiene la métrica (valor 0) no sale. */
export function ranking(players: PlayerRow[], metric: string): RankEntry[] {
  const list = players
    .map((p) => ({ userId: p.userId, username: p.username, value: p.values[metric] ?? 0 }))
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value || a.username.localeCompare(b.username));
  let rank = 0;
  return list.map((e, i) => {
    if (i === 0 || e.value !== list[i - 1].value) rank = i + 1;
    return { rank, ...e };
  });
}

export interface PlayerPosition {
  key: string;
  value: number;
  /** Puesto en el ranking de esa métrica; null si el jugador no la tiene. */
  rank: number | null;
  /** Jugadores que tienen la métrica. */
  of: number;
}

/** Valor y puesto de un jugador en cada métrica. */
export function playerPositions(players: PlayerRow[], defs: MetricDef[], userId: string): PlayerPosition[] {
  return defs.map((d) => {
    const r = ranking(players, d.key);
    const mine = r.find((e) => e.userId === userId);
    return { key: d.key, value: mine?.value ?? 0, rank: mine?.rank ?? null, of: r.length };
  });
}
