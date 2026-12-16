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

/** Cresta cierra la escalera del Mirador hasta que el Alto Vigía dé su permiso. */
export const CRESTA_TALK: Script = [
  say('cresta', L(
    'Alto. El Mirador de los Vientos es de los Vigías. Solo quien el Alto Vigía autorice pisa esas losas.',
    'Halt. The Lookout of the Winds belongs to the Watchers. Only those the High Watcher allows may tread those flagstones.',
  ), 'Normal'),
];

/** Llegada al Paso por primera vez. */
export const VIGIAS_ARRIVAL: Script = [
  say('narrator', L(
    'Donde el camino de escarcha se estrecha entre dos cumbres hay un pueblo que no duerme: el Paso de los Vigías.\nSus torres no guardan tesoros. Guardan el cielo.',
    'Where the frost road narrows between two peaks there is a village that never sleeps: the Watchers’ Pass.\nIts towers guard no treasure. They guard the sky.',
  )),
  say('boreal', L(
    '¡Eco! ¡Por aquí, por aquí! Llevo toda la mañana dando vueltas sobre este valle para que no te perdieras.',
    'Echo! This way, this way! I have been circling this valley all morning so you would not get lost.',
  ), 'Happy'),
  say('boreal', L(
    'Escucha: los Vigías no se fían de nadie que no hayan visto volar. Habla con el Alto Vigía, al pie de la escalera. Se llama Cierzo y no sonríe nunca. No te lo tomes a mal.',
    'Listen: the Watchers trust no one they have not seen fly. Speak with the High Watcher, at the foot of the stairs. His name is Gale and he never smiles. Do not take it badly.',
  ), 'Worried'),
  flag('vigias_arrived'),
];

export const BOREAL_VIGIAS_FIRST: Script = [
  say('boreal', L(
    'El Alto Vigía te espera junto a la escalera, al norte de la plaza. Respira hondo, {hero}: aquí el aire no perdona los titubeos.',
    'The High Watcher awaits you by the stairs, north of the square. Breathe deep, {hero}: here the air forgives no hesitation.',
  ), 'Worried'),
];

export const BOREAL_VIGIAS_TRIAL: Script = [
  say('boreal', L(
    'Ya han abierto la escalera. Sube al Mirador. Yo me quedo abajo: hay cosas que solo se oyen a solas.',
    'The stairs are open. Climb to the Lookout. I will stay below: some things can only be heard alone.',
  ), 'Determined'),
];

export const BOREAL_VIGIAS_END: Script = [
  say('boreal', L(
    'Las Aves hablan, las Bestias hablan… y ninguna oye a la otra. Eso es lo que hay que arreglar, {hero}. Y tú eres el único que las oye a todas.',
    'The Birds speak, the Beasts speak… and neither hears the other. That is what must be mended, {hero}. And you are the only one who hears them all.',
  ), 'Determined'),
];

/** Cierzo, el Alto Vigía. */
export const CIERZO_FIRST: Script = [
  say('cierzo', L(
    'Te hemos visto bajar por el camino de escarcha. Caminas sobre la nieve como quien la oye. Eso ya es algo.',
    'We saw you come down the frost road. You walk upon the snow like one who hears it. That is already something.',
  ), 'Normal'),
  say('cierzo', L(
    'Soy Cierzo, Alto Vigía del Paso. Mis Vigías llevan cien años mirando al cielo esperando que alguien responda. No abrimos el Mirador a quien no ha demostrado que sabe sostenerse en el aire.',
    'I am Gale, High Watcher of the Pass. My Watchers have spent a hundred years looking to the sky, waiting for someone to answer. We do not open the Lookout to one who has not shown they can hold themselves in the air.',
  )),
  {
    kind: 'choice',
    prompt: L('¿Qué le respondes?', 'What do you answer?'),
    options: [
      {
        text: L('«He venido a oír a las Aves, no a discutir con ellas.»', '“I came to hear the Birds, not to argue with them.”'),
        then: [
          say('hero', L('He venido a oír a las Aves, no a discutir con ellas.', 'I came to hear the Birds, not to argue with them.'), 'Determined'),
          say('cierzo', L(
            'Bien dicho. Quien llega sin discurso, escucha. Pero eso lo probaremos igualmente.',
            'Well said. One who comes without a speech listens. But we shall test it all the same.',
          )),
        ],
      },
      {
        text: L('«Las Bestias me pidieron que os escuchara.»', '“The Beasts asked me to listen to you.”'),
        then: [
          say('hero', L('Las Bestias me pidieron que os escuchara.', 'The Beasts asked me to listen to you.'), 'Normal'),
          say('cierzo', L(
            '…Entei. Hacía un siglo que no oía ese nombre sin que doliera. Lo que traes pesa, Eco. Razón de más para medirlo.',
            '…Entei. For a century I have not heard that name without pain. What you carry is heavy, Echo. All the more reason to measure it.',
          ), 'Surprised'),
        ],
      },
    ],
  },
  say('cierzo', L(
    'La Prueba del Aire: un combate con Cresta, mi mejor Vigía. Ni te pido que ganes. Te pido que no te quiebres. Háblale cuando estés listo.',
    'The Trial of the Air: a battle against Crest, my finest Watcher. I do not ask you to win. I ask you not to break. Speak to her when you are ready.',
  )),
  flag('met_cierzo'),
];

export const CIERZO_WAIT: Script = [
  say('cierzo', L(
    'Cresta guarda la escalera. Cuando estés listo, háblale. El viento no tiene prisa.',
    'Crest guards the stairs. When you are ready, speak to her. The wind is in no hurry.',
  )),
];

