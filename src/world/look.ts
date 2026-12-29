import type { ZoneId } from '@/world/zones';

/**
 * El «ambiente» de cada zona con el dibujo mejorado: color del cielo, luz ambiente, sol, niebla y sombras. Es un dato
 * puro (sin PlayCanvas) para poder probarlo; `Atmosphere` lo aplica a la escena. El dibujo clásico no lo usa: conserva
 * su aspecto de siempre (`CLASSIC_LOOK`).
 */
export type Biome = 'home' | 'fire' | 'ice' | 'water' | 'storm' | 'ruins' | 'rift';

export interface Look {
  /** Color de fondo de la cámara (el cielo), `#rrggbb`. */
  sky: string;
  /** Luz ambiente, cada canal de 0 a 1. */
  ambient: readonly [number, number, number];
  sun: {
    color: string;
    intensity: number;
    /** Inclinación del sol sobre el horizonte (grados): más bajo, sombras más largas. */
    pitch: number;
    /** Giro del sol alrededor del eje vertical (grados). */
    yaw: number;
  };
  /** Niebla lineal en unidades de mundo (1 = una casilla), o `null` si no hay. El color suele ser el del cielo. */
  fog: { color: string; start: number; end: number } | null;
  shadows: boolean;
}

/** El aspecto de siempre (dibujo clásico): sin niebla ni sombras. */
export const CLASSIC_LOOK: Look = {
  sky: '#9fd3f0',
  ambient: [0.45, 0.47, 0.55],
  sun: { color: '#ffffff', intensity: 1.1, pitch: 50, yaw: 30 },
  fog: null,
  shadows: false,
};

/** Un ambiente por bioma: tonos cálidos y sombras suaves, de diorama. */
export const BIOME_LOOKS: Record<Biome, Look> = {
  home: {
    sky: '#a9d8f2',
    ambient: [0.5, 0.5, 0.56],
    sun: { color: '#fff1d6', intensity: 1.15, pitch: 42, yaw: 28 },
    fog: { color: '#c0e2f3', start: 24, end: 58 },
    shadows: true,
  },
  fire: {
    sky: '#f0b07a',
    ambient: [0.55, 0.44, 0.4],
    sun: { color: '#ffc58a', intensity: 1.2, pitch: 35, yaw: 20 },
    fog: { color: '#e8a67a', start: 20, end: 52 },
    shadows: true,
  },
  ice: {
    sky: '#cfe4f5',
    ambient: [0.52, 0.56, 0.68],
    sun: { color: '#e8f1ff', intensity: 1.05, pitch: 48, yaw: 35 },
    fog: { color: '#dcecf8', start: 18, end: 50 },
    shadows: true,
  },
  water: {
    sky: '#8fd6e3',
    ambient: [0.46, 0.54, 0.62],
    sun: { color: '#fff4d9', intensity: 1.1, pitch: 45, yaw: 25 },
    fog: { color: '#a3dce6', start: 22, end: 56 },
    shadows: true,
  },
  storm: {
    sky: '#6d6f8f',
    ambient: [0.4, 0.4, 0.52],
    sun: { color: '#d9d6ff', intensity: 0.95, pitch: 55, yaw: 40 },
    fog: { color: '#8a8aa8', start: 16, end: 46 },
    shadows: true,
  },
  ruins: {
    sky: '#9a96ad',
    ambient: [0.46, 0.44, 0.52],
    sun: { color: '#f0dcc0', intensity: 1.0, pitch: 40, yaw: 15 },
    fog: { color: '#aaa3b5', start: 18, end: 50 },
    shadows: true,
  },
  rift: {
    sky: '#5a3a4a',
    ambient: [0.46, 0.38, 0.4],
    sun: { color: '#ffb48f', intensity: 1.12, pitch: 32, yaw: 10 },
    fog: { color: '#7a4a4a', start: 14, end: 42 },
    shadows: true,
  },
};

/** El bioma de cada zona. Es un `Record` completo: si se añade una zona, no compila hasta que tenga bioma. */
export const ZONE_BIOME: Record<ZoneId, Biome> = {
  meadow: 'home',
  sendero: 'home',
  aldea: 'home',
  camino: 'home',
  vigias: 'home',
  alba: 'fire',
  santuario_alba: 'fire',
  ceniza: 'fire',
  caldera: 'fire',
  escarcha: 'ice',
  cumbre_escarcha: 'ice',
  orilla: 'water',
  santuario_aurora: 'water',
  trueno: 'storm',
  cumbre_tormenta: 'storm',
  llanura: 'storm',
  santuario_rayo: 'storm',
  ruinas: 'ruins',
  camino_grieta: 'ruins',
  grieta: 'rift',
};

/** El ambiente de una zona: el de su bioma con el dibujo mejorado, el de siempre con el clásico. */
export function lookFor(zone: ZoneId, renderer: 'classic' | 'enhanced'): Look {
  return renderer === 'enhanced' ? BIOME_LOOKS[ZONE_BIOME[zone]] : CLASSIC_LOOK;
}

/** Lo que hay ahora mismo en la cámara y el sol de la escena, para comprobar si algo ha deshecho el ambiente. */
export interface AtmosphereReading {
  shadows: boolean;
  sunIntensity: number;
  /** Color de fondo de la cámara, `#rrggbb` en minúsculas. */
  sky: string;
}

/**
 * ¿Se ha desviado la escena del ambiente que toca? Pasa si algo (por ejemplo React al volver a dibujar la cámara y el sol)
 * reaplica sus valores por defecto: el sol pierde las sombras y el cielo vuelve a su color de arranque.
 * `shadows` es lo que debe haber (ya contando el ajuste del jugador).
 */
export function atmosphereDrifted(read: AtmosphereReading, look: Look, shadows: boolean): boolean {
  return read.shadows !== shadows || Math.abs(read.sunIntensity - look.sun.intensity) > 1e-3 || read.sky.toLowerCase() !== look.sky.toLowerCase();
}

/** Resolución del mapa de sombras: más baja en móviles y tabletas, que van justos de GPU. */
export const shadowResolution = (touch: boolean): number => (touch ? 1024 : 2048);

/** Hasta dónde llegan las sombras desde la cámara, en unidades de mundo (más allá no se dibujan). */
export const SHADOW_DISTANCE = 36;
