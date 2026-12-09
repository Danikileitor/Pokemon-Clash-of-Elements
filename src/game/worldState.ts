import { create } from 'zustand';

/** Dónde estaba el jugador en el mundo, para volver al mismo sitio tras un combate. */
export interface WorldPosition {
  x: number;
  z: number;
  direction: number;
  /** Pasos recorridos sobre hierba desde el último combate (negativo = periodo de gracia). */
  grassSteps: number;
}

export const worldPosition: { current: WorldPosition | null } = { current: null };

/** Personaje con el que se puede hablar ahora mismo (para mostrar «E · Hablar»). */
export const useNearby = create<{ npcId: string | null }>(() => ({ npcId: null }));
