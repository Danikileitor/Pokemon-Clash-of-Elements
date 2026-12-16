import { ember, flag, L, say, type Script } from './types.ts';

/** Capítulo 4 · Moltres: el Risco del Alba y el Santuario del Alba. */

/** Heliana, la curandera del Risco. Tras la charla cura a todo el equipo. */
export const HELIANA_FIRST: Script = [
  say('heliana', L(
    'Buenos días, viajero. Aquí siempre lo son: el sol llega primero a este risco y se queda a dormir en mis pétalos.',
    'Good morning, traveller. It always is here: the sun reaches this cliff first and stays to sleep in my petals.',
  ), 'Happy'),
  say('heliana', L(
    'Me llaman Heliana. Cuido el campamento del Alba. Déjame que mire cómo venís; el camino hasta aquí no perdona a nadie.',
    'They call me Heliana. I keep the Dawn camp. Let me see how you fare; the road up here forgives no one.',
  )),
  flag('met_heliana'),
];

export const HELIANA_AGAIN: Script = [
  say('heliana', L('Otra vez por aquí. Ven a la luz, que te veo.', 'Back again. Come into the light, so I can see you.'), 'Happy'),
];

export const HELIANA_HEALED: Script = [
  say('heliana', L(
    'Ya está. Un poco de sol bien repartido arregla casi todo. Sube con la frente alta.',
    'There. A little sun, well shared, mends almost anything. Climb with your head held high.',
  ), 'Happy'),
];

export const HELIANA_FINE: Script = [
  say('heliana', L(
    'No hay sombra en vosotros: ya venís curados. Guarda mi sol para cuando haga falta.',
    'There is no shadow on you: you are already well. Keep my sun for when it is needed.',
  )),
];

export const HELIANA_FAILED: Script = [
  say('heliana', L(
    'Hoy una nube se ha cruzado en mi luz. Vuelve a intentarlo en un momento.',
    'Today a cloud has crossed my light. Try again in a moment.',
  ), 'Worried'),
];

/** Garra, otra vez: sube a lugares a los que nadie le ha pedido que suba. */
export const GARRA_ALBA: Script = [
  say('garra', L(
    '¡{hero}! No me mires así: el camino llegaba hasta aquí y un mercader sigue los caminos. Es casi una ley.',
    '{hero}! Do not look at me like that: the road came this far and a merchant follows roads. It is almost a law.',
  ), 'Happy'),
  say('garra', L(
    'Los que suben al Santuario compran mucho antes y más todavía al bajar. Cuestión de nervios. Mira mi mostrador.',
    'Those who climb to the Sanctuary buy a lot on the way up and even more on the way down. A matter of nerves. See my counter.',
  )),
  flag('met_garra_alba'),
];

export const GARRA_ALBA_AGAIN: Script = [
  say('garra', L('Hoy tengo vistas al amanecer incluidas en el precio. Gratis, claro.', 'Today I have the dawn view included in the price. Free, of course.'), 'Happy'),
];

/** El camino del oeste de la Aldea sigue cerrado hasta que el Paso de los Vigías ha hablado. */
export const WEST_BLOCKED: Script = [
  say('hero', L(
    'El camino del oeste huele a humo y a aurora, pero una niebla lo guarda aún. Todavía no es la hora de subir.',
    'The western road smells of smoke and dawn, but a mist still guards it. It is not yet time to climb.',
  ), 'Worried'),
];

