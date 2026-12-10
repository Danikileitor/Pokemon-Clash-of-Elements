import { useEffect } from 'react';
import { Color } from 'playcanvas';
import { Application, Entity } from '@playcanvas/react';
import { Camera, Light } from '@playcanvas/react/components';
import { useApp } from '@playcanvas/react/hooks';
import { useGame } from '@/game/store';
import { ZONES } from '@/world/zones';
import { loadLeadSpecies } from '@/data/party';
import { WorldMap } from '@/engine/WorldMap';
import { Player } from '@/engine/Player';
import { Npcs } from '@/engine/Npcs';

// Constantes para que React no vuelva a aplicar la transformación (la cámara la mueve el jugador).
const CAMERA_START: [number, number, number] = [0, 5.5, 7];
const CAMERA_TILT: [number, number, number] = [-35, 0, 0];
const SUN_ROTATION: [number, number, number] = [50, 30, 0];

function Ambient() {
  const app = useApp();
  useEffect(() => {
    app.scene.ambientLight = new Color(0.45, 0.47, 0.55);
  }, [app]);
  return null;
}

/** En combate el mundo sigue montado pero no se dibuja, para no gastar GPU. */
function RenderGate() {
  const app = useApp();
  const screen = useGame((s) => s.screen);
  useEffect(() => {
    app.autoRender = screen === 'world';
    if (screen === 'world') app.renderNextFrame = true;
  }, [app, screen]);
  return null;
}

/** Escena del mundo: el mapa, el Pokémon del jugador y la cámara que lo sigue. */
export function GameScene() {
  const starterId = useGame((s) => s.starterId);
  const leadId = useGame((s) => s.leadId);
  const saveId = useGame((s) => s.saveId);
  const zone = ZONES[useGame((s) => s.zoneId)];
  const screen = useGame((s) => s.screen);
  const teamOpen = useGame((s) => s.teamOpen);

  // El sprite del mundo es el Pokémon en 1ª posición: se actualiza al volver al mundo y al cerrar el menú de equipo.
  useEffect(() => {
    if (!saveId || screen !== 'world' || teamOpen) return;
    loadLeadSpecies(saveId)
      .then((id) => useGame.getState().setLeadId(id))
      .catch((e) => console.error('[Mundo] No se pudo cargar el Pokémon líder:', e));
  }, [saveId, screen, teamOpen]);

  return (
    <Application>
      <Ambient />
      <RenderGate />
      <Entity name="MainCamera" position={CAMERA_START} rotation={CAMERA_TILT}>
        <Camera clearColor="#9fd3f0" fov={50} />
      </Entity>

      <Entity rotation={SUN_ROTATION}>
        <Light type="directional" intensity={1.1} />
      </Entity>

      <WorldMap key={`map-${zone.id}`} map={zone.map} />
      <Npcs key={`npcs-${zone.id}`} map={zone.map} defs={zone.npcs} />
      {(leadId ?? starterId) !== null && <Player dexId={(leadId ?? starterId) as number} zone={zone} />}
    </Application>
  );
}
