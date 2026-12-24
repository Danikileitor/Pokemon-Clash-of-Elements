import type { ComponentType } from 'react';
import type { WorldMapData } from '@/world/map';
import type { ObjectDef } from '@/world/objects';
import { resolveRenderer, useGraphics, type Renderer } from '@/game/graphics';

/** Un dibujo del mundo: el terreno y el decorado, y los cofres e interruptores. */
export interface WorldRenderer {
  Map: ComponentType<{ map: WorldMapData }>;
  Objects: ComponentType<{ map: WorldMapData; objects: readonly ObjectDef[] }>;
}

/**
 * El dibujo con modelos 3D. Todavía no existe: lo rellenará la tarea de colocación y carga de modelos. Mientras sea
 * `null`, el mundo se dibuja siempre en «Clásico», elija lo que elija el jugador.
 */
export const ENHANCED_RENDERER: WorldRenderer | null = null;

/** Qué dibujo toca ahora, según la calidad elegida y si el mejorado existe y no ha fallado. */
export function useRenderer(): Renderer {
  const quality = useGraphics((s) => s.quality);
  const failed = useGraphics((s) => s.enhancedFailed);
  return resolveRenderer(quality, ENHANCED_RENDERER !== null, failed);
}