// ---------------------------------------------------------------------------------------------------------------
// El Santuario del Alba: Ascua (la Vigía), la prueba de los braseros y Moltres
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar la plaza por primera vez. La Voz presenta el santuario y Ascua sale al paso. */
export const SANCTUARY_ARRIVAL: Script = [
  say('narrator', L(
    'El sol llega aquí antes que a ningún otro lugar del mundo. Cuatro braseros de piedra, apagados, aguardan en las esquinas de la plaza, y más allá, tras una doble verja de hierro, algo respira calor.',
    'The sun reaches this place before any other in the world. Four stone braziers, cold, wait at the corners of the plaza, and beyond a double iron gate something breathes heat.',
  )),
  say('ascua', L(
    'Alto, Eco. Soy Ascua, Vigía del Alba. Cierzo me envió a guardar la puerta de Moltres hasta que alguien digno la abra.',
    'Halt, Echo. I am Blaze, Watcher of the Dawn. Gale sent me to guard Moltres\' door until someone worthy opens it.',
  ), 'Determined'),
  say('ascua', L(
    'La llama no se pide: se enciende. Son cuatro braseros y un solo orden, el del sol. Nace por el sureste, sube hasta el noreste, cruza el cielo hacia el noroeste y se pone en el suroeste. Enciéndelos así, uno tras otro, y la puerta se abrirá.',
    'The flame is not asked for: it is lit. Four braziers and a single order, the sun\'s. It rises in the southeast, climbs to the northeast, crosses the sky to the northwest and sets in the southwest. Light them so, one after another, and the gate will open.',
  )),
  say('ascua', L(
    'Y ojo: si te equivocas en el orden, las llamas se apagan y empiezas de cero. El sol no perdona un atardecer antes de tiempo.',
    'And mind this: if you get the order wrong, the flames die and you start over. The sun does not forgive a sunset before its time.',
  )),
  say('hero', L('Sureste, noreste, noroeste, suroeste. Como el sol.', 'Southeast, northeast, northwest, southwest. Like the sun.'), 'Determined'),
  flag('met_ascua'),
];

/** Ascua, antes de que enciendas los braseros. */
export const ASCUA_HINT: Script = [
  say('ascua', L(
    'Sureste, noreste, noroeste, suroeste: así recorre el cielo el sol. Los braseros están en las cuatro esquinas de la plaza.',
    'Southeast, northeast, northwest, southwest: so the sun crosses the sky. The braziers stand at the four corners of the plaza.',
  )),
];

/** Los cuatro braseros, encendidos en orden. */
export const BRASEROS_SOLVED: Script = [
  say('narrator', L(
    'La cuarta llama prende y las cuatro se estiran hacia el cielo hasta unirse en una sola columna dorada. La doble verja gime, cede y se abre. Detrás, el aire tiembla.',
    'The fourth flame catches and all four stretch toward the sky until they join in a single golden column. The double gate groans, gives way and opens. Behind it, the air trembles.',
  )),
];

/** Con la verja abierta, Ascua pide un último compás antes de dejarte pasar. */
export const ASCUA_CHALLENGE: Script = [
  say('ascua', L(
    'Las cuatro llamas en orden. Alguien que sabe esperar su turno... Aun así, Moltres no recibe a quien no ha volado conmigo. Muéstrame cómo luchas.',
    'All four flames in order. Someone who knows how to wait their turn... Even so, Moltres does not receive those who have not flown with me. Show me how you fight.',
  ), 'Determined'),
];

export const ASCUA_WON: Script = [
  say('ascua', L(
    'Has volado más alto de lo que esperaba. Cierzo tenía razón: el viento ya sabe tu nombre. Pasa, Moltres te espera.',
    'You flew higher than I expected. Gale was right: the wind already knows your name. Go on, Moltres awaits you.',
  ), 'Happy'),
  flag('moltres_trial_done'),
];

