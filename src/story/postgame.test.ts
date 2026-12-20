import { describe, expect, it } from 'vitest';
import { endingOf, LUMEN_BASE, LUMEN_EVOLVES, LUMEN_FORM, lumenSpecies, POST, postScript } from './postgame';
import { advance } from './runner';
import { ZONES } from '@/world/zones';
import { GRIETA_TRIGGERS } from '@/world/npcs';
import type { EndingId } from './types';

const ENDINGS: EndingId[] = ['impose', 'mediate', 'listen', 'seventh'];
const flagsOf = (e: EndingId, extra: string[] = []) => Object.fromEntries([`ending_${e}`, 'game_complete', ...extra].map((f) => [f, true]));
const allNpcs = Object.values(ZONES).flatMap((z) => z.npcs.map((n) => ({ zone: z.id, n })));

describe('el mundo tras el final', () => {
  it('cada final tiene su evolución de Lumen, distinta y con una especie distinta de Eevee', () => {
    expect(new Set(Object.values(LUMEN_FORM)).size).toBe(4);
    for (const e of ENDINGS) expect(LUMEN_FORM[e]).not.toBe(LUMEN_BASE);
  });

  it('Lumen es Eevee hasta que evoluciona y luego la especie de su final', () => {
    expect(lumenSpecies({})).toBe(LUMEN_BASE);
    for (const e of ENDINGS) {
      expect(lumenSpecies(flagsOf(e))).toBe(LUMEN_BASE);
      expect(lumenSpecies(flagsOf(e, ['lumen_evolved']))).toBe(LUMEN_FORM[e]);
    }
  });

  it('la escena de evolución marca lumen_evolved antes de que Lumen hable', () => {
    for (const e of ENDINGS) {
      const flags: string[] = [];
      let r = advance(LUMEN_EVOLVES[e], (f) => flags.push(f));
      expect(r.current?.kind).toBe('say'); // La Voz
      r = advance(r.queue, (f) => flags.push(f));
      expect(flags).toEqual(['lumen_evolved']);
      expect(r.current).toMatchObject({ kind: 'say', who: 'lumen' });
    }
  });

  it('todos los personajes del mundo tienen una frase nueva tras el final (salvo la tormenta, que ya no está)', () => {
    const missing = allNpcs.filter(({ n }) => n.id !== 'tormenta-grieta' && !POST[n.id]).map(({ zone, n }) => `${zone}:${n.id}`);
    expect(missing).toEqual([]);
  });

  it('antes de terminar el juego nadie dice la frase del final', () => {
    for (const { n } of allNpcs) expect(postScript(n.id, { chapter11_done: true })).toBeNull();
  });

  it('tras el final, cada personaje responde con su propia frase y las variantes por final son distintas', () => {
    for (const e of ENDINGS) {
      for (const { n } of allNpcs) {
        if (!POST[n.id]) continue;
        const s = n.talk(flagsOf(e, ['lumen_evolved']));
        expect(s.length).toBeGreaterThan(0);
        expect(s[0]).toMatchObject({ kind: 'say', who: POST[n.id].who });
      }
    }
    const aska = ENDINGS.map((e) => JSON.stringify(postScript('aska-prado', flagsOf(e))));
    expect(new Set(aska).size).toBe(4);
  });

  it('hablar con Lumen por primera vez tras el final es su evolución; después, su frase', () => {
    const lumen = allNpcs.find(({ n }) => n.id === 'lumen-aldea')!.n;
    expect(lumen.talk(flagsOf('listen'))).toBe(LUMEN_EVOLVES.listen);
    expect(lumen.talk(flagsOf('listen', ['lumen_evolved']))[0]).toMatchObject({ kind: 'say', who: 'lumen' });
    expect(lumen.speciesFor?.(flagsOf('listen', ['lumen_evolved']))).toBe(LUMEN_FORM.listen);
    expect(lumen.forms?.sort()).toEqual(Object.values(LUMEN_FORM).sort());
  });

  it('la evolución se dispara en el cráter una sola vez y solo tras el final', () => {
    const evo = GRIETA_TRIGGERS.filter((t) => t.id.startsWith('grieta-lumen-'));
    for (const e of ENDINGS) {
      expect(evo.filter((t) => t.when(flagsOf(e))).map((t) => t.id)).toEqual([`grieta-lumen-${e}`]);
      expect(evo.filter((t) => t.when(flagsOf(e, ['lumen_evolved'])))).toEqual([]);
    }
    expect(evo.filter((t) => t.when({ chapter11_done: true }))).toEqual([]);
    expect(endingOf({})).toBeNull();
  });
});
