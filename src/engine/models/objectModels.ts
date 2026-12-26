import type { PieceId } from '@/engine/models/catalog';
import { tileToWorld, type WorldMapData } from '@/world/map';
import { isChest, isSwitch, type ChestDef, type ObjectDef, type SwitchDef } from '@/world/objects';

/** Giro de la tapa de un cofre abierto, en grados alrededor de x (negativo = el frente sube), y su velocidad al moverse. */
export const LID_OPEN_DEG = -112;
export const LID_SPEED = 9;

/** Altura de la bisagra de la tapa sobre el suelo y su desvío hacia atrás respecto al centro del cofre. */
export const LID_HINGE = { y: 0.34, z: -0.23 } as const;

/** La pieza de un interruptor según su estilo y si está activado (cada estado es un modelo). */
export const switchPiece = (style: SwitchDef['style'], lit: boolean): PieceId => `sw-${style}-${lit ? 'on' : 'off'}` as PieceId;

/** Un objeto del mundo con lo que hay que dibujar: su posición y las piezas que lo forman. */
export type ObjectModel =
  | { kind: 'chest'; def: ChestDef; x: number; z: number; body: PieceId; lid: PieceId }
  | { kind: 'switch'; def: SwitchDef; x: number; z: number; off: PieceId; on: PieceId };

/**
 * Los cofres e interruptores de una zona con sus modelos. Función pura: no depende del estado (qué cofre está abierto o
 * qué interruptor está encendido lo decide el componente), así que se puede probar sin dibujar nada. Las verjas son
 * casillas (`gate`) y las coloca el mapa; los tramos cambian casillas, así que tampoco están aquí.
 */
export function modelsForObjects(map: WorldMapData, objects: readonly ObjectDef[]): ObjectModel[] {
  const out: ObjectModel[] = [];
  for (const o of objects) {
    if (isChest(o)) {
      const { x, z } = tileToWorld(map, o.tx, o.tz);
      out.push({ kind: 'chest', def: o, x, z, body: 'chest-a', lid: 'chestlid-a' });
    } else if (isSwitch(o)) {
      const { x, z } = tileToWorld(map, o.tx, o.tz);
      out.push({ kind: 'switch', def: o, x, z, off: switchPiece(o.style, false), on: switchPiece(o.style, true) });
    }
  }
  return out;
}

/** Un paso de la animación de la tapa: se acerca al ángulo objetivo sin pasarse (suavizado exponencial, indep. de los fps). */
export function stepLid(angle: number, target: number, dt: number): number {
  const k = 1 - Math.exp(-LID_SPEED * Math.max(0, dt));
  const next = angle + (target - angle) * k;
  return Math.abs(target - next) < 0.05 ? target : next;
}
