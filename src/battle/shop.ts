/**
 * Economía del juego: precios, tienda y fabricación. Todo es lógica pura sobre la mochila (`Bag`) y las esquirlas
 * (la moneda); la pantalla de la tienda y el guardado en Supabase viven en otro sitio.
 */
import { getSetting } from '@/game/settings';

export type Bag = Record<string, number>;

/** Precio base de compra de los objetos a la venta (los de siempre; un administrador puede cambiarlos). */
export const DEFAULT_BUY_PRICES: Readonly<Record<string, number>> = {
  potion: 30,
  'super-potion': 80,
  antidote: 25,
  'full-heal': 60,
  revive: 200,
  'oran-berry': 90,
  leftovers: 500,
  // Objetos de evolución
  'fire-stone': 400,
  'water-stone': 400,
  'thunder-stone': 400,
  'leaf-stone': 400,
  'moon-stone': 400,
  'sun-stone': 400,
  'shiny-stone': 400,
  'dusk-stone': 400,
  'dawn-stone': 400,
  'ice-stone': 400,
  'link-cable': 600,
};

/** Precios en uso: los de siempre salvo los que un administrador haya cambiado (`applyShopConfig`). */
export const BUY_PRICES: Record<string, number> = { ...DEFAULT_BUY_PRICES };

/**
 * Surtido de cada tienda de Garra, por zona (el de siempre; un administrador puede cambiarlo). Cada una vende solo lo suyo y la del Trueno es la más surtida. El servidor
 * lo comprueba con la zona de la partida (`shop_stock`); una prueba vigila que ambos coincidan.
 */
export const DEFAULT_SHOP_STOCK: Readonly<Record<string, readonly string[]>> = {
  meadow: ['potion', 'antidote', 'oran-berry'],
  vigias: ['potion', 'super-potion', 'antidote', 'full-heal', 'oran-berry'],
  alba: ['super-potion', 'full-heal', 'revive', 'fire-stone', 'sun-stone'],
  escarcha: ['super-potion', 'full-heal', 'revive', 'ice-stone', 'water-stone', 'moon-stone', 'dawn-stone'],
  trueno: ['super-potion', 'full-heal', 'revive', 'oran-berry', 'leftovers', 'thunder-stone', 'leaf-stone', 'shiny-stone', 'dusk-stone', 'link-cable'],
};

/** Surtido en uso: el de siempre salvo lo que un administrador haya cambiado (`applyShopConfig`). */
export const SHOP_STOCK: Record<string, string[]> = Object.fromEntries(Object.entries(DEFAULT_SHOP_STOCK).map(([z, ids]) => [z, [...ids]]));

/** Nombre de cada tienda (la zona donde está Garra), para el panel de administrador. */
export const SHOP_NAMES: Readonly<Record<string, { es: string; en: string }>> = {
  meadow: { es: 'Prado Albor', en: 'Dawn Meadow' },
  vigias: { es: 'Paso de los Vigías', en: 'Watchers’ Pass' },
  alba: { es: 'Risco del Alba', en: 'Dawn Cliff' },
  escarcha: { es: 'Senda de Escarcha', en: 'Frost Trail' },
  trueno: { es: 'Senda del Trueno', en: 'Thunder Trail' },
};

/** Lo que vende la tienda de una zona (vacío si no hay). */
export const stockFor = (zoneId: string): string[] => SHOP_STOCK[zoneId] ?? [];

/**
 * Aplica lo que hay en la base de datos (precios y surtido). Solo se toman objetos con precio conocido y tiendas que
 * existen; lo que no llegue se queda como estaba. Si la carga falla, el juego sigue con lo de siempre.
 */
export function applyShopConfig(config: { prices?: Record<string, number>; stock?: Record<string, string[]> }): void {
  if (config.prices) {
    for (const [id, price] of Object.entries(config.prices)) {
      if (id in DEFAULT_BUY_PRICES && Number.isFinite(price) && price >= 1) BUY_PRICES[id] = Math.round(price);
    }
  }
  if (config.stock) {
    for (const zone of Object.keys(DEFAULT_SHOP_STOCK)) {
      const ids = config.stock[zone] ?? [];
      SHOP_STOCK[zone] = [...new Set(ids)].filter((id) => id in DEFAULT_BUY_PRICES).sort((a, b) => order(a) - order(b));
    }
  }
}

