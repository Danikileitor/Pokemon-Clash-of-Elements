import { describe, expect, it } from 'vitest';
import { toEnemies } from './battles';
import { createBattle } from '@/battle/engine';
import { mon, move } from '@/test/battleHelpers';

describe('rivales de jefe', () => {
  it('un rival normal solo trae especie y nivel', () => {
    expect(toEnemies([{ species_id: 133, level: 6 }])).toEqual([{ speciesId: 133, level: 6 }]);
  });

  it('un jefe trae sus movimientos, habilidad, objeto y la marca boss', () => {
    const [boss] = toEnemies([{ species_id: 146, level: 18, moves: ['flamethrower', 'wing-attack'], ability: 'pressure', held_item: 'leftovers', boss: true }]);
    expect(boss).toEqual({ speciesId: 146, level: 18, moves: ['flamethrower', 'wing-attack'], ability: 'pressure', heldItem: 'leftovers', boss: true });
  });

  it('boss: false no añade la marca', () => {
    expect(toEnemies([{ species_id: 1, level: 5, boss: false }])[0]).toEqual({ speciesId: 1, level: 5 });
  });

  it('la marca boss no cambia nada del combate', () => {
    const plain = createBattle([mon('A', [move('golpe')])], [mon('B', [move('golpe')])]);
    const boss = createBattle([mon('A', [move('golpe')])], [{ ...mon('B', [move('golpe')]), boss: true }]);
    expect(boss.teams.enemy[0].stats).toEqual(plain.teams.enemy[0].stats);
    expect(boss.teams.enemy[0].boss).toBe(true);
  });
});
