import { flag, L, say, type Script } from './types.ts';

/** Capítulo 8 · Zapdos: la Senda del Trueno y la Cumbre de la Tormenta. */

/** Faro, el curandero de la Senda. Tras la charla cura a todo el equipo. */
export const FARO_FIRST: Script = [
  say('faro', L(
    'Bienvenido a mi luz, viajero. Soy Faro. Cuando el trueno rueda sin nubes, yo enciendo la cola: así el que anda a oscuras sabe dónde hay un lugar tibio.',
    'Welcome to my light, traveller. I am Beacon. When thunder rolls without clouds, I light my tail: so whoever walks in the dark knows where a warm place is.',
  ), 'Happy'),
  say('faro', L(
    'Acércate, que la corriente bien medida cura casi todo. Respira hondo: lo que te duele se apaga solo.',
    'Come closer, for current well measured heals almost anything. Breathe deep: what hurts goes out on its own.',
  )),
  flag('met_faro'),
];

export const FARO_AGAIN: Script = [
  say('faro', L('Otra vez a mi luz. Pasa, pasa: el que vuelve siempre trae noticias del cielo.', 'Back to my light. Come in, come in: whoever returns always brings news of the sky.'), 'Happy'),
];

export const FARO_HEALED: Script = [
  say('faro', L(
    'Ya está. Un poco de luz y todo vuelve a su sitio. Arriba, en la cumbre, los pararrayos llevan siglos desconectados: no te fíes de la quietud de ese cielo.',
    'There. A little light and everything returns to its place. Up on the summit, the lightning rods have stood disconnected for centuries: do not trust the stillness of that sky.',
  ), 'Happy'),
];

export const FARO_FINE: Script = [
  say('faro', L(
    'No te falta nada: vienes entero. Guarda mi luz para cuando oscurezca.',
    'You lack nothing: you come whole. Keep my light for when it darkens.',
  )),
];

export const FARO_FAILED: Script = [
  say('faro', L(
    'Hoy la corriente me tiembla y no consigo encender. Dame un momento y prueba otra vez.',
    'Today the current trembles in me and I cannot light up. Give me a moment and try again.',
  ), 'Worried'),
];

/** Garra, otra vez: ahora en plena tormenta y, según él, siempre por casualidad. */
export const GARRA_TRUENO: Script = [
  say('garra', L(
    '¡{hero}! No me mires así: un mercader sigue a los clientes, y los clientes persiguen tormentas. Yo solo vendo lo que se rompe después.',
    '{hero}! Do not look at me like that: a merchant follows his customers, and customers chase storms. I only sell what breaks afterwards.',
  ), 'Happy'),
  say('garra', L(
    'Mira mi mostrador. Lo único que no vendo hoy es paraguas, y ya me he calado hasta el bigote.',
    'Look at my counter. The only thing I am not selling today is umbrellas, and I am already soaked to the whiskers.',
  )),
  flag('met_garra_trueno'),
];

export const GARRA_TRUENO_AGAIN: Script = [
  say('garra', L('Cada trueno me pone el pelo de punta, pero los precios los mantengo planos. Cosas del negocio.', 'Every thunderclap makes my fur stand on end, but I keep prices flat. Business things.'), 'Happy'),
];

/** El este del Paso, cerrado hasta que Suicune ha hablado. */
export const TRUENO_BLOCKED: Script = [
  say('hero', L(
    'Al este el cielo retumba sin una nube, pero una cortina de lluvia cierra el camino. Antes debo oír a Suicune.',
    'To the east the sky rumbles without a cloud, but a curtain of rain closes the road. I must hear Suicune first.',
  ), 'Worried'),
];

/** Los cuatro pararrayos, conectados en orden: el rayo sube por la cumbre y la verja del altar se abre. */
export const PARARRAYOS_SOLVED: Script = [
  say('narrator', L(
    'El último pararrayos se enciende con un chasquido azul. El rayo recorre los cuatro en zigzag, de abajo arriba, y la doble verja del norte se abre despacio entre chispas. Detrás, el aire huele a cielo recién roto.',
    'The last lightning rod kindles with a blue crack. The bolt runs through all four in a zigzag, from bottom to top, and the double gate to the north opens slowly amid sparks. Behind it, the air smells of freshly broken sky.',
  )),
];
