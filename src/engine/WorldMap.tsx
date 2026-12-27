import { type WorldMapData } from '@/world/map';
import type { ZoneId } from '@/world/zones';
import { ENHANCED_RENDERER, useRenderer } from '@/engine/renderers';
import { RenderBoundary } from '@/engine/RenderBoundary';
import { WorldMapClassic } from '@/engine/WorldMapClassic';

/** Terreno y decorado de un mapa: con modelos 3D si se puede y se quiere, y si no con las figuras simples de siempre. */
export function WorldMap({ map, zone }: { map: WorldMapData; zone: ZoneId }) {
  const renderer = useRenderer();
  const classic = <WorldMapClassic map={map} />;
  if (renderer === 'enhanced' && ENHANCED_RENDERER) {
    const { Map } = ENHANCED_RENDERER;
    return (
      <RenderBoundary fallback={classic}>
        <Map map={map} zone={zone} />
      </RenderBoundary>
    );
  }
  return classic;
}
