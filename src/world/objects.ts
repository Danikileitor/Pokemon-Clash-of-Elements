import type { Tile, WorldMapData } from '@/world/map';
import type { Script } from '@/story/types';

/**
 * Elementos interactivos de una zona, encima de su mapa: cofres, interruptores, verjas y tramos que se vuelven pisables.
 * Las pruebas de los santuarios se montan con ellos (ver `docs/world.md`).
 */
interface Base {
  /** Único dentro de la zona (los cofres, además, único en todo el juego: el servidor los conoce por este id). */
  id: string;
  tx: number;
  tz: number;
}

/** Un cofre: se abre una sola vez por partida; el servidor decide qué da (tabla `chests`). */
export interface ChestDef extends Base {
  kind: 'chest';
  /** Bandera de historia que marca al abrirse (un Eco Perdido). Debe coincidir con `chests.sets_flag` en el servidor. */
  flag?: string;
}

/** Un interruptor: al activarlo cuenta para su grupo. Si el grupo es ordenado, hay que activarlos en orden. */
export interface SwitchDef extends Base {
  kind: 'switch';
  group: string;
  /** Posición en la secuencia (1, 2, 3…). Si todos los del grupo la tienen, el grupo es ordenado. */
  order?: number;
  /** Cómo se ve: brasero (fuego), pararrayos, placa, o rueda (compuerta). */
  style: 'brazier' | 'rod' | 'plate' | 'wheel';
}

/** Una verja: bloquea el paso hasta que se resuelve su grupo. `open` es la casilla que queda al abrirse. */
export interface GateDef extends Base {
  kind: 'gate';
  group: string;
  open?: Tile;
}

/** Casillas (lava, agua, hielo…) que al resolverse el grupo pasan a ser otra cosa pisable. */
export interface SpanDef {
  kind: 'span';
  id: string;
  group: string;
  tiles: { tx: number; tz: number }[];
  to: Tile;
}

export type ObjectDef = ChestDef | SwitchDef | GateDef | SpanDef;

/** Qué pasa al resolver un grupo (sus interruptores, o el combate previo, ya hicieron su parte). */
export interface PuzzleDef {
  /** Bandera de historia que se marca al resolverlo: así sigue resuelto al volver. Debe existir en el servidor. */
  flag?: string;
  /** Escena que se reproduce al resolverlo. */
  onSolved?: Script;
}

export const isChest = (o: ObjectDef): o is ChestDef => o.kind === 'chest';
export const isSwitch = (o: ObjectDef): o is SwitchDef => o.kind === 'switch';
export const isGate = (o: ObjectDef): o is GateDef => o.kind === 'gate';
export const isSpan = (o: ObjectDef): o is SpanDef => o.kind === 'span';

/** Los elementos que ocupan una casilla (todos menos los tramos, que cambian varias). */
export const placed = (objects: readonly ObjectDef[]): (ChestDef | SwitchDef | GateDef)[] =>
  objects.filter((o): o is ChestDef | SwitchDef | GateDef => !isSpan(o));

/**
 * El mapa tal y como está ahora: las verjas cerradas bloquean, y los tramos y las verjas abiertas son pisables.
 * Devuelve el mismo mapa si no hay nada que cambiar (así el dibujo no se rehace sin necesidad).
 */
export function effectiveMap(map: WorldMapData, objects: readonly ObjectDef[], solved: ReadonlySet<string>): WorldMapData {
  const changes = new Map<string, Tile>();
  for (const o of objects) {
    if (isGate(o)) changes.set(`${o.tx},${o.tz}`, solved.has(o.group) ? (o.open ?? 'path') : 'gate');
    else if (isSpan(o) && solved.has(o.group)) for (const t of o.tiles) changes.set(`${t.tx},${t.tz}`, o.to);
  }
  if (changes.size === 0) return map;
  const tiles = map.tiles.map((row, tz) => row.map((tile, tx) => changes.get(`${tx},${tz}`) ?? tile));
  return { ...map, tiles };
}
