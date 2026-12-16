import { ember, flag, L, say, type Script } from './types.ts';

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

// ---------------------------------------------------------------------------------------------------------------
// La Caldera de Entei: Forja (la guardiana), la prueba de las plataformas y Entei
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar la orilla sur por primera vez. La Voz presenta la caldera y Forja grita desde la otra orilla. */
export const CALDERA_ARRIVAL: Script = [
  say('narrator', L(
    'La Caldera de Entei es un cráter inmenso donde la tierra todavía recuerda cuando fue fuego. Dos ríos de lava la parten en tres orillas, y en la más lejana, sobre un altar de piedra negra, algo del tamaño de una colina respira despacio.',
    'Entei\'s Caldera is a vast crater where the earth still remembers being fire. Two rivers of lava cut it into three banks, and on the farthest, upon an altar of black stone, something the size of a hill breathes slowly.',
  )),
  say('forja', L(
    '¡Quieto ahí, Eco! Soy Forja, guardiana de la Caldera. Entei no baja a recibir a nadie: quien quiera verlo cruza la lava como cruzan los demás.',
    'Hold there, Echo! I am Forge, keeper of the Caldera. Entei does not come down to greet anyone: whoever wishes to see him crosses the lava the way everyone else does.',
  ), 'Determined'),
  say('forja', L(
    'Hay una placa de piedra en cada orilla, a la izquierda del camino. Pisa la primera y la roca sube a tender un puente. Pisa la segunda y tendrás el segundo. El hierro no se queja del fuego: se deja dar forma.',
    'There is a stone plate on each bank, to the left of the path. Step on the first and the rock rises to lay a bridge. Step on the second and you will have the next. Iron does not complain of the fire: it lets itself be shaped.',
  )),
  say('hero', L('Una placa, un puente. Otra placa, otro puente.', 'One plate, one bridge. Another plate, another bridge.'), 'Determined'),
  flag('met_forja'),
];

/** Forja, mientras la lava aún os separa o antes de la segunda plataforma. */
export const FORJA_HINT: Script = [
  say('forja', L(
    'Una placa por cada río, a la izquierda del camino. No tengas prisa: la lava no se enfría porque la mires.',
    'One plate for each river, to the left of the path. Do not hurry: lava does not cool because you watch it.',
  )),
];

/** Al tender el segundo puente. */
export const PLATAFORMAS_SOLVED: Script = [
  say('narrator', L(
    'La segunda placa se hunde con un golpe sordo y la roca sube del fondo de la lava hasta formar un puente. Al otro lado, el altar de piedra negra queda por fin al alcance.',
    'The second plate sinks with a dull thud and the rock rises from the depths of the lava to form a bridge. Beyond it, the altar of black stone is at last within reach.',
  )),
];

/** Con el camino abierto, Forja pide un último compás antes de dejarte pasar. */
export const FORJA_CHALLENGE: Script = [
  say('forja', L(
    'Dos ríos cruzados sin quemarte una pata. Bien. Pero Entei no recibe a quien no ha pasado por mi yunque. Enséñame cómo golpeas.',
    'Two rivers crossed without singeing a paw. Good. But Entei does not receive those who have not passed my anvil. Show me how you strike.',
  ), 'Determined'),
];

export const FORJA_WON: Script = [
  say('forja', L(
    'Golpeas como el hierro: cuanto más te dan, más firme. Entei te espera. Sube y no apartes los ojos.',
    'You strike like iron: the more you are struck, the firmer. Entei awaits you. Climb and do not look away.',
  ), 'Happy'),
  flag('entei_trial_done'),
];

