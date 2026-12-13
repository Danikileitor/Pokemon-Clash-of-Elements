import type { WorldMapData, Tile } from '@/world/map';

/** Quien se mueve por el mundo (el jugador, y más adelante otros personajes). */
export interface Actor {
  /** Posición en el mundo (el mapa está centrado en el origen). */
  x: number;
  z: number;
  /** Fila de la hoja de sprites (0 abajo, 1 abajo-derecha, 2 derecha… ver DIRECTION). */
  direction: number;
  moving: boolean;
  /** Segundos desde que empezó el salto (null = en el suelo). */
  jumpT?: number | null;
  /** Duración del salto: la de la animación Hop de la especie (la fija el sprite al cargarla). */
  hopSeconds?: number;
}

/** Casillas por segundo. */
export const WALK_SPEED = 3.5;
/** Radio de colisión del jugador, en casillas. */
export const ACTOR_RADIUS = 0.28;

const BLOCKING: ReadonlySet<Tile> = new Set<Tile>(['tree', 'water', 'rock', 'wall', 'ember', 'tower', 'banner']);

/** ¿Hay un obstáculo en este punto del mundo? Fuera del mapa cuenta como obstáculo. */
export function blockedAt(map: WorldMapData, x: number, z: number): boolean {
  const tx = Math.floor(x + map.width / 2);
  const tz = Math.floor(z + map.height / 2);
  if (tx < 0 || tz < 0 || tx >= map.width || tz >= map.height) return true;
  return BLOCKING.has(map.tiles[tz][tx]);
}

/** ¿Un círculo-aproximado (cuadrado) de radio r centrado aquí toca algún obstáculo? */
export function collides(map: WorldMapData, x: number, z: number, r = ACTOR_RADIUS): boolean {
  return (
    blockedAt(map, x - r, z - r) ||
    blockedAt(map, x + r, z - r) ||
    blockedAt(map, x - r, z + r) ||
    blockedAt(map, x + r, z + r)
  );
}

// Filas de la hoja de sprites (estándar PMD): 0 abajo, 1 abajo-dcha, 2 dcha, 3 arriba-dcha,
// 4 arriba, 5 arriba-izq, 6 izq, 7 abajo-izq. «Abajo» es hacia la cámara (+z) y «derecha» es +x.
const DIRECTION_BY_SIGNS: Record<string, number> = {
  '0,1': 0,
  '1,1': 1,
  '1,0': 2,
  '1,-1': 3,
  '0,-1': 4,
  '-1,-1': 5,
  '-1,0': 6,
  '-1,1': 7,
};

/** Fila de la hoja de sprites para un vector de movimiento (en el plano del suelo). */
export function directionFromVector(x: number, z: number, fallback = 0): number {
  return DIRECTION_BY_SIGNS[`${Math.sign(x)},${Math.sign(z)}`] ?? fallback;
}

export interface MoveInput {
  /** -1 izquierda, +1 derecha */
  x: number;
  /** -1 arriba (se aleja de la cámara), +1 abajo (hacia la cámara) */
  z: number;
}

/**
 * Avanza al actor `dt` segundos en la dirección pedida. Los ejes se resuelven por separado,
 * así que al chocar con una pared de lado el actor se desliza a lo largo de ella.
 */
export function stepActor(map: WorldMapData, actor: Actor, input: MoveInput, dt: number): void {
  const len = Math.hypot(input.x, input.z);
  if (len === 0) {
    actor.moving = false;
    return;
  }
  actor.moving = true;
  actor.direction = directionFromVector(input.x, input.z, actor.direction);

  // Diagonal a la misma velocidad que en línea recta.
  const step = WALK_SPEED * dt;
  const nextX = actor.x + (input.x / len) * step;
  if (!collides(map, nextX, actor.z)) actor.x = nextX;
  const nextZ = actor.z + (input.z / len) * step;
  if (!collides(map, actor.x, nextZ)) actor.z = nextZ;
}

/** Fila de la hoja de sprites para mirar hacia un punto (ocho direcciones). */
export function directionToward(dx: number, dz: number, fallback = 0): number {
  const len = Math.hypot(dx, dz);
  if (len === 0) return fallback;
  const sx = Math.abs(dx / len) > 0.38 ? Math.sign(dx) : 0;
  const sz = Math.abs(dz / len) > 0.38 ? Math.sign(dz) : 0;
  return directionFromVector(sx, sz, fallback);
}
