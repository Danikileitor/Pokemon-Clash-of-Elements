import { describe, expect, it } from 'vitest';
import { parseMap, tileToWorld } from './map';
import { effectiveMap, placed, type ObjectDef } from './objects';
import { emptyPuzzle, groupsOf, initialPuzzle, isOrdered, pressSwitch, solveGroup, switchesOf, type PuzzleState } from '@/game/puzzle';
import { blockedAt, stepActor, type Actor } from '@/game/movement';

const rows = ['#######', '#.L.II#', '#.:.II#', '#######'];
const map = parseMap('prueba', rows);

const sw = (id: string, group: string, order?: number): ObjectDef => ({ kind: 'switch', id, tx: 1, tz: 1, group, order, style: 'brazier' });
const braseros: ObjectDef[] = [sw('a', 'g', 2), sw('b', 'g', 1), sw('c', 'g', 3)];
const press = (s: PuzzleState, objs: readonly ObjectDef[], id: string) => pressSwitch(s, objs, id);

describe('casillas nuevas', () => {
  it('la lava bloquea y el hielo no', () => {
    expect(map.tiles[1][2]).toBe('lava');
    expect(map.tiles[1][4]).toBe('ice');
    expect(blockedAt(map, ...Object.values(tileToWorld(map, 2, 1)) as [number, number])).toBe(true);
    expect(blockedAt(map, ...Object.values(tileToWorld(map, 4, 1)) as [number, number])).toBe(false);
  });
});

describe('hielo', () => {
  const onIce = (): Actor => ({ ...tileToWorld(map, 4, 1), direction: 0, moving: false });

  it('al soltar el mando se sigue deslizando y se va frenando', () => {
    const a = onIce();
    for (let i = 0; i < 6; i++) stepActor(map, a, { x: 0, z: 1 }, 1 / 60); // empuja hacia abajo
    const v1 = a.vz ?? 0;
    expect(v1).toBeGreaterThan(0);
    const z0 = a.z;
    stepActor(map, a, { x: 0, z: 0 }, 1 / 60); // suelta
    expect(a.z).toBeGreaterThan(z0); // sigue avanzando sin mando
    expect(a.vz ?? 0).toBeLessThan(v1 + 1e-9); // y pierde velocidad
  });

  it('no cambia de dirección de golpe', () => {
    const a = onIce();
    for (let i = 0; i < 20; i++) stepActor(map, a, { x: 0, z: 1 }, 1 / 60);
    stepActor(map, a, { x: 0, z: -1 }, 1 / 60); // gira de golpe
    expect(a.vz ?? 0).toBeGreaterThan(0); // aún se mueve hacia donde iba
  });

  it('en suelo normal para en seco y no guarda velocidad', () => {
    const a: Actor = { ...tileToWorld(map, 1, 2), direction: 0, moving: true, vx: 3, vz: 3 };
    stepActor(map, a, { x: 0, z: 0 }, 1 / 60);
    expect(a.moving).toBe(false);
    expect(a.vx).toBe(0);
    expect(a.vz).toBe(0);
  });

  it('una pared detiene el deslizamiento', () => {
    const a = onIce();
    for (let i = 0; i < 400; i++) stepActor(map, a, { x: 1, z: 0 }, 1 / 60); // hacia el borde este
    expect(a.x).toBeLessThan(tileToWorld(map, 6, 1).x); // no atraviesa el árbol del borde
    expect(a.vx ?? 0).toBe(0);
  });
});

