import { describe, expect, it } from 'vitest';
import { ZONES } from '@/world/zones';

const npcs = ZONES.grieta.npcs;
const npc = (id: string) => npcs.find((n) => n.id === id)!;
const base = { act2_done: true, grieta_arrived: true, choice_mediate: true } as Record<string, boolean>;

describe('Grieta: los Seis y sus duelos dobles', () => {
  it('las dos parejas de cada elemento lanzan el mismo duelo', () => {
    const f = base;
    expect(npc('moltres-grieta').duel!(f)?.id).toBe('choque_fuego');
    expect(npc('entei-grieta').duel!(f)?.id).toBe('choque_fuego');
    expect(npc('articuno-grieta').duel!({ ...f, choque_fuego_done: true })?.id).toBe('choque_hielo');
    expect(npc('suicune-grieta').duel!({ ...f, choque_fuego_done: true })?.id).toBe('choque_hielo');
    expect(npc('zapdos-grieta').duel!({ ...f, choque_fuego_done: true, choque_hielo_done: true })?.id).toBe('choque_rayo');
    expect(npc('raikou-grieta').duel!({ ...f, choque_fuego_done: true, choque_hielo_done: true })?.id).toBe('choque_rayo');
  });

  it('no hay duelo sin elección, fuera de turno ni una vez ganado', () => {
    expect(npc('moltres-grieta').duel!({ grieta_arrived: true })).toBeNull();
    expect(npc('articuno-grieta').duel!(base)).toBeNull();
    expect(npc('zapdos-grieta').duel!({ ...base, choque_fuego_done: true })).toBeNull();
    expect(npc('moltres-grieta').duel!({ ...base, choque_fuego_done: true })).toBeNull();
    expect(npc('raikou-grieta').duel!({ ...base, choque_fuego_done: true, choque_hielo_done: true, choque_rayo_done: true })).toBeNull();
  });

  it('cada Guardián dice algo distinto en espera, en la presentación y tras su duelo', () => {
    const text = (id: string, f: Record<string, boolean>) => JSON.stringify(npc(id).talk(f));
    const wait = text('articuno-grieta', base);
    const pre = text('articuno-grieta', { ...base, choque_fuego_done: true });
    const after = text('articuno-grieta', { ...base, choque_fuego_done: true, choque_hielo_done: true });
    expect(new Set([wait, pre, after]).size).toBe(3);
  });

  it('la tormenta aparece al vencer el tercer duelo, lanza su duelo con las ayudas y desaparece al vencerla', () => {
    const storm = npc('tormenta-grieta');
    const f = { ...base, choque_fuego_done: true, choque_hielo_done: true };
    expect(storm.when(f)).toBe(false);
    expect(storm.when({ ...f, choque_rayo_done: true })).toBe(true);
    const duel = storm.duel!({ ...f, choque_rayo_done: true });
    expect(duel?.id).toBe('choque_tormenta');
    expect(duel?.aids).toBe(true);
    expect(duel?.retry).toBeDefined();
    expect(storm.when({ ...f, choque_rayo_done: true, choque_tormenta_done: true })).toBe(false);
    expect(storm.duel!({ ...f, choque_rayo_done: true, choque_tormenta_done: true })).toBeNull();
  });

  it('tras la tormenta los Guardianes y Lumen dicen algo nuevo', () => {
    const f = { ...base, choque_fuego_done: true, choque_hielo_done: true, choque_rayo_done: true };
    for (const id of ['moltres-grieta', 'entei-grieta', 'articuno-grieta', 'suicune-grieta', 'zapdos-grieta', 'raikou-grieta', 'lumen-grieta']) {
      expect(JSON.stringify(npc(id).talk(f)), id).not.toEqual(JSON.stringify(npc(id).talk({ ...f, choque_tormenta_done: true })));
    }
  });
});
