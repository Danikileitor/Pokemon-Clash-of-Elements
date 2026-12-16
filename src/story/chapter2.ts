import { flag, L, say, type Script } from './types.ts';

/** Capítulo 2 · La Aldea de Ceniza: el primer pueblo de la Manada de las Brasas y la voz de Entei. */

/** Al cruzar el umbral de la Aldea por primera vez. */
export const BRASA_INTRO: Script = [
  say('narrator', L(
    'Al sur del Prado, donde la niebla se alza, hay una aldea construida sobre las cenizas de una torre.\nLa llaman Aldea de Ceniza. Sus braseros no se han apagado en cien años.',
    'South of the Meadow, where the mist lifts, a village stands upon the ashes of a tower.\nThey call it the Ashen Village. Its braziers have not gone out in a hundred years.',
  )),
  say('brasa', L(
    '¡Eh! ¡Tú! ¿Eres el del Eco? ¡Boreal pasó gritándolo por encima de los tejados!',
    'Hey! You! Are you the one with the Echo? Boreal flew over the rooftops shouting about you!',
  ), 'Happy'),
  say('brasa', L(
    'Soy Brasa. Aquí todos miramos al suelo, porque el suelo es lo que quedó cuando todo ardió. ¡Y aún está caliente!',
    'I am Ember. Here we all look to the ground, because the ground is what remained when everything burned. And it is still warm!',
  )),
  {
    kind: 'choice',
    prompt: L('¿Qué respondes?', 'What do you answer?'),
    options: [
      {
        text: L('Busco a quien dirige la Manada.', 'I seek whoever leads the Pack.'),
        then: [
          say('brasa', L(
            '¡Ardan! Está junto al Altar de la Llama, en la plaza. Pero antes… cuidado con Lumen.',
            'Ardan! He is by the Altar of the Flame, in the square. But first… beware of Lumen.',
          ), 'Worried'),
        ],
      },
      {
        text: L('¿Quién es Lumen?', 'Who is Lumen?'),
        then: [
          say('brasa', L(
            'Un Eevee que nació la misma hora que tú. Dice que el Día Partido le dejó algo dentro y que nadie se lo cree.',
            'An Eevee born the very hour you were. He says the Broken Day left something inside him and no one believes it.',
          ), 'Worried'),
        ],
      },
    ],
  },
  say('brasa', L(
    'Lumen ha oído lo del Eco y no le ha sentado bien. Está en la plaza. Yo que tú le plantaría cara. ¡Con cariño, eh!',
    'Lumen has heard about the Echo and did not take it well. He is in the square. If I were you I would stand up to him. Kindly, mind you!',
  ), 'Happy'),
  flag('met_brasa'),
];

export const BRASA_AGAIN: Script = [
  say('brasa', L(
    'La plaza está al sur, siguiendo el camino. Si oyes chispas, es Lumen, que se enfada.',
    'The square lies south along the path. If you hear sparks, that is Lumen, getting cross.',
  ), 'Happy'),
];

/** Lumen reta al protagonista (el duelo empieza al terminar este guion). */
export const LUMEN_FIRST: Script = [
  say('lumen', L(
    'Así que tú eres el Eco. Pequeño. Esperaba algo con más lumbre.',
    'So you are the Echo. Small. I expected something with more fire.',
  ), 'Angry'),
  say('lumen', L(
    'Yo también rompí el cascarón el Día Partido, {hero}. Yo también oí el cielo romperse. Y a mí nadie me ha llamado «Eco».',
    'I too broke my shell on the Broken Day, {hero}. I too heard the sky split. And no one has called me “the Echo”.',
  )),
  say('hero', L('No elegí esto. Solo… ocurrió.', 'I did not choose this. It simply… happened.'), 'Worried'),
  say('lumen', L(
    'Nadie elige. Pero si vas a cargar con seis Guardianes, demuéstrame que puedes cargar contigo. ¡En guardia!',
    'No one chooses. But if you are to carry six Guardians, show me you can carry yourself. On guard!',
  ), 'Determined'),
];

