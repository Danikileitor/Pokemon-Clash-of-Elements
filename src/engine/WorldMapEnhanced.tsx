import { useEffect, useMemo } from 'react';
import { useApp } from '@playcanvas/react/hooks';
import { BUFFER_DYNAMIC, BUFFER_STATIC, Entity, GraphNode, Mesh, MeshInstance, StandardMaterial, VertexBuffer, VertexFormat } from 'playcanvas';
import type { WorldMapData } from '@/world/map';
import { WorldMapClassic } from '@/engine/WorldMapClassic';
import { CLASSIC_SKIP } from '@/engine/models/visibility';
import { groupByPiece, instanceMatrices, placeAll } from '@/engine/models/placements';
import { loadPiece, markModelsReady } from '@/engine/models/loader';
import { buildSkirt, buildTerrain, buildWater, type TerrainMesh } from '@/engine/models/terrain';
import { useGraphics } from '@/game/graphics';
import { worldPosition } from '@/game/worldState';
import { TARGET_HEIGHT, OcclusionTracker, isOccluder, occludedMatrix } from '@/world/occlusion';
import { AmbientFx, prefersReducedMotion } from '@/engine/AmbientFx';
import { waterShimmer } from '@/world/ambient';
import type { ZoneId } from '@/world/zones';

/**
 * Decorado con modelos 3D dibujado por instancias: cada pieza (y cada material suyo) es una sola llamada de dibujo para
 * todo el mapa. La entidad vive en el origen y las matrices de las instancias llevan ya la posición en el mundo.
 */