describe('mapa efectivo', () => {
  const objs: ObjectDef[] = [
    { kind: 'gate', id: 'v', tx: 3, tz: 2, group: 'g' },
    { kind: 'span', id: 'p', group: 'g', tiles: [{ tx: 2, tz: 1 }], to: 'stone' },
  ];

  it('la verja cerrada bloquea y la lava sigue siendo lava', () => {
    const m = effectiveMap(map, objs, new Set());
    expect(m.tiles[2][3]).toBe('gate');
    expect(m.tiles[1][2]).toBe('lava');
    expect(map.tiles[2][3]).toBe('grass'); // el mapa original no se toca
  });

  it('al resolver el grupo la verja se abre y la lava se vuelve pisable', () => {
    const m = effectiveMap(map, objs, new Set(['g']));
    expect(m.tiles[2][3]).toBe('path');
    expect(m.tiles[1][2]).toBe('stone');
  });

  it('sin verjas ni tramos devuelve el mismo mapa', () => {
    expect(effectiveMap(map, [sw('a', 'g')], new Set())).toBe(map);
  });

  it('los cofres, interruptores y verjas ocupan casilla; los tramos no', () => {
    expect(placed([...objs, { kind: 'chest', id: 'c', tx: 1, tz: 1 }]).map((o) => o.kind)).toEqual(['gate', 'chest']);
  });
});

describe('interruptores', () => {
  it('un grupo con orden se resuelve activándolos en secuencia', () => {
    expect(isOrdered(switchesOf(braseros, 'g'))).toBe(true);
    let s = emptyPuzzle();
    let r = press(s, braseros, 'b'); s = r.state; expect(r.result).toBe('pressed');
    r = press(s, braseros, 'a'); s = r.state; expect(r.result).toBe('pressed');
    r = press(s, braseros, 'c'); s = r.state; expect(r.result).toBe('solved');
    expect(s.solved).toEqual(['g']);
  });

  it('activar uno fuera de orden apaga todo el grupo', () => {
    let s = emptyPuzzle();
    s = press(s, braseros, 'b').state;
    const r = press(s, braseros, 'c'); // se salta el 2
    expect(r.result).toBe('wrong');
    expect(r.state.pressed.g).toEqual([]);
    expect(r.state.solved).toEqual([]);
  });

  it('un grupo sin orden se resuelve con todos, en cualquier orden', () => {
    const libres = [sw('x', 'h'), sw('y', 'h')];
    expect(isOrdered(switchesOf(libres, 'h'))).toBe(false);
    let s = press(emptyPuzzle(), libres, 'y').state;
    const r = press(s, libres, 'x');
    expect(r.result).toBe('solved');
  });

  it('repetir un interruptor activado o tocar uno de un grupo resuelto no hace nada', () => {
    const libres = [sw('x', 'h'), sw('y', 'h')];
    let s = press(emptyPuzzle(), libres, 'x').state;
    expect(press(s, libres, 'x').result).toBe('already');
    s = press(s, libres, 'y').state;
    expect(press(s, libres, 'x').result).toBe('already');
    expect(press(emptyPuzzle(), libres, 'no-existe').result).toBe('already');
  });

  it('los grupos son independientes', () => {
    const objs = [sw('x', 'h'), sw('p', 'k', 1), sw('q', 'k', 2)];
    expect(groupsOf(objs).sort()).toEqual(['h', 'k']);
    const r = press(emptyPuzzle(), objs, 'q'); // fuera de orden en k
    expect(r.result).toBe('wrong');
    expect(press(r.state, objs, 'x').result).toBe('solved'); // h no se ve afectado
  });
});

describe('estado inicial y resolución externa', () => {
  const objs: ObjectDef[] = [sw('x', 'h'), { kind: 'gate', id: 'v', tx: 3, tz: 2, group: 'h' }];

  it('los grupos con su bandera marcada empiezan resueltos y con sus interruptores activados', () => {
    const s = initialPuzzle(objs, { h: { flag: 'prueba_hecha' } }, { prueba_hecha: true });
    expect(s.solved).toEqual(['h']);
    expect(s.pressed.h).toEqual(['x']);
  });

  it('sin la bandera empiezan sin resolver', () => {
    expect(initialPuzzle(objs, { h: { flag: 'prueba_hecha' } }, {}).solved).toEqual([]);
    expect(initialPuzzle(objs, undefined, { prueba_hecha: true }).solved).toEqual([]);
  });

  it('un grupo se puede resolver sin interruptores (por ejemplo, al ganar un duelo)', () => {
    const s = solveGroup(emptyPuzzle(), 'h');
    expect(s.solved).toEqual(['h']);
    expect(solveGroup(s, 'h').solved).toEqual(['h']);
  });
});
