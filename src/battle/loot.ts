import type { Rng } from './engine.ts';

/** Una fila de la tabla de botín de una especie. */
export interface DropRow {
  speciesId: number;
  itemId: string;
  /** Porcentaje (0-100) de soltarlo en cada victoria. */
  chance: number;
  minQty: number;
  maxQty: number;
}

/** Tira los dados del botín de varios Pokémon derrotados y devuelve cuánto se consigue de cada objeto. */
export function rollLoot(defeatedSpecies: number[], table: DropRow[], rng: Rng): Record<string, number> {
  const loot: Record<string, number> = {};
  for (const id of defeatedSpecies) {
    for (const row of table) {
      if (row.speciesId !== id || rng() * 100 >= row.chance) continue;
      const qty = row.minQty + Math.floor(rng() * (row.maxQty - row.minQty + 1));
      loot[row.itemId] = (loot[row.itemId] ?? 0) + qty;
    }
  }
  return loot;
}
