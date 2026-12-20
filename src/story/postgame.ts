import { flag, L, say, type EndingId, type Script, type SpeakerId } from './types.ts';

/** Capítulo 12 · Eldara respira. Lo que cambia en el mundo tras el final: Lumen evoluciona y todos tienen algo nuevo que decir. */

type Flags = Record<string, boolean>;
type Pair = [es: string, en: string];
type Mood = 'Normal' | 'Happy' | 'Worried' | 'Determined' | 'Surprised';

/** El final que alcanzó el jugador (el servidor garantiza que solo hay uno), o null si aún no ha terminado el juego. */
export const endingOf = (f: Flags): EndingId | null =>
  f.ending_seventh ? 'seventh' : f.ending_impose ? 'impose' : f.ending_mediate ? 'mediate' : f.ending_listen ? 'listen' : null;

/** En qué evoluciona Lumen (Eevee, 133) según el final: Umbreon, Sylveon, Leafeon o Espeon. */
export const LUMEN_FORM: Record<EndingId, number> = { impose: 197, mediate: 700, listen: 470, seventh: 196 };
export const LUMEN_BASE = 133;

/** La especie de Lumen ahora: Eevee hasta que evoluciona (bandera `lumen_evolved`), y luego la de su final. */
export const lumenSpecies = (f: Flags): number => {
  const e = endingOf(f);
  return f.lumen_evolved && e ? LUMEN_FORM[e] : LUMEN_BASE;
};

/** La escena de la evolución de Lumen: se juega una vez, al volver a pisar el cráter tras los créditos. */
const evolution = (es1: string, en1: string, lines: Pair, mood: Mood): Script => [
  say('narrator', L(es1, en1)),
  flag('lumen_evolved'),
  say('lumen', L(lines[0], lines[1]), mood),
];

export const LUMEN_EVOLVES: Record<EndingId, Script> = {
  impose: evolution(
    'Lumen tiembla. A su alrededor la luz se vuelve ceniza fina y el pelaje se le oscurece como la noche sobre la Grieta. Cuando se abren de nuevo, sus ojos brillan con un halo pálido.',
    'Lumen trembles. Around her the light turns to fine ash and her fur darkens like night over the Rift. When her eyes open again they gleam with a pale halo.',
    ['Ya no tengo miedo a callar. Ahora sé guardar un secreto… aunque no sé si es bueno que lo sepa.', 'I am no longer afraid of silence. Now I know how to keep a secret… though I am not sure it is good that I do.'],
    'Worried',
  ),
  mediate: evolution(
    'Lumen tiembla. Dos cintas de luz le brotan del cuello, una de amanecer y otra de noche, y se enlazan entre sí. Su pelaje se aclara hasta ser del color del alba.',
    'Lumen trembles. Two ribbons of light sprout from her neck, one of dawn and one of night, and twine around each other. Her fur lightens to the colour of daybreak.',
    ['Siento a todos a la vez: a las aves, a las bestias, a ti. Es como tener muchas voces… y que ninguna estorbe.', 'I feel everyone at once: the birds, the beasts, you. It is like having many voices… and none of them in the way.'],
    'Happy',
  ),
  listen: evolution(
    'Lumen tiembla. De su cola y sus orejas brotan hojas tiernas y el aire a su alrededor huele a hierba mojada. Se queda muy quieta, con los ojos cerrados, como quien respira por primera vez.',
    'Lumen trembles. Tender leaves sprout from her tail and ears, and the air around her smells of wet grass. She stands very still, eyes closed, like someone breathing for the first time.',
    ['Es curioso… ahora oigo crecer las cosas. No hacen ruido, pero se las oye.', 'It is odd… now I hear things grow. They make no sound, yet one hears them.'],
    'Happy',
  ),
  seventh: evolution(
    'Lumen tiembla. Una gema brota en su frente, tan clara que parece un trozo del cielo cerrado, y sus orejas se afinan como si escucharan más allá de las montañas.',
    'Lumen trembles. A gem blooms on her brow, so clear it seems a piece of the closed sky, and her ears sharpen as if listening beyond the mountains.',
    ['La Séptima Voz canta dentro de mí, {hero}. No dice nada… y lo dice todo.', 'The Seventh Voice sings within me, {hero}. It says nothing… and says everything.'],
    'Surprised',
  ),
};