export const ASCUA_LOST: Script = [
  say('ascua', L(
    'Has caído, pero tus ojos no se han apagado. Moltres no recibe a quien no ha volado conmigo hasta el final. Recupera el aliento y vuelve a hablarme cuando estés listo.',
    'You fell, but your eyes have not gone out. Moltres does not receive those who have not flown with me to the end. Catch your breath and speak to me again when you are ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const ASCUA_RETRY: Script = [
  say('ascua', L(
    'Vuelves a mi viento. Bien: la llama que se levanta arde más clara. ¡Otra vez!',
    'You return to my wind. Good: a flame that rises burns clearer. Once more!',
  ), 'Determined'),
];

export const ASCUA_PASS: Script = [
  say('ascua', L('Moltres te espera arriba. Que el alba te acompañe.', 'Moltres awaits above. May the dawn go with you.'), 'Happy'),
];

/** Moltres, en su altar. Si aún no has pasado por Ascua, no te recibe. */
export const MOLTRES_WAIT: Script = [
  say('narrator', L(
    'Una mirada de fuego se posa sobre ti, pero Moltres no se mueve. Antes debe hablar su Vigía.',
    'A gaze of fire settles on you, but Moltres does not move. Its Watcher must speak first.',
  )),
];

export const MOLTRES_FIRST: Script = [
  say('narrator', L(
    'En lo alto del altar, un ave de plumas de ascua despliega las alas y el santuario entero se tiñe de oro. Es Moltres, la Llama que Despierta el Alba.',
    'High on the altar, a bird with feathers of embers spreads its wings and the whole sanctuary turns gold. It is Moltres, the Flame that Wakes the Dawn.',
  )),
  say('moltres', L(
    'Eco. Has encendido mis cuatro llamas en el orden del sol, y mi Vigía te ha dejado pasar. Ahora solo falta lo que ninguna llama puede ver de lejos.',
    'Echo. You have lit my four flames in the sun\'s order, and my Watcher has let you pass. Now only what no flame can see from afar remains.',
  )),
  say('moltres', L(
    'Hace un siglo, Entei y yo compartíamos el fuego del mundo: él lo guardaba bajo la tierra y yo, sobre ella. Un día dejamos de oírnos. Quiero saber si tú, que dices escuchar, sabes también resistir.',
    'A century ago, Entei and I shared the fire of the world: he kept it beneath the earth and I above. One day we stopped hearing each other. I wish to know whether you, who claim to listen, also know how to endure.',
  )),
  say('moltres', L('Arde conmigo. Muéstrame tu llama.', 'Burn with me. Show me your flame.'), 'Determined'),
];

export const MOLTRES_INTRO = L(
  'Moltres despliega las alas y el santuario se enciende de oro.',
  'Moltres spreads its wings and the sanctuary blazes gold.',
);

/** Tras el combate: la Brasa y el cierre del capítulo. Ganes o pierdas, la historia sigue. */
const MOLTRES_EMBER: Script = [
  flag('moltres_duel_done'),
  ember('moltres'),
  say('moltres', L(
    'Esta Brasa es un trozo de mi alba. Llévala al lugar donde el Eco calla y te recordará que el fuego no se hereda: se cuida.',
    'This Ember is a piece of my dawn. Carry it to where the Echo falls silent and it will remind you that fire is not inherited: it is tended.',
  )),
  say('moltres', L(
    'Entei, al sur, te espera. Dile que la Llama del Alba aún lo oye. Si él me oye a mí, el resto vendrá solo.',
    'Entei, to the south, awaits you. Tell him the Flame of the Dawn still hears him. If he hears me, the rest will follow.',
  )),
  say('narrator', L(
    'Al sur de la Aldea de Ceniza, bajo la roca, algo antiguo se mueve: un paso lento y enorme, como el de un volcán que camina. Primera Brasa, cinco por encender.',
    'South of the Ash Village, beneath the rock, something ancient stirs: a slow, enormous step, like that of a walking volcano. First Ember, five still to kindle.',
  )),
  flag('chapter4_done'),
];

export const MOLTRES_WON: Script = [
  say('moltres', L(
    'Fuego que resiste, fuego que escucha. Has ardido a mi lado sin quemarte. Es más de lo que muchos logran en un siglo.',
    'Fire that endures, fire that listens. You have burned at my side without being scorched. It is more than many achieve in a century.',
  ), 'Happy'),
  ...MOLTRES_EMBER,
];

export const MOLTRES_LOST: Script = [
  say('moltres', L(
    'Has caído, pero la ceniza también es fuego: solo duerme. Aún no es tu Brasa. Levántate y vuelve a hablarme cuando tu llama esté lista.',
    'You have fallen, but ash is fire too: it only sleeps. It is not yet your Ember. Rise and speak to me again when your flame is ready.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const MOLTRES_RETRY: Script = [
  say('moltres', L(
    'Vuelves a mi alba. El fuego que se levanta arde más claro. Combatamos otra vez.',
    'You return to my dawn. Fire that rises burns clearer. Let us fight again.',
  ), 'Determined'),
];

export const MOLTRES_AFTER: Script = [
  say('moltres', L(
    'Ve con el alba a la espalda, Eco. Cuando el mundo calle, enciende la primera Brasa.',
    'Go with the dawn at your back, Echo. When the world falls silent, kindle the first Ember.',
  ), 'Happy'),
];
