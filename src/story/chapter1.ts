import { flag, L, say, type Script } from './types.ts';

/** Capítulo 1 — «El Eco del Prado». Tono épico; `{hero}` es el mote del protagonista. */

export const PROLOGUE: Script = [
  say('narrator', L(
    'Antes del primer nombre hubo seis llamas, seis vientos, seis mareas.\nEldara respiraba por ellas.',
    'Before the first name there were six flames, six winds, six tides.\nEldara breathed through them.',
  )),
  say('narrator', L(
    'En el cielo, tres Aves: la Llama del Alba, la Escarcha Eterna, el Trueno que Rasga las Nubes.\nEn la tierra, tres Bestias: el Volcán que Camina, la Aurora de las Aguas, la Tormenta Encarnada.',
    'In the sky, three Birds: the Flame of Dawn, the Eternal Frost, the Thunder that Tears the Clouds.\nOn the earth, three Beasts: the Walking Volcano, the Dawn of the Waters, the Storm Made Flesh.',
  )),
  say('narrator', L(
    'Mientras se escucharon, el mundo fue uno.\nLos ríos cantaron. Las estaciones giraron.\nLos viejos lo llamaron la Armonía.',
    'While they listened to one another, the world was one.\nRivers sang. Seasons turned.\nThe elders called it the Harmony.',
  )),
  say('narrator', L(
    'Entonces llegó el Día Partido.\nUna palabra dura. Otra, más dura.\nY el cielo se abrió de horizonte a horizonte.',
    'Then came the Broken Day.\nOne harsh word. Another, harsher.\nAnd the sky split from horizon to horizon.',
  )),
  say('narrator', L(
    'El fuego, la escarcha y el trueno cayeron a la vez sobre Eldara.\nDesde aquel día, los Seis no han vuelto a oírse.',
    'Fire, frost and thunder fell upon Eldara all at once.\nSince that day, the Six have never heard each other again.',
  )),
  say('narrator', L(
    'Aquella misma hora, en un prado del norte, un cascarón se rompió.',
    'In that very hour, in a meadow of the north, an eggshell cracked.',
  )),
  say('narrator', L(
    'Esta es la historia del choque de los elementos.\nY de quien nació para escucharlo.',
    'This is the tale of the clash of the elements.\nAnd of the one born to hear it.',
  )),
  // El despertar
  say('hero', L('…¿Qué ha sido eso?', '…What was that?'), 'Surprised'),
  say('hero', L(
    'Algo late dentro de mí. Y no es mi corazón.',
    'Something is beating inside me. And it is not my heart.',
  ), 'Worried'),
  say('hero', L(
    'Es como si el mundo entero respirase… y yo pudiera oír cómo.',
    'It is as if the whole world were breathing… and I could hear how.',
  ), 'Inspired'),
  say('hero', L(
    'Hay alguien esperando junto al camino. Debería acercarme y pulsar [[E]] para hablarle.',
    'Someone is waiting by the path. I should go to them and press [[E]] to talk.',
  ), 'Determined'),
  flag('prologue_done'),
];

export const ASKA_FIRST: Script = [
  say('aska', L('Así que has despertado. Te esperaba, {hero}.', 'So you have awakened. I was waiting for you, {hero}.')),
  say('hero', L('¿Me conoces?', 'You know me?'), 'Surprised'),
  say('aska', L(
    'Conozco la hora en que naciste. Naciste con el cielo roto: el Día Partido te vio salir del cascarón.',
    'I know the hour you were born. You were born with the sky broken: the Broken Day watched you leave your shell.',
  )),
  say('aska', L(
    'Lo que late dentro de ti se llama el Eco. Es el único oído que le queda al mundo.',
    'What beats inside you is called the Echo. It is the only ear the world has left.',
  )),
  {
    kind: 'choice',
    prompt: L('¿Qué respondes?', 'What do you answer?'),
    options: [
      {
        text: L('¿Qué es el Eco?', 'What is the Echo?'),
        then: [
          say('aska', L(
            'Una resonancia con los seis elementos a la vez. Quien la lleva puede oír a los Guardianes… y a veces hacerse oír por ellos.',
            'A resonance with all six elements at once. Whoever carries it can hear the Guardians… and sometimes make themselves heard.',
          )),
          say('aska', L(
            'Y quien se acerca a ti siente el mundo en armonía. Por eso los Pokémon querrán caminar a tu lado.',
            'And whoever draws near you feels the world in harmony. That is why Pokémon will want to walk at your side.',
          )),
        ],
      },
      {
        text: L('Yo no pedí esto.', 'I never asked for this.'),
        then: [
          say('hero', L('Yo no pedí esto.', 'I never asked for this.'), 'Sad'),
          say('aska', L(
            'Nadie pide el trueno. Pero el trueno llega, y el sabio aprende a nombrarlo.',
            'No one asks for thunder. But thunder comes, and the wise learn to name it.',
          )),
          say('aska', L(
            'Tu Eco hace que quien se acerca sienta el mundo en armonía. Con él, otros Pokémon querrán caminar a tu lado.',
            'Your Echo makes those who draw near feel the world in harmony. Because of it, other Pokémon will want to walk at your side.',
          )),
        ],
      },
    ],
  },
  say('aska', L(
    'Escúchame bien. Al norte, pasados los pastos altos, hay un Círculo de Piedra. Allí el Eco puede despertar del todo. Llega antes del anochecer.',
    'Listen well. To the north, past the tall grass, stands a Circle of Stone. There the Echo may awaken fully. Reach it before nightfall.',
  ), 'Determined'),
  say('aska', L(
    'El prado está inquieto: el Día Partido aún respira en cada hierba. Si te cierran el paso, lucha, y recluta a quien te respete. Ceniza tras la llama, fruto tras la ceniza.',
    'The meadow is restless: the Broken Day still breathes in every blade of grass. If they bar your way, fight, and recruit those who respect you. Ash after flame, fruit after ash.',
  )),
  flag('met_aska'),
];

