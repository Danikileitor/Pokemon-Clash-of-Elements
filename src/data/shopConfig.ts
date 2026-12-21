import { supabase } from '@/lib/supabase';
import { applyShopConfig } from '@/battle/shop';
import { logAdmin } from '@/data/admin';

function client() {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

export interface ShopConfig {
  prices: Record<string, number>;
  stock: Record<string, string[]>;
}

/** Lee de la base de datos los precios base y el surtido de cada tienda (los puede leer cualquiera). */
export async function fetchShopConfig(): Promise<ShopConfig> {
  const [items, stock] = await Promise.all([
    client().from('shop_items').select('item_id, base_price').limit(200),
    client().from('shop_stock').select('zone_id, item_id').limit(500),
  ]);
  if (items.error) throw new Error(items.error.message);
  if (stock.error) throw new Error(stock.error.message);
  const prices: Record<string, number> = {};
  for (const r of items.data as { item_id: string; base_price: number }[]) prices[r.item_id] = r.base_price;
  const byZone: Record<string, string[]> = {};
  for (const r of stock.data as { zone_id: string; item_id: string }[]) (byZone[r.zone_id] ??= []).push(r.item_id);
  return { prices, stock: byZone };
}

/** Carga la tienda al entrar al juego. Si falla, el juego sigue con los precios y el surtido de siempre. */
export async function loadShopConfig(): Promise<void> {
  if (!supabase) return;
  try {
    applyShopConfig(await fetchShopConfig());
  } catch (e) {
    console.error('[Tienda] No se pudo cargar; se usan los precios y el surtido de siempre:', e);
  }
}

/** Cambia el precio base de un objeto (y lo anota en el registro). */
export async function saveShopPrice(itemId: string, price: number, previous: number): Promise<void> {
  const { data, error } = await client().from('shop_items').update({ base_price: price }).eq('item_id', itemId).select('item_id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('No se pudo cambiar el precio.');
  await logAdmin('shop.price', { type: 'shop_item', id: itemId }, { from: previous, to: price });
}

/** Añade o quita un objeto del surtido de una tienda (y lo anota en el registro). */
export async function setShopStock(zoneId: string, itemId: string, on: boolean): Promise<void> {
  if (on) {
    const { error } = await client().from('shop_stock').insert({ zone_id: zoneId, item_id: itemId });
    if (error && error.code !== '23505') throw new Error(error.message);
  } else {
    const { error } = await client().from('shop_stock').delete().eq('zone_id', zoneId).eq('item_id', itemId);
    if (error) throw new Error(error.message);
  }
  await logAdmin(on ? 'shop.stock.add' : 'shop.stock.remove', { type: 'shop', id: zoneId }, { item: itemId });
}
