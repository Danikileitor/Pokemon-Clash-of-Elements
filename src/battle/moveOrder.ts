/**
 * Aplica el orden elegido por el jugador a una lista de movimientos (cualquier objeto con `id`).
 * Los que aparecen en `order` van primero y en ese orden; los demás (p. ej. recién aprendidos) detrás, en su orden original.
 */
export function applyMoveOrder<T extends { id: number }>(moves: T[], order: number[] | null | undefined): T[] {
  if (!order || order.length === 0) return moves;
  const rank = new Map(order.map((id, i) => [id, i]));
  return moves
    .map((m, i) => ({ m, i }))
    .sort((a, b) => (rank.get(a.m.id) ?? Infinity) - (rank.get(b.m.id) ?? Infinity) || a.i - b.i)
    .map((x) => x.m);
}
