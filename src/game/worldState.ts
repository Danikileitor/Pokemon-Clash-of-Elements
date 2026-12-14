import { getSetting } from '@/game/settings';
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

/** Qué se puede usar ahora mismo con la tecla E: hablar con un personaje, abrir un cofre o activar un interruptor. */
export type NearbyKind = 'talk' | 'chest' | 'switch';
export const useNearby = create<{ npcId: string | null; kind: NearbyKind }>(() => ({ npcId: null, kind: 'talk' }));

/** Casillas de gracia (sin encuentros salvajes) tras un combate o al cambiar de zona. */
export const graceSteps = () => -getSetting('encounter.grace_steps');
