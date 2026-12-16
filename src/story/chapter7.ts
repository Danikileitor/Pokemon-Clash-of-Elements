import { ember, flag, L, say, type Script } from './types.ts';

/** Capítulo 7 · Suicune: la Orilla de la Aurora y el Santuario de la Aurora. */

/** Marea, la curandera de la Orilla. Tras la charla cura a todo el equipo. */
export const MAREA_FIRST: Script = [
  say('marea', L(
    'Shh, escucha: ¿oyes cómo llueve distinto aquí? Aquí la lluvia no cae, regresa. Soy Marea, y mi charco es de quien lo necesite.',
    'Shh, listen: do you hear how the rain falls differently here? Here the rain does not fall, it returns. I am Tide, and my pool belongs to whoever needs it.',
  ), 'Happy'),
  say('marea', L(
    'Métete en el agua, anda, que no muerde. Lo que duele se disuelve y lo que se disuelve vuelve a ser tuyo.',
    'Step into the water, go on, it does not bite. What hurts dissolves, and what dissolves becomes yours again.',
  )),
  flag('met_marea'),
];

export const MAREA_AGAIN: Script = [
  say('marea', L('Otra vez junto al agua. Ven, ven: el charco te echaba de menos.', 'Back by the water. Come, come: the pool missed you.'), 'Happy'),
];

export const MAREA_HEALED: Script = [
  say('marea', L(
    'Listo. El agua se lleva el cansancio y no pide nada a cambio. Hacia el norte, el lago guarda una sorpresa para quien sepa esperar.',
    'Done. The water carries off the weariness and asks for nothing in return. To the north, the lake keeps a surprise for whoever knows how to wait.',
  ), 'Happy'),
];

export const MAREA_FINE: Script = [
  say('marea', L(
    'No te falta nada: vienes seco de heridas. Guarda el chapuzón para cuando haga falta.',
    'You lack nothing: you come dry of wounds. Save the dip for when you need it.',
  )),
];

export const MAREA_FAILED: Script = [
  say('marea', L(
    'Hoy el agua no me escucha. Dale un momento, que cuando se calma vuelve sola.',
    'Today the water will not listen to me. Give it a moment, for when it calms it comes back on its own.',
  ), 'Worried'),
];

/** El oeste del Prado, cerrado hasta que el Eco haya oído a Articuno. */
export const ORILLA_BLOCKED: Script = [
  say('hero', L(
    'Al oeste, el aire huele a lluvia y la hierba se pierde en una bruma de agua. Antes debo oír a Articuno: su Brasa abrirá ese camino.',
    'To the west the air smells of rain and the grass is lost in a mist of water. I must hear Articuno first: its Ember will open that road.',
  ), 'Worried'),
];

/** Las tres compuertas, abiertas: el lago baja y asoma la calzada hacia el altar. */
export const COMPUERTAS_SOLVED: Script = [
  say('narrator', L(
    'La tercera rueda cede con un gorgoteo profundo. Las aguas se retiran en tres ondas largas y, entre ellas, asoma una calzada de piedra pulida que nadie había visto en siglos. Al otro lado, el altar espera.',
    'The third wheel gives way with a deep gurgle. The waters withdraw in three long ripples and, between them, a causeway of polished stone emerges that nobody has seen in centuries. On the far side, the altar waits.',
  )),
];

