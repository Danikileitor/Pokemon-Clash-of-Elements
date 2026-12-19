import { describe, expect, it } from 'vitest';
import { GRIETA_ARRIVAL, GRIETA_CHOICE, PAIRS, chosen } from './chapter11.ts';
import type { Step } from './types.ts';

const flagsIn = (steps: Step[]): string[] =>
  steps.flatMap((s) => (s.kind === 'flag' ? [s.flag] : s.kind === 'choice' ? s.options.flatMap((o) => flagsIn(o.then)) : []));

describe('capítulo 11 · la llegada y la elección', () => {
  it('la llegada marca grieta_arrived y ninguna elección', () => {
    expect(flagsIn(GRIETA_ARRIVAL)).toEqual(['grieta_arrived']);
  });

  it('cada opción de la elección marca exactamente una bandera de elección, y las tres son distintas', () => {
    const choice = GRIETA_CHOICE.find((s) => s.kind === 'choice');
    expect(choice && choice.kind === 'choice').toBe(true);
    if (!choice || choice.kind !== 'choice') return;
    expect(choice.options).toHaveLength(3);
    const marked = choice.options.map((o) => flagsIn(o.then));
    for (const m of marked) expect(m).toHaveLength(1);
    expect(marked.flat().sort()).toEqual(['choice_impose', 'choice_listen', 'choice_mediate']);
    // La bandera se marca antes que el diálogo: si se cierra a media escena, la elección ya está guardada.
    for (const o of choice.options) expect(o.then[0].kind).toBe('flag');
  });

  it('chosen() lee la elección de las banderas', () => {
    expect(chosen({})).toBeNull();
    expect(chosen({ choice_impose: true })).toBe('impose');
    expect(chosen({ choice_mediate: true })).toBe('mediate');
    expect(chosen({ choice_listen: true })).toBe('listen');
  });

  describe('los tres duelos dobles', () => {
    for (const pair of ['fuego', 'hielo', 'rayo'] as const) {
      it(`${pair}: solo ganar marca choque_${pair}_done; perder, reintentar y las esperas no marcan nada`, () => {
        const t = PAIRS[pair];
        expect(flagsIn(t.won)).toEqual([`choque_${pair}_done`]);
        expect(flagsIn(t.lost)).toEqual([]);
        expect(flagsIn(t.retry)).toEqual([]);
        for (const script of [...t.after, ...(t.wait ?? [])]) expect(flagsIn(script)).toEqual([]);
        expect(t.lost.length).toBeGreaterThan(0);
        expect(t.retry.length).toBeGreaterThan(0);
      });
    }

    it('la bandera de victoria va antes del texto de cierre, pero después de que los Guardianes hablen', () => {
      for (const pair of ['fuego', 'hielo', 'rayo'] as const) {
        const won = PAIRS[pair].won;
        const at = won.findIndex((s) => s.kind === 'flag');
        expect(at).toBeGreaterThan(0);
        expect(won[at + 1]?.kind).toBe('say');
      }
    });
  });
});
