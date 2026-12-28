import { L, say, type Script } from './types.ts';

/** Los Ecos Perdidos (capítulo 12): seis cofres ocultos, uno en cada santuario, que recogen lo que cada Guardián no dijo. */
export const ECO_GUARDIANS = ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou'] as const;
export type EcoGuardian = (typeof ECO_GUARDIANS)[number];

export const ecoFlag = (g: EcoGuardian): string => `eco_${g}`;

/** Cuántos Ecos Perdidos se han recogido (0 a 6). */
export const ecoCount = (f: Record<string, boolean>): number => ECO_GUARDIANS.filter((g) => !!f[ecoFlag(g)]).length;

export const isEcoGuardian = (who: string): who is EcoGuardian => (ECO_GUARDIANS as readonly string[]).includes(who);

/**
 * Cada Guardián, al hablarle antes de su duelo del Choque, apunta a su propio santuario sin decir dónde está el cofre.
 * Si ya recogiste su eco, da las gracias en su lugar.
 */
const HINTS: Record<EcoGuardian, { hint: [string, string]; thanks: [string, string] }> = {
  moltres: {
    hint: [
      'Y una cosa más, Eco: bajo una losa de mi altar guardo algo que no supe decirle a Entei. Si pasas por allí, quizá a ti sí te lo diga.',
      'And one thing more, Echo: beneath a slab of my altar I keep something I never knew how to say to Entei. If you pass that way, perhaps it will say it to you.',
    ],
    thanks: [
      'Gracias por oír lo que dejé bajo mi altar. Pesaba más que una montaña.',
      'Thank you for hearing what I left beneath my altar. It weighed more than a mountain.',
    ],
  },
  entei: {
    hint: [
      'En un rincón de mi isla de lava dejé una brasa dormida: es lo que nunca le grité a Moltres. No la despiertes si no vas a escucharla.',
      'In a corner of my lava island I left a sleeping ember: it is what I never shouted to Moltres. Do not wake it unless you mean to listen.',
    ],
    thanks: [
      'Despertaste mi brasa y ardió sin quemar. Te lo agradezco.',
      'You woke my ember and it burned without harm. I thank you.',
    ],
  },
  articuno: {
    hint: [
      'Entre el hielo de mi cumbre hay algo quieto que nunca nombré. Si pasas por allí, mira despacio: lo que no se nombra no se ve.',
      'Among the ice of my summit lies something still that I never named. If you pass that way, look slowly: what is not named is not seen.',
    ],
    thanks: [
      'Lo nombraste por mí. Ahora el hielo está un poco más claro.',
      'You named it for me. Now the ice is a little clearer.',
    ],
  },
  suicune: {
    hint: [
      'En mi santuario, junto a las aguas que se retiran, dejé un hilo de voz que no supo dónde acabar. Nadie lo ha leído aún.',
      'In my sanctuary, by the receding waters, I left a thread of voice that did not know where to end. No one has read it yet.',
    ],
    thanks: [
      'Leíste mi hilo hasta el final. Pocos saben seguir el agua tan lejos.',
      'You read my thread to its end. Few know how to follow water that far.',
    ],
  },
  zapdos: {
    hint: [
      '¡Y un pararrayos olvidado de mi cumbre aún chisporrotea con lo que gritaba al cielo sin esperar respuesta! ¡Ve y espéralo tú por mí!',
      'And a forgotten lightning rod on my summit still crackles with what I shouted at the sky without waiting for an answer! Go and wait for it for me!',
    ],
    thanks: [
      '¡Esperaste mi trueno! Nadie lo había hecho. Casi lloro rayos.',
      'You waited for my thunder! No one ever had. I almost wept lightning.',
    ],
  },
  raikou: {
    hint: [
      'Hay un poste apagado en mi santuario donde se esconde un trueno que nunca sonó. Si lo encuentras, que suene por mí.',
      'There is an unlit post in my sanctuary where a thunder that never sounded hides. If you find it, let it sound for me.',
    ],
    thanks: [
      'Mi trueno por fin sonó donde se podía oír. Gracias.',
      'My thunder finally sounded where it could be heard. Thank you.',
    ],
  },
};

/** La frase de pista (o de agradecimiento) que un Guardián añade a su línea previa al duelo. Vacía antes del Acto II. */
export const ecoHint = (who: string, f: Record<string, boolean>): Script => {
  if (!isEcoGuardian(who) || !f.act2_done) return [];
  const t = f[ecoFlag(who)] ? HINTS[who].thanks : HINTS[who].hint;
  return [say(who, L(t[0], t[1]), 'Normal')];
};

/** Lumen avisa de que cada Guardián dejó algo sin decir. Solo mientras falte algún eco y antes de cerrar el Día Partido. */
export const lumenEcoHint = (f: Record<string, boolean>): Script =>
  f.act2_done && !f.game_complete && ecoCount(f) < ECO_GUARDIANS.length
    ? [
        say('lumen', L(
          'Una cosa más, y no sé por qué la sé: cada Guardián dejó algo sin decir en un rincón de su santuario. Si el Eco lo oye, quizá oiga también al Silencio.',
          'One thing more, and I do not know how I know it: each Guardian left something unsaid in a corner of their sanctuary. If the Echo hears it, perhaps it will hear the Silence too.',
        ), 'Worried'),
      ]
    : [];

/** El aviso de antes del final cuando faltan ecos. */
export const ecoWarning = (f: Record<string, boolean>): { es: string; en: string } => {
  const n = ecoCount(f);
  return {
    es: `Aún hay voces sin oír (${n}/${ECO_GUARDIANS.length}). Cerrar el Día Partido ahora lo cambia todo y no se puede deshacer. ¿Seguir?`,
    en: `There are still voices unheard (${n}/${ECO_GUARDIANS.length}). Closing the Sundered Day now changes everything and cannot be undone. Continue?`,
  };
};
