import { describe, expect, it } from 'vitest';
import { blockedAt, stepActor } from '@/game/movement';
import { tileToWorld, type WorldMapData } from '@/world/map';
import { effectiveMap } from '@/world/objects';
import { ATLAS, atlasEdges, canFastTravel, discovered } from '@/world/atlas';
import { DEFAULT_ZONE, ZONES, isZoneId, type ZoneDef } from '@/world/zones';

const walkable = (map: WorldMapData, tx: number, tz: number) => {
  const p = tileToWorld(map, tx, tz);
  return !blockedAt(map, p.x, p.z);
};

/** Casillas a las que se puede llegar andando desde la salida del mapa. */
function reachable(zone: ZoneDef): Set<string> {
  // Con las pruebas del mundo resueltas (puentes tendidos, verjas abiertas): así se comprueba que todo se puede alcanzar.
  const objects = zone.objects ?? [];
  const solved = new Set(objects.flatMap((o) => ('group' in o && o.group ? [o.group] : [])));
  const map = effectiveMap(zone.map, objects, solved);
  const seen = new Set<string>();
  const queue: [number, number][] = [[map.spawn.tx, map.spawn.tz]];
  while (queue.length) {
    const [x, z] = queue.pop()!;
    const key = `${x},${z}`;
    if (seen.has(key) || x < 0 || z < 0 || x >= map.width || z >= map.height || !walkable(map, x, z)) continue;
    seen.add(key);
    queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  return seen;
}

describe.each(Object.values(ZONES))('zona $id', (zone) => {
  it('el punto de salida se puede pisar', () => expect(walkable(zone.map, zone.map.spawn.tx, zone.map.spawn.tz)).toBe(true));

  it('cada salida está dentro del mapa y se alcanza andando desde la salida', () => {
    const seen = reachable(zone);
    for (const e of zone.exits) {
      expect(e.tx1, e.id).toBeLessThan(zone.map.width);
      expect(e.tz1, e.id).toBeLessThan(zone.map.height);
      expect(seen.has(`${e.tx0},${e.tz0}`) && seen.has(`${e.tx1},${e.tz1}`), `${e.id} no es alcanzable`).toBe(true);
    }
  });

  it('cada salida lleva a una casilla pisable de una zona que existe, fuera de cualquier salida (sin rebotes)', () => {
    for (const e of zone.exits) {
      const dest = ZONES[e.to];
      expect(dest, e.id).toBeDefined();
      expect(walkable(dest.map, e.arrive.tx, e.arrive.tz), `${e.id} aparece en una casilla bloqueada`).toBe(true);
      const inside = dest.exits.some(
        (x) => e.arrive.tx >= x.tx0 && e.arrive.tx <= x.tx1 && e.arrive.tz >= x.tz0 && e.arrive.tz <= x.tz1,
      );
      expect(inside, `${e.id} aparece dentro de una salida`).toBe(false);
    }
  });

  it('los personajes están en casillas pisables y no comparten casilla', () => {
    const used = new Set<string>();
    for (const n of zone.npcs) {
      expect(walkable(zone.map, n.tx, n.tz), n.id).toBe(true);
      const key = `${n.tx},${n.tz}`;
      expect(used.has(key), `${n.id} comparte casilla`).toBe(false);
      used.add(key);
    }
  });

  it('los personajes se pueden alcanzar andando', () => {
    const seen = reachable(zone);
    for (const n of zone.npcs) {
      const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => seen.has(`${n.tx + dx},${n.tz + dz}`));
      expect(around, `${n.id} no tiene ninguna casilla libre a su lado`).toBe(true);
    }
  });
});

