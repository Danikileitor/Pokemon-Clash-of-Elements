import { beforeEach, describe, expect, it, vi } from 'vitest';

const order: string[] = [];
const saves = vi.hoisted(() => ({
  list: [] as { id: string; starterSpeciesId: number | null; zoneId: string }[],
  latest: null as { id: string; starterSpeciesId: number | null; zoneId: string } | null,
  listError: null as Error | null,
}));

// La capa de idioma toca `document` al cargarse: se sustituye por un doble que devuelve la clave y sus datos.
vi.mock('@/i18n', () => ({
  t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key),
  useLang: { getState: () => ({ lang: 'es' }) },
}));
vi.mock('@/data/admin', () => ({ loadGameSettings: async () => { order.push('settings'); } }));
vi.mock('@/data/shopConfig', () => ({ loadShopConfig: async () => { order.push('shop'); } }));
vi.mock('@/data/party', () => ({ loadHeroName: async (id: string) => `héroe-${id}` }));
vi.mock('@/data/saves', () => ({
  MAX_SAVES: 10,
  loadSaves: async () => { if (saves.listError) throw saves.listError; return saves.list; },
  loadLatestSave: async () => saves.latest,
  openSave: async (id: string) => { order.push(`open:${id}`); },
  loadMoney: async (id: string) => (id === 'b' ? 777 : 100),
}));
vi.mock('@/game/story', async () => {
  const { create } = await import('zustand');
  const useStory = create<{ flags: Record<string, boolean>; setAll: (f: Record<string, boolean>) => void }>((set) => ({ flags: {}, setAll: (flags) => set({ flags }) }));
  return { useStory, loadStory: async (id: string) => { useStory.getState().setAll({ [`flag-de-${id}`]: true }); } };
});

import { continueGame, loadGame, resetSession, startNewGame } from '@/game/flow';
import { useGame } from '@/game/store';
import { useStory } from '@/game/story';
import { worldPosition } from '@/game/worldState';

const save = (id: string, species = 25) => ({ id, starterSpeciesId: species, zoneId: 'alba' });

beforeEach(() => {
  order.length = 0;
  saves.list = [];
  saves.latest = null;
  saves.listError = null;
  resetSession();
  useGame.setState({ screen: 'title', notice: null });
});

describe('Continuar', () => {
  it('abre la última partida jugada, la marca como jugada y entra al mundo', async () => {
    saves.latest = save('a', 4);
    await continueGame();
    const g = useGame.getState();
    expect(g.screen).toBe('world');
    expect(g.saveId).toBe('a');
    expect(g.starterId).toBe(4);
    expect(g.zoneId).toBe('alba');
    expect(g.heroName).toBe('héroe-a');
    expect(order).toEqual(['settings', 'shop', 'open:a']);
  });

  it('sin partidas no entra: avisa y se queda en la portada', async () => {
    await continueGame();
    expect(useGame.getState().screen).toBe('title');
    expect(useGame.getState().notice).toMatch(/title\.noSaves/);
    expect(order).not.toContain('open:a');
  });
});

describe('Cargar partida', () => {
  it('abre la elegida, no la última, y no arrastra nada de la anterior', async () => {
    saves.latest = save('a');
    saves.list = [save('a'), save('b', 7)];
    await continueGame();
    useStory.getState().setAll({ jugando_la_a: true });
    useGame.setState({ teamOpen: true, shopOpen: true, guardianPick: 'moltres' });
    worldPosition.current = { x: 1, z: 2 } as never;

    await loadGame('b');
    const g = useGame.getState();
    expect(g.saveId).toBe('b');
    expect(g.starterId).toBe(7);
    expect(g.money).toBe(777);
    expect(g.heroName).toBe('héroe-b');
    expect(useStory.getState().flags).toEqual({ 'flag-de-b': true });
    expect(g.teamOpen).toBe(false);
    expect(g.shopOpen).toBe(false);
    expect(g.guardianPick).toBeNull();
    expect(worldPosition.current).toBeNull();
    expect(order.filter((o) => o.startsWith('open:'))).toEqual(['open:a', 'open:b']);
  });

  it('una partida que ya no existe no entra y avisa', async () => {
    saves.list = [save('a')];
    await loadGame('zzz');
    expect(useGame.getState().screen).toBe('title');
    expect(useGame.getState().saveId).toBeNull();
    expect(useGame.getState().notice).not.toBeNull();
  });
});

describe('Nueva partida', () => {
  it('lleva al cuestionario sin crear nada y con el estado limpio, aunque ya haya partidas', async () => {
    saves.list = [save('a'), save('b')];
    useGame.setState({ saveId: 'a', money: 500 });
    await startNewGame();
    const g = useGame.getState();
    expect(g.screen).toBe('quiz');
    expect(g.saveId).toBeNull();
    expect(g.money).toBe(0);
    expect(order.some((o) => o.startsWith('open:'))).toBe(false);
  });

  it('con 10 partidas no empieza: avisa del máximo', async () => {
    saves.list = Array.from({ length: 10 }, (_, i) => save(`s${i}`));
    await startNewGame();
    expect(useGame.getState().screen).toBe('title');
    expect(useGame.getState().notice).toMatch(/10/);
  });

  it('si no se pueden consultar las partidas no se avanza (evita duplicar)', async () => {
    saves.listError = new Error('sin red');
    await startNewGame();
    expect(useGame.getState().screen).toBe('title');
    expect(useGame.getState().notice).toMatch(/sin red/);
  });
});