/** Vuelve a los precios y el surtido de siempre (para las pruebas). */
export function resetShopConfig(): void {
  for (const id of Object.keys(BUY_PRICES)) BUY_PRICES[id] = DEFAULT_BUY_PRICES[id]!;
  for (const zone of Object.keys(DEFAULT_SHOP_STOCK)) SHOP_STOCK[zone] = [...DEFAULT_SHOP_STOCK[zone]!];
}

const ITEM_ORDER = Object.keys(DEFAULT_BUY_PRICES);
const order = (id: string) => ITEM_ORDER.indexOf(id);

/** Lo que paga el mercader por cada material. */
export const MATERIAL_SELL_PRICE = 8; // valor por defecto
/** Los objetos se venden a la mitad de lo que cuestan. */
export const SELL_RATIO = 0.5; // valor por defecto

/** Esquirlas que se ganan por cada nivel del rival derrotado. */
export const MONEY_PER_ENEMY_LEVEL = 6; // valor por defecto: el real viene de los ajustes
export const moneyForDefeated = (enemyLevels: number[]) => enemyLevels.reduce((sum, l) => sum + l * getSetting('money.per_enemy_level'), 0);

/** Precio de compra con el multiplicador de los ajustes (null = no está a la venta). */
export function buyPrice(itemId: string): number | null {
  const base = BUY_PRICES[itemId];
  return base === undefined ? null : Math.max(1, Math.round(base * getSetting('shop.buy_multiplier')));
}

/** Lo que paga el mercader por un objeto (null = no lo compra). */
export function sellPrice(itemId: string): number | null {
  if (itemId.startsWith('mat-')) return getSetting('shop.material_price');
  const buy = BUY_PRICES[itemId];
  return buy === undefined ? null : Math.max(1, Math.floor(buy * getSetting('shop.sell_ratio')));
}

/** Recetas del taller: materiales → objeto. */
export interface Recipe {
  id: string;
  output: string;
  qty: number;
  inputs: Record<string, number>;
}

export const RECIPES: Recipe[] = [
  { id: 'potion', output: 'potion', qty: 2, inputs: { 'mat-grass': 1, 'mat-normal': 1 } },
  { id: 'super-potion', output: 'super-potion', qty: 1, inputs: { 'mat-grass': 2, 'mat-water': 1 } },
  { id: 'antidote', output: 'antidote', qty: 2, inputs: { 'mat-poison': 1 } },
  { id: 'full-heal', output: 'full-heal', qty: 1, inputs: { 'mat-psychic': 1, 'mat-fairy': 1 } },
  { id: 'revive', output: 'revive', qty: 1, inputs: { 'mat-fire': 2, 'mat-ghost': 1 } },
  { id: 'oran-berry', output: 'oran-berry', qty: 1, inputs: { 'mat-grass': 2 } },
  { id: 'leftovers', output: 'leftovers', qty: 1, inputs: { 'mat-normal': 3, 'mat-ground': 2 } },
];

export interface Wallet {
  bag: Bag;
  money: number;
}

const have = (bag: Bag, id: string) => bag[id] ?? 0;

/** Compra `n` unidades; null si no hay dinero suficiente o no está a la venta. */
export function buy(w: Wallet, itemId: string, n = 1, zoneId?: string): Wallet | null {
  const price = buyPrice(itemId);
  if (zoneId !== undefined && !stockFor(zoneId).includes(itemId)) return null;
  if (price === null || n < 1 || w.money < price * n) return null;
  return { money: w.money - price * n, bag: { ...w.bag, [itemId]: have(w.bag, itemId) + n } };
}

/** Vende `n` unidades; null si no las tiene o no se compran. */
export function sell(w: Wallet, itemId: string, n = 1): Wallet | null {
  const price = sellPrice(itemId);
  if (price === null || n < 1 || have(w.bag, itemId) < n) return null;
  return { money: w.money + price * n, bag: { ...w.bag, [itemId]: have(w.bag, itemId) - n } };
}

export const canCraft = (bag: Bag, r: Recipe): boolean => Object.entries(r.inputs).every(([id, n]) => have(bag, id) >= n);

/** Fabrica una vez la receta; null si faltan materiales. */
export function craft(w: Wallet, r: Recipe): Wallet | null {
  if (!canCraft(w.bag, r)) return null;
  const bag = { ...w.bag };
  for (const [id, n] of Object.entries(r.inputs)) bag[id] = have(bag, id) - n;
  bag[r.output] = have(bag, r.output) + r.qty;
  return { money: w.money, bag };
}

/** Los objetos cuya cantidad ha cambiado entre dos mochilas (para guardar solo esos). */
export function changedItems(before: Bag, after: Bag): string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((id) => have(before, id) !== have(after, id));
}
