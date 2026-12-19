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

// ---------------------------------------------------------------------------------------------------------------
// La Grieta del Día Partido: la llegada, las dos facciones y la elección que fija el final
// ---------------------------------------------------------------------------------------------------------------

type Choice = 'impose' | 'mediate' | 'listen';
type Mood = 'Normal' | 'Happy' | 'Worried' | 'Determined' | 'Surprised';

/** La elección que ha hecho el jugador, si ya la ha hecho (el servidor garantiza que solo hay una). */
export const chosen = (f: Record<string, boolean>): Choice | null =>
  f.choice_impose ? 'impose' : f.choice_mediate ? 'mediate' : f.choice_listen ? 'listen' : null;

/** Una sola línea de un personaje. */
const one = (who: Parameters<typeof say>[0], es: string, en: string, emotion?: Mood): Script => [say(who, L(es, en), emotion)];

/** Elige un guion según la elección tomada (o el de antes de elegir). */
export const byChoice = (f: Record<string, boolean>, before: Script, after: Record<Choice, Script>): Script => {
  const c = chosen(f);
  return c ? after[c] : before;
};

/** Al pisar la Grieta por primera vez: el cielo partido, los Seis y las dos facciones. */
export const GRIETA_ARRIVAL: Script = [
  say('narrator', L(
    'La Grieta se abre ante ti como una herida que el mundo no ha querido cerrar. El cielo está partido en dos franjas, una de amanecer y otra de noche, y entre ellas cae una luz que no es de ninguna de las dos.',
    'The Rift opens before you like a wound the world refused to close. The sky is split into two bands, one of dawn and one of night, and between them falls a light that belongs to neither.',
  )),
  say('narrator', L(
    'En el risco del norte están las Aves: Moltres, Articuno y Zapdos, con los Vigías del Cielo a sus pies. En el del sur, las Bestias: Entei, Suicune y Raikou, con la Manada de las Brasas en torno. Entre ambos, un cráter de ceniza donde cada elemento dejó su marca el Día Partido.',
    'On the northern cliff stand the Birds: Moltres, Articuno and Zapdos, with the Watchers of the Sky at their feet. On the southern one, the Beasts: Entei, Suicune and Raikou, with the Pack of Embers around them. Between them lies a crater of ash where every element left its mark on the Sundered Day.',
  )),
  say('narrator', L(
    'Las seis Brasas del Eco laten a la vez y, por primera vez, laten hacia el mismo sitio: hacia el centro del cráter.',
    'The six Embers of the Echo beat together and, for the first time, they beat toward the same place: the heart of the crater.',
  )),
  say('lumen', L(
    '¡Por fin! Llevo medio día plantado en este cráter y ni arriba ni abajo me hacen caso. ¡En medio, como un mojón!',
    'At last! I have been standing in this crater half a day and neither above nor below pays me any mind. In the middle, like a boundary stone!',
  ), 'Normal'),
  say('lumen', L(
    'Escucha: nadie ha dicho una palabra desde que llegaron los Seis. Se miran como si el cielo les debiera algo. Yo solo sé gritar. Tú puedes oírlos. Haz algo antes de que lo haga el cielo.',
    'Listen: nobody has said a word since the Six arrived. They stare as if the sky owed them something. All I can do is shout. You can hear them. Do something before the sky does.',
  ), 'Worried'),
  say('hero', L(
    'Entonces bajaré al cráter y oiré lo que callan.',
    'Then I will go down into the crater and hear what they are not saying.',
  ), 'Determined'),
  flag('grieta_arrived'),
];

