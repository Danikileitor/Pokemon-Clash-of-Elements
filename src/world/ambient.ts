import type { Placement } from '@/engine/models/placements';
import { tileToWorld, type WorldMapData } from '@/world/map';
import type { FxTier } from '@/world/fx';

/**
 * Animación ambiental del dibujo mejorado: humo de chimenea, brasas (lava y braseros), nieve que cae y destellos en el
 * agua. Todo son partículas diminutas dibujadas por instancias (una llamada de dibujo por tipo); aquí está la parte
 * pura (qué emite cada cosa y cómo se mueve), sin PlayCanvas, para poder probarla. `AmbientFx` la dibuja.
 */
export type ParticleKind = 'smoke' | 'ember' | 'snow' | 'glint';
export const PARTICLE_KINDS: readonly ParticleKind[] = ['smoke', 'ember', 'snow', 'glint'];

export interface Emitter {
  kind: Exclude<ParticleKind, 'snow'>;
  x: number;
  y: number;
  z: number;
  /** Partículas por segundo con densidad 1. */
  rate: number;
  /** Radio horizontal en el que nacen (casillas). */
  spread: number;
}

export interface KindSpec {
  /** Máximo de partículas vivas a la vez, con densidad 1. */
  capacity: number;
  life: readonly [number, number];
  /** Tamaño (diámetro en casillas) al nacer. */
  size: readonly [number, number];
  /** Velocidad vertical (casillas por segundo; negativa = cae). */
  vy: readonly [number, number];
  /** Deriva horizontal máxima (casillas por segundo). */
  drift: number;
}

export const KINDS: Record<ParticleKind, KindSpec> = {
  smoke: { capacity: 140, life: [3.2, 5], size: [0.34, 0.5], vy: [0.32, 0.5], drift: 0.2 },
  ember: { capacity: 90, life: [0.9, 1.9], size: [0.04, 0.075], vy: [0.55, 1.15], drift: 0.35 },
  snow: { capacity: 170, life: [3.4, 5.2], size: [0.05, 0.085], vy: [-1.7, -1.1], drift: 0.35 },
  glint: { capacity: 36, life: [0.7, 1.3], size: [0.07, 0.12], vy: [0, 0], drift: 0 },
};

/** Las emisiones solo se calculan cerca de la cámara (el resto del mapa no se ve). */
export const ACTIVE_RADIUS = 24;
/** Caja de nieve alrededor de la cámara: la mitad de su lado, y la altura de la que cae. */
export const SNOW_HALF = 13;
export const SNOW_TOP = 8;

/** Salida de la chimenea de una casa, en coordenadas de la pieza (`house-a` y `house-b` la comparten). */
export const CHIMNEY_LOCAL = { x: 0.905, y: 2.44, z: -0.524 } as const;

export const HOUSE_PIECES: ReadonlySet<string> = new Set(['house-a', 'house-b']);

/** Qué cosas del mapa emiten partículas. Es una función pura de las colocaciones y del mapa. */
export function emittersFor(map: WorldMapData, placements: readonly Placement[]): Emitter[] {
  const out: Emitter[] = [];
  for (const p of placements) {
    if (HOUSE_PIECES.has(p.piece)) {
      const a = (p.rotY * Math.PI) / 180;
      const c = Math.cos(a) * p.scale;
      const s = Math.sin(a) * p.scale;
      const { x: lx, y: ly, z: lz } = CHIMNEY_LOCAL;
      out.push({ kind: 'smoke', x: p.x + c * lx + s * lz, y: p.y + ly * p.scale, z: p.z - s * lx + c * lz, rate: 2.4, spread: 0.06 });
    } else if (p.piece === 'brazier-a') {
      out.push({ kind: 'ember', x: p.x, y: p.y + 0.9 * p.scale, z: p.z, rate: 3.2, spread: 0.12 });
    } else if (p.piece === 'lava-a') {
      out.push({ kind: 'ember', x: p.x, y: p.y + 0.2, z: p.z, rate: 0.45, spread: 0.4 });
    }
  }
  map.tiles.forEach((row, tz) =>
    row.forEach((t, tx) => {
      if (t !== 'water') return;
      const w = tileToWorld(map, tx, tz);
      out.push({ kind: 'glint', x: w.x, y: 0.02, z: w.z, rate: 0.22, spread: 0.4 });
    }),
  );
  return out;
}

/** Un generador de números pseudoaleatorios pequeño y reproducible (mulberry32). */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Densidad de partículas según el nivel de efectos: si van justos los fotogramas, hay menos. */
export const DENSITY: Record<FxTier, number> = { high: 1, medium: 0.75, low: 0.5, off: 0.25 };

/** Tamaño relativo según la edad (0 al nacer, 1 al morir): aparece, vive y se apaga encogiéndose. */
export function sizeEnvelope(kind: ParticleKind, t: number): number {
  const x = Math.min(1, Math.max(0, t));
  const fadeIn = (k: number) => Math.min(1, x * k);
  switch (kind) {
    case 'smoke':
      return fadeIn(6) * (0.5 + x * 1.4) * (1 - x * x * x);
    case 'ember':
      return fadeIn(10) * Math.pow(1 - x, 0.8);
    case 'snow':
      return fadeIn(8) * Math.min(1, (1 - x) * 8);
    case 'glint':
      return Math.sin(Math.PI * x) ** 2;
  }
}

/** Brillo del agua en el instante `t` (segundos): un latido lento que multiplica su emisión. */
export function waterShimmer(t: number): number {
  return 1 + 0.4 * Math.sin(t * 1.5) + 0.18 * Math.sin(t * 2.7 + 1.3);
}

