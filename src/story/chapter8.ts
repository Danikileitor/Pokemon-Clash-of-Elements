import { ember, flag, L, say, type Script } from './types.ts';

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

// ---------------------------------------------------------------------------------------------------------------
// La Cumbre de la Tormenta: Centella (la Vigía), la prueba de los pararrayos y Zapdos
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar la meseta por primera vez. La Voz presenta la cumbre y Centella explica los pararrayos. */
export const TORMENTA_ARRIVAL: Script = [
  say('narrator', L(
    'La Cumbre de la Tormenta es una meseta de piedra negra bajo una lluvia que no cesa. En cada esquina, un pararrayos de bronce se alza hacia un cielo sin nubes que retumba; más allá, tras una doble verja, algo muy antiguo crepita en silencio.',
    'Storm Summit is a plateau of black stone beneath a rain that never ceases. At each corner, a bronze lightning rod rises toward a cloudless sky that rumbles; beyond it, behind a double gate, something very ancient crackles in silence.',
  )),
  say('centella', L(
    '¡Alto ahí, Eco! Soy Centella, Vigía del Rayo. Cierzo me envió a guardar la puerta de Zapdos hasta que alguien devuelva la corriente a la cumbre.',
    'Halt, Echo! I am Flash, Watcher of the Bolt. Gale sent me to guard Zapdos\'s door until someone returns the current to the summit.',
  ), 'Determined'),
  say('centella', L(
    'Los cuatro pararrayos llevan siglos desconectados. El rayo no da vueltas: zigzaguea. Empieza abajo, primero a un lado y luego al otro, y sube. Si te equivocas, la corriente se pierde y hay que empezar de nuevo.',
    'The four lightning rods have stood disconnected for centuries. Lightning does not circle: it zigzags. Begin below, first on one side and then the other, and climb. If you err, the current is lost and you must begin again.',
  )),
  say('hero', L('Abajo, un lado y el otro; luego arriba, un lado y el otro.', 'Below, one side and then the other; then above, one side and then the other.'), 'Determined'),
  flag('met_centella'),
];

/** Centella, antes de conectar los pararrayos. */
export const CENTELLA_HINT: Script = [
  say('centella', L(
    'Faltan pararrayos por conectar. Recuerda: abajo primero, y de un lado al otro. El rayo no perdona el desorden.',
    'Lightning rods are still to be connected. Remember: below first, and from one side to the other. Lightning does not forgive disorder.',
  )),
];

/** Con la verja abierta, Centella pide un último compás antes de dejarte pasar. */
export const CENTELLA_CHALLENGE: Script = [
  say('centella', L(
    'La corriente ha vuelto a subir y la verja está abierta. Pero Zapdos no recibe a quien no ha sentido mi chispa. Enséñame cómo luchas.',
    'The current has climbed again and the gate is open. But Zapdos does not receive those who have not felt my spark. Show me how you fight.',
  ), 'Determined'),
];

export const CENTELLA_WON: Script = [
  say('centella', L(
    'Luchas como el rayo: sin aviso y sin desvío. Pasa, Zapdos te espera. Y no te asustes del trueno: llega siempre después.',
    'You fight like lightning: without warning and without detour. Go on, Zapdos awaits you. And do not fear the thunder: it always arrives afterwards.',
  ), 'Happy'),
  flag('zapdos_trial_done'),
];

