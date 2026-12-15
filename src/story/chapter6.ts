import { flag, L, say, type Script } from './types.ts';

/** Capítulo 6 · Articuno: la Senda de Escarcha y la Cumbre de Escarcha. */

/** Nívea, la curandera de la Senda. Tras la charla cura a todo el equipo. */
export const NIVEA_FIRST: Script = [
  say('nivea', L(
    'Con calma, viajero. Aquí el frío no hiere: guarda. Soy Nívea, y este claro tibio es todo lo que queda de mi mar.',
    'Easy, traveller. Here the cold does not wound: it keeps. I am Nivea, and this warm clearing is all that remains of my sea.',
  ), 'Happy'),
  say('nivea', L(
    'Ven a mi lomo, que lo bien templado cura casi todo. Descansa un momento: la cumbre no se va a ninguna parte.',
    'Come to my back, for what is well tempered mends almost anything. Rest a moment: the summit is going nowhere.',
  )),
  flag('met_nivea'),
];

export const NIVEA_AGAIN: Script = [
  say('nivea', L('Otra vez por mi claro. Acércate, que aquí no hace frío.', 'Back at my clearing. Come closer, it is not cold here.'), 'Happy'),
];

export const NIVEA_HEALED: Script = [
  say('nivea', L(
    'Ya está. El frío bien medido ordena las heridas. Sube con paso lento: el hielo no premia la prisa.',
    'There. Cold, well measured, puts wounds in order. Climb slowly: ice does not reward haste.',
  ), 'Happy'),
];

export const NIVEA_FINE: Script = [
  say('nivea', L(
    'No te falta nada: vienes entero. Guarda mi calma para cuando duela.',
    'You lack nothing: you come whole. Keep my calm for when it hurts.',
  )),
];

export const NIVEA_FAILED: Script = [
  say('nivea', L(
    'Hoy el mar está revuelto y no me llega el calor. Dame un momento y prueba otra vez.',
    'Today the sea is stirred and the warmth does not reach me. Give me a moment and try again.',
  ), 'Worried'),
];

/** Garra, otra vez: cada vez más arriba y, según él, siempre por casualidad. */
export const GARRA_ESCARCHA: Script = [
  say('garra', L(
    '¡{hero}! Antes de que lo preguntes: no, no me he perdido. Un mercader sigue a los clientes, y los clientes suben a los sitios más fríos.',
    '{hero}! Before you ask: no, I have not got lost. A merchant follows his customers, and customers climb to the coldest places.',
  ), 'Happy'),
  say('garra', L(
    'Mira mi mostrador. Lo único que no vendo hoy es abrigo, y ya me he arrepentido.',
    'Look at my counter. The only thing I am not selling today is coats, and I already regret it.',
  )),
  flag('met_garra_escarcha'),
];

export const GARRA_ESCARCHA_AGAIN: Script = [
  say('garra', L('Hoy los precios no bajan, pero a mí sí se me cae la nariz. Cosas del negocio.', 'Today prices are not dropping, but my nose is. Business things.'), 'Happy'),
];

/** El camino del norte del Mirador sigue cerrado hasta que Entei ha hablado. */
export const NORTH_BLOCKED: Script = [
  say('hero', L(
    'Al norte del Mirador el aire brilla como cristal, pero una escarcha espesa cierra el camino. Antes debo oír a Entei.',
    'To the north of the Lookout the air glitters like crystal, but a thick frost seals the road. I must hear Entei first.',
  ), 'Worried'),
];
