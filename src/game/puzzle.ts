import { create } from 'zustand';
import { isGate, isSpan, isSwitch, type ObjectDef, type PuzzleDef, type SwitchDef } from '@/world/objects';

/** Estado de las pruebas de la zona: qué interruptores están activados y qué grupos están resueltos. */
export interface PuzzleState {
  /** Interruptores activados de cada grupo, en el orden en que se activaron. */
  pressed: Record<string, string[]>;
  solved: string[];
}

export type PressResult = 'pressed' | 'already' | 'wrong' | 'solved';

export const emptyPuzzle = (): PuzzleState => ({ pressed: {}, solved: [] });

/** Todos los grupos que existen en una zona (de sus interruptores, verjas y tramos). */
export function groupsOf(objects: readonly ObjectDef[]): string[] {
  return [...new Set(objects.filter((o) => isSwitch(o) || isGate(o) || isSpan(o)).map((o) => ('group' in o ? o.group : '')))].filter(Boolean);
}

/** Al entrar en la zona: los grupos cuya bandera ya está marcada empiezan resueltos (con sus interruptores activados). */
export function initialPuzzle(objects: readonly ObjectDef[], puzzles: Record<string, PuzzleDef> | undefined, flags: Record<string, boolean>): PuzzleState {
  const state = emptyPuzzle();
  for (const group of groupsOf(objects)) {
    const flag = puzzles?.[group]?.flag;
    if (flag && flags[flag]) {
      state.solved.push(group);
      state.pressed[group] = switchesOf(objects, group).map((s) => s.id);
    }
  }
  return state;
}

export const switchesOf = (objects: readonly ObjectDef[], group: string): SwitchDef[] =>
  objects.filter(isSwitch).filter((s) => s.group === group);

/** ¿Hay que activarlos en un orden? Sí si todos los interruptores del grupo tienen número de secuencia. */
export const isOrdered = (switches: readonly SwitchDef[]): boolean => switches.length > 0 && switches.every((s) => s.order !== undefined);

/**
 * Activa un interruptor. En un grupo ordenado, activar uno fuera de orden apaga todos los del grupo (`wrong`);
 * al activar el último, el grupo queda resuelto (`solved`). Activar uno ya activo o de un grupo resuelto no hace nada.
 */
export function pressSwitch(state: PuzzleState, objects: readonly ObjectDef[], switchId: string): { state: PuzzleState; result: PressResult } {
  const sw = objects.filter(isSwitch).find((s) => s.id === switchId);
  if (!sw) return { state, result: 'already' };
  if (state.solved.includes(sw.group)) return { state, result: 'already' };
  const pressed = state.pressed[sw.group] ?? [];
  if (pressed.includes(sw.id)) return { state, result: 'already' };

  const group = switchesOf(objects, sw.group);
  if (isOrdered(group)) {
    const expected = group.filter((s) => !pressed.includes(s.id)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];
    if (expected.id !== sw.id) return { state: { ...state, pressed: { ...state.pressed, [sw.group]: [] } }, result: 'wrong' };
  }
  const next = [...pressed, sw.id];
  const done = group.every((s) => next.includes(s.id));
  return {
    state: { pressed: { ...state.pressed, [sw.group]: next }, solved: done ? [...state.solved, sw.group] : state.solved },
    result: done ? 'solved' : 'pressed',
  };
}

/** Marca un grupo como resuelto sin interruptores (por ejemplo, al ganar un duelo). */
export const solveGroup = (state: PuzzleState, group: string): PuzzleState =>
  state.solved.includes(group) ? state : { ...state, solved: [...state.solved, group] };

interface PuzzleStore {
  state: PuzzleState;
  set: (state: PuzzleState) => void;
  /** Cofres que esta partida ya ha abierto (el servidor es quien lo decide; esto es lo que se ve). */
  opened: string[];
  setOpened: (opened: string[]) => void;
}

export const usePuzzle = create<PuzzleStore>((set) => ({
  state: emptyPuzzle(),
  set: (state) => set({ state }),
  opened: [],
  setOpened: (opened) => set({ opened }),
}));
