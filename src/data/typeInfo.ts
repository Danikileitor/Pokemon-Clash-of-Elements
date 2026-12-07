/** Nombre en español y color de cada tipo. */
export const TYPE_INFO: Record<string, { es: string; color: string }> = {
  normal: { es: 'Normal', color: '#9a9a8a' },
  fire: { es: 'Fuego', color: '#f0652b' },
  water: { es: 'Agua', color: '#4a8fe8' },
  electric: { es: 'Eléctrico', color: '#f2c81f' },
  grass: { es: 'Planta', color: '#5bb450' },
  ice: { es: 'Hielo', color: '#6fd0e0' },
  fighting: { es: 'Lucha', color: '#c0453a' },
  poison: { es: 'Veneno', color: '#a35bb8' },
  ground: { es: 'Tierra', color: '#d2b45a' },
  flying: { es: 'Volador', color: '#8fa6f0' },
  psychic: { es: 'Psíquico', color: '#ef5b8f' },
  bug: { es: 'Bicho', color: '#9bb52a' },
  rock: { es: 'Roca', color: '#b5a14f' },
  ghost: { es: 'Fantasma', color: '#6a5a9e' },
  dragon: { es: 'Dragón', color: '#6a4fe0' },
  dark: { es: 'Siniestro', color: '#6a5646' },
  steel: { es: 'Acero', color: '#9aa6b8' },
  fairy: { es: 'Hada', color: '#ee8fc0' },
};

export const typeLabel = (t: string) => TYPE_INFO[t]?.es ?? t;
export const typeColor = (t: string) => TYPE_INFO[t]?.color ?? '#777';
