import { describe, expect, it } from 'vitest';
import { STRUGGLE, calcDamage, createBattle, performAction, seededRng, type BattleEvent, type Combatant } from './engine';
import { attack, effects, flatChart, mon, move } from '@/test/battleHelpers';

/** Un Pokémon de pruebas con una habilidad. */
const withAbility = (c: Combatant, ability: string, extra: Partial<Combatant> = {}): Combatant => ({ ...c, ability, abilityName: ability.toUpperCase(), ...extra });

/** RNG fijo: sin críticos y siempre la misma variación de daño. */
const fixed = () => 0.5;

const dmg = (a: Combatant, d: Combatant, m = move('golpe'), chart = flatChart) => calcDamage(a, d, m, chart, fixed).damage;
const ratio = (num: number, den: number) => num / den;

const fighter = (moves = [move('golpe')], types = ['normal']) => mon('A', moves, types);
const target = (types = ['normal']) => mon('B', [move('golpe')], types);

describe('habilidades: modificadores de daño', () => {
  it('Técnico potencia los movimientos de 60 de potencia o menos, no los fuertes', () => {
    const weak = move('débil', { power: 60 });
    const strong = move('fuerte', { power: 90 });
    expect(ratio(dmg(withAbility(fighter(), 'technician'), target(), weak), dmg(fighter(), target(), weak))).toBeGreaterThan(1.3);
    expect(dmg(withAbility(fighter(), 'technician'), target(), strong)).toBe(dmg(fighter(), target(), strong));
  });

  it('las habilidades de apuro solo valen con un tercio de vida o menos y con su tipo', () => {
    const fire = move('llama', { type: 'fire', category: 'special' });
    const low = (c: Combatant) => ({ ...c, hp: Math.floor(c.stats.hp / 3) });
    const blaze = withAbility(fighter([fire], ['fire']), 'blaze');
    expect(dmg(low(blaze), target(), fire)).toBeGreaterThan(dmg(blaze, target(), fire));
    // con otro tipo de movimiento no se nota
    const normal = move('golpe');
    expect(dmg(low(blaze), target(), normal)).toBe(dmg(blaze, target(), normal));
    // cada habilidad con su tipo
    for (const [ab, type] of [['torrent', 'water'], ['overgrow', 'grass'], ['swarm', 'bug']] as const) {
      const m = move('x', { type });
      expect(dmg(low(withAbility(fighter([m], [type]), ab)), target(), m)).toBeGreaterThan(dmg(withAbility(fighter([m], [type]), ab), target(), m));
    }
  });

  it('Potencia y Potencia pura doblan el ataque físico, no el especial', () => {
    const special = move('onda', { category: 'special' });
    for (const ab of ['huge-power', 'pure-power']) {
      expect(ratio(dmg(withAbility(fighter(), ab), target()), dmg(fighter(), target()))).toBeGreaterThan(1.8);
      expect(dmg(withAbility(fighter(), ab), target(), special)).toBe(dmg(fighter(), target(), special));
    }
  });

  it('Agallas: con un estado potencia el ataque y la quemadura no lo reduce', () => {
    const burned = { status: 'burn' as const };
    const plainBurn = dmg({ ...fighter(), ...burned }, target());
    const gutsBurn = dmg(withAbility(fighter(), 'guts', burned), target());
    const healthy = dmg(fighter(), target());
    expect(gutsBurn).toBeGreaterThan(healthy);
    expect(plainBurn).toBeLessThan(healthy);
    // sin estado, no cambia nada
    expect(dmg(withAbility(fighter(), 'guts'), target())).toBe(healthy);
  });

  it('Adaptabilidad: el mismo tipo da 2 en vez de 1,5', () => {
    const fire = move('llama', { type: 'fire' });
    const plain = dmg(fighter([fire], ['fire']), target(), fire);
    const adapt = dmg(withAbility(fighter([fire], ['fire']), 'adaptability'), target(), fire);
    expect(ratio(adapt, plain)).toBeGreaterThan(1.25);
    // sin coincidencia de tipo no hay mejora
    expect(dmg(withAbility(fighter([fire], ['water']), 'adaptability'), target(), fire)).toBe(dmg(fighter([fire], ['water']), target(), fire));
  });

  it('Sebo y Calor/Pelaje: reducen el fuego y el hielo según la habilidad', () => {
    const fire = move('llama', { type: 'fire', category: 'special' });
    const ice = move('hielo', { type: 'ice', category: 'special' });
    const base = dmg(fighter(), target(), fire);
    expect(ratio(dmg(fighter(), withAbility(target(), 'thick-fat'), fire), base)).toBeLessThan(0.55);
    expect(ratio(dmg(fighter(), withAbility(target(), 'thick-fat'), ice), dmg(fighter(), target(), ice))).toBeLessThan(0.55);
    expect(ratio(dmg(fighter(), withAbility(target(), 'heatproof'), fire), base)).toBeLessThan(0.55);
    // Piel Seca recibe más del fuego
    expect(dmg(fighter(), withAbility(target(), 'dry-skin'), fire)).toBeGreaterThan(base);
  });

  it('Multiescamas solo protege a vida completa', () => {
    const full = withAbility(target(), 'multiscale');
    const hurt = { ...full, hp: full.stats.hp - 1 };
    expect(ratio(dmg(fighter(), full), dmg(fighter(), hurt))).toBeLessThan(0.55);
  });

  it('Roca sólida y Filtro suavizan lo supereficaz y Cromolente mejora lo poco eficaz', () => {
    const water = move('chorro', { type: 'water', category: 'special' });
    const fireMon = target(['fire']);
    const chart = (a: string, d: string) => (a === 'water' && d === 'fire' ? 2 : a === 'fire' && d === 'water' ? 0.5 : 1);
    for (const ab of ['solid-rock', 'filter']) {
      expect(ratio(calcDamage(fighter(), withAbility(fireMon, ab), water, chart, fixed).damage, calcDamage(fighter(), fireMon, water, chart, fixed).damage)).toBeLessThan(0.8);
    }
    // neutro: sin efecto
    expect(dmg(fighter(), withAbility(target(), 'filter'))).toBe(dmg(fighter(), target()));
    // Cromolente
    const fire = move('llama', { type: 'fire', category: 'special' });
    const waterMon = target(['water']);
    const resisted = calcDamage(fighter(), waterMon, fire, chart, fixed).damage;
    expect(calcDamage(withAbility(fighter(), 'tinted-lens'), waterMon, fire, chart, fixed).damage).toBeGreaterThan(resisted * 1.7);
  });

  it('Escama especial y Pelaje recio endurecen la defensa física, no la especial', () => {
    const special = move('onda', { category: 'special', power: 150 });
    const heavy = move('golpe fuerte', { power: 150 });
    expect(dmg(fighter(), withAbility(target(), 'fur-coat'), heavy)).toBeLessThan(dmg(fighter(), target(), heavy) * 0.6);
    expect(dmg(fighter(), withAbility(target(), 'fur-coat'), special)).toBe(dmg(fighter(), target(), special));
    const sick = { status: 'poison' as const };
    expect(dmg(fighter(), withAbility(target(), 'marvel-scale', sick), heavy)).toBeLessThan(dmg(fighter(), { ...target(), ...sick }, heavy));
    expect(dmg(fighter(), withAbility(target(), 'marvel-scale'), heavy)).toBe(dmg(fighter(), target(), heavy));
  });

  it('Superviviente nato solo deja pasar lo supereficaz', () => {
    const wonder = withAbility(target(['ghost']), 'wonder-guard');
    const chart = (a: string, d: string) => (a === 'dark' && d === 'ghost' ? 2 : 1);
    expect(calcDamage(fighter(), wonder, move('golpe'), chart, fixed).damage).toBe(0);
    expect(calcDamage(fighter(), wonder, move('mala', { type: 'dark' }), chart, fixed).damage).toBeGreaterThan(0);
    // Forcejeo lo ignora
    expect(calcDamage(fighter(), wonder, STRUGGLE, () => 1, fixed).damage).toBeGreaterThan(0);
  });
});

