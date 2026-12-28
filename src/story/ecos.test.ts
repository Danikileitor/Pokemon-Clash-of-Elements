import { describe, expect, it } from 'vitest';
import { ECO_GUARDIANS, ecoCount, ecoFlag, ecoHint, ecoWarning, lumenEcoHint } from './ecos';
import { ARTICUNO_PRE, ENTEI_PRE, LUMEN_GRIETA, MOLTRES_PRE, RAIKOU_PRE, SUICUNE_PRE, ZAPDOS_PRE } from './chapter11';
import { ENDING_IMPOSE, ENDING_LISTEN, ENDING_MEDIATE, ENDING_SEVENTH, warnedEnding } from './chapter12';
import { advance, choose } from './runner';
import { GRIETA_TRIGGERS } from '@/world/npcs';
import type { Script, Step } from './types';

const PRES = { moltres: MOLTRES_PRE, entei: ENTEI_PRE, articuno: ARTICUNO_PRE, suicune: SUICUNE_PRE, zapdos: ZAPDOS_PRE, raikou: RAIKOU_PRE };
const text = (s: Step, lang: 'es' | 'en') => (s.kind === 'say' ? s.text[lang] : '');
const final = (id: string) => GRIETA_TRIGGERS.find((t) => t.id === `grieta-final-${id}`)!;
const resolve = (t: { script: Script | ((f: Record<string, boolean>) => Script) }, f: Record<string, boolean>): Script => (typeof t.script === 'function' ? t.script(f) : t.script);
const ready = { act2_done: true, grieta_arrived: true, chapter11_done: true };

describe('pistas de los Ecos Perdidos', () => {
  it('cada Guardián añade su pista a la frase previa al duelo, en las dos lenguas, solo desde el Acto II', () => {
    for (const g of ECO_GUARDIANS) {
      const before = PRES[g]({ choice_mediate: true });
      const after = PRES[g]({ choice_mediate: true, act2_done: true });
      expect(before).toHaveLength(1); // antes del Acto II no hay pista
      expect(after).toHaveLength(2);
      const hint = after[1];
      expect(hint.kind === 'say' && hint.who).toBe(g);
      expect(text(hint, 'es').length).toBeGreaterThan(20);
      expect(text(hint, 'en').length).toBeGreaterThan(20);
      expect(text(hint, 'es')).not.toBe(text(hint, 'en'));
    }
  });

  it('si ya recogiste su eco, el Guardián da las gracias en lugar de la pista', () => {
    for (const g of ECO_GUARDIANS) {
      const hint = ecoHint(g, { act2_done: true });
      const thanks = ecoHint(g, { act2_done: true, [ecoFlag(g)]: true });
      expect(thanks).toHaveLength(1);
      expect(text(thanks[0], 'es')).not.toBe(text(hint[0], 'es'));
      expect(text(thanks[0], 'en')).not.toBe(text(hint[0], 'en'));
    }
    // y la pista de uno no depende del eco de otro
    expect(ecoHint('moltres', { act2_done: true, eco_entei: true })).toEqual(ecoHint('moltres', { act2_done: true }));
  });

  it('las pistas no dicen dónde está ningún cofre (sin coordenadas ni nombres de zona)', () => {
    for (const g of ECO_GUARDIANS) {
      const t = `${text(ecoHint(g, { act2_done: true })[0], 'es')} ${text(ecoHint(g, { act2_done: true })[0], 'en')}`;
      expect(t).not.toMatch(/\d/);
      expect(t).not.toMatch(/Caldera|Cumbre|Santuario|Sanctuary|Summit/);
    }
  });

  it('Lumen solo avisa con el Acto II hecho, faltando ecos y antes de cerrar el Día Partido', () => {
    expect(lumenEcoHint({})).toEqual([]);
    expect(lumenEcoHint({ act2_done: true })).toHaveLength(1);
    expect(lumenEcoHint({ act2_done: true, game_complete: true })).toEqual([]);
    const all = Object.fromEntries(ECO_GUARDIANS.map((g) => [ecoFlag(g), true]));
    expect(lumenEcoHint({ act2_done: true, ...all })).toEqual([]);
    // y se añade a lo que Lumen ya decía, antes y después de la tormenta
    const plain = LUMEN_GRIETA({ grieta_arrived: true, choice_mediate: true });
    const hinted = LUMEN_GRIETA({ act2_done: true, grieta_arrived: true, choice_mediate: true });
    expect(hinted.slice(0, plain.length)).toEqual(plain);
    expect(hinted.length).toBe(plain.length + 1);
    expect(LUMEN_GRIETA({ act2_done: true, choque_tormenta_done: true }).length).toBe(2);
  });

  it('ecoCount cuenta los ecos y el aviso lo dice en las dos lenguas', () => {
    expect(ecoCount({})).toBe(0);
    expect(ecoCount({ eco_moltres: true, eco_zapdos: true, cualquiera: true })).toBe(2);
    expect(ecoWarning({ eco_moltres: true, eco_zapdos: true }).es).toContain('(2/6)');
    expect(ecoWarning({ eco_moltres: true, eco_zapdos: true }).en).toContain('(2/6)');
    expect(ecoWarning({}).es).toContain('(0/6)');
  });
});

describe('aviso antes del final', () => {
  it('mediar y escuchar con ecos pendientes empiezan con la pregunta; imponer y el oculto, no', () => {
    const ask = (id: string, f: Record<string, boolean>) => resolve(final(id), f)[0];
    expect(ask('mediate', { ...ready, choice_mediate: true }).kind).toBe('choice');
    expect(ask('listen', { ...ready, choice_listen: true }).kind).toBe('choice');
    expect(resolve(final('impose'), { ...ready, choice_impose: true })).toBe(ENDING_IMPOSE);
    expect(resolve(final('seventh'), { ...ready, choice_mediate: true })).toBe(ENDING_SEVENTH);
  });

  it('«Sí, ahora» lleva al final de siempre y «Aún no» no marca nada y aplaza el disparador', () => {
    for (const [id, ending] of [['mediate', ENDING_MEDIATE], ['listen', ENDING_LISTEN]] as const) {
      const script = warnedEnding(ending)({ ...ready, [`choice_${id}`]: true, eco_moltres: true });
      const first = advance(script, () => {});
      expect(first.current?.kind).toBe('choice');
      if (first.current?.kind !== 'choice') throw new Error('sin pregunta');
      expect(first.current.options).toHaveLength(2);
      expect(first.current.prompt?.es).toContain('(1/6)');

      const yesFlags: string[] = [];
      const yes = choose(first, 0, (f) => yesFlags.push(f));
      expect(yesFlags).toEqual([`ending_${id}`, 'game_complete']);
      expect(yes.current?.kind).toBe('say');

      const noFlags: string[] = [];
      let postponed = 0;
      const no = choose(first, 1, (f) => noFlags.push(f), () => postponed++);
      expect(noFlags).toEqual([]);
      expect(postponed).toBe(1);
      expect(no.current).toBeNull();
    }
  });

  it('con los seis ecos no hay aviso: el final oculto salta directo', () => {
    const all = Object.fromEntries(ECO_GUARDIANS.map((g) => [ecoFlag(g), true]));
    const f = { ...ready, ...all, choice_listen: true };
    expect(final('listen').when(f)).toBe(false);
    expect(final('mediate').when(f)).toBe(false);
    expect(final('seventh').when(f)).toBe(true);
  });
});
