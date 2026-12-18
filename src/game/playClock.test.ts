import { describe, expect, it } from 'vitest';
import { FLUSH_MS, MAX_BEAT_SECONDS, MAX_GAP_MS, PlayClock, TICK_MS } from './playClock';

describe('reloj del tiempo de juego', () => {
  it('no envía nada hasta acumular un minuto', () => {
    const c = new PlayClock(0);
    let sent = 0;
    for (let t = TICK_MS; t < FLUSH_MS; t += TICK_MS) sent += c.tick(t, true);
    expect(sent).toBe(0);
    expect(c.tick(FLUSH_MS, true)).toBe(60);
  });

  it('con la pestaña oculta no cuenta', () => {
    const c = new PlayClock(0);
    let sent = 0;
    for (let t = TICK_MS; t <= 5 * FLUSH_MS; t += TICK_MS) sent += c.tick(t, false);
    expect(sent).toBe(0);
  });

  it('un salto largo (equipo dormido) cuenta como mucho lo que permite una pasada', () => {
    const c = new PlayClock(0);
    c.tick(10 * 60_000, true);
    expect(c.tick(10 * 60_000, true, true)).toBe(MAX_GAP_MS / 1000);
  });

  it('forzar el envío entrega lo acumulado y no deja resto', () => {
    const c = new PlayClock(0);
    c.tick(20_000, true);
    expect(c.tick(25_000, true, true)).toBe(25);
    expect(c.tick(25_000, true, true)).toBe(0);
  });

  it('un latido no pasa del máximo que acepta el servidor', () => {
    const c = new PlayClock(0);
    for (let t = MAX_GAP_MS; t <= 10 * MAX_GAP_MS; t += MAX_GAP_MS) c.tick(t, true);
    expect(c.tick(10 * MAX_GAP_MS, true, true)).toBeLessThanOrEqual(MAX_BEAT_SECONDS);
  });

  it('no pierde los milisegundos sobrantes', () => {
    const c = new PlayClock(0);
    c.tick(10_000, true);
    c.tick(20_500, true);
    expect(c.tick(20_500, true, true)).toBe(20);
    expect(c.tick(21_500, true, true)).toBe(1);
  });
});
