import { PIECES, type PieceId } from '@/engine/models/catalog';
import type { Placement } from '@/engine/models/placements';

/**
 * Que lo alto no tape al jugador. Con la cámara girada, un árbol, una casa o una torre puede quedar justo entre la
 * cámara y el jugador. Como cada pieza se dibuja por instancias (sin transparencia por instancia), las que estorban se
 * aplastan hacia el suelo mientras estorban y recuperan la altura al apartarse la cámara. Esto es la parte pura: qué
 * piezas pueden estorbar, cuánto, y cómo cambia la altura con el tiempo. `InstancedScenery` aplica el resultado.
 */

/** Altura mínima (en casillas) a partir de la cual una pieza puede tapar al jugador. */
export const OCCLUDER_MIN_HEIGHT = 1.3;
/** Altura relativa mínima a la que se aplasta lo que estorba (queda un tocón o un zócalo). */
export const MIN_FACTOR = 0.16;
/** Velocidad de la transición (1/s): por encima de 6 se nota el salto; por debajo de 12 no se ve «parpadear». */
export const FACTOR_SPEED = 9;
/** Solo se evalúan las piezas a menos de estas casillas del jugador (las demás no pueden estorbar). */
export const NEAR_RADIUS = 13;
/** Altura del punto del jugador que no debe quedar tapado (el torso del sprite). */
export const TARGET_HEIGHT = 1.2;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** ¿Puede esta pieza tapar al jugador? Árboles, edificios y props altos; no matas, rocas bajas ni suelo. */
export function isOccluder(piece: PieceId): boolean {
  const spec = PIECES[piece];
  if (!spec) return false;
  return (spec.category === 'tree' || spec.category === 'building' || spec.category === 'prop') && spec.maxHeight >= OCCLUDER_MIN_HEIGHT;
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * Altura relativa a la que debería estar una pieza (1 = entera, `MIN_FACTOR` = aplastada) dada la cámara y el jugador.
 * Estorba si está sobre la línea cámara-jugador (en planta), entre los dos, y la línea pasa por debajo de su copa. El
 * borde es suave: cuanto más centrada en la línea, más se aplasta.
 */
export function occlusionTarget(p: Placement, cam: Vec3, target: Vec3, minFactor = MIN_FACTOR): number {
  const spec = PIECES[p.piece];
  if (!spec) return 1;
  const dx = target.x - cam.x;
  const dz = target.z - cam.z;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return 1; // cámara justo encima del jugador: nada queda entre los dos
  const len = Math.sqrt(len2);
  const t = ((p.x - cam.x) * dx + (p.z - cam.z) * dz) / len2;
  // detrás de la cámara o a la altura del jugador (o detrás): no tapa
  if (t <= 0 || (1 - t) * len < 0.5) return 1;
  const lateral = Math.abs((p.x - cam.x) * dz - (p.z - cam.z) * dx) / len;
  const radius = spec.footprint * 0.5 * p.scale * 0.8 + 0.45;
  if (lateral >= radius) return 1;
  // la línea de visión pasa por encima de la copa: no tapa
  const lineY = cam.y + (target.y - cam.y) * Math.min(1, t);
  const top = spec.maxHeight * p.scale;
  if (lineY > top + 0.25) return 1;
  const w = smooth((radius - lateral) / (radius * 0.5));
  return 1 - (1 - minFactor) * w;
}

/** Un paso de la transición de la altura (exponencial, independiente de la tasa de fotogramas). */
export function stepFactor(current: number, target: number, dt: number, speed = FACTOR_SPEED): number {
  const d = Math.min(Math.max(dt, 0), 0.1);
  const next = current + (target - current) * (1 - Math.exp(-speed * d));
  return Math.abs(next - target) < 0.004 ? target : next;
}

/** Matriz de una colocación con la altura multiplicada por `factor` (la huella no cambia). Misma convención que `placementMatrix`. */
export function occludedMatrix(p: Placement, factor: number): number[] {
  const a = (p.rotY * Math.PI) / 180;
  const c = Math.cos(a) * p.scale;
  const s = Math.sin(a) * p.scale;
  return [c, 0, -s, 0, 0, p.scale * factor, 0, 0, s, 0, c, 0, p.x, p.y, p.z, 1];
}

/**
 * Lleva la altura de un grupo de piezas. Solo mira las cercanas al jugador (más las que aún no han recuperado la altura
 * entera) y devuelve los índices que han cambiado en este paso.
 */
export class OcclusionTracker {
  readonly factors: Float32Array;

  constructor(readonly placements: readonly Placement[]) {
    this.factors = new Float32Array(placements.length).fill(1);
  }

  update(cam: Vec3, target: Vec3, dt: number): number[] {
    const changed: number[] = [];
    const r2 = NEAR_RADIUS * NEAR_RADIUS;
    for (let i = 0; i < this.placements.length; i++) {
      const p = this.placements[i];
      const cur = this.factors[i];
      const dx = p.x - target.x;
      const dz = p.z - target.z;
      const near = dx * dx + dz * dz <= r2;
      if (!near && cur === 1) continue;
      const goal = near ? occlusionTarget(p, cam, target) : 1;
      // los factores se guardan en simple precisión: se compara ya redondeado, para no dar por cambiado lo que está quieto
      const next = Math.fround(stepFactor(cur, goal, dt));
      if (next !== cur) {
        this.factors[i] = next;
        changed.push(i);
      }
    }
    return changed;
  }
}
