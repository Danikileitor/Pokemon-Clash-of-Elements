import { ember, flag, L, say, type Script } from './types.ts';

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

// ---------------------------------------------------------------------------------------------------------------
// La Cumbre de Escarcha: Gélida (la Vigía), la prueba del hielo y Articuno
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar la orilla sur por primera vez. La Voz presenta la cumbre y Gélida explica la rueda. */
export const CUMBRE_ARRIVAL: Script = [
  say('narrator', L(
    'La Cumbre de Escarcha es una sola losa de hielo azul bajo un cielo que nieva sin nubes. En el centro, sobre una isla de piedra, una rueda de escarcha espera; más allá, tras una doble verja, algo muy antiguo se mantiene inmóvil.',
    'Frost Summit is a single slab of blue ice beneath a sky that snows without clouds. At the centre, upon an island of stone, a wheel of frost waits; beyond it, behind a double gate, something very ancient stands motionless.',
  )),
  say('gelida', L(
    'Alto, Eco. Soy Gélida, Vigía de la Escarcha. Cierzo me envió a guardar la puerta de Articuno hasta que alguien cruce el hielo.',
    'Halt, Echo. I am Rime, Watcher of the Frost. Gale sent me to guard Articuno\'s door until someone crosses the ice.',
  ), 'Determined'),
  say('gelida', L(
    'El hielo no miente: devuelve lo que le das. Si corres, resbalas; si te detienes, te hundes. Déjate llevar, usa las rocas para frenar y llega a la isla del centro. Allí hay una rueda: gírala y la verja se abrirá.',
    'Ice does not lie: it gives back what you give it. If you run, you slip; if you stop, you sink. Let yourself be carried, use the rocks to brake and reach the island at the centre. There is a wheel there: turn it and the gate will open.',
  )),
  say('hero', L('Resbalar, frenar contra las rocas, llegar al centro.', 'Slide, brake against the rocks, reach the centre.'), 'Determined'),
  flag('met_gelida'),
];

/** Gélida, antes de que gires la rueda. */
export const GELIDA_HINT: Script = [
  say('gelida', L(
    'La rueda está en la isla del centro. Las rocas del hielo sirven para frenar: aprovéchalas.',
    'The wheel is on the island at the centre. The rocks on the ice are for braking: use them.',
  )),
];

/** Al girar la rueda del centro. */
export const HIELO_SOLVED: Script = [
  say('narrator', L(
    'La rueda gira con un chasquido de cristal. Un temblor recorre el hielo de un extremo a otro y la doble verja del norte se abre despacio, sin una queja. Detrás, el aire brilla.',
    'The wheel turns with a crack of crystal. A tremor runs across the ice from end to end and the double gate to the north opens slowly, without a complaint. Behind it, the air glitters.',
  )),
];

/** Con la verja abierta, Gélida pide un último compás antes de dejarte pasar. */
export const GELIDA_CHALLENGE: Script = [
  say('gelida', L(
    'Cruzaste el hielo sin romperte. Bien. Pero Articuno no recibe a quien no ha pisado mi escarcha. Enséñame cómo luchas.',
    'You crossed the ice without breaking. Good. But Articuno does not receive those who have not stepped on my frost. Show me how you fight.',
  ), 'Determined'),
];

export const GELIDA_WON: Script = [
  say('gelida', L(
    'Luchas como el hielo: callado y firme. Pasa, Articuno te espera. Y no tengas prisa por hablar.',
    'You fight like ice: quiet and firm. Go on, Articuno awaits you. And do not be in a hurry to speak.',
  ), 'Happy'),
  flag('articuno_trial_done'),
];

