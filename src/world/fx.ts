/**
 * Efectos de pantalla del dibujo mejorado (estilo HD-2D): brillo (bloom), viñeta, corrección de color y desenfoque de
 * profundidad. Datos y reglas puros, sin PlayCanvas, para poder probarlos; `PostFx` los aplica a la cámara.
 */
export type FxTier = 'off' | 'low' | 'medium' | 'high';

/** De menos a más coste. */
export const FX_TIERS: readonly FxTier[] = ['off', 'low', 'medium', 'high'];

export interface Fx {
  vignette: { intensity: number; inner: number; outer: number };
  grading: { saturation: number; contrast: number; brightness: number };
  /** Intensidad del brillo; 0 lo apaga. */
  bloom: { intensity: number; threshold: number; blurLevel: number };
  /** Desenfoque de profundidad estilo maqueta: nítido a la distancia del jugador, borroso lejos y muy cerca. */
  dof: { on: boolean; blurRadius: number; focusRange: number; nearBlur: boolean };
}

const NONE: Fx = {
  vignette: { intensity: 0, inner: 0.5, outer: 1 },
  grading: { saturation: 1, contrast: 1, brightness: 1 },
  bloom: { intensity: 0, threshold: 0, blurLevel: 16 },
  dof: { on: false, blurRadius: 0, focusRange: 10, nearBlur: false },
};

export const TIER_FX: Record<FxTier, Fx> = {
  off: NONE,
  // Bajo: solo viñeta y color (una sola pasada de composición)
  low: {
    ...NONE,
    vignette: { intensity: 0.35, inner: 0.45, outer: 1.05 },
    grading: { saturation: 1.12, contrast: 1.05, brightness: 1 },
  },
  // Medio: añade el brillo suave de las partes luminosas (lava, llamas, cristales, agua al sol)
  medium: {
    ...NONE,
    vignette: { intensity: 0.4, inner: 0.45, outer: 1.05 },
    grading: { saturation: 1.15, contrast: 1.06, brightness: 1 },
    bloom: { intensity: 0.025, threshold: 0.75, blurLevel: 8 },
  },
  // Alto: añade el desenfoque de profundidad de diorama
  high: {
    ...NONE,
    vignette: { intensity: 0.4, inner: 0.45, outer: 1.05 },
    grading: { saturation: 1.15, contrast: 1.06, brightness: 1 },
    bloom: { intensity: 0.03, threshold: 0.75, blurLevel: 8 },
    dof: { on: true, blurRadius: 2.2, focusRange: 7, nearBlur: true },
  },
};

/** Distancia de la cámara al jugador (la que debe quedar nítida): la de la posición inicial de `GameScene`. */
export const FOCUS_DISTANCE = Math.hypot(5.5, 7);

/** Nivel de partida: los móviles y tabletas empiezan más abajo (van justos de GPU). */
export const startTier = (touch: boolean): FxTier => (touch ? 'medium' : 'high');

/** Un nivel por debajo (`off` es el suelo). */
export const lowerTier = (t: FxTier): FxTier => FX_TIERS[Math.max(0, FX_TIERS.indexOf(t) - 1)];

/**
 * El control automático por fotogramas: mide ventanas de `WINDOW` fotogramas y, si la media baja de `MIN_FPS` en dos
 * ventanas seguidas, baja un nivel. Solo baja (nunca vuelve a subir en la misma sesión), así que no oscila. Ignora los
 * fotogramas de arranque (compilar shaders al entrar en una zona) y los cortes largos (pestaña en segundo plano).
 */
export class FpsGovernor {
  static readonly WINDOW = 90;
  static readonly MIN_FPS = 42;
  static readonly WARMUP = 120;
  static readonly MAX_DT = 0.25;

  tier: FxTier;
  private frames = 0;
  private time = 0;
  private warm = 0;
  private bad = 0;

  constructor(start: FxTier) {
    this.tier = start;
  }

  /** Empieza de nuevo el calentamiento (al entrar en otra zona o cambiar de dibujo). */
  reset(): void {
    this.frames = 0;
    this.time = 0;
    this.warm = 0;
    this.bad = 0;
  }

  /** Un fotograma de `dt` segundos. Devuelve el nivel nuevo si hay que bajar, o `null`. */
  push(dt: number): FxTier | null {
    if (!(dt > 0) || dt > FpsGovernor.MAX_DT || this.tier === 'off') return null;
    if (this.warm < FpsGovernor.WARMUP) {
      this.warm++;
      return null;
    }
    this.frames++;
    this.time += dt;
    if (this.frames < FpsGovernor.WINDOW) return null;
    const fps = this.frames / this.time;
    this.frames = 0;
    this.time = 0;
    this.bad = fps < FpsGovernor.MIN_FPS ? this.bad + 1 : 0;
    if (this.bad < 2) return null;
    this.bad = 0;
    this.tier = lowerTier(this.tier);
    return this.tier;
  }
}
