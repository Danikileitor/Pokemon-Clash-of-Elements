import { useLang } from '@/i18n';

/** Nombre en español e inglés y color de cada tipo. */
export const TYPE_INFO: Record<string, { es: string; en: string; color: string }> = {
  normal: { es: 'Normal', en: 'Normal', color: '#9a9a8a' },
  fire: { es: 'Fuego', en: 'Fire', color: '#f0652b' },
  water: { es: 'Agua', en: 'Water', color: '#4a8fe8' },
  electric: { es: 'Eléctrico', en: 'Electric', color: '#f2c81f' },
  grass: { es: 'Planta', en: 'Grass', color: '#5bb450' },
  ice: { es: 'Hielo', en: 'Ice', color: '#6fd0e0' },
  fighting: { es: 'Lucha', en: 'Fighting', color: '#c0453a' },
  poison: { es: 'Veneno', en: 'Poison', color: '#a35bb8' },
  ground: { es: 'Tierra', en: 'Ground', color: '#d2b45a' },
  flying: { es: 'Volador', en: 'Flying', color: '#8fa6f0' },
  psychic: { es: 'Psíquico', en: 'Psychic', color: '#ef5b8f' },
  bug: { es: 'Bicho', en: 'Bug', color: '#9bb52a' },
  rock: { es: 'Roca', en: 'Rock', color: '#b5a14f' },
  ghost: { es: 'Fantasma', en: 'Ghost', color: '#6a5a9e' },
  dragon: { es: 'Dragón', en: 'Dragon', color: '#6a4fe0' },
  dark: { es: 'Siniestro', en: 'Dark', color: '#6a5646' },
  steel: { es: 'Acero', en: 'Steel', color: '#9aa6b8' },
  fairy: { es: 'Hada', en: 'Fairy', color: '#ee8fc0' },
};

export const typeLabel = (t: string) => TYPE_INFO[t]?.[useLang.getState().lang] ?? t;
export const typeColor = (t: string) => TYPE_INFO[t]?.color ?? '#777';
