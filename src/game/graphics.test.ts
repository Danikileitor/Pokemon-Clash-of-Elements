import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RenderBoundary } from '@/engine/RenderBoundary';
import { DEFAULT_QUALITY, QUALITIES, parseQuality, resolveRenderer, useGraphics } from './graphics';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => void (data[k] = v),
  };
}

describe('parseQuality', () => {
  it('acepta los tres valores y usa «Automático» con cualquier otra cosa', () => {
    for (const q of QUALITIES) expect(parseQuality(q)).toBe(q);
    expect(DEFAULT_QUALITY).toBe('classic');
    for (const bad of [null, undefined, '', 'ultra', 'CLASSIC', 3, {}]) expect(parseQuality(bad)).toBe(DEFAULT_QUALITY);
  });
});

describe('resolveRenderer', () => {
  it('sin dibujo mejorado, siempre clásico', () => {
    for (const q of QUALITIES) {
      expect(resolveRenderer(q, false, false)).toBe('classic');
      expect(resolveRenderer(q, false, true)).toBe('classic');
    }
  });

  it('«Clásico» elige siempre el clásico', () => {
    expect(resolveRenderer('classic', true, false)).toBe('classic');
  });

  it('«Mejorado» y «Automático» usan el mejorado mientras no falle', () => {
    expect(resolveRenderer('enhanced', true, false)).toBe('enhanced');
    expect(resolveRenderer('auto', true, false)).toBe('enhanced');
  });

  it('si el mejorado ha fallado, vuelve al clásico aunque se haya pedido «Mejorado»', () => {
    expect(resolveRenderer('enhanced', true, true)).toBe('classic');
    expect(resolveRenderer('auto', true, true)).toBe('classic');
  });
});

describe('ajuste guardado', () => {
  beforeEach(() => {
    useGraphics.setState({ quality: 'auto', enhancedFailed: false, failureReason: null });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('setQuality lo guarda en el navegador y lo aplica', () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    useGraphics.getState().setQuality('classic');
    expect(useGraphics.getState().quality).toBe('classic');
    expect(storage.data['coe.graphics']).toBe('classic');
  });

  it('sin almacenamiento disponible, el ajuste sigue valiendo en la sesión', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    });
    expect(() => useGraphics.getState().setQuality('enhanced')).not.toThrow();
    expect(useGraphics.getState().quality).toBe('enhanced');
  });

  it('un fallo se anota una sola vez y elegir otra calidad lo borra para volver a intentarlo', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    const g = useGraphics.getState();
    g.reportEnhancedFailure('no carga el modelo del árbol');
    g.reportEnhancedFailure('otro motivo');
    expect(useGraphics.getState()).toMatchObject({ enhancedFailed: true, failureReason: 'no carga el modelo del árbol' });
    expect(console.warn).toHaveBeenCalledTimes(1);
    useGraphics.getState().setQuality('enhanced');
    expect(useGraphics.getState()).toMatchObject({ enhancedFailed: false, failureReason: null });
  });

  it('el fallo no se guarda: la próxima sesión vuelve a intentarlo', () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    useGraphics.getState().reportEnhancedFailure('x');
    expect(Object.keys(storage.data)).toEqual([]);
  });
});

describe('RenderBoundary', () => {
  beforeEach(() => {
    useGraphics.setState({ quality: 'enhanced', enhancedFailed: false, failureReason: null });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('dibuja lo de dentro y, si algo lanza un error, avisa a los ajustes y dibuja el respaldo', () => {
    expect(RenderBoundary.getDerivedStateFromError()).toEqual({ failed: true });
    const b = new RenderBoundary({ fallback: 'RESPALDO', children: 'MEJORADO' });
    expect(b.render()).toBe('MEJORADO');
    b.componentDidCatch(new Error('se rompió el árbol'));
    expect(useGraphics.getState()).toMatchObject({ enhancedFailed: true, failureReason: 'se rompió el árbol' });
    b.state = { failed: true };
    expect(b.render()).toBe('RESPALDO');
  });

  it('tras el aviso, el mundo elige el clásico', () => {
    new RenderBoundary({ fallback: null, children: null }).componentDidCatch('texto suelto');
    const { quality, enhancedFailed } = useGraphics.getState();
    expect(resolveRenderer(quality, true, enhancedFailed)).toBe('classic');
  });
});
