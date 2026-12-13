import { describe, expect, it, vi } from 'vitest';
import { WEATHERS } from '@/battle/weather';
import { createParticles, draw, particleCount, spawn, step, type Ctx } from './weatherFx';

/** Un RNG determinista para repetir los resultados. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/** Contexto 2D de pega: cuenta las llamadas sin dibujar nada. */
const fakeCtx = () => {
  const calls: string[] = [];
  const rec = (name: string) => () => void calls.push(name);
  const ctx = {
    beginPath: rec('beginPath'), moveTo: rec('moveTo'), lineTo: rec('lineTo'), stroke: rec('stroke'), fill: rec('fill'),
    fillRect: rec('fillRect'), arc: rec('arc'), save: rec('save'), restore: rec('restore'), translate: rec('translate'),
    rotate: rec('rotate'), closePath: rec('closePath'),
    strokeStyle: '', fillStyle: '', lineWidth: 1, globalAlpha: 1, lineCap: 'butt',
  } as unknown as Ctx;
  return { ctx, calls };
};

describe('efectos visuales del clima', () => {
  it('hay más partículas en un campo grande y siempre dentro de unos límites', () => {
    for (const kind of WEATHERS) {
      const small = particleCount(kind, 300, 200);
      const big = particleCount(kind, 1200, 700);
      expect(small, kind).toBeGreaterThanOrEqual(12);
      expect(big, kind).toBeLessThanOrEqual(260);
      expect(big, kind).toBeGreaterThanOrEqual(small);
    }
    expect(particleCount('sand', 1, 1)).toBe(12);
    expect(particleCount('sand', 99999, 99999)).toBe(260);
  });

  it('las partículas nacen con valores finitos y, al empezar, repartidas por el campo', () => {
    for (const kind of WEATHERS) {
      const parts = createParticles(kind, 800, 500, seeded(7));
      expect(parts).toHaveLength(particleCount(kind, 800, 500));
      for (const p of parts) {
        for (const v of [p.x, p.y, p.vx, p.vy, p.size, p.phase, p.alpha]) expect(Number.isFinite(v), kind).toBe(true);
        expect(p.alpha).toBeGreaterThan(0);
        expect(p.alpha).toBeLessThanOrEqual(1);
        expect(p.size).toBeGreaterThan(0);
      }
      // no empiezan todas en el mismo sitio
      expect(new Set(parts.map((p) => Math.round(p.y))).size, kind).toBeGreaterThan(5);
    }
  });

  it('la lluvia, el granizo y la nieve caen; la arena cruza de lado; las motas de sol suben', () => {
    const rng = seeded(3);
    for (const kind of ['rain', 'hail', 'snow'] as const) expect(spawn(kind, 800, 500, rng).vy, kind).toBeGreaterThan(0);
    expect(spawn('sand', 800, 500, rng).vx).toBeGreaterThan(300);
    expect(spawn('sun', 800, 500, rng).vy).toBeLessThan(0);
    // la lluvia y el granizo van en diagonal
    expect(spawn('rain', 800, 500, rng).vx).toBeLessThan(0);
  });

  it('al salirse del campo, la partícula vuelve a entrar por su borde y nunca se pierde', () => {
    for (const kind of WEATHERS) {
      const rng = seeded(11);
      const parts = createParticles(kind, 600, 400, rng);
      let time = 0;
      for (let frame = 0; frame < 900; frame++) {
        time += 1 / 60;
        for (const p of parts) step(kind, p, 1 / 60, 600, 400, rng, time);
      }
      for (const p of parts) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y), kind).toBe(true);
        expect(p.y, kind).toBeGreaterThan(-100);
        expect(p.y, kind).toBeLessThan(450 + 100);
        expect(p.x, kind).toBeLessThan(600 + 100);
      }
    }
  });

  it('una partícula que se sale reaparece por el borde de entrada', () => {
    const p = spawn('rain', 600, 400, seeded(1));
    p.y = 400 + 500;
    step('rain', p, 0.016, 600, 400, seeded(2));
    expect(p.y).toBeLessThan(0);
    const sand = spawn('sand', 600, 400, seeded(1));
    sand.x = 600 + 500;
    step('sand', sand, 0.016, 600, 400, seeded(2));
    expect(sand.x).toBeLessThan(0);
  });

  it('cada clima dibuja algo y deja el contexto limpio (opacidad completa)', () => {
    for (const kind of WEATHERS) {
      const { ctx, calls } = fakeCtx();
      draw(ctx, kind, createParticles(kind, 600, 400, seeded(5)), 600, 400, 1.5);
      expect(calls.length, kind).toBeGreaterThan(5);
      expect(ctx.globalAlpha, kind).toBe(1);
    }
  });

  it('dibujar sin partículas no falla', () => {
    for (const kind of WEATHERS) expect(() => draw(fakeCtx().ctx, kind, [], 600, 400, 0), kind).not.toThrow();
  });

  it('el sol dibuja sus rayos y guarda y restaura el contexto en pareja', () => {
    const { ctx, calls } = fakeCtx();
    draw(ctx, 'sun', [], 600, 400, 2);
    expect(calls.filter((c) => c === 'save')).toHaveLength(calls.filter((c) => c === 'restore').length);
    expect(calls.filter((c) => c === 'fill').length).toBe(9);
  });

  it('usa el RNG que se le da (resultados repetibles)', () => {
    const a = createParticles('snow', 500, 300, seeded(42));
    const b = createParticles('snow', 500, 300, seeded(42));
    expect(a).toEqual(b);
    const spy = vi.fn(() => 0.5);
    spawn('rain', 100, 100, spy);
    expect(spy).toHaveBeenCalled();
  });
});