/** Lo que dice cada personaje tras el final: una frase igual para todos los finales, o una por final. */
interface Post {
  who: SpeakerId;
  mood?: Mood;
  lines: Pair | Record<EndingId, Pair>;
}

const all = (who: SpeakerId, lines: Pair, mood: Mood = 'Happy'): Post => ({ who, mood, lines });
const by = (who: SpeakerId, lines: Record<EndingId, Pair>, mood: Mood = 'Normal'): Post => ({ who, mood, lines });

const ASKA = by('aska', {
  impose: ['Quien manda sobre el fuego aprende pronto que el fuego no olvida. Anda con cuidado, {hero}.', 'He who commands fire soon learns that fire does not forget. Walk with care, {hero}.'],
  mediate: ['Dos llamas que se hablan dan más luz que una sola. Lo hiciste bien.', 'Two flames that speak to each other give more light than one alone. You did well.'],
  listen: ['Escuchar fue lo más difícil y lo más sabio. Ahora el fuego sabe decir su nombre.', 'Listening was the hardest thing and the wisest. Now the fire knows how to say its own name.'],
  seventh: ['He oído el fuego decir algo que nunca dijo. Dicen que es una voz nueva. Yo digo que es muy vieja.', 'I have heard the fire say something it never said. They say it is a new voice. I say it is a very old one.'],
});
const ARDAN = by('ardan', {
  impose: ['La Manada obedece. Pero un Alfa sabe cuándo la obediencia pesa más que la lealtad.', 'The Pack obeys. But an Alpha knows when obedience weighs more than loyalty.'],
  mediate: ['Las bestias suben al anochecer y las aves bajan al alba. Nunca vi a la Manada tan tranquila.', 'The beasts climb at dusk and the birds descend at dawn. I have never seen the Pack so calm.'],
  listen: ['Por primera vez en siglos nadie nos manda. Y la Manada no sabe qué hacer con tanto silencio… ni con tanta paz.', 'For the first time in centuries no one commands us. And the Pack does not know what to do with so much quiet… or so much peace.'],
  seventh: ['La Manada la oye. Una voz que no pide nada. Es la única que he querido seguir.', 'The Pack hears it. A voice that asks for nothing. It is the only one I have ever wished to follow.'],
});
const BOREAL = by('boreal', {
  impose: ['El cielo está en calma, sí… pero yo no vuelo tranquilo. Mucho orden, poco viento.', 'The sky is calm, yes… but I do not fly easy. Much order, little wind.'],
  mediate: ['¡Vuelo por encima de la Grieta cada mañana y nadie me lanza una sola ráfaga! ¡Increíble!', 'I fly over the Rift every morning and no one hurls a single gust at me! Incredible!'],
  listen: ['Se oye todo, ¿sabes? Hasta el aleteo de los gorriones. Es agotador… y precioso.', 'One hears everything, you know? Even the flutter of sparrows. It is exhausting… and lovely.'],
  seventh: ['Me ha pasado algo raro: ahora sé lo que quiere decir el viento antes de que sople.', 'Something strange has happened to me: now I know what the wind means before it blows.'],
});
const CIERZO = by('cierzo', {
  impose: ['Servimos a la Armonía. No pregunto más. Nunca me gustó preguntar… hasta hoy.', 'We serve the Harmony. I ask no more. I never liked asking… until today.'],
  mediate: ['Las Aves y las Bestias comparten el cielo. Si alguien me lo hubiera dicho hace un año, me habría reído.', 'The Birds and the Beasts share the sky. If anyone had told me a year ago I would have laughed.'],
  listen: ['Dejamos de vigilar y empezamos a escuchar. Resulta que se oye mejor desde el suelo.', 'We stopped watching and began to listen. It turns out one hears better from the ground.'],
  seventh: ['Las Aves guardan una voz nueva. No hace falta vigilarla: se vigila sola.', 'The Birds keep a new voice. There is no need to watch over it: it watches over itself.'],
});
const NIMBO = by('nimbo', {
  impose: ['Las nubes están muy quietas hoy. A mí me gustaban cuando se perseguían.', 'The clouds are very still today. I liked them better when they chased each other.'],
  mediate: ['¡Hoy he visto a una nube de la mañana saludar a una de la noche! ¡Se rozaron y todo!', 'Today I saw a morning cloud greet an evening one! They brushed against each other and everything!'],
  listen: ['Las nubes por fin dicen lo que piensan. Y piensan cosas muy tontas, ¡me encantan!', 'The clouds finally say what they think. And they think very silly things, I love them!'],
  seventh: ['Hay una nube nueva en el cielo que no se mueve ni se deshace. Creo que es la voz.', 'There is a new cloud in the sky that neither moves nor dissolves. I think it is the voice.'],
});
const BRASA = by('brasa', {
  impose: ['Todo el mundo hace lo que toca. Yo… quisiera hacer algo que no toque, por una vez.', 'Everyone does what they should. I… would like to do something I should not, just once.'],
  mediate: ['¡Subí a los dos riscos en un día! ¡Las aves tienen unas vistas buenísimas y las bestias, mejor comida!', 'I climbed both cliffs in one day! The birds have great views and the beasts have better food!'],
  listen: ['No sabía que el silencio podía ser tan ruidoso. Me gusta. ¿Sabes qué más? Me gusta que me escuchen.', 'I did not know silence could be so loud. I like it. You know what else? I like being listened to.'],
  seventh: ['Siento un cosquilleo en las orejas desde aquel día. Creo que es la voz diciendo mi nombre.', 'I have had a tickle in my ears since that day. I think it is the voice saying my name.'],
});
const LUMEN_POST = by('lumen', {
  impose: ['Todo está en su sitio, {hero}. Y a veces eso es lo que más me asusta.', 'Everything is in its place, {hero}. And sometimes that is what frightens me most.'],
  mediate: ['Has tendido un puente, {hero}. Y yo estoy aprendiendo a cruzarlo.', 'You have built a bridge, {hero}. And I am learning to cross it.'],
  listen: ['Respiro mejor que nunca. Gracias por oírnos a todos, {hero}.', 'I breathe better than ever. Thank you for hearing us all, {hero}.'],
  seventh: ['Todavía la oigo, {hero}. La Séptima Voz. Siempre estará cuando uno la necesite.', 'I can still hear it, {hero}. The Seventh Voice. It will always be there when one needs it.'],
}, 'Happy');

