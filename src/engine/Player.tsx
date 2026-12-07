import { useEffect, useRef } from 'react';
import { Entity as PcEntity } from 'playcanvas';
import { useApp, useAppEvent } from '@playcanvas/react/hooks';
import { SpriteBillboard } from '@/engine/SpriteBillboard';
import { attachKeyboard, readMoveInput } from '@/game/input';
import { stepActor, type Actor } from '@/game/movement';
import { tileToWorld, type WorldMapData } from '@/world/map';

/** Cámara respecto al jugador (mira un poco hacia abajo, estilo RPG). */
const CAMERA_OFFSET = { x: 0, y: 5.5, z: 7 };
/** Dirección en la que mira el jugador al aparecer: hacia la cámara. */
const FACING_DOWN = 0;
/** Cuánto sigue la cámara al jugador (mayor = más pegada). */
const CAMERA_STIFFNESS = 8;

interface Props {
  dexId: number;
  map: WorldMapData;
  cameraName?: string;
}

/**
 * El Pokémon que lleva el jugador por el mundo: lee el teclado, se mueve con colisiones
 * y arrastra a la cámara tras de sí.
 */
export function Player({ dexId, map, cameraName = 'MainCamera' }: Props) {
  const app = useApp();
  const spawn = tileToWorld(map, map.spawn.tx, map.spawn.tz);
  const actor = useRef<Actor>({ x: spawn.x, z: spawn.z, direction: FACING_DOWN, moving: false });
  const cameraReady = useRef(false);

  // Si cambia el mapa, vuelve a su casilla de salida.
  useEffect(() => {
    const p = tileToWorld(map, map.spawn.tx, map.spawn.tz);
    Object.assign(actor.current, { x: p.x, z: p.z, moving: false });
    cameraReady.current = false;
  }, [map]);

  useEffect(() => attachKeyboard(), []);

  useAppEvent('update', (dt: number) => {
    // Un frame largo (pestaña en segundo plano) no debe atravesar paredes.
    const step = Math.min(dt, 0.05);
    stepActor(map, actor.current, readMoveInput(), step);

    const camera = app.root.findByName(cameraName) as PcEntity | null;
    if (!camera) return;
    const tx = actor.current.x + CAMERA_OFFSET.x;
    const ty = CAMERA_OFFSET.y;
    const tz = actor.current.z + CAMERA_OFFSET.z;
    if (!cameraReady.current) {
      camera.setPosition(tx, ty, tz);
      cameraReady.current = true;
      return;
    }
    // Suavizado independiente de la tasa de refresco.
    const k = 1 - Math.exp(-CAMERA_STIFFNESS * step);
    const p = camera.getPosition();
    camera.setPosition(p.x + (tx - p.x) * k, p.y + (ty - p.y) * k, p.z + (tz - p.z) * k);
  });

  return <SpriteBillboard dexId={dexId} actor={actor.current} cameraName={cameraName} />;
}
