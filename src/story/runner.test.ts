import { describe, expect, it } from 'vitest';
import { advance, choose, start } from './runner';
import { L, flag, say, type Step } from './types';

const line = (text: string) => say('hero', L(text, text));
const textOf = (r: ReturnType<typeof start>) => (r.current?.kind === 'say' ? r.current.text.es : null);

describe('ejecución de guiones', () => {
  it('muestra las líneas en orden y aplica las banderas por el camino', () => {
    const flags: string[] = [];
    const onFlag = (f: string) => flags.push(f);
    let r = start([line('a'), flag('x'), line('b')], onFlag);
    expect(textOf(r)).toBe('a');
    expect(flags).toEqual([]);
    r = advance(r.queue, onFlag);
    expect(textOf(r)).toBe('b');
    expect(flags).toEqual(['x']);
    expect(advance(r.queue, onFlag).current).toBeNull();
  });

  it('una elección ejecuta la rama elegida antes de seguir', () => {
    const flags: string[] = [];
    const onFlag = (f: string) => flags.push(f);
    const steps: Step[] = [
      { kind: 'choice', options: [{ text: L('1', '1'), then: [line('c'), flag('y')] }, { text: L('2', '2'), then: [] }] },
      line('end'),
    ];
    let r = start(steps, onFlag);
    expect(r.current?.kind).toBe('choice');
    r = choose(r, 0, onFlag);
    expect(textOf(r)).toBe('c');
    r = advance(r.queue, onFlag);
    expect(flags).toEqual(['y']);
    expect(textOf(r)).toBe('end');
  });

  it('una rama vacía continúa con el guion', () => {
    const onFlag = () => {};
    const r = choose(start([{ kind: 'choice', options: [{ text: L('1', '1'), then: [] }] }, line('after')], onFlag), 0, onFlag);
    expect(textOf(r)).toBe('after');
  });

  it('elegir donde no hay elección, o una opción que no existe, no cambia nada', () => {
    const onFlag = () => {};
    const r = start([line('a')], onFlag);
    expect(choose(r, 0, onFlag)).toBe(r);
    const c = start([{ kind: 'choice', options: [{ text: L('1', '1'), then: [] }] }], onFlag);
    expect(choose(c, 5, onFlag)).toBe(c);
  });
});
