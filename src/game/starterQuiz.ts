import type { ElementType, StarterCandidate, StatKey } from '@/data/types';
import { useLang } from '@/i18n';
import { QUIZ_EN } from '@/i18n/quizEn';

/** Puntos que una respuesta suma a afinidades de tipo y de estadística. */
export interface Weights {
  types?: Partial<Record<ElementType, number>>;
  stats?: Partial<Record<StatKey, number>>;
}

export interface QuizOption {
  text: string;
  weights: Weights;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: [QuizOption, QuizOption, QuizOption, QuizOption];
}

export const QUIZ: QuizQuestion[] = [
  {
    id: 'sabado',
    text: 'Es sábado por la mañana y no tienes ningún plan. ¿Qué haces?',
    options: [
      { text: 'Salgo a correr o a entrenar hasta quedar agotado.', weights: { types: { fighting: 2, fire: 1 }, stats: { attack: 1, speed: 1 } } },
      { text: 'Me quedo en casa leyendo o inventando cosas.', weights: { types: { psychic: 2, steel: 1 }, stats: { spAttack: 2 } } },
      { text: 'Me voy a explorar la naturaleza.', weights: { types: { grass: 2, bug: 1, flying: 1, poison: 1 }, stats: { hp: 1 } } },
      { text: 'Quedo con amigos y vamos improvisando.', weights: { types: { normal: 2, fairy: 1, electric: 1 }, stats: { speed: 1 } } },
    ],
  },
  {
    id: 'paisaje',
    text: '¿Qué paisaje te transmite más calma?',
    options: [
      { text: 'Una playa al amanecer.', weights: { types: { water: 3 }, stats: { spDefense: 1 } } },
      { text: 'Un bosque después de la lluvia.', weights: { types: { grass: 2, bug: 1, poison: 1 }, stats: { hp: 1 } } },
      { text: 'Una montaña cubierta de nieve.', weights: { types: { ice: 2, rock: 1, steel: 1 }, stats: { defense: 1 } } },
      { text: 'Un cielo de tormenta en el horizonte.', weights: { types: { electric: 2, flying: 1, dragon: 1 }, stats: { speed: 1 } } },
    ],
  },
  {
    id: 'virtud',
    text: '¿Cuál dirías que es tu mayor virtud?',
    options: [
      { text: 'La pasión: cuando algo me importa, lo doy todo.', weights: { types: { fire: 3 }, stats: { attack: 2 } } },
      { text: 'La paciencia y el aguante.', weights: { types: { ground: 2, rock: 1, steel: 1 }, stats: { defense: 1, hp: 1 } } },
      { text: 'El ingenio: siempre encuentro otra forma de hacerlo.', weights: { types: { psychic: 1, poison: 2, dark: 1 }, stats: { spAttack: 2 } } },
      { text: 'La lealtad hacia la gente que quiero.', weights: { types: { normal: 1, fairy: 1, fighting: 1 }, stats: { hp: 1, spDefense: 1 } } },
    ],
  },
  {
    id: 'problema',
    text: 'Ante un problema difícil, ¿qué haces?',
    options: [
      { text: 'Lo afronto de frente, sin rodeos.', weights: { types: { fighting: 2, fire: 1 }, stats: { attack: 2 } } },
      { text: 'Busco una solución astuta que nadie espera.', weights: { types: { dark: 2, psychic: 1, poison: 2 }, stats: { speed: 1, spAttack: 1 } } },
      { text: 'Pido ayuda y lo resolvemos en equipo.', weights: { types: { fairy: 2, normal: 1, water: 1 }, stats: { spDefense: 1 } } },
      { text: 'Espero con calma el momento justo para actuar.', weights: { types: { ghost: 2, ground: 1, ice: 1 }, stats: { defense: 1 } } },
    ],
  },
  {
    id: 'ritmo',
    text: '¿Con qué ritmo vives el día a día?',
    options: [
      { text: 'Rápido y siempre en movimiento.', weights: { types: { electric: 2, flying: 1 }, stats: { speed: 3 } } },
      { text: 'Tranquilo y sin prisas.', weights: { types: { grass: 1, ground: 1, normal: 1, water: 1 }, stats: { hp: 2 } } },
      { text: 'A rachas: mucha intensidad y luego descanso.', weights: { types: { fire: 1, dragon: 2 }, stats: { attack: 2 } } },
      { text: 'Constante y metódico.', weights: { types: { steel: 2, rock: 1, bug: 1 }, stats: { defense: 2 } } },
    ],
  },
  {
    id: 'objeto',
    text: 'Solo puedes llevar un objeto contigo en todo momento. ¿Cuál eliges?',
    options: [
      { text: 'Una brújula.', weights: { types: { flying: 2, ground: 1 }, stats: { speed: 1 } } },
      { text: 'Un amuleto antiguo.', weights: { types: { ghost: 2, fairy: 1, psychic: 1 }, stats: { spDefense: 1 } } },
      { text: 'Una navaja multiusos.', weights: { types: { steel: 1, bug: 1, poison: 2, dark: 1 }, stats: { attack: 1 } } },
      { text: 'Un termo con algo caliente.', weights: { types: { fire: 2, normal: 1 }, stats: { hp: 1 } } },
    ],
  },
  {
    id: 'clima',
    text: '¿Qué clima prefieres?',
    options: [
      { text: 'Sol de pleno verano.', weights: { types: { fire: 2, grass: 1 }, stats: { spAttack: 1 } } },
      { text: 'Lluvia constante.', weights: { types: { water: 2, electric: 1 }, stats: { spDefense: 1 } } },
      { text: 'Nieve y aire helado.', weights: { types: { ice: 3 }, stats: { defense: 1 } } },
      { text: 'Viento fuerte.', weights: { types: { flying: 2, dragon: 1, bug: 1 }, stats: { speed: 1 } } },
    ],
  },
  {
    id: 'papel',
    text: 'En un grupo, ¿qué papel sueles tener?',
    options: [
      { text: 'El que protege a los demás.', weights: { types: { steel: 1, rock: 1, ground: 1, water: 1 }, stats: { defense: 2, hp: 1 } } },
      { text: 'El que da el primer golpe.', weights: { types: { fire: 1, dragon: 1, fighting: 1 }, stats: { attack: 2, speed: 1 } } },
      { text: 'El que lo planea todo, como un buen estratega.', weights: { types: { psychic: 1, dark: 1, bug: 1 }, stats: { spAttack: 2 } } },
      { text: 'El que anima a todos.', weights: { types: { fairy: 1, normal: 1, electric: 1 }, stats: { hp: 1, speed: 1 } } },
    ],
  },
  {
    id: 'admiracion',
    text: '¿Qué cualidad admiras más en los demás?',
    options: [
      { text: 'La fuerza.', weights: { types: { fighting: 2, rock: 1, ground: 1 }, stats: { attack: 2 } } },
      { text: 'La elegancia.', weights: { types: { fairy: 1, ice: 1, flying: 1, psychic: 1 }, stats: { spAttack: 1, speed: 1 } } },
      { text: 'El misterio.', weights: { types: { ghost: 2, dark: 1, poison: 2 }, stats: { spDefense: 1 } } },
      { text: 'La nobleza.', weights: { types: { dragon: 2, normal: 1, steel: 1 }, stats: { hp: 2 } } },
    ],
  },
  {
    id: 'animal',
    text: '¿Con qué animal te identificas más?',
    options: [
      { text: 'Un lobo.', weights: { types: { dark: 1, normal: 1, fighting: 1 }, stats: { attack: 1, speed: 1 } } },
      { text: 'Un águila.', weights: { types: { flying: 2, electric: 1 }, stats: { speed: 1, spAttack: 1 } } },
      { text: 'Un gato.', weights: { types: { psychic: 1, ghost: 1, electric: 1, normal: 1 }, stats: { speed: 1 } } },
      { text: 'Una tortuga.', weights: { types: { water: 1, rock: 1, steel: 1, ground: 1 }, stats: { defense: 2 } } },
    ],
  },
  {
    id: 'ruido',
    text: 'Es de noche y oyes un ruido extraño en casa. ¿Qué haces?',
    options: [
      { text: 'Cojo lo primero que encuentro y voy a ver qué pasa.', weights: { types: { fighting: 1, fire: 1 }, stats: { attack: 2 } } },
      { text: 'Me quedo quieto en la oscuridad y escucho.', weights: { types: { ghost: 1, dark: 1, ground: 1 }, stats: { spDefense: 1, defense: 1 } } },
      { text: 'Enciendo todas las luces de la casa.', weights: { types: { electric: 2, normal: 1 }, stats: { speed: 1 } } },
      { text: 'Lo investigo con método, paso a paso.', weights: { types: { steel: 1, bug: 1, psychic: 1 }, stats: { spAttack: 1, defense: 1 } } },
    ],
  },
  {
    id: 'legado',
    text: 'Al final de la aventura, ¿qué te gustaría que dijeran de ti?',
    options: [
      { text: 'Que nunca se rindió.', weights: { types: { fire: 1, fighting: 1, rock: 1 }, stats: { hp: 1, attack: 1 } } },
      { text: 'Que fue la persona más sabia.', weights: { types: { psychic: 2, grass: 1 }, stats: { spAttack: 1, spDefense: 1 } } },
      { text: 'Que protegió a todos los que tenía cerca.', weights: { types: { steel: 1, ground: 1, fairy: 1, water: 1 }, stats: { defense: 1, spDefense: 1, hp: 1 } } },
      { text: 'Que fue imparable.', weights: { types: { electric: 1, dragon: 1, flying: 1, dark: 1 }, stats: { speed: 1, attack: 1 } } },
    ],
  },
];

