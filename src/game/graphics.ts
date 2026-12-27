import { create } from 'zustand';

/**
 * Calidad gráfica del mundo. «Clásico» dibuja los mapas con figuras simples (el aspecto de siempre); «Mejorado», con
 * modelos 3D; «Automático» usa el mejorado y vuelve solo al clásico si algo falla. El valor se guarda en este
 * navegador (cada dispositivo puede querer una calidad distinta).
 */
export type GraphicsQuality = 'classic' | 'enhanced' | 'auto';
export type Renderer = 'classic' | 'enhanced';

export const QUALITIES: readonly GraphicsQuality[] = ['classic', 'enhanced', 'auto'];
/**
 * Mientras el dibujo mejorado se termina (mapas 3D, tareas #189 a #200) el valor por defecto es «Clásico»: nadie ve nada a
 * medias. Al terminar la revisión final (#201) pasa a `'auto'`. Para probar el mejorado ahora: `?graphics=enhanced` en la
 * dirección (vale solo para esa visita, no se guarda).
 */
export const DEFAULT_QUALITY: GraphicsQuality = 'classic';
const STORAGE_KEY = 'coe.graphics';
const OPTIONS_KEY = 'coe.graphics.options';

/**
 * Interruptores del dibujo mejorado (con el clásico no hacen nada: no tiene nada de esto). Se guardan por dispositivo.
 *  · `effects`: efectos de pantalla (viñeta, color, brillo y desenfoque).
 *  · `particles`: partículas (humo, brasas, nieve, destellos) y el latido del agua.
 *  · `shadows`: sombras del sol.
 */
export interface GraphicsOptions {
  effects: boolean;
  particles: boolean;
  shadows: boolean;
}
export const OPTION_KEYS: readonly (keyof GraphicsOptions)[] = ['effects', 'particles', 'shadows'];
export const DEFAULT_OPTIONS: Readonly<GraphicsOptions> = { effects: true, particles: true, shadows: true };

/** Lee los interruptores guardados (JSON); lo que falte o esté mal vale el valor por defecto. */
export function parseOptions(raw: unknown): GraphicsOptions {
  const out = { ...DEFAULT_OPTIONS };
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return out;
    }
  }
  if (obj && typeof obj === 'object') {
    for (const k of OPTION_KEYS) {
      const v = (obj as Record<string, unknown>)[k];
      if (typeof v === 'boolean') out[k] = v;
    }
  }
  return out;
}

function readOptions(): GraphicsOptions {
  try {
    return parseOptions(localStorage.getItem(OPTIONS_KEY));
  } catch {
    return { ...DEFAULT_OPTIONS };
  }
}

export function parseQuality(value: unknown): GraphicsQuality {
  return typeof value === 'string' && (QUALITIES as readonly string[]).includes(value) ? (value as GraphicsQuality) : DEFAULT_QUALITY;
}

/**
 * Qué dibujo usar. El clásico siempre se puede; el mejorado solo si existe, si se ha pedido y si no ha fallado en esta
 * sesión (un fallo vale también para «Mejorado»: no se puede dibujar lo que no carga).
 */
export function resolveRenderer(quality: GraphicsQuality, enhancedAvailable: boolean, enhancedFailed: boolean): Renderer {
  if (!enhancedAvailable || enhancedFailed || quality === 'classic') return 'classic';
  return 'enhanced';
}

/** Calidad pedida en la dirección (`?graphics=enhanced`): sirve para probar y no se guarda. */
export function queryOverride(search: string): GraphicsQuality | null {
  const v = new URLSearchParams(search).get('graphics');
  return v && (QUALITIES as readonly string[]).includes(v) ? (v as GraphicsQuality) : null;
}

function read(): GraphicsQuality {
  try {
    const forced = queryOverride(window.location.search);
    if (forced) return forced;
  } catch {
    /* sin ventana (pruebas): se ignora */
  }
  try {
    return parseQuality(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_QUALITY;
  }
}

interface GraphicsState {
  quality: GraphicsQuality;
  options: GraphicsOptions;
  /** El dibujo mejorado ha fallado en esta sesión (no se guarda: la próxima vez se vuelve a intentar). */
  enhancedFailed: boolean;
  failureReason: string | null;
  setQuality: (quality: GraphicsQuality) => void;
  setOption: (key: keyof GraphicsOptions, value: boolean) => void;
  /** Lo llaman el dibujo mejorado y la carga de modelos cuando no pueden seguir: el mundo pasa al clásico. */
  reportEnhancedFailure: (reason: string) => void;
}

export const useGraphics = create<GraphicsState>((set, get) => ({
  quality: read(),
  options: readOptions(),
  enhancedFailed: false,
  failureReason: null,
  setQuality: (quality) => {
    try {
      localStorage.setItem(STORAGE_KEY, quality);
    } catch {
      /* sin almacenamiento: vale solo para esta sesión */
    }
    // Elegir otra calidad es volver a intentarlo: se borra el fallo anterior
    set({ quality, enhancedFailed: false, failureReason: null });
  },
  setOption: (key, value) => {
    const options = { ...get().options, [key]: value };
    try {
      localStorage.setItem(OPTIONS_KEY, JSON.stringify(options));
    } catch {
      /* sin almacenamiento: vale solo para esta sesión */
    }
    set({ options });
  },
  reportEnhancedFailure: (reason) => {
    if (get().enhancedFailed) return;
    console.warn(`[Gráficos] El dibujo mejorado ha fallado, se usa el clásico: ${reason}`);
    set({ enhancedFailed: true, failureReason: reason });
  },
}));