export interface View {
  x: number;
  z: number;
}

/**
 * Las partículas de un tipo: reserva fija, sin crear objetos por fotograma. `update` mueve las vivas y hace nacer nuevas
 * en los emisores cercanos (o, para la nieve, en una caja sobre la cámara); `write` deja las matrices de instancia
 * (16 números cada una, solo traslación y escala) listas para el búfer.
 */
export class ParticlePool {
  readonly kind: ParticleKind;
  readonly capacity: number;
  private readonly spec: KindSpec;
  private readonly rng: () => number;
  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly pz: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly size: Float32Array;
  private readonly phase: Float32Array;
  private alive = 0;

  constructor(kind: ParticleKind, seed = 1) {
    this.kind = kind;
    this.spec = KINDS[kind];
    this.capacity = this.spec.capacity;
    this.rng = makeRng(seed);
    const n = this.capacity;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pz = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.vz = new Float32Array(n);
    this.age = new Float32Array(n);
    this.life = new Float32Array(n);
    this.size = new Float32Array(n);
    this.phase = new Float32Array(n);
  }

  get count(): number {
    return this.alive;
  }

  clear(): void {
    this.alive = 0;
  }

  private range(r: readonly [number, number]): number {
    return r[0] + (r[1] - r[0]) * this.rng();
  }

  private spawn(x: number, y: number, z: number): void {
    if (this.alive >= this.capacity) return;
    const i = this.alive++;
    const sp = this.spec;
    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.vx[i] = (this.rng() * 2 - 1) * sp.drift;
    this.vz[i] = (this.rng() * 2 - 1) * sp.drift;
    this.vy[i] = this.range(sp.vy);
    this.age[i] = 0;
    this.life[i] = this.range(sp.life);
    this.size[i] = this.range(sp.size);
    this.phase[i] = this.rng() * Math.PI * 2;
  }

  update(dt: number, emitters: readonly Emitter[], view: View, density: number, snowing: boolean): void {
    const d = Math.min(Math.max(dt, 0), 0.1);
    if (d === 0) return;
    // 1) mover y envejecer, compactando las que mueren (la última ocupa su hueco)
    for (let i = 0; i < this.alive; ) {
      this.age[i] += d;
      if (this.age[i] >= this.life[i] || (this.kind === 'snow' && this.py[i] < 0)) {
        const last = --this.alive;
        if (i !== last) this.copy(last, i);
        continue;
      }
      const wob = this.kind === 'snow' || this.kind === 'smoke' ? Math.sin(this.age[i] * 1.7 + this.phase[i]) * 0.18 : 0;
      this.px[i] += (this.vx[i] + wob) * d;
      this.pz[i] += this.vz[i] * d;
      this.py[i] += this.vy[i] * d;
      if (this.kind === 'smoke') this.vx[i] += 0.08 * d; // la brisa empuja el humo hacia el este
      i++;
    }
    // 2) nacer
    const cap = Math.floor(this.capacity * density);
    if (this.kind === 'snow') {
      if (!snowing) return;
      const spawns = SNOW_RATE * density * d;
      let n = Math.floor(spawns) + (this.rng() < spawns - Math.floor(spawns) ? 1 : 0);
      while (n-- > 0 && this.alive < cap)
        this.spawn(view.x + (this.rng() * 2 - 1) * SNOW_HALF, SNOW_TOP * (0.7 + this.rng() * 0.3), view.z + (this.rng() * 2 - 1) * SNOW_HALF);
      return;
    }
    const r2 = ACTIVE_RADIUS * ACTIVE_RADIUS;
    for (const e of emitters) {
      if (e.kind !== this.kind || this.alive >= cap) continue;
      const dx = e.x - view.x;
      const dz = e.z - view.z;
      if (dx * dx + dz * dz > r2) continue;
      if (this.rng() < e.rate * density * d)
        this.spawn(e.x + (this.rng() * 2 - 1) * e.spread, e.y, e.z + (this.rng() * 2 - 1) * e.spread);
    }
  }

  private copy(from: number, to: number): void {
    this.px[to] = this.px[from];
    this.py[to] = this.py[from];
    this.pz[to] = this.pz[from];
    this.vx[to] = this.vx[from];
    this.vy[to] = this.vy[from];
    this.vz[to] = this.vz[from];
    this.age[to] = this.age[from];
    this.life[to] = this.life[from];
    this.size[to] = this.size[from];
    this.phase[to] = this.phase[from];
  }

  /** Escribe las matrices de las partículas vivas en `out` (debe caber `capacity * 16`). Devuelve cuántas. */
  write(out: Float32Array): number {
    for (let i = 0; i < this.alive; i++) {
      const s = this.size[i] * sizeEnvelope(this.kind, this.age[i] / this.life[i]);
      const o = i * 16;
      out.fill(0, o, o + 16);
      out[o] = s;
      out[o + 5] = s;
      out[o + 10] = s;
      out[o + 12] = this.px[i];
      out[o + 13] = this.py[i];
      out[o + 14] = this.pz[i];
      out[o + 15] = 1;
    }
    return this.alive;
  }
}

/** Nacimientos de nieve por segundo con densidad 1. */
export const SNOW_RATE = 34;

/** La nieve solo cae en los mapas de hielo (y no en los de ceniza, ruinas o tormenta). */
export const SNOWY_BIOMES: ReadonlySet<string> = new Set(['ice']);