/** Texto de una pregunta en un idioma (el español es el original). */
export function questionText(q: QuizQuestion, lang = useLang.getState().lang): string {
  return lang === 'en' ? QUIZ_EN[q.id].text : q.text;
}

/** Texto de una opción de una pregunta en un idioma. */
export function optionText(q: QuizQuestion, index: number, lang = useLang.getState().lang): string {
  return lang === 'en' ? QUIZ_EN[q.id].options[index] : q.options[index].text;
}

const STAT_KEYS: StatKey[] = ['hp', 'attack', 'defense', 'spAttack', 'spDefense', 'speed'];

/** Peso de las estadísticas frente al de los tipos al puntuar. */
const STAT_FACTOR = 0.35;

/** Tope del perfil relativo de una estadística, para que los perfiles extremos no dominen. */
const MAX_SHARE = 1.8;

/**
 * Ordena los candidatos de mayor a menor afinidad con las respuestas.
 * `answers[i]` es el índice (0-3) de la opción elegida en la pregunta i.
 * Los empates se desempatan al azar para que dos jugadores con las mismas respuestas
 * no vean siempre el mismo Pokémon entre candidatos igual de afines.
 */
export function rankStarters(
  answers: number[],
  candidates: StarterCandidate[],
  random: () => number = Math.random,
): StarterCandidate[] {
  const typeTotals: Partial<Record<ElementType, number>> = {};
  const statTotals: Partial<Record<StatKey, number>> = {};

  answers.forEach((choice, i) => {
    const option = QUIZ[i]?.options[choice];
    if (!option) return;
    for (const [t, v] of Object.entries(option.weights.types ?? {}) as [ElementType, number][]) {
      typeTotals[t] = (typeTotals[t] ?? 0) + v;
    }
    for (const [s, v] of Object.entries(option.weights.stats ?? {}) as [StatKey, number][]) {
      statTotals[s] = (statTotals[s] ?? 0) + v;
    }
  });

  return candidates
    .map((c) => {
      // Media de los tipos: así un doble tipo no puntúa el doble que uno de tipo único.
      const typeScore =
        c.types.reduce((sum, t) => sum + (typeTotals[t] ?? 0), 0) / Math.max(1, c.types.length);
      // Perfil relativo: qué parte de sus estadísticas totales está en cada una (promedio = 1).
      // Así no ganan siempre los Pokémon de mayor poder total, sino los de perfil más afín.
      const total = STAT_KEYS.reduce((sum, k) => sum + c.stats[k], 0) || 1;
      const statScore = STAT_KEYS.reduce(
        (sum, k) =>
          sum + (statTotals[k] ?? 0) * Math.min(MAX_SHARE, (c.stats[k] / total) * STAT_KEYS.length),
        0,
      );
      return { c, score: typeScore + STAT_FACTOR * statScore + random() * 0.001 };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}
