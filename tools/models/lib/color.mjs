/** Colores de las piezas. Se escriben como '#rrggbb' y se guardan como vértices en espacio lineal (glTF). */
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export function hex(color) {
  const n = parseInt(color.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255));
}

/** Aclara u oscurece un color lineal (factor > 1 aclara, < 1 oscurece), para dar relieve sin texturas. */
export const shade = (rgb, factor) => rgb.map((v) => Math.min(1, Math.max(0, v * factor)));

/** Mezcla dos colores lineales (t = 0 el primero, t = 1 el segundo). */
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
