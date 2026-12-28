import { useEffect } from 'react';
import { tileToWorld, type WorldMapData } from '@/world/map';
import { isChest, isSwitch, placed, type ChestDef, type ObjectDef, type SwitchDef } from '@/world/objects';
import { ENHANCED_RENDERER, useRenderer } from '@/engine/renderers';
import { RenderBoundary } from '@/engine/RenderBoundary';
import { WorldObjectsClassic } from '@/engine/WorldObjectsClassic';
import { EcoGlow } from '@/engine/EcoGlow';

/** Cofres e interruptores presentes ahora mismo con su posición (los lee el jugador para chocar y usarlos). */
export interface ObjectRuntime {
  def: ChestDef | SwitchDef;
  x: number;
  z: number;
}
export const activeObjects: { current: ObjectRuntime[] } = { current: [] };

/**
 * Cofres e interruptores de la zona. Aquí vive la lista de lo que se puede usar (la leen las colisiones y la
 * interacción del jugador), que no depende de cómo se dibuje; el dibujo lo pone el «Clásico» o el mejorado.
 */
export function WorldObjects({ map, objects }: { map: WorldMapData; objects: readonly ObjectDef[] }) {
  useEffect(() => {
    activeObjects.current = placed(objects)
      .filter((o): o is ChestDef | SwitchDef => isChest(o) || isSwitch(o))
      .map((def) => ({ def, ...tileToWorld(map, def.tx, def.tz) }));
    return () => {
      activeObjects.current = [];
    };
  }, [map, objects]);

  const renderer = useRenderer();
  const classic = <WorldObjectsClassic map={map} objects={objects} />;
  // El brillo de los Ecos Perdidos es el mismo con los dos dibujos
  if (renderer === 'enhanced' && ENHANCED_RENDERER) {
    const { Objects } = ENHANCED_RENDERER;
    return (
      <>
        <RenderBoundary fallback={classic}>
          <Objects map={map} objects={objects} />
        </RenderBoundary>
        <EcoGlow map={map} objects={objects} />
      </>
    );
  }
  return (
    <>
      {classic}
      <EcoGlow map={map} objects={objects} />
    </>
  );
}
