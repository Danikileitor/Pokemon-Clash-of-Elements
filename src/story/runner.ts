import type { Step } from './types.ts';

/** Estado de un guion en marcha: lo que se está mostrando y lo que queda por mostrar. */
export interface Runner {
  /** Lo que se muestra ahora: una línea o una elección. Null = el guion ha terminado. */
  current: Exclude<Step, { kind: 'flag' } | { kind: 'postpone' }> | null;
  queue: Step[];
}

/** Pasa a lo siguiente que hay que mostrar, aplicando las banderas que se encuentre por el camino. */
export function advance(queue: Step[], onFlag: (flag: string) => void, onPostpone?: () => void): Runner {
  const rest = [...queue];
  for (;;) {
    const step = rest.shift();
    if (!step) return { current: null, queue: [] };
    if (step.kind === 'flag') {
      onFlag(step.flag);
      continue;
    }
    if (step.kind === 'postpone') {
      onPostpone?.();
      continue;
    }
    // La Brasa se marca en cuanto sale su carta, igual que el resto de banderas
    if (step.kind === 'ember') onFlag(`ember_${step.id}`);
    return { current: step, queue: rest };
  }
}

/** Empieza un guion. */
export const start = (steps: Step[], onFlag: (flag: string) => void, onPostpone?: () => void): Runner => advance(steps, onFlag, onPostpone);

/** El jugador elige una respuesta: su guion va antes que el resto. */
export function choose(runner: Runner, index: number, onFlag: (flag: string) => void, onPostpone?: () => void): Runner {
  const step = runner.current;
  if (!step || step.kind !== 'choice') return runner;
  const option = step.options[index];
  if (!option) return runner;
  return advance([...option.then, ...runner.queue], onFlag, onPostpone);
}
