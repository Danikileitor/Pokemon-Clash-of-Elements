import { useEffect, useRef, useState } from 'react';
import type { Weather } from '@/battle/weather';
import { createParticles, draw, step, type Ctx, type Particle } from './weatherFx';

/** Duración del fundido al empezar y acabar el clima (ms); debe coincidir con el CSS. */
const FADE_MS = 800;

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Capa con el clima sobre el campo de batalla: un tinte de color y partículas animadas en un lienzo.
 * Con «reducir movimiento» solo queda el tinte. No recibe clics.
 */
export function WeatherLayer({ weather }: { weather: Weather | null }) {
  const [shown, setShown] = useState<Weather | null>(weather);
  const [on, setOn] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  // Fundido: al llegar un clima se muestra enseguida y entra; al irse sale y después se retira
  useEffect(() => {
    if (weather) {
      setShown(weather);
      const id = requestAnimationFrame(() => setOn(true));
      return () => cancelAnimationFrame(id);
    }
    setOn(false);
    const id = window.setTimeout(() => setShown(null), FADE_MS);
    return () => window.clearTimeout(id);
  }, [weather]);

  // Bucle de animación del clima mostrado
  useEffect(() => {
    const el = canvas.current;
    const box = wrap.current;
    if (!shown || !el || !box || reducedMotion()) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let parts: Particle[] = [];
    const resize = () => {
      w = box.clientWidth;
      h = box.clientHeight;
      el.width = Math.max(1, Math.round(w * dpr));
      el.height = Math.max(1, Math.round(h * dpr));
      parts = createParticles(shown, w, h);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(box);

    let raf = 0;
    let last = performance.now();
    const start = last;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const time = (now - start) / 1000;
      for (const p of parts) step(shown, p, dt, w, h, Math.random, time);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      draw(ctx as unknown as Ctx, shown, parts, w, h, time);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [shown]);

  if (!shown) return null;
  return (
    <div ref={wrap} className={`weather weather--${shown} ${on ? 'weather--on' : ''}`} aria-hidden="true">
      <canvas ref={canvas} className="weather__canvas" />
    </div>
  );
}
