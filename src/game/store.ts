import { create } from 'zustand';

import type { GuardianId } from '@/battle/aidDefs';
import type { Combatant } from '@/battle/engine';
import type { Script, Text } from '@/story/types';
import type { ZoneId } from '@/world/zones';

export type Screen = 'title' | 'auth' | 'load' | 'quiz' | 'nickname' | 'world' | 'battle';

/** Un duelo en curso: qué dicen al acabar y, si es de jefe, su presentación. */
export interface DuelRun {
  /** Identificador del duelo (el mismo que en el servidor). */
  id: string;
  onWin: Script;
  onLose: Script;
  /** Mensaje con el que empieza el combate (si falta: «¡X quiere combatir!»). */
  intro?: Text;
  /** Combate final con la ayuda de los Guardianes entre turnos. */
  aids?: boolean;
}

interface GameState {
  screen: Screen;
  starterId: number | null;
  /** Especie del Pokémon en 1ª posición del equipo: la que anda por el mundo (los diálogos usan el inicial). */
  leadId: number | null;
  setLeadId: (id: number | null) => void;
  saveId: string | null;
  /** Zona del mapa en la que está el jugador. */
  zoneId: ZoneId;
  setZoneId: (zone: ZoneId) => void;
  /** Cómo se llama el Pokémon inicial (su mote o el nombre de su especie): es el protagonista de la historia. */
  heroName: string | null;
  setHeroName: (name: string | null) => void;
  /** Aviso para mostrar en el título (p. ej. un error al cargar la partida). */
  notice: string | null;
  /** Enemigos del combate en curso (null fuera de combate). */
  enemies: Combatant[] | null;
  /** Ticket del combate en curso: lo emite el servidor y es lo que permite cobrar las recompensas. */
  ticket: string | null;
  /** Esquirlas: la moneda del juego. */
  money: number;
  setMoney: (money: number) => void;
  /** Tienda abierta en el mapa (el mundo se pausa). */
  /** Guardián que quiere unirse con el equipo lleno: se muestra el popup para elegir a quién liberar. */
  guardianPick: GuardianId | null;
  setGuardianPick: (g: GuardianId | null) => void;
  shopOpen: boolean;
  setShopOpen: (open: boolean) => void;
  /** Menú de equipo abierto en el mapa (el mundo se pausa). */
  teamOpen: boolean;
  setTeamOpen: (open: boolean) => void;
  /** Mapa del mundo abierto (el mundo se pausa). */
  mapOpen: boolean;
  setMapOpen: (open: boolean) => void;
  /** Duelo guionizado en curso (un combate contra un rival fijo que reacciona con un guion al terminar). */
  duel: DuelRun | null;
  setDuel: (duel: DuelRun | null) => void;
  startBattle: (enemies: Combatant[], ticket: string) => void;
  endBattle: () => void;
  setScreen: (screen: Screen) => void;
  setStarter: (id: number) => void;
  setSaveId: (id: string | null) => void;
  setNotice: (notice: string | null) => void;
}

export const useGame = create<GameState>((set) => ({
  screen: 'title',
  starterId: null,
  leadId: null,
  setLeadId: (leadId) => set({ leadId }),
  saveId: null,
  zoneId: 'meadow',
  setZoneId: (zoneId) => set({ zoneId }),
  heroName: null,
  setHeroName: (heroName) => set({ heroName }),
  notice: null,
  enemies: null,
  ticket: null,
  money: 0,
  setMoney: (money) => set({ money }),
  guardianPick: null,
  setGuardianPick: (guardianPick) => set({ guardianPick }),
  shopOpen: false,
  setShopOpen: (shopOpen) => set({ shopOpen }),
  teamOpen: false,
  mapOpen: false,
  setMapOpen: (mapOpen) => set({ mapOpen }),
  setTeamOpen: (teamOpen) => set({ teamOpen }),
  duel: null,
  setDuel: (duel) => set({ duel }),
  startBattle: (enemies, ticket) => set({ enemies, ticket, screen: 'battle' }),
  endBattle: () => set({ enemies: null, ticket: null, screen: 'world' }),
  setScreen: (screen) => set({ screen }),
  setStarter: (starterId) => set({ starterId }),
  setSaveId: (saveId) => set({ saveId }),
  setNotice: (notice) => set({ notice }),
}));
