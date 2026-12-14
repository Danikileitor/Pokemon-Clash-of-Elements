import { useEffect, useMemo, type ReactElement } from 'react';
import { Color, StandardMaterial } from 'playcanvas';
import { Entity } from '@playcanvas/react';
import { Render } from '@playcanvas/react/components';
import { usePuzzle } from '@/game/puzzle';
import { tileToWorld, type WorldMapData } from '@/world/map';
import { isChest, isSwitch, placed, type ChestDef, type ObjectDef, type SwitchDef } from '@/world/objects';

/** Cofres e interruptores presentes ahora mismo con su posición (los lee el jugador para chocar y usarlos). */
export interface ObjectRuntime {
  def: ChestDef | SwitchDef;
  x: number;
  z: number;
}
export const activeObjects: { current: ObjectRuntime[] } = { current: [] };

const STYLE_COLOR: Record<SwitchDef['style'], string> = { brazier: '#ff8a2b', rod: '#ffd84a', plate: '#8fd0ff', wheel: '#4aa8ff' };

const color = (hex: string, emissive = false) => {
  const m = new StandardMaterial();
  m.diffuse = new Color().fromString(hex);
  if (emissive) m.emissive = new Color().fromString(hex);
  m.gloss = 0;
  m.metalness = 0;
  m.update();
  return m;
};

type V3 = [number, number, number];

/** Dibuja los cofres y los interruptores de la zona. Las verjas y los tramos los dibuja el mapa. */
export function WorldObjects({ map, objects }: { map: WorldMapData; objects: readonly ObjectDef[] }) {
  const opened = usePuzzle((s) => s.opened);
  const state = usePuzzle((s) => s.state);

  const mats = useMemo(
    () => ({
      wood: color('#7a4f2a'),
      woodOpen: color('#5b3a1e'),
      gold: color('#d9a93a'),
      base: color('#6c6f7c'),
      off: color('#2c3246'),
      ...Object.fromEntries(Object.entries(STYLE_COLOR).map(([k, v]) => [`lit_${k}`, color(v, true)])),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => (m as StandardMaterial).destroy()), [mats]);

  // La lista de lo que se puede usar (para colisiones e interacción) depende solo del mapa y los objetos
  useEffect(() => {
    activeObjects.current = placed(objects)
      .filter((o): o is ChestDef | SwitchDef => isChest(o) || isSwitch(o))
      .map((def) => ({ def, ...tileToWorld(map, def.tx, def.tz) }));
    return () => {
      activeObjects.current = [];
    };
  }, [map, objects]);

  const pieces = useMemo(() => {
    const out: ReactElement[] = [];
    let n = 0;
    const add = (type: 'box' | 'cylinder' | 'sphere', position: V3, scale: V3, material: StandardMaterial, rotation?: V3) =>
      out.push(
        <Entity key={n++} position={position} scale={scale} rotation={rotation}>
          <Render type={type} material={material} />
        </Entity>,
      );
    const m = mats as unknown as Record<string, StandardMaterial>;

    for (const o of placed(objects)) {
      const { x, z } = tileToWorld(map, o.tx, o.tz);
      if (isChest(o)) {
        const open = opened.includes(o.id);
        add('box', [x, 0.2, z], [0.62, 0.4, 0.46], open ? m.woodOpen : m.wood);
        // La tapa se levanta y se inclina al abrirse
        if (open) add('box', [x, 0.52, z - 0.28], [0.64, 0.1, 0.46], m.gold, [-55, 0, 0]);
        else add('box', [x, 0.43, z], [0.66, 0.1, 0.5], m.gold);
        add('box', [x, 0.3, z + 0.24], [0.1, 0.14, 0.04], m.gold);
      } else if (isSwitch(o)) {
        const lit = (state.pressed[o.group] ?? []).includes(o.id);
        add('cylinder', [x, 0.2, z], [0.5, 0.4, 0.5], m.base);
        if (o.style === 'plate') add('box', [x, 0.43, z], [0.46, 0.06, 0.46], lit ? m[`lit_${o.style}`] : m.off);
        else add('sphere', [x, 0.62, z], [0.34, 0.34, 0.34], lit ? m[`lit_${o.style}`] : m.off);
      }
    }
    return out;
  }, [map, objects, opened, state, mats]);

  return <>{pieces}</>;
}
