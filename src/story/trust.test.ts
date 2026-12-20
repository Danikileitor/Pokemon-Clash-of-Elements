import { describe, expect, it } from 'vitest';
import { GUARDIAN_SPECIES, type GuardianId } from '@/battle/aidDefs';
import { ZONES } from '@/world/zones';
import { advance } from './runner';
import { TRUST } from './trust';
import type { Script } from './types';

const G = Object.keys(GUARDIAN_SPECIES) as GuardianId[];
const npcs = Object.values(ZONES).flatMap((z) => z.npcs);
const npc = (id: string) => npcs.find((n) => n.id === id)!;
const base = (_g: GuardianId, extra: string[] = []) => Object.fromEntries(['game_complete', ...extra].map((f) => [f, true]));

/** Las banderas que marca un guion al reproducirlo entero. */
function flagsOf(script: Script): string[] {
  const out: string[] = [];
  let r = advance(script, (f) => out.push(f));
  while (r.current) r = advance(r.queue, (f) => out.push(f));
  return out;
}

describe('Prueba de Confianza (postjuego)', () => {
  it('solo ganar marca trust_<guardián>; perder, reintentar, ofrecer y esperar no marcan nada', () => {
    for (const g of G) {
      expect(flagsOf(TRUST[g].won)).toEqual([`trust_${g}`]);
      for (const k of ['intro', 'lost', 'retry', 'offer', 'joined', 'later'] as const) expect(flagsOf(TRUST[g][k])).toEqual([]);
    }
  });

  it('el estado de cada Guardián sigue la escalera: prueba, oferta, unido', () => {
    for (const g of G) {
      const n = npc(g);
      // antes del final no cambia nada
      expect(n.talk({ chapter11_done: true })).not.toBe(TRUST[g].intro);
      // tras el final, sin la prueba: la propone y reta a su duelo (id del servidor)
      expect(n.talk(base(g))).toBe(TRUST[g].intro);
      expect(n.duel?.(base(g))).toMatchObject({ id: `trust_${g}`, onWin: TRUST[g].won, onLose: TRUST[g].lost, retry: TRUST[g].retry });
      expect(n.recruit?.(base(g))).toBeNull();
      // prueba superada, sin unirse: pide que lo lleves
      const passed = base(g, [`trust_${g}`]);
      expect(n.talk(passed)).toBe(TRUST[g].offer);
      expect(n.duel?.(passed)).toBeNull();
      expect(n.recruit?.(passed)).toBe(g);
      // unido: ya no está en el mapa ni pide nada
      const joined = base(g, [`trust_${g}`, `recruited_${g}`]);
      expect(n.recruit?.(joined)).toBeNull();
      expect(n.when({ ...joined, alba_braseros: true, caldera_plataformas: true, cumbre_hielo: true, aurora_compuertas: true, tormenta_pararrayos: true, rayo_postes: true })).toBe(false);
      expect(npc(`${g}-grieta`).when(joined)).toBe(false);
      expect(npc(`${g}-grieta`).when(passed)).toBe(true);
    }
  });

  it('cada Guardián de la historia es de su especie y todos los textos están en las dos lenguas', () => {
    for (const g of G) {
      expect(npc(g).speciesId).toBe(GUARDIAN_SPECIES[g]);
      expect(TRUST[g].joinedText.es && TRUST[g].joinedText.en).toBeTruthy();
    }
  });
});