export const ASKA_REMINDER: Script = [
  say('aska', L(
    'Al norte, {hero}. El Círculo de Piedra no esperará a un corazón que duda.',
    'To the north, {hero}. The Circle of Stone will not wait for a hesitant heart.',
  ), 'Determined'),
];

export const BOREAL_FIRST: Script = [
  say('boreal', L(
    '¡Eh, tú! ¡Quieto! ¡No, ve, pero escúchame primero!',
    'Hey, you! Stop! No, go, but hear me out first!',
  ), 'Worried'),
  say('boreal', L(
    'Soy Boreal. Corro las corrientes entre el cielo y el suelo, y hoy han cambiado. Hay luces en el Círculo de Piedra, más frías de lo que deberían. Algo se ha encendido.',
    'I am Boreal. I ride the currents between sky and ground, and today they have changed. There are lights over the Circle of Stone, colder than they should be. Something has awakened.',
  )),
  say('hero', L('El Círculo… Aska me manda allí.', 'The Circle… Aska is sending me there.'), 'Determined'),
  say('boreal', L(
    '¡Entonces, viento a favor! Un consejo de explorador: la barra de arriba te dice quién actúa y cuándo. Los rápidos mandan.',
    'Then fly with the wind at your back! An explorer’s tip: the bar at the top tells you who acts and when. The swift lead.',
  ), 'Happy'),
  say('boreal', L(
    'Y mira las caras: cuando un compañero pone gesto de dolor, ya no aguanta mucho. Mejor un cambio a tiempo que un héroe en el suelo. ¡Vuela!',
    'And watch their faces: when a companion winces in pain, they cannot take much more. Better a swap in time than a hero on the ground. Fly!',
  )),
  flag('met_boreal'),
];

export const BOREAL_AGAIN: Script = [
  say('boreal', L(
    'Norte, norte, norte. Las corrientes no se detienen. ¡Y tú tampoco!',
    'North, north, north. The currents never stop. And neither should you!',
  ), 'Happy'),
];

/** Al pisar el Círculo de Piedra: la visión y el cierre del capítulo. */
export const CIRCLE_VISION: Script = [
  say('hero', L('Las piedras… zumban.', 'The stones… they hum.'), 'Surprised'),
  say('narrator', L(
    'El Eco se enciende. {hero} deja de oír el prado.',
    'The Echo ignites. {hero} no longer hears the meadow.',
  )),
  say('narrator', L(
    'Seis luces cuelgan sobre Eldara: tres en lo alto, tres en lo hondo.\nFuego, escarcha y trueno arriba. Fuego, aguas y tormenta abajo.',
    'Six lights hang over Eldara: three on high, three below.\nFire, frost and thunder above. Fire, waters and storm beneath.',
  )),
  say('narrator', L(
    'Se miran. Se gritan.\nY ninguna oye a la otra.',
    'They face one another. They cry out.\nAnd not one hears the other.',
  )),
  say('narrator', L(
    'Entonces una voz sin nombre, tan antigua como la primera llama, dice una sola frase:',
    'Then a nameless voice, as old as the first flame, speaks a single sentence:',
  )),
  say('narrator', L(
    '«Hablan todos a la vez, y por eso nadie escucha.\nEscucha tú.»',
    '“They all speak at once, and so no one listens.\nYou, listen.”',
  )),
  flag('circle_reached'),
  say('aska', L('{hero}. Lo has visto.', '{hero}. You have seen it.'), 'Worried'),
  say('hero', L('Eran seis. Se estaban… llamando.', 'There were six. They were… calling out.'), 'Worried'),
  say('aska', L(
    'Los Seis Guardianes. Hace un siglo que no se oyen.',
    'The Six Guardians. It has been a century since they heard one another.',
  )),
  say('aska', L(
    'Eres el Eco, {hero}. Sal del Prado. Busca a las Aves y a las Bestias, a los de arriba y a los de abajo. Hazles oír lo que ya no pueden decirse.',
    'You are the Echo, {hero}. Leave the Meadow. Seek the Birds and the Beasts, those above and those below. Make them hear what they can no longer tell each other.',
  ), 'Determined'),
  say('aska', L(
    'Yo guardaré el Prado. Tú guardarás el mundo.',
    'I will keep the Meadow. You will keep the world.',
  )),
  flag('chapter1_done'),
  say('narrator', L(
    'Aquí termina el primer capítulo.\nEldara es mucho mayor que este prado… y pronto la recorrerás.',
    'Here the first chapter ends.\nEldara is far greater than this meadow… and soon you will walk it.',
  )),
  say('narrator', L('Continuará…', 'To be continued…')),
];

