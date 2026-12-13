import { flag, L, say, type Script } from './types.ts';

/** Capítulo 3 · El Paso de los Vigías: el pueblo de piedra de los devotos de las Aves. */

/** Garra reaparece: el comercio no entiende de fronteras. Tras hablar se abre su tienda. */
export const GARRA_VIGIAS: Script = [
  say('garra', L(
    '¡Sorpresa, {hero}! ¿Creías que el comercio se detiene donde acaba el camino? Yo ya estaba aquí cuando llegó la nieve.',
    'Surprise, {hero}! Did you think trade stops where the road ends? I was already here when the snow came.',
  ), 'Happy'),
  say('garra', L(
    'A los Vigías les gusta lo austero y no regatean nunca. Es el mejor cliente que un gato de mi talla podría soñar.',
    'The Watchers like things plain and never haggle. It is the best customer a cat of my stature could dream of.',
  )),
  say('garra', L('Mi mostrador es el mismo de siempre. Mira qué tengo.', 'My counter is the same as ever. See what I have.')),
  flag('met_garra_vigias'),
];

export const GARRA_VIGIAS_AGAIN: Script = [
  say('garra', L('Aquí sigo. El frío no enfría los precios.', 'Still here. The cold does not cool the prices.'), 'Happy'),
];

/** Céfira, la curandera del Paso. Tras la charla cura a todo el equipo. */
export const CEFIRA_FIRST: Script = [
  say('cefira', L(
    'Bienvenido al Paso, caminante del suelo. Soy Céfira. Aquí se cura con canto: el aire sabe llevar una nota hasta donde duele.',
    'Welcome to the Pass, walker of the ground. I am Zephyra. Here we heal with song: the air knows how to carry a note to where it hurts.',
  ), 'Happy'),
  say('cefira', L('Quédate quieto. Ya os oigo a todos.', 'Hold still. I can already hear every one of you.')),
  flag('met_cefira'),
];

export const CEFIRA_AGAIN: Script = [
  say('cefira', L('Vuelves con el viento. Escucha un momento.', 'You return with the wind. Listen a moment.'), 'Happy'),
];

export const CEFIRA_HEALED: Script = [
  say('cefira', L(
    'Ya está. Lo que dolía se ha ido con la última nota. Camina ligero.',
    'It is done. What ached has left with the last note. Walk lightly.',
  ), 'Happy'),
];

export const CEFIRA_FINE: Script = [
  say('cefira', L(
    'No oigo ninguna herida en vosotros. Guarda mi canto para cuando haga falta.',
    'I hear no wound in any of you. Keep my song for when it is needed.',
  )),
];

export const CEFIRA_FAILED: Script = [
  say('cefira', L(
    'Hoy el viento no lleva mi voz. Inténtalo de nuevo en un instante.',
    'Today the wind will not carry my voice. Try again in a moment.',
  ), 'Worried'),
];

/** Vecinos del Paso. */
export const NIMBO_TALK: Script = [
  say('nimbo', L(
    '¡Voy a ser Vigía del Cielo! Algún día subiré al Mirador y oiré a las Aves con mis propias plumas.',
    'I am going to be a Watcher of the Sky! One day I will climb to the Lookout and hear the Birds with my own feathers.',
  ), 'Happy'),
];

export const CRESTA_TALK: Script = [
  say('cresta', L(
    'El Mirador de los Vientos es de los Vigías. Solo quien el Alto Vigía autorice pisa esas losas.',
    'The Lookout of the Winds belongs to the Watchers. Only those the High Watcher allows may tread those flagstones.',
  ), 'Normal'),
];
