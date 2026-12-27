import { describe, expect, it } from 'vitest';
import { blockedAt } from '@/game/movement';
import { PIECES } from '@/engine/models/catalog';
import { MODELLED_TILES, placeAll, type Placement } from '@/engine/models/placements';
import { CLASSIC_SKIP, drawerOf } from '@/engine/models/visibility';
import { TERRAIN_TILES } from '@/engine/models/terrain';
import { tileToWorld, type Tile, type WorldMapData } from '@/world/map';
import { ZONES } from '@/world/zones';

const zones = Object.values(ZONES);
const tileAt = (map: WorldMapData, p: { x: number; z: number }): { tx: number; tz: number } => ({
  tx: Math.floor(p.x + map.width / 2),
  tz: Math.floor(p.z + map.height / 2),
});

/** Piezas que el jugador ve como obstáculo sólido (deben estar sobre casillas que bloquean el paso). */
const isSolidPiece = (id: string): boolean =>
  PIECES[id as keyof typeof PIECES]?.category === 'tree' ||
  PIECES[id as keyof typeof PIECES]?.category === 'building' ||
  id.startsWith('rock-') ||
  ['tower-a', 'banner-a', 'brazier-a', 'lava-a', 'gate-a'].includes(id);

describe('lo que se ve coincide con lo que bloquea (20 mapas)', () => {
  it('toda casilla que bloquea el paso la dibuja algo: agua, casa, modelo o el dibujo clásico (nunca solo suelo)', () => {
    for (const z of zones) {
      const { placements, coveredAt } = placeAll(z.map);
      z.map.tiles.forEach((row, tz) =>
        row.forEach((_tile, tx) => {
          const c = tileToWorld(z.map, tx, tz);
          if (!blockedAt(z.map, c.x, c.z)) return;
          const d = drawerOf(z.map, tx, tz, placements, coveredAt, tileToWorld);
          expect(['water', 'house', 'model', 'classic'], `${z.id} (${tx},${tz}) ${_tile} → ${d}`).toContain(d);
        }),
      );
    }
  });

  it('ninguna casilla con modelo se queda sin él', () => {
    for (const z of zones) {
      const { placements, coveredAt } = placeAll(z.map);
      z.map.tiles.forEach((row, tz) =>
        row.forEach((tile, tx) => {
          if (!MODELLED_TILES.has(tile)) return;
          expect(drawerOf(z.map, tx, tz, placements, coveredAt, tileToWorld), `${z.id} (${tx},${tz}) ${tile}`).toBe('model');
        }),
      );
    }
  });

  it('las piezas sólidas solo están sobre casillas que bloquean el paso', () => {
    for (const z of zones) {
      const { placements } = placeAll(z.map);
      for (const p of placements.filter((q) => isSolidPiece(q.piece))) {
        if (PIECES[p.piece].category === 'building') {
          // una casa cubre 4×3 casillas: todas deben bloquear
          const x0 = Math.floor(p.x - 1.5 + 1e-6);
          for (let dz = -1; dz <= 1; dz++) for (let dx = -2; dx <= 1; dx++) expect(blockedAt(z.map, p.x + dx + 0.5, p.z + dz), `${z.id} casa en ${p.x},${p.z}`).toBe(true);
          void x0;
        } else {
          expect(blockedAt(z.map, p.x, p.z), `${z.id} ${p.piece} en ${p.x.toFixed(2)},${p.z.toFixed(2)}`).toBe(true);
        }
      }
    }
  });

  it('los adornos (matas, flores, guijarros, escombros…) no se plantan sobre obstáculos sólidos', () => {
    const SOLID_TILES = new Set<Tile>(['tree', 'rock', 'wall', 'tower', 'banner', 'ember', 'lava', 'gate']);
    for (const z of zones) {
      const { placements } = placeAll(z.map);
      for (const p of placements.filter((q) => !isSolidPiece(q.piece))) {
        const { tx, tz } = tileAt(z.map, p);
        const tile = z.map.tiles[tz]?.[tx];
        expect(tile, `${z.id} ${p.piece} fuera del mapa`).toBeDefined();
        expect(SOLID_TILES.has(tile), `${z.id} ${p.piece} sobre ${tile} en (${tx},${tz})`).toBe(false);
      }
    }
  });

  it('todo lo colocado cae dentro del mapa', () => {
    for (const z of zones) {
      const { placements } = placeAll(z.map);
      for (const p of placements as Placement[]) {
        expect(Math.abs(p.x), z.id).toBeLessThanOrEqual(z.map.width / 2 + 0.01);
        expect(Math.abs(p.z), z.id).toBeLessThanOrEqual(z.map.height / 2 + 0.01);
        expect(Number.isFinite(p.x + p.z + p.y + p.rotY + p.scale), z.id).toBe(true);
        expect(p.scale, z.id).toBeGreaterThan(0.2);
      }
    }
  });

  it('el dibujo clásico solo deja de pintar lo que ya cubre algo del mejorado', () => {
    // todo lo que se salta está modelado o es terreno; nada más (si no, aparecería un hueco)
    for (const t of CLASSIC_SKIP) expect(MODELLED_TILES.has(t) || TERRAIN_TILES.has(t), t).toBe(true);
    // y lo que se salta no incluye casillas que bloquean y no tienen modelo ni agua (muros, por ejemplo)
    expect(CLASSIC_SKIP.has('wall')).toBe(false);
  });
});
