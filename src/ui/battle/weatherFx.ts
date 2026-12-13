import type { Weather } from '@/battle/weather';

/**
 * Efectos visuales del clima: partículas que cruzan el campo de batalla. Aquí solo hay lógica pura (crear, mover
 * y dibujar sobre un contexto 2D); el componente `WeatherLayer` pone el lienzo y el bucle de animación.
 */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  /** Fase aleatoria para que no vayan todas acompasadas (balanceo, parpadeo). */
  phase: number;
  alpha: number;
}

export type Rng = () => number;

/** Partículas por cada 100 000 px² del campo y límites, para que se vea parecido en móvil y en escritorio. */
const DENSITY: Record<Weather, number> = { rain: 55, sun: 9, sand: 70, hail: 24, snow: 34 };

export function particleCount(kind: Weather, w: number, h: number): number {
  const n = Math.round((DENSITY[kind] * w * h) / 100_000);
  return Math.max(12, Math.min(260, n));
}

const MARGIN = 30;
const between = (rng: Rng, a: number, b: number) => a + rng() * (b - a);

/** Una partícula nueva. Con `anywhere` aparece en cualquier punto (al empezar); si no, por el borde por el que entra. */
export function spawn(kind: Weather, w: number, h: number, rng: Rng, anywhere = true): Particle {
  const base = { phase: rng() * Math.PI * 2, alpha: between(rng, 0.45, 1) };
  switch (kind) {
    case 'rain': {
      const vy = between(rng, 900, 1300);
      return { ...base, x: between(rng, -h * 0.3, w), y: anywhere ? between(rng, -MARGIN, h) : -MARGIN, vx: -vy * 0.22, vy, size: between(rng, 10, 20) };
    }
    case 'sun':
      // Motas de luz que suben despacio y titilan
      return { ...base, x: between(rng, 0, w), y: anywhere ? between(rng, 0, h) : h + MARGIN, vx: between(rng, -6, 6), vy: -between(rng, 8, 22), size: between(rng, 1.5, 3.5) };
    case 'sand': {
      const vx = between(rng, 520, 900);
      return { ...base, x: anywhere ? between(rng, -MARGIN, w) : -MARGIN, y: between(rng, 0, h), vx, vy: between(rng, -30, 60), size: between(rng, 1.5, 3.5) };
    }
    case 'hail': {
      const vy = between(rng, 650, 950);
      return { ...base, x: between(rng, -h * 0.2, w), y: anywhere ? between(rng, -MARGIN, h) : -MARGIN, vx: -vy * 0.12, vy, size: between(rng, 2.5, 5) };
    }
    case 'snow':
      return { ...base, x: between(rng, -20, w + 20), y: anywhere ? between(rng, -MARGIN, h) : -MARGIN, vx: between(rng, -14, 14), vy: between(rng, 28, 70), size: between(rng, 1.5, 3.6) };
  }
}

export const createParticles = (kind: Weather, w: number, h: number, rng: Rng = Math.random): Particle[] =>
  Array.from({ length: particleCount(kind, w, h) }, () => spawn(kind, w, h, rng));

/** Mueve una partícula `dt` segundos y la devuelve a su borde de entrada cuando se sale del campo. */
export function step(kind: Weather, p: Particle, dt: number, w: number, h: number, rng: Rng = Math.random, time = 0): void {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (kind === 'snow') p.x += Math.sin(time * 1.4 + p.phase) * 18 * dt; // balanceo
  const out = p.y > h + MARGIN || p.y < -MARGIN * 2 || p.x > w + MARGIN * 2 || p.x < -h * 0.5 - MARGIN;
  if (out) Object.assign(p, spawn(kind, w, h, rng, false));
}

/** Lo mínimo del contexto 2D que usa el dibujo (así se puede probar con un doble). */
export type Ctx = Pick<
  CanvasRenderingContext2D,
  'beginPath' | 'moveTo' | 'lineTo' | 'stroke' | 'fill' | 'fillRect' | 'arc' | 'save' | 'restore' | 'translate' | 'rotate' | 'closePath'
> & { strokeStyle: unknown; fillStyle: unknown; lineWidth: number; globalAlpha: number; lineCap: unknown };

export function draw(ctx: Ctx, kind: Weather, parts: Particle[], w: number, h: number, time: number): void {
  ctx.lineCap = 'round';
  switch (kind) {
    case 'rain':
      ctx.strokeStyle = '#b4d2ff';
      ctx.lineWidth = 1.4;
      for (const p of parts) {
        ctx.globalAlpha = p.alpha * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + (p.vx / p.vy) * p.size, p.y - p.size);
        ctx.stroke();
      }
      break;
    case 'sun': {
      // Rayos que giran despacio desde la esquina superior derecha
      ctx.save();
      ctx.translate(w * 0.9, -h * 0.12);
      ctx.rotate(time * 0.06);
      ctx.fillStyle = '#ffe9a0';
      const reach = Math.hypot(w, h) * 1.2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        ctx.globalAlpha = 0.07 + 0.03 * Math.sin(time * 0.8 + i);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.09) * reach, Math.sin(a - 0.09) * reach);
        ctx.lineTo(Math.cos(a + 0.09) * reach, Math.sin(a + 0.09) * reach);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#fff3b0';
      for (const p of parts) {
        ctx.globalAlpha = p.alpha * (0.35 + 0.35 * Math.sin(time * 2 + p.phase));
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      break;
    }
    case 'sand':
      for (const p of parts) {
        ctx.globalAlpha = p.alpha * 0.7;
        ctx.strokeStyle = p.size > 2.6 ? '#e3c58a' : '#c9a468';
        ctx.lineWidth = p.size * 0.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
      }
      break;
    case 'hail':
      ctx.fillStyle = '#ecf6ff';
      ctx.strokeStyle = '#9fc6e8';
      ctx.lineWidth = 1;
      for (const p of parts) {
        ctx.globalAlpha = p.alpha;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(time * 3 + p.phase);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      break;
    case 'snow':
      ctx.fillStyle = '#ffffff';
      for (const p of parts) {
        ctx.globalAlpha = p.alpha * 0.9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
  }
  ctx.globalAlpha = 1;
}
