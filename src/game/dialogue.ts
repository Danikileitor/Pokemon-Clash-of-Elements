import { create } from 'zustand';
import { advance, choose, start, type Runner } from '@/story/runner';
import type { Script } from '@/story/types';
import { useGame } from '@/game/store';
import { setFlag, useStory } from '@/game/story';

interface DialogueState {
  /** Guion en marcha (null = no hay diálogo y el juego sigue normal). */
  runner: Runner | null;
  next: () => void;
  pick: (index: number) => void;
}

let finish: (() => void) | null = null;

const flagger = (flag: string) => setFlag(useGame.getState().saveId, flag);
const postponer = () => useStory.getState().setPostponed(true);

export const useDialogue = create<DialogueState>((set, get) => ({
  runner: null,
  next: () => {
    const { runner } = get();
    if (!runner?.current || runner.current.kind === 'choice') return;
    const after = advance(runner.queue, flagger, postponer);
    set({ runner: after.current ? after : null });
    if (!after.current) end();
  },
  pick: (index) => {
    const { runner } = get();
    if (!runner) return;
    const after = choose(runner, index, flagger, postponer);
    set({ runner: after.current ? after : null });
    if (!after.current) end();
  },
}));

function end() {
  const done = finish;
  finish = null;
  done?.();
}

/** Reproduce un guion; la promesa se resuelve cuando se muestra la última línea. Mientras tanto el mundo se pausa. */
export function playScript(script: Script): Promise<void> {
  return new Promise((resolve) => {
    const first = start(script, flagger, postponer);
    if (!first.current) return resolve();
    finish = resolve;
    useDialogue.setState({ runner: first });
  });
}

/** ¿Hay un diálogo en pantalla? (el mundo se pausa y Esc no abre el menú). */
export const dialogueActive = (): boolean => useDialogue.getState().runner !== null;
