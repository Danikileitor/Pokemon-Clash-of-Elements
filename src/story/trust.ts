import type { GuardianId } from '@/battle/aidDefs';
import { flag, L, say, type Script, type Text } from './types.ts';

/** Postjuego · La Prueba de Confianza: cada Guardián se ofrece a caminar contigo si demuestras que sabes oírlo luchando. */

type Mood = 'Normal' | 'Happy' | 'Worried' | 'Determined' | 'Surprised';
type Pair = [es: string, en: string];

export interface TrustScripts {
  /** Antes de la prueba: se ofrece y te reta. */
  intro: Script;
  /** Al ganar (y solo al ganar): marca `trust_<g>`. */
  won: Script;
  /** Al perder: te anima. Nunca marca nada. */
  lost: Script;
  /** Al volver a hablarle tras perder. */
  retry: Script;
  /** Superada la prueba y aún sin unirse: pide que lo lleves. */
  offer: Script;
  /** Ya se ha unido. */
  joined: Script;
  /** Has cerrado el popup sin dejar hueco. */
  later: Script;
  /** Texto del cartel al unirse. */
  joinedText: Text;
}

const S = (who: GuardianId, p: Pair, mood: Mood = 'Normal') => say(who, L(p[0], p[1]), mood);

function make(
  g: GuardianId,
  t: { intro: Pair[]; won: Pair[]; lost: Pair; retry: Pair; offer: Pair[]; joined: Pair; later: Pair; join: Pair },
): TrustScripts {
  const trustFlag = flag(`trust_${g}`);
  return {
    intro: t.intro.map((p) => S(g, p, 'Determined')),
    won: [...t.won.map((p) => S(g, p, 'Happy')), trustFlag],
    lost: [S(g, t.lost, 'Normal')],
    retry: [S(g, t.retry, 'Determined')],
    offer: t.offer.map((p) => S(g, p, 'Happy')),
    joined: [S(g, t.joined, 'Happy')],
    later: [S(g, t.later, 'Normal')],
    joinedText: L(t.join[0], t.join[1]),
  };
}