/** Ejecuta un único golpe de `a` sobre `d` y devuelve el estado y los eventos. */
function hit(a: Combatant, d: Combatant, m = move('golpe')) {
  a.moves = [m];
  const state = createBattle([a], [d]);
  const events: BattleEvent[] = [];
  performAction(state, 'player', attack(0, 0), flatChart, seededRng(3), events);
  return { state, events, target: state.teams.enemy[0], user: state.teams.player[0] };
}
const abilityEvents = (events: BattleEvent[]) => events.filter((e) => e.type === 'ability');

describe('habilidades: inmunidades y absorciones', () => {
  it('Levitación: inmune a los movimientos de tierra, sin daño', () => {
    const r = hit(fighter(), withAbility(target(), 'levitate'), move('terremoto', { type: 'ground' }));
    expect(r.target.hp).toBe(r.target.stats.hp);
    expect(abilityEvents(r.events)).toEqual([expect.objectContaining({ reason: 'immune', ability: 'levitate' })]);
    expect(r.events.some((e) => e.type === 'noEffect')).toBe(false);
    // con otro tipo recibe el daño
    expect(hit(fighter(), withAbility(target(), 'levitate')).target.hp).toBeLessThan(target().stats.hp);
  });

  it('Absorbe Agua, Absorbe Elec y Piel Seca curan un cuarto de los PS', () => {
    for (const [ab, type] of [['water-absorb', 'water'], ['volt-absorb', 'electric'], ['dry-skin', 'water']] as const) {
      const d = withAbility(target(), ab);
      d.hp = Math.floor(d.stats.hp / 2);
      const before = d.hp;
      const r = hit(fighter(), d, move('x', { type }));
      expect(r.target.hp).toBe(before + Math.floor(d.stats.hp / 4));
      expect(r.events.some((e) => e.type === 'heal')).toBe(true);
      expect(abilityEvents(r.events)).toHaveLength(1);
    }
  });

  it('un absorbente a vida completa no se pasa del máximo', () => {
    const r = hit(fighter(), withAbility(target(), 'water-absorb'), move('x', { type: 'water' }));
    expect(r.target.hp).toBe(r.target.stats.hp);
  });

  it('Absorbe Fuego: inmune al fuego y sus ataques de fuego salen más fuertes después', () => {
    const d = withAbility(target(['fire']), 'flash-fire');
    const r = hit(fighter(), d, move('llama', { type: 'fire' }));
    expect(r.target.hp).toBe(r.target.stats.hp);
    expect(r.target.flashFire).toBe(true);
    const fire = move('llama', { type: 'fire', category: 'special' });
    expect(dmg(r.target, target(), fire)).toBeGreaterThan(dmg({ ...r.target, flashFire: false }, target(), fire));
  });

  it('Pararrayos, Colector, Herbívoro y Motor Eléctrico: inmunes y suben una estadística', () => {
    const cases: [string, string, 'spAttack' | 'attack' | 'speed'][] = [
      ['lightning-rod', 'electric', 'spAttack'],
      ['storm-drain', 'water', 'spAttack'],
      ['sap-sipper', 'grass', 'attack'],
      ['motor-drive', 'electric', 'speed'],
    ];
    for (const [ab, type, stat] of cases) {
      const r = hit(fighter(), withAbility(target(), ab), move('x', { type }));
      expect(r.target.hp).toBe(r.target.stats.hp);
      expect(r.target.stages[stat]).toBe(1);
      expect(abilityEvents(r.events)).toEqual([expect.objectContaining({ reason: 'absorb', ability: ab })]);
    }
  });

  it('la absorción no actúa con un tipo distinto', () => {
    const r = hit(fighter(), withAbility(target(), 'lightning-rod'), move('x', { type: 'water' }));
    expect(r.target.hp).toBeLessThan(r.target.stats.hp);
    expect(r.target.stages.spAttack).toBe(0);
    expect(abilityEvents(r.events)).toHaveLength(0);
  });

  it('Superviviente nato: lo supereficaz entra, lo demás no, y el evento lo avisa', () => {
    const d = withAbility(target(['ghost']), 'wonder-guard');
    const r = hit(fighter(), d);
    expect(r.target.hp).toBe(r.target.stats.hp);
    expect(abilityEvents(r.events)).toEqual([expect.objectContaining({ reason: 'immune', ability: 'wonder-guard' })]);
  });

  it('Robustez: a vida completa sobrevive con 1 PS; con menos vida no protege', () => {
    const big = move('hiperrayo', { power: 400, category: 'special' });
    const full = hit(fighter(), withAbility(target(), 'sturdy'), big);
    expect(full.target.hp).toBe(1);
    expect(abilityEvents(full.events)).toEqual([expect.objectContaining({ reason: 'trigger', ability: 'sturdy' })]);
    const weak = withAbility(target(), 'sturdy');
    weak.hp -= 1;
    expect(hit(fighter(), weak, big).target.hp).toBe(0);
  });

  it('un ataque que falla no activa la absorción', () => {
    const m = move('x', { type: 'water', accuracy: 0 });
    const r = hit(fighter(), withAbility(target(), 'water-absorb'), m);
    expect(abilityEvents(r.events)).toHaveLength(0);
    expect(r.events.some((e) => e.type === 'miss')).toBe(true);
  });

  it('la IA no elige un movimiento que el rival absorbe', () => {
    // el cálculo de daño es 0, que es lo que mira la IA para puntuar
    expect(calcDamage(fighter(), withAbility(target(), 'volt-absorb'), move('x', { type: 'electric' }), flatChart, fixed).damage).toBe(0);
  });

  it('un golpe de varios impactos con un absorbente se anula entero', () => {
    const multi = move('multi', { type: 'electric', effects: effects({ minHits: 3, maxHits: 3 }) });
    const r = hit(fighter(), withAbility(target(), 'motor-drive'), multi);
    expect(r.target.hp).toBe(r.target.stats.hp);
    expect(abilityEvents(r.events)).toHaveLength(1);
  });
});
