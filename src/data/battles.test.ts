import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { claimBattle, recruitFromTicket, startDuelTicket, startWildTicket } from '@/data/battles';

beforeEach(() => rpc.mockReset());

describe('combates con ticket', () => {
  it('un encuentro salvaje devuelve el ticket y los rivales que decide el servidor', async () => {
    rpc.mockResolvedValue({ data: { ticket: 't1', enemies: [{ species_id: 19, level: 4 }] }, error: null });
    expect(await startWildTicket('save-1')).toEqual({ id: 't1', enemies: [{ speciesId: 19, level: 4 }] });
    expect(rpc).toHaveBeenCalledWith('start_wild_encounter', { p_save: 'save-1' });
  });

  it('un duelo pide los rivales por identificador, no los manda el cliente', async () => {
    rpc.mockResolvedValue({ data: { ticket: 't2', enemies: [{ species_id: 133, level: 6 }] }, error: null });
    await startDuelTicket('save-1', 'lumen');
    expect(rpc).toHaveBeenCalledWith('start_duel', { p_save: 'save-1', p_duel: 'lumen' });
  });

  it('el error del servidor llega tal cual', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Este duelo ya se ganó' } });
    await expect(startDuelTicket('s', 'lumen')).rejects.toThrow('Este duelo ya se ganó');
  });

  it('cobrar manda el resultado y el estado del equipo, nunca lo ganado', async () => {
    rpc.mockResolvedValue({
      data: {
        outcome: 'win', rewarded: true, money_earned: 36, money: 136,
        members: [{ id: 'm0', level_before: 9, level: 10, exp_gain: 72, hp: 33, status: null, friendship: 75 }],
        loot: { potion: 2 }, offers: [{ species_id: 133, level: 3, taken: false }],
      },
      error: null,
    });
    const r = await claimBattle('t1', 'win', [{ id: 'm0', hp: 29, status: 'burn', heldItem: null, shares: true }], { potion: 1 });
    expect(rpc).toHaveBeenCalledWith('claim_battle', {
      p_ticket: 't1', p_outcome: 'win', p_team: [{ id: 'm0', hp: 29, status: 'burn', held_item: null, shares: true }], p_items_used: { potion: 1 },
    });
    const sent = JSON.stringify(rpc.mock.calls[0][1]);
    expect(sent).not.toMatch(/exp|money|level|loot/); // el cliente no dice cuánto ha ganado
    expect(r.moneyEarned).toBe(36);
    expect(r.members[0]).toMatchObject({ levelBefore: 9, level: 10, expGain: 72 });
    expect(r.loot).toEqual({ potion: 2 });
    expect(r.offers).toEqual([{ index: 0, speciesId: 133, level: 3 }]);
  });

  it('reclutar usa el ticket y, si el equipo está lleno, a quién liberar', async () => {
    rpc.mockResolvedValue({ data: { id: 'new', slot: 7 }, error: null });
    await recruitFromTicket('t1', 0, 'm5');
    expect(rpc).toHaveBeenCalledWith('recruit_from_ticket', { p_ticket: 't1', p_offer: 0, p_release: 'm5' });
    await recruitFromTicket('t1', 1);
    expect(rpc).toHaveBeenLastCalledWith('recruit_from_ticket', { p_ticket: 't1', p_offer: 1, p_release: null });
  });
});
