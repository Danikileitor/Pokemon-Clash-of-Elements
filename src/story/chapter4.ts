import { flag, L, say, type Script } from './types.ts';

/** Capítulo 4 · Moltres: el Risco del Alba y el Santuario del Alba. */

/** Heliana, la curandera del Risco. Tras la charla cura a todo el equipo. */
export const HELIANA_FIRST: Script = [
  say('heliana', L(
    'Buenos días, viajero. Aquí siempre lo son: el sol llega primero a este risco y se queda a dormir en mis pétalos.',
    'Good morning, traveller. It always is here: the sun reaches this cliff first and stays to sleep in my petals.',
  ), 'Happy'),
  say('heliana', L(
    'Me llaman Heliana. Cuido el campamento del Alba. Déjame que mire cómo venís; el camino hasta aquí no perdona a nadie.',
    'They call me Heliana. I keep the Dawn camp. Let me see how you fare; the road up here forgives no one.',
  )),
  flag('met_heliana'),
];

export const HELIANA_AGAIN: Script = [
  say('heliana', L('Otra vez por aquí. Ven a la luz, que te veo.', 'Back again. Come into the light, so I can see you.'), 'Happy'),
];

export const HELIANA_HEALED: Script = [
  say('heliana', L(
    'Ya está. Un poco de sol bien repartido arregla casi todo. Sube con la frente alta.',
    'There. A little sun, well shared, mends almost anything. Climb with your head held high.',
  ), 'Happy'),
];

export const HELIANA_FINE: Script = [
  say('heliana', L(
    'No hay sombra en vosotros: ya venís curados. Guarda mi sol para cuando haga falta.',
    'There is no shadow on you: you are already well. Keep my sun for when it is needed.',
  )),
];

export const HELIANA_FAILED: Script = [
  say('heliana', L(
    'Hoy una nube se ha cruzado en mi luz. Vuelve a intentarlo en un momento.',
    'Today a cloud has crossed my light. Try again in a moment.',
  ), 'Worried'),
];

/** Garra, otra vez: sube a lugares a los que nadie le ha pedido que suba. */
export const GARRA_ALBA: Script = [
  say('garra', L(
    '¡{hero}! No me mires así: el camino llegaba hasta aquí y un mercader sigue los caminos. Es casi una ley.',
    '{hero}! Do not look at me like that: the road came this far and a merchant follows roads. It is almost a law.',
  ), 'Happy'),
  say('garra', L(
    'Los que suben al Santuario compran mucho antes y más todavía al bajar. Cuestión de nervios. Mira mi mostrador.',
    'Those who climb to the Sanctuary buy a lot on the way up and even more on the way down. A matter of nerves. See my counter.',
  )),
  flag('met_garra_alba'),
];

export const GARRA_ALBA_AGAIN: Script = [
  say('garra', L('Hoy tengo vistas al amanecer incluidas en el precio. Gratis, claro.', 'Today I have the dawn view included in the price. Free, of course.'), 'Happy'),
];

/** El camino del oeste de la Aldea sigue cerrado hasta que el Paso de los Vigías ha hablado. */
export const WEST_BLOCKED: Script = [
  say('hero', L(
    'El camino del oeste huele a humo y a aurora, pero una niebla lo guarda aún. Todavía no es la hora de subir.',
    'The western road smells of smoke and dawn, but a mist still guards it. It is not yet time to climb.',
  ), 'Worried'),
];
