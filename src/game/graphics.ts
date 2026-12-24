import { create } from 'zustand';

/**
 * Calidad gráfica del mundo. «Clásico» dibuja los mapas con figuras simples (el aspecto de siempre); «Mejorado», con
 * modelos 3D; «Automático» usa el mejorado y vuelve solo al clásico si algo falla. El valor se guarda en este
 * navegador (cada dispositivo puede querer una calidad distinta).
 */
export type GraphicsQuality = 'classic' | 'enhanced' | 'auto';
export type Renderer = 'classic' | 'enhanced';

export const QUALITIES: readonly GraphicsQuality[] = ['classic', 'enhanced', 'auto'];
export const DEFAULT_QUALITY: GraphicsQuality = 'auto';
const STORAGE_KEY = 'coe.graphics';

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

function read(): GraphicsQuality {
  try {
    return parseQuality(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_QUALITY;
  }
}

interface GraphicsState {
  quality: GraphicsQuality;
  /** El dibujo mejorado ha fallado en esta sesión (no se guarda: la próxima vez se vuelve a intentar). */
  enhancedFailed: boolean;
  failureReason: string | null;
  setQuality: (quality: GraphicsQuality) => void;
  /** Lo llaman el dibujo mejorado y la carga de modelos cuando no pueden seguir: el mundo pasa al clásico. */
  reportEnhancedFailure: (reason: string) => void;
}

export const useGraphics = create<GraphicsState>((set, get) => ({
  quality: read(),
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
  reportEnhancedFailure: (reason) => {
    if (get().enhancedFailed) return;
    console.warn(`[Gráficos] El dibujo mejorado ha fallado, se usa el clásico: ${reason}`);
    set({ enhancedFailed: true, failureReason: reason });
  },
}));