export const CENTELLA_LOST: Script = [
  say('centella', L(
    'Has caído, pero el rayo también se apaga antes de volver a caer. Todavía no: descansa y vuelve a hablarme cuando quieras otra prueba.',
    'You have fallen, but lightning also goes out before striking again. Not yet: rest and speak to me again when you want another trial.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const CENTELLA_RETRY: Script = [
  say('centella', L(
    'Otra vez bajo mi cielo. El rayo siempre vuelve al mismo sitio, dicen. ¡En guardia!',
    'Once more beneath my sky. Lightning always returns to the same place, they say. On guard!',
  ), 'Determined'),
];

export const CENTELLA_PASS: Script = [
  say('centella', L('Zapdos te espera en el altar. Que el rayo te guíe.', 'Zapdos awaits at the altar. May the bolt guide you.'), 'Happy'),
];

/** Zapdos, en su altar. Si aún no has pasado por Centella, no te recibe. */
export const ZAPDOS_WAIT: Script = [
  say('narrator', L(
    'Un ojo amarillo y fulgurante se abre sobre el altar, pero Zapdos no se mueve. Antes debe hablar su Vigía.',
    'A bright yellow eye opens upon the altar, but Zapdos does not move. Its Watcher must speak first.',
  )),
];

export const ZAPDOS_FIRST: Script = [
  say('narrator', L(
    'La lluvia se queda suspendida en el aire. Sobre el altar, un ave de plumas de relámpago despliega unas alas que chisporrotean como un cielo entero. Es Zapdos, el Trueno que Rasga el Cielo.',
    'The rain hangs suspended in the air. Upon the altar, a bird with feathers of lightning spreads wings that crackle like a whole sky. It is Zapdos, the Thunder that Tears the Sky.',
  )),
  say('zapdos', L(
    'Eco. Sentí tu paso desde el Mirador, y desde entonces el cielo ruge sin descanso. Conectaste mis pararrayos en el orden del rayo y pasaste por Centella.',
    'Echo. I felt your step from the Lookout, and since then the sky has roared without rest. You connected my lightning rods in the order of the bolt and passed Flash.',
  )),
  say('hero', L(
    'Suicune te manda decir que el trueno no es suyo ni de nadie de aquí. Dice que alguien lo está llamando.',
    'Suicune bids me say that the thunder is neither hers nor anyone\'s here. She says someone is calling it.',
  ), 'Determined'),
  say('zapdos', L(
    'Alguien lo llama... Soy yo. Cien años grité el nombre de Raikou al cielo para que la tormenta respondiera. El trueno no sabe esperar, Eco: llega siempre cuando el rayo ya se ha ido. Llamé tanto que olvidé escuchar.',
    'Someone calls it... It is I. For a hundred years I shouted Raikou\'s name to the sky so that the storm would answer. Thunder does not know how to wait, Echo: it always arrives when the bolt has already gone. I called so much that I forgot to listen.',
  )),
  say('zapdos', L(
    'No quiero tu eco: quiero tu centella. Un rayo no discute con el cielo: lo cruza. Muéstrame cómo cruzas.',
    'I do not want your echo: I want your spark. A bolt does not argue with the sky: it crosses it. Show me how you cross.',
  ), 'Determined'),
];

export const ZAPDOS_INTRO = L(
  'Zapdos abre las alas y la cumbre entera se ilumina con un relámpago blanco.',
  'Zapdos opens its wings and the whole summit is lit by a white flash of lightning.',
);

/** Tras el combate: la Brasa y el cierre del capítulo. Solo si has ganado. */
const ZAPDOS_EMBER: Script = [
  flag('zapdos_duel_done'),
  ember('zapdos'),
  say('zapdos', L(
    'Esta Brasa nace de mi trueno más hondo: no quema ni congela, pero nunca calla. Llévala contigo. El trueno no es el grito del cielo: es su memoria hablando en voz alta.',
    'This Ember is born of my deepest thunder: it does not burn or freeze, but it never falls silent. Carry it with you. Thunder is not the cry of the sky: it is its memory speaking aloud.',
  )),
  say('zapdos', L(
    'Dile a Raikou que el Cielo lo oye, y que esta vez esperaré su respuesta sin gritar. Al este del Prado Albor, donde la llanura se enciende sin nubes, él lleva tanto como yo esperando.',
    'Tell Raikou that the Sky hears him, and that this time I will wait for his answer without shouting. East of Dawn Meadow, where the plain kindles without clouds, he has waited as long as I have.',
  )),
  say('narrator', L(
    'Muy lejos, al este del Prado Albor, una llanura entera se enciende de relámpagos bajos sin que haya una sola nube. Quinta Brasa, una por encender.',
    'Far away, east of Dawn Meadow, a whole plain kindles with low lightning though there is not a single cloud. Fifth Ember, one still to kindle.',
  )),
  flag('chapter8_done'),
];

export const ZAPDOS_WON: Script = [
  say('zapdos', L(
    'Has cruzado mi cielo y no te has quemado. Hacía un siglo que nadie subía a mi cumbre para oírme sin huir.',
    'You have crossed my sky and not burned. It has been a century since anyone climbed my summit to hear me without fleeing.',
  ), 'Happy'),
  ...ZAPDOS_EMBER,
];

export const ZAPDOS_LOST: Script = [
  say('zapdos', L(
    'Has caído, pero el rayo también se apaga para volver a caer. Aún no has cruzado mi cielo: la Brasa no se da a quien no lo ha cruzado. Levántate y vuelve cuando estés listo.',
    'You have fallen, but lightning also goes out to strike again. You have not yet crossed my sky: the Ember is not given to those who have not crossed it. Rise and return when you are ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const ZAPDOS_RETRY: Script = [
  say('zapdos', L(
    'Vuelves a mi cumbre con el pelo de punta. Eso ya es una respuesta. Combatamos otra vez.',
    'You return to my summit with your fur on end. That is already an answer. Let us fight again.',
  ), 'Determined'),
];

export const ZAPDOS_AFTER: Script = [
  say('zapdos', L(
    'Ve, Eco. Cuando la tormenta te hable, recuerda que el rayo es agua que se olvidó de caer despacio, y el trueno es lo que queda de oírlo.',
    'Go, Echo. When the storm speaks to you, remember that lightning is water that forgot how to fall slowly, and thunder is what remains of hearing it.',
  ), 'Happy'),
];
