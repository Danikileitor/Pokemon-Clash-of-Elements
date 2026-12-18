/**
 * Reloj del tiempo de juego: cuenta solo el tiempo con la pestaña visible y lo entrega en lotes para el latido
 * (`track_play`). Un salto grande entre dos avisos (portátil dormido, pestaña congelada) no se cuenta como tiempo jugado.
 */
export const TICK_MS = 10_000;
/** Tiempo máximo que cuenta una pasada del reloj. */
export const MAX_GAP_MS = 30_000;
/** Se envía un latido cuando hay al menos esto acumulado. */
export const FLUSH_MS = 60_000;
/** El servidor acredita como mucho esto por llamada. */
export const MAX_BEAT_SECONDS = 90;

export class PlayClock {
  private last: number;
  private carry = 0;

  constructor(now: number) {
    this.last = now;
  }

  /** Anota el tiempo desde el último aviso (si la pestaña estaba visible) y devuelve los segundos listos para enviar, o 0. */
  tick(now: number, visible: boolean, force = false): number {
    const dt = Math.max(0, Math.min(now - this.last, MAX_GAP_MS));
    this.last = now;
    if (visible) this.carry += dt;
    if (!force && this.carry < FLUSH_MS) return 0;
    const secs = Math.min(Math.floor(this.carry / 1000), MAX_BEAT_SECONDS);
    this.carry -= secs * 1000;
    return secs;
  }
}

/**
 * Empieza a contar y devuelve la función que lo detiene. `send` recibe los segundos de cada latido; el primero (0 s) abre la sesión.
 * Los fallos de red se ignoran: perder unos segundos de estadística no debe molestar a quien juega.
 */
export function startPlayTracking(send: (seconds: number) => Promise<unknown>): () => void {
  if (typeof document === 'undefined') return () => {};
  const clock = new PlayClock(Date.now());
  const beat = (force: boolean) => {
    const secs = clock.tick(Date.now(), document.visibilityState === 'visible', force);
    if (secs > 0 || force) void send(secs).catch(() => {});
  };
  void send(0).catch(() => {});
  const timer = window.setInterval(() => beat(false), TICK_MS);
  const onHide = () => {
    if (document.visibilityState === 'hidden') {
      const secs = clock.tick(Date.now(), true, true);
      if (secs > 0) void send(secs).catch(() => {});
    }
  };
  document.addEventListener('visibilitychange', onHide);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onHide);
  };
}