export const LUMEN_WON: Script = [
  say('lumen', L(
    '…Entiendo. No ganas por fuerza: ganas porque escuchas. Eso no se finge.',
    '…I see. You do not win by strength: you win because you listen. That cannot be faked.',
  ), 'Surprised'),
  say('lumen', L(
    'Ve con Ardan. Dile que Lumen te ha dado su permiso. Y {hero}… no te rindas con los de arriba. Yo ya lo hice.',
    'Go to Ardan. Tell him Lumen gave you his leave. And {hero}… do not give up on those above. I already did.',
  ), 'Sad'),
  flag('lumen_duel_done'),
];

export const LUMEN_LOST: Script = [
  say('lumen', L(
    'Esto no ha sido un fracaso, sino una pregunta. El Eco tembló, pero no se rompió. Descansa y vuelve cuando quieras otra respuesta: hasta que no me convenzas, Ardan no hablará contigo.',
    'This was not a failure but a question. The Echo trembled, yet did not break. Rest and return when you want another answer: until you convince me, Ardan will not speak with you.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const LUMEN_RETRY: Script = [
  say('lumen', L(
    '¿Otra vez? Bien. Un Eco que insiste ya está a medio camino. ¡En guardia!',
    'Again? Good. An Echo that insists is already halfway there. On guard!',
  ), 'Determined'),
];

export const LUMEN_AGAIN: Script = [
  say('lumen', L(
    'Ardan te espera junto al Altar. No dejes que la llama espere a nadie.',
    'Ardan awaits you by the Altar. Do not keep the flame waiting for anyone.',
  ), 'Determined'),
];

/** Ardan antes de que el protagonista se haya medido con Lumen. */
export const ARDAN_WAIT: Script = [
  say('ardan', L(
    'Eres joven para llevar un mundo a cuestas. Pero antes de hablar conmigo, habla con ese cachorro orgulloso de ahí.',
    'You are young to carry a world on your back. But before you speak with me, speak with that proud pup over there.',
  )),
  say('ardan', L(
    'Quien no sabe medirse no sabe escuchar.',
    'One who cannot measure oneself cannot listen.',
  ), 'Determined'),
];

export const ARDAN_FIRST: Script = [
  say('ardan', L(
    'Lumen te ha dado su paso, y eso vale más que mi bendición. Soy Ardan, Alfa de la Manada de las Brasas.',
    'Lumen has given you his leave, and that is worth more than my blessing. I am Ardan, Alpha of the Pack of Embers.',
  )),
  say('ardan', L(
    'Esta aldea se levantó sobre la Torre Ceniza, donde tres Pokémon sin nombre murieron entre llamas. Una llama sagrada los devolvió a la vida: Entei, Suicune y Raikou.',
    'This village rose upon the Ashen Tower, where three nameless Pokémon died in flames. A sacred flame gave them life again: Entei, Suicune and Raikou.',
  )),
  say('ardan', L(
    'Las Aves dicen que lo nacido del fuego ajeno no puede sostener el mundo. Nosotros decimos que quien nunca ha pisado la ceniza no sabe lo que sostiene.',
    'The Birds say that what is born of another’s fire cannot hold up the world. We say that one who has never trodden ash does not know what is being held.',
  ), 'Determined'),
  say('ardan', L(
    'Te dicen el Eco. Que lo demuestre el Altar de la Llama, en el centro de la plaza. Si tu voz es verdadera, Entei te escuchará.',
    'They call you the Echo. Let the Altar of the Flame prove it, in the heart of the square. If your voice is true, Entei will hear you.',
  )),
  flag('ardan_spoke'),
];

export const ARDAN_AGAIN: Script = [
  say('ardan', L(
    'El Altar está a tu espalda. Acércate a la llama y escucha. No hay otra prueba.',
    'The Altar is at your back. Approach the flame and listen. There is no other trial.',
  )),
];

export const ARDAN_AFTER: Script = [
  say('ardan', L(
    'El camino del este seguirá dormido hasta que el Eco esté listo para los de arriba. Cuando despierte, te lo diré.',
    'The eastern road will sleep until the Echo is ready for those above. When it wakes, I will tell you.',
  )),
  say('ardan', L(
    'Descansa en la aldea. Aquí, hasta la ceniza es hospitalaria.',
    'Rest in the village. Here, even the ash is hospitable.',
  ), 'Happy'),
];

/** Al pisar el Altar de la Llama (tras hablar con Ardan): la visión y el cierre del capítulo. */
export const ALTAR_VISION: Script = [
  say('narrator', L(
    'La llama del Altar se inclina hacia {hero}. No quema. Escucha.',
    'The flame of the Altar leans toward {hero}. It does not burn. It listens.',
  )),
  say('entei', L(
    'Pequeño Eco. Hace un siglo que nadie me oye sin gritar.',
    'Little Echo. For a century no one has heard me without shouting.',
  )),
  say('entei', L(
    'Fuimos tres sombras que ardieron en una torre. No tuvimos nombre ni cielo. Solo suelo. Y el suelo nos sostuvo.',
    'We were three shades that burned in a tower. We had no name and no sky. Only ground. And the ground held us.',
  )),
  say('entei', L(
    'Los de arriba nos miran desde las nubes y creen que no pesamos. Pero quien sostiene el mundo, lo sostiene desde abajo.',
    'Those above look down from the clouds and believe we weigh nothing. But whoever holds up the world holds it from below.',
  )),
  say('hero', L('Y aun así los echas de menos.', 'And still you miss them.'), 'Worried'),
  say('narrator', L(
    'Un silencio largo. Entre las llamas, muy lejos, algo más cálido responde sin ser oído:\nuna llama en las alturas, que también aprendió a no decir su nombre.',
    'A long silence. Within the flames, far away, something warmer answers without being heard:\na fire on high, which also learned not to speak its name.',
  )),
  say('entei', L(
    'Ve donde los Vigías guardan su paso. Las Aves tienen sus razones. Escúchalas igual que me has escuchado a mí. Ese es todo el secreto del Eco.',
    'Go where the Watchers guard their pass. The Birds have their reasons. Hear them as you have heard me. That is the whole secret of the Echo.',
  )),
  flag('altar_done'),
  say('narrator', L(
    'La llama se aquieta. En la plaza, todos han callado.',
    'The flame settles. In the square, everyone has fallen silent.',
  )),
  flag('chapter2_done'),
  say('narrator', L(
    'Aquí termina el segundo capítulo.\nEl Eco ha oído a las Bestias. Falta oír a las Aves.',
    'Here the second chapter ends.\nThe Echo has heard the Beasts. It remains to hear the Birds.',
  )),
  say('narrator', L('Continuará…', 'To be continued…')),
];

/** Ámbar, la curandera de la Aldea. */
export const AMBAR_FIRST: Script = [
  say('ambar', L(
    'Pasa, pasa. Soy Ámbar. En esta aldea ninguna herida se cura sola: se cura entre todos.',
    'Come in, come in. I am Amber. In this village no wound heals alone: we heal it together.',
  ), 'Happy'),
  say('ambar', L('Déjame ver cómo estáis.', 'Let me see how you all are.')),
  flag('met_ambar'),
];

export const AMBAR_AGAIN: Script = [
  say('ambar', L('Otra vez por aquí. Siéntate, que enseguida te miro.', 'Back again. Sit, I will see to you in a moment.'), 'Happy'),
];

export const AMBAR_HEALED: Script = [
  say('ambar', L(
    'Hecho. Leche tibia y brasa buena: no hay herida que se resista. Sal con los pasos firmes.',
    'Done. Warm milk and good embers: no wound can resist. Leave with firm steps.',
  ), 'Happy'),
];

export const AMBAR_FINE: Script = [
  say('ambar', L(
    'Ni un rasguño. Guarda mi leche para cuando te haga falta.',
    'Not a scratch. Save my milk for when you need it.',
  )),
];

export const AMBAR_FAILED: Script = [
  say('ambar', L(
    'Hoy la leche se me ha cortado. Vuelve a intentarlo en un momento.',
    'Today my milk has turned. Try again in a moment.',
  ), 'Worried'),
];

/** Aldeanos con los que hablar. */
export const CENIZO_TALK: Script = [
  say('cenizo', L(
    'Yo vigilo el camino del este. Hoy la niebla no se mueve… y eso es lo que me preocupa.',
    'I watch the eastern road. Today the mist does not stir… and that is what troubles me.',
  ), 'Worried'),
];

export const CHISPA_TALK: Script = [
  say('chispa', L(
    '¡Cuando sea grande seré tan fuerte como Ardan! ¡Y echaré fuego por la nariz!',
    'When I grow up I will be as strong as Ardan! And I will breathe fire through my nose!',
  ), 'Happy'),
];
