import type { Flags } from '@/world/npcs';
import { ZONES, type ZoneId } from '@/world/zones';

/**
 * El mapa del mundo: dónde se dibuja cada zona (en un lienzo de 100 × 56) y qué se ve en él.
 * Una zona aparece al descubrirla (cuando se cumple la bandera que la abre); un campamento con curandera
 * conocida es un destino de viaje rápido.
 */
export const ATLAS: Record<ZoneId, { x: number; y: number }> = {
  meadow: { x: 40, y: 9 },
  sendero: { x: 40, y: 25 },
  aldea: { x: 40, y: 41 },
  camino: { x: 62, y: 41 },
  vigias: { x: 86, y: 41 },
  alba: { x: 16, y: 41 },
  santuario_alba: { x: 16, y: 25 },
  ceniza: { x: 40, y: 57 },
  caldera: { x: 40, y: 70 },
  escarcha: { x: 86, y: 25 },
  cumbre_escarcha: { x: 86, y: 9 },
  orilla: { x: 24, y: 9 },
  santuario_aurora: { x: 8, y: 9 },
  trueno: { x: 102, y: 41 },
  cumbre_tormenta: { x: 102, y: 25 },
  llanura: { x: 60, y: 9 },
  santuario_rayo: { x: 60, y: 25 },
  ruinas: { x: 62, y: 57 },
  camino_grieta: { x: 86, y: 57 },
  grieta: { x: 86, y: 70 },
};

export const ATLAS_SIZE = { width: 116, height: 76 };

/** ¿Se ve esta zona en el mapa? La de partida y las que ya están abiertas. */
export function discovered(zone: ZoneId, flags: Flags, current: ZoneId): boolean {
  if (zone === current) return true;
  const need = ZONES[zone].opensWith;
  return !need || !!flags[need];
}

/** ¿Se puede viajar al instante a esta zona? Hace falta conocer la curandera de su campamento. */
export function canFastTravel(zone: ZoneId, flags: Flags): boolean {
  const camp = ZONES[zone].camp;
  return !!camp && !!flags[camp.flag];
}

/** Caminos entre zonas (cada pareja una vez), sacados de las salidas. */
export function atlasEdges(): [ZoneId, ZoneId][] {
  const seen = new Set<string>();
  const out: [ZoneId, ZoneId][] = [];
  for (const z of Object.values(ZONES)) {
    for (const e of z.exits) {
      const key = [z.id, e.to].sort().join('>');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push([z.id, e.to]);
    }
  }
  return out;
}