// ---------------------------------------------------------------------------------------------------------------
// El Santuario de la Aurora: Cala (la Vigía), la prueba de las compuertas y Suicune
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar la plaza por primera vez. La Voz presenta el lago y Cala explica las compuertas. */
export const AURORA_ARRIVAL: Script = [
  say('narrator', L(
    'El Santuario de la Aurora es un lago tan quieto que parece una pared de cristal verde. Al otro lado, sobre un altar de piedra pálida, algo se mueve despacio, como un reflejo que no ha decidido todavía a quién pertenece.',
    'Dawn Sanctuary is a lake so still it looks like a wall of green glass. On the far side, upon an altar of pale stone, something moves slowly, like a reflection that has not yet decided whom it belongs to.',
  )),
  say('cala', L(
    'Quieta, Eco. Soy Cala, Vigía de la Aurora. Ardan me envió a guardar la puerta de Suicune hasta que alguien baje el lago.',
    'Easy, Echo. I am Cove, Watcher of the Dawn. Ardan sent me to guard Suicune\'s door until someone lowers the lake.',
  ), 'Determined'),
  say('cala', L(
    'El agua no se empuja: se deja ir. Hay tres compuertas, una en cada orilla y otra entre los dos estanques. Gira las tres y el lago se retirará solo, y dejará a la vista el camino que sus antepasados cubrieron.',
    'Water is not pushed: it is let go. There are three sluices, one on each shore and another between the two ponds. Turn all three and the lake will withdraw by itself, and lay bare the road its ancestors covered.',
  )),
  say('hero', L('Tres ruedas, una en cada orilla y una entre los estanques.', 'Three wheels, one on each shore and one between the ponds.'), 'Determined'),
  flag('met_cala'),
];

/** Cala, antes de resolver las compuertas. */
export const CALA_HINT: Script = [
  say('cala', L(
    'Faltan compuertas por girar. Mira bien las orillas: el agua siempre deja una rueda donde hay una piedra que la espera.',
    'Sluices are still to be turned. Look closely at the shores: water always leaves a wheel where a stone waits for it.',
  )),
];

/** Con el lago bajo, Cala pide un último compás antes de dejarte pasar. */
export const CALA_CHALLENGE: Script = [
  say('cala', L(
    'El lago ha bajado y la calzada es tuya. Pero Suicune no recibe a quien no ha pisado mi orilla. Enséñame cómo luchas.',
    'The lake has fallen and the causeway is yours. But Suicune does not receive those who have not stepped upon my shore. Show me how you fight.',
  ), 'Determined'),
];

export const CALA_WON: Script = [
  say('cala', L(
    'Luchas como la corriente: sin ruido y sin pausa. Pasa, Suicune te espera. Y no pises fuerte: el agua oye hasta los pasos.',
    'You fight like the current: without noise and without pause. Go on, Suicune awaits you. And do not tread hard: water hears even footsteps.',
  ), 'Happy'),
  flag('suicune_trial_done'),
];

