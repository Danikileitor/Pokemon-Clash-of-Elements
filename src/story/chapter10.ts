import { flag, L, say, type Script } from './types.ts';

/** Capítulo 10 · La Voz que Calla: las Ruinas de la Torre Ceniza y la revelación de El Silencio. */

/** El camino a las Ruinas, cerrado hasta que las seis Brasas arden juntas. */
export const RUINAS_BLOCKED: Script = [
  say('hero', L(
    'Al este de la ruta, el viento se apaga de golpe y una cortina de ceniza inmóvil cierra el camino. Todavía no oigo bastantes voces para cruzarla: me faltan Brasas.',
    'East of the road, the wind dies all at once and a motionless curtain of ash closes the way. I do not yet hear enough voices to cross it: I am missing Embers.',
  ), 'Worried'),
];

// ---------------------------------------------------------------------------------------------------------------
// Las Ruinas de la Torre Ceniza: la llegada, la revelación de El Silencio, su manifestación y el cierre del Acto II
// ---------------------------------------------------------------------------------------------------------------

/** Al pisar el patio por primera vez, con las seis Brasas encendidas. */
export const RUINAS_ARRIVAL: Script = [
  say('narrator', L(
    'Al cruzar la cortina de ceniza, el viento deja de existir. No es que haya calma: es que el aire ya no sabe llevar un sonido de un lado a otro. Las columnas rotas de la Torre Ceniza se alzan como dedos que no pueden cerrarse, y bajo los pies de {héroe} la piedra quemada no cruje.',
    'Crossing the curtain of ash, the wind ceases to exist. It is not calm: the air simply no longer knows how to carry a sound from one place to another. The broken columns of Ash Tower rise like fingers that cannot close, and beneath {hero}\'s feet the burned stone does not crunch.',
  )),
  say('hero', L(
    'Hablo y no me oigo. Las seis Brasas laten dentro de mí, pero el latido llega apagado, como desde el fondo de un pozo.',
    'I speak and cannot hear myself. The six Embers beat within me, but the beat arrives muffled, as from the bottom of a well.',
  ), 'Worried'),
  say('narrator', L(
    'Aquí ardieron tres sombras hace mil años. Aquí, entre el humo, nació la primera palabra que ninguna de ellas llegó a decir. Al fondo, tras el muro de columnas, algo escucha.',
    'Here, a thousand years ago, three shadows burned. Here, amid the smoke, the first word none of them ever said was born. Beyond, past the wall of columns, something listens.',
  )),
  flag('ruinas_arrived'),
];

/** Al hablar con El Silencio por primera vez. Termina con el combate. */
export const SILENCIO_FIRST: Script = [
  say('narrator', L(
    'En el centro de la sala, sobre una losa agrietada, descansa una piedra de runas gastadas, y de ella surge una forma sin voz: ciento ocho murmullos atados en uno. Los seis Guardianes lo conocen por el nombre que le dieron los vivos: El Silencio.',
    'In the centre of the hall, upon a cracked slab, rests a stone of worn runes, and from it rises a voiceless shape: one hundred and eight murmurs bound as one. The six Guardians know it by the name the living gave it: The Silence.',
  )),
  say('silencio', L(
    'Eco. Llegas con seis llamas y crees que has encendido la Armonía. Mírate: me oyes sin que yo diga nada, y es porque nunca dejé de hablar. Cada vez que un Guardián calló lo que sentía, yo crecí un poco.',
    'Echo. You come with six flames and believe you have kindled the Harmony. Look at yourself: you hear me though I say nothing, and it is because I never stopped speaking. Each time a Guardian kept silent about what they felt, I grew a little.',
  ), 'Determined'),
  say('silencio', L(
    'No nací del odio. Nací del humo de esta torre, de la última frase que tres Pokémon quisieron decirse y no pudieron. Soy lo que queda cuando alguien deja de escuchar. Hace un siglo, Moltres y Entei dejaron de oírse, y yo crecí. Ahora los Seis se hablan por tu boca. Si te callo a ti, vuelvo a ser lo que fui.',
    'I was not born of hatred. I was born of this tower\'s smoke, of the last sentence three Pokémon wished to say to one another and could not. I am what remains when someone stops listening. A century ago Moltres and Entei ceased to hear each other, and I grew. Now the Six speak through your mouth. If I silence you, I return to what I was.',
  )),
  say('hero', L(
    'No vengo a callarte. Vengo a oírte. Pero no dejaré que impidas que ellos se oigan entre sí.',
    'I did not come to silence you. I came to hear you. But I will not let you stop them from hearing one another.',
  ), 'Determined'),
  say('silencio', L(
    'Oír es fácil mientras nadie te lo discute. Demuéstrame que tu Eco aguanta cuando todo calla.',
    'Hearing is easy while no one disputes it. Show me that your Echo holds when everything falls silent.',
  ), 'Determined'),
];

