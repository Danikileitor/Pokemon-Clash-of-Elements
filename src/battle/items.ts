import type { Ailment } from './engine.ts';
import { EVOLUTION_STONES, LINK_ITEM } from './evolution.ts';

/** Objetos que se pueden usar en combate. El catálogo vive aquí; en Supabase solo se guardan las cantidades. */
export interface ItemDef {
  id: string;
  kind: 'heal' | 'cure' | 'revive' | 'material' | 'held' | 'evolve';
  /** heal: PS que devuelve · revive: % de PS máximos con que vuelve. */
  amount: number;
  /** cure: qué quita (`all` = estado y confusión). */
  cures?: 'all' | Ailment | 'confusion';
}

/** Tipos de Pokémon: cada uno tiene su material, que cae como botín (`mat-<tipo>`). */
export const MATERIAL_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
] as const;

export const MATERIALS: ItemDef[] = MATERIAL_TYPES.map((t) => ({ id: `mat-${t}`, kind: 'material' as const, amount: 0 }));

/** Objetos que se usan (en combate o en el menú de equipo). */
export const ITEMS: ItemDef[] = [
  { id: 'potion', kind: 'heal', amount: 20 },
  { id: 'super-potion', kind: 'heal', amount: 60 },
  { id: 'antidote', kind: 'cure', amount: 0, cures: 'poison' },
  { id: 'full-heal', kind: 'cure', amount: 0, cures: 'all' },
  { id: 'revive', kind: 'revive', amount: 50 },
];

/**
 * Objetos que se equipan (uno por Pokémon, desde el menú de equipo). Sus efectos los aplica el motor:
 *  · leftovers: recupera 1/16 de los PS máximos al final de cada ronda.
 *  · oran-berry: al quedar con la mitad de PS o menos, recupera 1/4 de los PS máximos y se consume.
 */
export const HELD_ITEMS: ItemDef[] = [
  { id: 'leftovers', kind: 'held', amount: 0 },
  { id: 'oran-berry', kind: 'held', amount: 0 },
];

/** Piedras evolutivas y Cable Enlace: se usan sobre un Pokémon desde el menú de equipo (no en combate). */
export const EVOLUTION_ITEMS: ItemDef[] = [...EVOLUTION_STONES, LINK_ITEM].map((id) => ({ id, kind: 'evolve' as const, amount: 0 }));

/** Todo lo que puede haber en la mochila. */
export const ALL_ITEMS: ItemDef[] = [...ITEMS, ...HELD_ITEMS, ...EVOLUTION_ITEMS, ...MATERIALS];

export const itemById = (id: string): ItemDef | undefined => ALL_ITEMS.find((i) => i.id === id);

/** Mochila con la que empieza cada partida. */
export const STARTER_KIT: Record<string, number> = {
  potion: 5,
  'super-potion': 2,
  antidote: 3,
  'full-heal': 2,
  revive: 1,
  'oran-berry': 2,
  leftovers: 1,
};
