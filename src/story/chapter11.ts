import { flag, L, say, type Script } from './types.ts';

/** Capítulo 11 · El Choque: el Camino de la Grieta y La Grieta del Día Partido. */

/** La salida este de las Ruinas, cerrada hasta que El Silencio ha sido oído. */
export const GRIETA_BLOCKED: Script = [
  say('hero', L(
    'Al este de la sala, un muro de ceniza densa tapa el paso. Detrás de él algo cruje como un cielo que se resquebraja. Antes debo ocuparme de lo que habita esta torre.',
    'East of the hall, a wall of dense ash seals the way. Behind it something cracks like a sky splitting. First I must deal with what dwells in this tower.',
  ), 'Worried'),
];

// ---------------------------------------------------------------------------------------------------------------
// Calma, la curandera del Camino de la Grieta
// ---------------------------------------------------------------------------------------------------------------

export const CALMA_FIRST: Script = [
  say('calma', L(
    'Shhh, con calma, con calma. Soy Calma, y no, no es un mote: es lo único que he sabido hacer en todo este tiempo. Cuando los truenos del este empiezan, yo me siento aquí y reparto paciencia.',
    'Shhh, easy now, easy. I am Calm, and no, it is not a nickname: it is the only thing I have known how to do all this time. When the thunder in the east begins, I sit here and hand out patience.',
  ), 'Normal'),
  say('calma', L(
    'Ven, siéntate. A los de este camino los trato igual que a los que vienen de la Grieta: heridos de cuerpo y de oído. Déjame que te cuide un poco.',
    'Come, sit. I treat the ones on this road the same as those coming from the Rift: hurt in body and in ear. Let me look after you a little.',
  ), 'Happy'),
  flag('met_calma'),
];

export const CALMA_AGAIN: Script = [
  say('calma', L('Con calma, con calma. Pasa y siéntate, que el camino es largo y el cielo de allí delante no promete nada bueno.', 'Easy now, easy. Come and sit, the road is long and the sky ahead does not promise anything good.'), 'Happy'),
];

export const CALMA_HEALED: Script = [
  say('calma', L(
    'Ya está. Respira hondo. Más al este el cielo está partido en dos franjas, una de cada color, y en medio de ellas están los Seis. Si de verdad vas a ponerte entre ellos, hazlo con el corazón tranquilo.',
    'There. Breathe deep. Further east the sky is split into two bands, one of each colour, and between them stand the Six. If you truly mean to stand between them, do it with a calm heart.',
  ), 'Happy'),
];

export const CALMA_FINE: Script = [
  say('calma', L(
    'No te hace falta nada, cariño. Pero siéntate un momento igualmente: una pausa cura más de lo que parece.',
    'You need nothing, dear. But sit a moment anyway: a pause heals more than it seems.',
  ), 'Happy'),
];

export const CALMA_FAILED: Script = [
  say('calma', L(
    'Ay, perdóname, hoy me tiemblan las manos con tanto trueno. Dame un instante, respiro y lo intento otra vez.',
    'Oh, forgive me, my hands shake with so much thunder today. Give me a moment, I breathe and try again.',
  ), 'Worried'),
];
