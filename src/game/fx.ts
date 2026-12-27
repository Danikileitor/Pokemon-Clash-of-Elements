import { create } from 'zustand';
import type { FxTier } from '@/world/fx';

/** El nivel de efectos de pantalla que está activo ahora (lo decide `PostFx`; el menú de gráficos lo mostrará). */
interface FxState {
  tier: FxTier;
  setTier: (tier: FxTier) => void;
}

export const useFx = create<FxState>((set) => ({
  tier: 'off',
  setTier: (tier) => set({ tier }),
}));
