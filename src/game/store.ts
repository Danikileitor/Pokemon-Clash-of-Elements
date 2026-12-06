import { create } from 'zustand';

export type Screen = 'title' | 'quiz' | 'world';

interface GameState {
  screen: Screen;
  starterId: number | null;
  setScreen: (screen: Screen) => void;
  setStarter: (id: number) => void;
}

export const useGame = create<GameState>((set) => ({
  screen: 'title',
  starterId: null,
  setScreen: (screen) => set({ screen }),
  setStarter: (starterId) => set({ starterId }),
}));
