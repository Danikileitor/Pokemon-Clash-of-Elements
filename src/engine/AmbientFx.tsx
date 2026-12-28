import { useEffect, useMemo } from 'react';
import { useApp } from '@playcanvas/react/hooks';
import {
  BLEND_ADDITIVE,
  BLEND_NORMAL,
  BUFFER_DYNAMIC,
  Entity,
  GraphNode,
  Mesh,
  MeshInstance,
  SphereGeometry,
  StandardMaterial,
  VertexBuffer,
  VertexFormat,
  type Entity as PcEntity,
} from 'playcanvas';
import type { WorldMapData } from '@/world/map';
import type { Placement } from '@/engine/models/placements';
import { useFx } from '@/game/fx';
import { useGraphics } from '@/game/graphics';
import { ZONE_BIOME } from '@/world/look';
import type { ZoneId } from '@/world/zones';
import { DENSITY, PARTICLE_KINDS, ParticlePool, SNOWY_BIOMES, emittersFor, type ParticleKind } from '@/world/ambient';

/** Quien prefiere menos movimiento no ve partículas ni destellos. */
export const prefersReducedMotion = (): boolean => {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

interface Look {
  color: [number, number, number];
  intensity: number;
  blend: number;
  opacity: number;
}

const LOOK: Record<ParticleKind, Look> = {
  smoke: { color: [0.62, 0.62, 0.68], intensity: 1, blend: BLEND_NORMAL, opacity: 0.72 },
  ember: { color: [1, 0.55, 0.16], intensity: 2.2, blend: BLEND_ADDITIVE, opacity: 1 },
  snow: { color: [0.96, 0.98, 1], intensity: 1, blend: BLEND_NORMAL, opacity: 1 },
  glint: { color: [0.8, 0.95, 1], intensity: 1.6, blend: BLEND_ADDITIVE, opacity: 1 },
};

/**
 * Animación ambiental: humo de las chimeneas, brasas de la lava y los braseros, nieve que cae y destellos en el agua.
 * Cada tipo es una sola llamada de dibujo (esferas diminutas por instancias, con el búfer actualizado cada fotograma).
 * Con pocos fotogramas (nivel de efectos más bajo) salen menos partículas.
 */
export function AmbientFx({ map, placements, zone }: { map: WorldMapData; placements: readonly Placement[]; zone: ZoneId }) {
  const app = useApp();
  const emitters = useMemo(() => emittersFor(map, placements), [map, placements]);
  const snowing = SNOWY_BIOMES.has(ZONE_BIOME[zone]);
  const particles = useGraphics((s) => s.options.particles);

  useEffect(() => {
    if (prefersReducedMotion() || !particles) return;
    const device = app.graphicsDevice;
    const mesh = Mesh.fromGeometry(device, new SphereGeometry({ radius: 0.5, latitudeBands: 4, longitudeBands: 6 }));
    const entity = new Entity('ambient');
    const instances: MeshInstance[] = [];
    const parts = PARTICLE_KINDS.map((kind, i) => {
      const pool = new ParticlePool(kind, 7 + i * 13);
      const look = LOOK[kind];
      const material = new StandardMaterial();
      material.diffuse.set(0, 0, 0);
      material.emissive.set(look.color[0], look.color[1], look.color[2]);
      material.emissiveIntensity = look.intensity;
      material.useLighting = false;
      material.blendType = look.blend;
      material.opacity = look.opacity;
      material.depthWrite = false;
      material.update();
      const data = new Float32Array(pool.capacity * 16);
      const vb = new VertexBuffer(device, VertexFormat.getDefaultInstancingFormat(device), pool.capacity, { usage: BUFFER_DYNAMIC, data: data.buffer as ArrayBuffer });
      const mi = new MeshInstance(mesh, material, new GraphNode(`ambient-${kind}`));
      mi.setInstancing(vb);
      mi.instancingCount = 0;
      mi.visible = false;
      instances.push(mi);
      return { pool, material, data, vb, mi };
    });
    entity.addComponent('render', { meshInstances: instances, castShadows: false, receiveShadows: false });
    app.root.addChild(entity);

    const view = { x: 0, z: 0 };
    const tick = (dt: number) => {
      const cam = app.root.findByName('MainCamera') as PcEntity | null;
      if (cam) {
        const p = cam.getPosition();
        view.x = p.x;
        view.z = p.z;
      }
      const density = DENSITY[useFx.getState().tier];
      for (const part of parts) {
        part.pool.update(dt, emitters, view, density, snowing);
        const n = part.pool.write(part.data);
        part.mi.visible = n > 0;
        if (n > 0) {
          part.vb.setData(part.data.buffer as ArrayBuffer);
          part.mi.instancingCount = n;
        }
      }
    };
    app.on('update', tick);
    return () => {
      app.off('update', tick);
      entity.destroy();
      for (const part of parts) {
        part.vb.destroy();
        part.material.destroy();
      }
      mesh.destroy();
    };
  }, [app, emitters, snowing, particles]);

  return null;
}
