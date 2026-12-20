import { useEffect, useMemo, useRef } from 'react';
import { SpriteBillboard } from '@/engine/SpriteBillboard';
import type { Actor } from '@/game/movement';
import { useStory } from '@/game/story';
import { tileToWorld, type WorldMapData } from '@/world/map';
import type { NpcDef } from '@/world/npcs';

export interface NpcRuntime {
  def: NpcDef;
  actor: Actor;
}

/** Personajes presentes ahora mismo (los lee el jugador para colisionar y hablar). */
export const activeNpcs: { current: NpcRuntime[] } = { current: [] };

/** Dibuja los personajes del mapa que correspondan a las banderas de la historia. */
export function Npcs({ map, defs }: { map: WorldMapData; defs: NpcDef[] }) {
  const flags = useStory((s) => s.flags);
  // Cada personaje conserva su actor (y hacia dónde mira) aunque cambien las banderas.
  const actors = useRef(new Map<string, Actor>());

  const present = useMemo<NpcRuntime[]>(
    () =>
      defs
        .filter((d) => d.when(flags))
        .map((def) => {
          let actor = actors.current.get(def.id);
          if (!actor) {
            const p = tileToWorld(map, def.tx, def.tz);
            actor = { x: p.x, z: p.z, direction: def.facing, moving: false };
            actors.current.set(def.id, actor);
          }
          return { def, actor };
        }),
    [defs, flags, map],
  );

  useEffect(() => {
    activeNpcs.current = present;
    return () => {
      activeNpcs.current = [];
    };
  }, [present]);

  return (
    <>
      {present.map((n) => (
        <SpriteBillboard key={n.def.id} dexId={n.def.speciesFor?.(flags) ?? n.def.speciesId} actor={n.actor} />
      ))}
    </>
  );
}