export const FORJA_LOST: Script = [
  say('forja', L(
    'Has caído, pero el hierro también se dobla antes de templarse. Todavía no estás templado: descansa y vuelve al yunque cuando quieras.',
    'You have fallen, but iron also bends before it is tempered. You are not yet tempered: rest and return to the anvil when you wish.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const FORJA_RETRY: Script = [
  say('forja', L(
    'Otra vez al yunque. El hierro que insiste termina por tomar forma. ¡Golpea!',
    'Back to the anvil. Iron that insists ends by taking shape. Strike!',
  ), 'Determined'),
];

export const FORJA_PASS: Script = [
  say('forja', L('Entei te espera en el altar. Que la roca te aguante.', 'Entei awaits at the altar. May the rock hold you.'), 'Happy'),
];

/** Entei, en su altar. Si aún no has pasado por Forja, no te recibe. */
export const ENTEI_WAIT: Script = [
  say('narrator', L(
    'Dos ojos del color de la brasa se abren sobre el altar, pero Entei no se levanta. Antes debe hablar su guardiana.',
    'Two eyes the colour of embers open upon the altar, but Entei does not rise. His keeper must speak first.',
  )),
];

export const ENTEI_FIRST: Script = [
  say('narrator', L(
    'La roca tiembla. Sobre el altar se incorpora un león de melena de humo y llamas, y cada paso suyo hace crujir la caldera. Es Entei, el Volcán que Camina.',
    'The rock trembles. Upon the altar a lion with a mane of smoke and flames rises, and each step of his makes the caldera creak. It is Entei, the Volcano that Walks.',
  )),
  say('entei', L(
    'Eco. Has cruzado mis ríos y has pasado por el yunque de Forja. Huelo en ti a Aska y a Ardan, y bajo ellos, un olor que no esperaba: el del Alba.',
    'Echo. You have crossed my rivers and passed through Forge\'s anvil. I smell Aska and Ardan on you, and beneath them a scent I did not expect: that of the Dawn.',
  )),
  say('hero', L(
    'Moltres me envía. Dice que aún te oye.',
    'Moltres sends me. She says she still hears you.',
  ), 'Determined'),
  say('entei', L(
    'Que aún me oye... Durante un siglo creí que el cielo había callado. Que allí arriba nadie bajaba la vista a lo que sostiene el mundo desde abajo. Y mientras tanto ella ardía en su risco, esperando que yo hablara primero.',
    'That she still hears me... For a century I believed the sky had fallen silent. That no one up there lowered their gaze to what holds the world up from below. And all the while she burned on her crag, waiting for me to speak first.',
  )),
  say('entei', L(
    'Somos dos orgullos con la misma llama. Pero no te creeré porque lo digas, Eco: te creeré si resistes lo que yo resisto. Combate conmigo. El fuego bajo la tierra solo escucha a quien aguanta su peso.',
    'We are two prides with the same flame. But I will not believe you because you say so, Echo: I will believe you if you endure what I endure. Fight me. The fire beneath the earth only listens to those who bear its weight.',
  ), 'Determined'),
];

export const ENTEI_INTRO = L(
  'Entei golpea la roca y la caldera entera retumba.',
  'Entei strikes the rock and the whole caldera rumbles.',
);

/** Tras el combate: la Brasa y el cierre del capítulo. Ganes o pierdas, la historia sigue. */
const ENTEI_EMBER: Script = [
  flag('entei_duel_done'),
  ember('entei'),
  say('entei', L(
    'Esta Brasa nace de mi fuego más hondo. Llévala contigo: la tierra no olvida, pero a veces necesita que alguien le recuerde que aún la escuchan.',
    'This Ember is born of my deepest fire. Carry it with you: the earth does not forget, but at times it needs someone to remind it that it is still heard.',
  )),
  say('entei', L(
    'Dile a Moltres que la he oído. Y dile que el siguiente en callar no será ninguno de los dos. Al norte, más allá del Mirador, donde el aire se vuelve cristal, la Escarcha Eterna espera.',
    'Tell Moltres I heard her. And tell her the next to fall silent will be neither of us. To the north, beyond the Lookout, where the air turns to crystal, the Eternal Frost waits.',
  )),
  say('narrator', L(
    'En lo alto del cielo, sobre el Paso de los Vigías, una nieve fina empieza a caer sin que haya una sola nube. Segunda Brasa, cuatro por encender.',
    'High in the sky, above the Watchers\' Pass, a fine snow begins to fall without a single cloud. Second Ember, four still to kindle.',
  )),
  flag('chapter5_done'),
];

export const ENTEI_WON: Script = [
  say('entei', L(
    'Has aguantado mi peso y no te has partido. Hacía un siglo que nadie me escuchaba con los pies en el suelo.',
    'You have borne my weight and not broken. It has been a century since anyone listened to me with their feet on the ground.',
  ), 'Happy'),
  ...ENTEI_EMBER,
];

export const ENTEI_LOST: Script = [
  say('entei', L(
    'Has caído, pero te has levantado sobre la roca caliente, y eso pocos lo hacen. Aún no has aguantado mi peso: la Brasa no se da a quien no lo ha soportado. Vuelve cuando estés listo.',
    'You have fallen, but you rose again on the hot rock, and few do that. You have not yet borne my weight: the Ember is not given to those who have not endured it. Return when you are ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const ENTEI_RETRY: Script = [
  say('entei', L(
    'Otra vez bajo mi peso, Eco. La tierra respeta a quien vuelve. ¡Adelante!',
    'Under my weight once more, Echo. The earth respects those who return. Come!',
  ), 'Determined'),
];

export const ENTEI_AFTER: Script = [
  say('entei', L(
    'Ve, Eco. Cuando la escarcha te hable, recuerda que el fuego y el hielo no son enemigos: son dos maneras de guardar el mismo calor.',
    'Go, Echo. When the frost speaks to you, remember that fire and ice are not enemies: they are two ways of keeping the same warmth.',
  ), 'Happy'),
];
