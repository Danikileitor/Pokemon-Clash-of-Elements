import { ember, flag, L, say, type Script } from './types.ts';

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

// ---------------------------------------------------------------------------------------------------------------
// El Santuario del Rayo: Vislumbre (el Vigía), la prueba de los postes y Raikou
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar la plaza por primera vez. La Voz presenta el santuario y Vislumbre explica la huella del rayo. */
export const RAYO_ARRIVAL: Script = [
  say('narrator', L(
    'El Santuario del Rayo es una plaza de piedra gris, lisa como un espejo bajo la lluvia. Sobre la losa, una huella negra y retorcida la cruza de un extremo a otro, como si algo la hubiera recorrido a la carrera hace siglos. En tres puntos de esa huella se alza un poste de hierro. Al fondo, tras una doble verja, el aire tiembla.',
    'The Bolt Sanctuary is a plaza of grey stone, smooth as a mirror beneath the rain. Across the flagstones a black, twisted trail runs from one end to the other, as if something had raced along it centuries ago. At three points of that trail an iron post stands. Beyond, behind a double gate, the air trembles.',
  )),
  say('vislumbre', L(
    'Quieto, Eco. Soy Vislumbre, Vigía del Rayo de este santuario. Ardan me envió a guardar la puerta de Raikou, porque a la Manada también le duele este silencio.',
    'Stay, Echo. I am Glimmer, Watcher of the Bolt of this sanctuary. Ardan sent me to guard Raikou\'s door, because this silence aches the Pack too.',
  ), 'Determined'),
  say('vislumbre', L(
    'Los tres postes están dormidos. El rayo que quemó esta losa no eligió su camino: lo recorrió con prisa y no dejó ni una vuelta. Si quieres despertarlos, síguele los pasos. Enciende cada poste en el orden en que la huella lo toca, empezando por donde la huella empieza.',
    'The three posts are asleep. The bolt that scorched this floor did not choose its path: it ran it in haste and left not a single turn behind. If you wish to wake them, follow its steps. Kindle each post in the order the trail touches it, beginning where the trail begins.',
  )),
  say('hero', L('Seguir la huella. Desde donde empieza, poste a poste.', 'Follow the trail. From where it begins, post by post.'), 'Determined'),
  flag('met_vislumbre'),
];

/** Vislumbre, antes de encender los postes. */
export const VISLUMBRE_HINT: Script = [
  say('vislumbre', L(
    'Aún quedan postes dormidos. Fíjate bien en la huella: empieza junto a la entrada y sube sin cruzarse nunca. Un poste encendido fuera de su turno apaga a los demás.',
    'Posts still sleep. Look closely at the trail: it begins by the entrance and climbs without ever crossing itself. A post kindled out of turn puts the others out.',
  )),
];

/** Con la verja abierta, Vislumbre pide un último compás antes de dejarte pasar. */
export const VISLUMBRE_CHALLENGE: Script = [
  say('vislumbre', L(
    'La huella ha vuelto a arder de punta a punta y la verja está abierta. Pero Raikou no recibe a quien no ha cruzado mi mirada. Los ojos de mi especie ven a través de lo que se esconde: déjame ver a través de ti.',
    'The trail has burned again from end to end and the gate is open. But Raikou does not receive those who have not crossed my gaze. The eyes of my kind see through what hides: let me see through you.',
  ), 'Determined'),
];

export const VISLUMBRE_WON: Script = [
  say('vislumbre', L(
    'Te he visto por dentro y no hay nada que esconder. Pasa, Raikou te espera. Y no temas al ruido: la tormenta que ruge de verdad es la que lleva callada un siglo.',
    'I have seen inside you and there is nothing to hide. Go on, Raikou awaits you. And do not fear the noise: the storm that truly roars is the one that has been silent for a century.',
  ), 'Happy'),
  flag('raikou_trial_done'),
];

