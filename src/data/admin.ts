import { supabase } from '@/lib/supabase';
import { applySettings } from '@/game/settings';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

export interface SettingRow {
  key: string;
  value: unknown;
  updated_at: string;
  updated_by: string | null;
}

/** Los ajustes del juego los lee cualquiera (también los jugadores); solo un administrador puede escribirlos. */
export async function fetchSettingRows(): Promise<SettingRow[]> {
  const { data, error } = await client().from('game_settings').select('key, value, updated_at, updated_by').limit(500);
  if (error) throw new Error(error.message);
  return data as SettingRow[];
}

/** Carga los ajustes y los aplica al juego. Si falla, el juego sigue con los valores por defecto. */
export async function loadGameSettings(): Promise<void> {
  if (!supabase) return;
  try {
    applySettings(await fetchSettingRows());
  } catch (e) {
    console.error('[Ajustes] No se pudieron cargar; se usan los valores por defecto:', e);
  }
}

/** Anota en el registro lo que hace el administrador (la base de datos pone quién y cuándo). */
export async function logAdmin(action: string, target?: { type: string; id: string }, details?: Record<string, unknown>): Promise<void> {
  const { error } = await client().from('admin_log').insert({
    action,
    target_type: target?.type ?? null,
    target_id: target?.id ?? null,
    details: details ?? null,
  });
  if (error) throw new Error(error.message);
}

/** Guarda un ajuste (y lo anota en el registro). */
export async function saveSetting(key: string, value: number, previous: number): Promise<void> {
  const { error } = await client().from('game_settings').upsert({ key, value }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
  await logAdmin('setting.update', { type: 'setting', id: key }, { from: previous, to: value });
}

/** Vuelve un ajuste a su valor por defecto (borra su fila) y lo anota en el registro. */
export async function resetSetting(key: string, previous: number): Promise<void> {
  const { error } = await client().from('game_settings').delete().eq('key', key);
  if (error) throw new Error(error.message);
  await logAdmin('setting.reset', { type: 'setting', id: key }, { from: previous });
}

export interface LogRow {
  id: number;
  admin_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

/** Últimas entradas del registro (solo las ve un administrador). */
export async function fetchAdminLog(limit = 100): Promise<LogRow[]> {
  const { data, error } = await client().from('admin_log').select('id, admin_id, action, target_type, target_id, details, created_at').order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return data as LogRow[];
}
