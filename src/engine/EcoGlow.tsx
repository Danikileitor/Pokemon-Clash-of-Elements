import { useEffect, useMemo } from 'react';
import { useApp } from '@playcanvas/react/hooks';
import { Color, Entity, StandardMaterial, type AppBase } from 'playcanvas';
import { tileToWorld, type WorldMapData } from '@/world/map';
import type { ObjectDef } from '@/world/objects';
import { glowingEcoChests } from '@/world/ecoGlow';
import { usePuzzle } from '@/game/puzzle';
import { useStory } from '@/game/story';
import { prefersReducedMotion } from '@/engine/AmbientFx';

/** Altura de la luz sobre el suelo, su radio y periodo del latido (segundos). */
const ORB_Y = 0.8;
const CORE_RADIUS = 0.085;
const PULSE_PERIOD = 2.6;

/** Un material que no depende de las luces: se ve siempre del color del elemento (con los efectos, además, florece). */
const glowMaterial = (rgb: [number, number, number]): StandardMaterial => {
  const m = new StandardMaterial();
  m.diffuse = new Color(0, 0, 0);
  m.emissive = new Color(rgb[0], rgb[1], rgb[2]);
  m.emissiveIntensity = 1.15;
  m.useLighting = false;
  m.update();
  return m;
};

/**
 * Brillo tenue sobre los Ecos Perdidos que ya se pueden abrir y aún no se han recogido (una pista visual: no cambia
 * colisiones ni interacción). Vale para los dos dibujos del mundo. Con «movimiento reducido» no late.
 */
export function EcoGlow({ map, objects }: { map: WorldMapData; objects: readonly ObjectDef[] }) {
  const app = useApp() as AppBase;
  const flags = useStory((s) => s.flags);
  const opened = usePuzzle((s) => s.opened);
  const spots = useMemo(() => glowingEcoChests(objects, flags, opened), [objects, flags, opened]);

  useEffect(() => {
    if (spots.length === 0) return;
    const root = new Entity('eco-glow');
    const materials: StandardMaterial[] = [];
    const orbs: Entity[] = [];
    for (const s of spots) {
      const { x, z } = tileToWorld(map, s.tx, s.tz);
      const orb = new Entity(`eco-orb-${s.id}`);
      const mat = glowMaterial(s.color);
      materials.push(mat);
      orb.addComponent('render', { type: 'sphere', material: mat, castShadows: false, receiveShadows: false });
      orb.setLocalScale(CORE_RADIUS * 2, CORE_RADIUS * 2, CORE_RADIUS * 2);
      orb.setPosition(x, ORB_Y, z);
      root.addChild(orb);
      orbs.push(orb);
    }
    app.root.addChild(root);

    let t = 0;
    const still = prefersReducedMotion();
    const tick = (dt: number) => {
      if (still) return;
      t += Math.min(dt, 0.1);
      const k = 1 + 0.18 * Math.sin((t / PULSE_PERIOD) * Math.PI * 2);
      for (const o of orbs) o.setLocalScale(CORE_RADIUS * 2 * k, CORE_RADIUS * 2 * k, CORE_RADIUS * 2 * k);
    };
    app.on('update', tick);
    return () => {
      app.off('update', tick);
      root.destroy();
      for (const m of materials) m.destroy();
    };
  }, [app, map, spots]);

  return null;
}
