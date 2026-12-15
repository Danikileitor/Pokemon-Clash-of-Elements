import { flag, L, say, type Script } from './types.ts';

/** Capítulo 5 · Entei: la Ruta de la Ceniza y la Caldera de Entei. */

/** Fumarola, la curandera de la Ruta. Tras la charla cura a todo el equipo. */
export const FUMAROLA_FIRST: Script = [
  say('fumarola', L(
    'Despacio, viajero. Aquí el suelo respira y cada paso levanta el humo de cien años. Yo soy Fumarola, y esta grieta tibia es mi casa.',
    'Slowly, traveller. Here the ground breathes and every step stirs up a hundred years of smoke. I am Fumarola, and this warm crack is my home.',
  ), 'Happy'),
  say('fumarola', L(
    'El calor bien medido cura casi todo. Ven, acércate a mi lumbre: te la doy sin prisa, que lo bueno tarda.',
    'Heat, well measured, mends almost anything. Come closer to my fire: I give it without hurry, for good things take time.',
  )),
  flag('met_fumarola'),
];

export const FUMAROLA_AGAIN: Script = [
  say('fumarola', L('Otra vez por mi grieta. Siéntate junto a la lumbre un momento.', 'Back at my crack again. Sit by the fire a moment.'), 'Happy'),
];

export const FUMAROLA_HEALED: Script = [
  say('fumarola', L(
    'Ya está. Un poco de calor y todo vuelve a su sitio. Sigue hacia el sur con paso firme: Entei no espera a quien duda.',
    'There. A little warmth and everything returns to its place. Keep south with a steady step: Entei does not wait for those who doubt.',
  ), 'Happy'),
];

export const FUMAROLA_FINE: Script = [
  say('fumarola', L(
    'No te falta calor: vienes entero. Guarda mi lumbre para cuando duela.',
    'You lack no warmth: you come whole. Keep my fire for when it hurts.',
  )),
];

export const FUMAROLA_FAILED: Script = [
  say('fumarola', L(
    'Hoy la grieta se ha enfriado. Dame un momento y prueba otra vez.',
    'Today the crack has cooled. Give me a moment and try again.',
  ), 'Worried'),
];

/** La salida sur de la Aldea sigue cerrada hasta que Moltres ha hablado. */
export const SOUTH_BLOCKED: Script = [
  say('hero', L(
    'El camino del sur tiembla bajo mis patas, pero una bruma de ceniza lo cierra. Antes debo oír a Moltres.',
    'The southern road trembles under my paws, but a haze of ash seals it. I must hear Moltres first.',
  ), 'Worried'),
];
