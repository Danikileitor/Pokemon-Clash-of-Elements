import { L, say, type Script } from './types.ts';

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
