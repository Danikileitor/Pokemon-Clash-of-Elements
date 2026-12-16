import { flag, L, say, type Script } from './types.ts';

/** Capítulo 9 · Raikou: la Llanura de la Tormenta y el Santuario del Rayo. */

/** Pelusa, la curandera de la Llanura. Tras la charla cura a todo el equipo. */
export const PELUSA_FIRST: Script = [
  say('pelusa', L(
    '¡Eh, eh, cuidado, que chispeo! Soy Pelusa. Hace un siglo que el aire de esta llanura se carga de rayos bajos y yo me cargué con él: ahora soy un cojín de estática con ganas de abrazar.',
    'Hey, hey, careful, I spark! I am Fluff. For a century the air of this plain has been charged with low lightning and I charged with it: now I am a cushion of static with a longing to hug.',
  ), 'Happy'),
  say('pelusa', L(
    'Ven, ven, no pica. Un abrazo bien dado cura casi todo, y lo que no cura al menos se olvida un rato.',
    'Come, come, it does not sting. A well-given hug heals almost anything, and what it does not heal is at least forgotten for a while.',
  )),
  flag('met_pelusa'),
];

export const PELUSA_AGAIN: Script = [
  say('pelusa', L('¡Has vuelto! Ven, ven, que se me han acumulado abrazos por repartir.', 'You are back! Come, come, I have hugs piling up to give.'), 'Happy'),
];

export const PELUSA_HEALED: Script = [
  say('pelusa', L(
    '¡Listo, como nuevo! Más al sur, el rayo deja huellas quemadas en el suelo del santuario. Quien las sigue en orden llega adonde el trueno todavía no ha llegado.',
    'Done, good as new! Further south, the lightning leaves scorched prints on the sanctuary floor. Whoever follows them in order reaches where the thunder has not yet arrived.',
  ), 'Happy'),
];

export const PELUSA_FINE: Script = [
  say('pelusa', L(
    'Pero si no te falta nada... Bueno, un abrazo gratis nunca sobra. ¡Y ya está!',
    'But you lack nothing... Well, a free hug is never too much. And there!',
  ), 'Happy'),
];

export const PELUSA_FAILED: Script = [
  say('pelusa', L(
    'Uy, hoy me he descargado entera y no consigo chispear. Dame un ratito y vuelve a probar.',
    'Oops, today I have discharged completely and cannot spark. Give me a little while and try again.',
  ), 'Worried'),
];

/** El este del Prado, cerrado hasta que Zapdos ha hablado. */
export const LLANURA_BLOCKED: Script = [
  say('hero', L(
    'Al este el horizonte parpadea con relámpagos bajos, pero una cortina de polvo cierra el camino. Antes debo oír a Zapdos.',
    'To the east the horizon flickers with low lightning, but a curtain of dust closes the road. I must hear Zapdos first.',
  ), 'Worried'),
];

/** Los tres postes, conectados siguiendo la huella del rayo: la verja del altar se abre. */
export const POSTES_SOLVED: Script = [
  say('narrator', L(
    'El tercer poste se enciende con un restallido que sacude la losa. La corriente recorre la huella entera de punta a punta y la doble verja del norte se abre despacio entre chispas. Detrás, el aire huele a tormenta recién nacida.',
    'The third post kindles with a crack that shakes the flagstones. The current runs the whole length of the trail from end to end and the double gate to the north opens slowly amid sparks. Behind it, the air smells of a storm just born.',
  )),
];
