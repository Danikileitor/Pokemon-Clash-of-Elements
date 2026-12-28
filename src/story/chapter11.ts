import { ecoHint, lumenEcoHint } from './ecos.ts';
import { flag, L, say, type Script, type Text } from './types.ts';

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

export const LUMEN_GRIETA = (f: Record<string, boolean>): Script => [...lumenBase(f), ...lumenEcoHint(f)];

const lumenBase = (f: Record<string, boolean>): Script =>
  f.choque_tormenta_done
    ? one('lumen', 'Seis Guardianes de pie y el cielo callado, ¿y yo lo he visto? Cuéntaselo a todos: nadie va a creérmelo si lo cuento yo.', 'Six Guardians standing and the sky hushed, and I saw it? Tell everyone: no one will believe me if I tell it.', 'Happy')
    : byChoice(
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
    // Tras su frase, cada Guardián apunta a su propio santuario (la pista de su Eco Perdido) o da las gracias
    return [...one(who, lines[c][0], lines[c][1], emo), ...ecoHint(who, f)];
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

// ---------------------------------------------------------------------------------------------------------------
// Los tres duelos dobles: «Los Seis, por parejas»
// ---------------------------------------------------------------------------------------------------------------

type PairId = 'fuego' | 'hielo' | 'rayo';

/** Lo que dice cada Guardián al hablarle según el estado del Choque. */
export interface PairTexts {
  intro: Text;
  won: Script;
  lost: Script;
  retry: Script;
  /** Frases de cada Guardián de la pareja antes del duelo de la pareja anterior, y tras el suyo. */
  wait: [Script, Script] | null;
  after: [Script, Script];
  /** Cuando la tormenta ya ha caído. */
  afterStorm: [Script, Script];
}

export const PAIRS: Record<PairId, PairTexts> = {
  fuego: {
    intro: L(
      'Moltres abre las alas y Entei hunde las garras en la roca. El fuego del cielo y el fuego de la tierra se lanzan el uno contra el otro, y tú te plantas entre las dos llamas.',
      'Moltres spreads his wings and Entei sinks his claws into the rock. The fire of the sky and the fire of the earth hurl themselves at each other, and you plant yourself between the two flames.',
    ),
    won: [
      say('narrator', L(
        'Las dos llamas se encuentran en el aire y, por un instante, se confunden en una sola. Moltres y Entei caen de rodillas, jadeando, a diez pasos el uno del otro.',
        'The two flames meet in the air and, for an instant, blend into one. Moltres and Entei fall to their knees, panting, ten paces apart.',
      )),
      say('moltres', L(
        'Un siglo entero fingí que tu silencio era el viento, Entei.',
        'For an entire century I pretended your silence was the wind, Entei.',
      ), 'Worried'),
      say('entei', L(
        'Y yo, que tu vuelo era una nube. Los dos mentimos con tanto fuego que no nos quedó voz.',
        'And I, that your flight was a cloud. We both lied with so much fire that no voice was left.',
      ), 'Worried'),
      flag('choque_fuego_done'),
      say('narrator', L(
        'Las llamas se aquietan, pero en la Grieta aún quedan cuatro voces sin decirse. La escarcha y el agua miran al cráter.',
        'The flames settle, but four voices in the Rift are still unspoken. The frost and the water look toward the crater.',
      )),
    ],
    lost: [
      say('moltres', L(
        'Aún no, Eco. Tu equipo necesita aliento y nosotros necesitamos que sigas aquí. Cúrate y vuelve a ponerte entre las dos llamas.',
        'Not yet, Echo. Your team needs breath and we need you to remain. Heal, and step between the two flames again.',
      ), 'Normal'),
    ],
    retry: [
      say('moltres', L(
        'Has vuelto. Bien: el fuego no se apaga porque alguien tropiece. Plántate otra vez entre nosotros.',
        'You have returned. Good: a fire is not put out because someone stumbled. Stand between us again.',
      ), 'Determined'),
    ],
    wait: null,
    after: [
      one('moltres', 'Entei y yo hemos dicho lo bastante por hoy. Ve con los otros: el hielo y el trueno aún tienen deudas.', 'Entei and I have said enough for today. Go to the others: the ice and the thunder still have debts.', 'Normal'),
      one('entei', 'Cien años callando y una tarde diciéndolo todo. Pesa menos, pequeño. Vete con los demás.', 'A hundred years of silence and one afternoon saying it all. It weighs less, little one. Go to the others.', 'Happy'),
    ],
    afterStorm: [
      one('moltres', 'Hemos peleado con el cielo entero y hemos ganado. Aun así, lo más difícil fue hablar con Entei.', 'We fought the whole sky and won. Even so, the hardest thing was talking to Entei.', 'Happy'),
      one('entei', 'Quién me iba a decir que acabaría luchando junto a ese pájaro presumido. No se lo cuentes.', 'Who would have told me I would end up fighting beside that vain bird. Do not tell him.', 'Happy'),
    ],
  },
  hielo: {
    intro: L(
      'Articuno bate sus alas de cristal y Suicune hace correr el agua bajo sus patas. El hielo de arriba y el agua de abajo, que fueron un mismo río, se lanzan el uno contra el otro, y tú te plantas en el vado.',
      'Articuno beats his wings of crystal and Suicune sets the water running beneath her paws. The ice above and the water below, which were once one river, hurl themselves at each other, and you plant yourself in the ford.',
    ),
    won: [
      say('narrator', L(
        'El hielo y el agua se tocan y, por un momento, se funden en niebla. Articuno y Suicune bajan la cabeza, agotados.',
        'The ice and the water touch and, for a moment, melt into mist. Articuno and Suicune lower their heads, spent.',
      )),
      say('articuno', L(
        'Yo miraba desde arriba el río helado y decía que el agua estaba muerta, Suicune. Estaba esperando.',
        'I watched the frozen river from above and said the water was dead, Suicune. It was waiting.',
      ), 'Worried'),
      say('suicune', L(
        'Y yo corría bajo el hielo y decía que el cielo no tenía palabras. Tenías mil, y yo no levanté la cabeza.',
        'And I ran beneath the ice and said the sky had no words. You had a thousand, and I never raised my head.',
      ), 'Worried'),
      flag('choque_hielo_done'),
      say('narrator', L(
        'Dos voces más se aquietan. Solo quedan el trueno y la tormenta, y los dos miran al cráter con el cielo oscureciéndose.',
        'Two more voices settle. Only the thunder and the storm remain, and both look to the crater with the sky darkening.',
      )),
    ],
    lost: [
      say('articuno', L(
        'No es el final, Eco. La nieve cae despacio, pero cae. Cura a los tuyos y vuelve al vado.',
        'This is not the end, Echo. Snow falls slowly, but it falls. Heal your own and come back to the ford.',
      ), 'Normal'),
    ],
    retry: [
      say('suicune', L(
        'El río vuelve siempre al mismo cauce. Vuelve tú también, Eco.',
        'The river always returns to the same bed. Return as well, Echo.',
      ), 'Normal'),
    ],
    wait: [
      one('articuno', 'Aún no. Primero las llamas: el hielo espera su turno.', 'Not yet. The flames first: the ice waits its turn.', 'Normal'),
      one('suicune', 'Mi turno llega después del suyo. El agua nunca se salta una orilla.', 'My turn comes after theirs. Water never skips a bank.', 'Normal'),
    ],
    after: [
      one('articuno', 'Mi escarcha respira por fin. Ve al trueno: los dos gritan sin oírse.', 'My frost breathes at last. Go to the thunder: they both shout without hearing each other.', 'Happy'),
      one('suicune', 'El agua corre más ligera. Haz con el trueno lo que has hecho con nosotros.', 'The water runs lighter. Do with the thunder what you have done with us.', 'Happy'),
    ],
    afterStorm: [
      one('articuno', 'El hielo guarda lo que le das. Hoy me diste algo que no sabía guardar: una razón para bajar.', 'Ice keeps what you give it. Today you gave me something I did not know how to keep: a reason to descend.', 'Happy'),
      one('suicune', 'El agua corre. Hoy corrió en la dirección de todos.', 'Water runs. Today it ran in everyone’s direction.', 'Happy'),
    ],
  },
  rayo: {
    intro: L(
      'Zapdos y Raikou se miran desde los dos riscos y el aire se carga. El trueno del cielo y el trueno de la tierra, que llevaban un siglo llamándose sin oírse, se lanzan el uno contra el otro; tú te plantas donde caen los rayos.',
      'Zapdos and Raikou stare at each other from the two cliffs and the air charges. The thunder of the sky and the thunder of the earth, which have called to each other unheard for a century, hurl themselves at each other; you plant yourself where the lightning falls.',
    ),
    won: [
      say('narrator', L(
        'Los dos rayos se cruzan y un trueno largo recorre la Grieta de punta a punta. Zapdos y Raikou caen al suelo, humeantes y quietos.',
        'The two bolts cross and a long thunder runs the length of the Rift. Zapdos and Raikou fall to the ground, smoking and still.',
      )),
      say('zapdos', L(
        '…Raikou. Te llamaba cada noche. Creí que no respondías porque no querías.',
        '…Raikou. I called to you every night. I thought you did not answer because you did not wish to.',
      ), 'Worried'),
      say('raikou', L(
        'Respondía, viejo. Cada vez que tronabas, yo tronaba bajo tierra. Nunca nos tocamos: tronábamos al mismo tiempo.',
        'I did answer, old friend. Each time you thundered, I thundered beneath the earth. We never touched: we thundered at the same time.',
      ), 'Worried'),
      flag('choque_rayo_done'),
      say('narrator', L(
        'Con la tercera pareja ya no queda nadie en pie. Pero el cielo sobre la Grieta no se cierra: la luz que no era de ninguna de las dos franjas se oscurece, se espesa y empieza a tomar forma.',
        'With the third pair no one remains standing. But the sky above the Rift does not close: the light that belonged to neither band darkens, thickens and begins to take shape.',
      )),
    ],
    lost: [
      say('zapdos', L(
        'Un rayo no se rinde porque falle un trueno. Cura a tu equipo y plántate otra vez donde caen.',
        'A bolt does not give up because one thunder fails. Heal your team and plant yourself where lightning falls again.',
      ), 'Determined'),
    ],
    retry: [
      say('raikou', L(
        'La tormenta aún no ha dicho su última palabra. Vuelve cuando lo hayas oído todo, Eco.',
        'The storm has not yet said its last word. Return when you have heard it all, Echo.',
      ), 'Normal'),
    ],
    wait: [
      one('zapdos', 'El trueno habla el último. Cuando el hielo y el agua hayan hablado, hablaremos.', 'Thunder speaks last. When the ice and the water have spoken, we shall speak.', 'Normal'),
      one('raikou', 'Después del agua y la escarcha. Paciencia, Eco: la tormenta no se apresura.', 'After the water and the frost. Patience, Echo: the storm does not hurry.', 'Normal'),
    ],
    after: [
      one('zapdos', 'Arriba, Eco. Algo nace del cielo roto.', 'Look up, Echo. Something is born of the broken sky.', 'Surprised'),
      one('raikou', 'No es de los nuestros. Prepárate.', 'It is not one of ours. Brace yourself.', 'Worried'),
    ],
    afterStorm: [
      one('zapdos', 'Se apagó el último trueno, Eco. Qué silencio tan bueno.', 'The last thunder has faded, Echo. What a good silence.', 'Happy'),
      one('raikou', 'Silencio sin hueco. Es la primera vez que me suena a algo que merece quedarse.', 'Silence with no gap in it. It is the first time it sounds like something worth keeping.', 'Happy'),
    ],
  },
};

/** Qué dice un Guardián según el estado del Choque: espera, presentación (según la elección), o lo de después. */
export const pairTalk = (
  pair: PairId,
  side: 0 | 1,
  pre: (f: Record<string, boolean>) => Script,
  prev: string | null,
) => (f: Record<string, boolean>): Script => {
  if (f.choque_tormenta_done) return PAIRS[pair].afterStorm[side];
  if (f[`choque_${pair}_done`]) return PAIRS[pair].after[side];
  if (prev && !f[prev] && PAIRS[pair].wait) return PAIRS[pair].wait![side];
  return pre(f);
};

// ---------------------------------------------------------------------------------------------------------------
// La tormenta del Día Partido: el combate extra y el cierre del capítulo
// ---------------------------------------------------------------------------------------------------------------

export const TORMENTA_FIRST: Script = [
  say('narrator', L(
    'El cielo roto se descuelga sobre el cráter. No tiene cuerpo fijo: es fuego que se hiela, hielo que restalla, rayo que se arrastra como una serpiente. Es lo que cada Guardián gritó durante un siglo y nadie contestó, y por fin ha encontrado dónde caer.',
    'The broken sky lowers itself over the crater. It has no fixed body: fire that freezes, ice that crackles, lightning that drags itself like a serpent. It is what each Guardian shouted for a century with no one to answer, and at last it has found a place to fall.',
  )),
  say('tormenta', L(
    'Nací el Día Partido, cuando seis voces se gritaron a la vez y ninguna oyó a las otras. No soy un enemigo, Eco: soy lo que quedó sin decir.',
    'I was born on the Sundered Day, when six voices shouted at once and none heard the others. I am not an enemy, Echo: I am what was left unsaid.',
  ), 'Normal'),
  say('tormenta', L(
    'Hoy os oís entre vosotros y yo me quedo sin hambre. Pero no me aquieto por decreto: demuéstrame que se puede escuchar hasta lo que más ruido hace.',
    'Today you hear one another and I am left without hunger. But I do not settle by decree: show me that even what makes the most noise can be listened to.',
  ), 'Determined'),
  say('narrator', L(
    'En los riscos, los Seis se incorporan, agotados, y miran al Eco. No les quedan fuerzas para luchar, pero sí para ayudar.',
    'On the cliffs, the Six rise, exhausted, and look to the Echo. They have no strength left to fight, but they do have strength to help.',
  )),
];

export const TORMENTA_INTRO = L(
  'La tormenta del Día Partido ruge sobre el cráter, y los Seis, desde los riscos, ponen lo que les queda de fuerza en el Eco.',
  'The storm of the Sundered Day roars over the crater, and the Six, from the cliffs, lend what strength remains to the Echo.',
);

export const TORMENTA_WON: Script = [
  say('tormenta', L(
    'Has escuchado hasta el último trueno. Entonces ya no soy una tormenta: soy un cielo. Gracias por oírme.',
    'You have listened to every last thunderclap. Then I am no longer a storm: I am a sky. Thank you for hearing me.',
  ), 'Happy'),
  say('narrator', L(
    'La criatura se deshace en luz. Las franjas del cielo, la del amanecer y la de la noche, se acercan despacio una a la otra y se rozan por primera vez desde el Día Partido.',
    'The creature dissolves into light. The bands of the sky, the one of dawn and the one of night, draw slowly toward each other and touch for the first time since the Sundered Day.',
  )),
  flag('choque_tormenta_done'),
  say('moltres', L('Se acabó.', 'It is over.'), 'Happy'),
  say('articuno', L('No: acaba de empezar.', 'No: it has only begun.'), 'Happy'),
  say('narrator', L(
    'Los Seis recuperan el aliento y dejan de pelear. Por primera vez en un siglo, ninguno mira al otro como a un rival.',
    'The Six catch their breath and stop fighting. For the first time in a century, none of them looks at another as a rival.',
  )),
  flag('chapter11_done'),
];

export const TORMENTA_LOST: Script = [
  say('tormenta', L(
    'Aún no me has oído entera. Respira, Eco, y vuelve cuando tu equipo recupere el aliento.',
    'You have not yet heard me whole. Breathe, Echo, and return when your team has recovered its breath.',
  ), 'Normal'),
  say('narrator', L(
    'La luz se aparta y los Guardianes te ayudan a incorporarte. La tormenta espera.',
    'The light draws back and the Guardians help you to your feet. The storm waits.',
  )),
];

export const TORMENTA_RETRY: Script = [
  say('tormenta', L(
    '¿Listo? Me quedaba un trueno sin decir.',
    'Ready? I had one thunderclap left unsaid.',
  ), 'Determined'),
];
