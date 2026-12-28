import { ecoWarning } from './ecos.ts';
import { credits, flag, L, postpone, say, type EndingId, type Script, type Step } from './types.ts';

/** Capítulo 12 · Eldara Respira. Los Ecos Perdidos: lo que cada Guardián no llegó a decir. */

const echo = (es: string, en: string): Script => [
  say('narrator', L(es, en)),
];

/** Lo que se oye al abrir cada Eco Perdido (clave: la bandera que marca). */
export const ECO_SCRIPTS: Record<string, Script> = {
  eco_moltres: echo(
    'Bajo una losa del altar late un eco tibio, una llama diminuta que no quema: «Te oía, Entei. Cada amanecer te oía bajo la tierra, y cada amanecer fingí que era el viento.»',
    'Beneath a slab of the altar beats a warm echo, a tiny flame that does not burn: “I heard you, Entei. Every dawn I heard you beneath the earth, and every dawn I pretended it was the wind.”',
  ),
  eco_entei: echo(
    'En un rincón de la isla de lava descansa un eco de brasa dormida: «Te vi pasar sobre mí cien años, Moltres. Quise gritar que bajaras. Me bastó con arder.»',
    'In a corner of the lava island rests an echo of a sleeping ember: “I watched you pass above me for a hundred years, Moltres. I wanted to shout for you to come down. Burning was enough for me.”',
  ),
  eco_articuno: echo(
    'Entre el hielo de la cumbre brilla un eco cristalino, quieto como una gota helada: «Veía cada grieta del cielo y no dije ninguna. Perdóname, Suicune: callé por mirar.»',
    'Among the ice of the summit gleams a crystal echo, still as a frozen drop: “I saw every crack in the sky and named none. Forgive me, Suicune: I stayed silent for the sake of watching.”',
  ),
  eco_suicune: echo(
    'Bajo el agua retirada corre todavía un eco, como un hilo que no sabe dónde acabar: «Busqué en cada orilla el eco de la Escarcha y no dejé un mensaje. Ahora sé que debí dejarlo.»',
    'Beneath the receded water an echo still runs, like a thread that does not know where it ends: “I searched every shore for the echo of the Frost and left no message. Now I know I should have.”',
  ),
  eco_zapdos: echo(
    'Sobre un pararrayos olvidado chisporrotea un eco de luz: «Gritaba el nombre de Raikou al cielo sin esperar respuesta. Hoy sí esperaría.»',
    'Upon a forgotten lightning rod crackles an echo of light: “I called Raikou’s name to the sky without waiting for an answer. Today I would wait.”',
  ),
  eco_raikou: echo(
    'En un poste apagado se esconde un eco sordo, de trueno que no llegó a sonar: «Cada vez que Zapdos tronaba yo respondía bajo tierra. Debí tronar donde él pudiera oírme.»',
    'Within an unlit post hides a muffled echo, of a thunder that never sounded: “Each time Zapdos thundered I answered beneath the earth. I should have thundered where he could hear me.”',
  ),
};

// ---------------------------------------------------------------------------------------------------------------
// Los finales. Se disparan en el cráter de La Grieta tras vencer a la tormenta (capítulo 11 completo). Cada final
// marca su bandera y `game_complete` ANTES de la escena, así que cerrar la partida a mitad no la repite.
// ---------------------------------------------------------------------------------------------------------------

type Mood = 'Normal' | 'Happy' | 'Worried' | 'Determined' | 'Surprised';
const line = (who: Parameters<typeof say>[0], es: string, en: string, emo: Mood = 'Normal') => say(who, L(es, en), emo);

/** El cielo se cierra: igual en todos los finales. */
const SKY_CLOSES: Script = [
  say('narrator', L(
    'Las dos franjas del cielo se rozan, tiemblan… y se cierran. Donde estuvo la Grieta queda una línea fina de luz, como la cicatriz de algo que ha dejado de doler.',
    'The two bands of the sky touch, tremble… and close. Where the Rift stood there remains a thin line of light, like the scar of something that has stopped hurting.',
  )),
  say('narrator', L(
    'Por primera vez en un siglo, los Seis están en el mismo lugar y ninguno mira al suelo.',
    'For the first time in a century the Six stand in the same place and none of them looks at the ground.',
  )),
];

