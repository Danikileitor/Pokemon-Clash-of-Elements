import { SETTING_DEFS, SETTING_GROUPS, type SettingGroup } from '@/game/settings';
import { SHOP_NAMES } from '@/battle/shop';

export type Lang = 'es' | 'en';

export interface IndexEntry {
  /** Identificador de la sección (el elemento de la página es `settings-<id>`). */
  id: string;
  label: string;
  /** Solo en pantallas anchas: las zonas dentro de «Zonas», las tiendas dentro de «Tienda de Garra». */
  children?: IndexEntry[];
}

/** Id del elemento de la página de una sección del índice. */
export const sectionId = (id: string) => `settings-${id}`;

/** Las zonas que tienen ajustes de niveles salvajes, en el orden de la lista de ajustes. */
export function zoneEntries(lang: Lang): IndexEntry[] {
  const seen = new Set<string>();
  const out: IndexEntry[] = [];
  for (const d of SETTING_DEFS) {
    const m = /^wild\.([a-z_]+)\.(min|max)$/.exec(d.key);
    if (!m || seen.has(m[1]!)) continue;
    seen.add(m[1]!);
    out.push({ id: `zone-${m[1]}`, label: d.label[lang].replace(/: .*$/, '') });
  }
  return out;
}

/** El índice de la pestaña Ajustes: un grupo por cada grupo de ajustes y, al final, la tienda de Garra. */
export function buildIndex(lang: Lang, groupLabel: (g: SettingGroup) => string, shopLabel: string): IndexEntry[] {
  const entries: IndexEntry[] = SETTING_GROUPS.map((g) => ({
    id: g,
    label: groupLabel(g),
    children: g === 'zones' ? zoneEntries(lang) : undefined,
  }));
  entries.push({ id: 'shop', label: shopLabel, children: Object.keys(SHOP_NAMES).map((z) => ({ id: `shop-${z}`, label: SHOP_NAMES[z]![lang] })) });
  return entries;
}

/** Todos los ids de sección del índice, en orden, incluidos los hijos. */
export const flattenIds = (entries: IndexEntry[]): string[] => entries.flatMap((e) => [e.id, ...(e.children ?? []).map((c) => c.id)]);

/** El id activo según qué secciones se ven: la última cuyo borde superior ya pasó la línea de lectura. */
export function activeSection(tops: Record<string, number>, ids: string[], line: number): string | null {
  let active: string | null = null;
  for (const id of ids) {
    const top = tops[id];
    if (top !== undefined && top <= line) active = id;
  }
  return active ?? ids[0] ?? null;
}
