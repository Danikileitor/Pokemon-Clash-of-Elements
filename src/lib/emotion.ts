import type { Ailment } from '@/battle/engine';

/** Expresiones de SpriteCollab que usamos. No todos los Pokémon tienen todas, por eso cada una lleva sus sustitutas. */
export type Emotion = 'Normal' | 'Worried' | 'Pain' | 'Crying' | 'Sad' | 'Sigh' | 'Stunned' | 'Dizzy';

const FALLBACKS: Record<Emotion, Emotion[]> = {
  Normal: ['Normal'],
  Worried: ['Worried', 'Sad'],
  Pain: ['Pain', 'Worried', 'Sad'],
  Crying: ['Crying', 'Pain', 'Sad'],
  Sad: ['Sad', 'Worried'],
  Sigh: ['Sigh', 'Sad'],
  Stunned: ['Stunned', 'Dizzy'],
  Dizzy: ['Dizzy', 'Stunned', 'Worried'],
};

/** Expresiones a probar, por orden; siempre acaba en «Normal», que todas las especies tienen. */
export const emotionChain = (e: Emotion): Emotion[] => [...FALLBACKS[e], ...(e === 'Normal' ? [] : (['Normal'] as const))];

export interface PortraitState {
  hp: number;
  maxHp: number;
  status?: Ailment | null;
  confused?: boolean;
}

/**
 * Expresión según el estado del Pokémon: debilitado → llora; un estado alterado manda sobre la vida
 * (confusión: mareado, parálisis y congelación: aturdido, quemadura: dolor, veneno: triste, sueño: cansado);
 * sin estado, según la vida que le queda.
 */
export function emotionFor({ hp, maxHp, status, confused }: PortraitState): Emotion {
  if (hp <= 0) return 'Crying';
  if (confused) return 'Dizzy';
  switch (status) {
    case 'paralysis':
    case 'freeze':
      return 'Stunned';
    case 'burn':
      return 'Pain';
    case 'poison':
      return 'Sad';
    case 'sleep':
      return 'Sigh';
  }
  const pct = maxHp > 0 ? hp / maxHp : 1;
  if (pct < 0.25) return 'Pain';
  if (pct < 0.5) return 'Worried';
  return 'Normal';
}

/** Expresiones explícitas (diálogos): la pedida y, si la especie no la tiene, «Normal». */
export const explicitChain = (emotion: string): string[] => (emotion === 'Normal' ? ['Normal'] : [emotion, 'Normal']);