/** Al pisar el cráter tras la llegada: la elección. El servidor deja marcar una sola de las tres. */
export const GRIETA_CHOICE: Script = [
  say('narrator', L(
    'En el centro del cráter el suelo vibra. Las seis Brasas arden en tu pecho y, a ambos lados del cielo, los Seis vuelven la cabeza a la vez. Es el momento que el Día Partido llevaba un siglo esperando.',
    'At the heart of the crater the ground trembles. The six Embers burn in your chest and, on both sides of the sky, the Six turn their heads at once. It is the moment the Sundered Day has waited a hundred years for.',
  )),
  say('moltres', L(
    'Eco. Nos oyes a los seis, y nosotros no nos oímos entre nosotros. Dinos qué harás con eso.',
    'Echo. You hear all six of us, and we do not hear one another. Tell us what you will do with that.',
  ), 'Normal'),
  say('entei', L(
    'Habla ya. Lo que no se dice pesa más cada día.',
    'Speak now. What goes unsaid grows heavier every day.',
  ), 'Normal'),
  {
    kind: 'choice',
    prompt: L('¿Qué hará el Eco?', 'What will the Echo do?'),
    options: [
      {
        text: L('«Los Seis obedecerán una sola Armonía. Las Brasas me lo permiten.»', '“The Six will obey a single Harmony. The Embers allow me.”'),
        then: [
          flag('choice_impose'),
          say('hero', L(
            'Los Seis obedecerán una sola Armonía. Las Brasas me permiten imponerla.',
            'The Six will obey a single Harmony. The Embers allow me to impose it.',
          ), 'Determined'),
          say('narrator', L(
            'Las seis Brasas se encienden a la vez. Un tirón recorre el cielo y los Guardianes se doblan como juncos bajo el viento. La paz que el Eco ordena baja sobre la Grieta, pero nadie ha dicho que sí.',
            'The six Embers flare together. A pull runs through the sky and the Guardians bend like reeds in the wind. The peace the Echo commands settles over the Rift, but no one has said yes.',
          )),
          say('entei', L(
            'No me ordenes la paz, pequeño. La paz que se obedece es otra clase de silencio.',
            'Do not command me peace, little one. A peace that is obeyed is only another kind of silence.',
          ), 'Determined'),
          say('lumen', L(
            'Eso… eso no es oír. Pero funciona, ¿no? Dime que funciona.',
            'That… that is not hearing. But it works, does it not? Tell me it works.',
          ), 'Worried'),
        ],
      },
      {
        text: L('«Hablaré por los dos lados. Ninguno se irá sin ser oído.»', '“I will speak for both sides. Neither will leave unheard.”'),
        then: [
          flag('choice_mediate'),
          say('hero', L(
            'Hablaré por los dos lados. Ninguno se irá de aquí sin ser oído por el otro.',
            'I will speak for both sides. Neither will leave here without being heard by the other.',
          ), 'Determined'),
          say('narrator', L(
            'Das un paso al centro del cráter, justo entre las dos escaleras, y las Brasas se calman en tu pecho como un fuego que se comparte.',
            'You step to the heart of the crater, right between the two stairways, and the Embers settle in your chest like a fire that is shared.',
          )),
          say('moltres', L(
            'Hablar por Entei y por mí a la vez… Nadie lo ha logrado nunca. Veremos si tú sí.',
            'To speak for Entei and for me at once… no one has ever managed it. We shall see whether you can.',
          ), 'Normal'),
          say('lumen', L(
            'Entre los dos bandos… Es lo más temerario y lo más valiente que te he visto hacer. Cuenta conmigo, aunque no me lo hayas pedido.',
            'Between both sides… It is the most reckless and the bravest thing I have seen you do. Count me in, though you never asked.',
          ), 'Happy'),
        ],
      },
      {
        text: L('«Devuelvo las Brasas. Hablad vosotros; yo solo escucharé.»', '“I give the Embers back. You speak; I will only listen.”'),
        then: [
          flag('choice_listen'),
          say('hero', L(
            'Devuelvo las Brasas. Hablad vosotros; yo solo escucharé.',
            'I give the Embers back. You speak; I will only listen.',
          ), 'Normal'),
          say('narrator', L(
            'Abres las manos y dejas las seis Brasas arder sobre la ceniza, sin cerrarlas. El Eco se aparta del centro y se sienta a oír. El cráter queda vacío por primera vez en un siglo.',
            'You open your hands and let the six Embers burn upon the ash, without closing them. The Echo steps aside from the centre and sits down to listen. For the first time in a hundred years the crater is empty.',
          )),
          say('articuno', L(
            'Devolver lo que se te dio… Eso es bajar, Eco. Yo nunca supe hacerlo.',
            'To give back what you were given… That is descending, Echo. I never knew how.',
          ), 'Normal'),
          say('lumen', L(
            '¿No vas a hacer nada? …Está bien. Me quedo a tu lado. Si tienen que gritar, que griten delante de alguien.',
            'You are not going to do anything? …Very well. I will stay at your side. If they must shout, let them shout before someone.',
          ), 'Worried'),
        ],
      },
    ],
  },
  say('narrator', L(
    'Pero un siglo de silencio no se deshace con una frase. Moltres alza las alas, Entei raspa la roca, y lo que no se dijo desde el Día Partido se dice ahora de golpe. El Choque empieza.',
    'But a century of silence is not undone by a sentence. Moltres lifts his wings, Entei scrapes the rock, and what was left unsaid since the Sundered Day is said at last, all at once. The Clash begins.',
  )),
];

