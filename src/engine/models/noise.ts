/** Número pseudoaleatorio estable por casilla y por «canal» (0 a 1): mismo mapa, mismo bosque, siempre. */
export function tileNoise(tx: number, tz: number, channel = 0): number {
  let h = Math.imul(tx + 1, 374761393) ^ Math.imul(tz + 1, 668265263) ^ Math.imul(channel + 1, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