describe('zonas', () => {
  it('la zona por defecto existe y los identificadores se reconocen', () => {
    expect(ZONES[DEFAULT_ZONE]).toBeDefined();
    expect(isZoneId('meadow')).toBe(true);
    expect(isZoneId('nowhere')).toBe(false);
  });

  it('el camino del sur del Prado está cerrado hasta encender el Eco', () => {
    const exit = ZONES.meadow.exits[0];
    expect(exit.when?.({})).toBe(false);
    expect(exit.when?.({ circle_reached: true })).toBe(true);
  });

  it('las salidas entre zonas se corresponden (ida y vuelta)', () => {
    expect(ZONES.meadow.exits.some((e) => e.to === 'sendero')).toBe(true);
    expect(ZONES.sendero.exits.some((e) => e.to === 'meadow')).toBe(true);
    expect(ZONES.sendero.exits.some((e) => e.to === 'aldea')).toBe(true);
    expect(ZONES.aldea.exits.some((e) => e.to === 'sendero')).toBe(true);
  });
});

describe('movimiento', () => {
  it('un actor no atraviesa los árboles del borde del mapa', () => {
    const map = ZONES.meadow.map;
    const p = tileToWorld(map, map.spawn.tx, map.spawn.tz);
    const actor = { x: p.x, z: p.z, direction: 0, moving: false };
    for (let i = 0; i < 1200; i++) stepActor(map, actor, { x: 0, z: -1 }, 1 / 60);
    expect(actor.z).toBeGreaterThan(-map.height / 2); // no ha salido por el norte
  });
});

describe('mapa del mundo y viaje rápido', () => {
  const ids = Object.keys(ZONES);

  it('cada zona tiene su sitio en el mapa y no hay sitios sobrantes', () => {
    expect(Object.keys(ATLAS).sort()).toEqual([...ids].sort());
  });

  it('dos zonas no se dibujan en el mismo sitio', () => {
    const used = new Set(Object.values(ATLAS).map((p) => `${p.x},${p.y}`));
    expect(used.size).toBe(ids.length);
  });

  it('cada zona se alcanza desde la de partida siguiendo los caminos del mapa', () => {
    const edges = atlasEdges();
    const seen = new Set<string>([DEFAULT_ZONE]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const [a, b] of edges) {
        if (seen.has(a) !== seen.has(b)) {
          seen.add(a).add(b);
          grew = true;
        }
      }
    }
    expect([...seen].sort()).toEqual([...ids].sort());
  });

  it('el campamento: la casilla de llegada es pisable, está fuera de cualquier salida y no es la de un personaje', () => {
    for (const z of Object.values(ZONES).filter((x) => x.camp)) {
      const { tx, tz } = z.camp!.arrive;
      expect(walkable(z.map, tx, tz), `${z.id}: casilla bloqueada`).toBe(true);
      expect(z.exits.some((e) => tx >= e.tx0 && tx <= e.tx1 && tz >= e.tz0 && tz <= e.tz1), `${z.id}: dentro de una salida`).toBe(false);
      expect(z.npcs.some((n) => n.tx === tx && n.tz === tz), `${z.id}: encima de un personaje`).toBe(false);
      expect(z.triggers.some((r) => tx >= r.tx0 && tx <= r.tx1 && tz >= r.tz0 && tz <= r.tz1), `${z.id}: dentro de un disparador de escena`).toBe(false);
    }
  });

  it('el campamento está junto a una curandera de su zona', () => {
    for (const z of Object.values(ZONES).filter((x) => x.camp)) {
      const { tx, tz } = z.camp!.arrive;
      const near = z.npcs.some((n) => n.heals && Math.hypot(n.tx - tx, n.tz - tz) <= 2.5);
      expect(near, `${z.id}: sin curandera cerca`).toBe(true);
    }
  });

  it('se descubre al abrirse la zona y se viaja solo a campamentos conocidos', () => {
    expect(discovered('aldea', {}, 'meadow')).toBe(false);
    expect(discovered('aldea', { circle_reached: true }, 'meadow')).toBe(true);
    expect(discovered('camino', { circle_reached: true }, 'meadow')).toBe(false);
    expect(discovered('camino', {}, 'camino')).toBe(true); // la zona donde se está siempre se ve
    expect(canFastTravel('aldea', {})).toBe(false);
    expect(canFastTravel('aldea', { met_ambar: true })).toBe(true);
    expect(canFastTravel('sendero', { circle_reached: true })).toBe(false); // sin curandera, solo a pie
  });
});
