import { describe, expect, it } from 'vitest';
import { glowingEcoChests } from './ecoGlow';
import { ZONES } from './zones';
import { isChest } from './objects';
import { ECO_GUARDIANS, ecoFlag } from '@/story/ecos';

const ecoChests = Object.values(ZONES).flatMap((z) => (z.objects ?? []).filter(isChest).filter((c) => c.flag?.startsWith('eco_')).map((c) => ({ zone: z.id, c })));

describe('brillo de los Ecos Perdidos', () => {
  it('hay seis cofres de eco, uno por Guardián, y cada uno brilla solo con el Acto II hecho', () => {
    expect(ecoChests.map((e) => e.c.flag).sort()).toEqual(ECO_GUARDIANS.map(ecoFlag).sort());
    for (const { zone, c } of ecoChests) {
      const objects = ZONES[zone].objects ?? [];
      expect(glowingEcoChests(objects, {}, [])).toEqual([]);
      const on = glowingEcoChests(objects, { act2_done: true }, []);
      expect(on.map((g) => g.id)).toEqual([c.id]);
      expect(on[0].tx).toBe(c.tx);
      expect(on[0].tz).toBe(c.tz);
    }
  });

  it('deja de brillar al recoger el eco o abrir el cofre, y no brilla ningún otro cofre', () => {
    for (const { zone, c } of ecoChests) {
      const objects = ZONES[zone].objects ?? [];
      expect(glowingEcoChests(objects, { act2_done: true, [c.flag!]: true }, [])).toEqual([]);
      expect(glowingEcoChests(objects, { act2_done: true }, [c.id])).toEqual([]);
    }
    for (const z of Object.values(ZONES)) {
      const eco = new Set(ecoChests.map((e) => e.c.id));
      const glowing = glowingEcoChests(z.objects ?? [], { act2_done: true }, []).map((g) => g.id);
      for (const id of glowing) expect(eco.has(id)).toBe(true);
    }
  });

  it('cada Guardián brilla con un color distinto y válido', () => {
    const colors = ecoChests.map(({ zone }) => glowingEcoChests(ZONES[zone].objects ?? [], { act2_done: true }, [])[0].color);
    expect(new Set(colors.map((c) => c.join(','))).size).toBe(6);
    for (const c of colors) for (const v of c) expect(v >= 0 && v <= 1).toBe(true);
  });
});
