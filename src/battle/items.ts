import type { Ailment } from './engine.ts';

/** Objetos que se pueden usar en combate. El catálogo vive aquí; en Supabase solo se guardan las cantidades. */
export interface ItemDef {
  id: string;
  kind: 'heal' | 'cure' | 'revive';
  /** heal: PS que devuelve · revive: % de PS máximos con que vuelve. */
  amount: number;
  /** cure: qué quita (`all` = estado y confusión). */
  cures?: 'all' | Ailment | 'confusion';
}

export const ITEMS: ItemDef[] = [
  { id: 'potion', kind: 'heal', amount: 20 },
  { id: 'super-potion', kind: 'heal', amount: 60 },
  { id: 'antidote', kind: 'cure', amount: 0, cures: 'poison' },
  { id: 'full-heal', kind: 'cure', amount: 0, cures: 'all' },
  { id: 'revive', kind: 'revive', amount: 50 },
];

export const itemById = (id: string): ItemDef | undefined => ITEMS.find((i) => i.id === id);

/** Mochila con la que empieza cada partida. */
export const STARTER_KIT: Record<string, number> = {
  potion: 5,
  'super-potion': 2,
  antidote: 3,
  'full-heal': 2,
  revive: 1,
};
