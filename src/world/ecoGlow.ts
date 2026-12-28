import { EMBERS } from '@/story/embers';
import { ecoFlag, isEcoGuardian } from '@/story/ecos';
import { isChest, placed, type ObjectDef } from '@/world/objects';

/** Un Eco Perdido que se puede abrir y aún no se ha recogido: brilla con la luz de su elemento. */
export interface EcoGlowSpot {
  id: string;
  flag: string;
  tx: number;
  tz: number;
  /** Color lineal 0 a 1 (el de la Brasa del Guardián correspondiente). */
  color: [number, number, number];
}

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const COLORS: Record<string, [number, number, number]> = Object.fromEntries(
  EMBERS.filter((e) => isEcoGuardian(e.id)).map((e) => [ecoFlag(e.id as never), hexToRgb(e.color)]),
);

/**
 * Los cofres de Eco que brillan ahora: solo desde que se pueden abrir (`act2_done`, igual que en el servidor), mientras
 * no se haya recogido su eco ni abierto el cofre. Función pura; el dibujo no cambia colisiones ni interacción.
 */
export function glowingEcoChests(objects: readonly ObjectDef[], flags: Record<string, boolean>, opened: readonly string[]): EcoGlowSpot[] {
  if (!flags.act2_done) return [];
  const out: EcoGlowSpot[] = [];
  for (const o of placed(objects)) {
    if (!isChest(o) || !o.flag || !COLORS[o.flag]) continue;
    if (flags[o.flag] || opened.includes(o.id)) continue;
    out.push({ id: o.id, flag: o.flag, tx: o.tx, tz: o.tz, color: COLORS[o.flag] });
  }
  return out;
}
