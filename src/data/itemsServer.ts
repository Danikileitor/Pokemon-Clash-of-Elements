/**
 * Objetos, curandera y evolución en el servidor: Supabase valida y aplica cada operación (qué hace cada objeto,
 * quién puede evolucionar y cuándo) y descuenta de la mochila en la misma transacción.
 */
import { supabase } from '@/lib/supabase';
import type { Ailment } from '@/battle/engine';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export interface UseItemResult {
  hp: number;
  status: Ailment | null;
  /** Cuántos quedan de ese objeto. */
  quantity: number;
}

/** Usa una poción, antídoto, cura total o revivir sobre un miembro del equipo. */
export const useItemOn = (memberId: string, itemId: string) => rpc<UseItemResult>('use_item', { p_member: memberId, p_item: itemId });

/** Equipa un objeto (o quita el actual con null); devuelve las cantidades nuevas de lo que cambia en la mochila. */
export async function equipItem(memberId: string, itemId: string | null): Promise<{ heldItem: string | null; items: Record<string, number> }> {
  const d = await rpc<{ held_item: string | null; items: Record<string, number> }>('equip_item', { p_member: memberId, p_item: itemId });
  return { heldItem: d.held_item, items: d.items };
}

/** Evoluciona a un miembro (por nivel o amistad, o gastando una piedra / el Cable Enlace). Devuelve sus PS nuevos. */
export async function evolveOnServer(memberId: string, toSpeciesId: number, itemId?: string): Promise<{ speciesId: number; hp: number; items: Record<string, number> }> {
  const d = await rpc<{ species_id: number; hp: number; items: Record<string, number> }>('evolve_member', {
    p_member: memberId, p_to: toSpeciesId, p_item: itemId ?? null,
  });
  return { speciesId: d.species_id, hp: d.hp, items: d.items };
}

/** La curandera: cura a todo el equipo. Devuelve cuántos necesitaban cuidados. */
export const healPartyOnServer = (saveId: string) => rpc<number>('heal_party', { p_save: saveId });

/** Da el kit inicial a una partida que aún no tiene mochila. */
export async function ensureBag(saveId: string): Promise<void> {
  await rpc<null>('ensure_bag', { p_save: saveId });
}
