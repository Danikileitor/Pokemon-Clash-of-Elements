/**
 * Habilidades: cuáles tienen efecto en combate y cómo se reparten entre los Pokémon.
 *
 * Cada Pokémon lleva UNA habilidad normal de las de su especie. Las especies con dos habilidades normales
 * reparten una u otra de forma estable según su identificador (así el mismo Pokémon siempre tiene la misma);
 * los rivales salvajes la sortean al aparecer. Las habilidades ocultas no se usan.
 *
 * Los efectos viven en el motor (`engine.ts`) y se identifican por el nombre de PokéAPI (`blaze`, `intimidate`…).
 */

/** Habilidades con efecto en combate. Cualquier otra se muestra, pero no hace nada (todavía). */
export const IMPLEMENTED_ABILITIES = [
  // Daño propio
  'blaze', 'torrent', 'overgrow', 'swarm', 'huge-power', 'pure-power', 'guts', 'technician', 'adaptability', 'tinted-lens',
  // Daño recibido
  'thick-fat', 'heatproof', 'multiscale', 'solid-rock', 'filter', 'marvel-scale', 'fur-coat', 'wonder-guard', 'sturdy',
  // Inmunidades y absorciones
  'levitate', 'flash-fire', 'water-absorb', 'volt-absorb', 'dry-skin', 'lightning-rod', 'storm-drain', 'sap-sipper', 'motor-drive',
  // Entrada, contacto y estados
  'intimidate', 'static', 'poison-point', 'flame-body', 'effect-spore', 'rough-skin', 'iron-barbs',
  'limber', 'immunity', 'insomnia', 'vital-spirit', 'water-veil', 'magma-armor', 'own-tempo', 'inner-focus',
  'clear-body', 'white-smoke', 'hyper-cutter', 'keen-eye',
  // Fin de ronda, cambios y otras
  'speed-boost', 'shed-skin', 'poison-heal', 'natural-cure', 'regenerator', 'magic-guard', 'rock-head',
  'serene-grace', 'compound-eyes', 'skill-link', 'synchronize', 'moxie',
  // climas
  'drought', 'drizzle', 'sand-stream', 'snow-warning', 'sand-spit', 'chlorophyll', 'swift-swim', 'sand-rush', 'slush-rush',
  'sand-force', 'solar-power', 'sand-veil', 'snow-cloak', 'rain-dish', 'ice-body', 'hydration', 'leaf-guard', 'overcoat',
  'cloud-nine', 'air-lock',
] as const;

const IMPLEMENTED = new Set<string>(IMPLEMENTED_ABILITIES);

/** ¿Tiene efecto en combate esta habilidad? */
export const isImplementedAbility = (slug: string | null | undefined): boolean => !!slug && IMPLEMENTED.has(slug);

/**
 * Cuál de las habilidades normales de la especie le toca a un Pokémon: depende solo de `seed` (su identificador),
 * así que es siempre la misma. Con una sola habilidad, esa.
 */
export function pickAbilityIndex(seed: string, count: number): number {
  if (count <= 1) return 0;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % count;
}