function InstancedScenery({ placements }: { placements: ReturnType<typeof placeAll>['placements'] }) {
  const app = useApp();
  const groups = useMemo(() => groupByPiece(placements), [placements]);

  useEffect(() => {
    let cancelled = false;
    const entity = new Entity('scenery');
    const buffers: VertexBuffer[] = [];
    const instances: MeshInstance[] = [];
    // Lo alto que puede tapar al jugador: sus búferes se actualizan cada fotograma (ver `tick`)
    const occluders: { tracker: OcclusionTracker; data: Float32Array; vbs: VertexBuffer[] }[] = [];
    let tick: ((dt: number) => void) | null = null;
    (async () => {
      try {
        const loaded = await Promise.all([...groups.keys()].map((id) => loadPiece(app, id)));
        if (cancelled) return;
        for (const piece of loaded) {
          const list = groups.get(piece.id)!;
          const data = instanceMatrices(list);
          const tall = isOccluder(piece.id);
          const vbs: VertexBuffer[] = [];
          for (const part of piece.parts) {
            const vb = new VertexBuffer(app.graphicsDevice, VertexFormat.getDefaultInstancingFormat(app.graphicsDevice), list.length, {
              usage: tall ? BUFFER_DYNAMIC : BUFFER_STATIC,
              data: data.buffer as ArrayBuffer,
            });
            buffers.push(vb);
            vbs.push(vb);
            const mi = new MeshInstance(part.mesh, part.material, new GraphNode(`${piece.id}-inst`));
            mi.setInstancing(vb);
            instances.push(mi);
          }
          if (tall) occluders.push({ tracker: new OcclusionTracker(list), data, vbs });
        }
        if (occluders.length) {
          tick = (dt: number) => {
            const pos = worldPosition.current;
            const cam = app.root.findByName('MainCamera');
            if (!pos || !cam) return;
            const c = cam.getPosition();
            const camera = { x: c.x, y: c.y, z: c.z };
            const target = { x: pos.x, y: TARGET_HEIGHT, z: pos.z };
            for (const o of occluders) {
              const changed = o.tracker.update(camera, target, dt);
              if (!changed.length) continue;
              for (const i of changed) o.data.set(occludedMatrix(o.tracker.placements[i], o.tracker.factors[i]), i * 16);
              for (const vb of o.vbs) vb.setData(o.data.buffer as ArrayBuffer);
            }
          };
          app.on('update', tick);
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
      if (tick) app.off('update', tick);
      entity.destroy();
      buffers.forEach((b) => b.destroy());
    };
  }, [app, groups]);

  return null;
}


/** Pasa una malla calculada (`TerrainMesh`) a una malla de PlayCanvas con color por vértice. */
function toMesh(device: ConstructorParameters<typeof Mesh>[0], t: TerrainMesh): Mesh {
  const mesh = new Mesh(device);
  mesh.setPositions(t.positions);
  mesh.setNormals(t.normals);
  mesh.setColors(t.colors, 4);
  mesh.setIndices(t.indices);
  mesh.update();
  return mesh;
}

/**
 * El suelo del mapa: una sola malla con color por vértice (transiciones suaves entre tipos de suelo) y un relieve
 * decorativo de pocos centímetros. Se construye al instante (no espera a ningún archivo).
 */
function GroundTerrain({ map }: { map: WorldMapData }) {
  const app = useApp();
  useEffect(() => {
    const mesh = toMesh(app.graphicsDevice, buildTerrain(map));
    const material = new StandardMaterial();
    material.diffuse.set(1, 1, 1);
    material.diffuseVertexColor = true;
    material.gloss = 0;
    material.metalness = 0;
    material.update();
    const entity = new Entity('terrain');
    entity.addComponent('render', { meshInstances: [new MeshInstance(mesh, material, new GraphNode('terrain-node'))], castShadows: false, receiveShadows: true });
    app.root.addChild(entity);

    // Marco de suelo por fuera del mapa: sin él se vería el cielo pasado el borde, como una banda clara
    const skirtMesh = toMesh(app.graphicsDevice, buildSkirt(map));
    const skirt = new Entity('terrain-skirt');
    skirt.addComponent('render', { meshInstances: [new MeshInstance(skirtMesh, material, new GraphNode('skirt-node'))], castShadows: false, receiveShadows: false });
    app.root.addChild(skirt);

    // Superficie del agua (si el mapa tiene): otra malla con su propio material, algo brillante
    const w = buildWater(map);
    let water: { entity: Entity; mesh: Mesh; material: StandardMaterial } | null = null;
    if (w) {
      const wm = toMesh(app.graphicsDevice, w);
      const wmat = new StandardMaterial();
      wmat.diffuse.set(1, 1, 1);
      wmat.diffuseVertexColor = true;
      wmat.gloss = 0.75;
      wmat.metalness = 0;
      wmat.useMetalness = true;
      wmat.emissive.set(0.03, 0.07, 0.11);
      wmat.update();
      const we = new Entity('water');
      we.addComponent('render', { meshInstances: [new MeshInstance(wm, wmat, new GraphNode('water-node'))], castShadows: false, receiveShadows: true });
      app.root.addChild(we);
      water = { entity: we, mesh: wm, material: wmat };
    }
    // El agua late despacio: su emisión sube y baja (sin esto es un bloque quieto)
    let shimmer: ((dt: number) => void) | null = null;
    if (water && !prefersReducedMotion()) {
      const wmat = water.material;
      let time = 0;
      shimmer = (dt: number) => {
        time += dt;
        // el interruptor de «Partículas y animaciones» también para el latido del agua (se lee cada fotograma)
        const k = useGraphics.getState().options.particles ? waterShimmer(time) : 1;
        wmat.emissive.set(0.03 * k, 0.07 * k, 0.11 * k);
      };
      app.on('update', shimmer);
    }
    return () => {
      if (shimmer) app.off('update', shimmer);
      entity.destroy();
      skirt.destroy();
      mesh.destroy();
      skirtMesh.destroy();
      material.destroy();
      if (water) {
        water.entity.destroy();
        water.mesh.destroy();
        water.material.destroy();
      }
    };
  }, [app, map]);
  return null;
}

/** Terreno y decorado con modelos 3D: lo que aún no tiene modelo se sigue dibujando con el dibujo clásico. */
export function WorldMapEnhanced({ map, zone }: { map: WorldMapData; zone: ZoneId }) {
  const { placements, coveredAt } = useMemo(() => placeAll(map), [map]);
  return (
    <>
      <GroundTerrain map={map} />
      <WorldMapClassic map={map} skip={CLASSIC_SKIP} skipAt={coveredAt} ground={false} />
      <InstancedScenery placements={placements} />
      <AmbientFx map={map} placements={placements} zone={zone} />
    </>
  );
}
