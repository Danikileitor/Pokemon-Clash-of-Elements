import { hex, mix, shade } from './lib/color.mjs';
import { cone, cylinder, place, sphere, wobble } from './lib/geometry.mjs';
import { Piece } from './lib/build.mjs';

/**
 * Las piezas del mundo, una función por pieza que recibe su generador de números con semilla y devuelve la `Piece`.
 * Colores en una paleta cálida y algo desaturada (estilo diorama) para que casen con los sprites de píxel.
 * Los nombres tienen que coincidir con los de `src/engine/models/catalog.ts` (lo comprueba una prueba).
 */

export const PALETTE = {
  bark: hex('#6e4a2c'),
  barkDark: hex('#4f3520'),
  leafA: hex('#4f9a4a'),
  leafB: hex('#3f8a45'),
  leafC: hex('#62a84e'),
  pine: hex('#2f7a47'),
  pineDark: hex('#256339'),
  rock: hex('#8d8f96'),
  rockDark: hex('#6e7078'),
  moss: hex('#6f9a55'),
};

export const PIECE_BUILDERS = {
  /** Árbol de copa redonda: tronco y tres masas de hojas apiladas. */
  'tree-round-a': (name, rand) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.13, radiusTop: 0.09, height: 0.75, sides: 6 }), PALETTE.bark);
    p.add(place(cylinder({ radius: 0.17, radiusTop: 0.13, height: 0.14, sides: 6 }), { at: [0, 0, 0] }), PALETTE.barkDark);
    const blob = (r, y, dx, dz, color, seed) =>
      p.add(wobble(place(sphere({ radius: r, rings: 4, sides: 8, sy: 0.9 }), { at: [dx, y, dz] }), 0.085, seed), color, { top: shade(color, 1.4) });
    blob(0.5, 0.5, 0, 0, PALETTE.leafB, 11);
    blob(0.27, 0.6, 0.34, -0.1, PALETTE.leafB, 5);
    blob(0.25, 0.64, -0.33, 0.12, PALETTE.leafA, 8);
    blob(0.4, 0.92, rand.range(-0.08, 0.08), rand.range(-0.08, 0.08), PALETTE.leafA, 23);
    blob(0.28, 1.3, rand.range(-0.05, 0.05), rand.range(-0.05, 0.05), PALETTE.leafC, 37);
    return p;
  },

  /** Pino: tronco corto y tres pisos de conos. */
  'tree-pine-a': (name, rand) => {
    const p = new Piece(name);
    p.add(cylinder({ radius: 0.11, radiusTop: 0.08, height: 0.5, sides: 6 }), PALETTE.bark);
    const tier = (r, h, y, color, seed) =>
      p.add(wobble(place(cone({ radius: r, height: h, sides: 7 }), { at: [0, y, 0], rot: [0, rand.range(0, 60), 0] }), 0.03, seed), color, { top: shade(color, 1.3) });
    tier(0.56, 0.72, 0.3, PALETTE.pineDark, 5);
    tier(0.44, 0.66, 0.72, PALETTE.pine, 9);
    tier(0.3, 0.62, 1.12, mix(PALETTE.pine, PALETTE.leafC, 0.25), 13);
    return p;
  },

  /** Arbusto bajo: tres masas pequeñas de hojas. */
  'bush-a': (name, rand) => {
    const p = new Piece(name);
    const blob = (r, x, z, color, seed) =>
      p.add(wobble(place(sphere({ radius: r, rings: 3, sides: 7, sy: 0.85 }), { at: [x, 0, z] }), 0.05, seed), color, { top: shade(color, 1.4) });
    blob(0.34, 0, 0, PALETTE.leafB, 3);
    blob(0.27, -0.3, 0.12, PALETTE.leafA, 7);
    blob(0.25, 0.29, -0.08 + rand.range(-0.04, 0.04), PALETTE.leafC, 19);
    blob(0.2, 0.05, 0.3, PALETTE.leafA, 21);
    return p;
  },

  /** Roca grande con dos piedras pequeñas al lado. */
  'rock-a': (name, rand) => {
    const p = new Piece(name);
    p.add(wobble(sphere({ radius: 0.4, rings: 4, sides: 8, sy: 0.78 }), 0.1, 2), PALETTE.rock, { top: mix(PALETTE.rock, PALETTE.moss, 0.35) });
    p.add(wobble(place(sphere({ radius: 0.25, rings: 3, sides: 7, sy: 0.7 }), { at: [0.36, 0, 0.14] }), 0.07, 4), PALETTE.rockDark, { top: PALETTE.rock });
    p.add(wobble(place(sphere({ radius: 0.15, rings: 3, sides: 6, sy: 0.7 }), { at: [-0.34, 0, 0.3 + rand.range(-0.03, 0.03)] }), 0.04, 6), PALETTE.rock);
    return p;
  },
};