// ---- Lumen y las dos facciones -------------------------------------------------------------------------------

export const LUMEN_GRIETA = (f: Record<string, boolean>): Script =>
  byChoice(
    f,
    one('lumen', 'Baja al centro del cráter, donde se cruzan las dos escaleras. Es allí donde los Seis esperan oír al Eco.', 'Go down to the heart of the crater, where the two stairways cross. That is where the Six wait to hear the Echo.', 'Normal'),
    {
      impose: one('lumen', 'Sigo aquí, ¿ves? Si las Brasas te pesan demasiado, avísame. No pienso dejarte solo con ellas.', 'I am still here, you see? If the Embers grow too heavy, tell me. I will not leave you alone with them.', 'Worried'),
      mediate: one('lumen', 'Habla con los Seis de uno en uno. Yo vigilo tu espalda, que para eso nací el mismo día que tú.', 'Speak with the Six one by one. I will watch your back, since I was born the same day as you.', 'Happy'),
      listen: one('lumen', 'Siéntate a oír, yo me quedo de pie. Alguien tendrá que levantar la voz si se pasan de la raya.', 'Sit and listen; I will stand. Someone will have to raise a voice if they overstep.', 'Normal'),
    },
  );

export const ASKA_GRIETA = (f: Record<string, boolean>): Script =>
  byChoice(
    f,
    one('aska', 'Mil años de memoria y nunca vi a los Seis tan cerca. El fuego que no se atiende se come la casa.', 'A thousand years of memory and I never saw the Six so close. A fire that is not tended eats the house.', 'Worried'),
    {
      impose: one('aska', 'Mandar el fuego es regalarle un amo, pequeño. Y un fuego con amo guarda rencor.', 'To command the fire is to give it a master, little one. And a fire with a master keeps a grudge.', 'Worried'),
      mediate: one('aska', 'Quien se pone entre dos llamas se quema por ambos lados… o les enseña a no quemar. Has elegido lo segundo.', 'He who stands between two flames is burned on both sides… or teaches them not to burn. You have chosen the second.', 'Normal'),
      listen: one('aska', 'Escuchar es dejar que el fuego diga su nombre. Has elegido lo más difícil.', 'To listen is to let the fire say its own name. You have chosen the hardest road.', 'Happy'),
    },
  );

export const ARDAN_GRIETA = (f: Record<string, boolean>): Script =>
  byChoice(
    f,
    one('ardan', 'La Manada no baja de este risco hasta que Entei lo ordene. Pero Entei no ordena nada. Eso es lo que me pesa.', 'The Pack does not leave this cliff until Entei commands it. But Entei commands nothing. That is what weighs on me.', 'Normal'),
    {
      impose: one('ardan', 'No me gusta verte doblarte ante las Brasas, Eco. No fue para eso para lo que te mandé al Altar.', 'I do not like to see you bend before the Embers, Echo. That was not what I sent you to the Altar for.', 'Worried'),
      mediate: one('ardan', 'Te mides con ambos lados antes de hablar. Quien no sabe medirse no sabe escuchar: tú sí.', 'You measure both sides before you speak. He who cannot measure himself cannot listen: you can.', 'Happy'),
      listen: one('ardan', 'Has dejado las Brasas en el suelo y la Manada ha visto cómo. Los lobos respetamos a quien suelta sin miedo.', 'You have laid the Embers on the ground and the Pack saw how. We wolves respect one who lets go without fear.', 'Normal'),
    },
  );