export const ASKA_AFTER: Script = [
  say('aska', L(
    'La niebla del camino del sur se ha alzado, {hero}. El del este aún duerme. Pronto se abrirá. Pronto.',
    'The mist on the southern road has lifted, {hero}. The eastern one still sleeps. It will open soon. Soon.',
  )),
  say('aska', L(
    'Mientras tanto, fortalece a tu equipo. El Eco no se gana con prisas.',
    'In the meantime, strengthen your team. The Echo is not won in haste.',
  ), 'Determined'),
];

/** Garra, el mercader del Prado. Tras la charla se abre su tienda. */
export const GARRA_FIRST: Script = [
  say('garra', L(
    '¡Viajero! Me llaman Garra, mercader de todo lo que el Día Partido dejó caer.',
    'Traveler! They call me Claw, merchant of everything the Broken Day let fall.',
  ), 'Happy'),
  say('garra', L(
    'Cada pelea suelta esquirlas, {hero}. Yo las cambio por pociones, bayas y lo que haga falta.',
    'Every fight scatters shards, {hero}. I trade them for potions, berries, and whatever you may need.',
  )),
  say('garra', L(
    'Y si traes hojas, plumas o arena, mi taller las convierte en medicina. El mundo está roto; alguien tiene que remendarlo.',
    'And if you bring leaves, feathers or sand, my workshop turns them into medicine. The world is broken; someone has to mend it.',
  )),
  flag('met_garra'),
];

export const GARRA_AGAIN: Script = [
  say('garra', L('¡Otra vez por aquí! Mira qué tengo hoy.', 'Back again! See what I have today.'), 'Happy'),
];

/** Savia, la curandera del Prado. Tras la charla cura a todo el equipo. */
export const SAVIA_FIRST: Script = [
  say('savia', L(
    'Ven, ven. Se te nota el cansancio en el pelaje, {hero}. Soy Savia, y cuido de lo que el Día Partido hiere.',
    'Come, come. The weariness shows in your fur, {hero}. I am Sap, and I tend what the Broken Day wounds.',
  ), 'Happy'),
  say('savia', L(
    'Mi savia no cura el miedo ni la prisa, pero sí las heridas. Descansa un momento: yo me ocupo de tu equipo.',
    'My sap cannot mend fear or haste, but it mends wounds. Rest a moment: I will look after your team.',
  )),
  flag('met_savia'),
];

export const SAVIA_AGAIN: Script = [
  say('savia', L('Otra vez por aquí. Siéntate; tu equipo lo agradecerá.', 'Back again. Sit; your team will be grateful.'), 'Happy'),
];

/** Tras curar al equipo. */
export const SAVIA_HEALED: Script = [
  say('savia', L(
    'Ya está. Todos respiráis con calma otra vez. Que el camino os sea corto y la vuelta, larga.',
    'There. You all breathe calmly again. May the road be short and the return long.',
  ), 'Happy'),
];

/** Si el equipo no necesitaba nada. */
export const SAVIA_FINE: Script = [
  say('savia', L(
    'No hay herida que cuidar: tu equipo está en plena forma. Guarda mi savia para cuando la necesites.',
    'There is no wound to tend: your team is in fine shape. Save my sap for when you need it.',
  )),
];

/** Si la curación falla (sin conexión, por ejemplo). */
export const SAVIA_FAILED: Script = [
  say('savia', L(
    'Mi savia no responde ahora mismo. Inténtalo de nuevo dentro de un momento.',
    'My sap will not answer right now. Try again in a moment.',
  ), 'Worried'),
];
