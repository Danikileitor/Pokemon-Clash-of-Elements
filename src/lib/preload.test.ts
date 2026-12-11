import { describe, expect, it, vi } from 'vitest';
import { preloadSprites } from './preload';

describe('preloadSprites', () => {
  it('espera a todas las animaciones de cada especie, sin repetir especies', async () => {
    const calls: string[] = [];
    const load = vi.fn(async (id: number, anims: string[]) => {
      await new Promise((r) => setTimeout(r, 5));
      calls.push(`${id}:${anims.join('+')}`);
    });
    await preloadSprites([25, 25, 4], 1000, load);
    expect(load).toHaveBeenCalledTimes(6); // 2 especies × (Idle/Walk, Walk, Hop)
    expect(calls).toContain('25:Hop');
    expect(calls).toContain('4:Idle+Walk');
  });

  it('una especie sin sprites no rompe la carga', async () => {
    const load = async (id: number) => {
      if (id === 999) throw new Error('sin sprites');
    };
    await expect(preloadSprites([999, 1], 1000, load)).resolves.toBeUndefined();
  });

  it('no se queda esperando para siempre: vence el tiempo máximo', async () => {
    const never = () => new Promise<never>(() => {});
    const t0 = Date.now();
    await preloadSprites([1], 60, never);
    expect(Date.now() - t0).toBeLessThan(1000);
  });
});
