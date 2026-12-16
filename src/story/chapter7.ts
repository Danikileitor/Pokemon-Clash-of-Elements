import { flag, L, say, type Script } from './types.ts';

/** Capítulo 7 · Suicune: la Orilla de la Aurora y el Santuario de la Aurora. */

/** Marea, la curandera de la Orilla. Tras la charla cura a todo el equipo. */
export const MAREA_FIRST: Script = [
  say('marea', L(
    'Shh, escucha: ¿oyes cómo llueve distinto aquí? Aquí la lluvia no cae, regresa. Soy Marea, y mi charco es de quien lo necesite.',
    'Shh, listen: do you hear how the rain falls differently here? Here the rain does not fall, it returns. I am Tide, and my pool belongs to whoever needs it.',
  ), 'Happy'),
  say('marea', L(
    'Métete en el agua, anda, que no muerde. Lo que duele se disuelve y lo que se disuelve vuelve a ser tuyo.',
    'Step into the water, go on, it does not bite. What hurts dissolves, and what dissolves becomes yours again.',
  )),
  flag('met_marea'),
];

export const MAREA_AGAIN: Script = [
  say('marea', L('Otra vez junto al agua. Ven, ven: el charco te echaba de menos.', 'Back by the water. Come, come: the pool missed you.'), 'Happy'),
];

export const MAREA_HEALED: Script = [
  say('marea', L(
    'Listo. El agua se lleva el cansancio y no pide nada a cambio. Hacia el norte, el lago guarda una sorpresa para quien sepa esperar.',
    'Done. The water carries off the weariness and asks for nothing in return. To the north, the lake keeps a surprise for whoever knows how to wait.',
  ), 'Happy'),
];

export const MAREA_FINE: Script = [
  say('marea', L(
    'No te falta nada: vienes seco de heridas. Guarda el chapuzón para cuando haga falta.',
    'You lack nothing: you come dry of wounds. Save the dip for when you need it.',
  )),
];

export const MAREA_FAILED: Script = [
  say('marea', L(
    'Hoy el agua no me escucha. Dale un momento, que cuando se calma vuelve sola.',
    'Today the water will not listen to me. Give it a moment, for when it calms it comes back on its own.',
  ), 'Worried'),
];

/** El oeste del Prado, cerrado hasta que el Eco haya oído a Articuno. */
export const ORILLA_BLOCKED: Script = [
  say('hero', L(
    'Al oeste, el aire huele a lluvia y la hierba se pierde en una bruma de agua. Antes debo oír a Articuno: su Brasa abrirá ese camino.',
    'To the west the air smells of rain and the grass is lost in a mist of water. I must hear Articuno first: its Ember will open that road.',
  ), 'Worried'),
];

/** Las tres compuertas, abiertas: el lago baja y asoma la calzada hacia el altar. */
export const COMPUERTAS_SOLVED: Script = [
  say('narrator', L(
    'La tercera rueda cede con un gorgoteo profundo. Las aguas se retiran en tres ondas largas y, entre ellas, asoma una calzada de piedra pulida que nadie había visto en siglos. Al otro lado, el altar espera.',
    'The third wheel gives way with a deep gurgle. The waters withdraw in three long ripples and, between them, a causeway of polished stone emerges that nobody has seen in centuries. On the far side, the altar waits.',
  )),
];