const MOLTRES = by('moltres', {
  impose: ['Cumplo la Armonía. Sigo ardiendo, {hero}, aunque ya no sé para qué.', 'I keep the Harmony. I still burn, {hero}, though I no longer know why.'],
  mediate: ['Hoy he dejado que Entei me vea amanecer. Es todo lo que quería.', 'Today I let Entei watch me at daybreak. It is all I wanted.'],
  listen: ['Dije lo que callé un siglo y el cielo no se vino abajo. Qué cosa más rara.', 'I said what I held back for a century and the sky did not fall. How strange.'],
  seventh: ['Esa voz lleva mi llama y la de los demás. Ya no ardo sola.', 'That voice carries my flame and the others’. I no longer burn alone.'],
}, 'Normal');
const ENTEI = by('entei', {
  impose: ['Obedezco, {hero}. Pero cada noche me pregunto si Moltres también quería obedecer.', 'I obey, {hero}. But each night I wonder whether Moltres wanted to obey as well.'],
  mediate: ['Hablamos cada mañana, Moltres y yo. Hay mucho que recuperar.', 'We talk every morning, Moltres and I. There is much to make up.'],
  listen: ['Dejé de esconder el fuego bajo la tierra. Que se vea. Que se oiga.', 'I stopped hiding the fire beneath the earth. Let it be seen. Let it be heard.'],
  seventh: ['Esa voz recuerda hasta lo que yo no dije. No sé cómo se lo agradeceré.', 'That voice remembers even what I did not say. I do not know how I shall thank it.'],
}, 'Normal');
const ARTICUNO = by('articuno', {
  impose: ['Veo el cielo quieto y no encuentro nada que nombrar. Me gustaba más cuando se rompía.', 'I see the sky still and find nothing to name. I liked it better when it was breaking.'],
  mediate: ['Ahora nombro lo que veo: es hermoso. Y se lo digo a Suicune.', 'Now I name what I see: it is beautiful. And I tell Suicune.'],
  listen: ['Cada voz tiene su silencio, y los he aprendido todos. No los lleno: los acompaño.', 'Every voice has its silence, and I have learned them all. I do not fill them: I keep them company.'],
  seventh: ['Esa palabra de seis silencios… la voy diciendo bajito, para no gastarla.', 'That word of six silences… I say it softly, so as not to wear it out.'],
}, 'Normal');
const SUICUNE = by('suicune', {
  impose: ['El agua corre por donde la mandan. Echo de menos perderme.', 'The water runs where it is told. I miss getting lost.'],
  mediate: ['Dejo mensajes en cada orilla. Articuno los lee desde arriba. Responde.', 'I leave messages on every shore. Articuno reads them from above. And answers.'],
  listen: ['Ya no busco el eco de la Escarcha: me llega solo.', 'I no longer search for the echo of the Frost: it reaches me by itself.'],
  seventh: ['El mensaje que no dejé llegó solo. Así funciona esa voz, {hero}.', 'The message I never left arrived by itself. That is how that voice works, {hero}.'],
}, 'Normal');
const ZAPDOS = by('zapdos', {
  impose: ['Ni un trueno de más. Ni uno de menos. Me aburro, {hero}.', 'Not one thunderclap too many. Not one too few. I am bored, {hero}.'],
  mediate: ['¡Espero la respuesta y Raikou la da! ¡Se puede, {hero}! ¡Se puede!', 'I wait for the answer and Raikou gives it! It can be done, {hero}! It can!'],
  listen: ['Hoy me callé un rato y oí a Raikou. Mañana pienso callarme otro rato.', 'Today I fell silent for a while and heard Raikou. Tomorrow I plan to fall silent for another.'],
  seventh: ['Ahora lo sé: un trueno solo se oye cuando alguien lo espera. Siempre habrá alguien.', 'Now I know: a thunderclap is only heard when someone waits for it. There will always be someone.'],
}, 'Normal');
const RAIKOU = by('raikou', {
  impose: ['Estamos juntos y no me sirve de nada. Dime, {hero}: ¿esto es la Armonía?', 'We are together and it is of no use to me. Tell me, {hero}: is this the Harmony?'],
  mediate: ['Subo cada tarde adonde Zapdos pueda oírme. Y baja él también. Nos vemos en medio.', 'I climb each evening to where Zapdos can hear me. And he comes down too. We meet halfway.'],
  listen: ['Tronar donde pueda oírme es todo lo que quería. Gracias por escucharme, {hero}.', 'To thunder where he can hear me is all I wanted. Thank you for listening to me, {hero}.'],
  seventh: ['Esa voz suena como el trueno que no llegué a dar. Por fin ha sonado.', 'That voice sounds like the thunder I never gave. At last it has sounded.'],
}, 'Normal');
const SILENCIO = by('silencio', {
  impose: ['Estoy quieto, {hero}. Pero no dormido. Te recuerdo lo que dije: el silencio se alimenta de lo que no se dice.', 'I am still, {hero}. But not asleep. I remind you of what I said: silence feeds on what is not said.'],
  mediate: ['Estoy en calma. Ya no hay nada que me alimente.', 'I am calm. There is nothing left to feed me.'],
  listen: ['Fui oído. Es todo lo que quise desde el principio.', 'I was heard. It is all I ever wanted from the start.'],
  seventh: ['Ya no soy el Silencio. Soy parte de una voz. Gracias por recordarlo, {hero}.', 'I am no longer the Silence. I am part of a voice. Thank you for remembering, {hero}.'],
}, 'Normal');