const ending = (id: EndingId, endingStep: Step, scene: Script): Script => [
  endingStep,
  flag('game_complete'),
  ...SKY_CLOSES,
  ...scene,
  credits(id),
];

/**
 * Antes de un final que podría ser el oculto, si faltan Ecos Perdidos: una última pregunta. «Aún no» aplaza el final
 * (no marca nada) y deja libre el cráter; al salir y volver a entrar se ofrece otra vez.
 */
export const warnedEnding = (script: Script) => (f: Record<string, boolean>): Script => [
  {
    kind: 'choice',
    prompt: ecoWarning(f),
    options: [
      { text: L('Sí, cerrar el Día Partido ahora', 'Yes, close the Sundered Day now'), then: script },
      { text: L('Aún no', 'Not yet'), then: [postpone()] },
    ],
  },
];

export const ENDING_IMPOSE: Script = ending('impose', flag('ending_impose'), [
  line('moltres', 'Una sola Armonía. Que así sea… si es lo que has decidido.', 'A single Harmony. So be it… if it is what you have decided.', 'Worried'),
  line('entei', 'Obedeceré. Pero recuerda, {hero}: lo que se obedece sin ser entendido solo espera su momento.', 'I will obey. But remember, {hero}: what is obeyed without being understood only waits for its moment.', 'Worried'),
  line('articuno', 'El cielo está en calma. Ojalá ese silencio sea paz.', 'The sky is calm. I hope that silence is peace.', 'Worried'),
  line('suicune', 'El agua corre por donde le dices. Antes corría porque quería.', 'The water runs where you tell it to. Before, it ran because it wanted to.', 'Worried'),
  line('zapdos', 'Ni un trueno de más. Ni uno de menos. Qué raro es no tener nada que gritar.', 'Not one thunderclap too many. Not one too few. How strange to have nothing to shout.', 'Worried'),
  line('raikou', 'Estamos juntos. No sé si eso era lo que queríamos.', 'We are together. I do not know if that was what we wanted.', 'Worried'),
  line('lumen', 'Todo está en orden, {hero}. Entonces… ¿por qué me cuesta tanto respirar?', 'Everything is in order, {hero}. Then… why is it so hard for me to breathe?', 'Worried'),
  say('narrator', L(
    'Eldara queda en calma. Es una calma ordenada, firme, de las que no se rompen con facilidad. Y en el fondo de la Torre Ceniza, algo diminuto escucha y espera.',
    'Eldara falls calm. It is an orderly, firm calm, the kind that does not break easily. And deep in the Ash Tower, something tiny listens and waits.',
  )),
]);

export const ENDING_MEDIATE: Script = ending('mediate', flag('ending_mediate'), [
  line('moltres', 'Hablaste por mí con palabras que yo no sabía decir. Gracias.', 'You spoke for me with words I did not know how to say. Thank you.', 'Happy'),
  line('entei', 'Y por mí. Nunca pensé que un puente pudiera hacerse de ceniza.', 'And for me. I never thought a bridge could be made of ash.', 'Happy'),
  line('articuno', 'Tendré que aprender a nombrar lo que veo. Empezaré ahora mismo: es hermoso.', 'I shall have to learn to name what I see. I will begin right now: it is beautiful.', 'Happy'),
  line('suicune', 'Dejaré mensajes en cada orilla. Alguien los leerá.', 'I will leave messages on every shore. Someone will read them.', 'Happy'),
  line('zapdos', '¡Y yo esperaré la respuesta! Lo prometo. Cuando me canse… respiraré.', 'And I will wait for the answer! I promise. When I tire… I will breathe.', 'Happy'),
  line('raikou', 'Subiré donde puedas oírme, Zapdos. Y bajarás tú también.', 'I will climb where you can hear me, Zapdos. And you will come down too.', 'Happy'),
  line('lumen', '¡Lo has conseguido, {hero}! Ahora todos hablan a la vez… y, por una vez, no me importa.', 'You did it, {hero}! Now they all talk at once… and, for once, I do not mind.', 'Happy'),
  say('narrator', L(
    'Entre las dos escaleras de la Grieta hay ahora un camino que se recorre en ambos sentidos. Las aves bajan al amanecer; las bestias suben al anochecer. Se cruzan a medio camino y se saludan.',
    'Between the two stairs of the Rift there is now a path walked in both directions. The birds descend at dawn; the beasts climb at dusk. They meet halfway and greet one another.',
  )),
]);

