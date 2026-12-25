import { useEffect, useMemo } from 'react';
import { useApp } from '@playcanvas/react/hooks';
import { BUFFER_STATIC, Entity, MeshInstance, VertexBuffer, VertexFormat, GraphNode } from 'playcanvas';
import type { WorldMapData } from '@/world/map';
import { WorldMapClassic } from '@/engine/WorldMapClassic';
import { MODELLED_TILES, groupByPiece, instanceMatrices, placeScenery } from '@/engine/models/placements';
import { loadPiece, markModelsReady } from '@/engine/models/loader';
import { useGraphics } from '@/game/graphics';

/**
 * Decorado con modelos 3D dibujado por instancias: cada pieza (y cada material suyo) es una sola llamada de dibujo para
 * todo el mapa. La entidad vive en el origen y las matrices de las instancias llevan ya la posición en el mundo.
 */
function InstancedScenery({ map }: { map: WorldMapData }) {
  const app = useApp();
  const groups = useMemo(() => groupByPiece(placeScenery(map)), [map]);

  useEffect(() => {
    let cancelled = false;
    const entity = new Entity('scenery');
    const buffers: VertexBuffer[] = [];
    const instances: MeshInstance[] = [];
    (async () => {
      try {
        const loaded = await Promise.all([...groups.keys()].map((id) => loadPiece(app, id)));
        if (cancelled) return;
        for (const piece of loaded) {
          const list = groups.get(piece.id)!;
          const data = instanceMatrices(list);
          for (const part of piece.parts) {
            const vb = new VertexBuffer(app.graphicsDevice, VertexFormat.getDefaultInstancingFormat(app.graphicsDevice), list.length, {
              usage: BUFFER_STATIC,
              data: data.buffer as ArrayBuffer,
            });
            buffers.push(vb);
            const mi = new MeshInstance(part.mesh, part.material, new GraphNode(`${piece.id}-inst`));
            mi.setInstancing(vb);
            instances.push(mi);
          }
        }
        entity.addComponent('render', { meshInstances: instances, castShadows: true, receiveShadows: true });
        app.root.addChild(entity);
      } catch (e) {
        if (!cancelled) useGraphics.getState().reportEnhancedFailure(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) markModelsReady();
      }
    })();
    return () => {
      cancelled = true;
      entity.destroy();
      buffers.forEach((b) => b.destroy());
    };
  }, [app, groups]);

  return null;
}

/** Terreno y decorado con modelos 3D: lo que aún no tiene modelo se sigue dibujando con el dibujo clásico. */
export function WorldMapEnhanced({ map }: { map: WorldMapData }) {
  return (
    <>
      <WorldMapClassic map={map} skip={MODELLED_TILES} />
      <InstancedScenery map={map} />
    </>
  );
}
