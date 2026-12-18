/** Lectura de las métricas de jugadores para el panel de administración (solo con el cliente del panel, que manda la cabecera de admin). */
import { adminDb } from '@/lib/supabase';

function client() {
  if (!adminDb) throw new Error('Supabase no está configurado.');
  return adminDb;
}

export type MetricUnit = 'count' | 'seconds' | 'shards' | 'exp';

export interface MetricDef {
  key: string;
  category: string;
  name_es: string;
  name_en: string;
  unit: MetricUnit;
  kind: 'sum' | 'max';
  hidden: boolean;
  sort_order: number;
}

export interface MetricRow {
  user_id: string;
  metric: string;
  value: number;
  updated_at: string;
}

export interface DailyRow {
  day: string;
  metric: string;
  total: number;
}

const PAGE = 1000;
/** Tope de seguridad: con 30 métricas por jugador son unos 1600 jugadores. */
export const MAX_ROWS = 50_000;

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** Lee todas las páginas de una consulta (PostgREST devuelve como mucho 1000 filas por llamada). */
async function pageAll<T>(build: (from: number, to: number) => Page<T>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

export async function fetchMetricDefs(): Promise<MetricDef[]> {
  const { data, error } = await client().from('metric_defs').select('*').order('sort_order');
  if (error) throw new Error(error.message);
  return data as MetricDef[];
}

export const fetchPlayerMetrics = () =>
  pageAll<MetricRow>((from, to) =>
    client().from('player_metrics').select('user_id, metric, value, updated_at').order('user_id').order('metric').range(from, to),
  );

/** Total global por día de los últimos `days` días. */
export async function fetchDaily(days = 30): Promise<DailyRow[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  return pageAll<DailyRow>((from, to) => client().from('metric_daily').select('day, metric, total').gte('day', since).order('day').range(from, to));
}

/** Nombres de usuario de las cuentas con métricas, por lotes para no pasarse del largo de la dirección. */
export async function fetchUsernames(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 80) {
    const { data, error } = await client().from('profiles').select('id, username').in('id', ids.slice(i, i + 80));
    if (error) throw new Error(error.message);
    for (const p of data ?? []) out.set(p.id as string, (p.username as string | null) ?? '—');
  }
  return out;
}
