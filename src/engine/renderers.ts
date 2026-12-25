import type { ComponentType } from 'react';
import type { WorldMapData } from '@/world/map';
import type { ObjectDef } from '@/world/objects';
import { resolveRenderer, useGraphics, type Renderer } from '@/game/graphics';
import { WorldMapEnhanced } from '@/engine/WorldMapEnhanced';
import { WorldObjectsClassic } from '@/engine/WorldObjectsClassic';

/** Un dibujo del mundo: el terreno y el decorado, y los cofres e interruptores. */
export interface WorldRenderer {
  Map: ComponentType<{ map: WorldMapData }>;
  Objects: ComponentType<{ map: WorldMapData; objects: readonly ObjectDef[] }>;
}

/**
 * El dibujo con modelos 3D. Va por fases: ahora pone modelos en árboles y rocas; el resto del terreno y los cofres e
 * interruptores se siguen dibujando con el dibujo clásico hasta que les toque su turno.
 */
export const ENHANCED_RENDERER: WorldRenderer | null = { Map: WorldMapEnhanced, Objects: WorldObjectsClassic };

/** Lo mismo que `useRenderer`, pero sin hook (para el cargador, que decide fuera de React). */
export function currentRenderer(): Renderer {
  const { quality, enhancedFailed } = useGraphics.getState();
  return resolveRenderer(quality, ENHANCED_RENDERER !== null, enhancedFailed);
}

/** Qué dibujo toca ahora, según la calidad elegida y si el mejorado existe y no ha fallado. */
export function useRenderer(): Renderer {
  const quality = useGraphics((s) => s.quality);
  const failed = useGraphics((s) => s.enhancedFailed);
  return resolveRenderer(quality, ENHANCED_RENDERER !== null, failed);
}
