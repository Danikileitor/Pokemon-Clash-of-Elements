import { describe, expect, it } from 'vitest';
import { FOCUS_DISTANCE, FX_TIERS, FpsGovernor, TIER_FX, lowerTier, startTier } from './fx';

/** Alimenta al control con `n` fotogramas de `dt` segundos y devuelve los cambios de nivel que provoca. */
function feed(g: FpsGovernor, n: number, dt: number): (string | null)[] {
  const out: (string | null)[] = [];
  for (let i = 0; i < n; i++) out.push(g.push(dt));
  return out.filter((x) => x !== null);
}

describe('niveles de efectos', () => {
  it('cada nivel activa más que el anterior', () => {
    const cost = (t: (typeof FX_TIERS)[number]) => {
      const f = TIER_FX[t];
      return (f.vignette.intensity > 0 ? 1 : 0) + (f.bloom.intensity > 0 ? 1 : 0) + (f.dof.on ? 1 : 0);
    };
    for (let i = 1; i < FX_TIERS.length; i++) expect(cost(FX_TIERS[i])).toBeGreaterThanOrEqual(cost(FX_TIERS[i - 1]));
    expect(cost('off')).toBe(0);
    expect(TIER_FX.high.dof.on).toBe(true);
    expect(TIER_FX.medium.dof.on).toBe(false);
    expect(TIER_FX.low.bloom.intensity).toBe(0);
  });

  it('los valores son razonables (nada quema ni emborrona la imagen)', () => {
    for (const t of FX_TIERS) {
      const f = TIER_FX[t];
      expect(f.vignette.intensity).toBeLessThanOrEqual(0.5);
      expect(f.vignette.inner).toBeLessThan(f.vignette.outer);
      expect(f.grading.saturation).toBeGreaterThanOrEqual(1);
      expect(f.grading.saturation).toBeLessThanOrEqual(1.3);
      expect(f.grading.contrast).toBeLessThanOrEqual(1.15);
      expect(f.bloom.intensity).toBeLessThanOrEqual(0.06);
      expect(f.dof.blurRadius).toBeLessThanOrEqual(3);
    }
  });

  it('el enfoque cae a la distancia de la cámara al jugador', () => {
    expect(FOCUS_DISTANCE).toBeCloseTo(Math.hypot(5.5, 7), 6);
    expect(TIER_FX.high.dof.focusRange).toBeGreaterThan(3);
  });

  it('móvil y tableta empiezan un nivel por debajo y nunca con desenfoque', () => {
    expect(startTier(false)).toBe('high');
    expect(startTier(true)).toBe('medium');
    expect(TIER_FX[startTier(true)].dof.on).toBe(false);
  });

  it('lowerTier baja de uno en uno y se para en off', () => {
    expect(lowerTier('high')).toBe('medium');
    expect(lowerTier('medium')).toBe('low');
    expect(lowerTier('low')).toBe('off');
    expect(lowerTier('off')).toBe('off');
  });
});

describe('control automático por fotogramas', () => {
  const warm = (g: FpsGovernor) => feed(g, FpsGovernor.WARMUP, 1 / 60);

  it('con 60 fps no baja nunca', () => {
    const g = new FpsGovernor('high');
    warm(g);
    expect(feed(g, FpsGovernor.WINDOW * 20, 1 / 60)).toEqual([]);
    expect(g.tier).toBe('high');
  });

  it('con 25 fps baja un nivel tras dos ventanas lentas seguidas, no antes', () => {
    const g = new FpsGovernor('high');
    warm(g);
    expect(feed(g, FpsGovernor.WINDOW, 1 / 25)).toEqual([]);
    expect(feed(g, FpsGovernor.WINDOW, 1 / 25)).toEqual(['medium']);
    expect(g.tier).toBe('medium');
  });

  it('una sola ventana lenta suelta no cuenta', () => {
    const g = new FpsGovernor('high');
    warm(g);
    feed(g, FpsGovernor.WINDOW, 1 / 25);
    feed(g, FpsGovernor.WINDOW, 1 / 60);
    feed(g, FpsGovernor.WINDOW, 1 / 25);
    feed(g, FpsGovernor.WINDOW, 1 / 60);
    expect(g.tier).toBe('high');
  });

  it('sigue bajando si el equipo no llega, hasta off, y ahí se queda', () => {
    const g = new FpsGovernor('high');
    warm(g);
    const bajadas = feed(g, FpsGovernor.WINDOW * 12, 1 / 15);
    expect(bajadas).toEqual(['medium', 'low', 'off']);
    expect(g.tier).toBe('off');
    expect(feed(g, FpsGovernor.WINDOW * 4, 1 / 15)).toEqual([]);
  });

  it('nunca vuelve a subir en la misma sesión', () => {
    const g = new FpsGovernor('high');
    warm(g);
    feed(g, FpsGovernor.WINDOW * 2, 1 / 25);
    expect(g.tier).toBe('medium');
    expect(feed(g, FpsGovernor.WINDOW * 30, 1 / 120)).toEqual([]);
    expect(g.tier).toBe('medium');
  });

  it('ignora el arranque (calentamiento) y los cortes largos', () => {
    const g = new FpsGovernor('high');
    // los primeros fotogramas lentos (compilar shaders) no cuentan
    expect(feed(g, FpsGovernor.WARMUP, 1 / 10)).toEqual([]);
    // un corte de 2 s (pestaña en segundo plano) se descarta
    for (let i = 0; i < 400; i++) g.push(2);
    expect(g.tier).toBe('high');
    // fotogramas no válidos tampoco
    expect(g.push(0)).toBeNull();
    expect(g.push(-1)).toBeNull();
    expect(g.push(Number.NaN)).toBeNull();
  });

  it('reset vuelve a calentar', () => {
    const g = new FpsGovernor('high');
    warm(g);
    feed(g, FpsGovernor.WINDOW, 1 / 25);
    g.reset();
    // tras el reset hace falta calentar otra vez y reunir dos ventanas completas
    expect(feed(g, FpsGovernor.WARMUP + FpsGovernor.WINDOW, 1 / 25)).toEqual([]);
    expect(feed(g, FpsGovernor.WINDOW, 1 / 25)).toEqual(['medium']);
  });
});