export const CALA_LOST: Script = [
  say('cala', L(
    'Has caído, pero el agua también retrocede antes de volver más grande. Todavía no: descansa y vuelve a hablarme cuando quieras otra prueba.',
    'You have fallen, but water also withdraws before returning greater. Not yet: rest and speak to me again when you want another trial.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const CALA_RETRY: Script = [
  say('cala', L(
    'Otra vez a mi orilla. La marea siempre vuelve a quien la espera. ¡En guardia!',
    'Back at my shore. The tide always returns to whoever waits for it. On guard!',
  ), 'Determined'),
];

export const CALA_PASS: Script = [
  say('cala', L('Suicune te espera en el altar. Que el agua te lleve.', 'Suicune awaits at the altar. May the water carry you.'), 'Happy'),
];

/** Suicune, en su altar. Si aún no has pasado por Cala, no te recibe. */
export const SUICUNE_WAIT: Script = [
  say('narrator', L(
    'Un ojo del color del mar al amanecer se abre sobre el altar, pero Suicune no se mueve. Antes debe hablar su Vigía.',
    'An eye the colour of the sea at dawn opens upon the altar, but Suicune does not move. Its Watcher must speak first.',
  )),
];

export const SUICUNE_FIRST: Script = [
  say('narrator', L(
    'El lago entero se queda en silencio. Sobre el altar, una bestia de crin larga y cristalina se incorpora sin hacer una sola onda en el agua. Es Suicune, la Aurora de las Aguas.',
    'The whole lake falls silent. Upon the altar, a beast with a long, crystalline mane rises without making a single ripple in the water. It is Suicune, the Aurora of the Waters.',
  )),
  say('suicune', L(
    'Eco. El agua me contó que venías, y la Escarcha me contó por qué. Bajaste mi lago sin romperlo y pasaste por Cala. Traes en el pelaje el olor del Alba, de la Caldera y de la cumbre.',
    'Echo. The water told me you were coming, and the Frost told me why. You lowered my lake without breaking it and passed Cove. You carry in your coat the scent of the Dawn, of the Caldera and of the summit.',
  )),
  say('hero', L(
    'Articuno te manda decir que la Escarcha te oye. Entei y Moltres ya se han oído.',
    'Articuno bids me say that the Frost hears you. Entei and Moltres have already heard each other.',
  ), 'Determined'),
  say('suicune', L(
    'La Escarcha me oye... Cien años recorrí cada orilla buscando su eco y creí que el silencio era una respuesta. El agua que corre no pregunta de dónde viene, pero se acuerda. Yo olvidé lo que recordaba.',
    'The Frost hears me... For a hundred years I walked every shore seeking its echo and believed that silence was an answer. Running water does not ask where it comes from, but it remembers. I forgot what I remembered.',
  )),
  say('suicune', L(
    'No quiero tus palabras: quiero tu corriente. El agua no discute con la roca; la acompaña hasta que cambian juntas. Muéstrame cómo acompañas.',
    'I want not your words: I want your current. Water does not argue with rock; it accompanies it until they change together. Show me how you accompany.',
  ), 'Determined'),
];

export const SUICUNE_INTRO = L(
  'Suicune agita su crin y el lago entero se cubre de una aurora verde y violeta.',
  'Suicune shakes her mane and the whole lake is covered in a green and violet aurora.',
);

/** Tras el combate: la Brasa y el cierre del capítulo. Solo si has ganado. */
const SUICUNE_EMBER: Script = [
  flag('suicune_duel_done'),
  ember('suicune'),
  say('suicune', L(
    'Esta Brasa nace de mi aurora más honda: no arde ni se hiela, y aun así entibia. Llévala contigo. El agua no se queda con nada: lo devuelve cambiado.',
    'This Ember is born of my deepest aurora: it neither burns nor freezes, and yet it warms. Carry it with you. Water keeps nothing: it returns everything changed.',
  )),
  say('suicune', L(
    'Dile a la Escarcha que la oigo, y que no vuelva a callar por mirar desde arriba. Y escucha, Eco: el trueno que rueda al este no es suyo ni mío. Alguien lo está llamando.',
    'Tell the Frost that I hear her, and that she must never again fall silent for watching from above. And listen, Echo: the thunder that rolls to the east is neither hers nor mine. Someone is calling it.',
  )),
  say('narrator', L(
    'Muy lejos, al este del Paso de los Vigías, un trueno sin nubes rueda sobre las montañas, más cerca que nunca. Cuarta Brasa, dos por encender.',
    'Far away, east of the Watchers\' Pass, thunder without clouds rolls across the mountains, closer than ever. Fourth Ember, two still to kindle.',
  )),
  flag('chapter7_done'),
];

export const SUICUNE_WON: Script = [
  say('suicune', L(
    'Has acompañado mi corriente y no te has dejado arrastrar. Hacía un siglo que nadie bajaba mi lago para oírme.',
    'You have accompanied my current and not let yourself be swept away. It has been a century since anyone lowered my lake to hear me.',
  ), 'Happy'),
  ...SUICUNE_EMBER,
];

export const SUICUNE_LOST: Script = [
  say('suicune', L(
    'Has caído, pero la ola también se rompe para volver a levantarse. Aún no has acompañado mi corriente: la Brasa no se da a quien no la ha cruzado. Levántate y vuelve cuando estés listo.',
    'You have fallen, but the wave also breaks to rise again. You have not yet accompanied my current: the Ember is not given to those who have not crossed it. Rise and return when you are ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const SUICUNE_RETRY: Script = [
  say('suicune', L(
    'Vuelves a mi orilla con la sal en los ojos. Eso ya es una respuesta. Combatamos otra vez.',
    'You return to my shore with salt in your eyes. That is already an answer. Let us fight again.',
  ), 'Determined'),
];

export const SUICUNE_AFTER: Script = [
  say('suicune', L(
    'Ve, Eco. Cuando el trueno te hable, recuerda que el rayo es agua que se olvidó de caer despacio.',
    'Go, Echo. When the thunder speaks to you, remember that lightning is water that forgot how to fall slowly.',
  ), 'Happy'),
];
