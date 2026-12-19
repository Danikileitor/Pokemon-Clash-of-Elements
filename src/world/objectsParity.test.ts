import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blockedAt } from '@/game/movement';
import { tileToWorld } from '@/world/map';
import { isChest, isGate, isSpan, isSwitch } from '@/world/objects';
import { ZONES } from '@/world/zones';

const MIGRATIONS = 'supabase/migrations';
const sql = readdirSync(MIGRATIONS).sort().map((f) => readFileSync(join(MIGRATIONS, f), 'utf8')).join('\n');

/** Ids de cofre que el servidor conoce: filas `('id', 'zona', '[...]')` de los `insert into public.chests`. */
const serverChests = new Map(
  [...sql.matchAll(/insert into public\.chests[^;]*;/g)]
    .flatMap((b) => [...b[0].matchAll(/\('([a-z0-9_]+)',\s*'([a-z0-9_]+)'/g)])
    .map((m) => [m[1], m[2]] as const),
);
/** Cofres que marcan una bandera: filas `('id', 'zona', '[...]', 'bandera')` de los inserts con `sets_flag`. */
const serverChestFlags = new Map(
  [...sql.matchAll(/insert into public\.chests \(id, zone_id, items, sets_flag\)[^;]*;/g)]
    .flatMap((b) => [...b[0].matchAll(/\('([a-z0-9_]+)',\s*'[a-z0-9_]+',\s*'\[.*?\]',\s*'([a-z0-9_]+)'\)/g)])
    .map((m) => [m[1], m[2]] as const),
);
/** Banderas que el servidor conoce. */
const serverFlags = new Set(
  [...sql.matchAll(/insert into public\.story_flag_defs[^;]*;/g)].flatMap((b) => [...b[0].matchAll(/\('([a-z0-9_]+)',\s*'\{/g)].map((m) => m[1])),
);

describe('objetos de las zonas', () => {
  const withObjects = Object.values(ZONES).filter((z) => z.objects?.length);

  it('cada cofre existe en el servidor y está en su zona', () => {
    for (const z of withObjects) {
      for (const c of z.objects!.filter(isChest)) {
        expect(serverChests.get(c.id), `cofre ${c.id} sin fila en las migraciones`).toBe(z.id);
      }
    }
  });

  it('los ids de cofre no se repiten en todo el juego', () => {
    const ids = Object.values(ZONES).flatMap((z) => (z.objects ?? []).filter(isChest).map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('cada cofre del servidor se usa en alguna zona (sin cofres huérfanos)', () => {
    const used = new Set(Object.values(ZONES).flatMap((z) => (z.objects ?? []).filter(isChest).map((c) => c.id)));
    for (const id of serverChests.keys()) expect(used.has(id), `cofre ${id} no está en ninguna zona`).toBe(true);
  });

  it('los Ecos Perdidos: seis cofres, uno por Guardián, cada uno con la bandera que marca en el servidor', () => {
    const chests = Object.values(ZONES).flatMap((z) => (z.objects ?? []).filter(isChest));
    const eco = chests.filter((c) => c.flag);
    expect(eco.map((c) => c.flag).sort()).toEqual(['eco_articuno', 'eco_entei', 'eco_moltres', 'eco_raikou', 'eco_suicune', 'eco_zapdos']);
    for (const c of eco) {
      expect(serverChestFlags.get(c.id), `cofre ${c.id}: sets_flag del servidor`).toBe(c.flag);
      expect(serverFlags.has(c.flag!), `bandera ${c.flag} en el servidor`).toBe(true);
    }
    // Y el servidor no tiene cofres de bandera que el juego no ponga
    for (const id of serverChestFlags.keys()) expect(eco.some((c) => c.id === id), `cofre ${id} sin colocar`).toBe(true);
  });

  it('las banderas de las pruebas existen en el servidor', () => {
    for (const z of withObjects) {
      for (const [group, p] of Object.entries(z.puzzles ?? {})) {
        if (p.flag) expect(serverFlags.has(p.flag), `${z.id}/${group}: bandera ${p.flag}`).toBe(true);
      }
    }
  });

  it('cada verja y cada tramo pertenece a un grupo con interruptores o con bandera', () => {
    for (const z of withObjects) {
      const groups = new Set(z.objects!.filter(isSwitch).map((s) => s.group));
      for (const o of z.objects!.filter((x) => isGate(x) || isSpan(x))) {
        const g = (o as { group: string }).group;
        expect(groups.has(g) || z.puzzles?.[g], `${z.id}: grupo ${g} sin forma de resolverse`).toBeTruthy();
      }
    }
  });

  it('cofres e interruptores están dentro del mapa y en casillas pisables', () => {
    for (const z of withObjects) {
      for (const o of z.objects!.filter((x) => isChest(x) || isSwitch(x))) {
        const { tx, tz } = o as { tx: number; tz: number };
        expect(tx >= 0 && tz >= 0 && tx < z.map.width && tz < z.map.height, `${z.id}/${o.id}`).toBe(true);
        const p = tileToWorld(z.map, tx, tz);
        expect(blockedAt(z.map, p.x, p.z), `${z.id}/${o.id} sobre una casilla bloqueada`).toBe(false);
      }
    }
  });
});
