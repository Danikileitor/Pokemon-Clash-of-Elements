import { describe, expect, it } from 'vitest';
import { chooseEnemyActions, createBattle, resolveTurn, type Combatant, type Rng } from './engine';
import { attack, flatChart, mon, move } from '@/test/battleHelpers';

const low: Rng = () => 0.1;
const boss = (name: string, extra: Partial<Combatant> = {}): Combatant => ({ ...mon(name, [move('golpe')]), boss: true, ...extra });
const hero = (name: string) => mon(name, [move('golpe')]);

describe('duelos de jefe dobles: dos jefes combaten a la vez', () => {
  it('los dos jefes salen a la vez, sin reserva, y conservan la marca de jefe', () => {
    const state = createBattle([hero('A'), hero('B')], [boss('J1'), boss('J2')]);
    expect(state.active.enemy).toBe(2);
    expect(state.teams.enemy.map((c) => c.boss)).toEqual([true, true]);
  });

  it('el rival actúa con cada jefe vivo, uno por posición', () => {
    const state = createBattle([hero('A'), hero('B')], [boss('J1'), boss('J2')]);
    const actions = chooseEnemyActions(state, flatChart, low);
    expect(actions.map((a) => a.slot).sort()).toEqual([0, 1]);
    state.teams.enemy[0].hp = 0;
    expect(chooseEnemyActions(state, flatChart, low).map((a) => a.slot)).toEqual([1]);
  });

  it('el combate no termina al caer un jefe: hace falta derribar a los dos', () => {
    const state = createBattle([{ ...hero('A'), stats: { ...hero('A').stats, attack: 999, speed: 999 } }, hero('B')], [boss('J1'), boss('J2')]);
    state.teams.enemy[0].hp = 1;
    resolveTurn(state, [attack(0, 0)], flatChart, low);
    expect(state.teams.enemy[0].hp).toBe(0);
    expect(state.winner).toBeNull();
    state.teams.enemy[1].hp = 1;
    resolveTurn(state, [attack(0, 1)], flatChart, low);
    expect(state.teams.enemy[1].hp).toBe(0);
    expect(state.winner).toBe('player');
  });

  it('si el equipo del jugador cae, pierde aunque los dos jefes sigan en pie', () => {
    const state = createBattle([hero('A')], [boss('J1'), boss('J2')]);
    state.teams.player[0].hp = 1;
    for (let i = 0; i < 4 && !state.winner; i++) resolveTurn(state, [attack(0, 0)], flatChart, low);
    expect(state.winner).toBe('enemy');
    expect(state.teams.enemy.filter((c) => c.hp > 0).length).toBeGreaterThan(0);
  });

  it('un jefe de apoyo no se cuela como reserva: con dos jefes y cuatro aliados todo el mundo está activo', () => {
    const state = createBattle([hero('A'), hero('B'), hero('C'), hero('D')], [boss('J1'), boss('J2')]);
    expect(state.active).toEqual({ player: 4, enemy: 2 });
  });
});