export const VISLUMBRE_LOST: Script = [
  say('vislumbre', L(
    'Todavía no te veo entero. No es una condena: es una pregunta. Recupera el aliento y vuelve a hablarme cuando quieras responderla.',
    'I do not yet see you whole. It is not a sentence: it is a question. Catch your breath and speak to me again when you wish to answer it.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const VISLUMBRE_RETRY: Script = [
  say('vislumbre', L(
    'Vuelves. Mis ojos no se cansan de mirar y los tuyos no se cansan de insistir. ¡Adelante!',
    'You return. My eyes never tire of looking and yours never tire of insisting. Forward!',
  ), 'Determined'),
];

export const VISLUMBRE_PASS: Script = [
  say('vislumbre', L('Raikou te espera en el altar. Que la huella te guíe.', 'Raikou awaits at the altar. May the trail guide you.'), 'Happy'),
];

/** Raikou, en su altar. Si aún no has pasado por Vislumbre, no te recibe. */
export const RAIKOU_WAIT: Script = [
  say('narrator', L(
    'Dos ojos violeta, cargados de relámpagos, se abren en lo alto del altar. Raikou no se mueve. Antes debe hablar su Vigía.',
    'Two violet eyes, charged with lightning, open atop the altar. Raikou does not move. Its Watcher must speak first.',
  )),
];

export const RAIKOU_FIRST: Script = [
  say('narrator', L(
    'La lluvia se detiene en el aire, gota a gota, y el santuario entero queda en suspenso. Sobre el altar, una bestia de pelaje amarillo y violeta, con nubes de tormenta por melena, se levanta despacio. Es Raikou, la Tormenta Encarnada.',
    'The rain halts in the air, drop by drop, and the whole sanctuary hangs in suspense. Upon the altar, a beast of yellow and violet fur with storm clouds for a mane rises slowly. It is Raikou, the Storm Made Flesh.',
  )),
  say('raikou', L(
    'Eco. Oí cada paso tuyo, desde el prado hasta aquí. Y oí, sobre todo, lo que traías: la llama del Alba, la caldera de Entei, la escarcha, la aurora y, hace nada, el trueno del Cielo llamándome.',
    'Echo. I heard your every step, from the meadow to here. And I heard, above all, what you carried: the flame of the Dawn, Entei\'s caldera, the frost, the aurora and, only now, the thunder of the Sky calling me.',
  )),
  say('hero', L(
    'Zapdos te manda decir que el Cielo te oye, y que esta vez esperará tu respuesta sin gritar.',
    'Zapdos bids me say that the Sky hears you, and that this time it will wait for your answer without shouting.',
  ), 'Determined'),
  say('raikou', L(
    'Cien años me llamó, y cien años le contesté con el trueno más fuerte que tenía. Pero un trueno no se oye a sí mismo: solo oye el eco que vuelve. Él gritaba hacia arriba y yo respondía hacia abajo, y nuestras voces nunca se cruzaron en el aire.',
    'For a hundred years he called me, and for a hundred years I answered with the loudest thunder I had. But thunder does not hear itself: it only hears the echo that returns. He shouted upward and I answered downward, and our voices never crossed in the air.',
  )),
  say('raikou', L(
    'No quiero consuelo, Eco: quiero que me demuestres que mi trueno puede llegar a alguien. La tormenta no se detiene: se enfrenta. Enfréntame.',
    'I want no comfort, Echo: I want you to show me that my thunder can reach someone. The storm does not stop: it is faced. Face me.',
  ), 'Determined'),
];

export const RAIKOU_INTRO = L(
  'Raikou abre las fauces y la plaza entera se llena de un trueno que nace del suelo.',
  'Raikou opens its jaws and the whole plaza fills with a thunder born of the ground.',
);

/** Tras el combate: la Brasa y el cierre del capítulo. Solo si has ganado. */
const RAIKOU_EMBER: Script = [
  flag('raikou_duel_done'),
  ember('raikou'),
  say('raikou', L(
    'Esta Brasa nace de mi tormenta más contenida: guarda la fuerza de un trueno que por fin ha sido oído. Llévala contigo. La tormenta no es el castigo del cielo: es su abrazo cuando no sabe decirlo.',
    'This Ember is born of my most restrained storm: it holds the strength of a thunder that has at last been heard. Carry it with you. The storm is not the sky\'s punishment: it is its embrace when it does not know how to say it.',
  )),
  say('raikou', L(
    'Dile al Cielo que lo oigo, y que bajaré hasta donde su voz llegue. Las seis voces ya se han dicho algo. Pero hay una séptima, Eco, que no es de ninguna llama ni de ningún rayo, y que se alimenta de que no os oigáis. Al sur, bajo las cenizas de la Aldea, algo ha empezado a callar.',
    'Tell the Sky that I hear it, and that I will descend as far as its voice reaches. The six voices have now said something to one another. But there is a seventh, Echo, that belongs to no flame and no bolt, and that feeds on your not hearing one another. To the south, beneath the ashes of the Village, something has begun to fall silent.',
  )),
  say('narrator', L(
    'En el corazón de Eldara, seis Brasas arden a la vez dentro del Eco, y por primera vez el mundo entero contiene la respiración. Lejos, bajo la Aldea de Ceniza, las ruinas de una torre quemada dejan de oír el viento. Sexta Brasa: ya están todas encendidas.',
    'In the heart of Eldara, six Embers burn at once within the Echo, and for the first time the whole world holds its breath. Far away, beneath the Ash Village, the ruins of a burned tower cease to hear the wind. Sixth Ember: all are now kindled.',
  )),
  flag('chapter9_done'),
];

export const RAIKOU_WON: Script = [
  say('raikou', L(
    'Has aguantado mi tormenta sin apagarte. Hacía un siglo que nadie me miraba a los ojos mientras tronaba.',
    'You have withstood my storm without going out. It has been a century since anyone looked me in the eyes while I thundered.',
  ), 'Happy'),
  ...RAIKOU_EMBER,
];

export const RAIKOU_LOST: Script = [
  say('raikou', L(
    'Has caído, pero la tormenta también se aquieta antes de volver a rugir. Aún no has aguantado mi trueno: la Brasa no se da a quien no lo ha aguantado. Levántate y vuelve cuando estés listo.',
    'You have fallen, but the storm also stills before it roars again. You have not yet withstood my thunder: the Ember is not given to those who have not withstood it. Rise and return when you are ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const RAIKOU_RETRY: Script = [
  say('raikou', L(
    'Vuelves a mi altar con el pelaje chamuscado. Eso ya es una respuesta. Que ruja otra vez la tormenta.',
    'You return to my altar with singed fur. That is already an answer. Let the storm roar again.',
  ), 'Determined'),
];

export const RAIKOU_AFTER: Script = [
  say('raikou', L(
    'Ve, Eco. Cuando el silencio te hable, recuerda que un trueno solo es lenguaje si alguien lo oye, y que ya no estás solo para oírlo.',
    'Go, Echo. When the silence speaks to you, remember that thunder is only language if someone hears it, and that you are no longer alone to hear it.',
  ), 'Happy'),
];
