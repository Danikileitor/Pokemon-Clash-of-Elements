import type { Flags } from '@/world/npcs';
import { ZONES, type ZoneId } from '@/world/zones';

/**
 * El mapa del mundo: dónde se dibuja cada zona (en un lienzo de 100 × 56) y qué se ve en él.
 * Una zona aparece al descubrirla (cuando se cumple la bandera que la abre); un campamento con curandera
 * conocida es un destino de viaje rápido.
 */
export const ATLAS: Record<ZoneId, { x: number; y: number }> = {
  meadow: { x: 40, y: 9 },
  sendero: { x: 40, y: 26 },
  aldea: { x: 40, y: 43 },
  camino: { x: 62, y: 43 },
  vigias: { x: 86, y: 43 },
  alba: { x: 16, y: 43 },
  santuario_alba: { x: 16, y: 26 },
};

export const ATLAS_SIZE = { width: 100, height: 56 };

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