/** Lo que dice cada personaje tras el final (clave: el `id` del personaje en el mapa). */
export const POST: Record<string, Post> = {
  // Prado Albor y Aldea de Ceniza
  'garra-prado': all('garra', ['¡Hola, héroe! Con tantas cosas buenas pasando, los negocios van como una seda. Compra algo, que luego no habrá.', 'Hello, hero! With so many good things happening, business is silky smooth. Buy something, there will not be later.']),
  'savia-prado': all('savia', ['Cuida de ti. Los finales felices también cansan, y no hay nada como un buen descanso.', 'Take care of yourself. Happy endings are tiring too, and there is nothing like a good rest.']),
  'aska-prado': ASKA,
  'boreal-prado': BOREAL,
  'aska-circulo': ASKA,
  'brasa-aldea': BRASA,
  'lumen-aldea': LUMEN_POST,
  'ardan-aldea': ARDAN,
  'ambar-aldea': all('ambar', ['Tengo la leche caliente y la mesa puesta. Tú siéntate, que esta casa es tuya.', 'I have the milk warm and the table set. You sit down, this house is yours.']),
  'cenizo-aldea': all('cenizo', ['¡Hoy el camino del este está tranquilo! Mi guardia es más aburrida… y me encanta.', 'The eastern road is quiet today! My watch is duller… and I love it.']),
  'chispa-aldea': all('chispa', ['¡Mira, mira! ¡Hoy no me han regañado por jugar con fuego! ¡Es el mejor día!', 'Look, look! Today no one scolded me for playing with fire! It is the best day!']),
  // Paso de los Vigías
  'garra-vigias': all('garra', ['El Paso nunca había tenido tantos clientes. ¡Los paraguas, a mitad de precio… para ti!', 'The Pass has never had so many customers. Umbrellas, half price… for you!']),
  'cefira-vigias': all('cefira', ['Entre las Aves y las Bestias ya no hay heridas que curar. Solo rasguños. Es un trabajo muy distinto.', 'Between the Birds and the Beasts there are no wounds left to heal. Only scratches. It is very different work.']),
  'nimbo-vigias': NIMBO,
  'boreal-vigias': BOREAL,
  'cierzo-vigias': CIERZO,
  'cresta-guardia': all('cresta', ['Antes cerraba la escalera. Hoy la abro a todo el mundo. Es lo que haces cuando entiendes de qué iba la prueba.', 'I used to close the stairs. Today I open them to everyone. It is what you do when you understand what the trial was about.'], 'Normal'),
  'cresta-vigias': all('cresta', ['Antes cerraba la escalera. Hoy la abro a todo el mundo. Es lo que haces cuando entiendes de qué iba la prueba.', 'I used to close the stairs. Today I open them to everyone. It is what you do when you understand what the trial was about.'], 'Normal'),
  // Alba y Ceniza
  'heliana-alba': all('heliana', ['Las flores del sendero han vuelto a abrirse. Las vi crecer mientras volvías de la Grieta.', 'The flowers on the trail have bloomed again. I watched them grow while you were returning from the Rift.']),
  'garra-alba': all('garra', ['Aquí llegan montañeros de todo Eldara. ¡Mi tienda es su primera parada!', 'Climbers from all over Eldara come here. My shop is their first stop!']),
  ascua: all('ascua', ['Vigilé el santuario por mi deber. Hoy lo vigilo por gusto. Es otro tipo de guardia.', 'I watched over the shrine out of duty. Today I watch over it for pleasure. It is a different kind of watch.'], 'Normal'),
  moltres: MOLTRES,
  fumarola: all('fumarola', ['La ruta de la Ceniza ya no humea de rabia. Solo de la comida de los viajeros.', 'The Ash road no longer smokes with anger. Only with the travellers’ cooking.']),
  forja: all('forja', ['Seguí forjando, aunque el fuego ya no necesite defensa. Ahora forjo herramientas. Son más útiles.', 'I kept forging, though the fire no longer needs defending. Now I forge tools. They are more useful.'], 'Normal'),
  entei: ENTEI,
  // Escarcha y Aurora
  nivea: all('nivea', ['La nieve cae más suave últimamente. Creo que es porque nadie la manda.', 'The snow falls softer lately. I think it is because no one commands it.']),
  'garra-escarcha': all('garra', ['¿Frío? ¡Para eso están mis bufandas! ¡Hoy con descuento… por haber salvado el mundo!', 'Cold? That is what my scarves are for! Discounted today… for saving the world!']),
  gelida: all('gelida', ['El hielo ya no se resbala solo. Ahora hay que cruzarlo con paciencia, como lo demás.', 'The ice no longer slips on its own. Now it must be crossed with patience, like everything else.'], 'Normal'),
  articuno: ARTICUNO,
  marea: all('marea', ['La lluvia ahora cae cuando quiere. Y cuando no, el sol sale a ver qué pasa.', 'The rain now falls when it wants. And when it does not, the sun comes out to see what is happening.']),
  cala: all('cala', ['Las compuertas están abiertas para siempre. El agua no necesita más permiso.', 'The sluices are open for good. The water needs no more permission.'], 'Normal'),
  suicune: SUICUNE,
  // Trueno y Tormenta
  faro: all('faro', ['Mi luz sigue encendida, aunque la tormenta ya no pide guía. Hay quien la ve desde lejos y sonríe.', 'My light is still lit, though the storm no longer needs guiding. Some see it from afar and smile.']),
  'garra-trueno': all('garra', ['¡Pararrayos de segunda mano! ¡Ya no hacen falta, pero son de buen metal!', 'Second-hand lightning rods! They are no longer needed, but they are good metal!']),
  centella: all('centella', ['Aprendí a esperar la respuesta. Me costó un siglo… y nueve rayos.', 'I learned to wait for the answer. It cost me a century… and nine lightning bolts.'], 'Normal'),
  zapdos: ZAPDOS,
  pelusa: all('pelusa', ['La llanura sigue con su arena, pero ya no con su sed. Alguien le contó una buena historia.', 'The plain still has its sand, but no longer its thirst. Someone told it a good story.']),
  vislumbre: all('vislumbre', ['La huella de ceniza del santuario ya no quema. Ahora solo marca el camino.', 'The ash trail in the shrine no longer burns. Now it merely marks the way.'], 'Normal'),
  raikou: RAIKOU,
  // La Grieta y las Ruinas
  calma: all('calma', ['Los escombros del camino se han asentado. Hasta las piedras parecen más tranquilas. Descansa un poco.', 'The rubble on the road has settled. Even the stones seem calmer. Rest a while.']),
  'lumen-grieta': LUMEN_POST,
  'moltres-grieta': MOLTRES,
  'articuno-grieta': ARTICUNO,
  'zapdos-grieta': ZAPDOS,
  'cierzo-grieta': CIERZO,
  'boreal-grieta': BOREAL,
  'nimbo-grieta': NIMBO,
  'entei-grieta': ENTEI,
  'suicune-grieta': SUICUNE,
  'raikou-grieta': RAIKOU,
  'aska-grieta': ASKA,
  'ardan-grieta': ARDAN,
  'brasa-grieta': BRASA,
  silencio: SILENCIO,
};

/** Lo que dice un personaje tras el final, o null si aún no se ha terminado el juego o no tiene frase nueva. */
export function postScript(npcId: string, f: Flags): Script | null {
  const e = endingOf(f);
  const post = POST[npcId];
  if (!e || !post) return null;
  // Lumen evoluciona la primera vez que se le habla tras el final
  if (npcId.startsWith('lumen') && !f.lumen_evolved) return LUMEN_EVOLVES[e];
  const pair = Array.isArray(post.lines) ? post.lines : post.lines[e];
  return [say(post.who, L(pair[0], pair[1]), post.mood ?? 'Happy')];
}