export const TRUST: Record<GuardianId, TrustScripts> = {
  moltres: make('moltres', {
    intro: [
      ['Ya no ardo sola, {hero}. Pero un siglo de soledad deja huella: ven conmigo y mereceré tu camino. Antes, demuéstrame que me oyes incluso entre las llamas.', 'I no longer burn alone, {hero}. But a century of solitude leaves its mark: come with me and I shall deserve your road. First, show me you hear me even among the flames.'],
      ['Esta es mi Prueba de Confianza. ¡Que el amanecer decida!', 'This is my Trial of Trust. Let the dawn decide!'],
    ],
    won: [['Me oíste. Incluso cuando mi fuego gritaba, me oíste.', 'You heard me. Even when my fire was shouting, you heard me.']],
    lost: ['No ha sido suficiente… todavía. El amanecer vuelve cada día, {hero}. Vuelve tú también.', 'It was not enough… yet. Dawn returns every day, {hero}. Return as well.'],
    retry: ['¿Otra vez? El amanecer no se cansa. ¡Adelante!', 'Again? Dawn does not tire. Come on!'],
    offer: [['Pasaste mi prueba. Mi llama es tuya si quieres llevarla.', 'You passed my trial. My flame is yours if you wish to carry it.'], ['No para mandar, no para obedecer: para caminar al lado.', 'Not to command, not to obey: to walk beside you.']],
    joined: ['Camino contigo, {hero}. Que sea un amanecer largo.', 'I walk with you, {hero}. May it be a long dawn.'],
    later: ['Haz sitio cuando quieras. Esperaré aquí: el amanecer sabe esperar.', 'Make room whenever you like. I will wait here: dawn knows how to wait.'],
    join: ['Moltres se une a tu equipo.', 'Moltres joins your team.'],
  }),
  entei: make('entei', {
    intro: [
      ['La tierra me guardó cien años bajo su peso. Si quieres que suba contigo, enséñame que sabes aguantar lo que el volcán arroja.', 'The earth kept me beneath its weight for a hundred years. If you want me to rise with you, show me you can withstand what the volcano hurls.'],
      ['Mi Prueba de Confianza. ¡Que la ceniza hable!', 'My Trial of Trust. Let the ash speak!'],
    ],
    won: [['Aguantaste. Y no huiste. Eso es más de lo que hice yo bajo la tierra.', 'You withstood it. And you did not flee. That is more than I did beneath the earth.']],
    lost: ['El fuego no perdona a la primera. Descansa y vuelve, {hero}.', 'Fire does not forgive the first time. Rest and return, {hero}.'],
    retry: ['La Caldera sigue encendida. ¿Otra vez?', 'The Caldera still burns. Once more?'],
    offer: [['Has superado mi prueba. Subiré contigo, si me lo permites.', 'You have passed my trial. I shall rise with you, if you allow it.'], ['No bajo órdenes: bajo palabra.', 'Not under orders: under my word.']],
    joined: ['El volcán camina. Y camina contigo, {hero}.', 'The volcano walks. And it walks with you, {hero}.'],
    later: ['Haz sitio y subiré. La ceniza espera.', 'Make room and I will rise. The ash waits.'],
    join: ['Entei se une a tu equipo.', 'Entei joins your team.'],
  }),
  articuno: make('articuno', {
    intro: [
      ['Vi cada grieta del cielo y no dije ninguna. Si quieres que vuele contigo, demuéstrame que sabes mirar… y decir lo que ves.', 'I saw every crack in the sky and named none. If you want me to fly with you, show me you know how to look… and say what you see.'],
      ['Mi Prueba de Confianza. ¡Que el hielo sea testigo!', 'My Trial of Trust. Let the ice be witness!'],
    ],
    won: [['Dijiste lo que veías. Eso, {hero}, es lo que me faltaba.', 'You said what you saw. That, {hero}, is what I was missing.']],
    lost: ['Aún no. Pero has mirado bien. Vuelve cuando quieras.', 'Not yet. But you looked well. Return whenever you like.'],
    retry: ['El hielo no se derrite por esperar. Inténtalo otra vez.', 'Ice does not melt for waiting. Try again.'],
    offer: [['Pasaste la prueba. Volaré a tu lado, si quieres.', 'You passed the trial. I shall fly at your side, if you wish.'], ['Desde arriba lo veo todo. Ahora quiero verlo contigo.', 'From above I see everything. Now I want to see it with you.']],
    joined: ['Voy contigo, {hero}. Te diré siempre lo que vea.', 'I go with you, {hero}. I will always tell you what I see.'],
    later: ['Haz sitio. El cielo no se va a ninguna parte.', 'Make room. The sky is going nowhere.'],
    join: ['Articuno se une a tu equipo.', 'Articuno joins your team.'],
  }),
  suicune: make('suicune', {
    intro: [
      ['Busqué en cada orilla un eco que no llegó. Si quieres que corra contigo, demuéstrame que sabes seguir el agua sin ahogarla.', 'I searched every shore for an echo that never came. If you want me to run with you, show me you can follow the water without drowning it.'],
      ['Mi Prueba de Confianza. ¡Que la Aurora decida!', 'My Trial of Trust. Let the Aurora decide!'],
    ],
    won: [['Seguiste mi curso sin intentar guiarlo. Así corre el agua cuando alguien la entiende.', 'You followed my course without trying to steer it. That is how water runs when someone understands it.']],
    lost: ['El agua cae y vuelve a subir. Vuelve tú también, {hero}.', 'Water falls and rises again. Return too, {hero}.'],
    retry: ['La Aurora sigue aquí. ¿Otra vez?', 'The Aurora is still here. Once more?'],
    offer: [['Superaste mi prueba. Correré a tu lado, si me dejas.', 'You passed my trial. I will run at your side, if you let me.'], ['Siempre quise dejar un mensaje. Ahora tengo a quién dárselo.', 'I always wanted to leave a message. Now I have someone to give it to.']],
    joined: ['Voy contigo, {hero}. Dejaré mensajes por el camino.', 'I go with you, {hero}. I will leave messages along the way.'],
    later: ['Haz sitio. El agua siempre encuentra su hueco.', 'Make room. Water always finds its place.'],
    join: ['Suicune se une a tu equipo.', 'Suicune joins your team.'],
  }),
  zapdos: make('zapdos', {
    intro: [
      ['¡Un siglo gritando sin esperar respuesta! Si quieres que truene contigo, demuéstrame que sabes esperar… ¡y luego responder!', 'A century of shouting without waiting for an answer! If you want me to thunder with you, show me you can wait… and then answer!'],
      ['¡Mi Prueba de Confianza! ¡Que el trueno decida!', 'My Trial of Trust! Let the thunder decide!'],
    ],
    won: [['¡Esperaste y respondiste! ¡Un trueno solo se oye así!', 'You waited and you answered! That is the only way a thunderclap is heard!']],
    lost: ['¡Ni un rayo más por hoy! Descansa y vuelve, {hero}.', 'Not one more bolt today! Rest and return, {hero}.'],
    retry: ['¡Otra tormenta! ¿Estás listo?', 'Another storm! Are you ready?'],
    offer: [['¡Superaste mi prueba! Volaré contigo, si quieres.', 'You passed my trial! I will fly with you, if you wish.'], ['Y esta vez, prometo esperar la respuesta.', 'And this time, I promise to wait for the answer.']],
    joined: ['¡Truena el cielo contigo, {hero}! ¡Qué buen día!', 'The sky thunders with you, {hero}! What a fine day!'],
    later: ['Haz sitio. ¡Esperaré! Estoy aprendiendo.', 'Make room. I will wait! I am learning.'],
    join: ['Zapdos se une a tu equipo.', 'Zapdos joins your team.'],
  }),
  raikou: make('raikou', {
    intro: [
      ['Respondí bajo tierra a un trueno que no me oía. Si quieres que corra contigo, demuéstrame que sabes estar donde pueda oírte.', 'I answered beneath the earth a thunder that could not hear me. If you want me to run with you, show me you can be where I can be heard.'],
      ['Mi Prueba de Confianza. ¡Que la tormenta diga!', 'My Trial of Trust. Let the storm speak!'],
    ],
    won: [['Estabas donde yo podía oírte. Eso es todo lo que quería.', 'You were where I could hear you. That is all I wanted.']],
    lost: ['El trueno vuelve a sonar. Intenta de nuevo, {hero}.', 'The thunder sounds again. Try once more, {hero}.'],
    retry: ['La Llanura aguarda. ¿Otra vez?', 'The Plain waits. Once more?'],
    offer: [['Pasaste mi prueba. Correré contigo, si quieres.', 'You passed my trial. I will run with you, if you wish.'], ['Y tronaré donde puedas oírme.', 'And I will thunder where you can hear me.']],
    joined: ['Voy contigo, {hero}. Ya no responderé bajo tierra.', 'I go with you, {hero}. I will no longer answer beneath the earth.'],
    later: ['Haz sitio. Esperaré donde puedas oírme.', 'Make room. I will wait where you can hear me.'],
    join: ['Raikou se une a tu equipo.', 'Raikou joins your team.'],
  }),
};
