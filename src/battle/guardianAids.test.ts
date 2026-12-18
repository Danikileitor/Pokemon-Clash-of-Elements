import { describe, expect, it } from 'vitest';
import { AID_NUMBERS, GUARDIAN_AIDS } from './aidDefs';
import { createBattle, endRound, resolveTurn, turnOrder, type BattleEvent, type BattleState, type Combatant, type Rng } from './engine';
import { attack, flatChart, mon, move } from '@/test/battleHelpers';

const low: Rng = () => 0.1;
const storm = (): Combatant => ({ ...mon('Tormenta', [move('golpe')]), boss: true });
const team = () => [mon('A', [move('golpe')]), mon('B', [move('golpe')]), mon('C', [move('golpe')]), mon('D', [move('golpe')]), mon('R', [move('golpe')])];

function battle(withAids = true): BattleState {
  return createBattle(team(), [storm()], withAids ? { aids: GUARDIAN_AIDS } : {});
}
const setBossPct = (s: BattleState, pct: number) => { s.teams.enemy[0].hp = Math.floor((s.teams.enemy[0].stats.hp * pct) / 100); };
const aids = (ev: BattleEvent[]) => ev.filter((e): e is Extract<BattleEvent, { type: 'aid' }> => e.type === 'aid').map((e) => e.guardian);