export const BRASA_GRIETA: Script = one(
  'brasa',
  '¡Estamos aquí! ¡Mira, es Entei, el de verdad, enorme! Sea lo que sea que hagas, él no va a perder. ¿Verdad? …¿Verdad?',
  'We are here! Look, that is Entei, the real one, huge! Whatever you do, he will not lose. Right? …Right?',
  'Surprised',
);

export const CIERZO_GRIETA = (f: Record<string, boolean>): Script =>
  byChoice(
    f,
    one('cierzo', 'Cien años mirando este cielo. Hoy se parte del todo o se cierra. Cabeza fría, Eco.', 'A hundred years watching this sky. Today it splits for good or it closes. Keep a cold head, Echo.', 'Normal'),
    {
      impose: one('cierzo', 'Obligas. No es lo que esperaba. Pero el cielo también obliga, a veces. No lo apruebo. No lo condeno.', 'You compel. It is not what I expected. But the sky compels, too, at times. I do not approve. I do not condemn.', 'Normal'),
      mediate: one('cierzo', 'Entre nosotros y la Manada. Es el sitio más frío del cráter. Valiente.', 'Between us and the Pack. It is the coldest place in the crater. Brave.', 'Normal'),
      listen: one('cierzo', 'Dejas las Brasas. Hace falta más pluma de la que te suponía.', 'You lay the Embers down. It takes more feather than I credited you with.', 'Surprised'),
    },
  );

export const BOREAL_GRIETA = (f: Record<string, boolean>): Script =>
  byChoice(
    f,
    one('boreal', '¡Eco! ¡Vaya cielo! He volado por todo Eldara y nunca lo había visto así: tantas corrientes cruzándose… ¡Ten cuidado!', 'Echo! What a sky! I have flown all over Eldara and never seen it like this: so many currents crossing… Be careful!', 'Worried'),
    {
      impose: one('boreal', '¡Hala, las Brasas brillan tanto! ¿Seguro que es buena idea…? Bueno, no digo nada, no digo nada.', 'Wow, the Embers shine so bright! Are you sure it is a good idea…? Well, I am not saying anything, not saying anything.', 'Worried'),
      mediate: one('boreal', '¡Te has plantado en el centro! ¡Madre mía! ¡Vas a ser la corriente que une los dos vientos!', 'You planted yourself in the middle! Goodness! You are going to be the current that joins the two winds!', 'Happy'),
      listen: one('boreal', '¿Las dejas ahí, en el suelo? ¡Cuánto valor hace falta para soltar algo así! Yo me habría aferrado.', 'You leave them there, on the ground? How much courage it takes to let go of something like that! I would have clung on.', 'Surprised'),
    },
  );

export const NIMBO_GRIETA: Script = one(
  'nimbo',
  '¡Alto Vigía, mira, los Seis juntos! No pensé verlos en vida. Sea lo que sea que hagas, Eco, ¡yo estaré mirando! Quiero poder contarlo.',
  'High Watcher, look, the Six together! I never thought to see them in my lifetime. Whatever you do, Echo, I will be watching! I want to be able to tell it.',
  'Surprised',
);

// ---- Los Seis, antes de chocar -------------------------------------------------------------------------------

const six = (who: Parameters<typeof say>[0], lines: Record<Choice, [string, string]>, emo: Mood = 'Normal') =>
  (f: Record<string, boolean>): Script => {
    const c = chosen(f) ?? 'mediate';
    return one(who, lines[c][0], lines[c][1], emo);
  };

export const MOLTRES_PRE = six('moltres', {
  impose: ['Sientes cómo me tiras de la llama, Eco. Pero el fuego no se manda: se escucha. Y tú aún no me has escuchado.', 'You feel how you pull on my flame, Echo. But fire is not commanded: it is heard. And you have not yet heard me.'],
  mediate: ['Te has puesto en medio como quien se interpone entre dos incendios. Valiente. Pero quien habla por los dos no habla por ninguno hasta que cada uno ha hablado.', 'You have stood between us like one who steps between two fires. Brave. But he who speaks for both speaks for neither until each has spoken.'],
  listen: ['Has dejado las Brasas en el suelo… Nadie nos había devuelto nada antes. Entonces escucha, Eco: lo que tengo que decirle a Entei no sé decirlo con palabras. Solo con fuego.', 'You laid the Embers on the ground… no one had ever given anything back to us before. Then listen, Echo: what I have to say to Entei I cannot say with words. Only with fire.'],
});