export const CIERZO_AFTER: Script = [
  say('cierzo', L(
    'La escalera es tuya. Sube al Mirador de los Vientos. Allí, los Vigías no hablamos: escuchamos.',
    'The stairs are yours. Climb to the Lookout of the Winds. There, we Watchers do not speak: we listen.',
  )),
];

export const CIERZO_END: Script = [
  say('cierzo', L(
    'Cien años mirando al cielo esperando una respuesta, y llegó desde abajo, a pie, con la nieve en las patas. Quizá ahí estuvo siempre el error.',
    'A hundred years looking at the sky waiting for an answer, and it came from below, on foot, with snow on its paws. Perhaps that is where the error always lay.',
  ), 'Normal'),
];

/** La Prueba del Aire: Cresta reta al protagonista. */
export const CRESTA_CHALLENGE: Script = [
  say('cresta', L(
    'El Alto Vigía te ha hablado. Entonces la escalera pasa por mí. Mide tu vuelo contra el mío, Eco.',
    'The High Watcher has spoken to you. Then the stairs pass through me. Measure your flight against mine, Echo.',
  ), 'Determined'),
];

export const CRESTA_WON: Script = [
  say('cresta', L(
    '…Vuelas bajo, pero vuelas con firmeza. Los Vigías respetan eso. Pasa.',
    '…You fly low, but you fly steady. The Watchers respect that. Pass.',
  ), 'Surprised'),
  flag('vigias_trial_done'),
];

export const CRESTA_LOST: Script = [
  say('cresta', L(
    'Has caído, pero no te has quebrado. Aun así, la escalera no se abre a quien no ha vencido en el aire. Recupera el aliento y vuelve a intentarlo.',
    'You fell, but you did not break. Even so, the stairs do not open to those who have not won in the air. Catch your breath and try again.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const CRESTA_RETRY: Script = [
  say('cresta', L(
    'Otra vez al aire, Eco. Cierzo dice que el viento se aprende cayendo. ¡Mide tu vuelo!',
    'Back into the air, Echo. Gale says the wind is learned by falling. Measure your flight!',
  ), 'Determined'),
];

export const CRESTA_PASS: Script = [
  say('cresta', L(
    'Sube, Eco. El viento ya sabe tu nombre.',
    'Climb, Echo. The wind already knows your name.',
  ), 'Happy'),
];

/** El Mirador de los Vientos: habla Articuno. Cierra el capítulo. */
export const MIRADOR_VISION: Script = [
  say('narrator', L(
    'En lo alto del Paso, donde la piedra termina y empieza el cielo, hay una losa que ningún pie ha pisado sin que el viento lo note.\nEl Mirador de los Vientos.',
    'High above the Pass, where stone ends and sky begins, lies a flagstone no foot has trodden without the wind noticing.\nThe Lookout of the Winds.',
  )),
  say('narrator', L(
    'La escarcha sube por el aire como un aliento. {hero} no tiembla de frío.',
    'Frost climbs the air like a breath. {hero} does not shiver from the cold.',
  )),
  say('articuno', L(
    'Pequeño Eco. Llegas oliendo a ceniza, y no lo digo con desprecio: es el olor de alguien que ha caminado.',
    'Little Echo. You arrive smelling of ash, and I do not say it with scorn: it is the scent of one who has walked.',
  )),
  say('articuno', L(
    'Nacimos con el viento, antes de que hubiera suelo que pisar. Desde entonces miramos. Quien mira desde arriba ve cada grieta antes de que se abra… y no puede cerrarla.',
    'We were born with the wind, before there was ground to tread. Since then we have watched. One who looks from above sees every crack before it opens… and cannot close it.',
  )),
  say('articuno', L(
    'Los de abajo creen que no pesamos. Pesamos. Cargamos con cada cosa que vemos romperse y no podemos sostener.',
    'Those below believe we weigh nothing. We do. We carry every thing we watch break and cannot hold.',
  )),
  say('hero', L('Entei dijo algo parecido. Que quien sostiene el mundo lo sostiene desde abajo.', 'Entei said something alike. That whoever holds up the world holds it from below.'), 'Worried'),
  say('narrator', L(
    'El viento se detiene. Por un instante, el Paso entero contiene el aliento.',
    'The wind stills. For an instant, the whole Pass holds its breath.',
  )),
  say('articuno', L(
    '…Entei. Hace un siglo oí una voz de abajo, cálida y terca. No respondí. Me dije que no era mi tarea bajar a escucharla.',
    '…Entei. A century ago I heard a voice from below, warm and stubborn. I did not answer. I told myself it was not my task to descend and hear it.',
  ), 'Sad'),
  say('articuno', L(
    'Y ahora el frío me ha enseñado que callar también pesa. Escúchalos como nos has escuchado a nosotros, Eco. Quizá algún día aprendamos a hacerlo sin ti.',
    'And now the cold has taught me that silence also weighs. Hear them as you have heard us, Echo. Perhaps some day we shall learn to do it without you.',
  )),
  flag('mirador_done'),
  say('narrator', L(
    'Lejos, hacia el este, un trueno sin nubes rueda sobre las cumbres. Alguien más ha oído a las Aves hablar.\nO a las Aves callar.',
    'Far to the east, thunder without clouds rolls across the peaks. Someone else has heard the Birds speak.\nOr the Birds fall silent.',
  )),
  flag('chapter3_done'),
  say('narrator', L(
    'Aquí termina el tercer capítulo.\nEl Eco ha oído a las Bestias y a las Aves. Ahora viene lo más difícil: que ellos se oigan entre sí.',
    'Here the third chapter ends.\nThe Echo has heard the Beasts and the Birds. Now comes the hardest part: making them hear one another.',
  )),
  say('narrator', L('Continuará…', 'To be continued…')),
];
