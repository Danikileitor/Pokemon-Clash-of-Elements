import { create } from 'zustand';

export type Screen = 'title' | 'auth' | 'quiz' | 'world';

interface GameState {
  screen: Screen;
  starterId: number | null;
  saveId: string | null;
  /** Aviso para mostrar en el título (p. ej. un error al cargar la partida). */
  notice: string | null;
  setScreen: (screen: Screen) => void;
  setStarter: (id: number) => void;
  setSaveId: (id: string | null) => void;
  setNotice: (notice: string | null) => void;
}

export const useGame = create<GameState>((set) => ({
  screen: 'title',
  starterId: null,
  saveId: null,
  notice: null,
  setScreen: (screen) => set({ screen }),
  setStarter: (starterId) => set({ starterId }),
  setSaveId: (saveId) => set({ saveId }),
  setNotice: (notice) => set({ notice }),
}));
