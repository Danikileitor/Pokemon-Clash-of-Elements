import { useEffect, useMemo } from 'react';
import { useApp } from '@playcanvas/react/hooks';
import { Entity, MeshInstance, type AppBase } from 'playcanvas';
import type { WorldMapData } from '@/world/map';
import type { ObjectDef } from '@/world/objects';
import { usePuzzle } from '@/game/puzzle';
import { useGraphics } from '@/game/graphics';
import { loadPiece, type LoadedPiece } from '@/engine/models/loader';
import { LID_HINGE, LID_OPEN_DEG, modelsForObjects, stepLid } from '@/engine/models/objectModels';

/** Una entidad con los modelos de una pieza (cada pieza ya cargada y compartida: aquí solo se crean sus instancias). */
function pieceEntity(name: string, piece: LoadedPiece): Entity {
  const e = new Entity(name);
  // El nodo de cada instancia ha de ser la propia entidad: con un nodo suelto el modelo se dibujaría siempre en el origen
  e.addComponent('render', { meshInstances: piece.parts.map((p) => new MeshInstance(p.mesh, p.material, e)), castShadows: true, receiveShadows: true });
  return e;
}

interface ChestRuntime {
  id: string;
  lid: Entity;
  angle: number;
  target: number;
}

/**
 * Cofres e interruptores con modelos 3D. Cada cofre son dos piezas (cuerpo y tapa, que gira sobre la bisagra con una
 * animación suave al abrirse) y cada interruptor tiene un modelo apagado y otro encendido; se muestra el que toca.
 * Son pocos por zona (no hace falta agrupar por instancias). Los modelos los comparte la caché del cargador, así que
 * aquí solo se destruyen las entidades, nunca las mallas ni los materiales.
 */
export function WorldObjectsEnhanced({ map, objects }: { map: WorldMapData; objects: readonly ObjectDef[] }) {
  const app = useApp() as AppBase;
  const models = useMemo(() => modelsForObjects(map, objects), [map, objects]);

  // Lo que el estado del juego decide: se aplica sin rehacer las entidades
  const apply = useMemo(() => ({ chests: [] as ChestRuntime[], switches: [] as { id: string; group: string; off: Entity; on: Entity }[] }), [models]);

  useEffect(() => {
    let cancelled = false;
    const root = new Entity('world-objects');
    (async () => {
      try {
        const ids = [...new Set(models.flatMap((m) => (m.kind === 'chest' ? [m.body, m.lid] : [m.off, m.on])))];
        const loaded = new Map((await Promise.all(ids.map((id) => loadPiece(app, id)))).map((p) => [p.id, p] as const));
        if (cancelled) return;
        const { opened } = usePuzzle.getState();
        const { state } = usePuzzle.getState();
        for (const m of models) {
          if (m.kind === 'chest') {
            const body = pieceEntity(`chest-${m.def.id}`, loaded.get(m.body)!);
            body.setPosition(m.x, 0, m.z);
            const lid = pieceEntity(`lid-${m.def.id}`, loaded.get(m.lid)!);
            lid.setPosition(m.x, LID_HINGE.y, m.z + LID_HINGE.z);
            const target = opened.includes(m.def.id) ? LID_OPEN_DEG : 0;
            lid.setEulerAngles(target, 0, 0);
            root.addChild(body);
            root.addChild(lid);
            apply.chests.push({ id: m.def.id, lid, angle: target, target });
          } else {
            const off = pieceEntity(`sw-off-${m.def.id}`, loaded.get(m.off)!);
            const on = pieceEntity(`sw-on-${m.def.id}`, loaded.get(m.on)!);
            for (const e of [off, on]) e.setPosition(m.x, 0, m.z);
            const lit = (state.pressed[m.def.group] ?? []).includes(m.def.id);
            off.enabled = !lit;
            on.enabled = lit;
            root.addChild(off);
            root.addChild(on);
            apply.switches.push({ id: m.def.id, group: m.def.group, off, on });
          }
        }
        app.root.addChild(root);
      } catch (e) {
        if (!cancelled) useGraphics.getState().reportEnhancedFailure(e instanceof Error ? e.message : String(e));
      }
    })();

    const tick = (dt: number) => {
      for (const c of apply.chests) {
        if (c.angle === c.target) continue;
        c.angle = stepLid(c.angle, c.target, dt);
        c.lid.setEulerAngles(c.angle, 0, 0);
      }
    };
    app.on('update', tick);
    return () => {
      cancelled = true;
      app.off('update', tick);
      root.destroy();
      apply.chests.length = 0;
      apply.switches.length = 0;
    };
  }, [app, models, apply]);

  const opened = usePuzzle((s) => s.opened);
  const state = usePuzzle((s) => s.state);
  useEffect(() => {
    for (const c of apply.chests) c.target = opened.includes(c.id) ? LID_OPEN_DEG : 0;
    for (const s of apply.switches) {
      const lit = (state.pressed[s.group] ?? []).includes(s.id);
      s.off.enabled = !lit;
      s.on.enabled = lit;
    }
  }, [apply, opened, state]);

  return null;
}
