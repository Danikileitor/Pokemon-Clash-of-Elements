import { L, type EndingId, type Text } from './types.ts';

/** Contenido de los créditos: el epílogo de cada final y las secciones comunes. */

export const CREDITS_TITLE: Text = L('Pokémon: Clash of Elements', 'Pokémon: Clash of Elements');

/** Lo que cuenta el epílogo según el final que tomó el jugador. */
export const EPILOGUE: Record<EndingId, { title: Text; text: Text }> = {
  impose: {
    title: L('Final · La Armonía impuesta', 'Ending · The Imposed Harmony'),
    text: L(
      'Los Seis obedecieron una sola Armonía, y Eldara quedó en calma. Pero hay silencios que se parecen demasiado a la paz, y algunos días el viento trae un eco que nadie se atreve a contestar.',
      'The Six obeyed a single Harmony, and Eldara fell calm. But some silences look too much like peace, and on certain days the wind carries an echo that no one dares answer.',
    ),
  },
  mediate: {
    title: L('Final · La Armonía tendida', 'Ending · The Bridged Harmony'),
    text: L(
      'Hablaste por los dos lados hasta que dejaron de necesitar un intérprete. Entre las aves y las bestias hay ahora una escalera de ceniza que se recorre en ambos sentidos.',
      'You spoke for both sides until they no longer needed an interpreter. Between the birds and the beasts there is now a stair of ash that is walked in both directions.',
    ),
  },
  listen: {
    title: L('Final · La Armonía escuchada', 'Ending · The Heard Harmony'),
    text: L(
      'Devolviste las Brasas y escuchaste. Nadie ganó, nadie perdió: los Seis aprendieron a decir en voz alta lo que habían callado un siglo, y Eldara respiró por primera vez sin que nadie la mandara.',
      'You returned the Embers and you listened. No one won, no one lost: the Six learned to say aloud what they had kept silent for a century, and Eldara breathed for the first time without anyone ordering it to.',
    ),
  },
  seventh: {
    title: L('Final secreto · La Séptima Voz', 'Secret ending · The Seventh Voice'),
    text: L(
      'Recogiste lo que cada Guardián no llegó a decir. Con los seis ecos juntos nació una séptima voz: no manda, no pide, solo recuerda. Desde entonces, cada vez que alguien calla algo importante, Eldara lo oye.',
      'You gathered what each Guardian never managed to say. With the six echoes together a seventh voice was born: it does not command, it does not ask, it only remembers. Since then, whenever someone keeps something important unsaid, Eldara hears it.',
    ),
  },
};

export interface CreditsSection {
  heading: Text;
  lines: Text[];
}

export const CREDITS_SECTIONS: CreditsSection[] = [
  {
    heading: L('Historia y diálogos', 'Story and dialogue'),
    lines: [L('Escritos por Claude, de Anthropic', 'Written by Claude, from Anthropic')],
  },
  {
    heading: L('Dirección del proyecto', 'Project direction'),
    lines: [L('Danikileitor', 'Danikileitor')],
  },
  {
    heading: L('Arte', 'Art'),
    lines: [
      L('Sprites animados y retratos: Pokémon Mystery Dungeon SpriteCollab', 'Animated sprites and portraits: Pokémon Mystery Dungeon SpriteCollab'),
      L('sprites.pmdcollab.org y sus artistas', 'sprites.pmdcollab.org and its artists'),
    ],
  },
  {
    heading: L('Música', 'Music'),
    lines: [
      L('Pistas de zonas, santuarios y combates: compuestas por Claude, de Anthropic, mediante síntesis por código', 'Zone, sanctuary and battle tracks: composed by Claude, from Anthropic, through code synthesis'),
    ],
  },
  {
    heading: L('Datos y sonido', 'Data and sound'),
    lines: [L('Datos y gritos de los Pokémon: PokéAPI', 'Pokémon data and cries: PokéAPI')],
  },
  {
    heading: L('Tecnología', 'Technology'),
    lines: [L('PlayCanvas · React · Supabase · Netlify', 'PlayCanvas · React · Supabase · Netlify')],
  },
  {
    heading: L('Aviso', 'Notice'),
    lines: [
      L('Proyecto de fans, gratuito y sin ánimo de lucro.', 'Fan project, free and non-profit.'),
      L('Pokémon es marca de Nintendo, Game Freak y The Pokémon Company.', 'Pokémon is a trademark of Nintendo, Game Freak and The Pokémon Company.'),
    ],
  },
];

export const CREDITS_THANKS: Text = L('Gracias por escuchar.', 'Thank you for listening.');
