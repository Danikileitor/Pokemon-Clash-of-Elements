import { describe, expect, it } from 'vitest';
import { ENDING_IMPOSE, ENDING_LISTEN, ENDING_MEDIATE, ENDING_SEVENTH } from './chapter12';
import { CREDITS_SECTIONS, EPILOGUE } from './credits';
import { advance } from './runner';
import { GRIETA_TRIGGERS, allEcos } from '@/world/npcs';
import type { EndingId, Script } from './types';

const ENDINGS: Record<EndingId, Script> = { impose: ENDING_IMPOSE, mediate: ENDING_MEDIATE, listen: ENDING_LISTEN, seventh: ENDING_SEVENTH };
const ECOS = ['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou'].map((g) => `eco_${g}`);
const finals = GRIETA_TRIGGERS.filter((t) => t.id.startsWith('grieta-final-'));

const flagsFor = (choice: string, ecos: string[], extra: string[] = []) =>
  Object.fromEntries(['chapter11_done', choice, ...ecos, ...extra].map((f) => [f, true]));

describe('finales del juego', () => {
  it('hay cuatro finales y cada uno marca su bandera, luego game_complete y termina en los créditos', () => {
    for (const [id, script] of Object.entries(ENDINGS)) {
      const flags: string[] = [];
      let r = advance(script, (f) => flags.push(f));
      expect(flags).toEqual([`ending_${id}`, 'game_complete']); // antes de la primera línea
      let last = r.current;
      while (r.current) {
        last = r.current;
        r = advance(r.queue, (f) => flags.push(f));
      }
      expect(last).toEqual({ kind: 'credits', ending: id });
      expect(flags).toEqual([`ending_${id}`, 'game_complete']); // ninguna bandera más
    }
  });

  it('cada final tiene su epílogo y los créditos están en las dos lenguas', () => {
    for (const id of Object.keys(ENDINGS) as EndingId[]) {
      expect(EPILOGUE[id].title.es && EPILOGUE[id].title.en && EPILOGUE[id].text.es && EPILOGUE[id].text.en).toBeTruthy();
    }
    for (const s of CREDITS_SECTIONS) {
      expect(s.heading.es && s.heading.en).toBeTruthy();
      for (const l of s.lines) expect(l.es && l.en).toBeTruthy();
    }
  });

  it('con cada combinación de elección y Ecos se dispara exactamente un final (el correcto)', () => {
    const cases: [string, string[], string][] = [
      ['choice_impose', [], 'impose'],
      ['choice_mediate', [], 'mediate'],
      ['choice_listen', [], 'listen'],
      ['choice_mediate', ECOS, 'seventh'],
      ['choice_listen', ECOS, 'seventh'],
      ['choice_impose', ECOS, 'impose'],
      ['choice_mediate', ECOS.slice(0, 5), 'mediate'],
    ];
    for (const [choice, ecos, expected] of cases) {
      const f = flagsFor(choice, ecos);
      const active = finals.filter((t) => t.when(f)).map((t) => t.id);
      expect(active).toEqual([`grieta-final-${expected}`]);
    }
  });

  it('no hay final antes de vencer a la tormenta ni una vez completado el juego', () => {
    for (const choice of ['choice_impose', 'choice_mediate', 'choice_listen']) {
      expect(finals.filter((t) => t.when({ [choice]: true }))).toEqual([]);
      expect(finals.filter((t) => t.when(flagsFor(choice, ECOS, ['game_complete'])))).toEqual([]);
    }
  });

  it('allEcos exige los seis', () => {
    expect(allEcos(Object.fromEntries(ECOS.map((f) => [f, true])))).toBe(true);
    expect(allEcos(Object.fromEntries(ECOS.slice(1).map((f) => [f, true])))).toBe(false);
  });
});