export const GELIDA_LOST: Script = [
  say('gelida', L(
    'Has caído, pero el hielo también se agrieta antes de sostener un peso. Todavía no: descansa y vuelve a hablarme cuando quieras otra prueba.',
    'You have fallen, but ice also cracks before it bears a weight. Not yet: rest and speak to me again when you want another trial.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const GELIDA_RETRY: Script = [
  say('gelida', L(
    'Otra vez sobre mi escarcha. El hielo recuerda a quien vuelve. ¡En guardia!',
    'Once more upon my frost. Ice remembers those who return. On guard!',
  ), 'Determined'),
];

export const GELIDA_PASS: Script = [
  say('gelida', L('Articuno te espera en el altar. Que el hielo te sostenga.', 'Articuno awaits at the altar. May the ice hold you.'), 'Happy'),
];

/** Articuno, en su altar. Si aún no has pasado por Gélida, no te recibe. */
export const ARTICUNO_WAIT: Script = [
  say('narrator', L(
    'Un ojo del color del cielo helado se abre sobre el altar, pero Articuno no se mueve. Antes debe hablar su Vigía.',
    'An eye the colour of frozen sky opens upon the altar, but Articuno does not move. Its Watcher must speak first.',
  )),
];

export const ARTICUNO_FIRST: Script = [
  say('narrator', L(
    'La nieve se detiene en el aire. Sobre el altar, un ave de plumas de cristal despliega unas alas tan largas que cubren la cumbre. Es Articuno, la Escarcha Eterna.',
    'The snow stops in the air. Upon the altar, a bird with feathers of crystal spreads wings so long they cover the summit. It is Articuno, the Eternal Frost.',
  )),
  say('articuno', L(
    'Eco. Ya te oí en el Mirador, y desde entonces la nieve cae sin cielo. Cruzaste mi hielo y pasaste por Gélida. Traes en las plumas el olor del Alba y de la Caldera.',
    'Echo. I heard you at the Lookout, and since then snow has fallen without sky. You crossed my ice and passed Rime. You carry in your feathers the scent of the Dawn and the Caldera.',
  )),
  say('hero', L(
    'Moltres y Entei se han oído. Les dije que tú también escuchas.',
    'Moltres and Entei have heard each other. I told them you listen too.',
  ), 'Determined'),
  say('articuno', L(
    'Que se han oído... Durante un siglo observé el mundo desde arriba y creí que mirar era escuchar. No lo es. Yo, que veía cada grieta antes de que se abriera, nunca bajé a decir una palabra para cerrarla.',
    'That they have heard each other... For a century I watched the world from above and believed that looking was listening. It is not. I, who saw every crack before it opened, never came down to say a word to close it.',
  )),
  say('articuno', L(
    'No te creeré por lo que dices: te creeré por lo que resistes. El frío no se discute: se atraviesa. Combate conmigo.',
    'I will not believe you for what you say: I will believe you for what you endure. Cold is not argued with: it is crossed. Fight me.',
  ), 'Determined'),
];

export const ARTICUNO_INTRO = L(
  'Articuno bate las alas y la cumbre entera se cubre de escarcha.',
  'Articuno beats its wings and the whole summit is covered in frost.',
);

/** Tras el combate: la Brasa y el cierre del capítulo. Ganes o pierdas, la historia sigue. */
const ARTICUNO_EMBER: Script = [
  flag('articuno_duel_done'),
  ember('articuno'),
  say('articuno', L(
    'Esta Brasa nace de mi hielo más hondo: no quema, pero no se apaga. Llévala contigo. El frío no es lo contrario del fuego: es su memoria.',
    'This Ember is born of my deepest ice: it does not burn, but it does not go out. Carry it with you. Cold is not the opposite of fire: it is its memory.',
  )),
  say('articuno', L(
    'Dile a Suicune que la Escarcha la oye. Al oeste del Prado, donde el agua se vuelve aurora, ella espera desde hace tanto como yo. Si me oye a mí, volverá a hablar.',
    'Tell Suicune the Frost hears her. West of the Meadow, where the water turns to aurora, she has waited as long as I have. If she hears me, she will speak again.',
  )),
  say('narrator', L(
    'Muy lejos, al oeste del Prado Albor, una aurora verde y violeta se enciende sobre el mar sin que haya anochecido. Tercera Brasa, tres por encender.',
    'Far away, west of Dawn Meadow, a green and violet aurora kindles above the sea though night has not fallen. Third Ember, three still to kindle.',
  )),
  flag('chapter6_done'),
];

export const ARTICUNO_WON: Script = [
  say('articuno', L(
    'Has aguantado mi frío y no te has quebrado. Hacía un siglo que nadie subía a oírme con el aliento helado.',
    'You have borne my cold and not broken. It has been a century since anyone climbed to hear me with frozen breath.',
  ), 'Happy'),
  ...ARTICUNO_EMBER,
];

export const ARTICUNO_LOST: Script = [
  say('articuno', L(
    'Has caído, pero el hielo se rompe para volver a formarse. Aún no has aguantado mi frío: la Brasa no se da a quien no lo ha cruzado. Levántate y vuelve cuando estés listo.',
    'You have fallen, but ice breaks to form again. You have not yet borne my cold: the Ember is not given to those who have not crossed it. Rise and return when you are ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const ARTICUNO_RETRY: Script = [
  say('articuno', L(
    'Vuelves a mi cumbre con el aliento helado. Eso ya es una respuesta. Combatamos otra vez.',
    'You return to my summit with frozen breath. That is already an answer. Let us fight again.',
  ), 'Determined'),
];

export const ARTICUNO_AFTER: Script = [
  say('articuno', L(
    'Ve, Eco. Cuando el agua te hable, recuerda que el hielo y la aurora son la misma lágrima vista a distinta hora.',
    'Go, Echo. When the water speaks to you, remember that ice and aurora are the same tear seen at a different hour.',
  ), 'Happy'),
];