describe('ayudas de los Guardianes entre turnos', () => {
  it('sin ayudas configuradas, el combate es el de siempre', () => {
    const s = battle(false);
    setBossPct(s, 5);
    expect(aids(endRound(s, low))).toEqual([]);
  });

  it('no salta ninguna mientras el jefe está por encima de su primer umbral', () => {
    const s = battle();
    setBossPct(s, 90);
    expect(aids(endRound(s, low))).toEqual([]);
  });

  it('al bajar de cada umbral sale su Guardián, una vez y en orden', () => {
    const s = battle();
    const order: string[] = [];
    for (const pct of [84, 69, 54, 39, 24, 9]) {
      setBossPct(s, pct);
      order.push(...aids(endRound(s, low)));
    }
    expect(order).toEqual(['moltres', 'entei', 'articuno', 'suicune', 'zapdos', 'raikou']);
    setBossPct(s, 1);
    expect(aids(endRound(s, low))).toEqual([]); // ya han salido todas
  });

  it('si la vida cae de golpe, saltan todas las ayudas cruzadas en esa misma ronda', () => {
    const s = battle();
    setBossPct(s, 20);
    expect(aids(endRound(s, low))).toEqual(['moltres', 'entei', 'articuno', 'suicune', 'zapdos']);
  });

  it('Moltres cura un 25 % de los PS máximos a todo el equipo, reserva incluida', () => {
    const s = battle();
    s.teams.player.forEach((c) => { c.hp = 10; });
    s.teams.player[2].hp = 0;
    setBossPct(s, 80);
    const ev = endRound(s, low);
    for (const [i, c] of s.teams.player.entries()) {
      if (i === 2) expect(c.hp).toBe(0);
      else expect(c.hp).toBe(10 + Math.floor(c.stats.hp * AID_NUMBERS.healFraction));
    }
    expect(ev.filter((e) => e.type === 'heal')).toHaveLength(4);
  });

  it('Entei sube Ataque y Defensa a los cuatro activos, no a la reserva', () => {
    const s = battle();
    setBossPct(s, 65);
    endRound(s, low);
    expect(s.teams.player.slice(0, 4).map((c) => [c.stages.attack, c.stages.defense])).toEqual([[1, 1], [1, 1], [1, 1], [1, 1]]);
    expect(s.teams.player[4].stages.attack).toBe(0);
  });

  it('Articuno baja Ataque, Ataque especial y Velocidad de la tormenta', () => {
    const s = battle();
    setBossPct(s, 50);
    endRound(s, low);
    const b = s.teams.enemy[0].stages;
    expect([b.attack, b.spAttack, b.speed]).toEqual([-1, -1, -1]);
  });

  it('Suicune cura los estados del equipo y devuelve a un debilitado con la mitad de PS', () => {
    const s = battle();
    s.teams.player[0].status = 'burn';
    s.teams.player[1].status = 'sleep';
    s.teams.player[3].hp = 0;
    setBossPct(s, 35);
    const ev = endRound(s, low);
    expect(s.teams.player.map((c) => c.status)).toEqual([null, null, null, null, null]);
    expect(s.teams.player[3].hp).toBe(Math.floor(s.teams.player[3].stats.hp * AID_NUMBERS.reviveFraction));
    expect(ev.filter((e) => e.type === 'revive')).toHaveLength(1);
  });

  it('Zapdos hace daño fijo a la tormenta y la paraliza', () => {
    const s = battle();
    const max = s.teams.enemy[0].stats.hp;
    setBossPct(s, 24);
    const before = s.teams.enemy[0].hp;
    // Entran las ayudas anteriores; nos fijamos solo en la de Zapdos
    for (const a of s.aids!) if (a.def.guardian !== 'zapdos') a.fired = true;
    endRound(s, low);
    expect(before - s.teams.enemy[0].hp).toBe(Math.floor(max * AID_NUMBERS.boltFraction));
    expect(s.teams.enemy[0].status).toBe('paralysis');
  });

  it('ninguna ayuda puede debilitar al jefe: como mucho lo deja en 1 PS', () => {
    const s = battle();
    s.teams.enemy[0].hp = 2;
    endRound(s, low);
    expect(s.teams.enemy[0].hp).toBeGreaterThanOrEqual(1);
    expect(s.winner).toBeNull();
    expect(s.aids!.every((a) => a.fired)).toBe(true);
  });

  it('Raikou hace que todo tu equipo actúe primero la ronda siguiente, y solo esa', () => {
    const s = battle();
    // La tormenta es mucho más rápida que tu equipo
    s.teams.enemy[0].stats.speed = 999;
    s.teams.player.forEach((c) => { c.stats.speed = 1; });
    expect(turnOrder(s)[0].side).toBe('enemy');
    for (const a of s.aids!) if (a.def.guardian !== 'raikou') a.fired = true;
    setBossPct(s, 9);
    endRound(s, low);
    expect(s.firstNext).toBe('player');
    expect(turnOrder(s).slice(0, 4).every((o) => o.side === 'player')).toBe(true);
    expect(turnOrder(s)[4].side).toBe('enemy');
    endRound(s, low); // acaba la ronda siguiente
    expect(s.firstNext).toBeNull();
    expect(turnOrder(s)[0].side).toBe('enemy');
  });

  it('un combate nuevo empieza con todas las ayudas sin disparar (reintentar tras perder)', () => {
    const s = battle();
    setBossPct(s, 5);
    endRound(s, low);
    expect(s.aids!.every((a) => a.fired)).toBe(true);
    const again = battle();
    expect(again.aids!.every((a) => !a.fired)).toBe(true);
  });

  it('no salta ninguna si el combate ya ha terminado', () => {
    const s = battle();
    setBossPct(s, 5);
    s.winner = 'player';
    expect(aids(endRound(s, low))).toEqual([]);
  });

  it('funciona dentro de un turno completo: el golpe que cruza el umbral dispara la ayuda al acabar la ronda', () => {
    const s = createBattle([{ ...mon('A', [move('golpe')]), stats: { ...mon('A', []).stats, speed: 999 } }], [storm()], { aids: GUARDIAN_AIDS });
    s.teams.enemy[0].hp = Math.floor(s.teams.enemy[0].stats.hp * 0.9);
    const ev = resolveTurn(s, [attack(0, 0)], flatChart, low);
    const idx = ev.findIndex((e) => e.type === 'aid');
    expect(idx).toBeGreaterThan(ev.findIndex((e) => e.type === 'damage'));
    expect(aids(ev)[0]).toBe('moltres');
  });
});