export const ENDING_LISTEN: Script = ending('listen', flag('ending_listen'), [
  line('moltres', 'Devolviste las Brasas sin pedir nada a cambio. Nunca vi a nadie hacer eso.', 'You returned the Embers asking nothing in exchange. I have never seen anyone do that.', 'Surprised'),
  line('entei', 'No ordenaste ni mediaste. Escuchaste. Y por escucharte… nos escuchamos.', 'You neither commanded nor mediated. You listened. And by listening to you… we listened to each other.', 'Happy'),
  line('articuno', 'Cada voz tenía su silencio. Tú los oíste todos y no los llenaste.', 'Every voice had its silence. You heard them all and did not fill them.', 'Happy'),
  line('suicune', 'Así corre el agua cuando nadie la guía: busca, se pierde, se encuentra.', 'This is how water runs when no one guides it: it searches, loses itself, finds itself.', 'Happy'),
  line('zapdos', 'Me escuché gritar durante un siglo. Hoy me callé y oí a Raikou. Es mejor.', 'I listened to myself shouting for a century. Today I fell silent and heard Raikou. It is better.', 'Happy'),
  line('raikou', 'Dijiste que veníais a oír. Es lo único que nunca nos habían dicho.', 'You said you came to listen. It is the only thing no one had ever said to us.', 'Happy'),
  line('lumen', 'No has ganado nada, {hero}, y has cambiado todo. No sé cómo se hace eso.', 'You won nothing, {hero}, and changed everything. I do not know how that is done.', 'Surprised'),
  say('narrator', L(
    'Nadie dio órdenes aquella tarde. Eldara respiró sola, sin que nadie se lo pidiera, como respira quien por fin se sabe escuchado.',
    'No one gave orders that afternoon. Eldara breathed on her own, without anyone asking, the way one breathes who at last knows they are heard.',
  )),
]);

export const ENDING_SEVENTH: Script = ending('seventh', flag('ending_seventh'), [
  say('narrator', L(
    'Los seis ecos que recogiste laten a la vez en tu pecho. Cada uno es lo que un Guardián no dijo; juntos, son otra cosa. Una voz que no es de nadie y es de todos.',
    'The six echoes you gathered beat as one in your chest. Each is what a Guardian left unsaid; together they are something else. A voice that belongs to no one and to everyone.',
  )),
  line('moltres', 'Eso era… lo mío. Lo que callé al amanecer. ¿Cómo lo tienes tú?', 'That was… mine. What I held back at dawn. How do you have it?', 'Surprised'),
  line('entei', 'Y lo mío. Lo que no dije bajo la tierra. Lo guardaste sin traicionarlo.', 'And mine. What I did not say beneath the earth. You kept it without betraying it.', 'Surprised'),
  line('articuno', 'Seis silencios hechos una sola palabra. No la conozco, pero la entiendo.', 'Six silences made one word. I do not know it, but I understand it.', 'Happy'),
  line('suicune', 'Es el mensaje que no dejé en ninguna orilla. Ya llegó.', 'It is the message I left on no shore. It has arrived.', 'Happy'),
  line('zapdos', 'Y es la respuesta que yo no esperé. Qué tonto fui.', 'And it is the answer I did not wait for. How foolish I was.', 'Happy'),
  line('raikou', 'La Séptima Voz. No manda, no pide. Solo recuerda lo que nos dolió callar.', 'The Seventh Voice. It does not command, it does not ask. It only remembers what it hurt us to keep silent.', 'Happy'),
  line('lumen', '{hero}… la oigo. Todos los que callan algo importante… la oigo.', '{hero}… I hear it. Everyone who keeps something important unsaid… I hear it.', 'Surprised'),
  say('narrator', L(
    'La piedra de la Torre Ceniza, que se había aquietado, se enciende una última vez, no de dolor, sino de memoria. Un siglo de silencios descansa por fin en una sola voz que nadie tiene que empuñar.',
    'The stone of the Ash Tower, once stilled, lights one last time, not with pain but with memory. A century of silences rests at last in a single voice no one has to wield.',
  )),
]);
