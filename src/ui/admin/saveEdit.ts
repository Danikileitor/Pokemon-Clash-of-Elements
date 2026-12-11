/** Validación y comparación de lo que el administrador edita en una partida. Lógica pura (sin red). */

export type IntResult = { ok: true; value: number } | { ok: false; error: 'nan' | 'integer' | 'range' };

/** Entero dentro de [min, max] escrito en un campo de texto. */
export function parseIntIn(raw: string, min: number, max: number): IntResult {
  const text = raw.trim();
  if (text === '') return { ok: false, error: 'nan' };
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, error: 'nan' };
  if (!Number.isInteger(value)) return { ok: false, error: 'integer' };
  if (value < min || value > max) return { ok: false, error: 'range' };
  return { ok: true, value };
}

export type FlagsResult = { ok: true; value: Record<string, boolean> } | { ok: false; error: 'json' | 'shape' };

/** Las banderas de la historia: un objeto JSON cuyos valores son solo true/false. */
export function parseFlags(raw: string): FlagsResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, error: 'shape' };
  const entries = Object.entries(parsed as Record<string, unknown>);
  if (!entries.every(([k, v]) => /^[a-z0-9_]{1,64}$/.test(k) && typeof v === 'boolean')) return { ok: false, error: 'shape' };
  return { ok: true, value: Object.fromEntries(entries) as Record<string, boolean> };
}

/** Solo los campos que cambian: `{ campo: { from, to } }`. Sirve para el registro y para no escribir de más. */
export function diffFields<T extends Record<string, unknown>>(before: T, after: T): Record<string, { from: unknown; to: unknown }> {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) out[key] = { from: before[key], to: after[key] };
  }
  return out;
}

/** Los cambios de {from,to} convertidos en la parte «to» (lo que se escribe en la base de datos). */
export const changesToPatch = (diff: Record<string, { from: unknown; to: unknown }>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(diff).map(([k, v]) => [k, v.to]));

/** Búsqueda en la lista de partidas por nombre de usuario, nombre del jugador o especie del inicial. */
export function matchesSearch(haystack: (string | null | undefined)[], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return haystack.some((h) => (h ?? '').toLowerCase().includes(q));
}
