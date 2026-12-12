/**
 * Tienda y taller en el servidor: Supabase aplica los precios (con los ajustes del panel de admin) y cambia el dinero
 * y la mochila en una sola operación. Las respuestas traen el dinero final y las cantidades nuevas de lo que cambió.
 */
import { supabase } from '@/lib/supabase';

export interface ShopResult {
  money: number;
  /** Cantidad nueva de cada objeto que ha cambiado. */
  items: Record<string, number>;
}

async function call(fn: string, args: Record<string, unknown>): Promise<ShopResult> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  const d = data as ShopResult | null;
  if (!d || typeof d.money !== 'number' || typeof d.items !== 'object') throw new Error('Respuesta de la tienda no válida.');
  return d;
}

export const shopBuy = (saveId: string, itemId: string, qty = 1) => call('shop_buy', { p_save: saveId, p_item: itemId, p_qty: qty });
export const shopSell = (saveId: string, itemId: string, qty = 1) => call('shop_sell', { p_save: saveId, p_item: itemId, p_qty: qty });
export const shopCraft = (saveId: string, recipeId: string) => call('shop_craft', { p_save: saveId, p_recipe: recipeId });