export const ENTEI_PRE = six('entei', {
  impose: ['No me ordenes la paz, pequeño. La paz que se obedece es otra clase de silencio.', 'Do not command me peace, little one. A peace that is obeyed is only another kind of silence.'],
  mediate: ['Habla por los dos si quieres, Eco; nadie te lo impide. Pero un siglo no se deshace con un discurso: se paga.', 'Speak for us both if you wish, Echo; no one stops you. But a century is not undone with a speech: it is paid for.'],
  listen: ['Escuchas, y eso ya es más de lo que hizo él en cien años. Pero la brasa que no ardió se quedó dentro. Mírala arder ahora.', 'You listen, and that is already more than he did in a hundred years. But the ember that never burned stayed within. Watch it burn now.'],
});

export const ARTICUNO_PRE = six('articuno', {
  impose: ['Me obligas a callar desde arriba, como yo callé desde arriba. Ya sé lo que se siente. No me gusta.', 'You force me to be silent from above, as I was silent from above. Now I know how it feels. I do not like it.'],
  mediate: ['Quien mira desde el centro ve a los dos lados y a ninguno entero. Pero lo intentas, y eso es más que mirar.', 'He who looks from the centre sees both sides and neither whole. But you try, and that is more than looking.'],
  listen: ['Devolver lo que se te dio… eso es bajar, Eco. Yo nunca bajé. Quizá por eso se me congeló la palabra.', 'To give back what you were given… that is descending, Echo. I never descended. Perhaps that is why my word froze.'],
});

export const SUICUNE_PRE = six('suicune', {
  impose: ['El agua no obedece, Eco: se adapta. Fluyes bajo el mandato como el río bajo el hielo, y en primavera, rompe.', 'Water does not obey, Echo: it adapts. You flow beneath command as the river beneath the ice, and in spring, it breaks.'],
  mediate: ['Dos orillas, un solo río. Te has plantado en el vado. Veremos si el agua te lleva o te sostiene.', 'Two banks, one river. You have planted yourself in the ford. We shall see whether the water carries you or holds you up.'],
  listen: ['Escuchas con el oído abierto. Es raro. Yo también solía hacerlo, antes de aprender a correr sin mirar atrás.', 'You listen with an open ear. It is rare. I used to do so too, before I learned to run without looking back.'],
});

export const ZAPDOS_PRE = six('zapdos', {
  impose: ['¡Ja! ¡Un rayo ordenado! Los rayos no se ordenan, Eco: caen. Y yo llevo un siglo cayendo sin que nadie responda.', 'Ha! An obedient lightning bolt! Lightning is not commanded, Echo: it falls. And I have been falling for a century with no one to answer.'],
  mediate: ['Habla por los dos lados, dices. Yo llevo cien años gritando al cielo y nadie ha contestado. A ver si tú sabes escuchar un trueno.', 'Speak for both sides, you say. I have shouted at the sky for a hundred years and no one has answered. Let us see whether you can listen to thunder.'],
  listen: ['Mudo y quieto… como el cielo cuando yo lo llamaba. Pues escucha entonces: ¡esto es lo que se siente!', 'Mute and still… like the sky when I called to it. Then listen: this is what it feels like!'],
}, 'Determined');

export const RAIKOU_PRE = six('raikou', {
  impose: ['Me aprietas la tormenta. No lo hagas. Bajo presión, el trueno no calla: estalla.', 'You tighten my storm. Do not. Under pressure thunder does not fall silent: it breaks.'],
  mediate: ['Entre los dos bandos, pequeño. Es el sitio de la tormenta. Cuidado: ahí es donde caen los rayos.', 'Between the two sides, little one. It is the place of the storm. Take care: that is where lightning falls.'],
  listen: ['Silencio por fin. Qué raro: lo oigo todo. Incluso lo que Zapdos dice cuando no dice nada.', 'Silence at last. How strange: I hear everything. Even what Zapdos says when he says nothing.'],
});
