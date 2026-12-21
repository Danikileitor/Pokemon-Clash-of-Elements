/** Valida un precio base escrito en el panel: entero de 1 a 100 000 (null si no vale). */
export function parsePrice(raw: string): number | null {
  const n = Number(raw.trim().replace(',', '.'));
  return Number.isInteger(n) && n >= 1 && n <= 100000 ? n : null;
}
