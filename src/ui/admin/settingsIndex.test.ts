import { describe, expect, it } from 'vitest';
import { SETTING_DEFS, SETTING_GROUPS } from '@/game/settings';
import { DEFAULT_SHOP_STOCK, SHOP_NAMES } from '@/battle/shop';
import { activeSection, buildIndex, flattenIds, sectionId, zoneEntries } from '@/ui/admin/settingsIndex';

const groupLabel = (g: string) => `G:${g}`;

describe('índice de la pestaña Ajustes', () => {
  const entries = buildIndex('es', groupLabel, 'Tienda de Garra');

  it('tiene un grupo por cada grupo de ajustes y al final la tienda de Garra', () => {
    expect(entries.map((e) => e.id)).toEqual([...SETTING_GROUPS, 'shop']);
    expect(entries.at(-1)!.label).toBe('Tienda de Garra');
  });

  it('las zonas son hijas de «Zonas» y salen una sola vez cada una, sin el texto del ajuste', () => {
    const zones = entries.find((e) => e.id === 'zones')!.children!;
    const withLevels = new Set(SETTING_DEFS.map((d) => /^wild\.([a-z_]+)\./.exec(d.key)?.[1]).filter(Boolean));
    expect(zones).toHaveLength(withLevels.size);
    expect(new Set(zones.map((z) => z.id)).size).toBe(zones.length);
    for (const z of zones) expect(z.label, z.id).not.toMatch(/nivel|level|:/i);
    expect(zones.some((z) => z.id === 'zone-camino_grieta')).toBe(true);
  });

  it('cada tienda de Garra es hija de «Tienda de Garra», con su nombre en cada idioma', () => {
    const shops = entries.find((e) => e.id === 'shop')!.children!;
    expect(shops.map((s) => s.id)).toEqual(Object.keys(DEFAULT_SHOP_STOCK).map((z) => `shop-${z}`));
    expect(buildIndex('en', groupLabel, 'Shop').at(-1)!.children![0]!.label).toBe(SHOP_NAMES.meadow!.en);
  });

  it('todos los ids son distintos y dan un id de elemento válido', () => {
    const ids = flattenIds(entries);
    expect(new Set(ids).size).toBe(ids.length);
    expect(sectionId('zone-alba')).toBe('settings-zone-alba');
  });

  it('cada zona del índice existe en los ajustes de verdad (su primera fila)', () => {
    for (const z of zoneEntries('es')) {
      const zone = z.id.replace('zone-', '');
      expect(SETTING_DEFS.some((d) => d.key === `wild.${zone}.min`), zone).toBe(true);
    }
  });
});

describe('sección activa', () => {
  const ids = ['a', 'b', 'c'];
  it('es la última cuyo borde ya pasó la línea de lectura', () => {
    expect(activeSection({ a: -300, b: -10, c: 400 }, ids, 140)).toBe('b');
    expect(activeSection({ a: -300, b: -200, c: 100 }, ids, 140)).toBe('c');
  });
  it('al principio, con todas por debajo, es la primera', () => {
    expect(activeSection({ a: 200, b: 500, c: 900 }, ids, 140)).toBe('a');
  });
  it('sin ninguna medida, la primera; sin ids, ninguna', () => {
    expect(activeSection({}, ids, 140)).toBe('a');
    expect(activeSection({}, [], 140)).toBeNull();
  });
});