export const SILENCIO_INTRO = L(
  'La sala entera se queda sin sonido: ni el aire, ni la ceniza, ni el latido de las Brasas. Solo la piedra de runas, que empieza a girar.',
  'The whole hall loses its sound: not the air, not the ash, not the beat of the Embers. Only the stone of runes, which begins to turn.',
);

/** Tras ganar: la Armonía se oye por primera vez y se cierra el Acto II. */
export const SILENCIO_WON: Script = [
  say('silencio', L(
    'Has aguantado sin romper el silencio y sin llenarlo de ruido. Eso nadie lo había hecho. Quizá te oyes a ti mismo tanto como a los demás.',
    'You have endured without breaking the silence and without filling it with noise. No one had done that. Perhaps you hear yourself as much as you hear the others.',
  ), 'Happy'),
  flag('silencio_duel_done'),
  say('narrator', L(
    'Las seis Brasas arden a la vez. Y por primera vez desde el Día Partido, en lo más hondo del Eco, se oyen seis voces que no son la suya.',
    'The six Embers burn at once. And for the first time since the Shattered Day, deep within the Echo, six voices that are not its own can be heard.',
  )),
  say('moltres', L('Entei... aún te oigo.', 'Entei... I still hear you.')),
  say('entei', L('Y yo a ti, Moltres. Siempre. Callé porque pensé que tú ya no querías oírme.', 'And I you, Moltres. Always. I fell silent because I thought you no longer wished to hear me.')),
  say('articuno', L('Suicune. Bajé de mis alturas a decírtelo: la Escarcha te oye.', 'Suicune. I came down from my heights to tell you: the Frost hears you.')),
  say('suicune', L('Y la Aurora a ti. El agua se acuerda, Articuno. Por fin se acuerda.', 'And the Aurora hears you. Water remembers, Articuno. At last it remembers.')),
  say('zapdos', L('Raikou. Esperé tu respuesta sin gritar.', 'Raikou. I waited for your answer without shouting.')),
  say('raikou', L('Y yo te contesté, Zapdos. No con trueno: con lo que el trueno quería decir.', 'And I answered you, Zapdos. Not with thunder: with what the thunder meant to say.')),
  say('narrator', L(
    'En las alturas, el trueno responde por fin a su eco. En las simas, el volcán sonríe. En el corazón del mundo, las seis llamas dejan de buscar una voz que las oiga y empiezan a escucharse. Pero la piedra de runas, en el suelo de la Torre, no se apaga: solo se aquieta. El Silencio no ha sido vencido: ha sido oído. Y lo oído, aunque duela, ya no se puede ocultar.',
    'On the heights, the thunder at last answers its echo. In the depths, the volcano smiles. In the heart of the world, the six flames cease to seek a voice that hears them and begin to listen to one another. But the stone of runes on the Tower floor does not go out: it merely quiets. The Silence has not been defeated: it has been heard. And what is heard, however much it hurts, can no longer be hidden.',
  )),
  say('narrator', L(
    'Acaba el Acto II: los seis santuarios han hablado. Pero las Aves y las Bestias aún no se han mirado a los ojos. Ahora viene el Choque.',
    'Act II ends: the six sanctuaries have spoken. But the Birds and the Beasts have not yet looked one another in the eye. Now comes the Clash.',
  )),
  flag('act2_done'),
];

export const SILENCIO_LOST: Script = [
  say('silencio', L(
    'Todavía no soportas mi quietud. No es un castigo: es una medida. Respira, escucha tu propio latido y vuelve cuando quieras.',
    'You do not yet bear my stillness. It is not a punishment: it is a measure. Breathe, listen to your own heartbeat and return when you wish.',
  ), 'Determined'),
];

/** Al volver a hablar tras una derrota: sin repetir la presentación, directo al combate. */
export const SILENCIO_RETRY: Script = [
  say('silencio', L(
    'Vuelves. Yo no me canso: el silencio no tiene prisa. Pero tú tampoco. Adelante.',
    'You return. I do not tire: silence is in no hurry. Neither are you. Forward.',
  ), 'Determined'),
];

export const SILENCIO_AFTER: Script = [
  say('silencio', L(
    'Ya me has oído, Eco. Ahora solo hace falta que ellos también quieran hacerlo. Ve al encuentro de los Seis: el Choque no se evita callando.',
    'You have heard me, Echo. Now it only remains that they too wish to do so. Go to meet the Six: the Clash is not avoided by silence.',
  )),
];
